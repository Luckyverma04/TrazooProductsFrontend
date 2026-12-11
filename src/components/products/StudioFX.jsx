import React, { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";

/* Machine-style turntable. Grows in Unbox view so both items fit. */
export function Turntable({ progress }) {
  const ref = useRef();

  useFrame(() => {
    const s = 1 + progress.current * 0.75;
    ref.current?.scale.set(s, 1, s);
  });

  return (
    <group ref={ref}>
      <mesh position={[0, -0.045, 0]}>
        <cylinderGeometry args={[1, 1.04, 0.08, 72]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.045, 0]}>
        <cylinderGeometry args={[1.045, 1.045, 0.018, 72, 1, true]} />
        <meshBasicMaterial color="#f36f21" />
      </mesh>
      {/* index ticks make the rotation readable */}
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.sin(a) * 0.92, -0.003, Math.cos(a) * 0.92]}
            rotation={[0, a, 0]}
          >
            <boxGeometry args={[0.012, 0.004, i % 9 === 0 ? 0.11 : 0.05]} />
            <meshBasicMaterial color={i % 9 === 0 ? "#f36f21" : "#94a3b8"} />
          </mesh>
        );
      })}
    </group>
  );
}

/* Scan sweep + status card, replayed whenever `signature` changes. */
export function StudioStatus({ signature, finishName, mark }) {
  const [busy, setBusy] = useState(true);
  const timeoutRef = useRef(null);
  const prevSignatureRef = useRef(signature);

  useEffect(() => {
    if (prevSignatureRef.current !== signature) {
      setBusy(true);
      prevSignatureRef.current = signature;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setBusy(false), 900);
    }
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [signature]);

  return (
    <>
      <style>{`
        @keyframes studio-scan { from { top: 8%; opacity: 1 } to { top: 78%; opacity: 0 } }
        @keyframes studio-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }
        .studio-scan { animation: studio-scan .9s ease-in-out forwards }
        .studio-fill { transform-origin: left; animation: studio-fill .9s ease-in-out forwards }
        @media (prefers-reduced-motion: reduce) {
          .studio-scan { display: none }
          .studio-fill { animation: none }
        }
      `}</style>

      <div
        key={`scan-${signature}`}
        className="studio-scan pointer-events-none absolute inset-x-8 h-px bg-[#F36F21] shadow-[0_0_14px_3px_rgba(243,111,33,0.55)]"
      />

      <div className="pointer-events-none absolute left-3 top-3 w-48 overflow-hidden rounded-xl border border-white/80 bg-white/80 shadow-sm backdrop-blur-md">
        <div className="px-2.5 py-1.5 leading-tight">
          <p
            role="status"
            className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A]"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                busy ? "animate-pulse bg-[#F36F21]" : "bg-emerald-500"
              }`}
            />
            {busy ? "Applying design…" : "Preview ready"}
          </p>
          <p className="mt-0.5 truncate text-[10px] font-medium text-gray-600">
            {finishName}, {mark}
          </p>
        </div>
        <div
          key={`bar-${signature}`}
          className="studio-fill h-0.5 bg-[#F36F21]"
        />
      </div>
    </>
  );
}
