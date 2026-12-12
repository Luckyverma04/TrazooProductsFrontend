import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { Mail, AlertCircle, CheckCircle, Loader2 } from "lucide-react";

const API = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "");

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address");
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post(`${API}/api/auth/forgot-password`, { email });
      
      setSubmitted(true);
      setSuccess(res.data.message || "Request received.");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    navigate("/auth");
  };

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

        {/* HEADING */}
        <h2 className="text-2xl font-semibold text-[#111111] mb-2">
          {submitted ? "Check Your Email" : "Forgot Password"}
        </h2>
        <p className="text-sm text-[#6E6A67] mb-6">
          {submitted
            ? "If a reset link arrives, use it to choose a new password."
            : "Enter your email and we'll send you a link to reset your password."}
        </p>

        {!submitted && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* EMAIL */}
            <div>
              <label className="block text-sm font-medium text-[#111111] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full px-4 py-2.5 pl-10 border rounded-lg bg-white text-[#111111] placeholder-[#9A9691] text-sm focus:outline-none focus:ring-2 focus:ring-[#DF4607] focus:border-transparent transition-all ${
                    error ? "border-red-500" : "border-[#DED8D2]"
                  }`}
                  required
                  disabled={loading}
                />
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6A67]" />
              </div>
              {error && (
                <p className="mt-1 flex items-center gap-1 text-red-500 text-xs">
                  <AlertCircle size={12} /> {error}
                </p>
              )}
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
                  Sending...
                </span>
              ) : (
                "Send Reset Link"
              )}
            </button>
          </form>
        )}

        {submitted && (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 text-green-600">
              <CheckCircle size={24} />
              <span className="text-sm font-medium">Request received</span>
            </div>
            <p className="text-sm text-[#6E6A67] text-center">{success}</p>
            <p className="text-xs text-[#9A9691] text-center">
              If you don't see the email, check your spam folder or{" "}
              <button
                onClick={() => setSubmitted(false)}
                className="text-[#DF4607] hover:underline"
              >
                try again
              </button>
            </p>
          </div>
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

        {/* FOOTER */}
        <div className="mt-6 pt-6 border-t border-[#DED8D2] text-center text-xs text-[#6E6A67]">
          <p>© 2025 Trazoo. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;