"use client";
import { useState, useMemo } from "react";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { dijkstra, generateDirections, VERB_ICON, DirectionStep } from "@/lib/dijkstra";

function formatTime(s: number): string {
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function formatDist(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m.toFixed(0)} m`;
}

export default function PreviewSidebar({
  onPathChange,
}: {
  onPathChange: (nodeIds: string[]) => void;
}) {
  const { navNodes, navEdges, floors } = useEditorStore();

  const [fromQuery, setFromQuery] = useState("");
  const [toQuery,   setToQuery]   = useState("");
  const [fromId,    setFromId]    = useState<string | null>(null);
  const [toId,      setToId]      = useState<string | null>(null);
  const [fromOpen,  setFromOpen]  = useState(false);
  const [toOpen,    setToOpen]    = useState(false);
  const [steps,     setSteps]     = useState<DirectionStep[]>([]);
  const [summary,   setSummary]   = useState<{ time: number; dist: number } | null>(null);
  const [error,     setError]     = useState<string | null>(null);

  const namedNodes = useMemo(
    () => navNodes.filter((n) => n.name.trim() !== ""),
    [navNodes]
  );

  const filteredFrom = useMemo(
    () => namedNodes.filter((n) => n.name.toLowerCase().includes(fromQuery.toLowerCase())),
    [namedNodes, fromQuery]
  );
  const filteredTo = useMemo(
    () => namedNodes.filter((n) => n.name.toLowerCase().includes(toQuery.toLowerCase())),
    [namedNodes, toQuery]
  );

  const fromNode = navNodes.find((n) => n.id === fromId);
  const toNode   = navNodes.find((n) => n.id === toId);

  const handleFind = () => {
    setError(null);
    setSteps([]);
    setSummary(null);
    onPathChange([]);
    if (!fromId || !toId) { setError("Select both From and To locations."); return; }
    const result = dijkstra(navNodes, navEdges, fromId, toId);
    if (!result) { setError("No path found between these two points."); return; }
    onPathChange(result.nodeIds);
    setSummary({ time: result.totalTime, dist: result.totalDistance });
    setSteps(generateDirections(result.nodeIds, navNodes, navEdges, floors));
  };

  const selectFrom = (id: string, name: string) => {
    setFromId(id); setFromQuery(name); setFromOpen(false);
  };
  const selectTo = (id: string, name: string) => {
    setToId(id); setToQuery(name); setToOpen(false);
  };

  const STEP_BG: Partial<Record<string, string>> = {
    "start":   "bg-green-500/10 border-green-500/20",
    "arrive":  "bg-red-500/10 border-red-500/20",
    "take-elevator-up":   "bg-emerald-500/10 border-emerald-500/20",
    "take-elevator-down": "bg-emerald-500/10 border-emerald-500/20",
    "take-stairs-up":     "bg-orange-500/10 border-orange-500/20",
    "take-stairs-down":   "bg-orange-500/10 border-orange-500/20",
  };

  return (
    <aside className="w-72 shrink-0 flex flex-col bg-white/5 backdrop-blur-xl border-r border-white/10 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-lg">🗺️</span>
          <span className="text-sm font-semibold text-white/80">Indoor Navigation</span>
        </div>
        <p className="text-[10px] text-white/30">Find the fastest path between any two points</p>
      </div>

      {/* From / To inputs */}
      <div className="flex flex-col gap-3 p-4 border-b border-white/10">
        {/* FROM */}
        <div className="relative">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-green-400/70 mb-1 block">From</label>
          <input
            value={fromQuery}
            onChange={(e) => { setFromQuery(e.target.value); setFromId(null); setFromOpen(true); }}
            onFocus={() => setFromOpen(true)}
            onBlur={() => setTimeout(() => setFromOpen(false), 150)}
            placeholder="Search location…"
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white
              placeholder:text-white/25 focus:outline-none focus:border-green-500/40 transition"
          />
          {fromOpen && filteredFrom.length > 0 && (
            <div className="absolute z-20 top-full mt-1 w-full bg-[#13161f] border border-white/10 rounded-xl shadow-xl max-h-48 overflow-y-auto">
              {filteredFrom.map((n) => (
                <button key={n.id} onMouseDown={() => selectFrom(n.id, n.name)}
                  className="w-full text-left px-3 py-2 text-xs text-white/70 hover:bg-white/10 flex items-center gap-2">
                  <span className="text-white/30 text-[10px] shrink-0">{n.nodeType}</span>
                  <span className="truncate">{n.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* TO */}
        <div className="relative">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-red-400/70 mb-1 block">To</label>
          <input
            value={toQuery}
            onChange={(e) => { setToQuery(e.target.value); setToId(null); setToOpen(true); }}
            onFocus={() => setToOpen(true)}
            onBlur={() => setTimeout(() => setToOpen(false), 150)}
            placeholder="Search destination…"
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white
              placeholder:text-white/25 focus:outline-none focus:border-red-500/40 transition"
          />
          {toOpen && filteredTo.length > 0 && (
            <div className="absolute z-20 top-full mt-1 w-full bg-[#13161f] border border-white/10 rounded-xl shadow-xl max-h-48 overflow-y-auto">
              {filteredTo.map((n) => (
                <button key={n.id} onMouseDown={() => selectTo(n.id, n.name)}
                  className="w-full text-left px-3 py-2 text-xs text-white/70 hover:bg-white/10 flex items-center gap-2">
                  <span className="text-white/30 text-[10px] shrink-0">{n.nodeType}</span>
                  <span className="truncate">{n.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleFind}
          disabled={!fromId || !toId}
          className="w-full py-2 rounded-xl text-sm font-semibold
            bg-yellow-400/20 border border-yellow-400/30 text-yellow-300
            hover:bg-yellow-400/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          Find Path
        </button>

        {error && <p className="text-xs text-red-400 text-center">{error}</p>}
      </div>

      {/* Summary */}
      {summary && (
        <div className="flex items-center gap-4 px-4 py-3 border-b border-white/10 bg-yellow-400/5">
          <div className="text-center">
            <p className="text-lg font-bold text-yellow-300">{formatTime(summary.time)}</p>
            <p className="text-[10px] text-white/35">travel time</p>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div className="text-center">
            <p className="text-lg font-bold text-white/70">{formatDist(summary.dist)}</p>
            <p className="text-[10px] text-white/35">distance</p>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div className="text-center">
            <p className="text-lg font-bold text-white/70">{steps.length - 2}</p>
            <p className="text-[10px] text-white/35">turns</p>
          </div>
        </div>
      )}

      {/* Direction steps */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1.5">
        {steps.length === 0 && !error && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-white/20">
            <span className="text-4xl">🧭</span>
            <p className="text-xs text-center">Enter a start and destination<br />to get directions</p>
          </div>
        )}

        {steps.map((step, i) => {
          const bg = STEP_BG[step.verb] ?? "bg-white/3 border-white/8";
          return (
            <div key={i} className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl border ${bg}`}>
              <span className="text-base shrink-0 mt-0.5">{VERB_ICON[step.verb]}</span>
              <div className="flex flex-col min-w-0 flex-1">
                <p className="text-xs text-white/80 leading-snug">{step.text}</p>
                {(step.distance != null || step.time != null) && (
                  <p className="text-[10px] text-white/30 mt-0.5">
                    {step.distance != null && formatDist(step.distance)}
                    {step.distance != null && step.time != null && " · "}
                    {step.time != null && formatTime(step.time)}
                    {step.floorLabel && ` · Floor ${step.floorLabel}`}
                  </p>
                )}
              </div>
              <span className="text-[9px] text-white/20 shrink-0 mt-1">{i + 1}</span>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
