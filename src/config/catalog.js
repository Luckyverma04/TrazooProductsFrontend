import API, { catalogGeneration } from "./api";

export const CATEGORIES = [
  "Apparel",
  "Drinkware",
  "Stationery",
  "Bags",
  "Electronics & Tech",
  "Home & Appliances",
  "Travel",
  "Wellness",
  "Food & Hampers",
  "Awards & Recognition",
  "Event Merchandise",
  "Packaging",
];

export const BUDGET_OPTIONS = [
  { label: "Under ₹500", shortLabel: "Under ₹500", value: "under-500" },
  { label: "₹500 – ₹1,500", shortLabel: "₹500–₹1,500", value: "500-1500" },
  { label: "₹1,500 – ₹3,000", shortLabel: "₹1,500–₹3,000", value: "1500-3000" },
  { label: "₹3,000+", shortLabel: "₹3,000+", value: "3000-plus" },
];

export const OCCASION_OPTIONS = [
  "Onboarding",
  "Diwali",
  "New Year",
  "Events",
  "Client Gift",
  "Rewards",
  "Institutional",
];



function mapFooterOccasion(raw) {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower === "festive") return "Diwali";
  if (lower === "client gifting") return "Client Gift";
  return OCCASION_OPTIONS.includes(raw) ? raw : null;
}

export const filtersFromParams = (params) => {
  const rawOccasions = [
    ...params.getAll("occasion"),
    ...params.getAll("bestFor"),
  ]
    .map(mapFooterOccasion)
    .filter(Boolean);

  return {
    category: params.getAll("category").filter((c) => CATEGORIES.includes(c)),
    budget: params
      .getAll("budget")
      .filter((b) => BUDGET_OPTIONS.some((opt) => opt.value === b)),
    occasion: Array.from(new Set(rawOccasions)),
  };
};

let fallbackSeed;
export function getCatalogSeed() {
  try {
    const saved = Number(sessionStorage.getItem("trazoo_catalog_seed_v1"));
    if (Number.isFinite(saved) && saved > 0) return saved;
    const fresh = Math.floor(Math.random() * 900000) + 100000;
    sessionStorage.setItem("trazoo_catalog_seed_v1", String(fresh));
    return fresh;
  } catch {
    return fallbackSeed ??= Math.floor(Math.random() * 900000) + 100000;
  }
}

const pending = new Map();
export function requestCatalog(debouncedSearch, filters, sortBy, rotationSeed, pageNum = 1, signal) {
  const params = new URLSearchParams();
  if (debouncedSearch) params.set("q", debouncedSearch);
  if (filters.category.length > 0) {
    params.set("category", filters.category.join(","));
  }
  if (filters.budget.length > 0) {
    params.set("budget", filters.budget.join(","));
  }
  if (filters.occasion.length > 0) {
    params.set("occasion", filters.occasion.join(","));
  }
  const activeSort = sortBy || "curated";
  params.set("sort", activeSort);
  if (activeSort === "curated" || activeSort === "shuffle") {
    params.set("seed", String(rotationSeed));
  }
  // Pagination params:
  // - First load (page=1): limit=20
  // - Subsequent "Load more": limit=10
  params.set("page", String(pageNum));
  params.set("limit", String(pageNum === 1 ? 20 : 10));

  const url = `/api/products/active?${params}`;
  const key = `${catalogGeneration()}:${url}`;
  let entry = pending.get(key);
  if (!entry) {
    const controller = new AbortController();
    entry = { controller, consumers: 0 };
    entry.request = API.get(url, { signal: controller.signal }).finally(() => {
      if (pending.get(key) === entry) pending.delete(key);
    });
    pending.set(key, entry);
  }
  if (!signal) {
    entry.preloaded = true;
    return entry.request;
  }
  entry.consumers++;
  const release = () => {
    if (--entry.consumers === 0 && !entry.preloaded && pending.get(key) === entry) {
      pending.delete(key);
      entry.controller.abort();
    }
  };
  signal.addEventListener("abort", release, { once: true });
  return entry.request.finally(() => signal.removeEventListener("abort", release));
}

export function loadProductRange(search = "") {
  const params = new URLSearchParams(search);
  requestCatalog(params.get("q") || "", filtersFromParams(params), "curated", getCatalogSeed()).catch(() => {});
  return import("../pages/ProductRange");
}

export function preloadCatalogLink(event) {
  loadProductRange(event.currentTarget.search).catch(() => {});
}
