"use client";
import { useEffect, useRef, useState } from "react";
import { NavEdge, NavNode, NodeType } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

const NODE_TYPES: { value: NodeType; label: string; icon: string }[] = [
  { value: "shop",      label: "Shop",       icon: "🏪" },
  { value: "food",      label: "Food & Bev", icon: "🍔" },
  { value: "restroom",  label: "Restroom",   icon: "🚻" },
  { value: "elevator",  label: "Elevator",   icon: "🛗" },
  { value: "staircase", label: "Staircase",  icon: "🪜" },
  { value: "entrance",  label: "Entrance",   icon: "🚪" },
  { value: "exit",      label: "Exit",       icon: "🚪" },
  { value: "landmark",  label: "Landmark",   icon: "📍" },
  { value: "parking",   label: "Parking",    icon: "🅿️" },
  { value: "info",      label: "Info Desk",  icon: "ℹ️" },
  { value: "security",  label: "Security",   icon: "🛡️" },
  { value: "other",     label: "Other",      icon: "📌" },
];

// ── Node modal ────────────────────────────────────────────────────────────────
function NodeModal({ node, onClose }: { node: NavNode; onClose: () => void }) {
  const { updateNavNode, deleteNavNode } = useEditorStore();
  const [name, setName]           = useState(node.name);
  const [nodeType, setNodeType]   = useState<NodeType>(node.nodeType);
  const [description, setDesc]    = useState(node.description ?? "");
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nameRef.current?.focus(); }, []);

  const save = () => {
    updateNavNode(node.id, { name: name.trim(), nodeType, description: description.trim() });
    onClose();
  };

  const remove = () => {
    deleteNavNode(node.id);
    onClose();
  };

  return (
    <ModalShell title="Node Info" onClose={onClose}>
      {/* ID (read-only) */}
      <Field label="ID">
        <p className="text-[11px] font-mono text-white/30 truncate">{node.id}</p>
      </Field>

      {/* Name */}
      <Field label="Name *">
        <input
          ref={nameRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Nike Store, Food Court, Gate A"
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white
            placeholder:text-white/25 focus:outline-none focus:border-cyan-500/50 focus:bg-white/8 transition"
        />
      </Field>

      {/* Type */}
      <Field label="Type">
        <div className="grid grid-cols-3 gap-1.5">
          {NODE_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setNodeType(t.value)}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] border transition-all
                ${nodeType === t.value
                  ? "bg-cyan-500/20 border-cyan-400/40 text-cyan-300"
                  : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/70"
                }`}
            >
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </Field>

      {/* Description */}
      <Field label="Description (optional)">
        <textarea
          value={description}
          onChange={(e) => setDesc(e.target.value)}
          rows={2}
          placeholder="Any extra info about this location…"
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white
            placeholder:text-white/25 focus:outline-none focus:border-cyan-500/50 resize-none transition"
        />
      </Field>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={remove}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium
            bg-red-500/15 border border-red-500/25 text-red-400
            hover:bg-red-500/25 transition-all"
        >
          🗑 Delete node
        </button>
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-2 rounded-lg text-xs text-white/40 hover:text-white/70 transition">
          Cancel
        </button>
        <button
          onClick={save}
          disabled={!name.trim()}
          className="px-4 py-2 rounded-lg text-xs font-semibold
            bg-cyan-500/20 border border-cyan-400/30 text-cyan-300
            hover:bg-cyan-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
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

  const fromNode = navNodes.find((n) => n.id === edge.fromId);
  const toNode   = navNodes.find((n) => n.id === edge.toId);

  const save = () => {
    updateNavEdge(edge.id, {
      distance:   parseFloat(distance)   || 0,
      travelTime: parseFloat(travelTime) || 0,
    });
    onClose();
  };

  const remove = () => { deleteNavEdge(edge.id); onClose(); };

  // auto-recalc travel time when distance changes
  const handleDistanceChange = (v: string) => {
    setDistance(v);
    const d = parseFloat(v);
    if (!isNaN(d)) setTravelTime(String(Math.round(d / 1.4)));
  };

  return (
    <ModalShell title="Edge Info" onClose={onClose}>
      {/* Connection */}
      <Field label="Connection">
        <div className="flex items-center gap-2 text-xs text-white/60">
          <NodeChip node={fromNode} />
          <span className="text-white/25">──</span>
          <NodeChip node={toNode} />
        </div>
      </Field>

      {/* ID */}
      <Field label="ID">
        <p className="text-[11px] font-mono text-white/30 truncate">{edge.id}</p>
      </Field>

      {/* Distance */}
      <Field label="Distance (metres)">
        <div className="flex items-center gap-2">
          <input
            type="number" min="0" step="0.1"
            value={distance}
            onChange={(e) => handleDistanceChange(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white
              focus:outline-none focus:border-sky-500/50 transition"
          />
          <span className="text-white/30 text-xs shrink-0">m</span>
        </div>
      </Field>

      {/* Travel time */}
      <Field label="Travel time (seconds)">
        <div className="flex items-center gap-2">
          <input
            type="number" min="0" step="1"
            value={travelTime}
            onChange={(e) => setTravelTime(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white
              focus:outline-none focus:border-sky-500/50 transition"
          />
          <span className="text-white/30 text-xs shrink-0">s</span>
        </div>
        <p className="text-[10px] text-white/25 mt-1">
          ≈ {Math.round(parseFloat(travelTime) || 0)} s walking · auto-calculated from distance
        </p>
      </Field>

      <div className="flex items-center gap-2 pt-1">
        <button onClick={remove} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium
          bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/25 transition-all">
          🗑 Delete edge
        </button>
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-2 rounded-lg text-xs text-white/40 hover:text-white/70 transition">
          Cancel
        </button>
        <button onClick={save} className="px-4 py-2 rounded-lg text-xs font-semibold
          bg-sky-500/20 border border-sky-400/30 text-sky-300 hover:bg-sky-500/30 transition-all">
          Save
        </button>
      </div>
    </ModalShell>
  );
}

// ── Shared shell ──────────────────────────────────────────────────────────────
function ModalShell({ title, onClose, children }: {
  title: string; onClose: () => void; children: React.ReactNode;
}) {
  // close on backdrop click
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* panel */}
      <div className="relative z-10 w-full max-w-md bg-[#13161f]/95 border border-white/10
        rounded-2xl shadow-2xl flex flex-col gap-4 p-5 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white/80">{title}</h2>
          <button onClick={onClose} className="text-white/30 hover:text-white/70 text-lg leading-none transition">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-semibold uppercase tracking-widest text-white/35">{label}</label>
      {children}
    </div>
  );
}

function NodeChip({ node }: { node?: NavNode }) {
  if (!node) return <span className="text-white/25 italic">unknown</span>;
  const t = NODE_TYPES.find((t) => t.value === node.nodeType);
  return (
    <span className="flex items-center gap-1 bg-white/8 border border-white/10 rounded-md px-2 py-0.5 text-[11px] text-white/60">
      {t?.icon} {node.name || <span className="italic text-white/30">unnamed</span>}
    </span>
  );
}

// ── Vertical connection modal (elevator / staircase) ─────────────────────────
function VerticalModal({
  objectType, xz, currentFloorId, onClose,
}: {
  objectType: "elevator" | "staircase";
  xz: [number, number];
  currentFloorId: string;
  onClose: () => void;
}) {
  const { floors, addVerticalConnection } = useEditorStore();
  const isElevator = objectType === "elevator";

  // sorted floors for display
  const sorted = [...floors].sort((a, b) => b.level - a.level);
  const currentFloor = floors.find((f) => f.id === currentFloorId);

  // For staircase: only adjacent floors make sense. For elevator: any floor.
  const otherFloors = sorted.filter((f) => f.id !== currentFloorId);

  const [selectedFloorId, setSelectedFloorId] = useState<string>(
    otherFloors[0]?.id ?? ""
  );

  const floorName = (level: number) => {
    if (level === 0) return "Ground floor";
    if (level > 0)  return `Floor ${level}`;
    return `Basement ${Math.abs(level)}`;
  };

  const handleCreate = () => {
    if (!selectedFloorId) return;
    addVerticalConnection(objectType, xz, currentFloorId, selectedFloorId);
    onClose();
  };

  const icon = isElevator ? "🛗" : "🪜";
  const title = isElevator ? "Elevator Connection" : "Staircase Connection";

  return (
    <ModalShell title={title} onClose={onClose}>
      <p className="text-xs text-white/45 -mt-1">
        Creates two nav nodes (one per floor) linked by a vertical edge with auto-calculated travel time.
      </p>

      <Field label="From floor">
        <div className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/10 rounded-lg">
          <span className="text-base">{icon}</span>
          <span className="text-sm text-white/70">
            {currentFloor ? floorName(currentFloor.level) : "—"}
          </span>
          <span className="ml-auto text-[10px] text-white/30">current</span>
        </div>
      </Field>

      <Field label={isElevator ? "Connect to floor" : "Connect to adjacent floor"}>
        <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
          {otherFloors.map((f) => {
            const isAdjacent = Math.abs(f.level - (currentFloor?.level ?? 0)) === 1;
            const disabled   = !isElevator && !isAdjacent;
            return (
              <button
                key={f.id}
                disabled={disabled}
                onClick={() => !disabled && setSelectedFloorId(f.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all
                  ${selectedFloorId === f.id
                    ? "bg-green-500/20 border-green-400/40 text-green-300"
                    : disabled
                      ? "bg-white/3 border-white/5 text-white/20 cursor-not-allowed"
                      : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white/80"
                  }`}
              >
                <span className="text-base">{icon}</span>
                <span>{floorName(f.level)}</span>
                {isAdjacent && <span className="ml-auto text-[9px] text-white/30">adjacent</span>}
                {disabled && <span className="ml-auto text-[9px] text-white/20">non-adjacent</span>}
              </button>
            );
          })}
        </div>
        {!isElevator && (
          <p className="text-[10px] text-white/25 mt-1">
            Staircases only connect adjacent floors. Use elevator for multi-floor jumps.
          </p>
        )}
      </Field>

      <div className="flex items-center gap-2 pt-1">
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-2 rounded-lg text-xs text-white/40 hover:text-white/70 transition">
          Cancel
        </button>
        <button
          onClick={handleCreate}
          disabled={!selectedFloorId}
          className="px-4 py-2 rounded-lg text-xs font-semibold
            bg-green-500/20 border border-green-400/30 text-green-300
            hover:bg-green-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          {icon} Create connection
        </button>
      </div>
    </ModalShell>
  );
}

// ── Public export — decides which modal to show ───────────────────────────────
export type NavModalTarget =
  | { kind: "node"; id: string }
  | { kind: "edge"; id: string }
  | { kind: "vertical"; objectType: "elevator" | "staircase"; xz: [number, number]; currentFloorId: string }
  | null;

export default function NavInfoModal({
  target,
  onClose,
}: {
  target: NavModalTarget;
  onClose: () => void;
}) {
  const { navNodes, navEdges } = useEditorStore();
  if (!target) return null;

  if (target.kind === "node") {
    const node = navNodes.find((n) => n.id === target.id);
    if (!node) return null;
    return <NodeModal node={node} onClose={onClose} />;
  }

  if (target.kind === "vertical") {
    return (
      <VerticalModal
        objectType={target.objectType}
        xz={target.xz}
        currentFloorId={target.currentFloorId}
        onClose={onClose}
      />
    );
  }

  const edge = navEdges.find((e) => e.id === target.id);
  if (!edge) return null;
  return <EdgeModal edge={edge} onClose={onClose} />;
}
