"use client";
import { useState } from "react";
import { ThreeEvent } from "@react-three/fiber";
import { Html, useCursor } from "@react-three/drei";
import * as THREE from "three";
import { EditorObject as EditorObjectType } from "@/types/editor";
import { useEditorStore, DISPLAY_SCALE } from "./useEditorStore";

interface Props {
  object: EditorObjectType;
  onDragStart: (id: string) => void;
  active: boolean;
  onObjectClick?: (object: EditorObjectType) => void;
}

// ── Colour palette ────────────────────────────────────────────────────────────
const COLORS = {
  shop:      "#2563EB",
  elevator:  "#16A34A",
  staircase: "#EA580C",
  escalator: "#7C3AED",
  gate:      "#DC2626",
};

// ── Mesh components ───────────────────────────────────────────────────────────
function ShopMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const W = 6, H = 3, D = 4;
  const op = active ? 0.88 : 0.12;
  const emI = selected && active ? 0.3 : 0;
  return (
    <group scale={selected ? 1.04 : 1}>
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial color={COLORS.shop} emissive={COLORS.shop} emissiveIntensity={emI} transparent opacity={op} />
      </mesh>
      {/* glass front */}
      <mesh position={[0, H / 2, D / 2 + 0.01]}>
        <planeGeometry args={[W * 0.7, H * 0.55]} />
        <meshStandardMaterial color="#bfdbfe" transparent opacity={active ? 0.45 : 0.06} side={THREE.DoubleSide} />
      </mesh>
      {/* roof cap */}
      <mesh position={[0, H + 0.04, 0]}>
        <boxGeometry args={[W + 0.1, 0.07, D + 0.1]} />
        <meshStandardMaterial color="#1d4ed8" transparent opacity={op} />
      </mesh>
    </group>
  );
}

function ElevatorMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const S = 1.5, H = 3;
  const op = active ? 0.88 : 0.12;
  const emI = selected && active ? 0.3 : 0;
  return (
    <group scale={selected ? 1.04 : 1}>
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[S, H, S]} />
        <meshStandardMaterial color={COLORS.elevator} emissive={COLORS.elevator} emissiveIntensity={emI} transparent opacity={op} />
      </mesh>
      {/* door */}
      <mesh position={[0, H * 0.4, S / 2 + 0.01]}>
        <planeGeometry args={[S * 0.55, H * 0.65]} />
        <meshStandardMaterial color="#052e16" transparent opacity={active ? 0.9 : 0.1} side={THREE.DoubleSide} />
      </mesh>
      {/* button panel */}
      <mesh position={[S * 0.35, H * 0.45, S / 2 + 0.02]}>
        <boxGeometry args={[0.12, 0.25, 0.04]} />
        <meshStandardMaterial color="#d1fae5" transparent opacity={op} />
      </mesh>
      <mesh position={[0, H + 0.04, 0]}>
        <boxGeometry args={[S + 0.1, 0.08, S + 0.1]} />
        <meshStandardMaterial color="#15803d" transparent opacity={op} />
      </mesh>
    </group>
  );
}

const STEP_COUNT = 10;
const STEP_RISE  = 0.30;
const STEP_RUN   = 0.28;
const STEP_W     = 1.2;

function StaircaseMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const totalDepth  = STEP_COUNT * STEP_RUN;
  const totalHeight = STEP_COUNT * STEP_RISE;
  const op = active ? 1 : 0.12;
  const emI = selected && active ? 0.25 : 0;
  return (
    <group scale={selected ? 1.04 : 1}>
      <mesh position={[0, totalHeight / 2, 0]}>
        <boxGeometry args={[STEP_W - 0.1, totalHeight, totalDepth]} />
        <meshStandardMaterial color="#c2410c" transparent opacity={active ? 0.3 : 0.07} />
      </mesh>
      {Array.from({ length: STEP_COUNT }).map((_, i) => (
        <mesh key={i} position={[0, i * STEP_RISE + STEP_RISE / 2, i * STEP_RUN - totalDepth / 2 + STEP_RUN / 2]}>
          <boxGeometry args={[STEP_W, STEP_RISE, STEP_RUN]} />
          <meshStandardMaterial color={COLORS.staircase} emissive={COLORS.staircase} emissiveIntensity={emI} transparent opacity={op} />
        </mesh>
      ))}
    </group>
  );
}

function EscalatorMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const W = 1.2, H = 3, D = 2.8;
  const op = active ? 0.88 : 0.12;
  const emI = selected && active ? 0.3 : 0;
  // slanted ramp
  const angle = Math.atan2(H, D);
  const len   = Math.sqrt(H * H + D * D);
  return (
    <group scale={selected ? 1.04 : 1}>
      {/* ramp body */}
      <mesh
        position={[0, H / 2, 0]}
        rotation={[angle, 0, 0]}
      >
        <boxGeometry args={[W, 0.18, len]} />
        <meshStandardMaterial color={COLORS.escalator} emissive={COLORS.escalator} emissiveIntensity={emI} transparent opacity={op} />
      </mesh>
      {/* side rails */}
      {[-W / 2 + 0.06, W / 2 - 0.06].map((x, i) => (
        <mesh key={i} position={[x, H / 2 + 0.25, 0]} rotation={[angle, 0, 0]}>
          <boxGeometry args={[0.06, 0.06, len]} />
          <meshStandardMaterial color="#5b21b6" transparent opacity={op} />
        </mesh>
      ))}
      {/* base */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[W + 0.1, 0.08, D + 0.1]} />
        <meshStandardMaterial color="#4c1d95" transparent opacity={op} />
      </mesh>
    </group>
  );
}

function GateMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const W = 3, H = 2.8, T = 0.15;
  const op = active ? 0.88 : 0.12;
  const emI = selected && active ? 0.3 : 0;
  return (
    <group scale={selected ? 1.04 : 1}>
      {/* frame top */}
      <mesh position={[0, H, 0]}>
        <boxGeometry args={[W + T * 2, T, T]} />
        <meshStandardMaterial color={COLORS.gate} emissive={COLORS.gate} emissiveIntensity={emI} transparent opacity={op} />
      </mesh>
      {/* frame left */}
      <mesh position={[-W / 2 - T / 2, H / 2, 0]}>
        <boxGeometry args={[T, H, T]} />
        <meshStandardMaterial color={COLORS.gate} emissive={COLORS.gate} emissiveIntensity={emI} transparent opacity={op} />
      </mesh>
      {/* frame right */}
      <mesh position={[W / 2 + T / 2, H / 2, 0]}>
        <boxGeometry args={[T, H, T]} />
        <meshStandardMaterial color={COLORS.gate} emissive={COLORS.gate} emissiveIntensity={emI} transparent opacity={op} />
      </mesh>
      {/* gate panel (semi-transparent) */}
      <mesh position={[0, H / 2, 0]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial color={COLORS.gate} transparent opacity={active ? 0.15 : 0.04} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ── Selection ring sizes (post-scale, scene units) ────────────────────────────
const RING_SIZES: Record<string, [number, number]> = {
  shop:      [4.2 * DISPLAY_SCALE, 4.6 * DISPLAY_SCALE],
  elevator:  [1.1 * DISPLAY_SCALE, 1.35 * DISPLAY_SCALE],
  staircase: [2.2 * DISPLAY_SCALE, 2.5 * DISPLAY_SCALE],
  escalator: [1.8 * DISPLAY_SCALE, 2.1 * DISPLAY_SCALE],
  gate:      [2.0 * DISPLAY_SCALE, 2.3 * DISPLAY_SCALE],
};

// ── Tooltip ───────────────────────────────────────────────────────────────────
function Tooltip({ object }: { object: EditorObjectType }) {
  const label = object.name || object.type;
  return (
    <Html
      position={[0, (3 / DISPLAY_SCALE) * 0.28, 0]}
      center
      distanceFactor={12}
      style={{ pointerEvents: "none" }}
    >
      <div style={{
        background: "rgba(15,17,23,0.88)",
        border: "1px solid rgba(255,255,255,0.10)",
        borderRadius: 6,
        padding: "3px 7px",
        boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
        whiteSpace: "nowrap",
      }}>
        <p style={{ color: "rgba(255,255,255,0.80)", fontSize: 9, fontWeight: 600, margin: 0 }}>{label}</p>
      </div>
    </Html>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function EditorObject({ object, onDragStart, active, onObjectClick }: Props) {
  const { selectedId, selectObject } = useEditorStore();
  const selected = selectedId === object.id;
  const [hovered, setHovered] = useState(false);
  useCursor(hovered && active);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    selectObject(object.id);
    onDragStart(object.id);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!active) return;
    const isVertical = object.type === "elevator" || object.type === "staircase" || object.type === "escalator";
    if (onObjectClick && isVertical) {
      e.stopPropagation();
      onObjectClick(object);
    }
  };

  const [innerR, outerR] = RING_SIZES[object.type] ?? [0.3, 0.4];

  return (
    <group
      position={object.position}
      rotation={[0, object.rotation, 0]}
      scale={DISPLAY_SCALE}
      onPointerOver={(e) => { if (!active) return; e.stopPropagation(); setHovered(true); }}
      onPointerOut={() => setHovered(false)}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      {object.type === "shop"      && <ShopMesh      selected={selected} active={active} />}
      {object.type === "elevator"  && <ElevatorMesh  selected={selected} active={active} />}
      {object.type === "staircase" && <StaircaseMesh selected={selected} active={active} />}
      {object.type === "escalator" && <EscalatorMesh selected={selected} active={active} />}
      {object.type === "gate"      && <GateMesh      selected={selected} active={active} />}

      {/* Tooltip — only for shops, not connectors */}
      {active && object.type === "shop" && <Tooltip object={object} />}

      {/* Selection ring */}
      {selected && active && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08 / DISPLAY_SCALE, 0]} scale={1 / DISPLAY_SCALE}>
          <ringGeometry args={[innerR, outerR, 48]} />
          <meshBasicMaterial color="#fff" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
