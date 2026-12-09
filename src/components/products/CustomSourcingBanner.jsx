import { Sparkles, ArrowRight } from "lucide-react";

const CustomSourcingBanner = ({ onOpenCustomSourcing }) => {
  return (
    <section className="my-12 rounded-3xl bg-gradient-to-br from-[#161616] via-[#221A14] to-[#2C180B] p-6 sm:p-8 md:p-10 text-white shadow-lg overflow-hidden relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl"
      />
      <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/20 border border-orange-400/30 px-3 py-1 text-xs font-semibold text-orange-300">
            <Sparkles size={13} />
            Any Brand · Any Custom Kit
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-normal leading-tight text-white">
            Want a specific brand or custom item in your kit?
          </h2>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed">
            We source from any brand and customize bulk corporate gift kits to
            match your exact budget and occasion. Tell us what you need — we&apos;ll
            curate, brand, and optimize the pricing for you.
          </p>
        </div>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenCustomSourcing}
            className="min-h-12 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors shadow-md"
          >
            Request Custom Brand / Sourcing
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
};

export default CustomSourcingBanner;
