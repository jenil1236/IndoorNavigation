"use client";
import { create } from "zustand";
import { EditorObject, EdgeType, Floor, NavEdge, NavNode, NodeCategory, NodeRole, ObjectType } from "@/types/editor";
import seed from "@/data/mall-seed.json";
import navSeed from "@/data/nav-seed.json";

export const FLOOR_HEIGHT = 0.75; // scene units per floor level (3m × 0.25 scale)
export const DISPLAY_SCALE = 0.25;
export const floorY = (level: number) => level * FLOOR_HEIGHT;

function floorLabel(level: number): string {
  if (level === 0) return "G";
  if (level < 0)  return `B${Math.abs(level)}`;
  return `${level}`;
}

// Auto-derive edge type from node categories
function inferEdgeType(fromNode: NavNode | undefined, toNode: NavNode | undefined): EdgeType {
  const cats = [fromNode?.category, toNode?.category];
  if (cats.includes("elevator"))  return "elevator";
  if (cats.includes("escalator")) return "escalator";
  if (cats.includes("staircase")) return "stairs";
  return "walk";
}

interface EditorStore {
  floors: Floor[];
  activeFloorId: string;
  objects: EditorObject[];
  selectedId: string | null;
  navNodes: NavNode[];
  navEdges: NavEdge[];

  // floor actions
  addFloorAbove: () => void;
  addFloorBelow: () => void;
  deleteFloor: (id: string) => void;
  moveFloorUp: (id: string) => void;
  moveFloorDown: (id: string) => void;
  setActiveFloor: (id: string) => void;

  // object actions
  addObject: (type: ObjectType, position: [number, number, number]) => void;
  moveObject: (id: string, position: [number, number, number]) => void;
  rotateObject: (id: string, delta: number) => void;
  selectObject: (id: string | null) => void;
  deleteSelected: () => void;
  clearAll: () => void;

  // nav actions
  addNavNode: (position: [number, number, number]) => string;
  updateNavNode: (id: string, patch: Partial<Pick<NavNode, "name" | "category" | "role" | "description">>) => void;
  addNavEdge: (fromId: string, toId: string) => void;
  updateNavEdge: (id: string, patch: Partial<Pick<NavEdge, "distance" | "travelTime" | "type">>) => void;
  deleteNavNode: (id: string) => void;
  deleteNavEdge: (id: string) => void;
  addVerticalConnection: (
    objectType: "elevator" | "staircase" | "escalator",
    xz: [number, number],
    floorAId: string,
    floorBId: string,
    escalatorDirection?: "up" | "down"
  ) => void;

  loadSeed: () => void;
}

export const useEditorStore = create<EditorStore>((set) => ({
  floors: [{ id: "floor-ground", label: "G", level: 0 }],
  activeFloorId: "floor-ground",
  objects: [],
  selectedId: null,
  navNodes: [],
  navEdges: [],

  // ── Floor management ────────────────────────────────────────────────────────
  addFloorAbove: () => set((s) => {
    const maxLevel = Math.max(...s.floors.map((f) => f.level));
    const level = maxLevel + 1;
    const id = `floor-${crypto.randomUUID()}`;
    return {
      floors: [...s.floors, { id, label: floorLabel(level), level }].sort((a, b) => b.level - a.level),
      activeFloorId: id,
    };
  }),

  addFloorBelow: () => set((s) => {
    const minLevel = Math.min(...s.floors.map((f) => f.level));
    const level = minLevel - 1;
    const id = `floor-${crypto.randomUUID()}`;
    return {
      floors: [...s.floors, { id, label: floorLabel(level), level }].sort((a, b) => b.level - a.level),
      activeFloorId: id,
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
      selectedId: s.objects.find((o) => o.id === s.selectedId && o.floorId === id) ? null : s.selectedId,
    };
  }),

  moveFloorUp: (id) => set((s) => {
    const sorted = [...s.floors].sort((a, b) => b.level - a.level);
    const idx = sorted.findIndex((f) => f.id === id);
    if (idx <= 0) return s;
    const updated = sorted.map((f, i) => {
      if (i === idx)     return { ...f, level: sorted[idx - 1].level };
      if (i === idx - 1) return { ...f, level: sorted[idx].level };
      return f;
    });
    const relabeled = updated.map((f) => ({ ...f, label: floorLabel(f.level) })).sort((a, b) => b.level - a.level);
    const oldLevel = sorted[idx].level;
    const swapLevel = sorted[idx - 1].level;
    return {
      floors: relabeled,
      objects: s.objects.map((o) => {
        if (o.floorId === id) return { ...o, position: [o.position[0], floorY(swapLevel), o.position[2]] };
        if (o.floorId === sorted[idx - 1].id) return { ...o, position: [o.position[0], floorY(oldLevel), o.position[2]] };
        return o;
      }),
    };
  }),

  moveFloorDown: (id) => set((s) => {
    const sorted = [...s.floors].sort((a, b) => b.level - a.level);
    const idx = sorted.findIndex((f) => f.id === id);
    if (idx < 0 || idx >= sorted.length - 1) return s;
    const updated = sorted.map((f, i) => {
      if (i === idx)     return { ...f, level: sorted[idx + 1].level };
      if (i === idx + 1) return { ...f, level: sorted[idx].level };
      return f;
    });
    const relabeled = updated.map((f) => ({ ...f, label: floorLabel(f.level) })).sort((a, b) => b.level - a.level);
    const oldLevel = sorted[idx].level;
    const swapLevel = sorted[idx + 1].level;
    return {
      floors: relabeled,
      objects: s.objects.map((o) => {
        if (o.floorId === id) return { ...o, position: [o.position[0], floorY(swapLevel), o.position[2]] };
        if (o.floorId === sorted[idx + 1].id) return { ...o, position: [o.position[0], floorY(oldLevel), o.position[2]] };
        return o;
      }),
    };
  }),

  setActiveFloor: (id) => set({ activeFloorId: id, selectedId: null }),

  // ── Object management ───────────────────────────────────────────────────────
  addObject: (type, position) => set((s) => ({
    objects: [...s.objects, { id: crypto.randomUUID(), type, position, rotation: 0, floorId: s.activeFloorId }],
  })),

  moveObject: (id, position) => set((s) => ({
    objects: s.objects.map((o) => o.id === id ? { ...o, position } : o),
  })),

  rotateObject: (id, delta) => set((s) => ({
    objects: s.objects.map((o) => o.id === id ? { ...o, rotation: o.rotation + delta } : o),
  })),

  selectObject: (id) => set({ selectedId: id }),

  deleteSelected: () => set((s) => ({
    objects: s.objects.filter((o) => o.id !== s.selectedId),
    selectedId: null,
  })),

  clearAll: () => set((s) => ({
    objects: s.objects.filter((o) => o.floorId !== s.activeFloorId),
    selectedId: null,
  })),

  // ── Nav graph ───────────────────────────────────────────────────────────────
  addNavNode: (position) => {
    const id = `node-${crypto.randomUUID()}`;
    set((s) => ({
      navNodes: [...s.navNodes, {
        id, position, floorId: s.activeFloorId,
        role: "poi" as NodeRole,
        category: "other" as NodeCategory,
        name: "",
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

    // Validate: cross-floor edges must be non-walk
    const crossFloor = from && to && from.floorId !== to.floorId;
    const edgeType = inferEdgeType(from, to);
    if (crossFloor && edgeType === "walk") return s; // reject invalid

    let distance = 0;
    if (from && to) {
      const dx = (from.position[0] - to.position[0]) / DISPLAY_SCALE;
      const dz = (from.position[2] - to.position[2]) / DISPLAY_SCALE;
      distance = Math.round(Math.sqrt(dx * dx + dz * dz) * 10) / 10;
    }
    const travelTime = Math.round(distance / 1.4);
    return {
      navEdges: [...s.navEdges, {
        id: `edge-${crypto.randomUUID()}`, fromId, toId,
        type: edgeType, bidirectional: true, distance, travelTime,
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

  addVerticalConnection: (objectType, xz, floorAId, floorBId, escalatorDirection) => set((s) => {
    const floorA = s.floors.find((f) => f.id === floorAId);
    const floorB = s.floors.find((f) => f.id === floorBId);
    if (!floorA || !floorB) return s;

    const yA = floorY(floorA.level);
    const yB = floorY(floorB.level);

    const category: NodeCategory = objectType === "elevator" ? "elevator"
      : objectType === "escalator" ? "escalator" : "staircase";
    const edgeType: EdgeType = objectType === "elevator" ? "elevator"
      : objectType === "escalator" ? "escalator" : "stairs";

    const labelA = floorA.level === 0 ? "Ground" : floorA.level > 0 ? `Floor ${floorA.level}` : `B${Math.abs(floorA.level)}`;
    const labelB = floorB.level === 0 ? "Ground" : floorB.level > 0 ? `Floor ${floorB.level}` : `B${Math.abs(floorB.level)}`;
    const typeName = objectType.charAt(0).toUpperCase() + objectType.slice(1);

    const idA = `node-${crypto.randomUUID()}`;
    const idB = `node-${crypto.randomUUID()}`;
    const verticalMetres = Math.abs(floorA.level - floorB.level) * (FLOOR_HEIGHT / DISPLAY_SCALE);
    const speed = objectType === "elevator" ? 0.5 : objectType === "escalator" ? 0.6 : 0.4;
    const travelTime = Math.round(verticalMetres / speed);

    const isBidirectional = objectType !== "escalator";

    // For escalators: fromId is the boarding floor, toId is the exit floor
    // "up" means lower floor → upper floor; "down" means upper → lower
    const lowerFloorId  = floorA.level < floorB.level ? floorAId : floorBId;
    const upperFloorId  = floorA.level < floorB.level ? floorBId : floorAId;
    const fromFloorId   = objectType === "escalator"
      ? (escalatorDirection === "up" ? lowerFloorId : upperFloorId)
      : floorAId;
    const toFloorId     = objectType === "escalator"
      ? (escalatorDirection === "up" ? upperFloorId : lowerFloorId)
      : floorBId;

    const dirLabel = objectType === "escalator"
      ? (escalatorDirection === "up" ? " (Up)" : " (Down)")
      : "";

    return {
      navNodes: [...s.navNodes,
        { id: idA, floorId: floorAId, position: [xz[0], yA, xz[1]], role: "connector" as NodeRole, category, name: `${typeName}${dirLabel} — ${labelA}`, description: `${typeName} access on ${labelA}` },
        { id: idB, floorId: floorBId, position: [xz[0], yB, xz[1]], role: "connector" as NodeRole, category, name: `${typeName}${dirLabel} — ${labelB}`, description: `${typeName} access on ${labelB}` },
      ],
      navEdges: [...s.navEdges, {
        id: `edge-${crypto.randomUUID()}`,
        fromId: fromFloorId === floorAId ? idA : idB,
        toId:   fromFloorId === floorAId ? idB : idA,
        type: edgeType, bidirectional: isBidirectional,
        distance: verticalMetres, travelTime,
      }],
    };
  }),

  loadSeed: () => set({
    floors:        seed.floors as Floor[],
    activeFloorId: seed.activeFloorId,
    objects:       seed.objects as EditorObject[],
    selectedId:    null,
    navNodes:      navSeed.navNodes as NavNode[],
    navEdges:      navSeed.navEdges as NavEdge[],
  }),
}));
