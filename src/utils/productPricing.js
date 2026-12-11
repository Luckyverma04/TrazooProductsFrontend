export const NEGOTIABLE_PRICING_NOTE =
  "Prices shown are indicative estimates only and are not fixed. Final pricing may be lower or higher depending on your exact quantity, brand preference, customization, and discussion with our team.";

export const WHATSAPP_NUMBER = "917024804838";

export function getProductImageUrl(product) {
  // Handle missing product or images array
  if (!product || !Array.isArray(product.images) || product.images.length === 0) {
    // Fallback to slug-based path if available
    if (product?.slug) {
      return `/images/products/${product.slug}.webp`;
    }
    return "";
  }

  const first = product.images[0];
  // Accept any valid non-empty URL (Cloudinary, local, etc.)
  // Only reject unsplash.com placeholder URLs explicitly
  if (first && typeof first === "string" && first.trim() && !first.includes("unsplash.com")) {
    return first.trim();
  }

  // Fallback to slug-based path
  if (product?.slug) {
    return `/images/products/${product.slug}.webp`;
  }

  return "";
}

export function getSortedPricingTiers(product) {
  const tiers = Array.isArray(product?.pricingTiers)
    ? [...product.pricingTiers].sort((a, b) => a.minQty - b.minQty)
    : [];

  if (tiers.length > 0) return tiers;

  const fallbackPrice = Number(product?.unitPrice ?? product?.minUnitPrice ?? 0);
  const fallbackMoq = Number(product?.moq ?? product?.minOrderQty ?? 25);
  return [
    {
      minQty: fallbackMoq,
      maxQty: null,
      indicativeUnitPrice: fallbackPrice,
    },
  ];
}

export function getIndicativeUnitPrice(product, quantity) {
  const qty = Number(quantity) || 0;
  const tiers = getSortedPricingTiers(product);

  if (qty <= 0) {
    return Number(tiers[0]?.indicativeUnitPrice ?? 0);
  }

  const matched = tiers.find(
    (tier) =>
      qty >= tier.minQty &&
      (tier.maxQty === null || tier.maxQty === undefined || qty <= tier.maxQty)
  );

  if (matched) return Number(matched.indicativeUnitPrice ?? 0);

  if (qty > tiers[tiers.length - 1].minQty) {
    return Number(tiers[tiers.length - 1].indicativeUnitPrice ?? 0);
  }

  return Number(tiers[0]?.indicativeUnitPrice ?? 0);
}

export function getCustomizationMethods(product) {
  if (Array.isArray(product?.customizationMethods) && product.customizationMethods.length > 0) {
    return product.customizationMethods;
  }
  if (product?.brandingSupported && Number(product?.brandingPrice) > 0) {
    return [
      {
        method: "Custom Logo Branding",
        indicativeCostPerUnit: Number(product.brandingPrice),
      },
    ];
  }
  return [];
}

export function getCustomizationCost(product, methodName) {
  if (!methodName) return 0;
  const normalized = String(methodName).trim().toLowerCase();
  if (!normalized || normalized === "none" || normalized === "no branding") {
    return 0;
  }
  const methods = getCustomizationMethods(product);
  const matched = methods.find(
    (m) => String(m.method || "").trim().toLowerCase() === normalized
  );
  return matched ? Number(matched.indicativeCostPerUnit ?? 0) : 0;
}

export function getBestBulkDisplay(product) {
  const tiers = getSortedPricingTiers(product);
  const bestTier = tiers[tiers.length - 1];
  const price = Number(bestTier?.indicativeUnitPrice ?? product?.minUnitPrice ?? 0);
  const qty = Number(bestTier?.minQty ?? product?.moq ?? 25);
  return {
    price,
    qty,
    label: `Est. ₹${price.toLocaleString("en-IN")}/pc at ${qty}+`,
  };
}

export function formatTierRange(tier) {
  if (tier.maxQty === null || tier.maxQty === undefined) {
    return `${tier.minQty}+ pcs`;
  }
  return `${tier.minQty}–${tier.maxQty} pcs`;
}

export function getProductMoq(product) {
  return Number(product?.moq ?? product?.minMoq ?? product?.minOrderQty ?? 25);
}

export function buildWhatsAppProductUrl(product, selectedMethod) {
  const best = getBestBulkDisplay(product);
  const brandingText =
    selectedMethod && selectedMethod !== "None"
      ? ` with ${selectedMethod}`
      : "";
  const message = `Hi Trazoo Global, I'm interested in "${product.name}"${brandingText} (MOQ ${getProductMoq(product)} pcs, ${best.label}). Could you share final bulk pricing & options?`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
