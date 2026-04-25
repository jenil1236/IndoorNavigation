import { NavEdge, NavNode } from "@/types/editor";

// ── Dijkstra on undirected weighted graph (weight = travel_time_seconds) ───────────────
export interface PathResult {
  nodeIds: string[];   // ordered node IDs from → to
  totalTime: number;   // seconds
  totalDistance: number; // metres
  nearbyMarkerIds: string[]; // POI node IDs directly connected to the path
}

export function dijkstra(
  nodes: NavNode[],
  edges: NavEdge[],
  fromId: string,
  toId: string
): PathResult | null {
  if (fromId === toId) return { nodeIds: [fromId], totalTime: 0, totalDistance: 0, nearbyMarkerIds: [] };

  const nodeSet = new Set(nodes.map((n) => n.id));
  if (!nodeSet.has(fromId) || !nodeSet.has(toId)) return null;

  // adjacency: nodeId → [{neighborId, edgeId, travel_time_seconds, distance_meters}]
  const adj = new Map<string, { id: string; edgeId: string; time: number; dist: number }[]>();
  for (const n of nodes) adj.set(n.id, []);
  for (const e of edges) {
    adj.get(e.fromId)?.push({ id: e.toId, edgeId: e.id, time: e.travel_time_seconds, dist: e.distance_meters });
    // only traverse reverse if bidirectional (escalators are one-way)
    if (e.bidirectional !== false) {
      adj.get(e.toId)?.push({ id: e.fromId, edgeId: e.id, time: e.travel_time_seconds, dist: e.distance_meters });
    }
  }

  const dist   = new Map<string, number>();
  const prev   = new Map<string, string | null>();
  const visited = new Set<string>();

  for (const n of nodes) dist.set(n.id, Infinity);
  dist.set(fromId, 0);
  prev.set(fromId, null);

  // simple priority queue via sorted array (fine for mall-scale graphs)
  const pq: { id: string; d: number }[] = [{ id: fromId, d: 0 }];

  while (pq.length > 0) {
    pq.sort((a, b) => a.d - b.d);
    const { id: u } = pq.shift()!;
    if (visited.has(u)) continue;
    visited.add(u);
    if (u === toId) break;

    for (const { id: v, time } of adj.get(u) ?? []) {
      const alt = dist.get(u)! + time;
      if (alt < dist.get(v)!) {
        dist.set(v, alt);
        prev.set(v, u);
        pq.push({ id: v, d: alt });
      }
    }
  }

  if (dist.get(toId) === Infinity) return null;

  // reconstruct path
  const path: string[] = [];
  let cur: string | null | undefined = toId;
  while (cur != null) {
    path.unshift(cur);
    cur = prev.get(cur);
  }

  // sum distance_meters along path
  let totalDistance = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const edge = edges.find(
      (e) =>
        (e.fromId === path[i] && e.toId === path[i + 1]) ||
        (e.toId === path[i] && e.fromId === path[i + 1])
    );
    if (edge) totalDistance += edge.distance_meters;
  }

  // find nearby markers (POI nodes directly connected to any node in the path)
  const pathSet = new Set(path);
  const nearbyMarkerIdsSet = new Set<string>();
  
  for (const pathNodeId of path) {
    const neighbors = adj.get(pathNodeId) ?? [];
    for (const neighbor of neighbors) {
      if (!pathSet.has(neighbor.id)) {
        // check if neighbor is a POI node
        const neighborNode = nodes.find(n => n.id === neighbor.id);
        if (neighborNode && neighborNode.role === "poi") {
          nearbyMarkerIdsSet.add(neighbor.id);
        }
      }
    }
  }

  return { 
    nodeIds: path, 
    totalTime: dist.get(toId)!, 
    totalDistance, 
    nearbyMarkerIds: Array.from(nearbyMarkerIdsSet) 
  };
}

// ── Direction generation ──────────────────────────────────────────────────────
export type DirectionVerb =
  | "start"
  | "straight"
  | "turn-left"
  | "turn-right"
  | "slight-left"
  | "slight-right"
  | "u-turn"
  | "take-elevator-up"
  | "take-elevator-down"
  | "take-stairs-up"
  | "take-stairs-down"
  | "arrive";

export interface DirectionStep {
  verb: DirectionVerb;
  text: string;
  distance_meters?: number;   // metres to next step
  time?: number;       // seconds to next step
  nodeId: string;
  floorLabel?: string;
}

const VERB_ICON: Record<DirectionVerb, string> = {
  "start":              "→",
  "straight":           "↑",
  "turn-left":          "↰",
  "turn-right":         "↱",
  "slight-left":        "↖",
  "slight-right":       "↗",
  "u-turn":             "↩",
  "take-elevator-up":   "↑E",
  "take-elevator-down": "↓E",
  "take-stairs-up":     "↑S",
  "take-stairs-down":   "↓S",
  "arrive":             "★",
};

export { VERB_ICON };

function bearing(from: [number, number, number], to: [number, number, number]): number {
  // angle in degrees, 0 = +Z, 90 = +X (clockwise when viewed from above)
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  return (Math.atan2(dx, dz) * 180) / Math.PI;
}

function angleDiff(a: number, b: number): number {
  let d = ((b - a + 540) % 360) - 180;
  return d;
}

function turnVerb(diff: number): DirectionVerb {
  const abs = Math.abs(diff);
  if (abs < 20)  return "straight";
  if (abs < 60)  return diff > 0 ? "slight-right" : "slight-left";
  if (abs < 135) return diff > 0 ? "turn-right" : "turn-left";
  return "u-turn";
}

function floorName(level: number): string {
  if (level === 0) return "Ground floor";
  if (level > 0)  return `Floor ${level}`;
  return `Basement ${Math.abs(level)}`;
}

function getLandmark(node: NavNode, nodes: NavNode[], edges: NavEdge[]): string | null {
  if (node.role === "poi" && node.name) return node.name;
  
  // Check connected neighbors for POIs
  const connectedEdges = edges.filter(e => e.fromId === node.id || e.toId === node.id);
  for (const e of connectedEdges) {
    const neighborId = e.fromId === node.id ? e.toId : e.fromId;
    const neighbor = nodes.find(n => n.id === neighborId);
    if (neighbor && neighbor.role === "poi" && neighbor.name) {
      return neighbor.name;
    }
  }

  // Check for 4-way junction
  const nonMarkerNeighbors = connectedEdges.filter(e => {
    const neighborId = e.fromId === node.id ? e.toId : e.fromId;
    const neighbor = nodes.find(n => n.id === neighborId);
    return neighbor && neighbor.role !== "poi";
  });

  if (nonMarkerNeighbors.length >= 4) {
    return "junction";
  }

  if (node.role === "connector" || node.role === "entry") {
    return node.role;
  }

  return null;
}

export function generateDirections(
  path: string[],
  nodes: NavNode[],
  edges: NavEdge[],
  floors: { id: string; level: number; label: string }[]
): DirectionStep[] {
  if (path.length === 0) return [];

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const floorMap = new Map(floors.map((f) => [f.id, f]));
  const steps: DirectionStep[] = [];

  const startNode = nodeMap.get(path[0])!;
  const startFloor = floorMap.get(startNode.floorId);
  
  let currentStep: DirectionStep = {
    verb: "start",
    text: `Start at ${startNode.name || "your location"}${startFloor ? ` on ${floorName(startFloor.level)}` : ""}`,
    nodeId: path[0],
    floorLabel: startFloor?.label,
    distance_meters: 0,
    time: 0,
  };
  steps.push(currentStep);

  let prevBearing: number | null = null;

  for (let i = 0; i < path.length - 1; i++) {
    const cur  = nodeMap.get(path[i])!;
    const next = nodeMap.get(path[i + 1])!;

    const edge = edges.find(
      (e) =>
        (e.fromId === path[i] && e.toId === path[i + 1]) ||
        (e.toId === path[i] && e.fromId === path[i + 1])
    );

    const dist = edge?.distance_meters || 0;
    const time = edge?.travel_time_seconds || 0;

    const curFloor  = floorMap.get(cur.floorId);
    const nextFloor = floorMap.get(next.floorId);
    const floorChange = cur.floorId !== next.floorId;

    if (floorChange) {
      const goingUp = (nextFloor?.level ?? 0) > (curFloor?.level ?? 0);
      const edgeType = edge?.type ?? "walk";
      let verb: DirectionVerb;
      if (edgeType === "elevator")  verb = goingUp ? "take-elevator-up"  : "take-elevator-down";
      else                          verb = goingUp ? "take-stairs-up"    : "take-stairs-down";

      const actionMap: Record<string, string> = { elevator: "Take the elevator", stairs: "Take the stairs" };
      const action = actionMap[edgeType] ?? "Take the stairs";
      const dir    = goingUp ? "up" : "down";
      
      currentStep = {
        verb,
        text: `${action} ${dir} to ${nextFloor ? floorName(nextFloor.level) : "next floor"}`,
        distance_meters: dist,
        time: time,
        nodeId: path[i + 1],
        floorLabel: nextFloor?.label,
      };
      steps.push(currentStep);
      prevBearing = null; // reset after floor change
      continue;
    }

    // horizontal movement
    const b = bearing(cur.position, next.position);

    if (prevBearing === null) {
      // First horizontal segment after start or floor change
      const cardinals = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
      const idx = Math.round(((b % 360) + 360) % 360 / 45) % 8;
      
      const landmark = getLandmark(next, nodes, edges);
      let targetText = "straight";
      if (landmark === "junction") targetText = "towards the junction";
      else if (landmark === "connector") targetText = "towards the stairs/elevator";
      else if (landmark === "entry") targetText = "towards the entrance/exit";
      else if (landmark) targetText = `towards ${landmark}`;

      currentStep = {
        verb: "straight",
        text: `Head ${cardinals[idx]} ${targetText}`,
        distance_meters: dist,
        time: time,
        nodeId: path[i + 1],
        floorLabel: nextFloor?.label,
      };
      steps.push(currentStep);
    } else {
      const diff = angleDiff(prevBearing, b);
      const verb = turnVerb(diff);
      
      if (verb === "straight") {
        // Collapse straight segment into current step
        currentStep.distance_meters = (currentStep.distance_meters || 0) + dist;
        currentStep.time = (currentStep.time || 0) + time;
        // Optionally update the landmark if we pass by a POI while going straight
        const landmark = getLandmark(next, nodes, edges);
        if (landmark && landmark !== "junction" && landmark !== "connector" && landmark !== "entry") {
          currentStep.text = currentStep.text.split(", passing")[0] + `, passing ${landmark}`;
        }
      } else {
        // We have a turn
        const verbText: Record<DirectionVerb, string> = {
          "straight":     "Continue straight",
          "turn-left":    "Turn left",
          "turn-right":   "Turn right",
          "slight-left":  "Bear left",
          "slight-right": "Bear right",
          "u-turn":       "Turn around",
          "start":        "Start",
          "arrive":       "Arrive",
          "take-elevator-up":   "Take elevator up",
          "take-elevator-down": "Take elevator down",
          "take-stairs-up":     "Take stairs up",
          "take-stairs-down":   "Take stairs down",
        };

        const landmark = getLandmark(cur, nodes, edges); // landmark at the turn node
        let contextText = "";
        if (landmark === "junction") contextText = " at the junction";
        else if (landmark === "connector") contextText = " at the stairs/elevator";
        else if (landmark === "entry") contextText = " at the entrance/exit";
        else if (landmark) contextText = ` at ${landmark}`;

        currentStep = {
          verb,
          text: `${verbText[verb]}${contextText}`,
          distance_meters: dist,
          time: time,
          nodeId: path[i + 1],
          floorLabel: nextFloor?.label,
        };
        steps.push(currentStep);
      }
    }

    prevBearing = b;
  }

  // Update text with final distances for straight steps
  for (const step of steps) {
    if (step.distance_meters && step.verb !== "arrive") {
      step.text += ` (${Math.round(step.distance_meters)} m)`;
    }
  }

  const endNode  = nodeMap.get(path[path.length - 1])!;
  const endFloor = floorMap.get(endNode.floorId);
  steps.push({
    verb: "arrive",
    text: `Arrive at ${endNode.name || "destination"}${endFloor ? ` on ${floorName(endFloor.level)}` : ""}`,
    nodeId: path[path.length - 1],
    floorLabel: endFloor?.label,
  });

  return steps;
}
