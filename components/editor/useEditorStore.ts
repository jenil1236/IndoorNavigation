"use client";
import { create } from "zustand";
import {
  EditorObject, EdgeType, Floor, NavEdge, NavNode,
  NodeCategory, NodeRole, ObjectType,
} from "@/types/editor";
import seed from "@/data/seed.json";

export const MAP_SCALE = 40;

// ── Derive edge type from node categories ─────────────────────────────────────
function inferEdgeType(fromNode: NavNode | undefined, toNode: NavNode | undefined): EdgeType {
  const cats = [fromNode?.category, toNode?.category];
  if (cats.includes("elevator"))  return "elevator";
  if (cats.includes("staircase")) return "stairs";
  return "walk";
}

// ── Auto-generate IDs ─────────────────────────────────────────────────────────
function generateId(prefix: string, existingIds: string[]): string {
  let max = 0;
  for (const id of existingIds) {
    if (id.startsWith(prefix)) {
      const numStr = id.replace(prefix, "");
      const num = parseInt(numStr, 10);
      if (!isNaN(num) && num > max) max = num;
    }
  }
  return `${prefix}${max + 1}`;
}

// ── Floor label → ID (label IS the ID) ───────────────────────────────────────
function floorLabelForLevel(level: number): string {
  if (level === 0) return "Ground Floor";
  if (level > 0)  return `${ ["First","Second","Third","Fourth","Fifth"][level - 1] ?? `Floor ${level}` } Floor`;
  return `Basement ${Math.abs(level)}`;
}

interface EditorStore {
  floors: Floor[];
  activeFloorId: string;
  objects: EditorObject[];
  selectedId: string | null;
  navNodes: NavNode[];
  navEdges: NavEdge[];
  mapRotation: number;
  
  // simulation state
  isNavigating: boolean;
  navigationPath: string[];
  currentUserPosition: [number, number, number] | null;
  currentUserBearing: number;
  currentUserFloorId: string | null;
  navigationStepIndex: number;

  // floor actions
  addFloor: (label: string, level: number) => void;
  addFloorAbove: () => void;
  addFloorBelow: () => void;
  deleteFloor: (id: string) => void;
  setActiveFloor: (id: string) => void;

  // object actions
  addPolygon: (points: [number, number][]) => string;
  addLine: (points: [number, number][]) => string;
  addMarker: (position: [number, number, number], category?: string) => string;
  addVertical: (type: "staircase" | "elevator", position: [number, number, number]) => string;
  moveObject: (id: string, position: [number, number, number]) => void;
  updateObject: (id: string, patch: Partial<EditorObject>) => void;
  selectObject: (id: string | null) => void;
  deleteSelected: () => void;
  deleteObject: (id: string) => void;
  clearMap: () => void;

  // nav actions
  addNavNode: (position: [number, number, number]) => string;
  updateNavNode: (id: string, patch: Partial<Omit<NavNode, "id" | "floorId">>) => void;
  addNavEdge: (fromId: string, toId: string) => void;
  updateNavEdge: (id: string, patch: Partial<Pick<NavEdge, "distance_meters" | "travel_time_seconds" | "type" | "bidirectional">>) => void;
  deleteNavNode: (id: string) => void;
  deleteNavEdge: (id: string) => void;

  // vertical connection (cross-floor staircase/elevator)
  addVerticalConnection: (
    objectType: "elevator" | "staircase",
    xz: [number, number],
    floorAId: string,
    floorBId: string,
  ) => void;

  // persistence
  hasLoadedSeed: boolean;
  loadSeed: () => void;
  exportJSON: () => string;
  setMapRotation: (deg: number) => void;
  
  // navigation simulation
  startNavigation: (path: string[]) => void;
  stopNavigation: () => void;
  updateUserPosition: (pos: [number, number, number], bearing: number, floorId: string) => void;
  setNavigationStepIndex: (index: number) => void;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  floors: [{ id: "Ground Floor", label: "Ground Floor", level: 0 }],
  activeFloorId: "Ground Floor",
  objects: [],
  selectedId: null,
  navNodes: [],
  navEdges: [],
  hasLoadedSeed: false,
  mapRotation: 0,
  
  isNavigating: false,
  navigationPath: [],
  currentUserPosition: null,
  currentUserBearing: 0,
  currentUserFloorId: null,
  navigationStepIndex: 0,

  // ── Floor management ──────────────────────────────────────────────────────
  addFloor: (label, level) => set((s) => {
    // prevent duplicate IDs
    if (s.floors.find((f) => f.id === label)) return s;
    const newFloor: Floor = { id: label, label, level };
    return {
      floors: [...s.floors, newFloor].sort((a, b) => b.level - a.level),
      activeFloorId: label,
    };
  }),

  addFloorAbove: () => set((s) => {
    const maxLevel = Math.max(...s.floors.map((f) => f.level));
    const level = maxLevel + 1;
    const label = floorLabelForLevel(level);
    if (s.floors.find((f) => f.id === label)) return s;
    return {
      floors: [...s.floors, { id: label, label, level }].sort((a, b) => b.level - a.level),
      activeFloorId: label,
    };
  }),

  addFloorBelow: () => set((s) => {
    const minLevel = Math.min(...s.floors.map((f) => f.level));
    const level = minLevel - 1;
    const label = floorLabelForLevel(level);
    if (s.floors.find((f) => f.id === label)) return s;
    return {
      floors: [...s.floors, { id: label, label, level }].sort((a, b) => b.level - a.level),
      activeFloorId: label,
    };
  }),

  deleteFloor: (id) => set((s) => {
    if (s.floors.length <= 1) return s;
    const remaining = s.floors.filter((f) => f.id !== id);
    const newActive = s.activeFloorId === id ? remaining[0].id : s.activeFloorId;
    return {
      floors: remaining,
      activeFloorId: newActive,
      objects: s.objects.filter((o) => o.floorId !== id),
      navNodes: s.navNodes.filter((n) => n.floorId !== id),
      navEdges: s.navEdges.filter((e) => {
        const from = s.navNodes.find((n) => n.id === e.fromId);
        const to   = s.navNodes.find((n) => n.id === e.toId);
        return from?.floorId !== id && to?.floorId !== id;
      }),
      selectedId: null,
    };
  }),

  setActiveFloor: (id) => set({ activeFloorId: id, selectedId: null }),

  // ── Object management ─────────────────────────────────────────────────────
  addPolygon: (points) => {
    const id = generateId("O", get().objects.map(o => o.id));
    const nodeId = generateId("N", get().navNodes.map(n => n.id));

    // Calculate centroid
    let cx = 0; let cz = 0;
    points.forEach((p) => { cx += p[0]; cz += p[1]; });
    cx /= points.length; cz /= points.length;

    set((s) => ({
      objects: [...s.objects, {
        id, type: "polygon" as ObjectType,
        points, floorId: s.activeFloorId,
        poi_node_id: nodeId, // link to the marker node
      }],
      navNodes: [...s.navNodes, {
        id: nodeId, position: [cx, 0, cz], floorId: s.activeFloorId,
        role: "poi" as NodeRole, category: "other" as NodeCategory,
        description: "",
      }],
    }));
    return nodeId; // Return the node ID so the modal opens for the marker
  },

  addLine: (points) => {
    const id = generateId("L", get().objects.map(o => o.id));
    set((s) => ({
      objects: [...s.objects, {
        id, type: "line" as ObjectType,
        points, floorId: s.activeFloorId,
        name: "New Line",
      }],
    }));
    return id;
  },

  addMarker: (position, category = "other") => {
    // Markers are now just NavNodes!
    const id = generateId("N", get().navNodes.map(n => n.id));
    set((s) => ({
      navNodes: [...s.navNodes, {
        id, position, floorId: s.activeFloorId,
        role: "poi" as NodeRole, category: category as NodeCategory,
        name: "New Marker", description: "",
      }],
    }));
    return id;
  },

  addVertical: (type, position) => {
    const prefix = type === "staircase" ? "V" : "E";
    const id = generateId(prefix, get().objects.map(o => o.id));
    set((s) => ({
      objects: [...s.objects, {
        id, type: type as ObjectType,
        position_absolute: position,
        floorId: s.activeFloorId,
        name: type === "staircase" ? "Staircase" : "Elevator",
      }],
    }));
    return id;
  },

  moveObject: (id, position) => set((s) => ({
    objects: s.objects.map((o) => o.id === id ? { ...o, position_absolute: position, position } : o),
  })),

  updateObject: (id, patch) => set((s) => ({
    objects: s.objects.map((o) => o.id === id ? { ...o, ...patch } : o),
  })),

  selectObject: (id) => set({ selectedId: id }),

  deleteSelected: () => set((s) => {
    // Check if selectedId is an object or a node
    const isNode = s.navNodes.some(n => n.id === s.selectedId);
    if (isNode) {
      const id = s.selectedId!;
      return {
        navNodes: s.navNodes.filter((n) => n.id !== id),
        navEdges: s.navEdges.filter((e) => e.fromId !== id && e.toId !== id),
        objects: s.objects.map(o => o.poi_node_id === id ? { ...o, poi_node_id: undefined } : o),
        selectedId: null,
      };
    }
    // Deleting an object
    const obj = s.objects.find(o => o.id === s.selectedId);
    if (obj?.poi_node_id) {
      const nodeId = obj.poi_node_id;
      return {
        objects: s.objects.filter((o) => o.id !== s.selectedId),
        navNodes: s.navNodes.filter((n) => n.id !== nodeId),
        navEdges: s.navEdges.filter((e) => e.fromId !== nodeId && e.toId !== nodeId),
        selectedId: null,
      };
    }
    return {
      objects: s.objects.filter((o) => o.id !== s.selectedId),
      selectedId: null,
    };
  }),

  deleteObject: (id) => set((s) => {
    const obj = s.objects.find(o => o.id === id);
    if (obj?.poi_node_id) {
      const nodeId = obj.poi_node_id;
      return {
        objects: s.objects.filter((o) => o.id !== id),
        navNodes: s.navNodes.filter((n) => n.id !== nodeId),
        navEdges: s.navEdges.filter((e) => e.fromId !== nodeId && e.toId !== nodeId),
        selectedId: s.selectedId === id ? null : s.selectedId,
      };
    }
    return {
      objects: s.objects.filter((o) => o.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    };
  }),

  // ── Nav graph ─────────────────────────────────────────────────────────────
  addNavNode: (position) => {
    const id = generateId("N", get().navNodes.map(n => n.id));
    set((s) => ({
      navNodes: [...s.navNodes, {
        id, position, floorId: s.activeFloorId,
        role: "junction" as NodeRole, // default non-marker node is junction
        category: "other" as NodeCategory,
        description: "",
      }],
    }));
    return id;
  },

  updateNavNode: (id, patch) => set((s) => ({
    navNodes: s.navNodes.map((n) => n.id === id ? { ...n, ...patch } : n),
  })),

  addNavEdge: (fromId, toId) => set((s) => {
    const exists = s.navEdges.some(
      (e) => (e.fromId === fromId && e.toId === toId) || (e.fromId === toId && e.toId === fromId)
    );
    if (exists) return s;

    const from = s.navNodes.find((n) => n.id === fromId);
    const to   = s.navNodes.find((n) => n.id === toId);

    const crossFloor = from && to && from.floorId !== to.floorId;
    const edgeType = inferEdgeType(from, to);
    if (crossFloor && edgeType === "walk") return s; // reject invalid cross-floor walks

    let distance_meters = 0;
    if (from && to) {
      const dx = (from.position[0] - to.position[0]) * 4;
      const dz = (from.position[2] - to.position[2]) * 4;
      distance_meters = Math.round(Math.sqrt(dx * dx + dz * dz) * 10) / 10;
    }
    const travel_time_seconds = Math.round(distance_meters / 1.4);

    return {
      navEdges: [...s.navEdges, {
        id: generateId("E", s.navEdges.map(e => e.id)), fromId, toId,
        type: edgeType, bidirectional: true,
        distance_meters, travel_time_seconds,
      }],
    };
  }),

  updateNavEdge: (id, patch) => set((s) => ({
    navEdges: s.navEdges.map((e) => e.id === id ? { ...e, ...patch } : e),
  })),

  deleteNavNode: (id) => set((s) => ({
    navNodes: s.navNodes.filter((n) => n.id !== id),
    navEdges: s.navEdges.filter((e) => e.fromId !== id && e.toId !== id),
    objects: s.objects.map(o => o.poi_node_id === id ? { ...o, poi_node_id: undefined } : o),
  })),

  deleteNavEdge: (id) => set((s) => ({
    navEdges: s.navEdges.filter((e) => e.id !== id),
  })),

  // ── Vertical connection ───────────────────────────────────────────────────
  addVerticalConnection: (objectType, xz, floorAId, floorBId) => set((s) => {
    const floorA = s.floors.find((f) => f.id === floorAId);
    const floorB = s.floors.find((f) => f.id === floorBId);
    if (!floorA || !floorB) return s;

    const category: NodeCategory = objectType === "elevator" ? "elevator" : "staircase";
    const edgeType: EdgeType     = objectType === "elevator" ? "elevator" : "stairs";

    const idA = generateId("N", get().navNodes.map(n => n.id));
    const idB = generateId("N", [...get().navNodes.map(n => n.id), idA]); // include idA to prevent duplicate if both generated in same tick

    const verticalMetres = Math.abs(floorA.level - floorB.level) * 3;
    const speed = objectType === "elevator" ? 0.5 : 0.4;
    const travelTime = Math.round(verticalMetres / speed);

    const typeName = objectType === "elevator" ? "Elevator" : "Staircase";

    return {
      navNodes: [...s.navNodes,
        { id: idA, floorId: floorAId, position: [xz[0], 0, xz[1]], role: "connector" as NodeRole, category, name: `${typeName} — ${floorAId}`, description: `${typeName} access on ${floorAId}` },
        { id: idB, floorId: floorBId, position: [xz[0], 0, xz[1]], role: "connector" as NodeRole, category, name: `${typeName} — ${floorBId}`, description: `${typeName} access on ${floorBId}` },
      ],
      navEdges: [...s.navEdges, {
        id: generateId("E", s.navEdges.map(e => e.id)),
        fromId: idA, toId: idB,
        type: edgeType, bidirectional: true,
        distance_meters: verticalMetres, travel_time_seconds: travelTime,
      }],
    };
  }),

  // ── Seed loader ───────────────────────────────────────────────────────────
  loadSeed: () => {
    if (get().hasLoadedSeed) return;
    set({
      floors:        seed.floors as Floor[],
      activeFloorId: seed.floors[0]?.id || "Ground Floor",
      objects:       seed.objects as unknown as EditorObject[],
      selectedId:    null,
      navNodes:      seed.nodes as unknown as NavNode[],
      navEdges:      seed.edges as unknown as NavEdge[],
      hasLoadedSeed: true,
    });
  },

  // ── Export JSON ───────────────────────────────────────────────────────────
  exportJSON: () => {
    const s = get();

    // Rebuild index maps
    const objects_by_name: Record<string, any>     = {};
    const objects_by_category: Record<string, string[]> = {};

    s.navNodes.forEach((n) => {
      if (n.role === "poi") {
        if (n.name) {
          objects_by_name[n.name.toLowerCase()] = {
            node_id: n.id,
            name: n.name, category: n.category, floorId: n.floorId,
          };
        }
        if (n.category) {
          if (!objects_by_category[n.category]) objects_by_category[n.category] = [];
          objects_by_category[n.category].push(n.id);
        }
      }
    });

    const output = {
      version: "4.1", // updated for node/marker merge
      metadata: {
        last_updated: new Date().toISOString().slice(0, 10),
        mall_name: "Grand Mall",
        currency: "USD",
        timezone: "America/New_York",
      },
      floors: s.floors,
      nodes: s.navNodes,
      edges: s.navEdges,
      objects: s.objects,
      objects_by_name,
      objects_by_category,
    };

    return JSON.stringify(output, null, 2);
  },

  clearMap: () =>
    set({
      floors: [{ id: "Ground Floor", label: "Ground Floor", level: 0 }],
      activeFloorId: "Ground Floor",
      objects: [],
      navNodes: [],
      navEdges: [],
      selectedId: null,
      hasLoadedSeed: true,
    }),

  setMapRotation: (deg) => set({ mapRotation: deg }),

  startNavigation: (path) => set({ 
    isNavigating: true, 
    navigationPath: path,
    currentUserPosition: null, // will be set by simulation loop
    currentUserBearing: 0,
    currentUserFloorId: null,
    navigationStepIndex: 0
  }),
  stopNavigation: () => set({ 
    isNavigating: false, 
    navigationPath: [],
    currentUserPosition: null,
    currentUserBearing: 0,
    currentUserFloorId: null,
    navigationStepIndex: 0
  }),
  updateUserPosition: (pos, bearing, floorId) => set((s) => {
    // Find which node we are closest to in the path to update step index
    // Simplified: simulation loop will pass the index if we update the action
    return {
      currentUserPosition: pos,
      currentUserBearing: bearing,
      currentUserFloorId: floorId,
      activeFloorId: floorId !== s.activeFloorId ? floorId : s.activeFloorId
    };
  }),
  setNavigationStepIndex: (index: number) => set({ navigationStepIndex: index }),
}));
