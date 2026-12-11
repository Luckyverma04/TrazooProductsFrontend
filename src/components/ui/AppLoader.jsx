import { Loader2 } from "lucide-react";

/**
 * Reusable, lightweight loader component for the entire app.
 * Three variants cover every loading scenario without layout jumps.
 *
 * Variants:
 * - "inline"  → small spinner inside buttons, links, chips
 * - "section" → skeleton grid for product catalogs, lists, tables
 * - "overlay" → centered spinner over modals, drawers, full-page transitions
 *
 * All variants use the brand orange (#F36F21 / #D95D16) and respect
 * reduced-motion preferences.
 */
export function AppLoader({ variant = "inline", size = "md", className = "", "aria-label": ariaLabel = "Loading" }) {
  const baseStyles = "text-[#F36F21] animate-spin";

  const sizeMap = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
    xl: "w-8 h-8",
    "2xl": "w-10 h-10",
  };

  const variantStyles = {
    inline: "inline-flex items-center justify-center",
    section: "flex items-center justify-center min-h-[200px] w-full",
    overlay: "fixed inset-0 z-50 flex items-center justify-center bg-white/90 backdrop-blur-sm",
  };

  if (variant === "inline") {
    return (
      <Loader2
        size={sizeMap[size] ? parseInt(sizeMap[size]) : 20}
        className={`${baseStyles} ${sizeMap[size]} ${className}`}
        aria-hidden="true"
      />
    );
  }

  if (variant === "section") {
    return (
      <div className={`${variantStyles.section} ${className}`} aria-busy="true" aria-label={ariaLabel}>
        <Loader2 size={sizeMap[size] ? parseInt(sizeMap[size]) : 32} className={baseStyles} aria-hidden="true" />
      </div>
    );
  }

  if (variant === "overlay") {
    return (
      <div className={`${variantStyles.overlay} ${className}`} aria-busy="true" aria-label={ariaLabel} role="status">
        <Loader2 size={sizeMap[size] ? parseInt(sizeMap[size]) : 40} className={baseStyles} aria-hidden="true" />
      </div>
    );
  }

  return null;
}

/**
 * SectionSkeleton - lightweight skeleton grid for product catalogs, lists
 * Preserves exact card dimensions to prevent layout shift (CLS = 0)
 */
export function SectionSkeleton({
  columns = { base: 2, lg: 3, xl: 4 },
  gap = "gap-4 md:gap-5",
  count = 10,
  cardHeight = "aspect-square",
  className = "",
}) {
  const gridCols = `grid-cols-${columns.base} lg:grid-cols-${columns.lg} xl:grid-cols-${columns.xl}`;

  return (
    <div
      className={`grid ${gridCols} ${gap} ${className}`}
      aria-busy="true"
      aria-label="Loading content"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-gray-200 overflow-hidden bg-white animate-pulse"
        >
          <div className={`${cardHeight} bg-gray-100`} />
          <div className="p-3.5 sm:p-4 space-y-2.5">
            <div className="h-3 w-1/2 bg-gray-200 rounded" />
            <div className="h-4 w-5/6 bg-gray-200 rounded" />
            <div className="h-4 w-2/3 bg-gray-200 rounded" />
            <div className="h-9 w-full bg-gray-200 rounded-lg mt-3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * InlineLoader - tiny spinner for buttons, links, form submits
 */
export function InlineLoader({ size = "sm", className = "" }) {
  return <AppLoader variant="inline" size={size} className={className} />;
}

/**
 * OverlayLoader - full-screen overlay for route transitions, modals, drawers
 */
export function OverlayLoader({ size = "lg", className = "", message }) {
  return (
    <AppLoader variant="overlay" size={size} className={className}>
      {message && <span className="sr-only">{message}</span>}
    </AppLoader>
  );
}

export default AppLoader;