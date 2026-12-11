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

console.log(`🚀 API initialized with: ${API_URL}`);

// ============================================
// IN-MEMORY CACHE FOR GET REQUESTS (stale-while-revalidate)
// ============================================
const cache = new Map();
const CACHE_TTL = {
  '/api/products/active': 60000,      // 60 seconds for product catalog
  '/api/enquiry': 30000,              // 30 seconds for admin enquiries
  '/api/kit-enquiry': 30000,          // 30 seconds for kit enquiries
  '/api/proposal-requests': 30000,    // 30 seconds for proposals
  '/api/admin/dashboard': 30000,      // 30 seconds for dashboard
  '/api/auth/dashboard/summary': 30000,
  '/api/auth/all': 30000,
};

function getCacheKey(config) {
  const { url, method, params } = config;
  if (method !== 'get') return null;
  const paramStr = params ? JSON.stringify(params) : '';
  return `${url}?${paramStr}`;
}

function isCacheable(url) {
  return Object.keys(CACHE_TTL).some(key => url.startsWith(key));
}

function getTTL(url) {
  for (const [key, ttl] of Object.entries(CACHE_TTL)) {
    if (url.startsWith(key)) return ttl;
  }
  return 0;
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
      console.warn(`🔄 Retry ${config.__retryCount}/${config.retry} for ${config.url} after ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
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

    // Check cache for GET requests
    if (config.method === 'get' && isCacheable(config.url)) {
      const cacheKey = getCacheKey(config);
      const cached = cache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < cached.ttl) {
        console.log(`📦 Cache HIT: ${config.url}`);
        // Return cached response by attaching to config
        config.adapter = () => Promise.resolve({
          data: cached.data,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          request: {},
        });
      } else if (cached) {
        // Stale - mark for background refresh
        config.headers['x-stale-cache'] = 'true';
      }
    }

    console.log(`📤 Request to: ${API_URL}${config.url}`);
    return config;
  },
  (error) => Promise.reject(error)
);

// ============================================
// RESPONSE INTERCEPTOR
// ============================================
API.interceptors.response.use(
  (response) => {
    console.log(
      `✅ Response from: ${response.config.baseURL}${response.config.url}`
    );

    // Cache successful GET responses
    if (
      response.config.method === 'get' &&
      isCacheable(response.config.url) &&
      response.status === 200
    ) {
      const cacheKey = getCacheKey(response.config);
      const ttl = getTTL(response.config.url);
      cache.set(cacheKey, {
        data: response.data,
        timestamp: Date.now(),
        ttl,
      });
      console.log(`📦 Cache SET: ${response.config.url} (TTL: ${ttl}ms)`);
    }

    return response;
  },
  (error) => {
    // If we had stale cache, return it on network error
    if (
      error.config?.method === 'get' &&
      isCacheable(error.config?.url) &&
      error.config?.headers?.['x-stale-cache'] === 'true'
    ) {
      const cacheKey = getCacheKey(error.config);
      const cached = cache.get(cacheKey);
      if (cached) {
        console.log(`📦 Cache FALLBACK (stale): ${error.config.url}`);
        return Promise.resolve({
          data: cached.data,
          status: 200,
          statusText: 'OK (stale)',
          headers: {},
          config: error.config,
          request: {},
        });
      }
    }

    if (error.response?.status === 401) {
      const url = error.config?.url || "";
      const isAdminRoute = url.startsWith("/api/admin") || url.startsWith("/api/auth/dashboard") || url.startsWith("/api/auth/all");
      const redirectTo = isAdminRoute ? "/admin/login" : "/auth";
      console.warn(`⚠️ Unauthorized - redirecting to ${redirectTo}`);
      storageUtils.clear();
      window.location.href = redirectTo;
    }

    return Promise.reject(error);
  }
);

// ============================================
// CACHE UTILITIES
// ============================================
export const apiCache = {
  clear: () => cache.clear(),
  clearPattern: (pattern) => {
    for (const key of cache.keys()) {
      if (key.includes(pattern)) cache.delete(key);
    }
  },
  get: (key) => cache.get(key),
};

export default API;