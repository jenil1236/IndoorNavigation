"use client";
import { EditorMode, ObjectType } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

const ITEMS: { type: ObjectType; label: string; icon: string; color: string; bg: string }[] = [
  { type: "shop",      label: "Shop",      icon: "🏪", color: "text-blue-400",   bg: "bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/20" },
  { type: "elevator",  label: "Elevator",  icon: "🛗", color: "text-green-400",  bg: "bg-green-500/10 hover:bg-green-500/20 border-green-500/20" },
  { type: "staircase", label: "Staircase", icon: "🪜", color: "text-orange-400", bg: "bg-orange-500/10 hover:bg-orange-500/20 border-orange-500/20" },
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

  // floors are already sorted highest→lowest from the store
  const sorted = floors;

  return (
    <aside className="w-56 shrink-0 flex flex-col bg-white/5 backdrop-blur-xl border-r border-white/10 select-none overflow-hidden">

      {/* ── Elements ── */}
      <div className="flex flex-col gap-2 p-4 pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-white/35 mb-0.5">Elements</p>
        {ITEMS.map(({ type, label, icon, color, bg }) => (
          <div
            key={type}
            draggable
            onDragStart={() => onDragStart(type)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-grab active:cursor-grabbing transition-all duration-150 ${bg} hover:scale-[1.03] active:scale-95`}
          >
            <span className="text-xl">{icon}</span>
            <div>
              <p className={`text-sm font-semibold ${color}`}>{label}</p>
              <p className="text-[10px] text-white/30">drag to place</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mx-4 border-t border-white/10" />

      {/* ── Navigation ── */}
      <div className="flex flex-col gap-2 p-4 pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-white/35 mb-0.5">Navigation</p>

        <button
          onClick={() => onModeChange(mode === "addNode" ? "select" : "addNode")}
          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-all duration-150
            ${mode === "addNode"
              ? "bg-cyan-500/20 border-cyan-400/40 text-cyan-300"
              : "bg-white/5 border-white/10 text-white/50 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:text-cyan-400"
            }`}
        >
          <span className="w-3 h-3 rounded-full bg-cyan-400 shrink-0 shadow-[0_0_6px_#22d3ee]" />
          <div>
            <p className="text-sm font-semibold leading-tight">Add Node</p>
            <p className="text-[10px] text-white/30 leading-tight">click on floor</p>
          </div>
          {mode === "addNode" && <span className="ml-auto text-[9px] text-cyan-400/70">active</span>}
        </button>

        <button
          onClick={() => onModeChange(mode === "addEdge" ? "select" : "addEdge")}
          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-all duration-150
            ${mode === "addEdge"
              ? "bg-sky-500/20 border-sky-400/40 text-sky-300"
              : "bg-white/5 border-white/10 text-white/50 hover:bg-sky-500/10 hover:border-sky-500/20 hover:text-sky-400"
            }`}
        >
          <span className="w-5 h-0.5 bg-sky-400 shrink-0 rounded-full shadow-[0_0_6px_#38bdf8]" />
          <div>
            <p className="text-sm font-semibold leading-tight">Add Edge</p>
            <p className="text-[10px] text-white/30 leading-tight">click 2 nodes</p>
          </div>
          {mode === "addEdge" && <span className="ml-auto text-[9px] text-sky-400/70">active</span>}
        </button>

        <div className="flex justify-between text-[9px] text-white/25 px-1 mt-0.5">
          <span>{navNodes.filter((n) => n.floorId === activeFloorId).length} nodes</span>
          <span>{navEdges.length} edges total</span>
        </div>
      </div>

      <div className="mx-4 border-t border-white/10" />

      {/* ── Floors ── */}
      <div className="flex flex-col flex-1 min-h-0 p-4 pt-3 gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-white/35 mb-0.5">Floors</p>

        {/* Add above */}
        <button
          onClick={addFloorAbove}
          className="flex items-center justify-center gap-1 w-full py-1.5 rounded-lg text-[11px] font-medium
            bg-white/5 border border-white/10 text-white/45
            hover:bg-white/10 hover:text-white/75 transition-all duration-150 active:scale-95"
        >
          ＋ Add floor above
        </button>

        {/* Floor list */}
        <div className="flex flex-col gap-1 overflow-y-auto flex-1 min-h-0">
          {sorted.map((floor, idx) => {
            const isActive = floor.id === activeFloorId;
            const count    = objects.filter((o) => o.floorId === floor.id).length;
            const chip     = chipColor(floor.level);
            const canUp    = idx > 0;
            const canDown  = idx < sorted.length - 1;
            const canDel   = floors.length > 1;

            return (
              <div
                key={floor.id}
                onClick={() => setActiveFloor(floor.id)}
                className={`
                  group flex items-center gap-1.5 w-full px-2 py-1.5 rounded-lg cursor-pointer
                  transition-all duration-150 border
                  ${isActive
                    ? "border-white/25 bg-white/10"
                    : "border-transparent hover:bg-white/5 hover:border-white/10"
                  }
                `}
              >
                {/* colour chip */}
                <span className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${chip}`}>
                  {floor.label}
                </span>

                {/* name + count */}
                <div className="flex flex-col min-w-0 flex-1">
                  <span className={`text-[11px] font-medium truncate leading-tight ${isActive ? "text-white" : "text-white/50"}`}>
                    {floorName(floor.level)}
                  </span>
                  <span className="text-[9px] text-white/25 leading-tight">{count} item{count !== 1 ? "s" : ""}</span>
                </div>

                {/* action buttons — always visible on active, visible on hover otherwise */}
                <div className={`flex items-center gap-0.5 shrink-0 ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition-opacity`}>
                  {/* move up */}
                  <button
                    onClick={(e) => { e.stopPropagation(); moveFloorUp(floor.id); }}
                    disabled={!canUp}
                    title="Move up"
                    className={`w-5 h-5 flex items-center justify-center rounded text-[10px]
                      ${canUp ? "hover:bg-white/15 text-white/50 hover:text-white" : "text-white/15 cursor-not-allowed"}`}
                  >▲</button>

                  {/* move down */}
                  <button
                    onClick={(e) => { e.stopPropagation(); moveFloorDown(floor.id); }}
                    disabled={!canDown}
                    title="Move down"
                    className={`w-5 h-5 flex items-center justify-center rounded text-[10px]
                      ${canDown ? "hover:bg-white/15 text-white/50 hover:text-white" : "text-white/15 cursor-not-allowed"}`}
                  >▼</button>

                  {/* delete */}
                  <button
                    onClick={(e) => { e.stopPropagation(); if (canDel) deleteFloor(floor.id); }}
                    disabled={!canDel}
                    title="Delete floor"
                    className={`w-5 h-5 flex items-center justify-center rounded text-[10px]
                      ${canDel ? "hover:bg-red-500/25 text-white/40 hover:text-red-400" : "text-white/15 cursor-not-allowed"}`}
                  >✕</button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add below */}
        <button
          onClick={addFloorBelow}
          className="flex items-center justify-center gap-1 w-full py-1.5 rounded-lg text-[11px] font-medium
            bg-white/5 border border-white/10 text-white/45
            hover:bg-white/10 hover:text-white/75 transition-all duration-150 active:scale-95"
        >
          ＋ Add floor below
        </button>
      </div>
    </aside>
  );
}
