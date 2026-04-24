"use client";
import { EditorMode, ObjectType } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

const ITEMS: { type: ObjectType; label: string; color: string; bg: string; dot: string }[] = [
  { type: "shop",      label: "Shop",      color: "text-blue-400",   bg: "bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/20",     dot: "bg-blue-400" },
  { type: "elevator",  label: "Elevator",  color: "text-green-400",  bg: "bg-green-500/10 hover:bg-green-500/20 border-green-500/20",   dot: "bg-green-400" },
  { type: "staircase", label: "Staircase", color: "text-orange-400", bg: "bg-orange-500/10 hover:bg-orange-500/20 border-orange-500/20", dot: "bg-orange-400" },
  { type: "escalator", label: "Escalator", color: "text-violet-400", bg: "bg-violet-500/10 hover:bg-violet-500/20 border-violet-500/20", dot: "bg-violet-400" },
  { type: "gate",      label: "Gate",      color: "text-red-400",    bg: "bg-red-500/10 hover:bg-red-500/20 border-red-500/20",         dot: "bg-red-400" },
];

const FLOOR_CHIP_COLORS = [
  "bg-[#c6e0b4] text-[#375623]",
  "bg-[#b8cce4] text-[#1f3864]",
  "bg-[#f8cbad] text-[#833c00]",
  "bg-[#d9d9d9] text-[#404040]",
  "bg-[#ffe699] text-[#7f6000]",
  "bg-[#e2b0ff] text-[#4b0082]",
  "bg-[#a9f5d8] text-[#0a4a30]",
  "bg-[#ffb3b3] text-[#7b0000]",
];

function chipColor(level: number) {
  const idx = level >= 0 ? level : FLOOR_CHIP_COLORS.length + level;
  return FLOOR_CHIP_COLORS[Math.abs(idx) % FLOOR_CHIP_COLORS.length];
}

function floorName(level: number) {
  if (level === 0) return "Ground floor";
  if (level > 0)  return `Floor ${level}`;
  return `Basement ${Math.abs(level)}`;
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
    <aside className="w-56 shrink-0 flex flex-col bg-[#0d0f14] border-r border-white/8 select-none overflow-hidden">

      {/* ── Elements ── */}
      <div className="flex flex-col gap-1.5 p-4 pb-3">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-white/30 mb-1">Elements</p>
        {ITEMS.map(({ type, label, color, bg, dot }) => (
          <div
            key={type}
            draggable
            onDragStart={() => onDragStart(type)}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-grab active:cursor-grabbing transition-all duration-150 ${bg} hover:scale-[1.02] active:scale-95`}
          >
            <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${dot}`} />
            <div>
              <p className={`text-xs font-semibold ${color}`}>{label}</p>
              <p className="text-[9px] text-white/25">drag to place</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mx-4 border-t border-white/8" />

      {/* ── Navigation ── */}
      <div className="flex flex-col gap-1.5 p-4 pb-3">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-white/30 mb-1">Navigation</p>

        <button
          onClick={() => onModeChange(mode === "addNode" ? "select" : "addNode")}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-150
            ${mode === "addNode"
              ? "bg-cyan-500/20 border-cyan-400/35 text-cyan-300"
              : "bg-white/4 border-white/8 text-white/45 hover:bg-cyan-500/8 hover:border-cyan-500/20 hover:text-cyan-400"}`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0" />
          <div>
            <p className="text-xs font-semibold leading-tight">Add Node</p>
            <p className="text-[9px] text-white/25 leading-tight">click on floor</p>
          </div>
          {mode === "addNode" && <span className="ml-auto text-[9px] text-cyan-400/60">on</span>}
        </button>

        <button
          onClick={() => onModeChange(mode === "addEdge" ? "select" : "addEdge")}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-150
            ${mode === "addEdge"
              ? "bg-sky-500/20 border-sky-400/35 text-sky-300"
              : "bg-white/4 border-white/8 text-white/45 hover:bg-sky-500/8 hover:border-sky-500/20 hover:text-sky-400"}`}
        >
          <span className="w-4 h-0.5 bg-sky-400 shrink-0 rounded-full" />
          <div>
            <p className="text-xs font-semibold leading-tight">Add Edge</p>
            <p className="text-[9px] text-white/25 leading-tight">click 2 nodes</p>
          </div>
          {mode === "addEdge" && <span className="ml-auto text-[9px] text-sky-400/60">on</span>}
        </button>

        <div className="flex justify-between text-[9px] text-white/20 px-1 mt-0.5">
          <span>{navNodes.filter((n) => n.floorId === activeFloorId).length} nodes on floor</span>
          <span>{navEdges.length} edges</span>
        </div>
      </div>

      <div className="mx-4 border-t border-white/8" />

      {/* ── Floors ── */}
      <div className="flex flex-col flex-1 min-h-0 p-4 pt-3 gap-1.5">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-white/30 mb-1">Floors</p>

        <button
          onClick={addFloorAbove}
          className="flex items-center justify-center gap-1 w-full py-1.5 rounded-lg text-[10px] font-medium
            bg-white/4 border border-white/8 text-white/40
            hover:bg-white/8 hover:text-white/70 transition-all active:scale-95"
        >
          + Add floor above
        </button>

        <div className="flex flex-col gap-1 overflow-y-auto flex-1 min-h-0">
          {floors.map((floor, idx) => {
            const isActive = floor.id === activeFloorId;
            const count    = objects.filter((o) => o.floorId === floor.id).length;
            const chip     = chipColor(floor.level);
            const canUp    = idx > 0;
            const canDown  = idx < floors.length - 1;
            const canDel   = floors.length > 1;

            return (
              <div
                key={floor.id}
                onClick={() => setActiveFloor(floor.id)}
                className={`group flex items-center gap-1.5 w-full px-2 py-1.5 rounded-lg cursor-pointer
                  transition-all duration-150 border
                  ${isActive ? "border-white/20 bg-white/8" : "border-transparent hover:bg-white/4 hover:border-white/8"}`}
              >
                <span className={`w-5 h-5 rounded flex items-center justify-center text-[9px] font-bold shrink-0 ${chip}`}>
                  {floor.label}
                </span>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className={`text-[10px] font-medium truncate leading-tight ${isActive ? "text-white" : "text-white/45"}`}>
                    {floorName(floor.level)}
                  </span>
                  <span className="text-[9px] text-white/20 leading-tight">{count} items</span>
                </div>
                <div className={`flex items-center gap-0.5 shrink-0 ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition-opacity`}>
                  <button onClick={(e) => { e.stopPropagation(); moveFloorUp(floor.id); }} disabled={!canUp}
                    className={`w-4 h-4 flex items-center justify-center rounded text-[9px] ${canUp ? "hover:bg-white/12 text-white/40 hover:text-white" : "text-white/12 cursor-not-allowed"}`}>
                    ▲
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); moveFloorDown(floor.id); }} disabled={!canDown}
                    className={`w-4 h-4 flex items-center justify-center rounded text-[9px] ${canDown ? "hover:bg-white/12 text-white/40 hover:text-white" : "text-white/12 cursor-not-allowed"}`}>
                    ▼
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); if (canDel) deleteFloor(floor.id); }} disabled={!canDel}
                    className={`w-4 h-4 flex items-center justify-center rounded text-[9px] ${canDel ? "hover:bg-red-500/20 text-white/30 hover:text-red-400" : "text-white/12 cursor-not-allowed"}`}>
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
            bg-white/4 border border-white/8 text-white/40
            hover:bg-white/8 hover:text-white/70 transition-all active:scale-95"
        >
          + Add floor below
        </button>
      </div>
    </aside>
  );
}
