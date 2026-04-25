"use client";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { EditorMode, EditorObject } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import NavInfoModal, { NavModalTarget } from "./NavInfoModal";

const LeafletEditorMap = dynamic(() => import("./LeafletEditorMap"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-[#f5f1ea]">
      <div className="flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-xs font-medium">Loading map…</p>
      </div>
    </div>
  ),
});

export default function IndoorEditor() {
  const [mode, setMode]               = useState<EditorMode>("select");
  const [pendingNodeId, setPending]   = useState<string | null>(null);
  const [drawPoints, setDrawPoints]   = useState<[number, number][]>([]);
  const [modalTarget, setModalTarget] = useState<NavModalTarget>(null);
  const [isMounted, setIsMounted]     = useState(false);

  const {
    deleteSelected, selectedId, loadSeed, addNavEdge,
    addPolygon, addLine, addMarker, addVertical, activeFloorId,
  } = useEditorStore();

  useEffect(() => {
    setIsMounted(true);
    loadSeed();
  }, []); // eslint-disable-line

  // Reset pending node when leaving edge mode
  useEffect(() => { if (mode !== "addEdge") setPending(null); }, [mode]);
  // Clear draw points when leaving draw modes
  useEffect(() => {
    if (mode !== "drawPolygon" && mode !== "drawLine") setDrawPoints([]);
  }, [mode]);

  /* ── Node click (select or edge connect) ── */
  const handleNodeClick = useCallback((id: string) => {
    if (mode === "select") { setModalTarget({ kind: "node", id }); return; }
    if (mode === "addEdge") {
      if (!pendingNodeId) { setPending(id); }
      else { if (pendingNodeId !== id) addNavEdge(pendingNodeId, id); setPending(null); }
    }
  }, [mode, pendingNodeId, addNavEdge]);

  const handleEdgeClick = useCallback((id: string) => {
    if (mode === "select") setModalTarget({ kind: "edge", id });
  }, [mode]);

  const handleObjectClick = useCallback((obj: EditorObject) => {
    if (mode !== "select") return;
    if (obj.type === "elevator" || obj.type === "staircase") {
      const pos = obj.position_absolute || [0, 0, 0];
      setModalTarget({ kind: "vertical", objectType: obj.type, xz: [pos[0], pos[2]], currentFloorId: obj.floorId });
    } else if (obj.type === "polygon" && obj.poi_node_id) {
      // Polygon is linked to a POI node — open the node modal
      setModalTarget({ kind: "node", id: obj.poi_node_id });
    } else {
      setModalTarget({ kind: "object", id: obj.id });
    }
  }, [mode]);

  /* ── Map click: handle all draw/place modes ── */
  const handleMapClick = useCallback((x: number, z: number) => {
    if (mode === "drawPolygon" || mode === "drawLine") {
      setDrawPoints((pts) => [...pts, [x, z]]);
      return;
    }
    if (mode === "placeMarker") {
      const id = addMarker([x, 0, z]);
      setModalTarget({ kind: "node", id });
      setMode("select");
      return;
    }
    if (mode === "placeStaircase") {
      const id = addVertical("staircase", [x, 0, z]);
      setModalTarget({ kind: "vertical", objectType: "staircase", xz: [x, z], currentFloorId: activeFloorId });
      // open object modal too after vertical modal closes — handled by closing vertical
      void id; // id available for future use
      setMode("select");
      return;
    }
    if (mode === "placeElevator") {
      addVertical("elevator", [x, 0, z]);
      setModalTarget({ kind: "vertical", objectType: "elevator", xz: [x, z], currentFloorId: activeFloorId });
      setMode("select");
      return;
    }
  }, [mode, addMarker, addVertical, activeFloorId]);

  /* ── Double-click: finish drawing ── */
  const handleMapDblClick = useCallback((x: number, z: number) => {
    if (mode === "drawPolygon") {
      const pts: [number, number][] = [...drawPoints, [x, z]];
      if (pts.length >= 3) {
        const nodeId = addPolygon(pts);
        setDrawPoints([]);
        setMode("select");
        setModalTarget({ kind: "node", id: nodeId });
      }
    } else if (mode === "drawLine") {
      const pts: [number, number][] = [...drawPoints, [x, z]];
      if (pts.length >= 2) {
        const id = addLine(pts);
        setDrawPoints([]);
        setMode("select");
        setModalTarget({ kind: "object", id });
      }
    }
  }, [mode, drawPoints, addPolygon, addLine]);

  /* ── Keyboard shortcuts ── */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setMode("select"); setPending(null); setDrawPoints([]); }
      if ((e.key === "Delete" || e.key === "Backspace") && !modalTarget) { deleteSelected(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [deleteSelected, modalTarget]);

  const modeHints: Partial<Record<EditorMode, string>> = {
    addNode:        "Click anywhere to place a node",
    addEdge:        pendingNodeId ? "Now click a second node to connect" : "Click a node to start an edge",
    drawPolygon:    `Click to add points (${drawPoints.length} so far) — double-click to finish`,
    drawLine:       `Click to add points (${drawPoints.length} so far) — double-click to finish`,
    placeMarker:    "Click on the map to place a marker",
    placeStaircase: "Click on the map to place a staircase",
    placeElevator:  "Click on the map to place an elevator",
  };

  if (!isMounted) return null;

  return (
    <div className="flex flex-col h-screen w-screen bg-[#f5f1ea] text-gray-800 overflow-hidden">
      <Topbar onDelete={deleteSelected} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar mode={mode} onModeChange={setMode} />

        <div className="relative flex-1 overflow-hidden">
          <LeafletEditorMap
            mode={mode}
            pendingNodeId={pendingNodeId}
            drawPoints={drawPoints}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onNodePlaced={(id) => setModalTarget({ kind: "node", id })}
            onObjectClick={handleObjectClick}
            onMapClick={handleMapClick}
            onMapDblClick={handleMapDblClick}
          />

          {/* Mode hint banner */}
          {mode !== "select" && (
            <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-white/95 backdrop-blur-sm border border-gray-200 rounded-xl px-4 py-2 shadow-md text-xs text-gray-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              {modeHints[mode] ?? mode}
              <span className="text-gray-400 ml-1">· Esc to cancel</span>
            </div>
          )}

          {/* Controls hint */}
          <div className="absolute bottom-4 right-4 z-[1000] text-[10px] text-gray-400 text-right leading-5 pointer-events-none bg-white/90 rounded-xl px-3 py-2 shadow-sm border border-gray-200">
            <p>Scroll — zoom</p>
            <p>Drag — pan</p>
            <p>Delete — remove selected</p>
            <p>Esc — exit mode</p>
          </div>
        </div>
      </div>

      <NavInfoModal target={modalTarget} onClose={() => setModalTarget(null)} />
    </div>
  );
}
