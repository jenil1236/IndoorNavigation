// ── Object types ──────────────────────────────────────────────────────────────
export type ObjectType = "shop" | "elevator" | "staircase" | "escalator" | "gate";
export type EditorMode = "select" | "addNode" | "addEdge";

// ── Node schema ───────────────────────────────────────────────────────────────
export type NodeRole =
  | "junction"    // corridor intersection
  | "entry"       // entrance / exit point
  | "connector"   // stairs / elevator / escalator
  | "poi";        // point of interest (shop, food, etc.)

export type NodeCategory =
  | "shop"
  | "food"
  | "restroom"
  | "elevator"
  | "staircase"
  | "escalator"
  | "gate"
  | "entrance"
  | "exit"
  | "security"
  | "info"
  | "other";

// ── Edge schema ───────────────────────────────────────────────────────────────
export type EdgeType = "walk" | "stairs" | "elevator" | "escalator";

// ── Core interfaces ───────────────────────────────────────────────────────────
export interface Floor {
  id: string;
  label: string;
  level: number;
}

export interface EditorObject {
  id: string;
  type: ObjectType;
  position: [number, number, number];
  rotation: number;
  floorId: string;
  linkedNodeId?: string;
  // display metadata
  name?: string;
  description?: string;
}

export interface NavNode {
  id: string;
  position: [number, number, number];
  floorId: string;
  role: NodeRole;
  category: NodeCategory;
  name: string;
  description?: string;
}

export interface NavEdge {
  id: string;
  fromId: string;
  toId: string;
  type: EdgeType;
  bidirectional: boolean;
  distance: number;    // metres
  travelTime: number;  // seconds
}

// ── Unified container ─────────────────────────────────────────────────────────
export interface IndoorMap {
  floors: Floor[];
  objects: EditorObject[];
  nodes: NavNode[];
  edges: NavEdge[];
}
