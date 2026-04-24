export type ObjectType = "shop" | "elevator" | "staircase";
export type EditorMode = "select" | "addNode" | "addEdge";

export type NodeType =
  | "shop"
  | "food"
  | "restroom"
  | "elevator"
  | "staircase"
  | "entrance"
  | "exit"
  | "landmark"
  | "parking"
  | "info"
  | "security"
  | "other";

export interface EditorObject {
  id: string;
  type: ObjectType;
  position: [number, number, number];
  rotation: number;
  floorId: string;
}

export interface Floor {
  id: string;
  label: string;
  level: number;
}

export interface NavNode {
  id: string;
  position: [number, number, number];
  floorId: string;
  // metadata
  name: string;
  nodeType: NodeType;
  description?: string;
}

export interface NavEdge {
  id: string;
  fromId: string;
  toId: string;
  // metadata
  distance: number;   // metres
  travelTime: number; // seconds (walking)
}
