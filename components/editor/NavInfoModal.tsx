"use client";
import { useEffect, useRef, useState } from "react";
import { EdgeType, NavEdge, NavNode, NodeCategory, NodeRole, EditorObject } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

/* ── Constants ─────────────────────────────────────────────────────────────── */
const CATEGORIES: { value: NodeCategory; label: string }[] = [
  { value: "entrance",    label: "Entrance"    },
  { value: "exit",        label: "Exit"        },
  { value: "food",        label: "Food"        },
  { value: "food_court",  label: "Food Court"  },
  { value: "restaurant",  label: "Restaurant"  },
  { value: "cafe",        label: "Café"        },
  { value: "bar",         label: "Bar"         },
  { value: "restroom",    label: "Restroom"    },
  { value: "elevator",    label: "Elevator"    },
  { value: "staircase",   label: "Staircase"   },
  { value: "gate",        label: "Gate"        },
  { value: "security",    label: "Security"    },
  { value: "info",        label: "Info"        },
  { value: "atm",         label: "ATM"         },
  { value: "medical",     label: "Medical"     },
  { value: "transport",   label: "Transport"   },
  { value: "lounge",      label: "Lounge"      },
  { value: "business",    label: "Business"    },
  { value: "shopping",    label: "Shopping"    },
  { value: "luxury",      label: "Luxury"      },
  { value: "electronics", label: "Electronics" },
  { value: "pharmacy",    label: "Pharmacy"    },
  { value: "wellness",    label: "Wellness"    },
  { value: "smoking",     label: "Smoking"     },
  { value: "parking",     label: "Parking"     },
  { value: "baggage",     label: "Baggage"     },
  { value: "other",       label: "Other"       },
];

const ROLES: { value: NodeRole; label: string; desc: string }[] = [
  { value: "junction",  label: "Junction",  desc: "Corridor intersection" },
  { value: "entry",     label: "Entry",     desc: "Entrance or exit point" },
  { value: "connector", label: "Connector", desc: "Stairs / elevator" },
  { value: "poi",       label: "POI",       desc: "Point of interest" },
];

const EDGE_TYPES: { value: EdgeType; label: string; color: string }[] = [
  { value: "walk",     label: "Walk",     color: "bg-blue-500/20 border-blue-400/35 text-blue-300" },
  { value: "stairs",   label: "Stairs",   color: "bg-green-500/20 border-green-400/35 text-green-300" },
  { value: "elevator", label: "Elevator", color: "bg-sky-500/20 border-sky-400/35 text-sky-300" },
];

/* ── Shared Shell ──────────────────────────────────────────────────────────── */
function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-md bg-[#0f1117]/96 border border-white/10 rounded-2xl shadow-2xl flex flex-col gap-4 p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between shrink-0">
          <h2 className="text-sm font-semibold text-white/75">{title}</h2>
          <button onClick={onClose} className="text-white/25 hover:text-white/60 text-lg leading-none transition">×</button>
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

/* ── Node Modal ────────────────────────────────────────────────────────────── */
function NodeModal({ node, onClose }: { node: NavNode; onClose: () => void }) {
  const { updateNavNode, deleteNavNode } = useEditorStore();
  const [name, setName]         = useState(node.name);
  const [role, setRole]         = useState<NodeRole>(node.role);
  const [category, setCategory] = useState<NodeCategory>(node.category);
  const [description, setDesc]  = useState(node.description ?? "");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);

  const save = () => {
    updateNavNode(node.id, { name: name.trim(), role, category, description: description.trim() });
    onClose();
  };

  return (
    <ModalShell title="Node Properties" onClose={onClose}>
      <Field label="ID">
        <p className="text-[10px] font-mono text-white/20 truncate">{node.id}</p>
      </Field>
      <Field label="Name *">
        <input ref={ref} value={name} onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Food Court, Gate A" className="input" />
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
        <div className="grid grid-cols-3 gap-1 max-h-40 overflow-y-auto">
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
          placeholder="Optional details" className="input resize-none" />
      </Field>
      <div className="flex items-center gap-2 pt-1 border-t border-white/10">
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

/* ── Object Modal (polygon / line / marker / staircase / elevator) ─────────── */
function ObjectModal({ obj, onClose }: { obj: EditorObject; onClose: () => void }) {
  const { updateObject, deleteObject, navNodes, activeFloorId } = useEditorStore();
  const [name, setName]               = useState(obj.name ?? "");
  const [category, setCategory]       = useState(obj.category ?? "");
  const [subcategory, setSubcategory] = useState(obj.subcategory ?? "");
  const [desc, setDesc]               = useState(obj.description ?? "");
  const [aliases, setAliases]         = useState(obj.aliases?.join(", ") ?? "");
  const [tags, setTags]               = useState(obj.tags?.join(", ") ?? "");
  const [weekday, setWeekday]         = useState(obj.operating_hours?.weekday ?? "");
  const [weekend, setWeekend]         = useState(obj.operating_hours?.weekend ?? "");
  const [assetPath, setAssetPath]     = useState(obj.asset_path ?? "");
  const [linkedNodeId, setLinkedNode] = useState(obj.linked_node_id ?? "");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);

  const floorNodes = navNodes.filter((n) => n.floorId === activeFloorId);
  const typeLabel = obj.type.charAt(0).toUpperCase() + obj.type.slice(1);

  const save = () => {
    updateObject(obj.id, {
      name: name.trim() || undefined,
      category: category.trim() || undefined,
      subcategory: subcategory.trim() || undefined,
      description: desc.trim() || undefined,
      aliases: aliases.split(",").map((s) => s.trim()).filter(Boolean),
      tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
      operating_hours: (weekday || weekend) ? { weekday: weekday || undefined, weekend: weekend || undefined } : undefined,
      asset_path: assetPath.trim() || undefined,
      linked_node_id: linkedNodeId || undefined,
    });
    onClose();
  };

  return (
    <ModalShell title={`${typeLabel} Properties`} onClose={onClose}>
      <Field label="Name">
        <input ref={ref} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Shake Shack" className="input" />
      </Field>

      {(obj.type === "marker" || obj.type === "polygon") && (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Category">
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. restaurant" className="input" />
          </Field>
          <Field label="Subcategory">
            <input value={subcategory} onChange={(e) => setSubcategory(e.target.value)} placeholder="e.g. fast_food" className="input" />
          </Field>
        </div>
      )}

      {obj.type === "marker" && (
        <Field label="Asset Path (icon image)">
          <input value={assetPath} onChange={(e) => setAssetPath(e.target.value)}
            placeholder="/markers/restaurant.png" className="input" />
          <p className="text-[9px] text-white/25">Leave blank to use category fallback</p>
        </Field>
      )}

      <Field label="Linked Nav Node">
        <select value={linkedNodeId} onChange={(e) => setLinkedNode(e.target.value)}
          className="input bg-[#1a1d24] text-white/60">
          <option value="">— none —</option>
          {floorNodes.map((n) => (
            <option key={n.id} value={n.id}>{n.name} ({n.id})</option>
          ))}
        </select>
      </Field>

      {(obj.type === "marker" || obj.type === "polygon") && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Aliases (comma sep.)">
              <input value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="burger, fast food" className="input" />
            </Field>
            <Field label="Tags (comma sep.)">
              <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="cheap, dine-in" className="input" />
            </Field>
          </div>

          <Field label="Operating Hours">
            <div className="grid grid-cols-2 gap-2">
              <input value={weekday} onChange={(e) => setWeekday(e.target.value)} placeholder="Weekday e.g. 6:00-23:00" className="input" />
              <input value={weekend} onChange={(e) => setWeekend(e.target.value)} placeholder="Weekend e.g. 7:00-22:00" className="input" />
            </div>
          </Field>
        </>
      )}

      <Field label="Description">
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} className="input resize-none" />
      </Field>

      <div className="flex items-center gap-2 pt-1 border-t border-white/10">
        <button onClick={() => { deleteObject(obj.id); onClose(); }}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/12 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all">
          Delete
        </button>
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs text-white/35 hover:text-white/60 transition">Cancel</button>
        <button onClick={save}
          className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/20 border border-cyan-400/25 text-cyan-300 hover:bg-cyan-500/30 transition-all">
          Save
        </button>
      </div>
    </ModalShell>
  );
}

/* ── Edge Modal ────────────────────────────────────────────────────────────── */
function EdgeModal({ edge, onClose }: { edge: NavEdge; onClose: () => void }) {
  const { updateNavEdge, deleteNavEdge, navNodes } = useEditorStore();
  const [dist, setDist]           = useState(String(edge.distance_meters));
  const [time, setTime]           = useState(String(edge.travel_time_seconds));
  const [edgeType, setEdgeType]   = useState<EdgeType>(edge.type);
  const [bidir, setBidir]         = useState(edge.bidirectional);

  const from = navNodes.find((n) => n.id === edge.fromId);
  const to   = navNodes.find((n) => n.id === edge.toId);

  const save = () => {
    updateNavEdge(edge.id, {
      distance_meters: parseFloat(dist) || 0,
      travel_time_seconds: parseFloat(time) || 0,
      type: edgeType,
      bidirectional: bidir,
    });
    onClose();
  };

  return (
    <ModalShell title="Edge Properties" onClose={onClose}>
      <Field label="Connection">
        <div className="flex items-center gap-2 text-xs text-white/55">
          <span className="bg-white/6 border border-white/8 rounded px-2 py-0.5 text-[11px]">{from?.name ?? edge.fromId}</span>
          <span className="text-white/20">{bidir ? "⟷" : "→"}</span>
          <span className="bg-white/6 border border-white/8 rounded px-2 py-0.5 text-[11px]">{to?.name ?? edge.toId}</span>
        </div>
      </Field>

      <Field label="Edge Type">
        <div className="grid grid-cols-3 gap-1">
          {EDGE_TYPES.map((t) => (
            <button key={t.value} onClick={() => setEdgeType(t.value)}
              className={`px-2 py-1.5 rounded-lg text-[11px] border transition-all
                ${edgeType === t.value ? t.color : "bg-white/4 border-white/8 text-white/40 hover:bg-white/8"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Direction">
        <div className="grid grid-cols-2 gap-1">
          <button onClick={() => setBidir(true)}
            className={`px-2 py-1.5 rounded-lg text-[11px] border transition-all
              ${bidir ? "bg-cyan-500/20 border-cyan-400/35 text-cyan-300" : "bg-white/4 border-white/8 text-white/40 hover:bg-white/8"}`}>
            ⟷ Bidirectional
          </button>
          <button onClick={() => setBidir(false)}
            className={`px-2 py-1.5 rounded-lg text-[11px] border transition-all
              ${!bidir ? "bg-amber-500/20 border-amber-400/35 text-amber-300" : "bg-white/4 border-white/8 text-white/40 hover:bg-white/8"}`}>
            → One-way
          </button>
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Distance (m)">
          <input type="number" min="0" step="0.1" value={dist}
            onChange={(e) => { setDist(e.target.value); const d = parseFloat(e.target.value); if (!isNaN(d)) setTime(String(Math.round(d / 1.4))); }}
            className="input" />
        </Field>
        <Field label="Travel time (s)">
          <input type="number" min="0" step="1" value={time} onChange={(e) => setTime(e.target.value)} className="input" />
        </Field>
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-white/10">
        <button onClick={() => { deleteNavEdge(edge.id); onClose(); }}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/12 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all">
          Delete edge
        </button>
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs text-white/35 hover:text-white/60 transition">Cancel</button>
        <button onClick={save}
          className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/20 border border-sky-400/25 text-sky-300 hover:bg-sky-500/30 transition-all">
          Save
        </button>
      </div>
    </ModalShell>
  );
}

/* ── Vertical Connection Modal ─────────────────────────────────────────────── */
function VerticalModal({ objectType, xz, currentFloorId, onClose }: {
  objectType: "elevator" | "staircase";
  xz: [number, number];
  currentFloorId: string;
  onClose: () => void;
}) {
  const { floors, addVerticalConnection } = useEditorStore();
  const sorted = [...floors].sort((a, b) => b.level - a.level);
  const currentFloor = floors.find((f) => f.id === currentFloorId);
  const otherFloors  = sorted.filter((f) => f.id !== currentFloorId);
  const [selectedFloorId, setSelected] = useState(otherFloors[0]?.id ?? "");

  const typeName = objectType === "elevator" ? "Elevator" : "Staircase";

  const handleCreate = () => {
    if (!selectedFloorId) return;
    addVerticalConnection(objectType, xz, currentFloorId, selectedFloorId);
    onClose();
  };

  return (
    <ModalShell title={`${typeName} — Floor Connection`} onClose={onClose}>
      <p className="text-xs text-white/40 -mt-1">
        Creates two nav nodes (one on each floor) linked by a cross-floor {objectType} edge.
        Dijkstra will automatically route through this connection.
      </p>

      <Field label="Current Floor">
        <div className="flex items-center gap-2 px-3 py-2 bg-white/4 border border-white/8 rounded-lg">
          <span className="text-xs text-white/60">{currentFloor?.label ?? currentFloorId}</span>
          <span className="ml-auto text-[9px] text-white/25">current</span>
        </div>
      </Field>

      <Field label="Connect to Floor">
        <div className="flex flex-col gap-1 max-h-44 overflow-y-auto">
          {otherFloors.map((f) => {
            const isAdj = Math.abs(f.level - (currentFloor?.level ?? 0)) === 1;
            const disabled = objectType === "staircase" && !isAdj;
            return (
              <button key={f.id} disabled={disabled} onClick={() => !disabled && setSelected(f.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all
                  ${selectedFloorId === f.id
                    ? "bg-green-500/20 border-green-400/35 text-green-300"
                    : disabled
                    ? "bg-white/2 border-white/5 text-white/18 cursor-not-allowed"
                    : "bg-white/4 border-white/8 text-white/55 hover:bg-white/8"}`}>
                <span>{f.label}</span>
                {isAdj && <span className="ml-auto text-[9px] text-white/25">adjacent</span>}
                {disabled && <span className="ml-auto text-[9px] text-red-400/50">stairs: adjacent only</span>}
              </button>
            );
          })}
        </div>
      </Field>

      <div className="flex items-center gap-2 pt-1 border-t border-white/10">
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs text-white/35 hover:text-white/60 transition">Cancel</button>
        <button onClick={handleCreate} disabled={!selectedFloorId}
          className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-green-500/20 border border-green-400/25 text-green-300 hover:bg-green-500/30 disabled:opacity-35 disabled:cursor-not-allowed transition-all">
          Create Connection
        </button>
      </div>
    </ModalShell>
  );
}

/* ── Public export ─────────────────────────────────────────────────────────── */
export type NavModalTarget =
  | { kind: "node"; id: string }
  | { kind: "edge"; id: string }
  | { kind: "vertical"; objectType: "elevator" | "staircase"; xz: [number, number]; currentFloorId: string }
  | { kind: "object"; id: string }
  | null;

export default function NavInfoModal({ target, onClose }: { target: NavModalTarget; onClose: () => void }) {
  const { navNodes, navEdges, objects } = useEditorStore();
  if (!target) return null;

  if (target.kind === "node") {
    const node = navNodes.find((n) => n.id === target.id);
    if (!node) return null;
    return <NodeModal node={node} onClose={onClose} />;
  }
  if (target.kind === "object") {
    const obj = objects.find((o) => o.id === target.id);
    if (!obj) return null;
    return <ObjectModal obj={obj} onClose={onClose} />;
  }
  if (target.kind === "vertical") {
    return <VerticalModal objectType={target.objectType} xz={target.xz} currentFloorId={target.currentFloorId} onClose={onClose} />;
  }
  const edge = navEdges.find((e) => e.id === target.id);
  if (!edge) return null;
  return <EdgeModal edge={edge} onClose={onClose} />;
}
