import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  lazy,
  Suspense,
} from "react";
import {
  Filter,
  Search,
  X,
  RotateCcw,
  Sparkles,
  Truck,
  ShieldCheck,
  Layers,
  ArrowRight,
  ArrowUp,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import API from "../config/api";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import SEO from "../components/SEO";
import ProductCard from "../components/products/ProductCard";
import { useFootprintTracker } from "../hooks/useFootprintTracker";
import { SectionSkeleton } from "../components/ui/AppLoader";

// ============================================
// LAZY-LOADED HEAVY COMPONENTS
// Load only when user interacts - not on initial paint
// ============================================

// 3D Gift Box (already lazy)
const GiftBox3D = lazy(() => import("../components/products/GiftBox3D"));

// Heavy modals - loaded on demand
const FormModal = lazy(() => import("../components/FormModal"));
const ProductQuickViewDrawer = lazy(() => import("../components/products/ProductQuickViewDrawer"));
const GiftPackageDrawer = lazy(() => import("../components/products/GiftPackageDrawer"));
const PackageEnquiryModal = lazy(() => import("../components/products/PackageEnquiryModal"));

// Lighter components - can stay eager or lazy
const GiftPackageBar = lazy(() => import("../components/products/GiftPackageBar"));
const CustomSourcingBanner = lazy(() => import("../components/products/CustomSourcingBanner"));

import {
  getCustomizationMethods,
  getIndicativeUnitPrice,
  getCustomizationCost,
} from "../utils/productPricing";

// ============================================
// SUSPENSE FALLBACKS (Lightweight Skeletons)
// ============================================
const ModalSkeleton = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
    <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl p-6 animate-pulse">
      <div className="h-6 w-1/3 bg-gray-200 rounded mb-4" />
      <div className="h-4 w-full bg-gray-200 rounded mb-2" />
      <div className="h-4 w-5/6 bg-gray-200 rounded mb-2" />
      <div className="h-4 w-4/6 bg-gray-200 rounded mb-6" />
      <div className="h-10 w-full bg-gray-200 rounded" />
    </div>
  </div>
);

const DrawerSkeleton = () => (
  <div className="fixed inset-0 z-50 flex items-end">
    <div className="bg-white w-full md:max-w-lg rounded-t-2xl shadow-2xl p-6 animate-pulse max-h-[80vh]">
      <div className="h-6 w-1/3 bg-gray-200 rounded mb-4" />
      <div className="space-y-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-12 w-full bg-gray-200 rounded" />
        ))}
      </div>
    </div>
  </div>
);

const BarSkeleton = () => (
  <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 p-4 animate-pulse shadow-lg">
    <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
      <div className="flex-1 h-8 bg-gray-200 rounded" />
      <div className="h-10 w-32 bg-gray-200 rounded" />
      <div className="h-10 w-32 bg-gray-200 rounded" />
    </div>
  </div>
);

const BannerSkeleton = () => (
  <div className="my-8 p-6 bg-gradient-to-r from-gray-100 to-gray-200 rounded-xl animate-pulse">
    <div className="h-6 w-1/4 bg-white rounded mb-2" />
    <div className="h-4 w-3/4 bg-white rounded" />
  </div>
);

const CATEGORIES = [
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

const BUDGET_OPTIONS = [
  { label: "Under ₹500", shortLabel: "Under ₹500", value: "under-500" },
  { label: "₹500 – ₹1,500", shortLabel: "₹500–₹1,500", value: "500-1500" },
  { label: "₹1,500 – ₹3,000", shortLabel: "₹1,500–₹3,000", value: "1500-3000" },
  { label: "₹3,000+", shortLabel: "₹3,000+", value: "3000-plus" },
];

const OCCASION_OPTIONS = [
  "Onboarding",
  "Diwali",
  "New Year",
  "Events",
  "Client Gift",
  "Rewards",
  "Institutional",
];

const PACKAGE_STORAGE_KEY = "trazoo_gift_package_v1";

function mapFooterOccasion(raw) {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower === "festive") return "Diwali";
  if (lower === "client gifting") return "Client Gift";
  return OCCASION_OPTIONS.includes(raw) ? raw : null;
}

const filtersFromParams = (params) => {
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

/* ================= FILTER GROUPS ================= */
const CheckboxFilterGroup = ({ title, options, selected, onToggle }) => (
  <div className="mb-7">
    <h4 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-3.5">
      {title}
    </h4>
    <div className="space-y-2.5">
      {options.map((opt) => {
        const value = typeof opt === "string" ? opt : opt.value;
        const label = typeof opt === "string" ? opt : opt.label;
        return (
          <label
            key={value}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <input
              type="checkbox"
              checked={selected.includes(value)}
              onChange={() => onToggle(value)}
              className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500 cursor-pointer"
            />
            <span className="text-sm text-gray-700 group-hover:text-gray-900">
              {label}
            </span>
          </label>
        );
      })}
    </div>
  </div>
);

/* ================= MOBILE FILTER DRAWER ================= */
const MobileFilterDrawer = ({
  isOpen,
  onClose,
  filters,
  onToggle,
  onClearFilters,
}) => (
  <>
    {isOpen && (
      <div
        className="fixed inset-0 bg-black/50 z-40 md:hidden"
        onClick={onClose}
      />
    )}

    <div
      aria-hidden={!isOpen}
      className={`fixed inset-x-0 bottom-0 bg-white z-50 md:hidden rounded-t-2xl flex flex-col max-h-[85vh] shadow-2xl transform transition-transform duration-300 ease-in-out ${
        isOpen ? "translate-y-0" : "translate-y-full pointer-events-none invisible"
      }`}
    >
      <div className="shrink-0 bg-white border-b border-gray-200 rounded-t-2xl p-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 hover:text-gray-900"
          aria-label="Close filters"
        >
          <X size={22} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain p-4">
        <button
          type="button"
          onClick={onClearFilters}
          className="min-h-10 text-orange-600 text-sm font-bold hover:underline mb-5"
        >
          Clear All Filters
        </button>

        <CheckboxFilterGroup
          title="Category"
          options={CATEGORIES}
          selected={filters.category}
          onToggle={onToggle("category")}
        />

        <CheckboxFilterGroup
          title="Budget (Indicative)"
          options={BUDGET_OPTIONS}
          selected={filters.budget}
          onToggle={onToggle("budget")}
        />

        <CheckboxFilterGroup
          title="Occasion"
          options={OCCASION_OPTIONS}
          selected={filters.occasion}
          onToggle={onToggle("occasion")}
        />
      </div>

      <div className="shrink-0 bg-white border-t border-gray-200 p-4">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 w-full rounded-xl bg-orange-500 py-3 font-semibold text-white transition-colors hover:bg-orange-600"
        >
          Show Results
        </button>
      </div>
    </div>
  </>
);

/* ================= MAIN COMPONENT ================= */
const ProductRange = () => {
  const [searchParams] = useSearchParams();
  const catalogSectionRef = useRef(null);

  const [filters, setFilters] = useState(() => filtersFromParams(searchParams));
  const [searchInput, setSearchInput] = useState(() => searchParams.get("q") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get("q") || ""
  );
  const [sortBy, setSortBy] = useState("curated");
  const [rotationSeed, setRotationSeed] = useState(() => {
    try {
      const saved = Number(sessionStorage.getItem("trazoo_catalog_seed_v1"));
      if (Number.isFinite(saved) && saved > 0) return saved;
      const fresh = Math.floor(Math.random() * 900000) + 100000;
      sessionStorage.setItem("trazoo_catalog_seed_v1", String(fresh));
      return fresh;
    } catch {
      return Math.floor(Math.random() * 900000) + 100000;
    }
  });

  const { trackAddToPackage } = useFootprintTracker();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Quick-view drawer state
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Gift Package Builder state (persisted in localStorage)
  const [packageState, setPackageState] = useState(() => {
    try {
      const saved = localStorage.getItem(PACKAGE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.items)) {
          return {
            items: parsed.items,
            kitQuantity: Number(parsed.kitQuantity) || 50,
          };
        }
      }
    } catch {
      // ignore invalid storage
    }
    return { items: [], kitQuantity: 50 };
  });

  const [isPackageDrawerOpen, setIsPackageDrawerOpen] = useState(false);
  const [enquiryModalState, setEnquiryModalState] = useState({
    isOpen: false,
    mode: "GIFT_PACKAGE",
  });
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showJumpToFilters, setShowJumpToFilters] = useState(false);

  // Track scroll position passively so users can jump back to search/filters anytime
  // Optimized with requestAnimationFrame to prevent layout thrashing
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setShowJumpToFilters(window.scrollY > 520);
          ticking = false;
        });
        ticking = true;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock background scroll only while mobile filter drawer is open
  useEffect(() => {
    if (!isFilterDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFilterDrawerOpen]);

  // Persist package state (debounced to avoid excessive writes)
  const persistTimerRef = useRef(null);
  useEffect(() => {
    if (persistTimerRef.current) {
      clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(PACKAGE_STORAGE_KEY, JSON.stringify(packageState));
      } catch {
        // ignore storage quota errors
      }
    }, 500);
    return () => {
      if (persistTimerRef.current) {
        clearTimeout(persistTimerRef.current);
      }
    };
  }, [packageState]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Sync URL query params (e.g. footer links)
  useEffect(() => {
    setFilters(filtersFromParams(searchParams));
  }, [searchParams]);

  // Fetch active products from backend with B2B filters
  const fetchProducts = useCallback(async (pageNum = 1, isLoadMore = false) => {
    if (!isLoadMore) {
      setLoading(true);
    } else {
      setIsLoadingMore(true);
    }
    setFetchError("");

    try {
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

      const queryStr = params.toString();
      const res = await API.get(
        `/api/products/active${queryStr ? `?${queryStr}` : ""}`
      );
      // Handle paginated response { products, total, page, limit, totalPages, hasMore }
      const data = res.data;
      const newProducts = data?.products || [];

      if (isLoadMore) {
        setProducts((prev) => [...prev, ...newProducts]);
      } else {
        setProducts(newProducts);
      }
      setHasMore(data?.hasMore || false);
      setPage(pageNum);
    } catch (error) {
      console.error("Failed to fetch products:", error);
      const serverMsg = error.response?.data?.message;
      const isNetworkErr = !error.response;
      if (import.meta.env.DEV && isNetworkErr) {
        setFetchError(
          `Cannot reach backend (${API.defaults.baseURL}). Make sure backend is running.`
        );
      } else {
        setFetchError(
          serverMsg ||
            "Unable to load products right now. Please try again in a moment."
        );
      }
    } finally {
      setLoading(false);
      setIsLoadingMore(false);
    }
  }, [debouncedSearch, filters, sortBy, rotationSeed]);

  // Reset to page 1 whenever filters, search, or sort changes
  useEffect(() => {
    fetchProducts(1, false);
  }, [fetchProducts]);

  // Live package pricing calculation
  const { estimatedPerKit, estimatedTotal } = useMemo(() => {
    const qty = Math.max(1, Number(packageState.kitQuantity) || 1);
    const perKit = packageState.items.reduce((sum, item) => {
      const unitBase = getIndicativeUnitPrice(item.product, qty);
      const brandingCost = getCustomizationCost(item.product, item.brandingMethod);
      return sum + unitBase + brandingCost;
    }, 0);
    return {
      estimatedPerKit: perKit,
      estimatedTotal: perKit * qty,
    };
  }, [packageState]);

  // Memoized Set for O(1) isInPackage lookup - prevents recreation on every render
  const packageIds = useMemo(
    () => new Set(packageState.items.map((i) => i.product._id)),
    [packageState.items]
  );

  const activeFilterCount =
    filters.category.length +
    filters.budget.length +
    filters.occasion.length +
    (debouncedSearch ? 1 : 0);

  const toggleFilter = (key) => (value) =>
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((v) => v !== value)
        : [...prev[key], value],
    }));

  const clearFilters = () => {
    setFilters({ category: [], budget: [], occasion: [] });
    setSearchInput("");
    setDebouncedSearch("");
  };

  const scrollToFiltersAndTop = () => {
    if (catalogSectionRef.current) {
      catalogSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Gift Package actions - stable callbacks to prevent ProductCard re-renders
  const handleTogglePackage = useCallback((product) => {
    setPackageState((prev) => {
      const exists = prev.items.some((i) => i.product._id === product._id);
      if (exists) {
        return {
          ...prev,
          items: prev.items.filter((i) => i.product._id !== product._id),
        };
      }
      const methods = getCustomizationMethods(product);
      const defaultMethod = methods[0]?.method || "None";
      trackAddToPackage(product);
      return {
        ...prev,
        items: [...prev.items, { product, brandingMethod: defaultMethod }],
      };
    });
  }, [trackAddToPackage]);

  const handleAddOrUpdateFromQuickView = useCallback((product, brandingMethod) => {
    setPackageState((prev) => {
      const exists = prev.items.some((i) => i.product._id === product._id);
      if (exists) {
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.product._id === product._id ? { product, brandingMethod } : i
          ),
        };
      }
      trackAddToPackage(product);
      return {
        ...prev,
        items: [...prev.items, { product, brandingMethod }],
      };
    });
  }, [trackAddToPackage]);

  const handleChangePackageQuantity = useCallback((newQty) => {
    setPackageState((prev) => ({ ...prev, kitQuantity: newQty }));
  }, []);

  const handleChangeItemBranding = useCallback((productId, brandingMethod) => {
    setPackageState((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.product._id === productId ? { ...i, brandingMethod } : i
      ),
    }));
  }, []);

  const handleRemovePackageItem = useCallback((productId) => {
    setPackageState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.product._id !== productId),
    }));
  }, []);

  const handleClearPackage = useCallback(() => {
    setPackageState((prev) => ({ ...prev, items: [] }));
  }, []);

  const openPackageEnquiry = (mode = "GIFT_PACKAGE") => {
    setIsPackageDrawerOpen(false);
    setEnquiryModalState({ isOpen: true, mode });
  };

  return (
    <>
      <SEO
        title="Corporate Gifting Products | Branded Merchandise & Custom Kits | Trazoo"
        description="Explore Trazoo corporate gifting products: branded apparel, drinkware, bags, stationery, tech accessories, home appliances, gourmet hampers and custom kits across India."
        path="/products"
      />

      <Navbar />

      <main className="bg-[#FFFDF9] pb-28">
        {/* ===== CATALOG HEADER ===== */}
        <section className="border-b border-[#EDE6DA] bg-gradient-to-b from-[#FAF7F2] to-[#FFFDF9] px-4 md:px-8 py-5 sm:py-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1.12fr_1fr] gap-5 lg:gap-8 items-center">
            {/* Left: Editorial Copy & Trust Signals */}
            <div>
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-2"
              >
                <Link to="/" className="hover:text-[#0F172A] transition-colors">
                  Home
                </Link>
                <span>/</span>
                <span className="text-[#0F172A] font-semibold">Products</span>
              </nav>

              <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-serif text-[#0F172A] leading-[1.12] tracking-tight mb-2">
                Corporate Gifting,{" "}
                <span className="text-[#D95D16] italic font-serif">
                  Curated Around Your Brand.
                </span>
              </h1>

              <p className="text-sm sm:text-[15px] text-gray-600 leading-relaxed max-w-xl mb-3">
                Source from top brands like Borosil, Wonderchef, American
                Tourister, Lavie, Zebronics &amp; custom OEMs — branded and
                delivered pan-India.
              </p>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A]">
                  <Layers size={13} className="text-[#D95D16]" />
                  30,000+ Kits Shipped
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A]">
                  <ShieldCheck size={13} className="text-[#D95D16]" />
                  Any-Brand Sourcing
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A]">
                  <Truck size={13} className="text-[#D95D16]" />
                  12,000+ PIN Codes
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
                  <Sparkles size={13} className="text-[#D95D16]" />
                  Indicative Budget Guide
                </span>
              </div>

              {/* Budget Guide Disclaimer right under Trust Badges */}
              <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2 text-xs text-amber-950 max-w-xl leading-relaxed">
                <span className="font-bold text-[#D95D16]">Budget Guide Only: </span>
                Prices shown are rough reference numbers to help estimate your budget — not fixed rates. Final pricing may go lower or higher depending on bulk quantity, brand choice, customization &amp; discussion.
              </div>
            </div>

            {/* Right: Interactive 3D gift box */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#0F172A]/70">
                  Interactive 3D Brand Studio
                </span>
                <span className="text-[11px] font-medium text-gray-500">
                  Drag to rotate · Scroll to zoom
                </span>
              </div>

              <Suspense
                fallback={
                  <div className="h-[385px] sm:h-[405px] lg:h-[412px] w-full animate-pulse rounded-2xl border border-[#EDE6DA] bg-[#f1ece2]" />
                }
              >
                <GiftBox3D />
              </Suspense>

              <div className="mt-2 text-right">
                <button
                  type="button"
                  onClick={() => openPackageEnquiry("CUSTOM_SOURCING")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A]/80 hover:text-[#D95D16] transition-colors"
                >
                  <span>
                    Looking for a specific brand or custom item?{" "}
                    <span className="text-[#D95D16] underline underline-offset-2">
                      Request Custom Sourcing
                    </span>
                  </span>
                  <ArrowRight size={13} className="text-[#D95D16]" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ===== MAIN CATALOG SECTION ===== */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 pt-5">
          <div ref={catalogSectionRef} className="scroll-mt-24">
            {/* Search & Sort Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-serif text-[#0F172A]">
                  Pick products &amp; build your custom kit
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                  All prices are indicative bulk estimates (excl. GST). Select
                  multiple items for a custom package or request any specific
                  brand.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
                <div className="relative flex-1 sm:w-80">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search Borosil, Air Fryer, Dry Fruits, Bag..."
                    aria-label="Search corporate gifting products"
                    className="min-h-10 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-9 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#F36F21] focus:outline-none"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => {
                    const next = e.target.value;
                    if (next === "shuffle") {
                      const nextSeed = Math.floor(Math.random() * 900000) + 100000;
                      setRotationSeed(nextSeed);
                      try {
                        sessionStorage.setItem("trazoo_catalog_seed_v1", String(nextSeed));
                      } catch {
                        // ignore storage restrictions
                      }
                    }
                    setSortBy(next);
                  }}
                  className="min-h-10 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-800 focus:border-[#F36F21] focus:outline-none"
                >
                  <option value="curated">Curated Mix (Recommended)</option>
                  <option value="shuffle">Shuffle Lineup</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="moq_asc">Lowest MOQ First</option>
                  <option value="newest">Newest Added</option>
                </select>
              </div>
            </div>

            {/* Sticky Mobile Filter Button */}
            <div className="sticky top-[56px] z-20 -mx-4 px-4 py-2.5 mb-5 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-gray-200/80 md:hidden flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-900 shadow-sm transition-colors hover:bg-gray-50"
              >
                <Filter size={16} className="text-[#D95D16]" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="ml-1 bg-orange-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-10 shrink-0 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Desktop Sidebar + Product Grid */}
            <div className="grid grid-cols-1 md:grid-cols-[235px_1fr] gap-8 lg:gap-10">
              {/* Desktop Sidebar (Scrollable inside viewport so no bottom-of-page scroll is needed) */}
              <aside className="hidden md:block md:border-r md:border-gray-200 md:pr-5">
                <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto overscroll-contain pr-2 pb-6">
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#0F172A]">
                      Filters
                    </span>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="inline-flex items-center gap-1 text-orange-600 text-xs font-bold hover:underline"
                      >
                        <RotateCcw size={12} />
                        Reset ({activeFilterCount})
                      </button>
                    )}
                  </div>

                  <CheckboxFilterGroup
                    title="Category"
                    options={CATEGORIES}
                    selected={filters.category}
                    onToggle={toggleFilter("category")}
                  />

                  <CheckboxFilterGroup
                    title="Budget (Indicative)"
                    options={BUDGET_OPTIONS}
                    selected={filters.budget}
                    onToggle={toggleFilter("budget")}
                  />

                  <CheckboxFilterGroup
                    title="Occasion"
                    options={OCCASION_OPTIONS}
                    selected={filters.occasion}
                    onToggle={toggleFilter("occasion")}
                  />
                </div>
              </aside>

              {/* Product Grid Column */}
              <div className="min-w-0">
                {/* Active filter chips only (no product counter) */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="hidden" /> {/* placeholder for left side */}
                  {activeFilterCount > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {filters.category.map((c) => (
                        <button
                          key={`chip-cat-${c}`}
                          type="button"
                          onClick={() => toggleFilter("category")(c)}
                          className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-800 hover:bg-gray-200"
                        >
                          {c} <X size={12} />
                        </button>
                      ))}
                      {filters.budget.map((b) => {
                        const label =
                          BUDGET_OPTIONS.find((opt) => opt.value === b)?.label || b;
                        return (
                          <button
                            key={`chip-bud-${b}`}
                            type="button"
                            onClick={() => toggleFilter("budget")(b)}
                            className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-800 hover:bg-gray-200"
                          >
                            {label} <X size={12} />
                          </button>
                        );
                      })}
                      {filters.occasion.map((o) => (
                        <button
                          key={`chip-occ-${o}`}
                          type="button"
                          onClick={() => toggleFilter("occasion")(o)}
                          className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-medium text-orange-800 hover:bg-orange-100"
                        >
                          {o} <X size={12} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Error State */}
                {fetchError && (
                  <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-center">
                    <p className="text-sm text-red-700 mb-3">{fetchError}</p>
                    <button
                      type="button"
                      onClick={fetchProducts}
                      className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Retry Loading
                    </button>
                  </div>
                )}

                {/* Loading Skeletons - Clean, lightweight, preserves grid height */}
                {loading && <SectionSkeleton count={20} />}

                {/* Empty State */}
                {!loading && !fetchError && products.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-16 px-4 text-center">
                    <p className="text-gray-700 font-medium mb-2">
                      No products match your current search or filters.
                    </p>
                    <p className="text-sm text-gray-500 mb-5">
                      Need something specific? We source from any brand on request.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
                      >
                        Clear All Filters
                      </button>
                      <button
                        type="button"
                        onClick={() => openPackageEnquiry("CUSTOM_SOURCING")}
                        className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                      >
                        Request Custom Sourcing
                      </button>
                    </div>
                  </div>
                )}

                {/* Product Grid */}
                {!loading && products.length > 0 && (
                  <div className="w-full grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                    {products.map((product) => (
                      <ProductCard
                        key={product._id}
                        product={product}
                        isInPackage={packageIds.has(product._id)}
                        onQuickView={setQuickViewProduct}
                        onTogglePackage={handleTogglePackage}
                      />
                    ))}
                  </div>
                )}

                {/* Load More Button - respects ~60-product cap via hasMore */}
                {!loading && products.length > 0 && hasMore && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={() => fetchProducts(page + 1, true)}
                      disabled={isLoadingMore}
                      className="min-h-11 w-full max-w-xs inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-800 shadow-sm transition-all hover:bg-gray-50 hover:border-[#F36F21] focus:outline-none focus:ring-2 focus:ring-[#F36F21] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoadingMore ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-[#F36F21]" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Loading more...
                        </>
                      ) : (
                        <>
                          <span>Load more products</span>
                          <svg className="w-5 h-5 text-[#F36F21]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ===== ANY BRAND / CUSTOM SOURCING CALLOUT ===== */}
          <Suspense fallback={<BannerSkeleton />}>
            <CustomSourcingBanner
              onOpenCustomSourcing={() => openPackageEnquiry("CUSTOM_SOURCING")}
            />
          </Suspense>

          {/* ===== CTA SECTION ===== */}
          <section className="mt-10 text-center py-12">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-500 mb-4">
              Next Steps
            </p>
            <h2 className="text-3xl md:text-4xl font-serif text-[#0F172A] mb-4">
              Tell us what you need to send.
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto mb-8 text-sm md:text-base">
              Quantity, budget, audience and timeline. Enough for a tailored
              shortlist and a committed pan-India delivery plan.
            </p>
            <button
              type="button"
              onClick={() => setIsFormOpen(true)}
              className="min-h-11 rounded-xl bg-orange-500 px-8 py-3 font-semibold text-white transition-colors hover:bg-orange-600"
            >
              Request a General Proposal
            </button>
          </section>
        </div>
      </main>

      {/* ===== QUICK JUMP TO FILTERS / TOP ===== */}
      {showJumpToFilters && (
        <button
          type="button"
          onClick={scrollToFiltersAndTop}
          aria-label="Jump back to search and filters"
          className={`fixed right-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#0F172A] shadow-lg backdrop-blur-sm hover:border-[#F36F21] hover:text-[#D95D16] transition-all ${
            packageState.items.length > 0 ? "bottom-24 sm:bottom-20" : "bottom-6"
          }`}
        >
          <ArrowUp size={14} className="text-[#D95D16]" />
          <span>Filters / Top</span>
        </button>
      )}

      {/* ===== STICKY GIFT PACKAGE BAR ===== */}
      <Suspense fallback={<BarSkeleton />}>
        <GiftPackageBar
          items={packageState.items}
          kitQuantity={packageState.kitQuantity}
          estimatedPerKit={estimatedPerKit}
          estimatedTotal={estimatedTotal}
          onOpenDrawer={() => setIsPackageDrawerOpen(true)}
          onRequestProposal={() => openPackageEnquiry("GIFT_PACKAGE")}
        />
      </Suspense>

      <Footer />

      {/* ===== MOBILE FILTER DRAWER ===== */}
      <MobileFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        filters={filters}
        onToggle={toggleFilter}
        onClearFilters={clearFilters}
      />

      {/* ===== PRODUCT QUICK-VIEW DRAWER ===== */}
      <Suspense fallback={<DrawerSkeleton />}>
        <ProductQuickViewDrawer
          product={quickViewProduct}
          isOpen={Boolean(quickViewProduct)}
          onClose={() => setQuickViewProduct(null)}
          kitQuantity={packageState.kitQuantity}
          existingPackageItem={
            quickViewProduct
              ? packageState.items.find(
                  (i) => i.product._id === quickViewProduct._id
                )
              : null
          }
          onAddOrUpdatePackage={handleAddOrUpdateFromQuickView}
        />
      </Suspense>

      {/* ===== GIFT PACKAGE BUILDER DRAWER ===== */}
      <Suspense fallback={<DrawerSkeleton />}>
        <GiftPackageDrawer
          isOpen={isPackageDrawerOpen}
          onClose={() => setIsPackageDrawerOpen(false)}
          items={packageState.items}
          kitQuantity={packageState.kitQuantity}
          onChangeQuantity={handleChangePackageQuantity}
          onChangeBranding={handleChangeItemBranding}
          onRemoveItem={handleRemovePackageItem}
          onClearPackage={handleClearPackage}
          onRequestProposal={() => openPackageEnquiry("GIFT_PACKAGE")}
        />
      </Suspense>

      {/* ===== PACKAGE / CUSTOM SOURCING ENQUIRY MODAL ===== */}
      <Suspense fallback={<ModalSkeleton />}>
        <PackageEnquiryModal
          isOpen={enquiryModalState.isOpen}
          onClose={() =>
            setEnquiryModalState((prev) => ({ ...prev, isOpen: false }))
          }
          mode={enquiryModalState.mode}
          items={packageState.items}
          kitQuantity={packageState.kitQuantity}
          estimatedPerKit={estimatedPerKit}
          estimatedTotal={estimatedTotal}
          defaultOccasion={filters.occasion[0] || "Onboarding"}
          onSubmittedSuccess={() => {
            setPackageState((prev) => ({ ...prev, items: [] }));
          }}
        />
      </Suspense>

      {/* ===== EXISTING GENERAL PROPOSAL MODAL ===== */}
      <Suspense fallback={<ModalSkeleton />}>
        <FormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} />
      </Suspense>
    </>
  );
};

export default ProductRange;