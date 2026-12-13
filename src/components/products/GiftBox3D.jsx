import StudioPoster from "./StudioPoster";
import React, {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  RoundedBox,
  ContactShadows,
  Environment,
  Lightformer,
  Html,
} from "@react-three/drei";
import {
    Sparkles,
  RotateCcw,
  Layers,
  GlassWater,
  Coffee,
  BookOpen,
  Shirt,
  Backpack,
  BatteryCharging,
  Trophy,
  Gift,
  ImagePlus,
  Menu,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { useFootprintTracker } from "../../hooks/useFootprintTracker";

/* ============================================================
   CONFIG
   ============================================================ */

const STAGE_BASE_Y = -0.82;

const FINISH_PRESETS = [
  {
    id: "obsidian",
    name: "Obsidian Black",
    color: "#18181b",
    metalness: 0.35,
    roughness: 0.45,
    logoColor: "#f36f21",
    uvColor: "#f97316",
  },
  {
    id: "steel",
    name: "Brushed Steel",
    color: "#cbd5e1",
    metalness: 0.9,
    roughness: 0.22,
    logoColor: "#0f172a",
    uvColor: "#2563eb",
  },
  {
    id: "orange",
    name: "Signature Copper-Orange",
    color: "#d95d16",
    metalness: 0.55,
    roughness: 0.3,
    logoColor: "#ffffff",
    uvColor: "#fde68a",
  },
  {
    id: "navy",
    name: "Executive Navy",
    color: "#0f172a",
    metalness: 0.4,
    roughness: 0.38,
    logoColor: "#f8fafc",
    uvColor: "#fb923c",
  },
  {
    id: "ivory",
    name: "Ivory White",
    color: "#f3efe6",
    metalness: 0.15,
    roughness: 0.5,
    logoColor: "#0f172a",
    uvColor: "#ea580c",
  },
];

const BRANDING_MODES = [
  { id: "laser", label: "Laser Engraving", surcharge: 25 },
  { id: "uv", label: "UV Color Print", surcharge: 35 },
  { id: "none", label: "Plain (No Logo)", surcharge: 0 },
];

/**
 * Soft goods (fabric / leather) shouldn't look like polished metal,
 * so we flatten metalness and raise roughness for them.
 */
const surface = (finish, soft = false) => ({
  color: finish.color,
  metalness: soft ? 0.02 : finish.metalness,
  roughness: soft ? 0.88 : finish.roughness,
});

/* ============================================================
   SURFACE-FITTED BRAND DECAL (curved or flat canvas texture)
   Renders brand text or uploaded logo onto an offscreen alpha
   canvas so graphics hug curved cylinders/cones & flat panels
   flush with the finish (zero z-fighting, zero boxy patch).
   ============================================================ */

function parseHexRgb(hex) {
  const clean = String(hex || "#ffffff").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Strips flat uniform light/white rectangular backdrops (common in uploaded JPGs)
 * while leaving already-transparent PNGs untouched, and optionally tints into
 * an engraved/etched monochrome pass for Laser/Deboss/Embroidery mode.
 */
function buildProcessedLogoCanvas(img, mode, etchHex) {
  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const w = Math.max(1, Math.round((img.width || 256) * scale));
  const h = Math.max(1, Math.round((img.height || 256) * scale));

  const scratch = document.createElement("canvas");
  scratch.width = w;
  scratch.height = h;
  const sctx = scratch.getContext("2d", { willReadFrequently: true });
  sctx.drawImage(img, 0, 0, w, h);

  let imgData;
  try {
    imgData = sctx.getImageData(0, 0, w, h);
  } catch {
    return scratch;
  }

  const data = imgData.data;
  const sampleAt = (x, y) => {
    const idx = (y * w + x) * 4;
    return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
  };

  const corners = [
    sampleAt(0, 0),
    sampleAt(w - 1, 0),
    sampleAt(0, h - 1),
    sampleAt(w - 1, h - 1),
  ];

  const allOpaque = corners.every((c) => c[3] >= 242);
  const bgR = corners.reduce((s, c) => s + c[0], 0) / 4;
  const bgG = corners.reduce((s, c) => s + c[1], 0) / 4;
  const bgB = corners.reduce((s, c) => s + c[2], 0) / 4;
  const cornerSpread = Math.max(
    ...corners.map(
      (c) => Math.abs(c[0] - bgR) + Math.abs(c[1] - bgG) + Math.abs(c[2] - bgB)
    )
  );
  const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
  const shouldStripLightBackdrop = allOpaque && cornerSpread < 26 && bgLum > 224;

  const [er, eg, eb] = parseHexRgb(etchHex);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    let a = data[i + 3];

    if (shouldStripLightBackdrop) {
      const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
      if (dist < 22) {
        a = 0;
      } else if (dist < 56) {
        a = Math.round(a * ((dist - 22) / 34));
      }
      data[i + 3] = a;
    }

    if (mode === "laser" && a > 0) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // Preserve tonal detail inside the etched mark while matching finish tone
      const shade = 0.72 + 0.28 * (1 - Math.abs(lum - 0.5));
      data[i] = Math.min(255, Math.round(er * shade));
      data[i + 1] = Math.min(255, Math.round(eg * shade));
      data[i + 2] = Math.min(255, Math.round(eb * shade));
    }
  }

  sctx.putImageData(imgData, 0, 0);
  return scratch;
}

function drawWrappedBrandText(ctx, w, h, rawText, color, mode) {
  const label = (rawText || "YOUR LOGO").trim() || "YOUR LOGO";
  const maxTextW = w * 0.86;
  const words = label.split(/\s+/).filter(Boolean);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;

  if (mode === "laser") {
    ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
    ctx.shadowOffsetY = 3;
    ctx.shadowBlur = 4;
  } else {
    ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 3;
  }

  let fontSize = Math.round(h * 0.26);
  const minFont = Math.max(28, Math.round(h * 0.11));
  const buildFont = (sz) =>
    `700 ${sz}px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif`;

  ctx.font = buildFont(fontSize);

  // Try single line down to 72% of initial size; wrap into 2 lines if multi-word
  let lines = [label];
  while (ctx.measureText(label).width > maxTextW && fontSize > minFont) {
    if (words.length >= 2 && fontSize <= Math.round(h * 0.2)) {
      const mid = Math.ceil(words.length / 2);
      const l1 = words.slice(0, mid).join(" ");
      const l2 = words.slice(mid).join(" ");
      lines = [l1, l2];
      while (
        Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) >
          maxTextW &&
        fontSize > minFont
      ) {
        fontSize -= 4;
        ctx.font = buildFont(fontSize);
      }
      break;
    }
    fontSize -= 4;
    ctx.font = buildFont(fontSize);
  }

  if (lines.length === 1) {
    ctx.fillText(lines[0], w / 2, h / 2);
  } else {
    const lineGap = fontSize * 1.18;
    ctx.fillText(lines[0], w / 2, h / 2 - lineGap / 2);
    ctx.fillText(lines[1], w / 2, h / 2 + lineGap / 2);
  }
  ctx.restore();
}

function paintSurfaceCanvas(target, { mode, text, logoUrl, color }) {
  const { canvas, ctx, texture } = target;
  const cw = canvas.width;
  const ch = canvas.height;
  ctx.clearRect(0, 0, cw, ch);
  texture.needsUpdate = true;

  if (mode === "none") return undefined;

  let cancelled = false;

  const drawImgOrText = (img) => {
    if (cancelled) return;
    ctx.clearRect(0, 0, cw, ch);

    if (img) {
      const processed = buildProcessedLogoCanvas(img, mode, color);
      const padX = cw * 0.1;
      const padY = ch * 0.1;
      const boxW = cw - padX * 2;
      const boxH = ch - padY * 2;
      const imgAspect = processed.width / Math.max(1, processed.height);

      let dw = boxW;
      let dh = dw / imgAspect;
      if (dh > boxH) {
        dh = boxH;
        dw = dh * imgAspect;
      }
      ctx.drawImage(processed, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    } else {
      drawWrappedBrandText(ctx, cw, ch, text, color, mode);
    }

    texture.needsUpdate = true;
  };

  if (logoUrl) {
    const img = new Image();
    img.onload = () => drawImgOrText(img);
    img.onerror = () => drawImgOrText(null);
    img.src = logoUrl;
    return () => {
      cancelled = true;
    };
  }

  drawImgOrText(null);
  return undefined;
}

// Share identical painted surfaces while any decal still uses them.
const brandTextures = new Map();

function useSurfaceBrandTexture({ mode, text, logoUrl, color, aspect }) {
  const height = Math.max(220, Math.round(1024 / Math.max(0.4, aspect || 1)));
  const [texture, setTexture] = useState(null);
  useEffect(() => {
    if (mode === "none") return;
    const key = JSON.stringify([height, mode, text, logoUrl, color]);
    let entry = brandTextures.get(key);
    if (!entry) {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = height;
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const cancel = paintSurfaceCanvas({ canvas, ctx: canvas.getContext("2d"), texture: map }, { mode, text, logoUrl, color });
      entry = { map, cancel, users: 0 };
      brandTextures.set(key, entry);
    }
    entry.users++;
    let active = true;
    queueMicrotask(() => { if (active) setTexture({ key, map: entry.map }); });
    return () => {
      active = false;
      if (--entry.users === 0) {
        entry.cancel?.();
        entry.map.dispose();
        brandTextures.delete(key);
      }
    };
  }, [height, mode, text, logoUrl, color]);
  return texture?.key === JSON.stringify([height, mode, text, logoUrl, color]) ? texture.map : null;
}

function SurfaceBrandDecal({ slot, brand, isSoft = false }) {
  const { mode, text, logoUrl, finish } = brand;
  const color =
    slot.color || (mode === "uv" ? finish.uvColor : finish.logoColor);

  const isCurved = slot.shape === "cylinder";
  const aspect = isCurved
    ? ((slot.radiusTop + slot.radiusBottom) * 0.5 * slot.thetaLength) /
      Math.max(0.1, slot.height)
    : (slot.w || 0.5) / Math.max(0.1, slot.h || 0.4);

  const texture = useSurfaceBrandTexture({
    mode,
    text,
    logoUrl,
    color,
    aspect,
  });

  if (mode === "none" || !texture) return null;

  const isUv = mode === "uv";
  const matProps = {
    map: texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    roughness: isUv ? (isSoft ? 0.65 : 0.28) : isSoft ? 0.85 : 0.48,
    metalness: isUv ? 0.08 : isSoft ? 0.04 : Math.min(0.82, finish.metalness + 0.15),
  };

  if (isCurved) {
    return (
      <mesh
        position={slot.position}
        rotation={slot.rotation || [0, 0, 0]}
        renderOrder={2}
      >
        <cylinderGeometry
          args={[
            slot.radiusTop,
            slot.radiusBottom,
            slot.height,
            48,
            1,
            true,
            -slot.thetaLength / 2,
            slot.thetaLength,
          ]}
        />
        <meshStandardMaterial {...matProps} />
      </mesh>
    );
  }

  return (
    <mesh
      position={slot.position}
      rotation={slot.rotation || [0, 0, 0]}
      renderOrder={2}
    >
      <planeGeometry args={[slot.w, slot.h]} />
      <meshStandardMaterial {...matProps} />
    </mesh>
  );
}

/* ============================================================
   PRODUCT MODELS (each one sits with its base at y = 0)
   ============================================================ */

function Bottle({ finish, progress, brand }) {
  const lidRef = useRef();
  useFrame(() => {
    if (lidRef.current) {
      lidRef.current.position.y = 1.745 + progress.current * 0.6;
    }
  });

  return (
    <group>
      <mesh castShadow position={[0, 0.825, 0]}>
        <cylinderGeometry args={[0.42, 0.4, 1.65, 64]} />
        <meshStandardMaterial {...surface(finish)} />
      </mesh>

      <mesh position={[0, 1.655, 0]}>
        <cylinderGeometry args={[0.425, 0.425, 0.05, 64]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.15} />
      </mesh>

      <group ref={lidRef} position={[0, 1.745, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.41, 0.41, 0.18, 64]} />
          <meshStandardMaterial color="#09090b" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.14, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.14, 0.025, 20, 48, Math.PI]} />
          <meshStandardMaterial color="#f36f21" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>

      <SurfaceBrandDecal
        brand={brand}
        slot={{
          shape: "cylinder",
          position: [0, 0.94, 0],
          radiusTop: 0.4175,
          radiusBottom: 0.4105,
          height: 0.56,
          thetaLength: 1.24,
        }}
      />
    </group>
  );
}

function Mug({ finish, brand }) {
  return (
    <group>
      <mesh castShadow position={[-0.08, 0.5, 0]}>
        <cylinderGeometry args={[0.46, 0.42, 1, 64]} />
        <meshStandardMaterial {...surface(finish)} />
      </mesh>
      {/* coffee surface */}
      <mesh position={[-0.08, 1.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.4, 48]} />
        <meshStandardMaterial color="#3b2412" roughness={0.35} />
      </mesh>
      {/* handle */}
      <mesh position={[0.36, 0.5, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.24, 0.06, 16, 32, Math.PI]} />
        <meshStandardMaterial {...surface(finish)} />
      </mesh>
      <SurfaceBrandDecal
        brand={brand}
        slot={{
          shape: "cylinder",
          position: [-0.08, 0.5, 0],
          radiusTop: 0.4535,
          radiusBottom: 0.4315,
          height: 0.54,
          thetaLength: 1.24,
        }}
      />
    </group>
  );
}

function Notebook({ finish, brand }) {
  return (
    <group>
      <RoundedBox
        args={[0.9, 1.25, 0.14]}
        radius={0.03}
        smoothness={3}
        position={[0, 0.625, 0]}
        castShadow
      >
        <meshStandardMaterial {...surface(finish, true)} />
      </RoundedBox>
      {/* page edge */}
      <mesh position={[0.452, 0.625, 0]}>
        <boxGeometry args={[0.012, 1.18, 0.1]} />
        <meshStandardMaterial color="#fafaf9" roughness={0.9} />
      </mesh>
      {/* elastic band */}
      <mesh position={[0.3, 0.625, 0]}>
        <boxGeometry args={[0.05, 1.26, 0.15]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </mesh>
      <SurfaceBrandDecal
        brand={brand}
        isSoft
        slot={{ position: [-0.07, 0.8, 0.0715], w: 0.54, h: 0.42 }}
      />
    </group>
  );
}

function TShirt({ finish, brand }) {
  const fabric = surface(finish, true);
  return (
    <group>
      <RoundedBox
        args={[1, 1.2, 0.3]}
        radius={0.06}
        smoothness={3}
        position={[0, 0.6, 0]}
        castShadow
      >
        <meshStandardMaterial {...fabric} />
      </RoundedBox>
      <RoundedBox
        args={[0.5, 0.32, 0.3]}
        radius={0.05}
        smoothness={3}
        position={[0.68, 1.04, 0]}
        rotation={[0, 0, -0.6]}
      >
        <meshStandardMaterial {...fabric} />
      </RoundedBox>
      <RoundedBox
        args={[0.5, 0.32, 0.3]}
        radius={0.05}
        smoothness={3}
        position={[-0.68, 1.04, 0]}
        rotation={[0, 0, 0.6]}
      >
        <meshStandardMaterial {...fabric} />
      </RoundedBox>
      {/* neckline */}
      <mesh position={[0, 1.201, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.16, 32]} />
        <meshStandardMaterial color="#0b0b0f" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.17, 0.035, 12, 32]} />
        <meshStandardMaterial {...fabric} />
      </mesh>
      <SurfaceBrandDecal
        brand={brand}
        isSoft
        slot={{ position: [0, 0.82, 0.1515], w: 0.52, h: 0.4 }}
      />
    </group>
  );
}

function BackpackModel({ finish, brand }) {
  const fabric = surface(finish, true);
  return (
    <group>
      <RoundedBox
        args={[1, 1.3, 0.5]}
        radius={0.14}
        smoothness={4}
        position={[0, 0.65, 0]}
        castShadow
      >
        <meshStandardMaterial {...fabric} />
      </RoundedBox>
      {/* front pocket */}
      <RoundedBox
        args={[0.8, 0.55, 0.22]}
        radius={0.1}
        smoothness={4}
        position={[0, 0.35, 0.3]}
      >
        <meshStandardMaterial {...fabric} />
      </RoundedBox>
      <mesh position={[0, 0.5, 0.412]}>
        <boxGeometry args={[0.7, 0.025, 0.012]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      {/* main zip */}
      <mesh position={[0, 1.12, 0.253]}>
        <boxGeometry args={[0.94, 0.025, 0.012]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      {/* top handle */}
      <mesh position={[0, 1.3, 0]}>
        <torusGeometry args={[0.16, 0.03, 12, 32, Math.PI]} />
        <meshStandardMaterial color="#f36f21" roughness={0.5} />
      </mesh>
      <SurfaceBrandDecal
        brand={brand}
        isSoft
        slot={{ position: [0, 0.86, 0.2515], w: 0.52, h: 0.34 }}
      />
    </group>
  );
}

function PowerBank({ finish, brand }) {
  return (
    <group>
      <RoundedBox
        args={[0.78, 1.25, 0.2]}
        radius={0.08}
        smoothness={4}
        position={[0, 0.625, 0]}
        castShadow
      >
        <meshStandardMaterial {...surface(finish)} />
      </RoundedBox>
      {/* ports */}
      <mesh position={[-0.18, 1.252, 0]}>
        <boxGeometry args={[0.14, 0.012, 0.1]} />
        <meshStandardMaterial color="#09090b" roughness={0.4} />
      </mesh>
      <mesh position={[0.08, 1.252, 0]}>
        <boxGeometry args={[0.14, 0.012, 0.1]} />
        <meshStandardMaterial color="#09090b" roughness={0.4} />
      </mesh>
      {/* LED indicators */}
      {[-0.27, -0.09, 0.09, 0.27].map((x) => (
        <mesh key={x} position={[x, 1.07, 0.102]}>
          <boxGeometry args={[0.1, 0.035, 0.01]} />
          <meshStandardMaterial
            color="#22c55e"
            emissive="#22c55e"
            emissiveIntensity={0.9}
          />
        </mesh>
      ))}
      <SurfaceBrandDecal
        brand={brand}
        slot={{ position: [0, 0.56, 0.1015], w: 0.5, h: 0.44 }}
      />
    </group>
  );
}

function TrophyModel({ finish, brand }) {
  const metal = surface(finish);
  return (
    <group>
      <mesh castShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.5, 0.55, 0.2, 48]} />
        <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.26, 0]}>
        <cylinderGeometry args={[0.35, 0.4, 0.12, 48]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, 0.545, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 0.45, 24]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      {/* cup */}
      <mesh castShadow position={[0, 1.07, 0]}>
        <cylinderGeometry args={[0.42, 0.12, 0.6, 48]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, 1.37, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.02, 12, 48]} />
        <meshStandardMaterial color="#e9b44c" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* handles */}
      <mesh position={[-0.36, 1.12, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.17, 0.03, 12, 24, Math.PI]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0.36, 1.12, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.17, 0.03, 12, 24, Math.PI]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      {/* name plaque on the base */}
      <mesh position={[0, 0.1, 0.535]}>
        <boxGeometry args={[0.5, 0.12, 0.03]} />
        <meshStandardMaterial color="#e9b44c" metalness={0.85} roughness={0.25} />
      </mesh>
      <SurfaceBrandDecal
        brand={brand}
        slot={{
          position: [0, 0.1, 0.5515],
          w: 0.46,
          h: 0.1,
          color: "#3b2a07",
        }}
      />
      {/* conical logo wrap on the cup */}
      <SurfaceBrandDecal
        brand={brand}
        slot={{
          shape: "cylinder",
          position: [0, 1.11, 0],
          radiusTop: 0.3725,
          radiusBottom: 0.2125,
          height: 0.32,
          thetaLength: 1.45,
        }}
      />
    </group>
  );
}

function Hamper({ finish, progress, brand }) {
  const lidRef = useRef();
  const itemsRef = useRef();

  useFrame(() => {
    const p = progress.current;
    if (lidRef.current) lidRef.current.position.y = 0.84 + p * 0.72;
    if (itemsRef.current) {
      itemsRef.current.visible = p > 0.05;
      itemsRef.current.scale.setScalar(Math.max(p, 0.0001));
    }
  });

  return (
    <group>
      <RoundedBox
        args={[1.3, 0.75, 0.95]}
        radius={0.05}
        smoothness={4}
        position={[0, 0.375, 0]}
        castShadow
      >
        <meshStandardMaterial {...surface(finish, true)} />
      </RoundedBox>

      {/* tissue + goodies, revealed when the lid lifts */}
      <group ref={itemsRef} position={[0, 0.75, 0]}>
        <mesh position={[0, 0.004, 0]}>
          <boxGeometry args={[1.18, 0.012, 0.82]} />
          <meshStandardMaterial color="#fdf6e3" roughness={0.9} />
        </mesh>
        <mesh position={[-0.38, 0.16, 0.05]}>
          <cylinderGeometry args={[0.14, 0.14, 0.3, 24]} />
          <meshStandardMaterial color="#b45309" roughness={0.45} />
        </mesh>
        <mesh position={[0.05, 0.11, 0.12]}>
          <boxGeometry args={[0.32, 0.2, 0.26]} />
          <meshStandardMaterial color="#f36f21" roughness={0.5} />
        </mesh>
        <mesh position={[0.42, 0.24, -0.1]}>
          <cylinderGeometry args={[0.09, 0.09, 0.45, 20]} />
          <meshStandardMaterial color="#2a9d8f" metalness={0.3} roughness={0.35} />
        </mesh>
      </group>

      {/* lid with ribbon and bow */}
      <group ref={lidRef} position={[0, 0.84, 0]}>
        <RoundedBox args={[1.38, 0.18, 1.03]} radius={0.04} smoothness={4}>
          <meshStandardMaterial {...surface(finish, true)} />
        </RoundedBox>
        <mesh>
          <boxGeometry args={[0.16, 0.186, 1.04]} />
          <meshStandardMaterial color="#f36f21" roughness={0.4} />
        </mesh>
        <mesh>
          <boxGeometry args={[1.39, 0.186, 0.16]} />
          <meshStandardMaterial color="#f36f21" roughness={0.4} />
        </mesh>
        <mesh
          position={[-0.14, 0.2, 0]}
          rotation={[0, 0.3, 0.7]}
          scale={[1, 1.2, 0.8]}
        >
          <torusGeometry args={[0.15, 0.04, 12, 28]} />
          <meshStandardMaterial color="#f36f21" roughness={0.4} />
        </mesh>
        <mesh
          position={[0.14, 0.2, 0]}
          rotation={[0, -0.3, -0.7]}
          scale={[1, 1.2, 0.8]}
        >
          <torusGeometry args={[0.15, 0.04, 12, 28]} />
          <meshStandardMaterial color="#f36f21" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.14, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#d95d16" roughness={0.4} />
        </mesh>
      </group>

      <SurfaceBrandDecal
        brand={brand}
        isSoft
        slot={{ position: [0, 0.38, 0.4765], w: 0.8, h: 0.42 }}
      />
    </group>
  );
}

/* ============================================================
   NORMALIZED PRODUCT CATALOG & CAMERA FRAMING SPECS
   Each entry includes calibrated scale + OrbitControls framing
   so every product fits comfortably with generous breathing room.
   ============================================================ */

const PRODUCTS = [
  {
    id: "bottle",
    label: "Flask",
    fullName: "Vacuum Insulated Flask",
    Icon: GlassWater,
    Model: Bottle,
    basePrice: 480,
    scale: 0.94,
    targetY: 0.08,
    cameraDistance: 4.1,
    minDistance: 2.8,
    maxDistance: 6.8,
  },
  {
    id: "mug",
    label: "Mug",
    fullName: "Ceramic Coffee Mug",
    Icon: Coffee,
    Model: Mug,
    basePrice: 250,
    scale: 1.28,
    targetY: -0.14,
    cameraDistance: 4.25,
    minDistance: 2.9,
    maxDistance: 6.8,
  },
  {
    id: "notebook",
    label: "Diary",
    fullName: "Executive Notebook",
    Icon: BookOpen,
    Model: Notebook,
    basePrice: 220,
    scale: 1.24,
    targetY: -0.02,
    cameraDistance: 4.15,
    minDistance: 2.8,
    maxDistance: 6.5,
    laserLabel: "Debossing",
  },
  {
    id: "tshirt",
    label: "T-Shirt",
    fullName: "Classic Cotton T-Shirt",
    Icon: Shirt,
    Model: TShirt,
    basePrice: 320,
    scale: 1.05,
    targetY: -0.12,
    cameraDistance: 4.45,
    minDistance: 3.1,
    maxDistance: 7.2,
    laserLabel: "Embroidery",
  },
  {
    id: "backpack",
    label: "Backpack",
    fullName: "Corporate Laptop Backpack",
    Icon: Backpack,
    Model: BackpackModel,
    basePrice: 650,
    scale: 1.12,
    targetY: -0.02,
    cameraDistance: 4.35,
    minDistance: 3.0,
    maxDistance: 7.0,
    laserLabel: "Embroidery",
  },
  {
    id: "powerbank",
    label: "Power Bank",
    fullName: "Slim Power Bank",
    Icon: BatteryCharging,
    Model: PowerBank,
    basePrice: 700,
    scale: 1.24,
    targetY: -0.02,
    cameraDistance: 4.1,
    minDistance: 2.8,
    maxDistance: 6.5,
  },
  {
    id: "trophy",
    label: "Trophy",
    fullName: "Award Trophy",
    Icon: Trophy,
    Model: TrophyModel,
    basePrice: 550,
    scale: 1.16,
    targetY: 0.0,
    cameraDistance: 4.3,
    minDistance: 3.0,
    maxDistance: 7.0,
  },
  {
    id: "hamper",
    label: "Gift Hamper",
    fullName: "Premium Gift Hamper Box",
    Icon: Gift,
    Model: Hamper,
    basePrice: 900,
    scale: 1.1,
    targetY: -0.14,
    cameraDistance: 4.55,
    minDistance: 3.2,
    maxDistance: 7.6,
    laserLabel: "Hot-foil Stamping",
  },
];

/* ============================================================
   CAMERA FRAMING CONTROLLER & 3D SCENE
   ============================================================ */

/**
 * Smoothly frames the camera & OrbitControls target whenever product,
 * unbox state, or manual reset triggers, then releases so users can orbit freely.
 */
function CameraFramingController({ product, isExploded, resetNonce, controlsRef }) {
  const { camera } = useThree();
  const isAnimatingRef = useRef(true);
  const goalPosRef = useRef(new THREE.Vector3(0, 0.55, 4.2));
  const goalTargetRef = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    const baseDist = product.cameraDistance || 4.2;
    const dist = isExploded ? baseDist * 1.38 : baseDist;
    const targetY = isExploded
      ? Math.max(-0.08, (product.targetY ?? 0) + 0.08)
      : product.targetY ?? 0;

    goalTargetRef.current.set(0, targetY, 0);
    goalPosRef.current.set(
      isExploded ? 0.2 : 0,
      targetY + (isExploded ? 0.65 : 0.42),
      dist
    );
    isAnimatingRef.current = true;
  }, [product, isExploded, resetNonce]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const stopAutoFrame = () => {
      isAnimatingRef.current = false;
    };
    controls.addEventListener("start", stopAutoFrame);
    return () => {
      controls.removeEventListener("start", stopAutoFrame);
    };
  }, [controlsRef]);

  useFrame((_, delta) => {
    if (!isAnimatingRef.current || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 7);
    camera.position.lerp(goalPosRef.current, alpha);
    controlsRef.current.target.lerp(goalTargetRef.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(goalPosRef.current) < 0.015 &&
      controlsRef.current.target.distanceTo(goalTargetRef.current) < 0.015
    ) {
      camera.position.copy(goalPosRef.current);
      controlsRef.current.target.copy(goalTargetRef.current);
      controlsRef.current.update();
      isAnimatingRef.current = false;
    }
  });

  return null;
}

function Rig({ product, finish, brand, isExploded, interacting }) {
  const spinRef = useRef();
  const productRef = useRef();
  const boxRef = useRef();
  const progress = useRef(0);

  useFrame((_, delta) => {
    const target = isExploded ? 1 : 0;
    progress.current += (target - progress.current) * Math.min(1, delta * 6);
    const p = progress.current;

    if (spinRef.current && !interacting.current) {
      spinRef.current.rotation.y += delta * 0.42;
    }
    if (productRef.current) {
      productRef.current.position.x = p * 0.56;
    }
    if (boxRef.current) {
      boxRef.current.visible = p > 0.01;
      boxRef.current.scale.setScalar(Math.max(p, 0.0001));
      boxRef.current.position.x = -1.18 - (1 - p) * 0.55;
    }
  });

  const { Model } = product;

  return (
    <group position={[0, STAGE_BASE_Y, 0]}>
      <group ref={spinRef}>
        <group ref={productRef}>
          <group scale={product.scale}>
            <Model finish={finish} progress={progress} brand={brand} />
          </group>
        </group>

        {/* Companion presentation box, only shown in Unbox view */}
        <group ref={boxRef} position={[-1.18, 0, 0]}>
          <RoundedBox
            args={[0.78, 0.68, 0.78]}
            radius={0.04}
            smoothness={4}
            position={[0, 0.34, 0]}
            castShadow
          >
            <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.15} />
          </RoundedBox>
          <RoundedBox
            args={[0.84, 0.1, 0.84]}
            radius={0.03}
            smoothness={3}
            position={[0, 0.73, 0]}
          >
            <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.2} />
          </RoundedBox>
          <mesh position={[0, 0.34, 0.392]}>
            <planeGeometry args={[0.48, 0.12]} />
            <meshStandardMaterial color="#f36f21" metalness={0.4} roughness={0.35} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function FirstFrame({ onReady }) {
  const reported = useRef(false);
  useFrame(() => {
    if (!reported.current) {
      reported.current = true;
      onReady();
    }
  });
  return null;
}

class SceneErrorBoundary extends React.Component {
  state = { failed: false, notice: "", generation: 0 };
  host = React.createRef();

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    clearTimeout(this.timer);
    this.props.onSettled?.();
    console.error("3D canvas failed", error);
  }

  watch = () => {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.setState({ notice: "Waiting for the first 3D frame." });
      this.props.onSettled?.();
    }, 12000);
  };

  ready = () => {
    clearTimeout(this.timer);
    if (this.state.notice) this.setState({ notice: "" });
    this.props.onSettled?.();
  };

  lost = event => {
    event.preventDefault();
    this.props.onSettled?.();
    clearTimeout(this.timer);
    this.setState({ notice: "Waiting for graphics to reconnect." });
  };

  retry = () => {
    this.setState(prev => ({ generation: prev.generation + 1, failed: false, notice: "" }), this.watch);
  };

  componentDidMount() {
    this.watch();
    this.host.current.addEventListener("webglcontextlost", this.lost, true);
    this.host.current.addEventListener("webglcontextrestored", this.retry, true);
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
    this.host.current.removeEventListener("webglcontextlost", this.lost, true);
    this.host.current.removeEventListener("webglcontextrestored", this.retry, true);
  }

  render() {
    const { failed, notice, generation } = this.state;
    return (
      <div className="relative h-full w-full" ref={this.host}>
        {!failed && <React.Fragment key={generation}>{this.props.children(this.ready)}</React.Fragment>}
        {(failed || notice) && (
          <figure className="absolute inset-0 overflow-hidden">
            <StudioPoster />
            <figcaption role="status" className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded bg-white px-3 py-5 text-center text-xs">
              {failed ? "Could not start the 3D canvas." : notice}
              <button type="button" className="ml-2 font-semibold underline" onClick={this.retry}>Retry</button>
            </figcaption>
          </figure>
        )}
      </div>
    );
  }
}

// Local softboxes keep reflective finishes lit without an external HDR download.
const StudioLighting = React.memo(function StudioLighting() {
  return (
    <Environment resolution={128} frames={1}>
      <color attach="background" args={["#bfc6cf"]} />
      <Lightformer intensity={3} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[5, 3, 1]} />
      <Lightformer intensity={4} position={[-4, 1, 1]} rotation-y={Math.PI / 2} scale={[2, 5, 1]} />
      <Lightformer intensity={2} position={[4, 1, -1]} rotation-y={-Math.PI / 2} scale={[2, 5, 1]} />
    </Environment>
  );
});

/* ============================================================
   MAIN COMPONENT
   ============================================================ */

export default function Product3DViewer({
  onSceneSettled,
  defaultProductId = "bottle",
  availableProductIds,
  prices = {},
  baseUnitPrice,
}) {
  const products = useMemo(
    () =>
      availableProductIds && availableProductIds.length > 0
        ? PRODUCTS.filter((p) => availableProductIds.includes(p.id))
        : PRODUCTS,
    [availableProductIds]
  );

  const [productId, setProductId] = useState(
    products.some((p) => p.id === defaultProductId)
      ? defaultProductId
      : products[0].id
  );
  const [selectedFinish, setSelectedFinish] = useState(FINISH_PRESETS[0]);
  const [brandingMode, setBrandingMode] = useState("laser");
  const [brandText, setBrandText] = useState("ACME CORP");
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoName, setLogoName] = useState("");
  const [logoError, setLogoError] = useState("");
  const [isExploded, setIsExploded] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [resetNonce, setResetNonce] = useState(0);
  const controlsRef = useRef();
  const interacting = useRef(false);
  const { trackCustomizerOpen } = useFootprintTracker();

  const product = products.find((p) => p.id === productId) || products[0];

  const basePrice =
    prices[product.id] ??
    (product.id === "bottle" && baseUnitPrice != null
      ? baseUnitPrice
      : product.basePrice);

  const brandingLabel = (mode) =>
    mode.id === "laser" ? product.laserLabel || mode.label : mode.label;

  const activeBranding =
    BRANDING_MODES.find((b) => b.id === brandingMode) || BRANDING_MODES[0];
  const estimatedUnit = basePrice + activeBranding.surcharge;

  // Free the uploaded logo's object URL when it changes / unmounts
  useEffect(() => {
    return () => {
      if (logoUrl) URL.revokeObjectURL(logoUrl);
    };
  }, [logoUrl]);

  // Escape closes slide-over customizer drawer cleanly
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen]);

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLogoError("Please upload an image file (PNG, JPG, SVG or WebP).");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setLogoError("Logo is too large. Please use an image under 3 MB.");
      return;
    }
    setLogoError("");
    setLogoUrl(URL.createObjectURL(file));
    setLogoName(file.name);
  };

  const clearLogo = () => {
    setLogoUrl(null);
    setLogoName("");
    setLogoError("");
  };

  const handleSelectProduct = (id) => {
    setProductId(id);
    setIsExploded(false);
    const picked = products.find((p) => p.id === id);
    if (picked) {
      trackCustomizerOpen(
        { id: picked.id, name: picked.fullName, category: "3D Studio" },
        { action: "switch_product" }
      );
    }
  };

  const handleToggleDrawer = (nextOpen) => {
    setIsDrawerOpen((prev) => {
      const target = typeof nextOpen === "boolean" ? nextOpen : !prev;
      if (target && !prev) {
        trackCustomizerOpen(
          { id: product.id, name: product.fullName, category: "3D Studio" },
          { action: "open_drawer" }
        );
      }
      return target;
    });
  };

  const handleResetCamera = () => {
    setIsExploded(false);
    setResetNonce((n) => n + 1);
  };

  const brand = {
    mode: brandingMode,
    text: brandText,
    logoUrl,
    finish: selectedFinish,
  };

  const previewMark =
    brandingMode === "none"
      ? "Plain"
      : logoUrl
      ? "Custom Logo"
      : brandText || "YOUR LOGO";

  const ActiveIcon = product.Icon;
  const activeMinDistance = isExploded
    ? (product.minDistance || 2.8) * 1.22
    : product.minDistance || 2.8;
  const activeMaxDistance = isExploded
    ? (product.maxDistance || 7.0) * 1.25
    : product.maxDistance || 7.0;

  return (
    <div className="relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E5DEC9]/90 bg-[#f1ece2] shadow-sm">
      {/* Slim Frosted-Glass Top Control Strip */}
      <div className="relative z-20 flex items-center justify-between gap-2 border-b border-white/60 bg-white/75 px-3 py-2 backdrop-blur-md">
        {/* Burger Trigger + Active Selection Indicator */}
        <button
          type="button"
          onClick={() => handleToggleDrawer()}
          aria-expanded={isDrawerOpen}
          aria-controls="studio-customizer-drawer"
          className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-[#E5DEC9] bg-white/85 px-2.5 py-1.5 text-left shadow-sm backdrop-blur-md transition hover:border-[#F36F21]"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white">
            {isDrawerOpen ? <X size={13} /> : <Menu size={13} />}
          </span>
          <ActiveIcon size={14} className="shrink-0 text-[#D95D16]" />
          <span className="truncate text-xs font-bold text-[#0F172A]">
            {product.fullName}
          </span>
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
            style={{ backgroundColor: selectedFinish.color }}
            title={selectedFinish.name}
          />
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#D95D16]">
            <SlidersHorizontal size={10} />
            {isDrawerOpen ? "Close" : "Customize"}
          </span>
        </button>

        {/* Compact Stage Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsExploded((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition ${
              isExploded
                ? "border-[#0F172A] bg-[#0F172A] text-white shadow-sm"
                : "border-white/70 bg-white/80 text-gray-800 hover:border-orange-300"
            }`}
          >
            <Layers size={12} />
            <span>{isExploded ? "Close Box" : "Unbox"}</span>
          </button>

          <button
            type="button"
            onClick={handleResetCamera}
            className="inline-flex items-center gap-1 rounded-xl border border-white/70 bg-white/80 px-2 py-1.5 text-[11px] font-semibold text-gray-800 backdrop-blur-md hover:border-orange-300"
            title="Reset 3D Camera"
            aria-label="Reset 3D camera"
          >
            <RotateCcw size={12} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Uncluttered 3D Viewport (harmonized aspect/height with catalog imagery) */}
      <div className="relative min-h-0 w-full flex-1 bg-gradient-to-b from-[#f5efe6] via-[#f1ece2] to-[#e9e0d0]">
        <SceneErrorBoundary onSettled={onSceneSettled}>
          {onReady => (
        <Canvas dpr={[1, 2]} camera={{ position: [0, 0.5, 4.2], fov: 38 }}>
            <Suspense
              fallback={
                <Html center>
                  <div className="rounded-xl border border-white/70 bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#0F172A] shadow backdrop-blur-md">
                    Loading 3D Model...
                  </div>
                </Html>
              }
            >
              <FirstFrame onReady={onReady} />
              <ambientLight intensity={0.58} />
              <directionalLight position={[3, 5, 4]} intensity={1.1} />
              <StudioLighting />
              <CameraFramingController
                product={product}
                isExploded={isExploded}
                resetNonce={resetNonce}
                controlsRef={controlsRef}
              />
              <Rig
                key={product.id}
                interacting={interacting}
                product={product}
                finish={selectedFinish}
                brand={brand}
                isExploded={isExploded}
              />
              <ContactShadows
                position={[0, STAGE_BASE_Y, 0]}
                opacity={0.38}
                scale={7.5}
                blur={2.2}
              />
              <OrbitControls
                ref={controlsRef}
                enablePan={false}
                enableDamping
                onStart={() => { interacting.current = true; }}
                onEnd={() => { interacting.current = false; }}
                minDistance={activeMinDistance}
                maxDistance={activeMaxDistance}
                minPolarAngle={Math.PI / 5}
                maxPolarAngle={Math.PI / 1.82}
              />
            </Suspense>
        </Canvas>
          )}
        </SceneErrorBoundary>

        {/* Top-Left Compact Glassy Badge */}
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-xl border border-white/70 bg-white/75 px-2.5 py-1.5 shadow-sm backdrop-blur-md">
          <Sparkles size={12} className="text-[#D95D16]" />
          <div className="text-[11px] leading-tight">
            <span className="font-bold text-[#0F172A]">{selectedFinish.name}</span>
            <span className="mx-1 text-gray-400">&middot;</span>
            <span className="font-medium text-gray-700">{previewMark}</span>
          </div>
        </div>

        {/* Bottom Floating Frosted-Glass Bar (Quick Swatches + Estimate + Drawer Trigger) */}
        <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-2 rounded-2xl border border-white/75 bg-white/75 px-3 py-2 shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-1.5">
            {FINISH_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedFinish(preset)}
                aria-label={`Select ${preset.name}`}
                title={preset.name}
                className={`h-5 w-5 rounded-full border transition-transform ${
                  selectedFinish.id === preset.id
                    ? "scale-110 border-[#F36F21] ring-2 ring-[#F36F21]/35"
                    : "border-black/20 hover:scale-105"
                }`}
                style={{ backgroundColor: preset.color }}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[#0F172A]">
              Est.{" "}
              <span className="text-[#D95D16]">
                ₹{estimatedUnit.toLocaleString("en-IN")}/pc
              </span>
            </span>

            <button
              type="button"
              onClick={() => handleToggleDrawer(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#D95D16]"
            >
              <SlidersHorizontal size={11} />
              <span>Options</span>
            </button>
          </div>
        </div>

        {/* Slide-Over Frosted-Glass Customizer Drawer */}
        {isDrawerOpen && (
          <div
            className="absolute inset-0 z-30 flex justify-end bg-[#0F172A]/25 backdrop-blur-[2px]"
            onClick={() => setIsDrawerOpen(false)}
          >
            <aside
              id="studio-customizer-drawer"
              aria-label="3D product customizer options"
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-[320px] flex-col border-l border-white/70 bg-[#FFFDF9]/95 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-[#E5DEC9]/80 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#D95D16]">
                    3D Customizer
                  </p>
                  <p className="truncate text-xs font-bold text-[#0F172A]">
                    {product.fullName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close customizer drawer"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200 bg-white/80 text-gray-700 hover:bg-white"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain p-3.5">
                {/* 1. Product chooser */}
                <div>
                  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    1. Choose Product
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {products.map((p) => {
                      const active = p.id === product.id;
                      const PIcon = p.Icon;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectProduct(p.id)}
                          aria-pressed={active}
                          className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-center transition ${
                            active
                              ? "border-[#0F172A] bg-[#0F172A] text-white"
                              : "border-gray-200/80 bg-white/70 text-gray-700 hover:border-orange-300"
                          }`}
                        >
                          <PIcon
                            size={15}
                            className={active ? "text-orange-300" : "text-[#D95D16]"}
                          />
                          <span className="text-[10px] font-semibold leading-tight">
                            {p.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Finish swatches */}
                <div>
                  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    2. Colour &amp; Finish:{" "}
                    <span className="text-[#0F172A]">{selectedFinish.name}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {FINISH_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedFinish(preset)}
                        aria-label={preset.name}
                        title={preset.name}
                        className={`h-7 w-7 rounded-full border-2 transition-transform ${
                          selectedFinish.id === preset.id
                            ? "scale-110 border-[#F36F21] ring-2 ring-[#F36F21]/30"
                            : "border-gray-300 hover:scale-105"
                        }`}
                        style={{ backgroundColor: preset.color }}
                      />
                    ))}
                  </div>
                </div>

                {/* 3. Branding method */}
                <div>
                  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    3. Logo Branding Method
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BRANDING_MODES.map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setBrandingMode(mode.id)}
                        className={`rounded-lg border px-1.5 py-1.5 text-center text-[11px] font-semibold transition ${
                          brandingMode === mode.id
                            ? "border-[#0F172A] bg-[#0F172A] text-white"
                            : "border-gray-200/80 bg-white/70 text-gray-700 hover:border-orange-300"
                        }`}
                      >
                        <div className="leading-tight">{brandingLabel(mode)}</div>
                        <div className="text-[10px] opacity-80">
                          {mode.surcharge > 0
                            ? `+₹${mode.surcharge}/pc`
                            : "Included"}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Company name / logo */}
                {brandingMode !== "none" && (
                  <div>
                    <label
                      htmlFor="brand-preview-input"
                      className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500"
                    >
                      4. Brand Name or Logo
                    </label>

                    <input
                      id="brand-preview-input"
                      type="text"
                      maxLength={16}
                      value={brandText}
                      onChange={(e) => setBrandText(e.target.value.toUpperCase())}
                      disabled={Boolean(logoUrl)}
                      placeholder="Enter brand name..."
                      className="w-full rounded-xl border border-gray-300 bg-white/90 px-3 py-1.5 text-xs font-semibold tracking-wider text-[#0F172A] focus:border-[#F36F21] focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
                    />

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-700 hover:border-orange-400">
                        <ImagePlus size={12} className="text-[#D95D16]" />
                        {logoUrl ? "Change logo" : "Upload logo"}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="sr-only"
                        />
                      </label>

                      {logoUrl && (
                        <button
                          type="button"
                          onClick={clearLogo}
                          className="inline-flex max-w-full items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-700 hover:bg-gray-200"
                        >
                          <span className="max-w-[120px] truncate">{logoName}</span>
                          <X size={11} />
                        </button>
                      )}
                    </div>

                    {logoError && (
                      <p className="mt-1 text-[11px] font-medium text-red-600">
                        {logoError}
                      </p>
                    )}
                    <p className="mt-1 text-[10px] text-gray-500">
                      Preview only. Stays locally on your device.
                    </p>
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-[#E5DEC9]/80 bg-white/80 px-4 py-2.5 backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold text-gray-500">
                      Indicative Unit Est. (excl. GST)
                    </p>
                    <p className="text-sm font-bold text-[#D95D16]">
                      ₹{estimatedUnit.toLocaleString("en-IN")}/pc
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    className="rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#D95D16]"
                  >
                    Preview 3D
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
