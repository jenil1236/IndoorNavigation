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

// ── Colour palette — Google Maps style buildings ──────────────────────────────
const COLORS = {
  shop:      "#d4cfc8",   // warm light gray — standard building
  elevator:  "#b8d4b8",   // muted green
  staircase: "#d4c4a8",   // warm tan
  escalator: "#c4b8d4",   // muted lavender
  gate:      "#d4b8b8",   // muted rose
};

const ROOF_COLORS = {
  shop:      "#c8c3bc",
  elevator:  "#a8c4a8",
  staircase: "#c4b49c",
  escalator: "#b4a8c4",
  gate:      "#c4a8a8",
};

const WALL_SHADOW = "#b8b3ac"; // slightly darker for side walls

// ── Mesh components ───────────────────────────────────────────────────────────
function ShopMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const W = 6, H = 3, D = 4;
  const op = active ? 1.0 : 0.18;
  const emI = selected && active ? 0.08 : 0;
  return (
    <group scale={selected ? 1.04 : 1}>
      {/* Main building body */}
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial color={COLORS.shop} emissive={COLORS.shop} emissiveIntensity={emI} transparent opacity={op} roughness={0.85} metalness={0.0} />
      </mesh>
      {/* Roof — slightly darker */}
      <mesh position={[0, H + 0.04, 0]}>
        <boxGeometry args={[W + 0.05, 0.12, D + 0.05]} />
        <meshStandardMaterial color={ROOF_COLORS.shop} transparent opacity={op} roughness={0.9} />
      </mesh>
      {/* Selection highlight outline */}
      {selected && active && (
        <mesh position={[0, H / 2, 0]}>
          <boxGeometry args={[W + 0.08, H + 0.08, D + 0.08]} />
          <meshBasicMaterial color="#4285f4" transparent opacity={0.15} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  );
}

function ElevatorMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const S = 1.5, H = 3;
  const op = active ? 1.0 : 0.18;
  const emI = selected && active ? 0.08 : 0;
  return (
    <group scale={selected ? 1.04 : 1}>
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[S, H, S]} />
        <meshStandardMaterial color={COLORS.elevator} emissive={COLORS.elevator} emissiveIntensity={emI} transparent opacity={op} roughness={0.85} />
      </mesh>
      <mesh position={[0, H + 0.04, 0]}>
        <boxGeometry args={[S + 0.05, 0.1, S + 0.05]} />
        <meshStandardMaterial color={ROOF_COLORS.elevator} transparent opacity={op} roughness={0.9} />
      </mesh>
      {selected && active && (
        <mesh position={[0, H / 2, 0]}>
          <boxGeometry args={[S + 0.08, H + 0.08, S + 0.08]} />
          <meshBasicMaterial color="#4285f4" transparent opacity={0.15} side={THREE.BackSide} />
        </mesh>
      )}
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
  const op = active ? 1.0 : 0.18;
  const emI = selected && active ? 0.08 : 0;
  return (
    <group scale={selected ? 1.04 : 1}>
      {Array.from({ length: STEP_COUNT }).map((_, i) => (
        <mesh key={i} position={[0, i * STEP_RISE + STEP_RISE / 2, i * STEP_RUN - totalDepth / 2 + STEP_RUN / 2]}>
          <boxGeometry args={[STEP_W, STEP_RISE, STEP_RUN]} />
          <meshStandardMaterial color={COLORS.staircase} emissive={COLORS.staircase} emissiveIntensity={emI} transparent opacity={op} roughness={0.85} />
        </mesh>
      ))}
      {selected && active && (
        <mesh position={[0, totalHeight / 2, 0]}>
          <boxGeometry args={[STEP_W + 0.08, totalHeight + 0.08, totalDepth + 0.08]} />
          <meshBasicMaterial color="#4285f4" transparent opacity={0.12} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  );
}

function EscalatorMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const W = 1.2, H = 3, D = 2.8;
  const op = active ? 1.0 : 0.18;
  const emI = selected && active ? 0.08 : 0;
  const angle = Math.atan2(H, D);
  const len   = Math.sqrt(H * H + D * D);
  return (
    <group scale={selected ? 1.04 : 1}>
      <mesh position={[0, H / 2, 0]} rotation={[angle, 0, 0]}>
        <boxGeometry args={[W, 0.18, len]} />
        <meshStandardMaterial color={COLORS.escalator} emissive={COLORS.escalator} emissiveIntensity={emI} transparent opacity={op} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[W + 0.1, 0.08, D + 0.1]} />
        <meshStandardMaterial color={ROOF_COLORS.escalator} transparent opacity={op} roughness={0.9} />
      </mesh>
      {selected && active && (
        <mesh position={[0, H / 2, 0]}>
          <boxGeometry args={[W + 0.08, H + 0.08, D + 0.08]} />
          <meshBasicMaterial color="#4285f4" transparent opacity={0.12} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  );
}

function GateMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const W = 3, H = 2.8, T = 0.15;
  const op = active ? 1.0 : 0.18;
  const emI = selected && active ? 0.08 : 0;
  return (
    <group scale={selected ? 1.04 : 1}>
      {/* frame top */}
      <mesh position={[0, H, 0]}>
        <boxGeometry args={[W + T * 2, T, T]} />
        <meshStandardMaterial color={COLORS.gate} emissive={COLORS.gate} emissiveIntensity={emI} transparent opacity={op} roughness={0.85} />
      </mesh>
      {/* frame left */}
      <mesh position={[-W / 2 - T / 2, H / 2, 0]}>
        <boxGeometry args={[T, H, T]} />
        <meshStandardMaterial color={COLORS.gate} emissive={COLORS.gate} emissiveIntensity={emI} transparent opacity={op} roughness={0.85} />
      </mesh>
      {/* frame right */}
      <mesh position={[W / 2 + T / 2, H / 2, 0]}>
        <boxGeometry args={[T, H, T]} />
        <meshStandardMaterial color={COLORS.gate} emissive={COLORS.gate} emissiveIntensity={emI} transparent opacity={op} roughness={0.85} />
      </mesh>
      {/* gate panel */}
      <mesh position={[0, H / 2, 0]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial color={COLORS.gate} transparent opacity={active ? 0.2 : 0.05} side={THREE.DoubleSide} />
      </mesh>
      {selected && active && (
        <mesh position={[0, H / 2, 0]}>
          <boxGeometry args={[W + 0.08, H + 0.08, 0.3]} />
          <meshBasicMaterial color="#4285f4" transparent opacity={0.12} side={THREE.BackSide} />
        </mesh>
      )}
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

// ── Tooltip — Google Maps style label ─────────────────────────────────────────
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
        background: "rgba(255,255,255,0.95)",
        border: "1px solid rgba(0,0,0,0.12)",
        borderRadius: 4,
        padding: "2px 6px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
        whiteSpace: "nowrap",
      }}>
        <p style={{ color: "#1a1a2e", fontSize: 9, fontWeight: 600, margin: 0, letterSpacing: "0.02em" }}>{label}</p>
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

      {/* Selection ring — Google Maps blue */}
      {selected && active && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08 / DISPLAY_SCALE, 0]} scale={1 / DISPLAY_SCALE}>
          <ringGeometry args={[innerR, outerR, 48]} />
          <meshBasicMaterial color="#4285f4" transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
