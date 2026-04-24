"use client";
import { create } from "zustand";
import { EditorObject, Floor, NavEdge, NavNode, ObjectType } from "@/types/editor";
import seed from "@/data/mall-seed.json";
import navSeed from "@/data/nav-seed.json";

const GROUND_ID = "floor-ground";

export const FLOOR_HEIGHT = 0.75; // 3m real height × 0.25 display scale
export const floorY = (level: number) => level * FLOOR_HEIGHT;

function floorLabel(level: number): string {
  if (level === 0) return "G";
  if (level < 0)  return `B${Math.abs(level)}`;
  return `${level}`;
}

interface EditorStore {
  floors: Floor[];
  activeFloorId: string;
  objects: EditorObject[];
  selectedId: string | null;

  // nav graph
  navNodes: NavNode[];
  navEdges: NavEdge[];
  addNavNode: (position: [number, number, number]) => string;
  updateNavNode: (id: string, patch: Partial<Pick<NavNode, "name" | "nodeType" | "description">>) => void;
  addNavEdge: (fromId: string, toId: string) => void;
  updateNavEdge: (id: string, patch: Partial<Pick<NavEdge, "distance" | "travelTime">>) => void;
  deleteNavNode: (id: string) => void;
  deleteNavEdge: (id: string) => void;
  addVerticalConnection: (
    objectType: "elevator" | "staircase",
    xz: [number, number],
    floorAId: string,
    floorBId: string
  ) => void;

  addFloorAbove: () => void;
  addFloorBelow: () => void;
  deleteFloor: (id: string) => void;
  moveFloorUp: (id: string) => void;
  moveFloorDown: (id: string) => void;
  setActiveFloor: (id: string) => void;

  addObject: (type: ObjectType, position: [number, number, number]) => void;
  moveObject: (id: string, position: [number, number, number]) => void;
  rotateObject: (id: string, delta: number) => void;
  selectObject: (id: string | null) => void;
  deleteSelected: () => void;
  clearAll: () => void;
  loadSeed: () => void;
}

export const useEditorStore = create<EditorStore>((set) => ({
  floors: [{ id: GROUND_ID, label: "G", level: 0 }],
  activeFloorId: GROUND_ID,
  objects: [],
  selectedId: null,
  navNodes: [],
  navEdges: [],

  addNavNode: (position) => {
    const id = `node-${crypto.randomUUID()}`;
    set((s) => ({
      navNodes: [...s.navNodes, {
        id, position, floorId: s.activeFloorId,
        name: "", nodeType: "other" as const, description: "",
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
    // auto-compute distance from node positions
    const from = s.navNodes.find((n) => n.id === fromId);
    const to   = s.navNodes.find((n) => n.id === toId);
    let distance = 0;
    if (from && to) {
      const dx = (from.position[0] - to.position[0]) / 0.25;
      const dz = (from.position[2] - to.position[2]) / 0.25;
      distance = Math.round(Math.sqrt(dx * dx + dz * dz) * 10) / 10;
    }
    const travelTime = Math.round(distance / 1.4); // avg walking 1.4 m/s
    return {
      navEdges: [...s.navEdges, {
        id: `edge-${crypto.randomUUID()}`, fromId, toId, distance, travelTime,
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

  addVerticalConnection: (objectType, xz, floorAId, floorBId) => set((s) => {
    const floorA = s.floors.find((f) => f.id === floorAId);
    const floorB = s.floors.find((f) => f.id === floorBId);
    if (!floorA || !floorB) return s;

    const yA = floorY(floorA.level);
    const yB = floorY(floorB.level);
    const isElevator = objectType === "elevator";

    const nodeType = isElevator ? "elevator" : "staircase";
    const icon     = isElevator ? "🛗" : "🪜";
    const labelA   = floorA.level === 0 ? "Ground" : floorA.level > 0 ? `Floor ${floorA.level}` : `B${Math.abs(floorA.level)}`;
    const labelB   = floorB.level === 0 ? "Ground" : floorB.level > 0 ? `Floor ${floorB.level}` : `B${Math.abs(floorB.level)}`;

    const idA = `node-${crypto.randomUUID()}`;
    const idB = `node-${crypto.randomUUID()}`;
    const edgeId = `edge-${crypto.randomUUID()}`;

    // vertical distance in real metres (FLOOR_HEIGHT / DISPLAY_SCALE)
    const verticalMetres = Math.abs(floorA.level - floorB.level) * (FLOOR_HEIGHT / 0.25);
    // elevator ~0.5 m/s, stairs ~0.5 m/s vertical
    const travelTime = Math.round(verticalMetres / 0.5);

    const newNodes: NavNode[] = [
      {
        id: idA, floorId: floorAId,
        position: [xz[0], yA, xz[1]],
        name: `${icon} ${isElevator ? "Elevator" : "Staircase"} — ${labelA}`,
        nodeType,
        description: `${isElevator ? "Elevator" : "Staircase"} access on ${labelA}`,
      },
      {
        id: idB, floorId: floorBId,
        position: [xz[0], yB, xz[1]],
        name: `${icon} ${isElevator ? "Elevator" : "Staircase"} — ${labelB}`,
        nodeType,
        description: `${isElevator ? "Elevator" : "Staircase"} access on ${labelB}`,
      },
    ];

    const newEdge: NavEdge = {
      id: edgeId, fromId: idA, toId: idB,
      distance: verticalMetres,
      travelTime,
    };

    return {
      navNodes: [...s.navNodes, ...newNodes],
      navEdges: [...s.navEdges, newEdge],
    };
  }),

  addFloorAbove: () => set((s) => {
    const maxLevel = Math.max(...s.floors.map((f) => f.level));
    const level = maxLevel + 1;
    const id = `floor-${crypto.randomUUID()}`;
    return {
      floors: [...s.floors, { id, label: floorLabel(level), level }]
        .sort((a, b) => b.level - a.level),
      activeFloorId: id,
    };
  }),

  addFloorBelow: () => set((s) => {
    const minLevel = Math.min(...s.floors.map((f) => f.level));
    const level = minLevel - 1;
    const id = `floor-${crypto.randomUUID()}`;
    return {
      floors: [...s.floors, { id, label: floorLabel(level), level }]
        .sort((a, b) => b.level - a.level),
      activeFloorId: id,
    };
  }),

  deleteFloor: (id) => set((s) => {
    // must keep at least one floor
    if (s.floors.length <= 1) return s;
    const remaining = s.floors.filter((f) => f.id !== id);
    // if we deleted the active floor, switch to the nearest one
    const newActive = s.activeFloorId === id ? remaining[0].id : s.activeFloorId;
    return {
      floors: remaining,
      activeFloorId: newActive,
      objects: s.objects.filter((o) => o.floorId !== id),
      selectedId: s.objects.find((o) => o.id === s.selectedId && o.floorId === id)
        ? null : s.selectedId,
    };
  }),

  // swap this floor's level with the one above it in the sorted list
  moveFloorUp: (id) => set((s) => {
    const sorted = [...s.floors].sort((a, b) => b.level - a.level);
    const idx = sorted.findIndex((f) => f.id === id);
    if (idx <= 0) return s; // already at top
    // swap levels
    const updated = sorted.map((f, i) => {
      if (i === idx)     return { ...f, level: sorted[idx - 1].level };
      if (i === idx - 1) return { ...f, level: sorted[idx].level };
      return f;
    });
    // re-label and re-sort
    const relabeled = updated
      .map((f) => ({ ...f, label: floorLabel(f.level) }))
      .sort((a, b) => b.level - a.level);
    // move objects that belonged to the swapped floors
    const oldLevel  = sorted[idx].level;
    const swapLevel = sorted[idx - 1].level;
    const idMap: Record<string, number> = {};
    updated.forEach((f) => { idMap[f.id] = f.level; });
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
    if (idx < 0 || idx >= sorted.length - 1) return s; // already at bottom
    const updated = sorted.map((f, i) => {
      if (i === idx)     return { ...f, level: sorted[idx + 1].level };
      if (i === idx + 1) return { ...f, level: sorted[idx].level };
      return f;
    });
    const relabeled = updated
      .map((f) => ({ ...f, label: floorLabel(f.level) }))
      .sort((a, b) => b.level - a.level);
    const oldLevel  = sorted[idx].level;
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

  addObject: (type, position) => set((s) => ({
    objects: [
      ...s.objects,
      { id: crypto.randomUUID(), type, position, rotation: 0, floorId: s.activeFloorId },
    ],
  })),

  moveObject: (id, position) => set((s) => ({
    objects: s.objects.map((o) => (o.id === id ? { ...o, position } : o)),
  })),

  rotateObject: (id, delta) => set((s) => ({
    objects: s.objects.map((o) =>
      o.id === id ? { ...o, rotation: o.rotation + delta } : o
    ),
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

  loadSeed: () => set({
    floors:        (seed.floors as Floor[]),
    activeFloorId: seed.activeFloorId,
    objects:       (seed.objects as EditorObject[]),
    selectedId:    null,
    navNodes:      (navSeed.navNodes as NavNode[]),
    navEdges:      (navSeed.navEdges as NavEdge[]),
  }),
}));
