import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle, Loader2 } from "lucide-react";

const API = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "");

const ResetPassword = () => {
  const navigate = useNavigate();
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [validToken, setValidToken] = useState(true);
  const [checkingToken, setCheckingToken] = useState(true);

  useEffect(() => {
    setCheckingToken(false);
  }, [token]);

  const validateForm = () => {
    if (!password) {
      setError("Password is required");
      return false;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return false;
    }
    if (!confirmPassword) {
      setError("Please confirm your password");
      return false;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return false;
    }
    setError("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    if (!token) {
      setError("Invalid reset link");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axios.post(`${API}/api/auth/reset-password/${token}`, {
        password,
        confirmPassword,
      });

      setSuccess(true);
      setTimeout(() => {
        navigate("/auth");
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired reset link. Please request a new one.");
      setValidToken(false);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    navigate("/auth");
  };

  const handleRequestNewLink = () => {
    navigate("/forgot-password");
  };

  if (checkingToken) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-sm bg-white border border-[#DED8D2] rounded-2xl p-8 shadow-sm">
          <div className="flex items-center justify-center gap-2">
            <Loader2 size={24} className="animate-spin text-[#DF4607]" />
            <span className="text-sm text-[#6E6A67]">Verifying reset link...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm bg-white border border-[#DED8D2] rounded-2xl p-8 shadow-sm">
        {/* LOGO */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-[#DF4607] rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">T</span>
          </div>
          <h1 className="text-2xl font-bold text-[#111111]">Trazoo</h1>
        </div>

        {!success ? (
          <>
            {/* HEADING */}
            <h2 className="text-2xl font-semibold text-[#111111] mb-2">
              {!validToken ? "Invalid Link" : "Reset Password"}
            </h2>
            <p className="text-sm text-[#6E6A67] mb-6">
              {!validToken
                ? "This password reset link is invalid or has expired."
                : "Enter your new password below. It must be at least 6 characters."}
            </p>

            {!validToken ? (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-red-600">
                  <AlertCircle size={24} />
                  <span className="text-sm font-medium">Link Expired</span>
                </div>
                <p className="text-sm text-[#6E6A67] text-center">
                  This reset link has expired or is invalid. Please request a new one.
                </p>
                <button
                  onClick={handleRequestNewLink}
                  className="w-full bg-[#DF4607] hover:bg-[#C93E05] text-white py-2.5 rounded-lg font-semibold text-sm transition-colors"
                >
                  Request New Link
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* PASSWORD */}
                <div>
                  <label className="block text-sm font-medium text-[#111111] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full px-4 py-2.5 pl-10 pr-10 border rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all ${
                        error ? "border-red-500" : "border-[#DED8D2]"
                      }`}
                      required
                      disabled={loading}
                      autoComplete="new-password"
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
                  {error && (
                    <p className="mt-1 flex items-center gap-1 text-red-500 text-xs">
                      <AlertCircle size={12} /> {error}
                    </p>
                  )}
                </div>

                {/* CONFIRM PASSWORD */}
                <div>
                  <label className="block text-sm font-medium text-[#111111] mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full px-4 py-2.5 pl-10 pr-10 border rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all ${
                        error ? "border-red-500" : "border-[#DED8D2]"
                      }`}
                      required
                      disabled={loading}
                      autoComplete="new-password"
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
                </div>

                {/* SUBMIT BUTTON */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-6 bg-[#DF4607] hover:bg-[#C93E05] text-white py-2.5 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      Resetting...
                    </span>
                  ) : (
                    "Reset Password"
                  )}
                </button>
              </form>
            )}

            {/* BACK TO LOGIN */}
            <div className="mt-6 text-center">
              <button
                onClick={handleBackToLogin}
                className="text-sm text-[#6E6A67] hover:text-[#DF4607] font-medium transition-colors"
              >
                ← Back to Sign In
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 text-green-600">
              <CheckCircle size={24} />
              <span className="text-sm font-medium">Password Reset!</span>
            </div>
            <p className="text-sm text-[#6E6A67]">
              Your password has been successfully reset. Redirecting to sign in...
            </p>
            <div className="flex justify-center">
              <Loader2 size={24} className="animate-spin text-[#DF4607]" />
            </div>
          </div>
        )}

        {/* FOOTER */}
        <div className="mt-6 pt-6 border-t border-[#DED8D2] text-center text-xs text-[#6E6A67]">
          <p>© 2025 Trazoo. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;