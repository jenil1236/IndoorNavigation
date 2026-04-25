// ── Object types ──────────────────────────────────────────────────────────────
// polygon  = drawn area zone (room, shop zone, etc.)
// line     = drawn wall / corridor line
// staircase / elevator = vertical connector (placed as icon, triggers floor link modal)
// marker   = POI icon with category asset image
export type ObjectType = "polygon" | "line" | "staircase" | "elevator" | "marker";

export type EditorMode =
  | "select"
  | "addNode"
  | "addEdge"
  | "drawPolygon"
  | "drawLine"
  | "placeMarker"
  | "placeStaircase"
  | "placeElevator";

// ── Node schema ───────────────────────────────────────────────────────────────
export type NodeRole =
  | "junction"    // corridor intersection
  | "entry"       // entrance / exit point
  | "connector"   // stairs / elevator
  | "poi";        // point of interest (shop, food, etc.)

export type NodeCategory =
  | "shop"
  | "food"
  | "food_court"
  | "restaurant"
  | "cafe"
  | "bar"
  | "restroom"
  | "elevator"
  | "staircase"
  | "gate"
  | "entrance"
  | "exit"
  | "security"
  | "info"
  | "atm"
  | "medical"
  | "transport"
  | "lounge"
  | "business"
  | "shopping"
  | "retail"
  | "luxury"
  | "electronics"
  | "pharmacy"
  | "wellness"
  | "family"
  | "baggage"
  | "concourse"
  | "checkin"
  | "smoking"
  | "parking"
  | "other";

// ── Edge schema ───────────────────────────────────────────────────────────────
export type EdgeType = "walk" | "stairs" | "elevator";

// ── Shared Types ──────────────────────────────────────────────────────────────
export interface OperatingHours {
  weekday?: string;
  weekend?: string;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  discount: string;
  valid_from: string;
  valid_till: string;
  priority: "low" | "medium" | "high";
  terms?: string[];
}

export interface BaseMetadata {
  version: string;
  metadata: Record<string, string>;
  objects_by_name?: Record<string, any>;
  objects_by_category?: Record<string, string[]>;
  objects_by_node?: Record<string, string[]>;
  active_offers_by_node?: Record<string, any[]>;
  path_offers_index?: any;
  user_preference_index?: any;
  response_templates?: any;
}

// ── Core interfaces ───────────────────────────────────────────────────────────
export interface Floor {
  id: string;       // human-readable label used as ID e.g. "Ground Floor"
  label: string;    // display label (same as id)
  level: number;    // numeric order: 0 = ground, 1 = first, -1 = basement
  description?: string;
}

export interface EditorObject {
  id: string;
  type: ObjectType;

  // For polygon / line — array of [x, z] 2D map coords
  points?: [number, number][];

  // For marker / staircase / elevator — single position
  position_absolute?: [number, number, number];
  position?: [number, number, number]; // legacy fallback

  rotation?: number;
  floorId: string;          // references Floor.id (label)
  linked_node_id?: string;  // nav node this object is linked to

  // Asset path for marker icons (e.g. "/markers/restaurant.png")
  asset_path?: string;

  // Display metadata
  name?: string;
  category?: string;
  subcategory?: string;
  description?: string;
  aliases?: string[];
  tags?: string[];
  operating_hours?: OperatingHours;
  offers?: Offer[];
}

export interface NavNode {
  id: string;
  position: [number, number, number];
  floorId: string;
  role: NodeRole;
  category: NodeCategory;
  name: string;
  description?: string;
  aliases?: string[];
  accessibility?: { wheelchair?: boolean; family?: boolean };
}

export interface NavEdge {
  id: string;
  fromId: string;
  toId: string;
  type: EdgeType;
  bidirectional: boolean;
  distance_meters: number;
  travel_time_seconds: number;
}

// ── Unified container ─────────────────────────────────────────────────────────
export interface IndoorMap extends BaseMetadata {
  floors: Floor[];
  objects: EditorObject[];
  nodes: NavNode[];
  edges: NavEdge[];
}

// ── Category → asset path mapping ─────────────────────────────────────────────
export const CATEGORY_ASSET_MAP: Record<string, string> = {
  restaurant:  "/markers/restaurant.png",
  food:        "/markers/food.png",
  food_court:  "/markers/food_court.png",
  cafe:        "/markers/cafe.png",
  bar:         "/markers/bar.png",
  restroom:    "/markers/restroom.png",
  elevator:    "/markers/elevator.png",
  staircase:   "/markers/staircase.png",
  gate:        "/markers/gate.png",
  entrance:    "/markers/entrance.png",
  security:    "/markers/security.png",
  info:        "/markers/info.png",
  atm:         "/markers/atm.png",
  medical:     "/markers/medical.png",
  shopping:    "/markers/shopping.png",
  retail:      "/markers/retail.png",
  luxury:      "/markers/luxury.png",
  electronics: "/markers/electronics.png",
  pharmacy:    "/markers/pharmacy.png",
  wellness:    "/markers/wellness.png",
  lounge:      "/markers/lounge.png",
  smoking:     "/markers/smoking.png",
  parking:     "/markers/parking.png",
  baggage:     "/markers/baggage.png",
  transport:   "/markers/transport.png",
};

export function getMarkerAsset(category?: string, assetPath?: string): string {
  if (assetPath) return assetPath;
  if (category && CATEGORY_ASSET_MAP[category]) return CATEGORY_ASSET_MAP[category];
  return "/markers/fallback.png";
}
