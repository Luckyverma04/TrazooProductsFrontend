import { useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import API from "../config/api";
import storageUtils from "../utils/storageUtils";

const SESSION_KEY = "trazoo_session_id";
const VISITOR_KEY = "trazoo_visitor_id";
const EVENT_QUEUE_KEY = "trazoo_event_queue";
const FLUSH_INTERVAL = 5000;
const MAX_BATCH_SIZE = 20;
const MAX_QUEUE_SIZE = 100;
const IGNORE_FOOTPRINT_KEY = "tz_ignore_footprint";

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function getSessionId() {
  let s = sessionStorage.getItem(SESSION_KEY);
  if (!s) {
    s = generateId();
    sessionStorage.setItem(SESSION_KEY, s);
  }
  return s;
}

function getVisitorId() {
  let v = localStorage.getItem(VISITOR_KEY);
  if (!v) {
    v = generateId();
    localStorage.setItem(VISITOR_KEY, v);
  }
  return v;
}

function getDeviceInfo() {
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform || "",
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    language: navigator.language || "",
  };
}

function getReferrer() {
  return document.referrer || "";
}

function shouldIgnoreFootprints() {
  // Check explicit ignore flag
  if (localStorage.getItem(IGNORE_FOOTPRINT_KEY) === "true") {
    return true;
  }
  // Check if stored user is admin or associate
  try {
    const rawUser = storageUtils.getItem("user");
    if (rawUser) {
      const user = JSON.parse(rawUser);
      const role = user.role?.toLowerCase();
      if (role === "admin" || role === "associate") {
        return true;
      }
    }
  } catch {
    // Ignore parse errors
  }
  return false;
}

function queueEvent(event) {
  // Don't queue events if we should ignore footprints
  if (shouldIgnoreFootprints()) {
    return;
  }
  try {
    const q = JSON.parse(sessionStorage.getItem(EVENT_QUEUE_KEY) || "[]");
    q.push(event);
    if (q.length > MAX_QUEUE_SIZE) {
      q.splice(0, q.length - MAX_QUEUE_SIZE);
    }
    sessionStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(q));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function getQueuedEvents() {
  try {
    return JSON.parse(sessionStorage.getItem(EVENT_QUEUE_KEY) || "[]");
  } catch {
    return [];
  }
}

function sendEvents(events, useBeacon = false) {
  if (!events.length) return Promise.resolve();
  const baseUrl = API?.defaults?.baseURL || "";
  const url = `${baseUrl}/api/analytics/footprint`;

  if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
    try {
      const ok = navigator.sendBeacon(
        url,
        new Blob([JSON.stringify(events)], { type: "application/json" })
      );
      if (ok) return Promise.resolve();
    } catch {
      // Fall back to keepalive fetch
    }
  }

  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(events),
    keepalive: true,
  }).catch(() => {});
}

function flushQueue(useBeacon = false) {
  // Don't send events if we should ignore footprints
  if (shouldIgnoreFootprints()) {
    clearEventQueue();
    return Promise.resolve();
  }
  const events = getQueuedEvents();
  if (!events.length) return Promise.resolve();
  const toSend = events.splice(0, MAX_BATCH_SIZE);
  try {
    sessionStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors
  }
  return sendEvents(toSend, useBeacon);
}

function clearEventQueue() {
  try {
    sessionStorage.setItem(EVENT_QUEUE_KEY, "[]");
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Mounted once at router root to track PAGE_VIEW / PAGE_EXIT dwell time across
 * public routes and flush batches reliably without duplicating intervals.
 */
export function FootprintRouteTracker() {
  const location = useLocation();
  const activeRouteRef = useRef(null);
  const enterTimeRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      flushQueue(false);
    }, FLUSH_INTERVAL);

    const handleExitFlush = () => {
      const currentRoute = activeRouteRef.current;
      if (currentRoute && enterTimeRef.current) {
        const seconds = Math.max(
          0,
          Math.round((Date.now() - enterTimeRef.current) / 1000)
        );
        queueEvent({
          sessionId: getSessionId(),
          visitorId: getVisitorId(),
          route: currentRoute,
          pagePath: currentRoute,
          eventType: "PAGE_EXIT",
          timeSpentSeconds: seconds,
          device: getDeviceInfo(),
          referrer: getReferrer(),
        });
        enterTimeRef.current = Date.now();
      }
      flushQueue(true);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handleExitFlush();
      } else if (document.visibilityState === "visible") {
        enterTimeRef.current = Date.now();
      }
    };

    window.addEventListener("pagehide", handleExitFlush);
    window.addEventListener("beforeunload", handleExitFlush);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", handleExitFlush);
      window.removeEventListener("beforeunload", handleExitFlush);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      flushQueue(true);
    };
  }, []);

  useEffect(() => {
    const route = location.pathname + location.search;

    // Do not pollute visitor footprints with internal Admin / Associate pages
    if (
      location.pathname.startsWith("/admin") ||
      location.pathname.startsWith("/associate")
    ) {
      activeRouteRef.current = null;
      enterTimeRef.current = null;
      return undefined;
    }

    const sessionId = getSessionId();
    const visitorId = getVisitorId();
    const enterTime = Date.now();
    activeRouteRef.current = route;
    enterTimeRef.current = enterTime;

    queueEvent({
      sessionId,
      visitorId,
      route,
      pagePath: route,
      eventType: "PAGE_VIEW",
      timeSpentSeconds: 0,
      device: getDeviceInfo(),
      referrer: getReferrer(),
    });

    return () => {
      const elapsed = Math.max(0, Math.round((Date.now() - enterTime) / 1000));
      queueEvent({
        sessionId,
        visitorId,
        route,
        pagePath: route,
        eventType: "PAGE_EXIT",
        timeSpentSeconds: elapsed,
        device: getDeviceInfo(),
        referrer: getReferrer(),
      });
      flushQueue(false);
    };
  }, [location.pathname, location.search]);

  return null;
}

/**
 * Lightweight product interaction tracker hook (safe to call across any number
 * of cards/drawers without spawning duplicate intervals or page-view listeners).
 */
export function useFootprintTracker() {
  const location = useLocation();
  const route = location.pathname + location.search;

  const emitProductEvent = useCallback(
    (eventType, product, metadata = {}) => {
      if (!product) return;
      queueEvent({
        sessionId: getSessionId(),
        visitorId: getVisitorId(),
        route,
        pagePath: route,
        eventType,
        timeSpentSeconds: 0,
        productId: product._id || product.id || null,
        productName: product.name || product.fullName || product.label || "",
        category: product.category || "",
        metadata,
        device: getDeviceInfo(),
        referrer: getReferrer(),
      });
    },
    [route]
  );

  const trackProductView = useCallback(
    (product, metadata) => emitProductEvent("PRODUCT_VIEW", product, metadata),
    [emitProductEvent]
  );

  const trackProductClick = useCallback(
    (product, metadata) => emitProductEvent("PRODUCT_CLICK", product, metadata),
    [emitProductEvent]
  );

  const trackCustomizerOpen = useCallback(
    (product, metadata) => emitProductEvent("CUSTOMIZER_OPEN", product, metadata),
    [emitProductEvent]
  );

  const trackAddToPackage = useCallback(
    (product, metadata) => emitProductEvent("ADD_TO_PACKAGE", product, metadata),
    [emitProductEvent]
  );

  const flush = useCallback(() => flushQueue(false), []);

  // Purge internal footprints by calling the backend
  const purgeInternalFootprints = useCallback(async () => {
    if (typeof window === "undefined") return;
    const sessionId = sessionStorage.getItem(SESSION_KEY);
    const visitorId = localStorage.getItem(VISITOR_KEY);
    if (!sessionId && !visitorId) return;

    try {
      const baseUrl = API?.defaults?.baseURL || "";
      await fetch(`${baseUrl}/api/analytics/footprint/purge-internal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ sessionId, visitorId }),
      });
    } catch {
      // Non-blocking, ignore errors
    }
  }, []);

  return {
    trackProductView,
    trackProductClick,
    trackCustomizerOpen,
    trackAddToPackage,
    flush,
    purgeInternalFootprints,
  };
}

export function initFootprintTracker() {
  getSessionId();
  getVisitorId();
  return () => {};
}

// Export clearEventQueue for external use
export { clearEventQueue, IGNORE_FOOTPRINT_KEY, SESSION_KEY, VISITOR_KEY };

export default useFootprintTracker;
