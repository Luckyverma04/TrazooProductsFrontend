import { getSessionId, getVisitorId } from "../utils/guestSession";
import axios from "axios";
import storageUtils from "../utils/storageUtils";

export const API_URL =
  (import.meta.env.DEV && import.meta.env.VITE_DEV_API_URL) ||
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? "http://localhost:5000"
    : "https://terzooproductsbackend-1.onrender.com");

const API = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  withCredentials: true,
});


// ============================================
// IN-MEMORY CACHE FOR GET REQUESTS (stale-while-revalidate)
// ============================================
const cache = new Map();
const FRESH_MS = 120_000;
const STALE_MS = 300_000;
const refreshing = new Set();
let generation = 0;
function getCacheKey(config) {
  const { url, method, params } = config;
  if (method !== 'get') return null;
  const paramStr = params ? JSON.stringify(params) : '';
  return `${url}?${paramStr}`;
}

function isCacheable(url) {
  return url?.split("?")[0] === "/api/products/active";
}

// ============================================
// RETRY INTERCEPTOR (controlled retries for /products/active)
// ============================================
API.interceptors.request.use((config) => {
  // Add retry config for GET /products/active
  if (config.method === 'get' && config.url?.startsWith('/api/products/active')) {
    config.retry = config.retry ?? 2;
    config.retryDelay = config.retryDelay ?? 1000;
  }
  return config;
});

// ============================================
// RESPONSE INTERCEPTOR WITH RETRY LOGIC
// ============================================
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (axios.isCancel(error) || config?.signal?.aborted || (error.response && error.response.status < 500)) {
      return Promise.reject(error);
    }
    // Only retry GET /products/active
    if (
      config &&
      config.method === 'get' &&
      config.url?.startsWith('/api/products/active') &&
      config.retry &&
      !config.__retryCount
    ) {
      config.__retryCount = 0;
    }

    if (config && config.__retryCount !== undefined && config.__retryCount < config.retry) {
      config.__retryCount++;
      const delay = config.retryDelay * config.__retryCount;
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (config.signal?.aborted) throw new axios.CanceledError();
      return API(config);
    }

    return Promise.reject(error);
  }
);

// ============================================
// REQUEST INTERCEPTOR
// ============================================
API.interceptors.request.use(
  (config) => {
    const token = storageUtils.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (!token && config.method === "post" && ["/api/enquiry", "/api/kit-enquiry", "/api/kit-enquiry/customization", "/api/proposal-requests"].includes(config.url)) {
      const sessionId = getSessionId();
      if (sessionId) config.data = { ...config.data, guestSession: { sessionId, visitorId: getVisitorId() } };
    }

    // Check cache for GET requests
    if (config.method === 'get' && isCacheable(config.url)) {
      const cacheKey = getCacheKey(config);
      config.catalogGeneration ??= generation;
      const cached = cache.get(cacheKey);
      const age = cached ? Date.now() - cached.timestamp : Infinity;
      if (!config.revalidate && age < STALE_MS) {
        if (age >= FRESH_MS && !refreshing.has(cacheKey)) {
          refreshing.add(cacheKey);
          API.get(config.url, { params: config.params, revalidate: true })
            .catch(() => {}).finally(() => refreshing.delete(cacheKey));
        }
        config.fromCatalogCache = true;
        // Return cached response by attaching to config
        config.adapter = () => Promise.resolve({
          data: cached.data,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          request: {},
        });

      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ============================================
// RESPONSE INTERCEPTOR
// ============================================
API.interceptors.response.use(
  (response) => {

    if (/^\/api\/products(?:\/|$)/.test(response.config.url) && ["post", "put", "patch", "delete"].includes(response.config.method)) {
      generation++;
      cache.clear();
    }
    // Cache successful catalog GET responses
    if (
      response.config.method === 'get' &&
      isCacheable(response.config.url) &&
      !response.config.fromCatalogCache && response.config.catalogGeneration === generation &&
      response.status === 200
    ) {
      const cacheKey = getCacheKey(response.config);
      cache.delete(cacheKey);
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(cacheKey, {
        data: response.data,
        timestamp: Date.now(),
      });
    }

    return response;
  },
  (error) => {
    const status = error.response?.status;
    const token = storageUtils.getItem("token");
    const adminPage = window.location.pathname.startsWith("/admin/");
    if ((status === 401 || (status === 403 && adminPage)) &&
        token && error.config?.headers?.Authorization === `Bearer ${token}`) {
      storageUtils.clearAuth();
      window.dispatchEvent(new CustomEvent("session-ended", { detail: adminPage ? "/admin/login" : "/auth" }));
    }

    return Promise.reject(error);
  }
);

// ============================================
// CACHE UTILITIES
// ============================================
export const apiCache = {
  clear: () => { generation++; cache.clear(); },
  clearPattern: (pattern) => {
    if ("/api/products/active".includes(pattern)) generation++;
    for (const key of cache.keys()) {
      if (key.includes(pattern)) cache.delete(key);
    }
  },
  get: (key) => cache.get(key),
};

export const catalogGeneration = () => generation;
export default API;