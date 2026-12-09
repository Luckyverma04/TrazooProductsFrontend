import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  X,
  RotateCcw,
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

// Programme cards data - using programmes folder images
const PROGRAMMES = [
  {
    id: 1,
    title: "Employee Onboarding",
    occasion: "Onboarding",
    icon: "👥",
    image: new URL("../assets/programmes/onboarding.webp", import.meta.url).href,
  },
  {
    id: 2,
    title: "Festive Gifting",
    occasion: "Diwali",
    icon: "📦",
    image: new URL("../assets/programmes/festive.webp", import.meta.url).href,
  },
  {
    id: 3,
    title: "Rewards & Recognition",
    occasion: "Rewards",
    icon: "🏆",
    image: new URL("../assets/programmes/rewards.webp", import.meta.url).href,
  },
  {
    id: 4,
    title: "Events & Conferences",
    occasion: "Events",
    icon: "🎤",
    image: new URL("../assets/programmes/events.webp", import.meta.url).href,
  },
  {
    id: 5,
    title: "Client & Partner Gifting",
    occasion: "Client Gift",
    icon: "🤝",
    image: new URL("../assets/programmes/client.webp", import.meta.url).href,
  },
  {
    id: 6,
    title: "Institutional Gifting",
    occasion: "New Year",
    icon: "🏛️",
    image: new URL("../assets/programmes/institutional.webp", import.meta.url).href,
  },
];

const CATEGORIES = [
  "Apparel",
  "Drinkware",
  "Stationery",
  "Bags",
  "Electronics & Tech",
  "Travel",
  "Wellness",
  "Food & Hampers",
  "Awards & Recognition",
  "Event Merchandise",
  "Packaging",
];

const BUDGET_OPTIONS = [
  { label: "Under ₹500", value: "under-500" },
  { label: "₹500 to ₹1,000", value: "500-1000" },
  { label: "₹1,000 to ₹2,500", value: "1000-2500" },
  { label: "₹2,500+", value: "2500-plus" },
];

const OCCASION_OPTIONS = [
  "Onboarding",
  "Diwali",
  "New Year",
  "Events",
  "Client Gift",
  "Rewards",
];

const MOQ_OPTIONS = [
  { label: "≤25 pcs", value: "25" },
  { label: "≤50 pcs", value: "50" },
  { label: "≤100 pcs", value: "100" },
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

/* ================= PROGRAMME CAROUSEL ================= */
const ProgrammeCarousel = ({ onSelectOccasion }) => {
  const carouselRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const autoScrollIntervalRef = useRef(null);

  const updateScrollState = () => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    const { scrollLeft, scrollWidth, clientWidth } = carousel;
    const maxScroll = Math.max(scrollWidth - clientWidth, 0);
    setCanScrollLeft(scrollLeft > 5);
    setCanScrollRight(scrollLeft < maxScroll - 5);
    setScrollProgress(maxScroll > 0 ? (scrollLeft / maxScroll) * 100 : 0);
  };

  const scroll = (direction) => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    const amount = carousel.clientWidth * 0.85;
    carousel.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  const autoScroll = () => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    const { scrollLeft, scrollWidth, clientWidth } = carousel;
    const maxScroll = scrollWidth - clientWidth;
    if (scrollLeft >= maxScroll - 10) {
      carousel.scrollTo({ left: 0, behavior: "smooth" });
    } else {
      carousel.scrollBy({ left: carousel.clientWidth * 0.85, behavior: "smooth" });
    }
  };

  useEffect(() => {
    updateScrollState();
    const carousel = carouselRef.current;
    if (!carousel) return;

    autoScrollIntervalRef.current = setInterval(autoScroll, 5000);
    carousel.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);

    return () => {
      if (autoScrollIntervalRef.current) clearInterval(autoScrollIntervalRef.current);
      carousel.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, []);

  return (
    <div className="relative mb-12">
      <style>{`
        .programme-carousel-scroll {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .programme-carousel-scroll::-webkit-scrollbar {
          display: none;
        }
        .programme-card {
          flex: 0 0 calc((100% - 72px) / 4);
          height: auto;
          aspect-ratio: 0.86 / 1;
        }
        @media (max-width: 1024px) {
          .programme-card {
            flex-basis: calc((100% - 24px) / 2);
            aspect-ratio: 1 / 0.9;
          }
        }
        @media (max-width: 640px) {
          .programme-card {
            flex-basis: 100%;
            aspect-ratio: 1 / 0.9;
          }
        }
      `}</style>

      <div className="absolute -left-14 top-1/2 -translate-y-1/2 z-20 hidden 2xl:block">
        <button
          type="button"
          onClick={() => scroll("left")}
          disabled={!canScrollLeft}
          aria-label="Previous programmes"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 bg-white shadow-sm transition-opacity hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLeft size={20} color="#111111" strokeWidth={2} />
        </button>
      </div>

      <div className="absolute -right-14 top-1/2 -translate-y-1/2 z-20 hidden 2xl:block">
        <button
          type="button"
          onClick={() => scroll("right")}
          disabled={!canScrollRight}
          aria-label="Next programmes"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 bg-white shadow-sm transition-opacity hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronRight size={20} color="#111111" strokeWidth={2} />
        </button>
      </div>

      <div className="overflow-hidden">
        <div
          ref={carouselRef}
          className="programme-carousel-scroll flex gap-6 overflow-x-auto scroll-smooth px-0"
        >
          {PROGRAMMES.map((prog) => (
            <button
              type="button"
              key={prog.id}
              onClick={() => onSelectOccasion(prog.occasion)}
              className="programme-card rounded-3xl overflow-hidden group cursor-pointer text-left"
            >
              <div className="relative w-full h-full">
                <img
                  src={prog.image}
                  alt={prog.title}
                  width="640"
                  height="744"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
                <div className="absolute top-4 right-4">
                  <div className="w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center text-white text-lg font-bold shadow-lg">
                    {prog.icon}
                  </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3 className="text-white text-xl font-semibold leading-tight">
                    {prog.title}
                  </h3>
                  <p className="text-xs text-white/80 mt-1">
                    Filter by {prog.occasion} →
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 w-full h-1 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-orange-500 rounded-full transition-all duration-300"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
    </div>
  );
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
                ? "border-orange-500 bg-orange-500 text-white"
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
      setFetchError(
        "Unable to load products right now. Please try again in a moment."
      );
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

  const handleSelectProgrammeOccasion = (occasion) => {
    setFilters((prev) => ({
      ...prev,
      occasion: prev.occasion.includes(occasion)
        ? prev.occasion
        : [occasion],
    }));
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
        description="Explore Trazoo corporate gifting products: branded apparel, drinkware, bags, stationery, tech accessories, gourmet hampers and custom kits for employees, clients and events across India."
        path="/products"
      />

      <Navbar />

      <main className="bg-white pt-20 pb-28 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          {/* ===== BREADCRUMB ===== */}
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-8">
            <Link to="/" className="hover:text-gray-900">
              Home
            </Link>
            <span>/</span>
            <span className="text-gray-900 font-medium">Products</span>
          </div>

          {/* ===== HEADING + PROGRAMME CAROUSEL ===== */}
          <div className="mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-3">
              Gifting Events
            </p>
            <h1 className="text-4xl md:text-5xl font-serif text-gray-900 mb-10">
              Every occasion a company{" "}
              <span className="text-orange-500 italic font-serif">
                gifts on.
              </span>
            </h1>

            <ProgrammeCarousel
              onSelectOccasion={handleSelectProgrammeOccasion}
            />
          </div>

          {/* ===== CATALOG HEADER + SEARCH BAR ===== */}
          <div ref={catalogSectionRef} className="scroll-mt-24">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">
                  Corporate Gifting Catalog
                </p>
                <h2 className="text-3xl font-serif text-gray-900">
                  Pick products &amp; build your custom kit.
                </h2>
                <p className="text-sm text-gray-600 mt-1.5">
                  All prices are indicative bulk estimates. Select multiple
                  items to build a custom package or request any specific brand.
                </p>
              </div>

              {/* Search + Sort */}
              <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                <div className="relative flex-1 sm:w-80">
                  <Search
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search bottles, polo, laptop bag, Diwali..."
                    aria-label="Search corporate gifting products"
                    className="min-h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-9 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none"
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
                  className="min-h-11 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-800 focus:border-orange-500 focus:outline-none"
                >
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="moq_asc">Lowest MOQ First</option>
                  <option value="newest">Newest Added</option>
                </select>
              </div>
            </div>

            {/* Mobile Filter Button */}
            <div className="mb-6 md:hidden">
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 font-semibold text-gray-900 transition-colors hover:bg-gray-50"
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
                <div className="sticky top-24">
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-gray-900">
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
                  <div className="rounded-2xl border border-dashed border-gray-300 py-16 px-4 text-center">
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
            <h2 className="text-3xl md:text-4xl font-serif text-gray-900 mb-4">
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
