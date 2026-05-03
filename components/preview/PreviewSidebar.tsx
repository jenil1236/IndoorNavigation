"use client";
import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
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
  const { 
    navNodes, navEdges, floors,
    isNavigating, navigationStepIndex, navigationPath,
    startNavigation, stopNavigation
  } = useEditorStore();

  const searchParams = useSearchParams();
  const [fromQuery, setFromQuery] = useState("");
  const [toQuery,   setToQuery]   = useState("");
  const [fromId,    setFromId]    = useState<string | null>(null);
  const [toId,      setToId]      = useState<string | null>(null);
  const [fromOpen,  setFromOpen]  = useState(false);
  const [toOpen,    setToOpen]    = useState(false);
  const [steps,     setSteps]     = useState<DirectionStep[]>([]);
  const [summary,   setSummary]   = useState<{ time: number; dist: number } | null>(null);
  const [pathNodeIds, setPathNodeIds] = useState<string[]>([]);
  const [nearbyMarkerIds, setNearbyMarkerIds] = useState<string[]>([]);
  const [error,     setError]     = useState<string | null>(null);

  const namedNodes = useMemo(
    () => navNodes.filter((n) => n.name && n.name.trim() !== ""),
    [navNodes]
  );

  const filteredFrom = useMemo(
    () => namedNodes.filter((n) => (n.name || "").toLowerCase().includes(fromQuery.toLowerCase())),
    [namedNodes, fromQuery]
  );
  const filteredTo = useMemo(
    () => namedNodes.filter((n) => (n.name || "").toLowerCase().includes(toQuery.toLowerCase())),
    [namedNodes, toQuery]
  );

  const runSearch = (searchFromId: string, searchToId: string) => {
    setError(null);
    setSteps([]);
    setSummary(null);
    setPathNodeIds([]);
    setNearbyMarkerIds([]);
    onPathChange([]);
    const result = dijkstra(navNodes, navEdges, searchFromId, searchToId);
    if (!result) { setError("No path found between these two points."); return; }
    onPathChange(result.nodeIds);
    setSummary({ time: result.totalTime, dist: result.totalDistance });
    setPathNodeIds(result.nodeIds);
    setNearbyMarkerIds(result.nearbyMarkerIds);
    setSteps(generateDirections(result.nodeIds, navNodes, navEdges, floors));
  };

  const handleFind = () => {
    if (!fromId || !toId) { setError("Select both From and To locations."); return; }
    runSearch(fromId, toId);
  };

  const handleStartNav = () => {
    if (pathNodeIds.length > 0) {
      startNavigation(pathNodeIds);
    }
  };

  const activeStepIndex = useMemo(() => {
    if (!isNavigating || steps.length === 0) return -1;
    const currentNodeId = navigationPath[navigationStepIndex];
    
    // The navigationStepIndex is the index of the segment start node
    // Steps usually start with "Start at...", then "Head North...", etc.
    // Segment i (from path[i] to path[i+1]) corresponds to steps[i+1] (the move instruction)
    
    let foundIndex = -1;
    for (let i = 0; i < steps.length; i++) {
      if (steps[i].nodeId === currentNodeId) {
        foundIndex = i;
        break;
      }
    }
    
    // If we are moving between nodes, we want to highlight the next step (the move to the next node)
    if (foundIndex !== -1 && foundIndex < steps.length - 1) {
      return foundIndex + 1;
    }
    
    return foundIndex;
  }, [isNavigating, steps, navigationPath, navigationStepIndex]);

  useEffect(() => {
    const paramFrom = searchParams.get("from")?.trim() || "";
    const paramTo = searchParams.get("to")?.trim() || "";
    if (!paramFrom && !paramTo) return;

    const normalize = (value: string) => value.toLowerCase();
    const matchNode = (value: string) => {
      const normalized = normalize(value);
      return navNodes.find((node) =>
        node.id.toLowerCase() === normalized ||
        node.name?.toLowerCase() === normalized ||
        node.name?.toLowerCase().includes(normalized)
      );
    };

    const fromNode = paramFrom ? matchNode(paramFrom) : null;
    const toNode = paramTo ? matchNode(paramTo) : null;

    if (fromNode) {
      setFromId(fromNode.id);
      setFromQuery(fromNode.name || fromNode.id);
    }
    if (toNode) {
      setToId(toNode.id);
      setToQuery(toNode.name || toNode.id);
    }

    if (fromNode && toNode) {
      runSearch(fromNode.id, toNode.id);
    }
  }, [navNodes, searchParams]);

  const selectFrom = (id: string, name: string) => {
    setFromId(id); setFromQuery(name); setFromOpen(false);
  };
  const selectTo = (id: string, name: string) => {
    setToId(id); setToQuery(name); setToOpen(false);
  };

  const STEP_ACCENT: Partial<Record<string, string>> = {
    "start":              "#34a853",
    "arrive":             "#ea4335",
    "take-elevator-up":   "#1a73e8",
    "take-elevator-down": "#1a73e8",
    "take-stairs-up":     "#f9ab00",
    "take-stairs-down":   "#f9ab00",
  };

  return (
    <>
      <aside className="hidden md:flex w-72 shrink-0 flex-col bg-white border-r border-gray-200 overflow-hidden shadow-sm">
        {/* Header — Google Maps style */}
        <div className="px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-full bg-[#4285f4] flex items-center justify-center shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 leading-tight">Indoor Navigation</p>
            <p className="text-[10px] text-gray-400">Find the fastest route</p>
          </div>
        </div>

        {/* FROM input */}
        <div className="relative mb-2">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#4285f4] border-2 border-white shadow-sm z-10" />
          <input
            value={fromQuery}
            onChange={(e) => { setFromQuery(e.target.value); setFromId(null); setFromOpen(true); }}
            onFocus={() => setFromOpen(true)}
            onBlur={() => setTimeout(() => setFromOpen(false), 150)}
            placeholder="Choose starting point"
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-8 pr-3 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#4285f4] focus:bg-white transition shadow-sm"
          />
          {fromOpen && filteredFrom.length > 0 && (
            <div className="absolute z-20 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {filteredFrom.map((n) => (
                <button key={n.id} onMouseDown={() => selectFrom(n.id, n.name || "")}
                  className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-2 border-b border-gray-50 last:border-0">
                  <span className="w-2 h-2 rounded-full bg-[#4285f4] shrink-0" />
                  <span className="truncate font-medium">{n.name}</span>
                  <span className="text-[10px] text-gray-400 ml-auto shrink-0">{n.category}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Swap / connector line */}
        <div className="flex items-center gap-2 mb-2 pl-2.5">
          <div className="flex flex-col items-center gap-0.5">
            <div className="w-0.5 h-1.5 bg-gray-300 rounded" />
            <div className="w-0.5 h-1.5 bg-gray-300 rounded" />
          </div>
        </div>

        {/* TO input */}
        <div className="relative mb-3">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10">
            <svg width="12" height="16" viewBox="0 0 24 32" fill="none">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 20 12 20S24 21 24 12C24 5.37 18.63 0 12 0z" fill="#ea4335"/>
              <circle cx="12" cy="12" r="5" fill="white"/>
            </svg>
          </div>
          <input
            value={toQuery}
            onChange={(e) => { setToQuery(e.target.value); setToId(null); setToOpen(true); }}
            onFocus={() => setToOpen(true)}
            onBlur={() => setTimeout(() => setToOpen(false), 150)}
            placeholder="Choose destination"
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-8 pr-3 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#ea4335] focus:bg-white transition shadow-sm"
          />
          {toOpen && filteredTo.length > 0 && (
            <div className="absolute z-20 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {filteredTo.map((n) => (
                <button key={n.id} onMouseDown={() => selectTo(n.id, n.name || "")}
                  className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-red-50 flex items-center gap-2 border-b border-gray-50 last:border-0">
                  <svg width="10" height="13" viewBox="0 0 24 32" fill="none" className="shrink-0">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 20 12 20S24 21 24 12C24 5.37 18.63 0 12 0z" fill="#ea4335"/>
                    <circle cx="12" cy="12" r="5" fill="white"/>
                  </svg>
                  <span className="truncate font-medium">{n.name}</span>
                  <span className="text-[10px] text-gray-400 ml-auto shrink-0">{n.category}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleFind}
          disabled={!fromId || !toId || isNavigating}
          className="w-full py-2.5 rounded-xl text-sm font-semibold bg-[#1a73e8] text-white hover:bg-[#1557b0] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm active:scale-[0.98]"
        >
          Get Directions
        </button>

        {steps.length > 0 && (
          <button
            onClick={isNavigating ? stopNavigation : handleStartNav}
            className={`w-full mt-2 py-2.5 rounded-xl text-sm font-semibold border transition-all shadow-sm active:scale-[0.98] flex items-center justify-center gap-2
              ${isNavigating 
                ? "bg-white text-red-600 border-red-200 hover:bg-red-50" 
                : "bg-white text-[#1a73e8] border-[#1a73e8] hover:bg-blue-50"}`}
          >
            {isNavigating ? (
              <>
                <div className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                Stop Simulation
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 2L4.5 20.29L5.21 21L12 18L18.79 21L19.5 20.29L12 2Z" />
                </svg>
                Start Live Navigation
              </>
            )}
          </button>
        )}

        {error && (
          <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-100 rounded-lg">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="shrink-0">
              <path d="M12 2L2 20h20L12 2z" stroke="#ef4444" strokeWidth="2" strokeLinejoin="round"/>
              <line x1="12" y1="10" x2="12" y2="14" stroke="#ef4444" strokeWidth="2"/>
              <circle cx="12" cy="17" r="1" fill="#ef4444"/>
            </svg>
            <p className="text-xs text-red-600">{error}</p>
          </div>
        )}
      </div>

      {/* Summary — Google Maps style route info bar */}
      {summary && (
        <div className="flex items-center gap-0 border-b border-gray-100 bg-[#e8f0fe]">
          <div className="flex-1 text-center py-3 border-r border-blue-100">
            <p className="text-base font-bold text-[#1a73e8]">{formatTime(summary.time)}</p>
            <p className="text-[10px] text-gray-500">travel time</p>
          </div>
          <div className="flex-1 text-center py-3 border-r border-blue-100">
            <p className="text-base font-bold text-gray-700">{formatDist(summary.dist)}</p>
            <p className="text-[10px] text-gray-500">distance</p>
          </div>
          <div className="flex-1 text-center py-3">
            <p className="text-base font-bold text-gray-700">{Math.max(0, steps.length - 2)}</p>
            <p className="text-[10px] text-gray-500">turns</p>
          </div>
        </div>
      )}

      {/* Direction steps */}
      <div className="flex-1 overflow-y-auto">
        {steps.length === 0 && !error && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-300 p-6">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="currentColor"/>
            </svg>
            <p className="text-xs text-center text-gray-400 leading-relaxed">
              Enter a start and destination<br />to get directions
            </p>
          </div>
        )}

        {steps.length > 0 && (
          <div className="py-2">
            {steps.map((step, i) => {
              const accent = STEP_ACCENT[step.verb] ?? "#5f6368";
              const isFirst = i === 0;
              const isLast  = i === steps.length - 1;
              const isActive = i === activeStepIndex;
              
              return (
                <div key={i} className={`flex items-start gap-3 px-4 py-3 hover:bg-gray-50 transition-colors
                  ${isActive ? "bg-blue-50 border-l-4 border-blue-500" : (isFirst || isLast ? "bg-gray-50/60" : "")}`}>
                  {/* Step icon */}
                  <div className="flex flex-col items-center shrink-0 mt-0.5">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-sm"
                      style={{ background: accent + "18", border: `1.5px solid ${accent}40` }}>
                      <span>{VERB_ICON[step.verb]}</span>
                    </div>
                    {i < steps.length - 1 && (
                      <div className="w-0.5 h-4 bg-gray-200 mt-1 rounded" />
                    )}
                  </div>
                  {/* Step text */}
                  <div className="flex flex-col min-w-0 flex-1 pt-1">
                    <p className="text-sm text-gray-800 leading-snug font-medium">{step.text}</p>
                    {(step.distance_meters != null || step.time != null) && (
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {step.distance_meters != null && formatDist(step.distance_meters)}
                        {step.distance_meters != null && step.time != null && " · "}
                        {step.time != null && formatTime(step.time)}
                        {step.floorLabel && ` · Floor ${step.floorLabel}`}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="px-4 py-4 mt-2 border-t border-gray-100 bg-gray-50/50">
              <h4 className="text-[10px] font-bold text-gray-400 mb-3 uppercase tracking-widest">Path Analysis</h4>
              
              <div className="mb-4">
                <p className="text-[11px] font-medium text-gray-700 mb-1.5 flex justify-between">
                  <span>Path Nodes</span>
                  <span className="text-gray-400">{pathNodeIds.length}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {pathNodeIds.map(id => (
                    <span key={id} className="px-1.5 py-0.5 bg-blue-50 text-blue-600 border border-blue-100 rounded text-[10px] font-mono leading-none">
                      {id}
                    </span>
                  ))}
                </div>
              </div>
              
              <div>
                <p className="text-[11px] font-medium text-gray-700 mb-1.5 flex justify-between">
                  <span>Nearby POIs</span>
                  <span className="text-gray-400">{nearbyMarkerIds.length}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {nearbyMarkerIds.length > 0 ? nearbyMarkerIds.map(id => (
                    <span key={id} className="px-1.5 py-0.5 bg-orange-50 text-orange-600 border border-orange-100 rounded text-[10px] font-mono leading-none">
                      {id}
                    </span>
                  )) : (
                    <span className="text-[10px] text-gray-400 italic">No direct connections</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>

      <div className="md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white shadow-xl">
        <div className="flex items-center justify-between gap-3 px-3 py-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">Directions</p>
            <p className="text-xs text-gray-500">Swipe left to see more steps</p>
          </div>
          {summary && (
            <div className="flex items-center gap-2 text-right">
              <div>
                <p className="text-xs text-gray-500">Time</p>
                <p className="text-sm font-semibold text-gray-900">{formatTime(summary.time)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Dist</p>
                <p className="text-sm font-semibold text-gray-900">{formatDist(summary.dist)}</p>
              </div>
            </div>
          )}
        </div>

        {steps.length > 0 ? (
          <div className="overflow-x-auto px-3 pb-3">
            <div className="flex gap-3">
              {steps.map((step, i) => {
                const accent = STEP_ACCENT[step.verb] ?? "#5f6368";
                return (
                  <div key={i} className="inline-flex min-w-[18rem] max-w-[18rem] flex-col gap-2 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full text-white" style={{ background: accent }}>
                        {VERB_ICON[step.verb]}
                      </span>
                      <p className="text-sm font-semibold text-gray-900 truncate">{step.text}</p>
                    </div>
                    {(step.distance_meters != null || step.time != null) && (
                      <p className="text-[11px] text-gray-500">
                        {step.distance_meters != null && formatDist(step.distance_meters)}
                        {step.distance_meters != null && step.time != null && " · "}
                        {step.time != null && formatTime(step.time)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="px-3 pb-3 text-center text-xs text-gray-500">
            Search a route first, then view directions here.
          </div>
        )}
      </div>
    </>
  );
}
