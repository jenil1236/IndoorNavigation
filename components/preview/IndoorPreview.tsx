"use client";
import { useEffect, useState } from "react";
import { useEditorStore } from "@/components/editor/useEditorStore";
import PreviewScene from "./PreviewScene";
import PreviewSidebar from "./PreviewSidebar";
import Link from "next/link";

export default function IndoorPreview() {
  const { loadSeed } = useEditorStore();
  const [pathNodeIds, setPathNodeIds] = useState<string[]>([]);

  useEffect(() => { loadSeed(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col h-screen w-screen bg-[#0f1117] text-white overflow-hidden">
      {/* Top bar */}
      <header className="{h-14 shrink-0 flex items-center justify-between px-5
        bg-white/5 backdrop-blur-xl border-b border-white/10}">
        <div className="flex items-center gap-3">
          <span className="text-lg">🧭</span>
          <span className="text-sm font-semibold text-white/80">Indoor Preview</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-400/15 text-yellow-300/70 border border-yellow-400/20">
            Navigation Mode
          </span>
        </div>
        <Link
          href="/"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
            bg-white/5 border border-white/10 text-white/50
            hover:bg-white/10 hover:text-white/80 transition-all"
        >
          ✏️ Back to Editor
        </Link>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <PreviewSidebar onPathChange={setPathNodeIds} />

        <div className="relative flex-1">
          <PreviewScene pathNodeIds={pathNodeIds} />

          {/* Legend */}
          <div className="absolute bottom-4 right-4 flex flex-col gap-1.5 pointer-events-none">
            <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-xl px-3 py-2.5 flex flex-col gap-1.5">
              <p className="text-[9px] font-semibold uppercase tracking-widest text-white/30 mb-0.5">Legend</p>
              <LegendItem color="#4ade80" label="Start" />
              <LegendItem color="#f87171" label="End" />
              <LegendItem color="#facc15" label="Path" />
              <LegendItem color="#38bdf8" label="Nav graph" />
            </div>
            <div className="bg-black/50 backdrop-blur-sm border border-white/10 rounded-xl px-3 py-2 text-[10px] text-white/25 leading-5">
              <p>🖱 Left drag — rotate</p>
              <p>🖱 Right drag — pan</p>
              <p>🖱 Scroll — zoom</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
      <span className="text-[10px] text-white/50">{label}</span>
    </div>
  );
}
