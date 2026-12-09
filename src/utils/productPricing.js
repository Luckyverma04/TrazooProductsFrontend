// Category fallback images bundled locally so product cards never show broken images
const CATEGORY_FALLBACK_IMAGES = {
  Apparel: new URL("../assets/range/apparel.webp", import.meta.url).href,
  Drinkware: new URL("../assets/range/drinkware.webp", import.meta.url).href,
  Stationery: new URL("../assets/range/stationery.webp", import.meta.url).href,
  Bags: new URL("../assets/range/bags.webp", import.meta.url).href,
  "Electronics & Tech": new URL("../assets/range/tech.webp", import.meta.url).href,
  "Home & Appliances": new URL("../assets/range/curated-kits.webp", import.meta.url).href,
  Travel: new URL("../assets/range/bags.webp", import.meta.url).href,
  Wellness: new URL("../assets/range/curated-kits.webp", import.meta.url).href,
  "Food & Hampers": new URL("../assets/range/gourmet.webp", import.meta.url).href,
  "Awards & Recognition": new URL("../assets/range/curated-kits.webp", import.meta.url).href,
  "Event Merchandise": new URL("../assets/range/welcome-kits.webp", import.meta.url).href,
  Packaging: new URL("../assets/range/welcome-kits.webp", import.meta.url).href,
};

export const NEGOTIABLE_PRICING_NOTE =
  "Prices shown are indicative estimates only and are not fixed. Final pricing may be lower or higher depending on your exact quantity, brand preference, customization, and discussion with our team.";

export const WHATSAPP_NUMBER = "917024804838";

export function getFallbackProductImage(category) {
  return (
    CATEGORY_FALLBACK_IMAGES[category] ||
    CATEGORY_FALLBACK_IMAGES.Apparel
  );
}

export function getProductImageUrl(product) {
  if (Array.isArray(product?.images) && product.images.length > 0 && product.images[0]) {
    return product.images[0];
  }
  return getFallbackProductImage(product?.category);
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
