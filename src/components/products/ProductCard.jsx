import { Clock, Layers, Sparkles, Check, Plus, Eye } from "lucide-react";
import ProductImage from "./ProductImage";
import { memo, useCallback } from "react";
import {
  getBestBulkDisplay,
  getCustomizationMethods,
  getProductMoq,
} from "../../utils/productPricing";
import { useFootprintTracker } from "../../hooks/useFootprintTracker";

const ProductCard = memo(({ product, isInPackage, onQuickView, onTogglePackage }) => {
  const { trackProductClick } = useFootprintTracker();
  const moq = getProductMoq(product);
  const bulkDisplay = getBestBulkDisplay(product);
  const methods = getCustomizationMethods(product);
  const brandingSummary =
    methods.length > 0
      ? methods
          .slice(0, 2)
          .map((m) => m.method)
          .join(" • ") + (methods.length > 2 ? ` +${methods.length - 2}` : "")
      : "Custom Branding";

  // Stable callback for quick view - product is captured in closure
  const handleOpenQuickView = useCallback(() => {
    trackProductClick(product);
    onQuickView(product);
  }, [product, trackProductClick, onQuickView]);

  // Stable callback for toggle package - product is captured in closure
  const handleTogglePackage = useCallback(() => {
    onTogglePackage(product);
  }, [product, onTogglePackage]);

  return (
    <article className="group flex flex-col border border-gray-200 rounded-2xl overflow-hidden bg-white hover:shadow-lg hover:border-orange-200 transition-all duration-200">
      {/* Image + Badges */}
      <button
        type="button"
        onClick={handleOpenQuickView}
        className="relative aspect-square bg-[#f1ece2] overflow-hidden text-left focus:outline-none"
        aria-label={`Quick view ${product.name}`}
      >
        <ProductImage
          product={product}
          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
        />

        {/* MOQ Badge */}
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-gray-900/90 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
          <Layers size={10} className="text-orange-400" />
          Min. {moq} pcs
        </span>

        {/* In-Package indicator */}
        {isInPackage && (
          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
            <Check size={10} />
            In Kit
          </span>
        )}
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 truncate">
            {product.category}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 shrink-0">
            <Clock size={11} />
            {product.dispatchSla || "3–5 days"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleOpenQuickView}
          className="text-left focus:outline-none"
        >
          <h3 className="font-semibold text-gray-900 text-sm sm:text-[15px] leading-snug line-clamp-2 mb-1.5 group-hover:text-orange-600 transition-colors">
            {product.name}
          </h3>
        </button>

        {/* Indicative bulk price */}
        <div className="mb-2">
          <p className="text-orange-600 font-bold text-sm sm:text-base truncate">
            {bulkDisplay.label}
          </p>
          <p className="text-[11px] text-gray-500">Indicative • Final price negotiable</p>
        </div>

        {/* Branding options */}
        <div className="mt-auto mb-3.5 flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 rounded-lg px-2.5 py-1.5">
          <Sparkles size={13} className="text-orange-500 shrink-0" />
          <span className="truncate" title={methods.map((m) => m.method).join(", ")}>
            {brandingSummary}
          </span>
        </div>

        {/* 2 Clear Action Buttons */}
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={handleOpenQuickView}
            className="min-h-10 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-900 bg-white px-3 py-2 text-xs font-semibold text-gray-900 hover:bg-gray-900 hover:text-white transition-colors"
          >
            <Eye size={14} />
            Quick View
          </button>

          <button
            type="button"
            onClick={handleTogglePackage}
            className={`min-h-10 w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              isInPackage
                ? "bg-orange-50 border border-orange-500 text-orange-600 hover:bg-orange-100"
                : "bg-orange-500 text-white hover:bg-orange-600"
            }`}
          >
            {isInPackage ? (
              <>
                <Check size={14} />
                Added to Gift Package
              </>
            ) : (
              <>
                <Plus size={14} />
                Add to Gift Package
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
});

export default ProductCard;
