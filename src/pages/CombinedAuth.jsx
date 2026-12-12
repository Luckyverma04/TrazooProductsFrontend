import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";
import storageUtils from "../utils/storageUtils";
import { clearEventQueue, IGNORE_FOOTPRINT_KEY, SESSION_KEY, VISITOR_KEY } from "../hooks/useFootprintTracker";

const API = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "");

function loginDestination(role) {
  switch (role?.toLowerCase()) {
    case "admin": return "/admin/dashboard";
    case "associate": return "/associate";
    default: return "/";
  }
}

const CombinedAuth = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  // ✅ CHECK IF ALREADY LOGGED IN - Redirect to dashboard/home
  useEffect(() => {
    const token = storageUtils.getItem("token");
    const rawUser = storageUtils.getItem("user");

    if (token && rawUser) {
      try {
        const user = JSON.parse(rawUser);
        navigate(loginDestination(user.role), { replace: true });
      } catch (err) {
        console.error("Error parsing user:", err);
      }
    }
  }, [navigate]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user types
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!isLogin) {
      if (!formData.name.trim()) {
        newErrors.name = "Full name is required";
      } else if (formData.name.trim().length < 2) {
        newErrors.name = "Name must be at least 2 characters";
      }
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (!isLogin) {
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = "Please confirm your password";
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Purge footprints and set ignore flag for internal users
  const handleInternalLogin = async (user) => {
    const role = user.role?.toLowerCase();
    if (role === "admin" || role === "associate") {
      // Set ignore flag
      localStorage.setItem(IGNORE_FOOTPRINT_KEY, "true");
      // Clear any queued events
      clearEventQueue();
      // Fire non-blocking purge request
      const sessionId = sessionStorage.getItem(SESSION_KEY);
      const visitorId = localStorage.getItem(VISITOR_KEY);
      if (sessionId || visitorId) {
        try {
          await fetch(`${API}/api/analytics/footprint/purge-internal`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ sessionId, visitorId }),
          });
        } catch {
          // Non-blocking, ignore errors
        }
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);

    try {
      if (isLogin) {
        const res = await axios.post(`${API}/api/auth/login`, {
          email: formData.email,
          password: formData.password,
        });

        const { token, user } = res.data;

        // ✅ Use storageUtils instead of localStorage
        storageUtils.setItem("token", token);
        storageUtils.setItem("user", JSON.stringify(user));

        // Handle internal user footprint cleanup
        await handleInternalLogin(user, token);

        navigate(loginDestination(user.role), { replace: true });
      } else {
        await axios.post(`${API}/api/auth/register`, {
          name: formData.name,
          email: formData.email,
          password: formData.password,
        });

        // ✅ Use storageUtils instead of localStorage
        storageUtils.setItem("pendingEmail", formData.email);
        alert("Signup successful! Please verify OTP.");
        navigate("/verify-otp");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Something went wrong");
    }

    setLoading(false);
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setFormData({ name: "", email: "", password: "", confirmPassword: "" });
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrors({});
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center px-4 py-8">
      {/* CENTERED BOX */}
      <div className="w-full max-w-sm bg-white border border-[#DED8D2] rounded-2xl p-8 shadow-sm">
        
        {/* LOGO */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-[#DF4607] rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">T</span>
          </div>
          <h1 className="text-2xl font-bold text-[#111111]">Trazoo</h1>
        </div>

        {/* HEADING */}
        <h2 className="text-2xl font-semibold text-[#111111] mb-2">
          {isLogin ? "Sign In" : "Create Account"}
        </h2>
        <p className="text-sm text-[#6E6A67] mb-6">
          {isLogin
            ? "Access your Trazoo dashboard"
            : "Join Trazoo today"}
        </p>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* NAME (Register only) */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-[#111111] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange("name", e.target.value)}
                placeholder="Your name"
                className={`w-full px-4 py-2.5 border rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all ${
                  errors.name ? "border-red-500" : "border-[#DED8D2]"
                }`}
                required
              />
              {errors.name && (
                <p className="mt-1 flex items-center gap-1 text-red-500 text-xs">
                  <AlertCircle size={12} /> {errors.name}
                </p>
              )}
            </div>
          )}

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
                placeholder="you@example.com"
                className={`w-full px-4 py-2.5 pl-10 border rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all ${
                  errors.email ? "border-red-500" : "border-[#DED8D2]"
                }`}
                required
              />
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6A67]" />
            </div>
            {errors.email && (
              <p className="mt-1 flex items-center gap-1 text-red-500 text-xs">
                <AlertCircle size={12} /> {errors.email}
              </p>
            )}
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
                className={`w-full px-4 py-2.5 pl-10 pr-10 border rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all ${
                  errors.password ? "border-red-500" : "border-[#DED8D2]"
                }`}
                required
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
            {errors.password && (
              <p className="mt-1 flex items-center gap-1 text-red-500 text-xs">
                <AlertCircle size={12} /> {errors.password}
              </p>
            )}
          </div>

          {/* CONFIRM PASSWORD (Register only) */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-[#111111] mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={(e) => handleChange("confirmPassword", e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-4 py-2.5 pl-10 pr-10 border rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all ${
                    errors.confirmPassword ? "border-red-500" : "border-[#DED8D2]"
                  }`}
                  required
                />
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6A67]" />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6A67] hover:text-[#111111]"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 flex items-center gap-1 text-red-500 text-xs">
                  <AlertCircle size={12} /> {errors.confirmPassword}
                </p>
              )}
            </div>
          )}

          {/* FORGOT PASSWORD (Login only) */}
          {isLogin && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="text-sm text-[#DF4607] hover:underline font-medium"
              >
                Forgot Password?
              </button>
            </div>
          )}

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 bg-[#DF4607] hover:bg-[#C93E05] text-white py-2.5 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50"
          >
            {loading ? "Processing..." : isLogin ? "Sign In" : "Create Account"}
          </button>
        </form>

        {/* TOGGLE MODE */}
        <div className="mt-6 text-center">
          <p className="text-sm text-[#6E6A67]">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={toggleMode}
              className="text-[#DF4607] font-semibold hover:underline"
            >
              {isLogin ? "Sign up" : "Sign in"}
            </button>
          </p>
        </div>

        {/* FOOTER */}
        <div className="mt-6 pt-6 border-t border-[#DED8D2] text-center text-xs text-[#6E6A67]">
          <p>© 2025 Trazoo. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

export default CombinedAuth;