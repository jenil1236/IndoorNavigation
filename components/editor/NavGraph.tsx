"use client";
import { useMemo } from "react";
import * as THREE from "three";
import { useEditorStore } from "./useEditorStore";
import { EditorMode } from "@/types/editor";

// Map-style nav graph: thin blue lines, small dots
const NODE_RADIUS         = 0.07;
const NODE_COLOR_ACTIVE   = "#4285f4";   // Google Maps blue
const NODE_COLOR_INACTIVE = "#9ab0d4";
const NODE_COLOR_PENDING  = "#fbbc04";   // Google Maps yellow
const EDGE_COLOR          = "#4285f4";
const TUBE_RADIUS         = 0.025;
const Y_OFFSET            = 0.06;

interface NavGraphProps {
  mode: EditorMode;
  pendingNodeId: string | null;
  onNodeClick: (id: string) => void;
  onEdgeClick: (id: string) => void;
}

export default function NavGraph({ mode, pendingNodeId, onNodeClick, onEdgeClick }: NavGraphProps) {
  const { navNodes, navEdges, activeFloorId } = useEditorStore();

  const edgeTubes = useMemo(() => {
    return navEdges.map((edge) => {
      const from = navNodes.find((n) => n.id === edge.fromId);
      const to   = navNodes.find((n) => n.id === edge.toId);
      if (!from || !to) return null;

      const start = new THREE.Vector3(...from.position).setY(from.position[1] + Y_OFFSET);
      const end   = new THREE.Vector3(...to.position).setY(to.position[1] + Y_OFFSET);
      const path  = new THREE.LineCurve3(start, end);
      const geo   = new THREE.TubeGeometry(path, 1, TUBE_RADIUS, 6, false);
      const bothInactive = from.floorId !== activeFloorId && to.floorId !== activeFloorId;

      return { id: edge.id, geo, dim: bothInactive };
    }).filter(Boolean) as { id: string; geo: THREE.TubeGeometry; dim: boolean }[];
  }, [navEdges, navNodes, activeFloorId]);

  return (
    <group renderOrder={10}>
      {/* Edges — clickable in select mode */}
      {edgeTubes.map(({ id, geo, dim }) => (
        <mesh
          key={id}
          geometry={geo}
          renderOrder={10}
          onClick={(e) => {
            if (mode === "select") { e.stopPropagation(); onEdgeClick(id); }
          }}
        >
          <meshBasicMaterial
            color={EDGE_COLOR}
            transparent
            opacity={dim ? 0.12 : 0.65}
            depthTest={false}
          />
        </mesh>
      ))}

      {/* Nodes */}
      {navNodes.map((node) => {
        const isActive  = node.floorId === activeFloorId;
        const isPending = node.id === pendingNodeId;
        const color = isPending ? NODE_COLOR_PENDING : isActive ? NODE_COLOR_ACTIVE : NODE_COLOR_INACTIVE;

        return (
          <mesh
            key={node.id}
            position={[node.position[0], node.position[1] + Y_OFFSET, node.position[2]]}
            scale={isPending ? 1.5 : 1}
            renderOrder={11}
            onClick={(e) => {
              e.stopPropagation();
              onNodeClick(node.id);
            }}
          >
            <sphereGeometry args={[NODE_RADIUS, 16, 16]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={isActive ? 1 : 0.2}
              depthTest={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}
