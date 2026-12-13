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
    } catch {
      console.warn(`localStorage blocked for ${key}, using sessionStorage`);
      try {
        sessionStorage.setItem(key, value);
      } catch {
        console.error(`Both storage methods failed for ${key}`);
      }
    }
  },

  // GET: Check localStorage first, then sessionStorage
  getItem: (key) => {
    try {
      const localValue = localStorage.getItem(key);
      if (localValue) return localValue;
    } catch {
      console.warn(`localStorage access blocked for ${key}`);
    }

    try {
      const sessionValue = sessionStorage.getItem(key);
      if (sessionValue) return sessionValue;
    } catch {
      console.warn(`sessionStorage access blocked for ${key}`);
    }

    return null;
  },

  // REMOVE: Remove from both storage methods
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      console.warn(`localStorage removeItem blocked for ${key}`);
    }

    try {
      sessionStorage.removeItem(key);
    } catch {
      console.warn(`sessionStorage removeItem blocked for ${key}`);
    }
  },

  clearAuth: () => {
    storageUtils.removeItem("token");
    storageUtils.removeItem("user");
  },

  clear: () => {
    storageUtils.clearAuth();
    for (const key of ["trazoo_session_id", "trazoo_event_queue", "tz_ignore_footprint"]) {
      storageUtils.removeItem(key);
    }
  },
};

export default storageUtils;
