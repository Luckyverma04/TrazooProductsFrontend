// ✅ UTILITY: Safe storage access (localStorage + sessionStorage fallback)

export const storageUtils = {
  // SET: Try localStorage, fallback to sessionStorage
  setItem: (key, value) => {
    if (key === "token" && value) {
      storageUtils.removeItem("trazoo_session_id");
      storageUtils.removeItem("trazoo_event_queue");
    }
    try {
      localStorage.setItem(key, value);
    } catch (_err) {
      console.warn(`localStorage blocked for ${key}, using sessionStorage`);
      try {
        sessionStorage.setItem(key, value);
      } catch (_sessionErr) {
        console.error(`Both storage methods failed for ${key}`);
      }
    }
  },

  // GET: Check localStorage first, then sessionStorage
  getItem: (key) => {
    try {
      const localValue = localStorage.getItem(key);
      if (localValue) return localValue;
    } catch (_err) {
      console.warn(`localStorage access blocked for ${key}`);
    }

    try {
      const sessionValue = sessionStorage.getItem(key);
      if (sessionValue) return sessionValue;
    } catch (_err) {
      console.warn(`sessionStorage access blocked for ${key}`);
    }

    return null;
  },

  // REMOVE: Remove from both storage methods
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (_err) {
      console.warn(`localStorage removeItem blocked for ${key}`);
    }

    try {
      sessionStorage.removeItem(key);
    } catch (_err) {
      console.warn(`sessionStorage removeItem blocked for ${key}`);
    }
  },

  clearAuth: () => {
    storageUtils.removeItem("token");
    storageUtils.removeItem("user");
  },

  // CLEAR: Clear both storage methods
  clear: () => {
    try {
      localStorage.clear();
    } catch (_err) {
      console.warn("localStorage clear blocked");
    }

    try {
      sessionStorage.clear();
    } catch (_err) {
      console.warn("sessionStorage clear blocked");
    }
  },
};

export default storageUtils;