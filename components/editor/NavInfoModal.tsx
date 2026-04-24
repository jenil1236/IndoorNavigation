"use client";
import { useEffect, useRef, useState } from "react";
import { EdgeType, NavEdge, NavNode, NodeCategory, NodeRole } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

const CATEGORIES: { value: NodeCategory; label: string }[] = [
  { value: "shop",      label: "Shop"      },
  { value: "food",      label: "Food"      },
  { value: "restroom",  label: "Restroom"  },
  { value: "elevator",  label: "Elevator"  },
  { value: "staircase", label: "Staircase" },
  { value: "escalator", label: "Escalator" },
  { value: "gate",      label: "Gate"      },
  { value: "entrance",  label: "Entrance"  },
  { value: "exit",      label: "Exit"      },
  { value: "security",  label: "Security"  },
  { value: "info",      label: "Info"      },
  { value: "other",     label: "Other"     },
];

const ROLES: { value: NodeRole; label: string; desc: string }[] = [
  { value: "junction",   label: "Junction",   desc: "Corridor intersection" },
  { value: "entry",      label: "Entry",      desc: "Entrance or exit point" },
  { value: "connector",  label: "Connector",  desc: "Stairs / elevator / escalator" },
  { value: "poi",        label: "POI",        desc: "Point of interest" },
];

const EDGE_TYPES: { value: EdgeType; label: string }[] = [
  { value: "walk",      label: "Walk"      },
  { value: "stairs",    label: "Stairs"    },
  { value: "elevator",  label: "Elevator"  },
  { value: "escalator", label: "Escalator" },
];

// ── Node modal ────────────────────────────────────────────────────────────────
function NodeModal({ node, onClose }: { node: NavNode; onClose: () => void }) {
  const { updateNavNode, deleteNavNode } = useEditorStore();
  const [name, setName]           = useState(node.name);
  const [role, setRole]           = useState<NodeRole>(node.role);
  const [category, setCategory]   = useState<NodeCategory>(node.category);
  const [description, setDesc]    = useState(node.description ?? "");
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => { nameRef.current?.focus(); }, []);

  const save = () => {
    updateNavNode(node.id, { name: name.trim(), role, category, description: description.trim() });
    onClose();
  };

  return (
    <ModalShell title="Node Properties" onClose={onClose}>
      <Field label="ID">
        <p className="text-[10px] font-mono text-white/25 truncate">{node.id}</p>
      </Field>

      <Field label="Name *">
        <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Nike Store, Food Court, Gate A"
          className="input" />
      </Field>

      <Field label="Role">
        <div className="grid grid-cols-2 gap-1">
          {ROLES.map((r) => (
            <button key={r.value} onClick={() => setRole(r.value)}
              className={`px-2 py-1.5 rounded-lg text-[11px] border text-left transition-all
                ${role === r.value ? "bg-cyan-500/20 border-cyan-400/35 text-cyan-300" : "bg-white/4 border-white/8 text-white/40 hover:bg-white/8"}`}>
              <p className="font-semibold">{r.label}</p>
              <p className="text-[9px] opacity-60">{r.desc}</p>
            </button>
          ))}
        </div>
      </Field>

      <Field label="Category">
        <div className="grid grid-cols-3 gap-1">
          {CATEGORIES.map((c) => (
            <button key={c.value} onClick={() => setCategory(c.value)}
              className={`px-2 py-1.5 rounded-lg text-[11px] border transition-all
                ${category === c.value ? "bg-cyan-500/20 border-cyan-400/35 text-cyan-300" : "bg-white/4 border-white/8 text-white/40 hover:bg-white/8"}`}>
              {c.label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Description">
        <textarea value={description} onChange={(e) => setDesc(e.target.value)} rows={2}
          placeholder="Optional details about this location"
          className="input resize-none" />
      </Field>

      <div className="flex items-center gap-2 pt-1">
        <button onClick={() => { deleteNavNode(node.id); onClose(); }}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/12 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all">
          Delete node
        </button>
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs text-white/35 hover:text-white/60 transition">Cancel</button>
        <button onClick={save} disabled={!name.trim()}
          className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/20 border border-cyan-400/25 text-cyan-300 hover:bg-cyan-500/30 disabled:opacity-35 disabled:cursor-not-allowed transition-all">
          Save
        </button>
      </div>
    </ModalShell>
  );
}

// ── Edge modal ────────────────────────────────────────────────────────────────
function EdgeModal({ edge, onClose }: { edge: NavEdge; onClose: () => void }) {
  const { updateNavEdge, deleteNavEdge, navNodes } = useEditorStore();
  const [distance, setDistance]     = useState(String(edge.distance));
  const [travelTime, setTravelTime] = useState(String(edge.travelTime));
  const [edgeType, setEdgeType]     = useState<EdgeType>(edge.type);

  const fromNode = navNodes.find((n) => n.id === edge.fromId);
  const toNode   = navNodes.find((n) => n.id === edge.toId);

  const save = () => {
    updateNavEdge(edge.id, { distance: parseFloat(distance) || 0, travelTime: parseFloat(travelTime) || 0, type: edgeType });
    onClose();
  };

  const handleDistChange = (v: string) => {
    setDistance(v);
    const d = parseFloat(v);
    if (!isNaN(d)) setTravelTime(String(Math.round(d / 1.4)));
  };

  return (
    <ModalShell title="Edge Properties" onClose={onClose}>
      <Field label="Connection">
        <div className="flex items-center gap-2 text-xs text-white/55">
          <NodeChip node={fromNode} />
          <span className="text-white/20">—</span>
          <NodeChip node={toNode} />
        </div>
      </Field>

      <Field label="Edge Type">
        <div className="grid grid-cols-4 gap-1">
          {EDGE_TYPES.map((t) => (
            <button key={t.value} onClick={() => setEdgeType(t.value)}
              className={`px-2 py-1.5 rounded-lg text-[11px] border transition-all
                ${edgeType === t.value ? "bg-sky-500/20 border-sky-400/35 text-sky-300" : "bg-white/4 border-white/8 text-white/40 hover:bg-white/8"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Distance (m)">
        <div className="flex items-center gap-2">
          <input type="number" min="0" step="0.1" value={distance} onChange={(e) => handleDistChange(e.target.value)} className="input" />
          <span className="text-white/25 text-xs shrink-0">m</span>
        </div>
      </Field>

      <Field label="Travel time (s)">
        <div className="flex items-center gap-2">
          <input type="number" min="0" step="1" value={travelTime} onChange={(e) => setTravelTime(e.target.value)} className="input" />
          <span className="text-white/25 text-xs shrink-0">s</span>
        </div>
        <p className="text-[9px] text-white/20 mt-1">Auto-calculated from distance at 1.4 m/s walking speed</p>
      </Field>

      <div className="flex items-center gap-2 pt-1">
        <button onClick={() => { deleteNavEdge(edge.id); onClose(); }}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/12 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all">
          Delete edge
        </button>
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs text-white/35 hover:text-white/60 transition">Cancel</button>
        <button onClick={save} className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/20 border border-sky-400/25 text-sky-300 hover:bg-sky-500/30 transition-all">
          Save
        </button>
      </div>
    </ModalShell>
  );
}

// ── Vertical connection modal ─────────────────────────────────────────────────
function VerticalModal({ objectType, xz, currentFloorId, onClose }: {
  objectType: "elevator" | "staircase" | "escalator";
  xz: [number, number];
  currentFloorId: string;
  onClose: () => void;
}) {
  const { floors, addVerticalConnection } = useEditorStore();
  const sorted = [...floors].sort((a, b) => b.level - a.level);
  const currentFloor = floors.find((f) => f.id === currentFloorId);
  const otherFloors  = sorted.filter((f) => f.id !== currentFloorId);
  const [selectedFloorId, setSelectedFloorId] = useState(otherFloors[0]?.id ?? "");
  // escalator-only
  const [escalatorDir, setEscalatorDir] = useState<"up" | "down">("up");

  const floorName = (level: number) =>
    level === 0 ? "Ground floor" : level > 0 ? `Floor ${level}` : `Basement ${Math.abs(level)}`;

  const handleCreate = () => {
    if (!selectedFloorId) return;
    addVerticalConnection(objectType, xz, currentFloorId, selectedFloorId,
      objectType === "escalator" ? escalatorDir : undefined);
    onClose();
  };

  const typeName = objectType.charAt(0).toUpperCase() + objectType.slice(1);
  const isEscalator = objectType === "escalator";

  return (
    <ModalShell title={`${typeName} Connection`} onClose={onClose}>
      <p className="text-xs text-white/40 -mt-1">
        Creates two nav nodes linked by a vertical edge with auto-calculated travel time.
      </p>

      <Field label="From floor">
        <div className="flex items-center gap-2 px-3 py-2 bg-white/4 border border-white/8 rounded-lg">
          <span className="text-xs text-white/60">{currentFloor ? floorName(currentFloor.level) : "—"}</span>
          <span className="ml-auto text-[9px] text-white/25">current</span>
        </div>
      </Field>

      {/* Escalator: direction picker */}
      {isEscalator && (
        <Field label="Direction">
          <div className="grid grid-cols-2 gap-2">
            {(["up", "down"] as const).map((dir) => (
              <button
                key={dir}
                onClick={() => setEscalatorDir(dir)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-all
                  ${escalatorDir === dir
                    ? "bg-violet-500/20 border-violet-400/35 text-violet-300"
                    : "bg-white/4 border-white/8 text-white/45 hover:bg-white/8"}`}
              >
                <span className="text-base">{dir === "up" ? "↑" : "↓"}</span>
                {dir === "up" ? "Going Up" : "Going Down"}
              </button>
            ))}
          </div>
          <p className="text-[9px] text-white/25 mt-1">
            Escalators are one-way. Pathfinding will only use this escalator in the selected direction.
          </p>
        </Field>
      )}

      <Field label={isEscalator ? "Connects to floor" : objectType === "elevator" ? "Connect to floor" : "Connect to adjacent floor"}>
        <div className="flex flex-col gap-1 max-h-44 overflow-y-auto">
          {otherFloors.map((f) => {
            const isAdj    = Math.abs(f.level - (currentFloor?.level ?? 0)) === 1;
            // escalators only connect adjacent floors; elevators can skip floors
            const disabled = objectType !== "elevator" && !isAdj;
            // for escalators, also grey out floors that contradict the direction
            const contradicts = isEscalator && (
              (escalatorDir === "up"   && f.level <= (currentFloor?.level ?? 0)) ||
              (escalatorDir === "down" && f.level >= (currentFloor?.level ?? 0))
            );
            const isDisabled = disabled || contradicts;
            return (
              <button key={f.id} disabled={isDisabled} onClick={() => !isDisabled && setSelectedFloorId(f.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all
                  ${selectedFloorId === f.id ? "bg-green-500/20 border-green-400/35 text-green-300"
                    : isDisabled ? "bg-white/2 border-white/5 text-white/18 cursor-not-allowed"
                    : "bg-white/4 border-white/8 text-white/55 hover:bg-white/8"}`}>
                <span>{floorName(f.level)}</span>
                {isAdj && !contradicts && <span className="ml-auto text-[9px] text-white/25">adjacent</span>}
                {contradicts && <span className="ml-auto text-[9px] text-white/18">wrong direction</span>}
              </button>
            );
          })}
        </div>
      </Field>

      <div className="flex items-center gap-2 pt-1">
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs text-white/35 hover:text-white/60 transition">Cancel</button>
        <button onClick={handleCreate} disabled={!selectedFloorId}
          className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-green-500/20 border border-green-400/25 text-green-300 hover:bg-green-500/30 disabled:opacity-35 disabled:cursor-not-allowed transition-all">
          Create connection
        </button>
      </div>
    </ModalShell>
  );
}

// ── Shared helpers ────────────────────────────────────────────────────────────
function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-md bg-[#0f1117]/96 border border-white/10 rounded-2xl shadow-2xl flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white/75">{title}</h2>
          <button onClick={onClose} className="text-white/25 hover:text-white/60 text-base leading-none transition">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[9px] font-semibold uppercase tracking-widest text-white/30">{label}</label>
      {children}
    </div>
  );
}

function NodeChip({ node }: { node?: NavNode }) {
  if (!node) return <span className="text-white/20 italic text-[11px]">unknown</span>;
  return (
    <span className="flex items-center gap-1 bg-white/6 border border-white/8 rounded px-2 py-0.5 text-[11px] text-white/55">
      {node.name || <span className="italic text-white/25">unnamed</span>}
    </span>
  );
}

// ── Public export ─────────────────────────────────────────────────────────────
export type NavModalTarget =
  | { kind: "node"; id: string }
  | { kind: "edge"; id: string }
  | { kind: "vertical"; objectType: "elevator" | "staircase" | "escalator"; xz: [number, number]; currentFloorId: string }
  | null;

export default function NavInfoModal({ target, onClose }: { target: NavModalTarget; onClose: () => void }) {
  const { navNodes, navEdges } = useEditorStore();
  if (!target) return null;

  if (target.kind === "node") {
    const node = navNodes.find((n) => n.id === target.id);
    if (!node) return null;
    return <NodeModal node={node} onClose={onClose} />;
  }
  if (target.kind === "vertical") {
    return <VerticalModal objectType={target.objectType} xz={target.xz} currentFloorId={target.currentFloorId} onClose={onClose} />;
  }
  const edge = navEdges.find((e) => e.id === target.id);
  if (!edge) return null;
  return <EdgeModal edge={edge} onClose={onClose} />;
}
