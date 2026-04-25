"use client";
import { useEffect, useRef, useCallback, useState } from "react";
import { Canvas, ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import * as THREE from "three";
import { EditorMode, ObjectType } from "@/types/editor";
import { useEditorStore, floorY } from "./useEditorStore";
import EditorObject from "./EditorObject";
import NavGraph from "./NavGraph";
import KeyboardPan from "@/components/shared/KeyboardPan";

// ── Map-style floor colors (Google Maps inspired) ─────────────────────────────
// Ground level: warm beige like map paper
// Upper floors: slightly cooler tones
// Basement: slightly darker
const FLOOR_COLORS_ACTIVE   = ["#f5f0e8", "#eef2f7", "#f7f2ec", "#f0ede8", "#f5f5f0"];
const FLOOR_COLORS_INACTIVE = ["#e8e3d8", "#e2e8f0", "#ece8e2", "#e5e2de", "#e8e8e4"];

function floorColorActive(level: number) {
  const idx = Math.abs(level) % FLOOR_COLORS_ACTIVE.length;
  return FLOOR_COLORS_ACTIVE[idx];
}
function floorColorInactive(level: number) {
  const idx = Math.abs(level) % FLOOR_COLORS_INACTIVE.length;
  return FLOOR_COLORS_INACTIVE[idx];
}

function FloorSlab({ level, isActive }: { level: number; isActive: boolean }) {
  const y = floorY(level);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y - 0.02, 0]}>
      <planeGeometry args={[2000, 2000]} />
      <meshStandardMaterial
        color={isActive ? floorColorActive(level) : floorColorInactive(level)}
        transparent
        opacity={isActive ? 1.0 : 0.25}
        depthWrite={false}
      />
    </mesh>
  );
}

function SceneContent({
  draggingType,
  onDropComplete,
  mode,
  pendingNodeId,
  onNodeClick,
  onEdgeClick,
  onNodePlaced,
  onObjectClick,
}: {
  draggingType: ObjectType | null;
  onDropComplete: () => void;
  mode: EditorMode;
  pendingNodeId: string | null;
  onNodeClick: (id: string) => void;
  onEdgeClick: (id: string) => void;
  onNodePlaced: (id: string) => void;
  onObjectClick: (obj: import("@/types/editor").EditorObject) => void;
}) {
  const { floors, activeFloorId, objects, addObject, moveObject, selectObject, addNavNode } = useEditorStore();

  const activeFloor = floors.find((f) => f.id === activeFloorId)!;
  const activeY = floorY(activeFloor.level);

  const [draggingId, setDraggingId]     = useState<string | null>(null);
  const [ghostPos, setGhostPos]         = useState<[number, number, number]>([0, activeY, 0]);
  const [ghostVisible, setGhostVisible] = useState(false);

  const orbitRef = useRef<any>(null);

  // expose orbit target to KeyboardPan via camera property
  useEffect(() => {
    if (orbitRef.current) {
      (orbitRef.current.object as any).__orbitControls = orbitRef.current;
    }
  });

  const isMovingObject    = !!draggingId;
  const isDraggingSidebar = !!draggingType;
  if (!isDraggingSidebar && ghostVisible) setGhostVisible(false);

  const handleHitMove = useCallback((x: number, z: number) => {
    const pos: [number, number, number] = [x, activeY, z];
    if (isDraggingSidebar) { setGhostPos(pos); setGhostVisible(true); }
    if (draggingId)        { moveObject(draggingId, pos); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeY, isDraggingSidebar, draggingId, moveObject]);

  const handleHitUp = useCallback((x: number, z: number) => {
    const pos: [number, number, number] = [x, activeY, z];
    if (isDraggingSidebar) {
      addObject(draggingType!, pos);
      onDropComplete();
      setGhostVisible(false);
    }
    if (draggingId) setDraggingId(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeY, isDraggingSidebar, draggingType, draggingId, addObject, onDropComplete]);

  const handleObjectDragStart = useCallback((id: string) => setDraggingId(id), []);

  const GHOST_COLORS: Record<ObjectType, string> = {
    shop: "#6b7280", elevator: "#059669", staircase: "#d97706",
    escalator: "#7c3aed", gate: "#dc2626",
  };

  return (
    <>
      {/* Map-style lighting: bright, even, like daylight */}
      <ambientLight intensity={1.4} color="#ffffff" />
      <directionalLight position={[10, 20, 10]} intensity={0.6} color="#fff8f0" castShadow={false} />
      <directionalLight position={[-5, 10, -5]} intensity={0.3} color="#e8f0ff" castShadow={false} />

      {/* Subtle grid — like map grid lines */}
      <Grid
        position={[0, activeY, 0]}
        cellSize={1} cellThickness={0.3} cellColor="#d1c9b8"
        sectionSize={5} sectionThickness={0.6} sectionColor="#b8ae9c"
        fadeDistance={150} fadeStrength={2} infiniteGrid
      />

      {floors.map((f) => (
        <FloorSlab key={f.id} level={f.level} isActive={f.id === activeFloorId} />
      ))}

      {/* Single permanent hit plane at active floor Y — handles all pointer interaction */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, activeY + 0.005, 0]}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          handleHitMove(e.point.x, e.point.z);
        }}
        onPointerUp={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          handleHitUp(e.point.x, e.point.z);
        }}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          if (mode === "addNode") {
            e.stopPropagation();
            const newId = addNavNode([e.point.x, activeY, e.point.z]);
            onNodePlaced(newId);
            return;
          }
          if (!isMovingObject && !isDraggingSidebar) {
            e.stopPropagation();
            selectObject(null);
          }
        }}
      >
        <planeGeometry args={[2000, 2000]} />
        <meshBasicMaterial visible={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Ghost preview */}
      {ghostVisible && draggingType && (
        <mesh position={ghostPos}>
          <boxGeometry args={[0.3, 0.2, 0.3]} />
          <meshStandardMaterial color={GHOST_COLORS[draggingType]} transparent opacity={0.5} />
        </mesh>
      )}

      {objects.map((obj) => (
        <EditorObject
          key={obj.id}
          object={obj}
          active={obj.floorId === activeFloorId}
          onDragStart={handleObjectDragStart}
          onObjectClick={mode === "select" ? onObjectClick : undefined}
        />
      ))}

      <NavGraph mode={mode} pendingNodeId={pendingNodeId} onNodeClick={onNodeClick} onEdgeClick={onEdgeClick} />

      <KeyboardPan />

      <OrbitControls
        ref={orbitRef}
        makeDefault
        enabled={!isMovingObject && !isDraggingSidebar && mode === "select"}
        enableDamping dampingFactor={0.08}
        minPolarAngle={0.2} maxPolarAngle={Math.PI / 2.2}
        minDistance={2} maxDistance={200}
      />
    </>
  );
}

export default function FloorScene({
  draggingType, onDropComplete, mode, pendingNodeId,
  onNodeClick, onEdgeClick, onNodePlaced, onObjectClick,
}: {
  draggingType: ObjectType | null;
  onDropComplete: () => void;
  mode: EditorMode;
  pendingNodeId: string | null;
  onNodeClick: (id: string) => void;
  onEdgeClick: (id: string) => void;
  onNodePlaced: (id: string) => void;
  onObjectClick: (obj: import("@/types/editor").EditorObject) => void;
}) {
  return (
    <Canvas shadows={false} camera={{ position: [12, 16, 12], fov: 50 }} className="w-full h-full" gl={{ antialias: true }}
      style={{ background: "#e8e0d0" }}>
      <SceneContent
        draggingType={draggingType} onDropComplete={onDropComplete}
        mode={mode} pendingNodeId={pendingNodeId}
        onNodeClick={onNodeClick} onEdgeClick={onEdgeClick}
        onNodePlaced={onNodePlaced} onObjectClick={onObjectClick}
      />
    </Canvas>
  );
}
