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
    <header className="h-12 shrink-0 flex items-center justify-between px-4
      bg-white border-b border-gray-200 shadow-sm z-10">

      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-full bg-[#4285f4] flex items-center justify-center shrink-0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
        </div>
        <span className="text-sm font-semibold text-gray-800 tracking-tight">Indoor Map Editor</span>
        <span className="text-[9px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 border border-gray-200">
          {objects.length} objects
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button onClick={onRotate} disabled={!canRotate} title="Rotate 45° (R)"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
            ${canRotate
              ? "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300 shadow-sm"
              : "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"}`}>
          ↻ Rotate
        </button>

        <button onClick={onDelete} disabled={!selectedId}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
            ${selectedId
              ? "bg-white text-red-500 border-red-200 hover:bg-red-50 hover:border-red-300 shadow-sm"
              : "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"}`}>
          Delete
        </button>

        <button onClick={clearAll} disabled={objects.length === 0}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
            ${objects.length > 0
              ? "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 shadow-sm"
              : "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"}`}>
          Clear Floor
        </button>

        <Link href="/preview"
          className="px-3 py-1.5 rounded-lg text-xs font-semibold
            bg-[#1a73e8] text-white border border-[#1557b0]
            hover:bg-[#1557b0] transition-all shadow-sm">
          Preview →
        </Link>
      </div>
    </header>
  );
}
