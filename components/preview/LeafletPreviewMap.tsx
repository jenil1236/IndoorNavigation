"use client";
import { useEffect, useRef, useCallback, useState } from "react";
import { MapContainer, useMap } from "react-leaflet";
import L from "leaflet";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { EditorObject, getMarkerAsset } from "@/types/editor";

/* ── Coord helpers ─────────────────────────────────────────────────────────── */
const MAP_CENTER: [number, number] = [120, 40];

const rotatePoint = (x: number, z: number, angleDeg: number, cx = MAP_CENTER[0], cz = MAP_CENTER[1]): [number, number] => {
  if (angleDeg === 0) return [x, z];
  const angleRad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const dx = x - cx;
  const dz = z - cz;
  return [
    dx * cos - dz * sin + cx,
    dx * sin + dz * cos + cz
  ];
};

const toLatLng = (x: number, z: number, rotation = 0): L.LatLng => {
  const [rx, rz] = rotatePoint(x, z, rotation);
  return L.latLng(-rz, rx);
};



/* ── Marker icon for preview ───────────────────────────────────────────────── */
function makePreviewMarkerIcon(assetPath: string, isOnPath: boolean): L.DivIcon {
  const ring = isOnPath ? "3px solid #3B82F6" : "2.5px solid white";
  const glow = isOnPath ? "0 0 0 3px rgba(59,130,246,0.35), 0 4px 12px rgba(0,0,0,0.3)" : "0 3px 10px rgba(0,0,0,0.22)";
  return L.divIcon({
    className: "",
    iconSize: [40, 48],
    iconAnchor: [20, 48],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none">
        <div style="width:40px;height:40px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);
          background:white;border:${ring};box-shadow:${glow};
          display:flex;align-items:center;justify-content:center;overflow:hidden;">
          <img src="${assetPath}" onerror="this.src='/markers/fallback.png'"
            style="width:24px;height:24px;object-fit:contain;transform:rotate(45deg);" />
        </div>
        <div style="width:2px;height:7px;background:${isOnPath ? '#3B82F6' : '#9ca3af'};margin-top:-1px;border-radius:1px;"></div>
      </div>`,
  });
}

function makeVerticalIcon(type: "staircase" | "elevator"): L.DivIcon {
  const color = type === "elevator" ? "#0284c7" : "#16a34a";
  const assetPath = type === "elevator" ? "/markers/elevator.png" : "/markers/staircase.png";
  return L.divIcon({
    className: "",
    iconSize: [34, 34], iconAnchor: [17, 17],
    html: `<div style="width:34px;height:34px;border-radius:7px;background:${type === "elevator" ? "#e0f2fe" : "#dcfce7"};
      border:2px solid ${color};display:flex;align-items:center;justify-content:center;
      box-shadow:0 2px 6px rgba(0,0,0,0.18);overflow:hidden;">
      <img src="${assetPath}" onerror="this.src='/markers/fallback.png'" style="width:22px;height:22px;object-fit:contain;" />
    </div>`,
  });
}

function makePinIcon(): L.DivIcon {
  return L.divIcon({
    className: "", iconSize: [24, 32], iconAnchor: [12, 32],
    html: `<div style="width:24px;height:24px;background:#DC2626;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2.5px solid #b91c1c;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.35);">
      <div style="width:8px;height:8px;background:rgba(255,255,255,0.9);border-radius:50%;transform:rotate(45deg);"></div>
    </div>`,
  });
}

function makeStartIcon(): L.DivIcon {
  return L.divIcon({
    className: "", iconSize: [20, 20], iconAnchor: [10, 10],
    html: `<div style="width:20px;height:20px;position:relative;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:20px;height:20px;border-radius:50%;background:#3B82F6;opacity:0.25;"></div>
      <div style="width:12px;height:12px;border-radius:50%;background:#3B82F6;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3);position:relative;"></div>
    </div>`,
  });
}

/* ── Inner preview map ─────────────────────────────────────────────────────── */
function PreviewInnerMap({ pathNodeIds, activeFloorId, onMapReady }: {
  pathNodeIds: string[];
  activeFloorId: string;
  onMapReady: (map: L.Map) => void;
}) {
  const map = useMap();
  const { objects, navNodes, navEdges, mapRotation } = useEditorStore();
  const layersRef = useRef<L.Layer[]>([]);

  useEffect(() => { onMapReady(map); }, [map, onMapReady]);



  useEffect(() => {
    layersRef.current.forEach((l) => map.removeLayer(l));
    layersRef.current = [];

    const pathSet = new Set(pathNodeIds);
    const startId = pathNodeIds[0];
    const endId   = pathNodeIds[pathNodeIds.length - 1];

    /* ── Objects (active floor only) ── */
    objects.filter((obj) => obj.floorId === activeFloorId).forEach((obj: EditorObject) => {
      if (obj.type === "polygon") {
        const pts = (obj.points ?? []).map(([px, pz]) => toLatLng(px, pz, mapRotation));
        if (pts.length < 3) return;
        const poly = L.polygon(pts, {
          fillColor: "#ebedf0", color: "#dadce0", weight: 1.5, fillOpacity: 1, opacity: 1,
        });
        const poiNode = obj.poi_node_id ? navNodes.find((n) => n.id === obj.poi_node_id) : undefined;
        const label = poiNode?.name || obj.name;
        
        if (label) {
          poly.bindTooltip(`<div style="font-size:11px;font-weight:700;color:#1e40af">${label}</div>`,
            { permanent: true, direction: "center", className: "bg-transparent border-0 shadow-none p-0" });
        }
        poly.addTo(map); layersRef.current.push(poly);
        return;
      }

      if (obj.type === "line") {
        const pts = (obj.points ?? []).map(([px, pz]) => toLatLng(px, pz, mapRotation));
        if (pts.length < 2) return;

        // If it's a boundary wall, render as a white-filled polygon for the floor
        if (obj.name?.toLowerCase().includes("wall") && pts.length >= 3) {
          const wallPoly = L.polygon(pts, {
            fillColor: "#ffffff", color: "#dadce0", weight: 1.5, fillOpacity: 1, opacity: 1,
          });
          wallPoly.addTo(map); layersRef.current.push(wallPoly);
          return;
        }

        const line = L.polyline(pts, { color: "#6b7280", weight: 2, opacity: 0.7 });
        line.addTo(map); layersRef.current.push(line);
        return;
      }

      if (obj.type === "staircase" || obj.type === "elevator") {
        const pos = obj.position_absolute || [0, 0, 0];
        const vm  = L.marker(toLatLng(pos[0], pos[2], mapRotation), { icon: makeVerticalIcon(obj.type) });
        vm.bindTooltip(`<b>${obj.name ?? obj.type}</b>`, { direction: "top" });
        vm.addTo(map); layersRef.current.push(vm);
        return;
      }
    });

    /* ── Background nav edges (active floor) ── */
    navEdges.forEach((edge) => {
      const from = navNodes.find((n) => n.id === edge.fromId);
      const to   = navNodes.find((n) => n.id === edge.toId);
      if (!from || !to) return;
      if (from.floorId !== activeFloorId && to.floorId !== activeFloorId) return;
      const onPath = pathSet.has(edge.fromId) && pathSet.has(edge.toId);
      const pts = [
        toLatLng(from.position[0], from.position[2], mapRotation),
        toLatLng(to.position[0], to.position[2], mapRotation)
      ];
      const border = L.polyline(pts, { color: "#9aa8b8", weight: 12, opacity: 1, lineCap: "round", lineJoin: "round" });
      const walkway = L.polyline(pts, { color: "#a8b8c8", weight: 10, opacity: 1, lineCap: "round", lineJoin: "round" });
      border.addTo(map); layersRef.current.push(border);
      walkway.addTo(map); layersRef.current.push(walkway);
    });

    /* ── Path line ── */
    if (pathNodeIds.length > 1) {
      const segments: L.LatLng[][] = [];
      let currentSegment: L.LatLng[] = [];

      for (let i = 0; i < pathNodeIds.length; i++) {
        const id = pathNodeIds[i];
        const node = navNodes.find((n) => n.id === id);
        if (!node) continue;

        if (node.floorId === activeFloorId) {
          currentSegment.push(toLatLng(node.position[0], node.position[2], mapRotation));
        } else {
          if (currentSegment.length > 0) {
            segments.push(currentSegment);
            currentSegment = [];
          }
        }
      }
      if (currentSegment.length > 0) segments.push(currentSegment);

      segments.forEach((pathPts) => {
        if (pathPts.length < 2) return;
        [
          L.polyline(pathPts, { color: "#51d1f0", weight: 4, opacity: 1, lineCap: "round", lineJoin: "round" }),
        ].forEach((l) => { l.addTo(map); layersRef.current.push(l); });

        const animLine = L.polyline(pathPts, { color: "white", weight: 2, opacity: 0.7, dashArray: "8 16", dashOffset: "0" });
        animLine.addTo(map);
        setTimeout(() => {
          const el = (animLine as any)._path as SVGPathElement | null;
          if (el) el.style.animation = "dashScroll 0.8s linear infinite";
        }, 100);
        layersRef.current.push(animLine);
      });
    }

    /* ── Start / end markers ── */
    if (startId) {
      const n = navNodes.find((n) => n.id === startId);
      if (n) {
        const m = L.marker(toLatLng(n.position[0], n.position[2], mapRotation), { icon: makeStartIcon(), zIndexOffset: 1000 });
        if (n.name) m.bindTooltip(n.name, { direction: "top" });
        m.addTo(map); layersRef.current.push(m);
      }
    }
    if (endId && endId !== startId) {
      const n = navNodes.find((n) => n.id === endId);
      if (n) {
        const m = L.marker(toLatLng(n.position[0], n.position[2], mapRotation), { icon: makePinIcon(), zIndexOffset: 1000 });
        if (n.name) m.bindTooltip(n.name, { direction: "top" });
        m.addTo(map); layersRef.current.push(m);
      }
    }

    /* ── Nav nodes (active floor) ── */
    navNodes.filter((n) => n.floorId === activeFloorId).forEach((node) => {
      if (node.id === startId || node.id === endId) return;
      const onPath = pathSet.has(node.id);
      
      if (node.role === "poi") {
        const assetPath = getMarkerAsset(node.category);
        const marker = L.marker(toLatLng(node.position[0], node.position[2], mapRotation), { icon: makePreviewMarkerIcon(assetPath, onPath) });
        // Hover-reveal tooltip
        const html = `<div style="padding:8px 10px;min-width:130px;max-width:180px;background:#111827;border-radius:10px;border:1px solid #374151;box-shadow:0 4px 16px rgba(0,0,0,0.5)">
          <p style="font-size:12px;font-weight:700;color:#f9fafb;margin:0 0 2px">${node.name || "POI"}</p>
          ${node.category ? `<p style="font-size:10px;color:#9ca3af;margin:0;text-transform:capitalize">${node.category}</p>` : ""}
          ${node.description ? `<p style="font-size:10px;color:#d1d5db;margin:4px 0 0">${node.description}</p>` : ""}
        </div>`;
        marker.bindTooltip(html, { permanent: false, direction: "top", className: "border-0 bg-transparent shadow-none p-0", offset: [0, -8] });
        marker.addTo(map); layersRef.current.push(marker);
        return;
      }

      // Normal node
      const circle = L.circleMarker(toLatLng(node.position[0], node.position[2], mapRotation), {
        radius: onPath ? 4.5 : 3,
        fillColor: onPath ? "#EF4444" : "#94A3B8",
        color: onPath ? "#FFFFFF" : "#64748B",
        weight: onPath ? 2 : 1, fillOpacity: onPath ? 1 : 0.3, opacity: onPath ? 1 : 0.4,
      });
      circle.bindTooltip(`<div style="font-size:11px"><b>${node.name || node.role}</b><br/><span style="color:#9ca3af">${node.role}</span></div>`, { direction: "top" });
      circle.addTo(map); layersRef.current.push(circle);
    });

    /* ── Fit path ── */
    if (pathNodeIds.length > 0) {
      const pts = pathNodeIds.map((id) => navNodes.find((n) => n.id === id))
        .filter(Boolean).map((n) => toLatLng(n!.position[0], n!.position[2], mapRotation));
      if (pts.length > 0) map.fitBounds(L.latLngBounds(pts).pad(0.25), { animate: true });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathNodeIds, activeFloorId, objects, navNodes, navEdges, map, mapRotation]);

  return null;
}

/* ── Public component ──────────────────────────────────────────────────────── */
export default function LeafletPreviewMap({ pathNodeIds }: { pathNodeIds: string[] }) {
  const mapRef = useRef<L.Map | null>(null);
  const { floors, activeFloorId, setActiveFloor } = useEditorStore();
  const [localFloorId, setLocalFloorId] = useState(activeFloorId);

  const handleMapReady = useCallback((map: L.Map) => {
    mapRef.current = map;
    const { objects, navNodes, activeFloorId: fid, mapRotation } = useEditorStore.getState();
    const pts: L.LatLng[] = [];
    objects.filter((o) => o.floorId === fid).forEach((o) => {
      if (o.points) o.points.forEach(([px, pz]) => pts.push(toLatLng(px, pz, mapRotation)));
      else if (o.position_absolute) pts.push(toLatLng(o.position_absolute[0], o.position_absolute[2], mapRotation));
    });
    navNodes.filter((n) => n.floorId === fid).forEach((n) => pts.push(toLatLng(n.position[0], n.position[2], mapRotation)));
    if (pts.length > 0) map.fitBounds(L.latLngBounds(pts).pad(0.15));
  }, []);

  const handleFloorChange = (id: string) => { setLocalFloorId(id); setActiveFloor(id); };
  const sorted = [...floors].sort((a, b) => b.level - a.level);

  return (
    <div className="relative w-full h-full">
      <MapContainer center={[0, 0]} zoom={2} minZoom={-2} maxZoom={6}
        zoomSnap={0.5} crs={L.CRS.Simple}
        maxBounds={[[-300, -300], [300, 300]]} maxBoundsViscosity={0.8}
        style={{ width: "100%", height: "100%", background: "#f1f3f4" }}
        zoomControl={true} doubleClickZoom={false}>
        <PreviewInnerMap pathNodeIds={pathNodeIds} activeFloorId={localFloorId} onMapReady={handleMapReady} />
      </MapContainer>

      {/* Floor switcher — left vertical strip */}
      <div className="absolute top-1/2 left-4 -translate-y-1/2 z-[1000] flex flex-col gap-1.5">
        {sorted.map((floor) => (
          <button key={floor.id} onClick={() => handleFloorChange(floor.id)}
            title={floor.label}
            className={`w-9 h-9 rounded-lg text-xs font-bold border shadow-md transition-all
              ${localFloorId === floor.id
                ? "bg-[#2563EB] text-white border-[#1d4ed8] scale-105"
                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"}`}>
            {floor.level}
          </button>
        ))}
      </div>

      {/* Reset view */}
      <button onClick={() => {
        const map = mapRef.current; if (!map) return;
        const { objects, navNodes, mapRotation } = useEditorStore.getState();
        const pts: L.LatLng[] = [];
        objects.filter((o) => o.floorId === localFloorId).forEach((o) => {
          if (o.points) o.points.forEach(([px, pz]) => pts.push(toLatLng(px, pz, mapRotation)));
          else if (o.position_absolute) pts.push(toLatLng(o.position_absolute[0], o.position_absolute[2], mapRotation));
        });
        navNodes.filter((n) => n.floorId === localFloorId).forEach((n) => pts.push(toLatLng(n.position[0], n.position[2], mapRotation)));
        if (pts.length > 0) map.fitBounds(L.latLngBounds(pts).pad(0.15)); else map.setView([0, 0], 2);
      }}
        className="absolute bottom-4 left-4 z-[1000] flex items-center gap-1.5 px-3 py-2 rounded-lg
          bg-white border border-gray-200 shadow-md text-xs font-medium text-gray-700 hover:bg-gray-50 transition-all">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>
        </svg>
        Fit View
      </button>
    </div>
  );
}
