import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";
import storageUtils from "../../utils/storageUtils";
import { API_URL } from "../../config/api";
import { clearEventQueue, IGNORE_FOOTPRINT_KEY, SESSION_KEY, VISITOR_KEY } from "../../hooks/useFootprintTracker";

const AdminLogin = () => {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  // ✅ CHECK IF ALREADY LOGGED IN AS ADMIN - Redirect to dashboard
  useEffect(() => {
    const token = storageUtils.getItem("token");
    const rawUser = storageUtils.getItem("user");

    if (token && rawUser) {
      try {
        const user = JSON.parse(rawUser);
        const role = user.role?.toLowerCase();

        if (role === "admin") {
          navigate("/admin/dashboard", { replace: true });
        }
      } catch (err) {
        console.error("Error parsing user:", err);
      }
    }
  }, [navigate]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError("");
  };

  // Purge footprints and set ignore flag
  const handleInternalLogin = async () => {
    // Set ignore flag
    localStorage.setItem(IGNORE_FOOTPRINT_KEY, "true");
    // Clear any queued events
    clearEventQueue();
    // Fire non-blocking purge request
    const sessionId = sessionStorage.getItem(SESSION_KEY);
    const visitorId = localStorage.getItem(VISITOR_KEY);
    if (sessionId || visitorId) {
      try {
        await fetch(`${API_URL}/api/analytics/footprint/purge-internal`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ sessionId, visitorId }),
        });
      } catch {
        // Non-blocking, ignore errors
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Login failed");
      }

      const { token, user } = data;

      // Normalize role: support both `role` string and `isAdmin` boolean from backend
      const normalizedUser = {
        ...user,
        role: user.role || (user.isAdmin ? "admin" : "user"),
      };

      // Verify admin role (case-insensitive)
      if (normalizedUser.role.toLowerCase() !== "admin") {
        throw new Error("Admin access required");
      }

      storageUtils.setItem("token", token);
      storageUtils.setItem("user", JSON.stringify(normalizedUser));

      // Handle internal user footprint cleanup
      await handleInternalLogin(normalizedUser, token);

      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center px-4 py-8">
      <AdminLoginForm 
        formData={formData} 
        handleChange={handleChange} 
        handleSubmit={handleSubmit} 
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        loading={loading}
        error={error}
        navigate={navigate}
      />
    </div>
  );
};

export default AdminLogin;

// ============================================
// ADMIN LOGIN FORM COMPONENT (Separate for readability)
// ============================================
const AdminLoginForm = ({ 
  formData, 
  handleChange, 
  handleSubmit, 
  showPassword, 
  setShowPassword, 
  loading, 
  error, 
  navigate 
}) => (
  <div className="w-full max-w-sm bg-white border border-[#DED8D2] rounded-2xl p-8 shadow-sm">
    
    {/* LOGO */}
    <div className="flex items-center gap-3 mb-8">
      <div className="w-10 h-10 bg-[#DF4607] rounded-lg flex items-center justify-center">
        <span className="text-white font-bold text-lg">T</span>
      </div>
      <h1 className="text-2xl font-bold text-[#111111]">Trazoo Admin</h1>
    </div>

    {/* HEADING */}
    <h2 className="text-2xl font-semibold text-[#111111] mb-2">
      Admin Sign In
    </h2>
    <p className="text-sm text-[#6E6A67] mb-6">
      Access the admin dashboard
    </p>

    {/* ERROR MESSAGE */}
    {error && (
      <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
        <AlertCircle size={18} className="shrink-0" />
        <span>{error}</span>
      </div>
    )}

    {/* FORM */}
    <form onSubmit={handleSubmit} className="space-y-4">
      
      {/* EMAIL */}
      <div>
        <label className="block text-sm font-medium text-[#111111] mb-1.5">
          Email Address
        </label>
        <div className="relative">
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
            placeholder="admin@trazoo.com"
            className="w-full px-4 py-2.5 pl-10 border border-[#DED8D2] rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all"
            required
            autoComplete="email"
          />
          <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6A67]" />
        </div>
      </div>

      {/* PASSWORD */}
      <div>
        <label className="block text-sm font-medium text-[#111111] mb-1.5">
          Password
        </label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={formData.password}
            onChange={(e) => handleChange("password", e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-2.5 pl-10 pr-10 border border-[#DED8D2] rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all"
            required
            autoComplete="current-password"
          />
          <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6A67]" />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6A67] hover:text-[#111111]"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {/* SUBMIT BUTTON */}
      <button
        type="submit"
        disabled={loading}
        className="w-full mt-6 bg-[#DF4607] hover:bg-[#C93E05] text-white py-2.5 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50"
      >
        {loading ? "Signing In..." : "Sign In"}
      </button>
    </form>

    {/* BACK TO SITE */}
    <div className="mt-6 text-center">
      <p className="text-sm text-[#6E6A67]">
        <button
          onClick={() => navigate("/")}
          className="text-[#DF4607] font-semibold hover:underline"
        >
          ← Back to Website
        </button>
      </p>
    </div>

    {/* FOOTER */}
    <div className="mt-6 pt-6 border-t border-[#DED8D2] text-center text-xs text-[#6E6A67]">
      <p>© 2025 Trazoo Global LLP. Admin access only.</p>
    </div>
  </div>
);