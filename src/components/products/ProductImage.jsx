import { useState } from "react";
import {
  Shirt,
  CupSoda,
  BookOpen,
  Briefcase,
  Cpu,
  Coffee,
  Luggage,
  Heart,
  Gift,
  Award,
  Tag,
  Package,
} from "lucide-react";
import { getProductImageUrl } from "../../utils/productPricing";

const CATEGORY_ICONS = {
  Apparel: Shirt,
  Drinkware: CupSoda,
  Stationery: BookOpen,
  Bags: Briefcase,
  "Electronics & Tech": Cpu,
  "Home & Appliances": Coffee,
  Travel: Luggage,
  Wellness: Heart,
  "Food & Hampers": Gift,
  "Awards & Recognition": Award,
  "Event Merchandise": Tag,
  Packaging: Package,
};

const ProductImage = ({
  product,
  className = "w-full h-full object-contain",
  compact = false,
  loading = "lazy",
}) => {
  const src = getProductImageUrl(product);
  const [failedSrc, setFailedSrc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const showPlaceholder = !src || failedSrc === src;
  const CategoryIcon = CATEGORY_ICONS[product?.category] || Package;

  if (showPlaceholder) {
    if (compact) {
      return (
        <div
          className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FAF7F2] to-[#EFE7D8] text-[#D95D16]"
          aria-label={product?.name || "Product placeholder"}
        >
          <CategoryIcon size={22} strokeWidth={1.75} />
        </div>
      );
    }

    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#FAF7F2] via-[#F7F1E6] to-[#EFE6D5] px-4 py-5 text-center select-none"
        aria-label={product?.name || "Product placeholder"}
      >
        <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E6DBC8] bg-white/90 text-[#D95D16] shadow-sm">
          <CategoryIcon size={22} strokeWidth={1.75} />
        </div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F172A]/55 mb-1">
          {product?.category || "Trazoo Catalog"}
        </p>
        <p className="text-xs sm:text-[13px] font-semibold text-[#0F172A] leading-snug line-clamp-2 max-w-[90%]">
          {product?.name}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={product?.name || "Corporate gift product"}
      onLoad={() => setIsLoading(false)}
      onError={() => setFailedSrc(src)}
      className={`${className} ${isLoading ? "opacity-0" : "opacity-100"} motion-safe:transition-opacity motion-safe:duration-150`}
      loading={loading}
      fetchPriority={loading === "eager" ? "high" : "auto"}
      decoding="async"
      style={{ backgroundColor: "#f1ece2" }}
    />
  );
};

export default ProductImage;
