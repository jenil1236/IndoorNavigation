"use client";
import { EditorMode, ObjectType } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

// Map-style muted colors for building types
const ITEMS: { type: ObjectType; label: string; desc: string; dot: string; bg: string; border: string; text: string }[] = [
  { type: "shop",      label: "Shop",      desc: "drag to place", dot: "#d4cfc8", bg: "bg-gray-50",   border: "border-gray-200", text: "text-gray-700" },
  { type: "elevator",  label: "Elevator",  desc: "drag to place", dot: "#b8d4b8", bg: "bg-green-50",  border: "border-green-200", text: "text-green-800" },
  { type: "staircase", label: "Staircase", desc: "drag to place", dot: "#d4c4a8", bg: "bg-amber-50",  border: "border-amber-200", text: "text-amber-800" },
  { type: "escalator", label: "Escalator", desc: "drag to place", dot: "#c4b8d4", bg: "bg-purple-50", border: "border-purple-200", text: "text-purple-800" },
  { type: "gate",      label: "Gate",      desc: "drag to place", dot: "#d4b8b8", bg: "bg-red-50",    border: "border-red-200",   text: "text-red-800" },
];

function floorName(level: number) {
  if (level === 0) return "Ground floor";
  if (level > 0)  return `Floor ${level}`;
  return `Basement ${Math.abs(level)}`;
}

function floorBadge(level: number): string {
  if (level === 0) return "G";
  if (level < 0)  return `B${Math.abs(level)}`;
  return `${level}`;
}

// Subtle floor level colors — like map floor indicators
const FLOOR_BADGE_COLORS = [
  "bg-[#e8f0fe] text-[#1a73e8]",   // G — blue
  "bg-[#fce8e6] text-[#c5221f]",   // 1 — red
  "bg-[#e6f4ea] text-[#137333]",   // 2 — green
  "bg-[#fef7e0] text-[#b06000]",   // 3 — yellow
  "bg-[#f3e8fd] text-[#7b1fa2]",   // 4 — purple
];
function badgeColor(level: number) {
  const idx = Math.abs(level) % FLOOR_BADGE_COLORS.length;
  return FLOOR_BADGE_COLORS[idx];
}

export default function Sidebar({
  onDragStart,
  mode,
  onModeChange,
}: {
  onDragStart: (type: ObjectType) => void;
  mode: EditorMode;
  onModeChange: (m: EditorMode) => void;
}) {
  const {
    floors, activeFloorId, objects, navNodes, navEdges,
    setActiveFloor, addFloorAbove, addFloorBelow,
    deleteFloor, moveFloorUp, moveFloorDown,
  } = useEditorStore();

  return (
    <aside className="w-56 shrink-0 flex flex-col bg-white border-r border-gray-200 select-none overflow-hidden shadow-sm">

      {/* ── Elements ── */}
      <div className="flex flex-col gap-1 p-3 pb-2">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400 mb-1 px-1">Elements</p>
        {ITEMS.map(({ type, label, desc, dot, bg, border, text }) => (
          <div
            key={type}
            draggable
            onDragStart={() => onDragStart(type)}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-grab active:cursor-grabbing
              transition-all duration-150 ${bg} ${border} hover:shadow-sm hover:scale-[1.01] active:scale-95`}
          >
            <span className="w-3 h-3 rounded-sm shrink-0 border border-black/10" style={{ background: dot }} />
            <div>
              <p className={`text-xs font-semibold ${text}`}>{label}</p>
              <p className="text-[9px] text-gray-400">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mx-3 border-t border-gray-100" />

      {/* ── Navigation ── */}
      <div className="flex flex-col gap-1 p-3 pb-2">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400 mb-1 px-1">Navigation</p>

        <button
          onClick={() => onModeChange(mode === "addNode" ? "select" : "addNode")}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-150
            ${mode === "addNode"
              ? "bg-[#e8f0fe] border-[#c5d9f7] text-[#1a73e8]"
              : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-blue-50 hover:border-blue-200 hover:text-[#1a73e8]"}`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#4285f4] shrink-0" />
          <div>
            <p className="text-xs font-semibold leading-tight">Add Node</p>
            <p className="text-[9px] text-gray-400 leading-tight">click on floor</p>
          </div>
          {mode === "addNode" && <span className="ml-auto text-[9px] text-[#1a73e8] font-semibold">ON</span>}
        </button>

        <button
          onClick={() => onModeChange(mode === "addEdge" ? "select" : "addEdge")}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-150
            ${mode === "addEdge"
              ? "bg-[#fef7e0] border-[#fde68a] text-[#b06000]"
              : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-amber-50 hover:border-amber-200 hover:text-[#b06000]"}`}
        >
          <span className="w-4 h-0.5 bg-[#4285f4] shrink-0 rounded-full" />
          <div>
            <p className="text-xs font-semibold leading-tight">Add Edge</p>
            <p className="text-[9px] text-gray-400 leading-tight">click 2 nodes</p>
          </div>
          {mode === "addEdge" && <span className="ml-auto text-[9px] text-[#b06000] font-semibold">ON</span>}
        </button>

        <div className="flex justify-between text-[9px] text-gray-400 px-1 mt-0.5">
          <span>{navNodes.filter((n) => n.floorId === activeFloorId).length} nodes on floor</span>
          <span>{navEdges.length} edges</span>
        </div>
      </div>

      <div className="mx-3 border-t border-gray-100" />

      {/* ── Floors ── */}
      <div className="flex flex-col flex-1 min-h-0 p-3 pt-2 gap-1">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400 mb-1 px-1">Floors</p>

        <button
          onClick={addFloorAbove}
          className="flex items-center justify-center gap-1 w-full py-1.5 rounded-lg text-[10px] font-medium
            bg-gray-50 border border-gray-200 text-gray-500
            hover:bg-gray-100 hover:text-gray-700 transition-all active:scale-95"
        >
          + Add floor above
        </button>

        <div className="flex flex-col gap-0.5 overflow-y-auto flex-1 min-h-0">
          {floors.map((floor, idx) => {
            const isActive = floor.id === activeFloorId;
            const count    = objects.filter((o) => o.floorId === floor.id).length;
            const badge    = badgeColor(floor.level);
            const canUp    = idx > 0;
            const canDown  = idx < floors.length - 1;
            const canDel   = floors.length > 1;

            return (
              <div
                key={floor.id}
                onClick={() => setActiveFloor(floor.id)}
                className={`group flex items-center gap-1.5 w-full px-2 py-1.5 rounded-lg cursor-pointer
                  transition-all duration-150 border
                  ${isActive
                    ? "border-[#c5d9f7] bg-[#e8f0fe]"
                    : "border-transparent hover:bg-gray-50 hover:border-gray-200"}`}
              >
                <span className={`w-5 h-5 rounded flex items-center justify-center text-[9px] font-bold shrink-0 ${badge}`}>
                  {floorBadge(floor.level)}
                </span>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className={`text-[10px] font-medium truncate leading-tight ${isActive ? "text-[#1a73e8]" : "text-gray-600"}`}>
                    {floorName(floor.level)}
                  </span>
                  <span className="text-[9px] text-gray-400 leading-tight">{count} items</span>
                </div>
                <div className={`flex items-center gap-0.5 shrink-0 ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition-opacity`}>
                  <button onClick={(e) => { e.stopPropagation(); moveFloorUp(floor.id); }} disabled={!canUp}
                    className={`w-4 h-4 flex items-center justify-center rounded text-[9px] ${canUp ? "hover:bg-gray-200 text-gray-500 hover:text-gray-800" : "text-gray-200 cursor-not-allowed"}`}>
                    ▲
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); moveFloorDown(floor.id); }} disabled={!canDown}
                    className={`w-4 h-4 flex items-center justify-center rounded text-[9px] ${canDown ? "hover:bg-gray-200 text-gray-500 hover:text-gray-800" : "text-gray-200 cursor-not-allowed"}`}>
                    ▼
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); if (canDel) deleteFloor(floor.id); }} disabled={!canDel}
                    className={`w-4 h-4 flex items-center justify-center rounded text-[9px] ${canDel ? "hover:bg-red-100 text-gray-400 hover:text-red-500" : "text-gray-200 cursor-not-allowed"}`}>
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={addFloorBelow}
          className="flex items-center justify-center gap-1 w-full py-1.5 rounded-lg text-[10px] font-medium
            bg-gray-50 border border-gray-200 text-gray-500
            hover:bg-gray-100 hover:text-gray-700 transition-all active:scale-95"
        >
          + Add floor below
        </button>
      </div>
    </aside>
  );
}
