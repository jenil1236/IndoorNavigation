"use client";
import { useEffect, useRef } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid, Html } from "@react-three/drei";
import * as THREE from "three";
import { useEditorStore, floorY } from "@/components/editor/useEditorStore";
import EditorObject from "@/components/editor/EditorObject";
import KeyboardPan from "@/components/shared/KeyboardPan";

// ── Map-style floor colors ────────────────────────────────────────────────────
const FLOOR_COLORS = ["#f5f0e8", "#eef2f7", "#f7f2ec", "#f0ede8", "#f5f5f0"];
function floorColor(level: number) {
  return FLOOR_COLORS[Math.abs(level) % FLOOR_COLORS.length];
}

const NODE_Y_OFFSET = 0.08;

// Google Maps route blue
const PATH_COLOR    = "#4285f4";
const PATH_OUTLINE  = "#2c6fd4";
const TUBE_R        = 0.055;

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

// ── Animated flowing dots along the path ─────────────────────────────────────
function FlowingDots({ pathNodeIds }: { pathNodeIds: string[] }) {
  const { navNodes } = useEditorStore();
  const dotsRef = useRef<THREE.Mesh[]>([]);
  const timeRef = useRef(0);
  const DOT_COUNT = 5;
  const DOT_SPEED = 0.35; // 0–1 per second

  // Build path points
  const pathPoints = pathNodeIds
    .map((id) => navNodes.find((n) => n.id === id))
    .filter(Boolean)
    .map((n) => new THREE.Vector3(n!.position[0], n!.position[1] + NODE_Y_OFFSET + 0.02, n!.position[2]));

  // Build cumulative distances
  const segments: { start: THREE.Vector3; end: THREE.Vector3; len: number; cumLen: number }[] = [];
  let totalLen = 0;
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const len = pathPoints[i].distanceTo(pathPoints[i + 1]);
    segments.push({ start: pathPoints[i], end: pathPoints[i + 1], len, cumLen: totalLen });
    totalLen += len;
  }

  function getPointAtT(t: number): THREE.Vector3 {
    const dist = t * totalLen;
    for (let i = segments.length - 1; i >= 0; i--) {
      if (dist >= segments[i].cumLen) {
        const localT = Math.min((dist - segments[i].cumLen) / segments[i].len, 1);
        return segments[i].start.clone().lerp(segments[i].end, localT);
      }
    }
    return pathPoints[0]?.clone() ?? new THREE.Vector3();
  }

  useFrame((_, delta) => {
    if (pathPoints.length < 2 || totalLen === 0) return;
    timeRef.current = (timeRef.current + delta * DOT_SPEED) % 1;
    dotsRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const t = (timeRef.current + i / DOT_COUNT) % 1;
      const pos = getPointAtT(t);
      mesh.position.copy(pos);
      // Fade near start and end
      const fade = Math.sin(t * Math.PI);
      (mesh.material as THREE.MeshBasicMaterial).opacity = 0.5 + fade * 0.5;
    });
  });

  if (pathPoints.length < 2) return null;

  return (
    <group renderOrder={15}>
      {Array.from({ length: DOT_COUNT }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => { if (el) dotsRef.current[i] = el; }}
          renderOrder={15}
        >
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.9} depthTest={false} />
        </mesh>
      ))}
    </group>
  );
}

// ── Google Maps style destination pin (teardrop) ──────────────────────────────
function DestinationPin({ position }: { position: [number, number, number] }) {
  return (
    <Html
      position={[position[0], position[1] + NODE_Y_OFFSET + 0.35, position[2]]}
      center
      distanceFactor={10}
      style={{ pointerEvents: "none" }}
    >
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))",
      }}>
        {/* Pin head */}
        <div style={{
          width: 22,
          height: 22,
          borderRadius: "50% 50% 50% 0",
          background: "#ea4335",
          transform: "rotate(-45deg)",
          border: "2.5px solid #c5221f",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}>
          <div style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.9)",
            transform: "rotate(45deg)",
          }} />
        </div>
        {/* Pin tail */}
        <div style={{
          width: 2,
          height: 6,
          background: "#c5221f",
          marginTop: -1,
        }} />
      </div>
    </Html>
  );
}

// ── Google Maps style source dot ──────────────────────────────────────────────
function SourceDot({ position }: { position: [number, number, number] }) {
  return (
    <>
      {/* Outer ring */}
      <mesh
        position={[position[0], position[1] + NODE_Y_OFFSET, position[2]]}
        renderOrder={14}
      >
        <sphereGeometry args={[0.18, 20, 20]} />
        <meshBasicMaterial color="#4285f4" transparent opacity={0.25} depthTest={false} />
      </mesh>
      {/* Inner dot */}
      <mesh
        position={[position[0], position[1] + NODE_Y_OFFSET, position[2]]}
        renderOrder={15}
      >
        <sphereGeometry args={[0.1, 20, 20]} />
        <meshBasicMaterial color="#4285f4" transparent opacity={1} depthTest={false} />
      </mesh>
      {/* White center */}
      <mesh
        position={[position[0], position[1] + NODE_Y_OFFSET, position[2]]}
        renderOrder={16}
      >
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={1} depthTest={false} />
      </mesh>
    </>
  );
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
  const startNode = pathNodeIds.length > 0 ? navNodes.find((n) => n.id === pathNodeIds[0]) : null;
  const endNode   = pathNodeIds.length > 1 ? navNodes.find((n) => n.id === pathNodeIds[pathNodeIds.length - 1]) : null;

  // Build path tubes — blue route line with outline
  const pathTubes: THREE.TubeGeometry[] = [];
  const pathOutlineTubes: THREE.TubeGeometry[] = [];
  for (let i = 0; i < pathNodeIds.length - 1; i++) {
    const a = navNodes.find((n) => n.id === pathNodeIds[i]);
    const b = navNodes.find((n) => n.id === pathNodeIds[i + 1]);
    if (!a || !b) continue;
    const start = new THREE.Vector3(...a.position).setY(a.position[1] + NODE_Y_OFFSET);
    const end   = new THREE.Vector3(...b.position).setY(b.position[1] + NODE_Y_OFFSET);
    const curve = new THREE.LineCurve3(start, end);
    pathTubes.push(new THREE.TubeGeometry(curve, 1, TUBE_R, 8, false));
    pathOutlineTubes.push(new THREE.TubeGeometry(curve, 1, TUBE_R * 1.45, 8, false));
  }

  // Background edge lines — very subtle, like map street lines
  const bgTubes: THREE.TubeGeometry[] = [];
  for (const edge of navEdges) {
    const a = navNodes.find((n) => n.id === edge.fromId);
    const b = navNodes.find((n) => n.id === edge.toId);
    if (!a || !b) continue;
    const onPath = pathSet.has(edge.fromId) && pathSet.has(edge.toId);
    if (onPath) continue;
    const start = new THREE.Vector3(...a.position).setY(a.position[1] + NODE_Y_OFFSET);
    const end   = new THREE.Vector3(...b.position).setY(b.position[1] + NODE_Y_OFFSET);
    bgTubes.push(new THREE.TubeGeometry(new THREE.LineCurve3(start, end), 1, 0.018, 6, false));
  }

  return (
    <>
      {/* Map-style lighting */}
      <ambientLight intensity={1.5} color="#ffffff" />
      <directionalLight position={[10, 20, 10]} intensity={0.5} color="#fff8f0" />
      <directionalLight position={[-5, 10, -5]} intensity={0.25} color="#e8f0ff" />

      {/* Subtle map grid */}
      <Grid position={[0, 0, 0]} cellSize={1} cellThickness={0.25} cellColor="#d1c9b8"
        sectionSize={5} sectionThickness={0.5} sectionColor="#b8ae9c"
        fadeDistance={150} fadeStrength={2} infiniteGrid />

      {/* Floor slabs — map paper color */}
      {floors.map((f) => (
        <mesh key={f.id} rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY(f.level) - 0.02, 0]}>
          <planeGeometry args={[2000, 2000]} />
          <meshStandardMaterial color={floorColor(f.level)} transparent opacity={0.95} depthWrite={false} />
        </mesh>
      ))}

      {/* All objects */}
      {objects.map((obj) => (
        <EditorObject key={obj.id} object={obj} active={true} onDragStart={() => {}} />
      ))}

      {/* Background nav edges — very faint */}
      {bgTubes.map((geo, i) => (
        <mesh key={`bg-${i}`} geometry={geo} renderOrder={9}>
          <meshBasicMaterial color="#9ab0d4" transparent opacity={0.2} depthTest={false} />
        </mesh>
      ))}

      {/* Path outline — darker blue for depth */}
      {pathOutlineTubes.map((geo, i) => (
        <mesh key={`outline-${i}`} geometry={geo} renderOrder={10}>
          <meshBasicMaterial color={PATH_OUTLINE} transparent opacity={0.5} depthTest={false} />
        </mesh>
      ))}

      {/* Path — Google Maps blue route */}
      {pathTubes.map((geo, i) => (
        <mesh key={`path-${i}`} geometry={geo} renderOrder={11}>
          <meshBasicMaterial color={PATH_COLOR} transparent opacity={1} depthTest={false} />
        </mesh>
      ))}

      {/* Flowing dots along path */}
      {pathNodeIds.length > 1 && <FlowingDots pathNodeIds={pathNodeIds} />}

      {/* Source dot — Google Maps blue circle */}
      {startNode && (
        <SourceDot position={startNode.position as [number, number, number]} />
      )}

      {/* Destination pin — Google Maps red teardrop */}
      {endNode && (
        <DestinationPin position={endNode.position as [number, number, number]} />
      )}

      {/* Background nodes — very small, subtle */}
      {navNodes.map((node) => {
        const isStart = pathNodeIds[0] === node.id;
        const isEnd   = pathNodeIds[pathNodeIds.length - 1] === node.id;
        if (isStart || isEnd) return null; // handled by custom markers
        const onPath  = pathSet.has(node.id);
        return (
          <mesh
            key={node.id}
            position={[node.position[0], node.position[1] + NODE_Y_OFFSET, node.position[2]]}
            renderOrder={12}
          >
            <sphereGeometry args={[onPath ? 0.06 : 0.04, 10, 10]} />
            <meshBasicMaterial
              color={onPath ? "#4285f4" : "#9ab0d4"}
              transparent
              opacity={onPath ? 0.8 : 0.2}
              depthTest={false}
            />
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
    <Canvas
      shadows={false}
      camera={{ position: [14, 18, 14], fov: 50 }}
      className="w-full h-full"
      gl={{ antialias: true }}
      style={{ background: "#e8e0d0" }}
    >
      <SceneContent pathNodeIds={pathNodeIds} />
    </Canvas>
  );
}
