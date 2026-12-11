import { createContext, useState, useEffect } from "react";
import storageUtils from "../utils/storageUtils";

/**
 * AuthContext - Global authentication state
 * 
 * Use this file to set up proper authentication in your app
 * 
 * Installation:
 * 1. Create folder: src/context/
 * 2. Create file: src/context/AuthContext.jsx
 * 3. Copy this entire code
 * 4. Update App.jsx to wrap with AuthProvider
 */

const AuthContext = createContext();

// ============================================
// AUTH PROVIDER COMPONENT
// ============================================
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // ========================================
  // CHECK IF USER IS LOGGED IN ON MOUNT
  // ========================================
  useEffect(() => {
    const checkAuth = () => {
      try {
        const token = storageUtils.getItem("token");
        const userData = storageUtils.getItem("user");

        if (token && userData) {
          setUser(JSON.parse(userData));
          setIsLoggedIn(true);
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        // Clear invalid data
        storageUtils.clear();
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // ========================================
  // LOGIN FUNCTION
  // ========================================
  const login = (userData) => {
    try {
      setUser(userData);
      setIsLoggedIn(true);

      // Store in localStorage (with sessionStorage fallback)
      storageUtils.setItem("token", userData.token);
      storageUtils.setItem("user", JSON.stringify(userData));

      return true;
    } catch (error) {
      console.error("Login failed:", error);
      return false;
    }
  };

  // ========================================
  // LOGOUT FUNCTION
  // ========================================
  const logout = () => {
    setUser(null);
    setIsLoggedIn(false);

    // Clear from localStorage
    storageUtils.clear();
  };

  // ========================================
  // UPDATE USER FUNCTION
  // ========================================
  const updateUser = (userData) => {
    try {
      setUser(userData);
      storageUtils.setItem("user", JSON.stringify(userData));
      return true;
    } catch (error) {
      console.error("Update user failed:", error);
      return false;
    }
  };

  // ========================================
  // CONTEXT VALUE
  // ========================================
  const value = {
    user,
    isLoggedIn,
    isLoading,
    login,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};