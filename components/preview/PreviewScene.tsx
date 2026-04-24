"use client";
import { useEffect, useRef } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import * as THREE from "three";
import { useEditorStore, floorY, FLOOR_HEIGHT } from "@/components/editor/useEditorStore";
import EditorObject from "@/components/editor/EditorObject";
import KeyboardPan from "@/components/shared/KeyboardPan";

const FLOOR_COLORS = [
  "#e2f0d9","#dce6f1","#fce4d6","#ededed",
  "#fff2cc","#f4ccff","#ccffee","#ffd9d9",
];
function floorColor(level: number) {
  const idx = level >= 0 ? level : FLOOR_COLORS.length + level;
  return FLOOR_COLORS[Math.abs(idx) % FLOOR_COLORS.length];
}

const NODE_Y_OFFSET = 0.08;
const PATH_COLOR    = "#facc15"; // yellow-400
const NODE_DEFAULT  = "#22d3ee";
const NODE_PATH     = "#facc15";
const NODE_START    = "#4ade80"; // green
const NODE_END      = "#f87171"; // red
const TUBE_R        = 0.04;

// Camera auto-fit to path bounding box
function CameraFit({ pathNodeIds }: { pathNodeIds: string[] }) {
  const { camera, controls } = useThree() as any;
  const { navNodes } = useEditorStore();
  const fitted = useRef(false);

  useEffect(() => {
    fitted.current = false;
  }, [pathNodeIds]);

  useFrame(() => {
    if (fitted.current || pathNodeIds.length === 0) return;
    const pts = pathNodeIds
      .map((id) => navNodes.find((n) => n.id === id))
      .filter(Boolean)
      .map((n) => new THREE.Vector3(...n!.position));
    if (pts.length === 0) return;

    const box = new THREE.Box3().setFromPoints(pts);
    const center = box.getCenter(new THREE.Vector3());
    const size   = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 4);
    const dist   = maxDim * 2.2;

    camera.position.set(center.x + dist * 0.6, center.y + dist * 0.8, center.z + dist * 0.6);
    if (controls?.target) controls.target.copy(center);
    fitted.current = true;
  });

  return null;
}

function SceneContent({ pathNodeIds }: { pathNodeIds: string[] }) {
  const { floors, objects, navNodes, navEdges } = useEditorStore();
  const orbitRef = useRef<any>(null);

  useEffect(() => {
    if (orbitRef.current) {
      (orbitRef.current.object as any).__orbitControls = orbitRef.current;
    }
  });

  const pathSet = new Set(pathNodeIds);

  // Build path tubes
  const pathTubes: THREE.TubeGeometry[] = [];
  for (let i = 0; i < pathNodeIds.length - 1; i++) {
    const a = navNodes.find((n) => n.id === pathNodeIds[i]);
    const b = navNodes.find((n) => n.id === pathNodeIds[i + 1]);
    if (!a || !b) continue;
    const start = new THREE.Vector3(...a.position).setY(a.position[1] + NODE_Y_OFFSET);
    const end   = new THREE.Vector3(...b.position).setY(b.position[1] + NODE_Y_OFFSET);
    pathTubes.push(new THREE.TubeGeometry(new THREE.LineCurve3(start, end), 1, TUBE_R * 1.5, 8, false));
  }

  // Background edge tubes (non-path)
  const bgTubes: THREE.TubeGeometry[] = [];
  for (const edge of navEdges) {
    const a = navNodes.find((n) => n.id === edge.fromId);
    const b = navNodes.find((n) => n.id === edge.toId);
    if (!a || !b) continue;
    const onPath = pathSet.has(edge.fromId) && pathSet.has(edge.toId);
    if (onPath) continue;
    const start = new THREE.Vector3(...a.position).setY(a.position[1] + NODE_Y_OFFSET);
    const end   = new THREE.Vector3(...b.position).setY(b.position[1] + NODE_Y_OFFSET);
    bgTubes.push(new THREE.TubeGeometry(new THREE.LineCurve3(start, end), 1, TUBE_R * 0.6, 6, false));
  }

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[10, 15, 10]} intensity={0.7} />

      <Grid position={[0, 0, 0]} cellSize={1} cellThickness={0.3} cellColor="#cbd5e1"
        sectionSize={5} sectionThickness={0.7} sectionColor="#94a3b8"
        fadeDistance={120} fadeStrength={1.5} infiniteGrid />

      {/* Floor slabs — all visible, all translucent */}
      {floors.map((f) => (
        <mesh key={f.id} rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY(f.level) - 0.02, 0]}>
          <planeGeometry args={[2000, 2000]} />
          <meshStandardMaterial color={floorColor(f.level)} transparent opacity={0.18} depthWrite={false} />
        </mesh>
      ))}

      {/* All objects — no active floor concept */}
      {objects.map((obj) => (
        <EditorObject key={obj.id} object={obj} active={true} onDragStart={() => {}} />
      ))}

      {/* Background nav edges */}
      {bgTubes.map((geo, i) => (
        <mesh key={`bg-${i}`} geometry={geo} renderOrder={9}>
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.25} depthTest={false} />
        </mesh>
      ))}

      {/* Path edges — bright yellow */}
      {pathTubes.map((geo, i) => (
        <mesh key={`path-${i}`} geometry={geo} renderOrder={12}>
          <meshBasicMaterial color={PATH_COLOR} transparent opacity={1} depthTest={false} />
        </mesh>
      ))}

      {/* All nav nodes */}
      {navNodes.map((node, i) => {
        const isStart = pathNodeIds[0] === node.id;
        const isEnd   = pathNodeIds[pathNodeIds.length - 1] === node.id;
        const onPath  = pathSet.has(node.id);
        const color   = isStart ? NODE_START : isEnd ? NODE_END : onPath ? NODE_PATH : NODE_DEFAULT;
        const scale   = (isStart || isEnd) ? 1.8 : onPath ? 1.3 : 0.8;
        const opacity = onPath ? 1 : 0.35;
        return (
          <mesh
            key={node.id}
            position={[node.position[0], node.position[1] + NODE_Y_OFFSET, node.position[2]]}
            scale={scale}
            renderOrder={13}
          >
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshBasicMaterial color={color} transparent opacity={opacity} depthTest={false} />
          </mesh>
        );
      })}

      <CameraFit pathNodeIds={pathNodeIds} />

      <KeyboardPan />

      <OrbitControls ref={orbitRef} makeDefault enableDamping dampingFactor={0.08}
        minPolarAngle={0.1} maxPolarAngle={Math.PI / 2.1}
        minDistance={1} maxDistance={300} />
    </>
  );
}

export default function PreviewScene({ pathNodeIds }: { pathNodeIds: string[] }) {
  return (
    <Canvas shadows={false} camera={{ position: [14, 18, 14], fov: 50 }} className="w-full h-full" gl={{ antialias: true }}>
      <SceneContent pathNodeIds={pathNodeIds} />
    </Canvas>
  );
}
