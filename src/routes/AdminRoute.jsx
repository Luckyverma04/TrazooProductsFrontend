import { Navigate } from "react-router-dom";
import storageUtils from "../utils/storageUtils";

const AdminRoute = ({ children }) => {
  // ✅ Use storageUtils instead of direct localStorage
  const rawUser = storageUtils.getItem("user");
  const token = storageUtils.getItem("token");

  // Check if user is logged in
  if (!rawUser || !token) {
    storageUtils.clearAuth();
    return <Navigate to="/admin/login" replace />;
  }

  let user;
  let role;
  try {
    user = JSON.parse(rawUser);
    // Normalize role: support both `role` string and `isAdmin` boolean
    role = String(user.role || (user.isAdmin ? "admin" : "user") || "").toLowerCase();
  } catch (error) {
    // If JSON parsing fails, redirect to admin login
    console.error("Error parsing user data:", error);
    storageUtils.clearAuth();
    return <Navigate to="/admin/login" replace />;
  }

  // Check if user is admin (case-insensitive)
  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default AdminRoute;