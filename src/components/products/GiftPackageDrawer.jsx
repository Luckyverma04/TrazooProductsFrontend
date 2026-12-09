import { useEffect } from "react";
import {
  X,
  Trash2,
  AlertTriangle,
  Info,
  Package,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  getProductImageUrl,
  getFallbackProductImage,
  getCustomizationMethods,
  getIndicativeUnitPrice,
  getCustomizationCost,
  getProductMoq,
  NEGOTIABLE_PRICING_NOTE,
} from "../../utils/productPricing";

const QTY_PRESETS = [25, 50, 100, 250, 500];

const GiftPackageDrawer = ({
  isOpen,
  onClose,
  items,
  kitQuantity,
  onChangeQuantity,
  onChangeBranding,
  onRemoveItem,
  onClearPackage,
  onRequestProposal,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const safeQty = Math.max(1, Number(kitQuantity) || 1);

  const lineItems = items.map(({ product, brandingMethod }) => {
    const basePrice = getIndicativeUnitPrice(product, safeQty);
    const brandingCost = getCustomizationCost(product, brandingMethod);
    const lineTotal = basePrice + brandingCost;
    const moq = getProductMoq(product);
    const methods = getCustomizationMethods(product);
    return {
      product,
      brandingMethod,
      basePrice,
      brandingCost,
      lineTotal,
      moq,
      methods,
      belowMoq: safeQty < moq,
    };
  });

  const estimatedPerKit = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const estimatedTotal = estimatedPerKit * safeQty;
  const highestMoq = lineItems.reduce((max, item) => Math.max(max, item.moq), 0);
  const moqWarnings = lineItems.filter((item) => item.belowMoq);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Custom Gift Package Builder"
        className="relative z-10 flex h-full w-full sm:max-w-xl flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <Package size={18} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Your Gift Package ({items.length}{" "}
                {items.length === 1 ? "item" : "items"})
              </h2>
              <p className="text-xs text-gray-500">
                Pick branding per item and set your total kit quantity
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close package drawer"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Kit Quantity Selector */}
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="kit-quantity-input"
                className="text-sm font-bold text-gray-900"
              >
                Total Kit Quantity
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="kit-quantity-input"
                  type="number"
                  min={1}
                  step={1}
                  value={kitQuantity}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "") {
                      onChangeQuantity("");
                    } else {
                      onChangeQuantity(Math.max(1, parseInt(val, 10) || 1));
                    }
                  }}
                  onBlur={() => {
                    if (!kitQuantity || Number(kitQuantity) < 1) {
                      onChangeQuantity(50);
                    }
                  }}
                  className="w-24 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-right text-sm font-bold text-gray-900 focus:border-orange-500 focus:outline-none"
                />
                <span className="text-xs font-medium text-gray-600">kits</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {QTY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeQuantity(preset)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    Number(kitQuantity) === preset
                      ? "bg-orange-500 text-white"
                      : "bg-white border border-gray-200 text-gray-700 hover:border-orange-300"
                  }`}
                >
                  {preset} kits
                </button>
              ))}
            </div>

            {/* Helpful MOQ Validation */}
            {moqWarnings.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle
                  size={16}
                  className="text-amber-600 shrink-0 mt-0.5"
                />
                <div className="space-y-1.5">
                  <p className="font-semibold">
                    Some items have a higher standard MOQ than {safeQty} kits:
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {moqWarnings.map((w) => (
                      <li key={w.product._id}>
                        {w.product.name} (Min. {w.moq} pcs)
                      </li>
                    ))}
                  </ul>
                  <div className="pt-0.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeQuantity(highestMoq)}
                      className="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                    >
                      Set Quantity to {highestMoq} kits
                    </button>
                    <span className="text-[11px] text-amber-800">
                      Or submit anyway — we&apos;ll confirm sourcing options.
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Selected Items */}
          {lineItems.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-gray-600 mb-3">
                Your gift package is empty. Add 3–5 products from the catalog to
                build a kit.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest text-gray-500">
                  Selected Items
                </span>
                <button
                  type="button"
                  onClick={onClearPackage}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  Clear All
                </button>
              </div>

              {lineItems.map(
                ({
                  product,
                  brandingMethod,
                  basePrice,
                  brandingCost,
                  lineTotal,
                  moq,
                  methods,
                  belowMoq,
                }) => (
                  <div
                    key={product._id}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      belowMoq
                        ? "border-amber-300 bg-amber-50/30"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <div className="flex gap-3">
                      <img
                        src={getProductImageUrl(product)}
                        alt={product.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getFallbackProductImage(
                            product.category
                          );
                        }}
                        className="h-16 w-16 rounded-xl object-cover bg-gray-100 shrink-0 border border-gray-200"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-semibold text-gray-900 leading-snug">
                              {product.name}
                            </h4>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              {product.category} · MOQ {moq} pcs
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(product._id)}
                            aria-label={`Remove ${product.name}`}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {/* Branding selector + Line estimate */}
                        <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Sparkles
                              size={13}
                              className="text-orange-500 shrink-0"
                            />
                            <select
                              aria-label={`Branding method for ${product.name}`}
                              value={brandingMethod}
                              onChange={(e) =>
                                onChangeBranding(product._id, e.target.value)
                              }
                              className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 focus:border-orange-500 focus:outline-none"
                            >
                              {methods.map((m) => (
                                <option key={m.method} value={m.method}>
                                  {m.method} (+₹{m.indicativeCostPerUnit}/pc)
                                </option>
                              ))}
                              <option value="None">No Branding (+₹0)</option>
                            </select>
                          </div>

                          <div className="text-right">
                            <p className="text-xs font-bold text-gray-900">
                              Est. ₹{lineTotal.toLocaleString("en-IN")}/pc
                            </p>
                            <p className="text-[11px] text-gray-500">
                              Base ₹{basePrice} + Branding ₹{brandingCost}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* Totals & Disclaimer */}
          {lineItems.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Estimated Price per Kit</span>
                <span className="font-bold text-gray-900">
                  Est. ₹{estimatedPerKit.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-gray-200 pt-2.5">
                <span className="text-sm font-semibold text-gray-900">
                  Estimated Total ({safeQty} kits)
                </span>
                <span className="text-lg font-bold text-orange-600">
                  Est. ₹{estimatedTotal.toLocaleString("en-IN")}{" "}
                  <span className="text-xs font-medium text-gray-500">
                    + GST
                  </span>
                </span>
              </div>

              <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 leading-relaxed">
                <Info size={15} className="text-amber-600 shrink-0 mt-0.5" />
                <p>{NEGOTIABLE_PRICING_NOTE}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {lineItems.length > 0 && (
          <div className="border-t border-gray-200 bg-white px-5 py-4">
            <button
              type="button"
              onClick={onRequestProposal}
              className="min-h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors shadow-sm"
            >
              Request Proposal for This Package
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default GiftPackageDrawer;
