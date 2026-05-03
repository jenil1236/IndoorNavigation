"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useEditorStore } from "@/components/editor/useEditorStore";
import PreviewSidebar from "./PreviewSidebar";
import Link from "next/link";

// MapLibre requires window — load client-side only
const MapLibrePreviewMap = dynamic(() => import("./MapLibrePreviewMap"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-[#f0ece3]">
      <div className="flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-xs font-medium">Initializing 3D Engine…</p>
      </div>
    </div>
  ),
});

export default function IndoorPreview() {
  const { loadSeed } = useEditorStore();
  const [pathNodeIds, setPathNodeIds] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { 
    loadSeed(); 
    setMounted(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mounted) return null;

  return (
    <div className="flex flex-col h-screen w-screen bg-[#f0ece3] text-gray-800 overflow-hidden">
      {/* Top bar */}
      <header className="hidden md:flex h-12 shrink-0 items-center justify-between px-4 bg-white border-b border-gray-200 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-[#2563EB] flex items-center justify-center shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>
          </div>
          <span className="text-sm font-semibold text-gray-800">Indoor Maps</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium">
            Navigation
          </span>
        </div>
        <Link
          href="/"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 border border-gray-200 text-gray-600 hover:bg-gray-200 hover:text-gray-800 transition-all"
        >
          Back to Editor
        </Link>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <PreviewSidebar onPathChange={setPathNodeIds} />

        <div className="relative flex-1 pb-40 md:pb-0">
          <MapLibrePreviewMap pathNodeIds={pathNodeIds} />

          {/* Legend */}
          <div className="hidden md:flex absolute bottom-4 right-4 z-[1000] flex-col gap-2 pointer-events-none">
            <div className="bg-white border border-gray-200 rounded-xl px-3 py-2.5 shadow-md flex flex-col gap-1.5">
              <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400 mb-0.5">Legend</p>
              <LegendItem
                icon={<span className="w-3 h-3 rounded-full bg-[#3B82F6] border-2 border-white shadow-sm" />}
                label="Start"
              />
              <LegendItem
                icon={
                  <svg width="10" height="13" viewBox="0 0 24 32" fill="none">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 20 12 20S24 21 24 12C24 5.37 18.63 0 12 0z" fill="#DC2626"/>
                    <circle cx="12" cy="12" r="5" fill="white"/>
                  </svg>
                }
                label="Destination"
              />
              <LegendItem
                icon={<span className="w-5 h-1.5 rounded-full bg-[#3B82F6]" />}
                label="Route"
              />
              <LegendItem
                icon={<span className="w-5 h-0.5 rounded-full bg-[#94A3B8] opacity-60" />}
                label="Nav graph"
              />
            </div>
            <div className="bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-md text-[10px] text-gray-400 leading-5">
              <p>Scroll — zoom</p>
              <p>Left Click — pan</p>
              <p>Right Click — rotate 3D</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LegendItem({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex items-center justify-center w-5 shrink-0">{icon}</span>
      <span className="text-[10px] text-gray-500">{label}</span>
    </div>
  );
}
