import { useState, useEffect } from "react";
import { X, CheckCircle2, Info, Sparkles, Loader2 } from "lucide-react";
import API from "../../config/api";
import { NEGOTIABLE_PRICING_NOTE } from "../../utils/productPricing";

const OCCASION_OPTIONS = [
  "Onboarding",
  "Diwali",
  "New Year",
  "Events",
  "Client Gift",
  "Rewards",
  "Institutional",
  "Other",
];

function extractUtmParams() {
  const params = new URLSearchParams(window.location.search);
  const utm = {
    source: params.get("utm_source") || "",
    medium: params.get("utm_medium") || "",
    campaign: params.get("utm_campaign") || "",
    term: params.get("utm_term") || "",
    content: params.get("utm_content") || "",
  };
  return utm;
}

const PackageEnquiryModal = ({
  isOpen,
  onClose,
  mode = "GIFT_PACKAGE", // "GIFT_PACKAGE" | "CUSTOM_SOURCING"
  items = [],
  kitQuantity = 50,
  estimatedPerKit = 0,
  estimatedTotal = 0,
  defaultOccasion = "Onboarding",
  onSubmittedSuccess,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    deliveryCity: "",
    neededByDate: "",
    kitQuantity: kitQuantity || 50,
    occasion: defaultOccasion || "Onboarding",
    customBrandRequest: "",
    notes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [serverResult, setServerResult] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg("");
    setServerResult(null);
    setFormData((prev) => ({
      ...prev,
      kitQuantity: kitQuantity || prev.kitQuantity || 50,
      occasion: defaultOccasion || prev.occasion || "Onboarding",
    }));
  }, [isOpen, kitQuantity, defaultOccasion]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isCustomSourcing = mode === "CUSTOM_SOURCING";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const payload = {
        enquiryType: isCustomSourcing ? "CUSTOM_SOURCING" : "GIFT_PACKAGE",
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        company: formData.company.trim(),
        deliveryCity: formData.deliveryCity.trim(),
        neededByDate: formData.neededByDate || null,
        kitQuantity: Math.max(1, parseInt(formData.kitQuantity, 10) || 50),
        occasion: formData.occasion,
        customBrandRequest: formData.customBrandRequest.trim(),
        notes: formData.notes.trim(),
        items: items.map(({ product, brandingMethod }) => ({
          productId: product._id,
          productName: product.name,
          brandingMethod: brandingMethod || "None",
        })),
        utm: extractUtmParams(),
      };

      const res = await API.post("/api/enquiries", payload);
      setServerResult(res.data);
      if (onSubmittedSuccess) {
        onSubmittedSuccess(res.data);
      }
    } catch (error) {
      console.error("Package enquiry submit error:", error);
      setErrorMsg(
        error.response?.data?.message ||
          "Could not submit your request. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          isCustomSourcing
            ? "Custom Brand & Sourcing Request"
            : "Request Proposal for Gift Package"
        }
        className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl overflow-y-auto"
      >
        {/* Warm Brand Header */}
        <div className="sticky top-0 z-10 relative overflow-hidden bg-[#B95816] px-6 py-6 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_30%,rgba(255,255,255,0.12),transparent_28%),linear-gradient(110deg,#C9681E,#A94B0D,#C15D13)]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-5 right-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X size={20} />
          </button>
          <div className="relative pr-10">
            <p className="text-xs font-bold uppercase tracking-widest text-white/80 mb-1.5">
              {isCustomSourcing
                ? "Custom Brand & Sourcing"
                : "Gift Package Proposal"}
            </p>
            <h2 className="text-2xl sm:text-3xl font-light leading-tight">
              {isCustomSourcing
                ? "Tell us the brand or item you want."
                : "Get exact bulk pricing for your kit."}
            </h2>
            <p className="mt-1.5 text-sm text-white/80">
              We respond within 1 working day with curated options, samples, and
              negotiated bulk rates.
            </p>
          </div>
        </div>

        {/* Success View */}
        {serverResult ? (
          <div className="p-6 sm:p-8 space-y-5">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-base">
                <CheckCircle2 size={22} />
                Proposal Request Received!
              </div>
              <p className="text-sm">
                Reference ID:{" "}
                <span className="font-mono font-semibold">
                  {serverResult.enquiryId}
                </span>
              </p>
              <p className="text-sm">
                Our corporate gifting team will contact you shortly with final
                brand options, customization proofs, and volume pricing.
              </p>
            </div>

            {serverResult.estimate && (
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-2.5 text-sm">
                <p className="font-bold text-gray-900">
                  Submitted Package Summary ({serverResult.estimate.kitQuantity}{" "}
                  kits)
                </p>
                <ul className="space-y-1.5 text-xs text-gray-700">
                  {serverResult.estimate.items.map((it, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2"
                    >
                      <span>
                        {it.productName}{" "}
                        {it.brandingMethod && it.brandingMethod !== "None"
                          ? `(${it.brandingMethod})`
                          : ""}
                      </span>
                      <span className="font-semibold">
                        Est. ₹{it.lineUnitTotal}/pc
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-gray-200 pt-2 flex justify-between font-bold text-gray-900">
                  <span>Server-Verified Estimate</span>
                  <span className="text-orange-600">
                    ₹
                    {Number(
                      serverResult.estimate.estimatedPerKit
                    ).toLocaleString("en-IN")}
                    /kit · Total ₹
                    {Number(
                      serverResult.estimate.estimatedTotal
                    ).toLocaleString("en-IN")}{" "}
                    + GST
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-gray-900 py-3.5 text-sm font-semibold text-white hover:bg-black"
            >
              Back to Products
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Selected Package Summary */}
            {items.length > 0 && (
              <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-orange-700">
                    Selected Gift Package ({items.length}{" "}
                    {items.length === 1 ? "item" : "items"})
                  </span>
                  <span className="text-xs font-bold text-gray-900">
                    Est. ₹{estimatedPerKit.toLocaleString("en-IN")}/kit · Total
                    Est. ₹{estimatedTotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-gray-700">
                  {items.map(({ product, brandingMethod }) => (
                    <li key={product._id} className="flex justify-between gap-2">
                      <span className="truncate font-medium">
                        • {product.name}
                      </span>
                      <span className="shrink-0 text-gray-500">
                        {brandingMethod || "None"}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="flex items-start gap-1.5 text-[11px] text-amber-900 pt-1">
                  <Info size={13} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>{NEGOTIABLE_PRICING_NOTE}</span>
                </p>
              </div>
            )}

            {/* Custom Brand / Sourcing Highlight Box */}
            <div
              className={`rounded-xl border p-4 ${
                isCustomSourcing
                  ? "border-orange-400 bg-orange-50"
                  : "border-gray-200 bg-gray-50"
              }`}
            >
              <label
                htmlFor="customBrandRequest"
                className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 mb-1.5"
              >
                <Sparkles size={15} className="text-orange-500" />
                Specific Brand or Custom Sourcing Request{" "}
                {!isCustomSourcing && (
                  <span className="text-xs font-normal text-gray-500">
                    (Optional)
                  </span>
                )}
              </label>
              <textarea
                id="customBrandRequest"
                name="customBrandRequest"
                rows={2}
                required={isCustomSourcing && items.length === 0}
                value={formData.customBrandRequest}
                onChange={handleChange}
                placeholder="e.g., Boat earbuds, Milton bottles, Wildcraft backpacks, or custom rigid gift box with magnetic lid..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            {/* Buyer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Your Name <span className="text-orange-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Phone / WhatsApp <span className="text-orange-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Work Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  name="company"
                  value={formData.company}
                  onChange={handleChange}
                  placeholder="Company / Organization"
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Kit Quantity <span className="text-orange-500">*</span>
                </label>
                <input
                  type="number"
                  name="kitQuantity"
                  min={1}
                  required
                  value={formData.kitQuantity}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Occasion
                </label>
                <select
                  name="occasion"
                  value={formData.occasion}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                >
                  {OCCASION_OPTIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Delivery City / Cities
                </label>
                <input
                  type="text"
                  name="deliveryCity"
                  value={formData.deliveryCity}
                  onChange={handleChange}
                  placeholder="e.g., Bengaluru, Pan-India"
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Needed By Date
                </label>
                <input
                  type="date"
                  name="neededByDate"
                  value={formData.neededByDate}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                Additional Notes (Budget target, packaging, logo details)
              </label>
              <textarea
                name="notes"
                rows={3}
                value={formData.notes}
                onChange={handleChange}
                placeholder="Share target budget per kit, preferred colors, or pan-India split shipping needs..."
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none resize-none"
              />
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F36F21] to-[#FF8C42] py-3.5 text-sm font-semibold text-white hover:shadow-lg transition-all disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Submitting Proposal Request...
                </>
              ) : (
                "Submit Proposal Request"
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default PackageEnquiryModal;
