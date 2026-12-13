import poster from "../../assets/range/brand-studio.webp";

// The supplied artwork includes its own outer heading, border and footer.
// Frame only the inner product photo and its centered activation label.
export default function StudioPoster() {
  return (
    <img
      src={poster}
      alt=""
      width={1600}
      height={900}
      fetchPriority="high"
      decoding="async"
      draggable={false}
      className="absolute left-1/2 top-[49.5%] h-[124%] w-[112%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover object-center"
    />
  );
}
