import { useState, useEffect } from "react";
import {
  X,
  Clock,
  Layers,
  Receipt,
  MessageCircle,
  Plus,
  Check,
  Info,
  Sparkles,
} from "lucide-react";
import {
  getSortedPricingTiers,
  getCustomizationMethods,
  getCustomizationCost,
  getIndicativeUnitPrice,
  formatTierRange,
  getProductMoq,
  buildWhatsAppProductUrl,
  NEGOTIABLE_PRICING_NOTE,
} from "../../utils/productPricing";
import ProductImage from "./ProductImage";
import { useFootprintTracker } from "../../hooks/useFootprintTracker";

const ProductQuickViewDrawer = ({
  product,
  isOpen,
  onClose,
  kitQuantity,
  existingPackageItem,
  onAddOrUpdatePackage,
}) => {
  const { trackProductView, trackCustomizerOpen } = useFootprintTracker();
  const [methodSelection, setMethodSelection] = useState({
    productId: null,
    method: null,
  });

  useEffect(() => {
    if (!isOpen) return;
    trackProductView(product);
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, product, trackProductView]);

  if (!isOpen || !product) return null;

  const moq = getProductMoq(product);
  const tiers = getSortedPricingTiers(product);
  const methods = getCustomizationMethods(product);
  const defaultMethod =
    existingPackageItem?.brandingMethod || methods[0]?.method || "None";
  const selectedMethod =
    methodSelection.productId === product._id && methodSelection.method
      ? methodSelection.method
      : defaultMethod;
  const setSelectedMethod = (method) =>
    setMethodSelection({ productId: product._id, method });
  const previewQty = Math.max(kitQuantity || moq, moq);
  const unitBaseAtQty = getIndicativeUnitPrice(product, previewQty);
  const brandingCost = getCustomizationCost(product, selectedMethod);
  const unitTotalAtQty = unitBaseAtQty + brandingCost;
  const whatsappUrl = buildWhatsAppProductUrl(product, selectedMethod);

  const handleAdd = () => {
    onAddOrUpdatePackage(product, selectedMethod);
    onClose();
  };
  
  const handleMethodSelect = (method) => {
    setSelectedMethod(method);
    trackCustomizerOpen(product);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer (full-screen on mobile, slide-over on sm+) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="relative z-10 flex h-full w-full sm:max-w-xl flex-col bg-white shadow-2xl"
      >
        {/* Sticky Top Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 bg-white">
          <div className="min-w-0 pr-3">
            <p className="text-[11px] font-bold uppercase tracking-widest text-orange-600">
              {product.category}
              {product.subCategory ? ` · ${product.subCategory}` : ""}
            </p>
            <h2 className="text-lg font-bold text-gray-900 truncate">
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Product Hero */}
          <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 items-start">
            <div className="aspect-square w-full sm:w-[180px] rounded-xl overflow-hidden bg-[#f1ece2] border border-gray-200">
              <ProductImage
                product={product}
                className="w-full h-full object-contain p-2"
                loading="eager"
              />
            </div>

            <div className="space-y-2.5">
              {product.brand && (
                <p className="text-xs font-medium text-gray-500">
                  Brand Options:{" "}
                  <span className="text-gray-800 font-semibold">
                    {product.brand}
                  </span>
                </p>
              )}

              <p className="text-sm text-gray-700 leading-relaxed">
                {product.shortDescription || product.description}
              </p>

              {product.spec && (
                <p className="text-xs text-gray-600">
                  <span className="font-semibold text-gray-800">Specs:</span>{" "}
                  {product.spec}
                </p>
              )}

              {/* Quick Meta Badges */}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-800">
                  <Layers size={13} className="text-orange-500" />
                  MOQ: {moq} pcs
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-800">
                  <Clock size={13} className="text-orange-500" />
                  Dispatch: {product.dispatchSla || "3–5 days"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-800">
                  <Receipt size={13} className="text-orange-500" />
                  GST {product.gstRate ?? 18}%
                  {product.hsnCode ? ` · HSN ${product.hsnCode}` : ""}
                </span>
              </div>

              {Array.isArray(product.occasionTags) &&
                product.occasionTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {product.occasionTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-[11px] font-medium text-orange-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
            </div>
          </div>

          {/* Indicative Bulk Pricing Table */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2.5">
              Indicative Bulk Pricing (Base Product)
            </h3>
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs font-semibold text-gray-600">
                  <tr>
                    <th className="px-4 py-2.5">Order Quantity</th>
                    <th className="px-4 py-2.5 text-right">
                      Indicative Unit Price
                    </th>
                    <th className="px-4 py-2.5 text-right">
                      With Selected Branding
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {tiers.map((tier, idx) => {
                    const base = Number(tier.indicativeUnitPrice || 0);
                    const total = base + brandingCost;
                    return (
                      <tr key={idx}>
                        <td className="px-4 py-2.5 font-medium text-gray-900">
                          {formatTierRange(tier)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-gray-700">
                          Est. ₹{base.toLocaleString("en-IN")}/pc
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-orange-600">
                          Est. ₹{total.toLocaleString("en-IN")}/pc
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Negotiable Pricing Note */}
            <div className="mt-3 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 leading-relaxed">
              <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <p>{NEGOTIABLE_PRICING_NOTE}</p>
            </div>
          </div>

          {/* Customization Methods Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 flex items-center gap-1.5">
                <Sparkles size={13} className="text-orange-500" />
                Select Customization / Branding Method
              </h3>
              <span className="text-xs text-gray-500">
                Est. ₹{unitTotalAtQty.toLocaleString("en-IN")}/pc at {previewQty} pcs
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {methods.map((m) => {
                const active = selectedMethod === m.method;
                return (
                  <button
                    key={m.method}
                    type="button"
                    onClick={() => handleMethodSelect(m.method)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition-all ${
                      active
                        ? "border-orange-500 bg-orange-50 ring-1 ring-orange-500"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <span className="font-semibold text-gray-900">
                      {m.method}
                    </span>
                    <span className="text-xs font-semibold text-orange-600">
                      +₹{Number(m.indicativeCostPerUnit || 0)}/pc
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleMethodSelect("None")}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition-all ${
                  selectedMethod === "None"
                    ? "border-orange-500 bg-orange-50 ring-1 ring-orange-500"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <span className="font-semibold text-gray-900">No Branding</span>
                <span className="text-xs font-semibold text-gray-500">+₹0/pc</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="border-t border-gray-200 bg-gray-50 px-5 py-4 space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-11 w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
          >
            <MessageCircle size={18} />
            Chat on WhatsApp
          </a>

          <button
            type="button"
            onClick={handleAdd}
            className="min-h-11 w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600 transition-colors shadow-sm"
          >
            {existingPackageItem ? (
              <>
                <Check size={18} />
                Update in Gift Package
              </>
            ) : (
              <>
                <Plus size={18} />
                Add to Gift Package
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductQuickViewDrawer;
