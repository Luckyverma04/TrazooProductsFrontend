import { PackageCheck, ArrowRight, ChevronUp } from "lucide-react";

const GiftPackageBar = ({
  items,
  kitQuantity,
  estimatedPerKit,
  estimatedTotal,
  onOpenDrawer,
  onRequestProposal,
}) => {
  if (!items || items.length === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-gray-800 bg-gray-950/95 text-white backdrop-blur-md shadow-[0_-8px_30px_rgba(0,0,0,0.25)]">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center justify-between sm:justify-start gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shrink-0">
              <PackageCheck size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">
                Gift Package ({items.length}{" "}
                {items.length === 1 ? "item" : "items"} · {kitQuantity} kits)
              </p>
              <p className="text-xs text-gray-300">
                Est. ₹{estimatedPerKit.toLocaleString("en-IN")}/kit ·{" "}
                <span className="text-orange-400 font-semibold">
                  Total Est. ₹{estimatedTotal.toLocaleString("en-IN")}
                </span>{" "}
                <span className="text-gray-400 hidden md:inline">
                  (Indicative, negotiable)
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="min-h-10 flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-700 bg-gray-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-gray-800 transition-colors"
          >
            <ChevronUp size={16} />
            Customize Package
          </button>
          <button
            type="button"
            onClick={onRequestProposal}
            className="min-h-10 flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-orange-600 transition-colors"
          >
            Request Proposal
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default GiftPackageBar;
