"use client";
import { create } from "zustand";
import {
  EditorObject, EdgeType, Floor, NavEdge, NavNode,
  NodeCategory, NodeRole, ObjectType,
} from "@/types/editor";
import seed from "@/data/mall-seed.json";

export const MAP_SCALE = 40;

// ── Derive edge type from node categories ─────────────────────────────────────
function inferEdgeType(fromNode: NavNode | undefined, toNode: NavNode | undefined): EdgeType {
  const cats = [fromNode?.category, toNode?.category];
  if (cats.includes("elevator"))  return "elevator";
  if (cats.includes("staircase")) return "stairs";
  return "walk";
}

// ── Auto-generate IDs ─────────────────────────────────────────────────────────
function uid(prefix: string) { return `${prefix}-${crypto.randomUUID()}`; }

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

  // nav actions
  addNavNode: (position: [number, number, number]) => string;
  updateNavNode: (id: string, patch: Partial<Pick<NavNode, "name" | "category" | "role" | "description">>) => void;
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
  loadSeed: () => void;
  exportJSON: () => string;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  floors: [{ id: "Ground Floor", label: "Ground Floor", level: 0 }],
  activeFloorId: "Ground Floor",
  objects: [],
  selectedId: null,
  navNodes: [],
  navEdges: [],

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
    const id = uid("obj");
    set((s) => ({
      objects: [...s.objects, {
        id, type: "polygon" as ObjectType,
        points, floorId: s.activeFloorId,
        name: "New Area", category: "other",
      }],
    }));
    return id;
  },

  addLine: (points) => {
    const id = uid("obj");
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
    const id = uid("obj");
    set((s) => ({
      objects: [...s.objects, {
        id, type: "marker" as ObjectType,
        position_absolute: position,
        floorId: s.activeFloorId,
        category,
        name: "New Marker",
      }],
    }));
    return id;
  },

  addVertical: (type, position) => {
    const id = uid("obj");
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

  deleteSelected: () => set((s) => ({
    objects: s.objects.filter((o) => o.id !== s.selectedId),
    selectedId: null,
  })),

  deleteObject: (id) => set((s) => ({
    objects: s.objects.filter((o) => o.id !== id),
    selectedId: s.selectedId === id ? null : s.selectedId,
  })),

  // ── Nav graph ─────────────────────────────────────────────────────────────
  addNavNode: (position) => {
    const id = uid("node");
    set((s) => ({
      navNodes: [...s.navNodes, {
        id, position, floorId: s.activeFloorId,
        role: "poi" as NodeRole,
        category: "other" as NodeCategory,
        name: "New Node",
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
        id: uid("edge"), fromId, toId,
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

    const idA = uid("node");
    const idB = uid("node");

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
        id: uid("edge"),
        fromId: idA, toId: idB,
        type: edgeType, bidirectional: true,
        distance_meters: verticalMetres, travel_time_seconds: travelTime,
      }],
    };
  }),

  // ── Seed loader ───────────────────────────────────────────────────────────
  loadSeed: () => set({
    floors:        seed.floors as Floor[],
    activeFloorId: seed.floors[0]?.id || "Ground Floor",
    objects:       seed.objects as unknown as EditorObject[],
    selectedId:    null,
    navNodes:      seed.nodes as unknown as NavNode[],
    navEdges:      seed.edges as unknown as NavEdge[],
  }),

  // ── Export JSON ───────────────────────────────────────────────────────────
  exportJSON: () => {
    const s = get();

    // Rebuild index maps
    const objects_by_name: Record<string, any>     = {};
    const objects_by_category: Record<string, string[]> = {};
    const objects_by_node: Record<string, string[]>      = {};

    s.objects.forEach((o) => {
      if (o.name) {
        objects_by_name[o.name.toLowerCase()] = {
          object_id: o.id, linked_node_id: o.linked_node_id,
          name: o.name, category: o.category, floorId: o.floorId,
        };
      }
      if (o.category) {
        if (!objects_by_category[o.category]) objects_by_category[o.category] = [];
        objects_by_category[o.category].push(o.id);
      }
      if (o.linked_node_id) {
        if (!objects_by_node[o.linked_node_id]) objects_by_node[o.linked_node_id] = [];
        objects_by_node[o.linked_node_id].push(o.id);
      }
    });

    const output = {
      version: "4.0",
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
      objects_by_node,
    };

    return JSON.stringify(output, null, 2);
  },
}));
