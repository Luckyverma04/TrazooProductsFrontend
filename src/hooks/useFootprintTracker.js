import { useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import API from "../config/api";
import { getSessionId, getVisitorId, shouldIgnoreFootprints, SESSION_KEY, VISITOR_KEY } from "../utils/guestSession";

const EVENT_QUEUE_KEY = "trazoo_event_queue";
const FLUSH_INTERVAL = 5000;
const MAX_BATCH_SIZE = 20;
const MAX_QUEUE_SIZE = 100;
const IGNORE_FOOTPRINT_KEY = "tz_ignore_footprint";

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

function queueEvent(event) {
  // Don't queue events if we should ignore footprints
  if (shouldIgnoreFootprints()) {
    return;
  }
  try {
    const q = JSON.parse(sessionStorage.getItem(EVENT_QUEUE_KEY) || "[]");
    const entry = { ...event, occurredAt: new Date().toISOString() };
    if (new Blob([JSON.stringify(entry)]).size > 8192) return;
    q.push(entry);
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
    const events = JSON.parse(sessionStorage.getItem(EVENT_QUEUE_KEY) || "[]");
    return Array.isArray(events) ? events.slice(-MAX_QUEUE_SIZE) : [];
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
  const sends = [];
  do {
    const chunk = [];
    let bytes = 2;
    while (events.length && chunk.length < MAX_BATCH_SIZE) {
      const size = new Blob([JSON.stringify(events[0])]).size;
      if (size > 8192) {
        events.shift();
        continue;
      }
      if (bytes + size + 1 > 48000) break;
      bytes += size + 1;
      chunk.push(events.shift());
    }
    sends.push(sendEvents(chunk, useBeacon));
  } while (useBeacon && events.length);
  try {
    sessionStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(events));
  } catch {
    clearEventQueue();
  }
  return Promise.all(sends);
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
  const activeSessionRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      flushQueue(false);
    }, FLUSH_INTERVAL);

    const handleExitFlush = () => {
      if (shouldIgnoreFootprints()) {
        clearEventQueue();
        return;
      }
      const currentRoute = activeRouteRef.current;
      if (currentRoute && enterTimeRef.current && activeSessionRef.current === getSessionId()) {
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
        enterTimeRef.current = null;
      }
      flushQueue(true);
    };

    const resetOnSignIn = event => {
      if (event.key === "token" && event.newValue) {
        activeRouteRef.current = null;
        activeSessionRef.current = null;
        enterTimeRef.current = null;
        clearEventQueue();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handleExitFlush();
      } else if (document.visibilityState === "visible") {
        enterTimeRef.current = Date.now();
      }
    };

    window.addEventListener("storage", resetOnSignIn);
    window.addEventListener("pagehide", handleExitFlush);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", resetOnSignIn);
      window.removeEventListener("pagehide", handleExitFlush);

      document.removeEventListener("visibilitychange", handleVisibilityChange);
      flushQueue(true);
    };
  }, []);

  useEffect(() => {
    const route = location.pathname + location.search;

    // Do not pollute visitor footprints with internal Admin / Associate pages
    if (
      shouldIgnoreFootprints() ||
      location.pathname.startsWith("/reset-password") ||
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
    activeSessionRef.current = sessionId;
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
      if (!enterTimeRef.current || getSessionId() !== sessionId) return;
      const elapsed = Math.max(0, Math.round((Date.now() - enterTimeRef.current) / 1000));
      enterTimeRef.current = null;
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
      if (!product || shouldIgnoreFootprints()) return;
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
  if (!shouldIgnoreFootprints()) {
    getSessionId();
    getVisitorId();
  }
  return () => {};
}

// Export clearEventQueue for external use
export { clearEventQueue, IGNORE_FOOTPRINT_KEY, SESSION_KEY, VISITOR_KEY };

export default useFootprintTracker;
