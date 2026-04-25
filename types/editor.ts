// ── Object types ──────────────────────────────────────────────────────────────
// polygon  = drawn area zone (room, shop zone, etc.)
// line     = drawn wall / corridor line
// staircase / elevator = vertical connector (placed as icon, triggers floor link modal)
export type ObjectType = "polygon" | "line" | "staircase" | "elevator";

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
  | "poi";        // point of interest (shop, food, etc.) — RENDERS AS MARKER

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
  floorId: string;

  // For polygon / line
  points?: [number, number][];

  // For staircase / elevator
  position_absolute?: [number, number, number];

  // Minimal display metadata (shapes can have a name to show on the map)
  name?: string;
  description?: string;
  // For polygon areas: the associated POI node id (name/desc live on the node)
  poi_node_id?: string;
}

export interface NavNode {
  id: string;
  position: [number, number, number];
  floorId: string;
  role: NodeRole;
  category: NodeCategory; // For POI nodes, this determines the icon
  
  // Standard metadata
  name?: string;
  description?: string;
  aliases?: string[];
  accessibility?: { wheelchair?: boolean; family?: boolean };

  // Extended POI metadata (only relevant if role === "poi")
  subcategory?: string;
  tags?: string[];
  operating_hours?: OperatingHours;
  offers?: Offer[];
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

export function getMarkerAsset(category?: string): string {
  if (category && CATEGORY_ASSET_MAP[category]) return CATEGORY_ASSET_MAP[category];
  return "/markers/fallback.png";
}
