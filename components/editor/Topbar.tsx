"use client";
import Link from "next/link";
import { useState } from "react";
import { useEditorStore } from "./useEditorStore";

export default function Topbar({ onDelete }: { onDelete: () => void }) {
  const { selectedId, objects, navNodes, exportJSON, clearMap } = useEditorStore();
  const [saved, setSaved] = useState(false);

  const handleClear = () => {
    if (confirm("Are you sure you want to clear the entire map? This action cannot be undone.")) {
      clearMap();
    }
  };

  const handleSave = async () => {
    try {
      const json = exportJSON();

      // Modern approach: Native Save As dialog
      if ('showSaveFilePicker' in window) {
        try {
          const handle = await (window as any).showSaveFilePicker({
            suggestedName: 'mall-seed.json',
            types: [{
              description: 'JSON File',
              accept: {'application/json': ['.json']},
            }],
          });
          const writable = await handle.createWritable();
          await writable.write(json);
          await writable.close();
          
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
          return;
        } catch (err: any) {
          // If the user simply cancelled the dialog, just return
          if (err.name === 'AbortError') return;
          console.error("showSaveFilePicker failed, falling back:", err);
        }
      }

      // Fallback approach
      const blob = new Blob([json], { type: "application/json" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = "mall-seed.json";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      // Flash success state
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error("Save JSON failed:", err);
      alert("Failed to export JSON. Check the browser console for details.");
    }
  };

  return (
    <header className="h-12 shrink-0 flex items-center justify-between px-4 bg-white border-b border-gray-200 shadow-sm z-10">

      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-full bg-[#2563EB] flex items-center justify-center shrink-0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
        </div>
        <span className="text-sm font-semibold text-gray-800 tracking-tight">Indoor Map Editor</span>
        <span className="text-[9px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 border border-gray-200">
          {objects.length} obj · {navNodes.length} nodes
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button onClick={onDelete} disabled={!selectedId}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${selectedId ? "bg-white text-red-500 border-red-200 hover:bg-red-50 hover:border-red-300 shadow-sm" : "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"}`}>
          Delete Node/Obj
        </button>

        <button onClick={handleClear}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shadow-sm transition-all border bg-red-50 text-red-600 border-red-200 hover:bg-red-100 hover:border-red-300 mr-2">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          Clear Map
        </button>

        {/* Save / Download JSON */}
        <button onClick={handleSave}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shadow-sm transition-all border
            ${saved
              ? "bg-emerald-500 text-white border-emerald-600"
              : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300"}`}>
          {saved ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20,6 9,17 4,12" />
              </svg>
              Saved!
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
              </svg>
              Save JSON
            </>
          )}
        </button>

        <Link href="/preview"
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2563EB] text-white border border-[#1d4ed8] hover:bg-[#1d4ed8] transition-all shadow-sm">
          Preview →
        </Link>
      </div>
    </header>
  );
}
