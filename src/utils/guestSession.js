import storageUtils from "./storageUtils";

export const SESSION_KEY = "trazoo_session_id";
export const VISITOR_KEY = "trazoo_visitor_id";

export function shouldIgnoreFootprints() {
  return Boolean(storageUtils.getItem("token") || storageUtils.getItem("user")) ||
    storageUtils.getItem("tz_ignore_footprint") === "true";
}

function guestId(key) {
  if (shouldIgnoreFootprints()) return null;
  const existing = storageUtils.getItem(key);
  if (existing) return existing;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  storageUtils.setItem(key, id);
  return id;
}

export const getSessionId = () => guestId(SESSION_KEY);
export const getVisitorId = () => guestId(VISITOR_KEY);
