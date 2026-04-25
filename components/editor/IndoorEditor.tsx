"use client";
import { useCallback, useEffect, useState } from "react";
import { EditorMode, ObjectType } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import FloorScene from "./FloorScene";
import NavInfoModal, { NavModalTarget } from "./NavInfoModal";

export default function IndoorEditor() {
  const [draggingType, setDraggingType] = useState<ObjectType | null>(null);
  const [mode, setMode]                   = useState<EditorMode>("select");
  const [pendingNodeId, setPendingNodeId] = useState<string | null>(null);
  const [modalTarget, setModalTarget]     = useState<NavModalTarget>(null);

  const { deleteSelected, rotateObject, selectedId, loadSeed, addNavEdge } = useEditorStore();

  useEffect(() => { loadSeed(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset pending when leaving edge mode
  useEffect(() => {
    if (mode !== "addEdge") setPendingNodeId(null);
  }, [mode]);

  const handleNodeClick = useCallback((id: string) => {
    if (mode === "select") {
      setModalTarget({ kind: "node", id });
      return;
    }
    if (mode === "addEdge") {
      if (!pendingNodeId) {
        setPendingNodeId(id);
      } else {
        if (pendingNodeId !== id) addNavEdge(pendingNodeId, id);
        setPendingNodeId(null);
      }
    }
  }, [mode, pendingNodeId, addNavEdge]);

  const handleEdgeClick = useCallback((id: string) => {
    if (mode === "select") setModalTarget({ kind: "edge", id });
  }, [mode]);

  const handleObjectClick = useCallback((obj: import("@/types/editor").EditorObject) => {
    if (mode !== "select") return;
    if (obj.type === "elevator" || obj.type === "staircase" || obj.type === "escalator") {
      setModalTarget({
        kind: "vertical",
        objectType: obj.type as "elevator" | "staircase" | "escalator",
        xz: [obj.position[0], obj.position[2]],
        currentFloorId: obj.floorId,
      });
    }
  }, [mode]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape")                          { setMode("select"); setPendingNodeId(null); }
      if (e.key === "Delete" || e.key === "Backspace") { deleteSelected(); }
      if ((e.key === "r" || e.key === "R") && selectedId) { rotateObject(selectedId, Math.PI / 4); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [deleteSelected, rotateObject, selectedId]);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); }, []);
  const handleDrop     = useCallback((e: React.DragEvent) => { e.preventDefault(); }, []);

  const modeLabel: Record<EditorMode, string> = {
    select:  "",
    addNode: "Click anywhere on the floor to place a node",
    addEdge: pendingNodeId ? "Now click a second node to connect" : "Click a node to start an edge",
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#e8e0d0] text-gray-800 overflow-hidden">
      <Topbar onDelete={deleteSelected} onRotate={() => selectedId && rotateObject(selectedId, Math.PI / 4)} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar onDragStart={(t) => { setMode("select"); setDraggingType(t); }} mode={mode} onModeChange={setMode} />

        <div
          className="relative flex-1"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onDragLeave={() => setDraggingType(null)}
        >
          <FloorScene
            draggingType={draggingType}
            onDropComplete={() => setDraggingType(null)}
            mode={mode}
            pendingNodeId={pendingNodeId}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onNodePlaced={(id) => setModalTarget({ kind: "node", id })}
            onObjectClick={handleObjectClick}
          />

          {draggingType && (
            <div className="pointer-events-none absolute inset-0 border-2 border-dashed border-gray-400/40 flex items-center justify-center">
              <span className="text-gray-600 text-sm font-medium bg-white/80 px-4 py-2 rounded-xl backdrop-blur-sm shadow-sm">
                Drop to place
              </span>
            </div>
          )}

          {/* Mode hint banner */}
          {mode !== "select" && (
            <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2
              bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl px-4 py-2 shadow-md
              text-xs text-gray-700 flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${mode === "addNode" ? "bg-[#4285f4]" : "bg-[#f9ab00]"}`} />
              {modeLabel[mode]}
              <span className="text-gray-400 ml-1">· Esc to cancel</span>
            </div>
          )}

          <div className="absolute bottom-4 right-4 text-[10px] text-gray-400 text-right leading-5 pointer-events-none bg-white/80 rounded-xl px-3 py-2 shadow-sm border border-gray-200">
            <p>🖱 Left drag — rotate view</p>
            <p>🖱 Right drag — pan</p>
            <p>🖱 Scroll — zoom</p>
            <p>⌨ Arrows — pan camera</p>
            <p>⌨ R — rotate selected 45°</p>
            <p>⌨ Delete — remove selected</p>
            <p>⌨ Esc — exit mode</p>
          </div>
        </div>
      </div>

      <NavInfoModal target={modalTarget} onClose={() => setModalTarget(null)} />
    </div>
  );
}
