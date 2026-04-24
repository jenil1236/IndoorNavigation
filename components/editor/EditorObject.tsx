"use client";
import { useState } from "react";
import { ThreeEvent } from "@react-three/fiber";
import { useCursor } from "@react-three/drei";
import * as THREE from "three";
import { EditorObject as EditorObjectType } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

interface Props {
  object: EditorObjectType;
  onDragStart: (id: string) => void;
  active: boolean;
  onObjectClick?: (object: EditorObjectType) => void;
}

const COLORS = {
  shop: "#3b82f6",
  elevator: "#22c55e",
  staircase: "#f97316",
};

// 1 unit = 1 metre
// Shop: 6m wide × 4m deep × 3m tall — a realistic retail unit
function ShopMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const W = 6, H = 3, D = 4;
  const op = active ? 0.85 : 0.12;
  return (
    <group scale={selected ? 1.03 : 1}>
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial color={COLORS.shop} emissive={selected && active ? COLORS.shop : "#000"} emissiveIntensity={selected && active ? 0.35 : 0} transparent opacity={op} />
      </mesh>
      <mesh position={[0, H / 2, D / 2 + 0.01]}>
        <planeGeometry args={[W * 0.7, H * 0.5]} />
        <meshStandardMaterial color="#bfdbfe" transparent opacity={active ? 0.5 : 0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, H + 0.05, 0]}>
        <boxGeometry args={[W + 0.1, 0.08, D + 0.1]} />
        <meshStandardMaterial color="#1d4ed8" transparent opacity={op} />
      </mesh>
    </group>
  );
}

function ElevatorMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const S = 1.5, H = 3;
  const op = active ? 0.85 : 0.12;
  return (
    <group scale={selected ? 1.03 : 1}>
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[S, H, S]} />
        <meshStandardMaterial color={COLORS.elevator} emissive={selected && active ? COLORS.elevator : "#000"} emissiveIntensity={selected && active ? 0.35 : 0} transparent opacity={op} />
      </mesh>
      <mesh position={[0, H * 0.4, S / 2 + 0.01]}>
        <planeGeometry args={[S * 0.55, H * 0.65]} />
        <meshStandardMaterial color="#052e16" transparent opacity={active ? 1 : 0.12} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[S * 0.35, H * 0.45, S / 2 + 0.02]}>
        <boxGeometry args={[0.12, 0.25, 0.04]} />
        <meshStandardMaterial color="#d1fae5" transparent opacity={op} />
      </mesh>
      <mesh position={[0, H + 0.05, 0]}>
        <boxGeometry args={[S + 0.1, 0.1, S + 0.1]} />
        <meshStandardMaterial color="#15803d" transparent opacity={op} />
      </mesh>
    </group>
  );
}

// Staircase constants
const STEP_COUNT = 10;
const STEP_RISE  = 0.30;
const STEP_RUN   = 0.28;
const STEP_W     = 1.2;

function StaircaseMesh({ selected, active }: { selected: boolean; active: boolean }) {
  const totalDepth  = STEP_COUNT * STEP_RUN;
  const totalHeight = STEP_COUNT * STEP_RISE;
  const op = active ? 1 : 0.12;
  return (
    <group scale={selected ? 1.03 : 1}>
      <mesh position={[0, totalHeight / 2, 0]}>
        <boxGeometry args={[STEP_W - 0.1, totalHeight, totalDepth]} />
        <meshStandardMaterial color="#c2410c" transparent opacity={active ? 0.35 : 0.08} />
      </mesh>
      {Array.from({ length: STEP_COUNT }).map((_, i) => (
        <mesh key={i} position={[0, i * STEP_RISE + STEP_RISE / 2, i * STEP_RUN - totalDepth / 2 + STEP_RUN / 2]}>
          <boxGeometry args={[STEP_W, STEP_RISE, STEP_RUN]} />
          <meshStandardMaterial color={COLORS.staircase} emissive={selected && active ? COLORS.staircase : "#000"} emissiveIntensity={selected && active ? 0.3 : 0} transparent opacity={op} />
        </mesh>
      ))}
    </group>
  );
}

// Global display scale — all objects shrunk to 25% so the map feels like a floor plan.
// All internal geometry stays in real-world metres; only the outer group is scaled.
const DISPLAY_SCALE = 0.25;

// Selection ring scaled to object footprint (post-scale radii in scene units)
const RING_SIZES: Record<string, [number, number]> = {
  shop:      [4.2 * DISPLAY_SCALE, 4.6 * DISPLAY_SCALE],
  elevator:  [1.1 * DISPLAY_SCALE, 1.35 * DISPLAY_SCALE],
  staircase: [2.2 * DISPLAY_SCALE, 2.5 * DISPLAY_SCALE],
};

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
    if (onObjectClick && (object.type === "elevator" || object.type === "staircase")) {
      e.stopPropagation();
      onObjectClick(object);
    }
  };

  const [innerR, outerR] = RING_SIZES[object.type];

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
      {/* dim non-active floors — opacity is per-mesh, group has no opacity prop */}
      <>
        {object.type === "shop"      && <ShopMesh      selected={selected} active={active} />}
        {object.type === "elevator"  && <ElevatorMesh  selected={selected} active={active} />}
        {object.type === "staircase" && <StaircaseMesh selected={selected} active={active} />}
      </>

      {selected && active && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.08 / DISPLAY_SCALE, 0]}
          scale={1 / DISPLAY_SCALE}
        >
          <ringGeometry args={[innerR, outerR, 48]} />
          <meshBasicMaterial color="#fff" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
