import { Navigate } from "react-router-dom";
import storageUtils from "../utils/storageUtils";

const AssociateRoute = ({ children }) => {
  // ✅ Use storageUtils instead of direct localStorage
  const rawUser = storageUtils.getItem("user");
  const token = storageUtils.getItem("token");

  if (!rawUser || !token) {
    return <Navigate to="/auth" replace />;
  }

  let user;
  let role;
  try {
    user = JSON.parse(rawUser);
    role = String(user.role || "").toLowerCase();
  } catch (error) {
    // If JSON parsing fails, redirect to auth
    console.error("Error parsing user data:", error);
    storageUtils.clear();
    return <Navigate to="/auth" replace />;
  }

  // Allow admin and associate roles (admin can access associate pages too)
  if (role !== "associate" && role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default AssociateRoute;