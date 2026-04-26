"use client";
import { EditorMode } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

function floorName(level: number) {
  if (level === 0) return "Ground Floor";
  if (level > 0)  return `Floor ${level}`;
  return `Basement ${Math.abs(level)}`;
}

const FLOOR_COLORS = [
  "bg-[#e8f0fe] text-[#1a73e8] border-[#c5d9f7]",
  "bg-[#fce8e6] text-[#c5221f] border-[#f5c6c4]",
  "bg-[#e6f4ea] text-[#137333] border-[#b7dfbf]",
  "bg-[#fef7e0] text-[#b06000] border-[#f8dda0]",
  "bg-[#f3e8fd] text-[#7b1fa2] border-[#ddb8f5]",
];
function floorColor(level: number) {
  return FLOOR_COLORS[Math.abs(level) % FLOOR_COLORS.length];
}

const TOOL_SECTIONS = [
  {
    title: "Draw",
    items: [
      {
        mode: "drawPolygon" as EditorMode,
        label: "Polygon",
        desc: "Click points, dbl-click finish",
        icon: (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12,2 22,18 2,18" />
          </svg>
        ),
        activeColor: "bg-blue-50 border-blue-300 text-blue-800",
        idleColor: "bg-gray-50 border-gray-200 text-gray-600 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700",
      },
      {
        mode: "drawLine" as EditorMode,
        label: "Line / Wall",
        desc: "Click points, dbl-click finish",
        icon: (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="3" y1="21" x2="21" y2="3" />
          </svg>
        ),
        activeColor: "bg-gray-100 border-gray-400 text-gray-800",
        idleColor: "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100 hover:border-gray-300",
      },
    ],
  },
  {
    title: "Place",
    items: [
      {
        mode: "placeMarker" as EditorMode,
        label: "Marker / POI",
        desc: "Click to place icon",
        icon: (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
        ),
        activeColor: "bg-orange-50 border-orange-300 text-orange-800",
        idleColor: "bg-gray-50 border-gray-200 text-gray-600 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-700",
      },
      {
        mode: "placeStaircase" as EditorMode,
        label: "Staircase",
        desc: "Click to place + connect floors",
        icon: (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="2,20 8,20 8,14 14,14 14,8 20,8 20,2" />
          </svg>
        ),
        activeColor: "bg-green-50 border-green-300 text-green-800",
        idleColor: "bg-gray-50 border-gray-200 text-gray-600 hover:bg-green-50 hover:border-green-200 hover:text-green-700",
      },
      {
        mode: "placeElevator" as EditorMode,
        label: "Elevator",
        desc: "Click to place + connect floors",
        icon: (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <polyline points="8,12 12,8 16,12"/>
            <polyline points="8,16 12,20 16,16"/>
          </svg>
        ),
        activeColor: "bg-sky-50 border-sky-300 text-sky-800",
        idleColor: "bg-gray-50 border-gray-200 text-gray-600 hover:bg-sky-50 hover:border-sky-200 hover:text-sky-700",
      },
    ],
  },
  {
    title: "Navigation",
    items: [
      {
        mode: "addNode" as EditorMode,
        label: "Add Node",
        desc: "Click on map",
        icon: (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2"/>
          </svg>
        ),
        activeColor: "bg-[#e8f0fe] border-[#c5d9f7] text-[#1a73e8]",
        idleColor: "bg-gray-50 border-gray-200 text-gray-600 hover:bg-[#e8f0fe] hover:border-[#c5d9f7] hover:text-[#1a73e8]",
      },
      {
        mode: "addEdge" as EditorMode,
        label: "Add Edge",
        desc: "Click 2 nodes to connect",
        icon: (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="4" y1="12" x2="20" y2="12"/><circle cx="4" cy="12" r="2" fill="currentColor"/><circle cx="20" cy="12" r="2" fill="currentColor"/>
          </svg>
        ),
        activeColor: "bg-[#fef7e0] border-[#fde68a] text-[#b06000]",
        idleColor: "bg-gray-50 border-gray-200 text-gray-600 hover:bg-[#fef7e0] hover:border-[#fde68a] hover:text-[#b06000]",
      },
    ],
  },
];

export default function Sidebar({
  mode, onModeChange,
}: {
  mode: EditorMode;
  onModeChange: (m: EditorMode) => void;
}) {
  const { floors, activeFloorId, objects, navNodes, navEdges,
    setActiveFloor, addFloorAbove, addFloorBelow, deleteFloor } = useEditorStore();

  const sorted = [...floors].sort((a, b) => b.level - a.level);

  const toggle = (m: EditorMode) => onModeChange(mode === m ? "select" : m);

  return (
    <aside className="w-52 shrink-0 flex flex-col bg-white border-r border-gray-200 select-none overflow-hidden shadow-sm">
      {/* ── Map Settings ── */}
      <div className="p-3 border-b border-gray-100 bg-gray-50/50">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400 mb-2 px-1">Map Settings</p>
        <div className="px-1">
          <div className="flex justify-between items-center mb-1">
            <label className="text-[10px] font-medium text-gray-600">Rotation</label>
            <span className="text-[10px] font-bold text-blue-600">{useEditorStore((s) => s.mapRotation)}°</span>
          </div>
          <input 
            type="range" min="0" max="360" step="5"
            value={useEditorStore((s) => s.mapRotation)}
            onChange={(e) => useEditorStore.getState().setMapRotation(parseInt(e.target.value))}
            className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <button 
            onClick={() => useEditorStore.getState().setMapRotation(0)}
            className="mt-1.5 text-[9px] text-gray-400 hover:text-blue-600 transition-colors">
            Reset Rotation
          </button>
        </div>
      </div>

      {/* ── Tool sections ── */}
      <div className="flex flex-col gap-0 overflow-y-auto flex-1 min-h-0 p-3 gap-3">
        {TOOL_SECTIONS.map((section) => (
          <div key={section.title} className="flex flex-col gap-1">
            <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400 px-1">{section.title}</p>
            {section.items.map((item) => {
              const isActive = mode === item.mode;
              return (
                <button key={item.mode} onClick={() => toggle(item.mode)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-150 text-left
                    ${isActive ? item.activeColor : item.idleColor}`}>
                  <span className="shrink-0">{item.icon}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight truncate">{item.label}</p>
                    <p className="text-[9px] text-gray-400 leading-tight truncate">{item.desc}</p>
                  </div>
                  {isActive && <span className="ml-auto text-[9px] font-bold shrink-0 opacity-60">ON</span>}
                </button>
              );
            })}
          </div>
        ))}

        {/* Stats */}
        <div className="flex justify-between text-[9px] text-gray-400 px-1 pt-1 border-t border-gray-100">
          <span>{navNodes.filter((n) => n.floorId === activeFloorId).length} nodes</span>
          <span>{objects.filter((o) => o.floorId === activeFloorId).length} objects</span>
          <span>{navEdges.length} edges</span>
        </div>
      </div>

      <div className="border-t border-gray-100" />

      {/* ── Floors panel ── */}
      <div className="flex flex-col p-3 pt-2 gap-1 max-h-60 min-h-0">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400 mb-1 px-1">Floors</p>

        <button onClick={addFloorAbove}
          className="flex items-center justify-center gap-1 w-full py-1.5 rounded-lg text-[10px] font-medium bg-gray-50 border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-all active:scale-95">
          + Add floor above
        </button>

        <div className="flex flex-col gap-0.5 overflow-y-auto min-h-0">
          {sorted.map((floor) => {
            const isActive = floor.id === activeFloorId;
            const count    = objects.filter((o) => o.floorId === floor.id).length;
            const colors   = floorColor(floor.level);
            const canDel   = floors.length > 1;
            return (
              <div key={floor.id} onClick={() => setActiveFloor(floor.id)}
                className={`group flex items-center gap-1.5 w-full px-2 py-1.5 rounded-lg cursor-pointer
                  transition-all duration-150 border
                  ${isActive ? colors : "border-transparent hover:bg-gray-50 hover:border-gray-200"}`}>
                <span className={`w-5 h-5 rounded flex items-center justify-center text-[9px] font-bold shrink-0 ${colors}`}>
                  {floor.level}
                </span>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className={`text-[10px] font-medium truncate leading-tight ${isActive ? "text-gray-800" : "text-gray-500"}`}>
                    {floor.label}
                  </span>
                  <span className="text-[9px] text-gray-400 leading-tight">{count} obj</span>
                </div>
                <button onClick={(e) => { e.stopPropagation(); if (canDel) deleteFloor(floor.id); }}
                  disabled={!canDel}
                  className={`opacity-0 group-hover:opacity-100 w-4 h-4 flex items-center justify-center rounded text-[10px] transition-opacity
                    ${canDel ? "hover:bg-red-100 text-gray-400 hover:text-red-500" : "text-gray-200 cursor-not-allowed"}`}>
                  ×
                </button>
              </div>
            );
          })}
        </div>

        <button onClick={addFloorBelow}
          className="flex items-center justify-center gap-1 w-full py-1.5 rounded-lg text-[10px] font-medium bg-gray-50 border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-all active:scale-95">
          + Add floor below
        </button>
      </div>
    </aside>
  );
}
