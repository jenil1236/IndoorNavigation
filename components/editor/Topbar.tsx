"use client";
import Link from "next/link";
import { useEditorStore } from "./useEditorStore";

interface TopbarProps {
  onDelete: () => void;
  onRotate: () => void;
}

export default function Topbar({ onDelete, onRotate }: TopbarProps) {
  const { selectedId, clearAll, objects } = useEditorStore();
  const canRotate = !!selectedId;

  return (
    <header className="h-14 shrink-0 flex items-center justify-between px-5
      bg-white/5 backdrop-blur-xl border-b border-white/10">

      <div className="flex items-center gap-2">
        <span className="text-lg">🗺️</span>
        <span className="text-sm font-semibold text-white/80 tracking-tight">Indoor Map Editor</span>
        <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/40">
          {objects.length} object{objects.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onRotate}
          disabled={!canRotate}
          title="Rotate 45° (R)"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150
            ${canRotate
              ? "bg-violet-500/20 text-violet-400 border border-violet-500/30 hover:bg-violet-500/30 hover:scale-105 active:scale-95"
              : "bg-white/5 text-white/20 border border-white/10 cursor-not-allowed"}`}
        >
          <span>↻</span> Rotate
        </button>

        <button
          onClick={onDelete}
          disabled={!selectedId}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150
            ${selectedId
              ? "bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 hover:scale-105 active:scale-95"
              : "bg-white/5 text-white/20 border border-white/10 cursor-not-allowed"}`}
        >
          <span>🗑️</span> Delete
        </button>

        <button
          onClick={clearAll}
          disabled={objects.length === 0}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150
            ${objects.length > 0
              ? "bg-white/10 text-white/60 border border-white/15 hover:bg-white/15 hover:scale-105 active:scale-95"
              : "bg-white/5 text-white/20 border border-white/10 cursor-not-allowed"}`}
        >
          <span>✕</span> Clear All
        </button>

        <Link
          href="/preview"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
            bg-yellow-400/15 border border-yellow-400/25 text-yellow-300
            hover:bg-yellow-400/25 hover:scale-105 active:scale-95 transition-all duration-150"
        >
          🧭 Preview
        </Link>
      </div>
    </header>
  );
}
