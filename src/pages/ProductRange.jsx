import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Filter,
  Search,
  X,
  RotateCcw,
  Sparkles,
  Users,
  Gift,
  Award,
  Mic,
  Handshake,
  Coffee,
  Package,
  Truck,
  ShieldCheck,
  Layers,
  ArrowRight,
  Building2,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import API from "../config/api";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import FormModal from "../components/FormModal";
import SEO from "../components/SEO";
import ProductCard from "../components/products/ProductCard";
import ProductQuickViewDrawer from "../components/products/ProductQuickViewDrawer";
import GiftPackageBar from "../components/products/GiftPackageBar";
import GiftPackageDrawer from "../components/products/GiftPackageDrawer";
import CustomSourcingBanner from "../components/products/CustomSourcingBanner";
import PackageEnquiryModal from "../components/products/PackageEnquiryModal";
import {
  getCustomizationMethods,
  getIndicativeUnitPrice,
  getCustomizationCost,
} from "../utils/productPricing";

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

// 2x3 Interactive Gifting Occasions Grid for Hero Right Side
const HERO_OCCASION_CARDS = [
  {
    id: "Onboarding",
    title: "Employee Onboarding",
    subtitle: "Welcome kits & day-one essentials",
    occasion: "Onboarding",
    Icon: Users,
  },
  {
    id: "Diwali",
    title: "Festive Gifting",
    subtitle: "Diwali, New Year & dry fruit hampers",
    occasion: "Diwali",
    Icon: Gift,
  },
  {
    id: "Rewards",
    title: "Rewards & Recognition",
    subtitle: "Milestones, trophies & appliances",
    occasion: "Rewards",
    Icon: Award,
  },
  {
    id: "Events",
    title: "Events & Conferences",
    subtitle: "Swag bags, apparel & lanyards",
    occasion: "Events",
    Icon: Mic,
  },
  {
    id: "Client Gift",
    title: "Client & Partner Gifting",
    subtitle: "Executive & luxury hampers",
    occasion: "Client Gift",
    Icon: Handshake,
  },
  {
    id: "Institutional",
    title: "Institutional Gifting",
    subtitle: "Bulk corporate & academic kits",
    occasion: "Institutional",
    Icon: Building2,
  },
];

const MOQ_OPTIONS = [
  { label: "≤25 pcs", value: "25" },
  { label: "≤50 pcs", value: "50" },
  { label: "≤100 pcs", value: "100" },
];

// Sleek Occasion & Spotlight Pill Bar items
const OCCASION_PILLS = [
  { id: "all", label: "All Occasions", type: "all", Icon: Sparkles },
  { id: "Onboarding", label: "Onboarding", type: "occasion", value: "Onboarding", Icon: Users },
  { id: "Diwali", label: "Festive & Diwali", type: "occasion", value: "Diwali", Icon: Gift },
  { id: "Rewards", label: "Rewards & Recognition", type: "occasion", value: "Rewards", Icon: Award },
  { id: "Events", label: "Events & Conferences", type: "occasion", value: "Events", Icon: Mic },
  { id: "Client Gift", label: "Client & Partner", type: "occasion", value: "Client Gift", Icon: Handshake },
  { id: "Home & Appliances", label: "Home & Appliances", type: "category", value: "Home & Appliances", Icon: Coffee },
  { id: "Food & Hampers", label: "Dry Fruits & Hampers", type: "category", value: "Food & Hampers", Icon: Package },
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
    moq: MOQ_OPTIONS.some((m) => m.value === params.get("moq"))
      ? params.get("moq")
      : "",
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

const MoqFilterGroup = ({ selected, onSelect }) => (
  <div className="mb-7">
    <h4 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-3.5">
      MOQ (Min. Order)
    </h4>
    <div className="flex flex-wrap gap-2">
      {MOQ_OPTIONS.map((opt) => {
        const active = selected === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelect(active ? "" : opt.value)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? "border-[#0F172A] bg-[#0F172A] text-white"
                : "border-gray-300 bg-white text-gray-700 hover:border-orange-300"
            }`}
          >
            {opt.label}
          </button>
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
  onSelectMoq,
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
      className={`fixed inset-x-0 bottom-0 bg-white z-50 md:hidden rounded-t-2xl overflow-y-auto transform transition-transform duration-300 ease-in-out max-h-[88vh] ${
        isOpen ? "translate-y-0" : "translate-y-full pointer-events-none"
      }`}
    >
      <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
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

      <div className="p-4 pb-24">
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

        <MoqFilterGroup selected={filters.moq} onSelect={onSelectMoq} />
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 md:hidden">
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
  const [sortBy, setSortBy] = useState("price_asc");

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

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

  // Persist package state
  useEffect(() => {
    try {
      localStorage.setItem(PACKAGE_STORAGE_KEY, JSON.stringify(packageState));
    } catch {
      // ignore storage quota errors
    }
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
  const fetchProducts = useCallback(async () => {
    setLoading(true);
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
      if (filters.moq) {
        params.set("moq", filters.moq);
      }
      if (sortBy) {
        params.set("sort", sortBy);
      }

      const queryStr = params.toString();
      const res = await API.get(
        `/api/products/active${queryStr ? `?${queryStr}` : ""}`
      );
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Failed to fetch products:", error);
      const serverMsg = error.response?.data?.message;
      const isNetworkErr = !error.response;
      if (import.meta.env.DEV && isNetworkErr) {
        setFetchError(
          `Cannot reach local backend (${API.defaults.baseURL}). Make sure backend is running: cd d:\\Project_04\\backend && npm run dev`
        );
      } else {
        setFetchError(
          serverMsg ||
            "Unable to load products right now. Please try again in a moment."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters, sortBy]);

  useEffect(() => {
    fetchProducts();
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

  const activeFilterCount =
    filters.category.length +
    filters.budget.length +
    filters.occasion.length +
    (filters.moq ? 1 : 0) +
    (debouncedSearch ? 1 : 0);

  const toggleFilter = (key) => (value) =>
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((v) => v !== value)
        : [...prev[key], value],
    }));

  const clearFilters = () => {
    setFilters({ category: [], budget: [], occasion: [], moq: "" });
    setSearchInput("");
    setDebouncedSearch("");
  };

  // Handle sleek Occasion / Spotlight pill clicks
  const handleOccasionPillClick = (pill) => {
    if (pill.type === "all") {
      setFilters((prev) => ({ ...prev, occasion: [], category: [] }));
      return;
    }

    if (pill.type === "occasion") {
      const isAlreadyActive =
        filters.occasion.length === 1 && filters.occasion[0] === pill.value;
      setFilters((prev) => ({
        ...prev,
        occasion: isAlreadyActive ? [] : [pill.value],
        category: [],
      }));
      return;
    }

    if (pill.type === "category") {
      const isAlreadyActive =
        filters.category.length === 1 && filters.category[0] === pill.value;
      setFilters((prev) => ({
        ...prev,
        category: isAlreadyActive ? [] : [pill.value],
        occasion: [],
      }));
    }
  };

  const isPillActive = (pill) => {
    if (pill.type === "all") {
      return filters.occasion.length === 0 && filters.category.length === 0;
    }
    if (pill.type === "occasion") {
      return filters.occasion.includes(pill.value);
    }
    if (pill.type === "category") {
      return filters.category.includes(pill.value);
    }
    return false;
  };

  const handleHeroOccasionClick = (occasion) => {
    setFilters((prev) => {
      const isAlreadyActive =
        prev.occasion.length === 1 && prev.occasion[0] === occasion;
      return {
        ...prev,
        occasion: isAlreadyActive ? [] : [occasion],
        category: [],
      };
    });
    catalogSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Gift Package actions
  const handleTogglePackage = (product) => {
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
      return {
        ...prev,
        items: [...prev.items, { product, brandingMethod: defaultMethod }],
      };
    });
  };

  const handleAddOrUpdateFromQuickView = (product, brandingMethod) => {
    setPackageState((prev) => {
      const exists = prev.items.some((i) => i.product._id === product._id);
      if (exists) {
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.product._id === product._id
              ? { product, brandingMethod }
              : i
          ),
        };
      }
      return {
        ...prev,
        items: [...prev.items, { product, brandingMethod }],
      };
    });
  };

  const handleChangePackageQuantity = (newQty) => {
    setPackageState((prev) => ({ ...prev, kitQuantity: newQty }));
  };

  const handleChangeItemBranding = (productId, brandingMethod) => {
    setPackageState((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.product._id === productId ? { ...i, brandingMethod } : i
      ),
    }));
  };

  const handleRemovePackageItem = (productId) => {
    setPackageState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.product._id !== productId),
    }));
  };

  const handleClearPackage = () => {
    setPackageState((prev) => ({ ...prev, items: [] }));
  };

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

      <main className="bg-[#FFFDF9] pt-16 sm:pt-20 pb-28">
        <style>{`
          .occasion-pill-scroll {
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          .occasion-pill-scroll::-webkit-scrollbar {
            display: none;
          }
        `}</style>

        {/* ===== SLEEK LUXURY B2B CATALOG HEADER (Navy + Warm Ivory + Burnt Orange) ===== */}
        <section className="border-b border-[#EDE6DA] bg-gradient-to-b from-[#FAF7F2] to-[#FFFDF9] px-4 md:px-8 py-6 sm:py-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 lg:gap-10 items-center">
            {/* Left: Editorial Copy & Trust Signals */}
            <div>
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-3"
              >
                <Link to="/" className="hover:text-[#0F172A] transition-colors">
                  Home
                </Link>
                <span>/</span>
                <span className="text-[#0F172A] font-semibold">Products</span>
              </nav>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-serif text-[#0F172A] leading-[1.15] tracking-tight mb-2.5">
                Corporate Gifting,{" "}
                <span className="text-[#D95D16] italic font-serif">
                  Curated Around Your Brand.
                </span>
              </h1>

              <p className="text-sm sm:text-[15px] text-gray-600 leading-relaxed max-w-2xl mb-4">
                Source from top brands like Borosil, Wonderchef, American
                Tourister, Lavie, Zebronics &amp; custom OEMs — branded and
                delivered pan-India.
              </p>

              {/* 3 Minimal Trust Badges */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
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
              </div>
            </div>

            {/* Right: Sleek 2x3 Interactive Gifting Occasions Grid */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#0F172A]/70">
                  Browse by Gifting Occasion
                </span>
                {filters.occasion.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, occasion: [] }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#D95D16] hover:underline"
                  >
                    <RotateCcw size={12} />
                    Show All
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {HERO_OCCASION_CARDS.map((card) => {
                  const CardIcon = card.Icon;
                  const active =
                    filters.occasion.length === 1 &&
                    filters.occasion[0] === card.occasion;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleHeroOccasionClick(card.occasion)}
                      className={`group flex flex-col sm:flex-row items-start gap-2 sm:gap-3 rounded-xl border p-2.5 sm:p-3 text-left transition-all ${
                        active
                          ? "border-[#F36F21] bg-orange-50/80 ring-2 ring-[#F36F21]/80 shadow-sm"
                          : "border-[#E6DFD3] bg-white hover:border-[#F36F21]/60 hover:bg-[#FAF7F2] hover:shadow-sm"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          active
                            ? "bg-[#F36F21] text-white"
                            : "bg-[#FAF7F2] text-[#D95D16] border border-[#EDE6DA] group-hover:bg-[#0F172A] group-hover:text-white group-hover:border-[#0F172A]"
                        }`}
                      >
                        <CardIcon size={17} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-[13px] font-bold text-[#0F172A] leading-snug">
                          {card.title}
                        </h3>
                        <p className="text-[11px] text-gray-500 leading-snug mt-0.5 line-clamp-2">
                          {card.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 text-right">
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

        {/* ===== SLEEK OCCASION FILTER STRIP (Replaces Clunky Image Slider) ===== */}
        <section className="border-b border-gray-200 bg-white/95 sticky top-16 z-20 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-3">
            <div className="occasion-pill-scroll flex items-center gap-2 overflow-x-auto">
              {OCCASION_PILLS.map((pill) => {
                const active = isPillActive(pill);
                const PillIcon = pill.Icon;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => handleOccasionPillClick(pill)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all border ${
                      active
                        ? "bg-[#0F172A] border-[#0F172A] text-white shadow-sm"
                        : "bg-[#FAF7F2] border-[#E5DEC9] text-[#0F172A] hover:border-[#F36F21] hover:bg-orange-50"
                    }`}
                  >
                    <PillIcon
                      size={14}
                      className={active ? "text-orange-400" : "text-[#D95D16]"}
                    />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== MAIN CATALOG SECTION ===== */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 pt-7">
          <div ref={catalogSectionRef} className="scroll-mt-32">
            {/* Search & Sort Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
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
                  onChange={(e) => setSortBy(e.target.value)}
                  className="min-h-10 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-800 focus:border-[#F36F21] focus:outline-none"
                >
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="moq_asc">Lowest MOQ First</option>
                  <option value="newest">Newest Added</option>
                </select>
              </div>
            </div>

            {/* Mobile Filter Button */}
            <div className="mb-5 md:hidden">
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 font-semibold text-gray-900 transition-colors hover:bg-gray-50"
              >
                <Filter size={18} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="ml-auto bg-orange-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Desktop Sidebar + Product Grid */}
            <div className="grid grid-cols-1 md:grid-cols-[230px_1fr] gap-8 lg:gap-10">
              {/* Desktop Sidebar */}
              <aside className="hidden md:block md:border-r md:border-gray-200 md:pr-6">
                <div className="sticky top-32">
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

                  <MoqFilterGroup
                    selected={filters.moq}
                    onSelect={(moq) => setFilters((p) => ({ ...p, moq }))}
                  />
                </div>
              </aside>

              {/* Product Grid Column */}
              <div>
                {/* Result count & active chips */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-gray-600">
                    {loading
                      ? "Loading products..."
                      : `Showing ${products.length} ${
                          products.length === 1 ? "product" : "products"
                        }`}
                  </p>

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
                          BUDGET_OPTIONS.find((opt) => opt.value === b)?.label ||
                          b;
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
                      {filters.moq && (
                        <button
                          type="button"
                          onClick={() => setFilters((p) => ({ ...p, moq: "" }))}
                          className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-800 hover:bg-gray-200"
                        >
                          MOQ ≤{filters.moq} <X size={12} />
                        </button>
                      )}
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

                {/* Loading Skeletons */}
                {loading && (
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-gray-200 overflow-hidden bg-white animate-pulse"
                      >
                        <div className="aspect-square bg-gray-200" />
                        <div className="p-4 space-y-2.5">
                          <div className="h-3 w-1/2 bg-gray-200 rounded" />
                          <div className="h-4 w-5/6 bg-gray-200 rounded" />
                          <div className="h-4 w-2/3 bg-gray-200 rounded" />
                          <div className="h-9 w-full bg-gray-200 rounded-lg mt-3" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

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

                {/* Real Product Grid (2 cols mobile, 3-4 cols desktop) */}
                {!loading && products.length > 0 && (
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                    {products.map((product) => (
                      <ProductCard
                        key={product._id}
                        product={product}
                        isInPackage={packageState.items.some(
                          (i) => i.product._id === product._id
                        )}
                        onQuickView={setQuickViewProduct}
                        onTogglePackage={handleTogglePackage}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ===== ANY BRAND / CUSTOM SOURCING CALLOUT ===== */}
          <CustomSourcingBanner
            onOpenCustomSourcing={() => openPackageEnquiry("CUSTOM_SOURCING")}
          />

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

      {/* ===== STICKY GIFT PACKAGE BAR ===== */}
      <GiftPackageBar
        items={packageState.items}
        kitQuantity={packageState.kitQuantity}
        estimatedPerKit={estimatedPerKit}
        estimatedTotal={estimatedTotal}
        onOpenDrawer={() => setIsPackageDrawerOpen(true)}
        onRequestProposal={() => openPackageEnquiry("GIFT_PACKAGE")}
      />

      <Footer />

      {/* ===== MOBILE FILTER DRAWER ===== */}
      <MobileFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        filters={filters}
        onToggle={toggleFilter}
        onSelectMoq={(moq) => setFilters((p) => ({ ...p, moq }))}
        onClearFilters={clearFilters}
      />

      {/* ===== PRODUCT QUICK-VIEW DRAWER ===== */}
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

      {/* ===== GIFT PACKAGE BUILDER DRAWER ===== */}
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

      {/* ===== PACKAGE / CUSTOM SOURCING ENQUIRY MODAL ===== */}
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

      {/* ===== EXISTING GENERAL PROPOSAL MODAL ===== */}
      <FormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} />
    </>
  );
};

export default ProductRange;
