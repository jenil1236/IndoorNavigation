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
    <header className="{h-13 shrink-0 flex items-center justify-between px-5
      bg-[#0d0f14] border-b border-white/8}">

      <div className="flex items-center gap-2.5">
        <div className="w-5 h-5 rounded bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
          <span className="text-blue-400 text-[10px] font-bold">M</span>
        </div>
        <span className="text-sm font-semibold text-white/75 tracking-tight">Indoor Map Editor</span>
        <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/8 text-white/35">
          {objects.length} objects
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button onClick={onRotate} disabled={!canRotate} title="Rotate 45° (R)"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
            ${canRotate ? "bg-violet-500/15 text-violet-400 border border-violet-500/25 hover:bg-violet-500/25" : "bg-white/4 text-white/18 border border-white/8 cursor-not-allowed"}`}>
          Rotate
        </button>

        <button onClick={onDelete} disabled={!selectedId}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
            ${selectedId ? "bg-red-500/15 text-red-400 border border-red-500/25 hover:bg-red-500/25" : "bg-white/4 text-white/18 border border-white/8 cursor-not-allowed"}`}>
          Delete
        </button>

        <button onClick={clearAll} disabled={objects.length === 0}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
            ${objects.length > 0 ? "bg-white/8 text-white/55 border border-white/12 hover:bg-white/12" : "bg-white/4 text-white/18 border border-white/8 cursor-not-allowed"}`}>
          Clear Floor
        </button>

        <Link href="/preview"
          className="px-3 py-1.5 rounded-lg text-xs font-medium
            bg-amber-400/15 border border-amber-400/25 text-amber-300
            hover:bg-amber-400/25 transition-all">
          Preview
        </Link>
      </div>
    </header>
  );
}
