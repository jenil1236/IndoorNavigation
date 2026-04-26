"use client";
import { useEffect, useRef, useCallback, useState } from "react";
import { MapContainer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { EditorMode, ObjectType, EditorObject, NavNode, getMarkerAsset } from "@/types/editor";
import { useEditorStore } from "./useEditorStore";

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

const unrotatePoint = (x: number, z: number, angleDeg: number, cx = MAP_CENTER[0], cz = MAP_CENTER[1]): [number, number] => {
  return rotatePoint(x, z, -angleDeg, cx, cz);
};

const toLatLng = (x: number, z: number, rotation = 0): L.LatLng => {
  const [rx, rz] = rotatePoint(x, z, rotation);
  return L.latLng(-rz, rx);
};

const fromLatLng = (ll: L.LatLng, rotation = 0): [number, number] => {
  return unrotatePoint(ll.lng, -ll.lat, rotation);
};



/* ── Marker icon builder ───────────────────────────────────────────────────── */
function makeMarkerIcon(assetPath: string, isSelected: boolean): L.DivIcon {
  const border = isSelected ? "3px solid #06B6D4" : "2.5px solid white";
  const shadow = isSelected ? "0 0 0 3px rgba(6,182,212,0.4), 0 4px 12px rgba(0,0,0,0.3)" : "0 3px 10px rgba(0,0,0,0.25)";
  return L.divIcon({
    className: "",
    iconSize: [44, 52],
    iconAnchor: [22, 52],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none">
        <div style="
          width:44px;height:44px;border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          background:white;border:${border};
          box-shadow:${shadow};
          display:flex;align-items:center;justify-content:center;overflow:hidden;
        ">
          <img src="${assetPath}" onerror="this.src='/markers/fallback.png'"
            style="width:26px;height:26px;object-fit:contain;transform:rotate(45deg);" />
        </div>
        <div style="width:2px;height:8px;background:${isSelected ? '#06B6D4' : '#9ca3af'};margin-top:-1px;border-radius:1px;"></div>
      </div>`,
  });
}

function makeVerticalIcon(type: "staircase" | "elevator", isSelected: boolean): L.DivIcon {
  const color = type === "elevator" ? "#0284c7" : "#16a34a";
  const border = isSelected ? `3px solid #06B6D4` : `2.5px solid ${color}`;
  const assetPath = type === "elevator" ? "/markers/elevator.png" : "/markers/staircase.png";
  return L.divIcon({
    className: "",
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `
      <div style="
        width:40px;height:40px;border-radius:8px;
        background:${type === "elevator" ? "#e0f2fe" : "#dcfce7"};
        border:${border};
        display:flex;align-items:center;justify-content:center;
        box-shadow:0 2px 8px rgba(0,0,0,0.2);overflow:hidden;
      ">
        <img src="${assetPath}" onerror="this.src='/markers/fallback.png'"
          style="width:28px;height:28px;object-fit:contain;" />
      </div>`,
  });
}

/* ── Inner map component ───────────────────────────────────────────────────── */
interface InnerMapProps {
  mode: EditorMode;
  pendingNodeId: string | null;
  drawPoints: [number, number][];
  onNodeClick: (id: string) => void;
  onEdgeClick: (id: string) => void;
  onNodePlaced: (id: string) => void;
  onObjectClick: (obj: EditorObject) => void;
  onMapClick: (x: number, z: number) => void;
  onMapDblClick: (x: number, z: number) => void;
  onMapReady: (map: L.Map) => void;
}

function InnerMap({ mode, pendingNodeId, drawPoints, onNodeClick, onEdgeClick,
  onNodePlaced, onObjectClick, onMapClick, onMapDblClick, onMapReady }: InnerMapProps) {

  const map = useMap();
  const { floors, activeFloorId, objects, navNodes, navEdges,
    addNavNode, selectObject, selectedId, moveObject, mapRotation } = useEditorStore();

  const floorGroups  = useRef<Map<string, L.LayerGroup>>(new Map());
  const objectLayers = useRef<Map<string, L.Layer>>(new Map());
  const nodeLayers   = useRef<Map<string, L.Marker | L.CircleMarker>>(new Map());
  const edgeLayers   = useRef<Map<string, L.Polyline>>(new Map());
  const previewRef   = useRef<L.Polyline | null>(null);
  const cursorRef    = useRef<[number, number] | null>(null);

  const refs = useRef({ mode, onNodeClick, onEdgeClick, onObjectClick, selectObject, onMapClick, onMapDblClick, onNodePlaced, drawPoints, mapRotation });
  useEffect(() => {
    refs.current = { mode, onNodeClick, onEdgeClick, onObjectClick, selectObject, onMapClick, onMapDblClick, onNodePlaced, drawPoints, mapRotation };
  }, [mode, onNodeClick, onEdgeClick, onObjectClick, selectObject, onMapClick, onMapDblClick, onNodePlaced, drawPoints, mapRotation]);

  useEffect(() => { onMapReady(map); }, [map, onMapReady]);



  // ── Floor groups — only active floor visible ──────────────────────────────
  useEffect(() => {
    // When clearMap fires, floors resets to a single floor. Remove stale groups.
    floorGroups.current.forEach((lg, id) => {
      if (!floors.find((f) => f.id === id)) {
        if (map.hasLayer(lg)) map.removeLayer(lg);
        floorGroups.current.delete(id);
      }
    });
    floors.forEach((floor) => {
      if (!floorGroups.current.has(floor.id)) {
        floorGroups.current.set(floor.id, L.layerGroup());
      }
    });
    floorGroups.current.forEach((lg, id) => {
      if (id === activeFloorId) { if (!map.hasLayer(lg)) lg.addTo(map); }
      else                      { if (map.hasLayer(lg))  map.removeLayer(lg); }
    });
  }, [floors, activeFloorId, map]);

  const removeLayerSafely = useCallback((l: L.Layer) => {
    floorGroups.current.forEach((g) => g.removeLayer(l));
    map.removeLayer(l);
  }, [map]);

  // ── Wipe all layers when clearMap is called (all collections become empty) ─
  useEffect(() => {
    if (objects.length === 0 && navNodes.length === 0 && navEdges.length === 0) {
      objectLayers.current.forEach((l) => { try { removeLayerSafely(l); } catch {} });
      objectLayers.current.clear();
      nodeLayers.current.forEach((l) => { try { removeLayerSafely(l); } catch {} });
      nodeLayers.current.clear();
      edgeLayers.current.forEach((l) => { try { removeLayerSafely(l); } catch {} });
      edgeLayers.current.clear();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objects.length, navNodes.length, navEdges.length]);

  // ── Render objects ────────────────────────────────────────────────────────
  useEffect(() => {
    // Remove deleted
    objectLayers.current.forEach((layer, id) => {
      if (!objects.find((o) => o.id === id)) { removeLayerSafely(layer); objectLayers.current.delete(id); }
    });

    objects.forEach((obj) => {
      const isActive   = obj.floorId === activeFloorId;
      const isSelected = obj.id === selectedId;
      const existing   = objectLayers.current.get(obj.id);
      const group      = floorGroups.current.get(obj.floorId);

      // ── polygon ──
      if (obj.type === "polygon") {
        const pts = (obj.points ?? []).map(([px, pz]) => toLatLng(px, pz, mapRotation));
        if (pts.length < 3) return;

        // Resolve label from linked POI node
        const poiNode = obj.poi_node_id ? navNodes.find((n) => n.id === obj.poi_node_id) : undefined;
        const label = poiNode?.name || obj.name;

        if (existing instanceof L.Polygon) {
          (existing as L.Polygon).setLatLngs(pts);
          existing.setStyle({ fillColor: "#dbeafe", color: isSelected ? "#06B6D4" : "#3b82f6", weight: isSelected ? 2.5 : 1.5 });
          // Update tooltip if label changed
          if (label) {
            if (existing.getTooltip()) {
              existing.setTooltipContent(`<div style="font-size:11px;font-weight:700;color:#1e40af">${label}</div>`);
            } else {
              existing.bindTooltip(`<div style="font-size:11px;font-weight:700;color:#1e40af">${label}</div>`,
                { permanent: true, direction: "center", className: "bg-transparent border-0 shadow-none p-0" });
            }
          } else {
            existing.unbindTooltip();
          }
          return;
        }
        const poly = L.polygon(pts, {
          fillColor: "#dbeafe", color: isSelected ? "#06B6D4" : "#3b82f6",
          weight: isSelected ? 2.5 : 1.5, fillOpacity: 0.35, opacity: 0.8,
        });
        if (label) poly.bindTooltip(`<div style="font-size:11px;font-weight:700;color:#1e40af">${label}</div>`,
          { permanent: true, direction: "center", className: "bg-transparent border-0 shadow-none p-0" });
        poly.on("click", (e) => { L.DomEvent.stopPropagation(e); refs.current.selectObject(obj.id); refs.current.onObjectClick(obj); });
        if (group) group.addLayer(poly); else poly.addTo(map);
        objectLayers.current.set(obj.id, poly);
        return;
      }

      // ── line ──
      if (obj.type === "line") {
        const pts = (obj.points ?? []).map(([px, pz]) => toLatLng(px, pz, mapRotation));
        if (pts.length < 2) return;
        if (existing instanceof L.Polyline && !(existing instanceof L.Polygon)) {
          existing.setLatLngs(pts);
          existing.setStyle({ color: isSelected ? "#06B6D4" : "#6b7280", weight: isSelected ? 4 : 2.5 });
          return;
        }
        const line = L.polyline(pts, { color: isSelected ? "#06B6D4" : "#6b7280", weight: isSelected ? 4 : 2.5 });
        line.on("click", (e) => { L.DomEvent.stopPropagation(e); refs.current.selectObject(obj.id); refs.current.onObjectClick(obj); });
        if (group) group.addLayer(line); else line.addTo(map);
        objectLayers.current.set(obj.id, line);
        return;
      }

      // ── staircase / elevator ──
      if (obj.type === "staircase" || obj.type === "elevator") {
        const pos = obj.position_absolute || [0, 0, 0];
        const ll  = toLatLng(pos[0], pos[2], mapRotation);

        if (existing && existing instanceof L.Marker) {
          (existing as L.Marker).setLatLng(ll);
          (existing as L.Marker).setIcon(makeVerticalIcon(obj.type, isSelected));
          const tooltipContent = `<b>${obj.name ?? obj.type}</b>`;
          if (existing.getTooltip()) {
            existing.setTooltipContent(tooltipContent);
          } else {
            existing.bindTooltip(tooltipContent, { permanent: false, direction: "top" });
          }
          return;
        }
        if (existing) { removeLayerSafely(existing); objectLayers.current.delete(obj.id); }

        const vmarker = L.marker(ll, { icon: makeVerticalIcon(obj.type, isSelected), draggable: isActive });
        vmarker.bindTooltip(`<b>${obj.name ?? obj.type}</b>`, { permanent: false, direction: "top" });
        vmarker.on("click", (e) => { L.DomEvent.stopPropagation(e); refs.current.selectObject(obj.id); refs.current.onObjectClick(obj); });
        vmarker.on("dragend", (e) => {
          const [nx, nz] = fromLatLng((e.target as L.Marker).getLatLng(), refs.current.mapRotation);
          moveObject(obj.id, [nx, 0, nz]);
        });
        if (group) group.addLayer(vmarker); else vmarker.addTo(map);
        objectLayers.current.set(obj.id, vmarker);
        return;
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objects, navNodes, selectedId, activeFloorId, mode, map, mapRotation]);

  // ── Render nav nodes ──────────────────────────────────────────────────────
  useEffect(() => {
    nodeLayers.current.forEach((layer, id) => {
      if (!navNodes.find((n) => n.id === id)) { removeLayerSafely(layer); nodeLayers.current.delete(id); }
    });
    navNodes.forEach((node) => {
      const isActive  = node.floorId === activeFloorId;
      const isPending = node.id === pendingNodeId;
      const isSelected = node.id === selectedId;

      if (!isActive) {
        const ex = nodeLayers.current.get(node.id);
        if (ex) { removeLayerSafely(ex); nodeLayers.current.delete(node.id); }
        return;
      }

      const ll = toLatLng(node.position[0], node.position[2], mapRotation);
      const existing = nodeLayers.current.get(node.id);

      if (node.role === "poi") {
        // Render as Marker
        const assetPath = getMarkerAsset(node.category);
        const markerIsSelected = isPending || isSelected;

        const hoverHtml = `<div style="padding:8px 10px;min-width:130px;max-width:180px;background:#111827;border-radius:10px;border:1px solid #374151;box-shadow:0 4px 16px rgba(0,0,0,0.5)">
          <p style="font-size:12px;font-weight:700;color:#f9fafb;margin:0 0 2px">${node.name || "Marker"}</p>
          ${node.category ? `<p style="font-size:10px;color:#9ca3af;margin:0;text-transform:capitalize">${node.category}</p>` : ""}
          ${node.description ? `<p style="font-size:10px;color:#d1d5db;margin:4px 0 0">${node.description}</p>` : ""}
        </div>`;

        if (existing && existing instanceof L.Marker && !(existing instanceof L.CircleMarker)) {
          existing.setLatLng(ll);
          existing.setIcon(makeMarkerIcon(assetPath, markerIsSelected));
          if (existing.getTooltip()) {
            existing.setTooltipContent(hoverHtml);
          } else {
            existing.bindTooltip(hoverHtml, { permanent: false, direction: "top", className: "border-0 bg-transparent shadow-none p-0", offset: [0, -8] });
          }
          return;
        }
        if (existing) { removeLayerSafely(existing); nodeLayers.current.delete(node.id); }

        const marker = L.marker(ll, { icon: makeMarkerIcon(assetPath, markerIsSelected), draggable: isActive, zIndexOffset: 1000 });
        marker.bindTooltip(hoverHtml, { permanent: false, direction: "top", className: "border-0 bg-transparent shadow-none p-0", offset: [0, -8] });
        marker.on("click", (e) => { L.DomEvent.stopPropagation(e); refs.current.selectObject(node.id); refs.current.onNodeClick(node.id); });
        // NOTE: we need to update node position on dragend, so we call store action updateNavNode instead of moveObject
        marker.on("dragend", (e) => {
          const [nx, nz] = fromLatLng((e.target as L.Marker).getLatLng(), refs.current.mapRotation);
          useEditorStore.getState().updateNavNode(node.id, { position: [nx, 0, nz] });
        });
        marker.addTo(map);
        nodeLayers.current.set(node.id, marker);

      } else {
        // Render as Normal Node
        const color  = isPending ? "#FBBF24" : "#3B82F6";
        const radius = isPending ? 8 : (isSelected ? 7 : 5);

        if (existing && existing instanceof L.CircleMarker) {
          existing.setLatLng(ll);
          existing.setStyle({ fillColor: color, color: isPending ? "#F59E0B" : "#2563EB", radius, fillOpacity: 0.9 });
          return;
        }
        if (existing) { removeLayerSafely(existing); nodeLayers.current.delete(node.id); }

        const marker = L.circleMarker(ll, { radius, fillColor: color, color: isPending ? "#F59E0B" : "#2563EB", weight: 2, fillOpacity: 0.9, opacity: 1 });
        marker.bindTooltip(`<div style="font-size:11px"><b>${node.name || node.role}</b><br/><span style="color:#9ca3af">${node.role}</span></div>`, { direction: "top" });
        marker.on("click", (e) => { L.DomEvent.stopPropagation(e); refs.current.selectObject(node.id); refs.current.onNodeClick(node.id); });
        marker.addTo(map);
        nodeLayers.current.set(node.id, marker);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navNodes, pendingNodeId, selectedId, activeFloorId, map, mapRotation]);

  // ── Render nav edges ──────────────────────────────────────────────────────
  useEffect(() => {
    edgeLayers.current.forEach((layer, id) => {
      if (!navEdges.find((e) => e.id === id)) { removeLayerSafely(layer); edgeLayers.current.delete(id); }
    });
    navEdges.forEach((edge) => {
      const from = navNodes.find((n) => n.id === edge.fromId);
      const to   = navNodes.find((n) => n.id === edge.toId);
      if (!from || !to) return;
      const bothOff = from.floorId !== activeFloorId && to.floorId !== activeFloorId;
      if (bothOff) {
        const ex = edgeLayers.current.get(edge.id);
        if (ex) { removeLayerSafely(ex); edgeLayers.current.delete(edge.id); }
        return;
      }
      const crossFloor = from.floorId !== to.floorId;
      const color = crossFloor ? "#A78BFA" : "#60A5FA";
      const existing = edgeLayers.current.get(edge.id);
      if (existing) {
        existing.setLatLngs([
          toLatLng(from.position[0], from.position[2], mapRotation),
          toLatLng(to.position[0], to.position[2], mapRotation)
        ]);
        existing.setStyle({ color, dashArray: crossFloor ? "6 3" : undefined });
        return;
      }
      const line = L.polyline([
        toLatLng(from.position[0], from.position[2], mapRotation),
        toLatLng(to.position[0], to.position[2], mapRotation)
      ],
        { color, weight: 2, opacity: 0.7, dashArray: crossFloor ? "6 3" : undefined });
      line.on("click", (e) => { L.DomEvent.stopPropagation(e); if (refs.current.mode === "select") refs.current.onEdgeClick(edge.id); });
      line.addTo(map);
      edgeLayers.current.set(edge.id, line);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navEdges, navNodes, activeFloorId, mode, map, mapRotation]);

  // ── Draw preview polyline ─────────────────────────────────────────────────
  useEffect(() => {
    const isDrawing = mode === "drawPolygon" || mode === "drawLine";
    if (!isDrawing || drawPoints.length === 0) {
      if (previewRef.current) { map.removeLayer(previewRef.current); previewRef.current = null; }
      return;
    }
    const pts = drawPoints.map(([px, pz]) => toLatLng(px, pz, mapRotation));
    if (!previewRef.current) {
      previewRef.current = L.polyline(pts, { color: "#06B6D4", weight: 2, dashArray: "6 4", opacity: 0.8 }).addTo(map);
    } else {
      previewRef.current.setLatLngs(pts);
    }
  }, [drawPoints, mode, map, mapRotation]);

  // ── Cursor tracking for draw preview ────────────────────────────────────
  useMapEvents({
    mousemove(e) {
      cursorRef.current = fromLatLng(e.latlng, refs.current.mapRotation);
      if (previewRef.current && refs.current.drawPoints.length > 0) {
        const pts = [...refs.current.drawPoints.map(([px, pz]) => toLatLng(px, pz, refs.current.mapRotation)), e.latlng];
        previewRef.current.setLatLngs(pts);
      }
    },
    click(e) {
      const [x, z] = fromLatLng(e.latlng, refs.current.mapRotation);
      const r = refs.current;
      if (r.mode === "addNode") {
        const id = addNavNode([x, 0, z]); r.onNodePlaced(id);
      } else if (r.mode === "drawPolygon" || r.mode === "drawLine" || r.mode === "placeMarker" || r.mode === "placeStaircase" || r.mode === "placeElevator") {
        r.onMapClick(x, z);
      } else if (r.mode === "select") {
        r.selectObject(null);
      }
    },
    dblclick(e) {
      const [x, z] = fromLatLng(e.latlng, refs.current.mapRotation);
      const r = refs.current;
      if (r.mode === "drawPolygon" || r.mode === "drawLine") { r.onMapDblClick(x, z); }
    },
  });

  // ── Cursor style ──────────────────────────────────────────────────────────
  useEffect(() => {
    const c = map.getContainer();
    const cursorMap: Partial<Record<EditorMode, string>> = {
      addNode: "crosshair", addEdge: "pointer",
      drawPolygon: "crosshair", drawLine: "crosshair",
      placeMarker: "crosshair", placeStaircase: "crosshair", placeElevator: "crosshair",
    };
    c.style.cursor = cursorMap[mode] ?? "";
  }, [mode, map]);

  return null;
}

/* ── Reset view ───────────────────────────────────────────────────────────── */
function ResetView({ mapRef }: { mapRef: React.MutableRefObject<L.Map | null> }) {
  const { objects, navNodes, activeFloorId, mapRotation } = useEditorStore();
  const handleReset = useCallback(() => {
    const m = mapRef.current; if (!m) return;
    const pts: L.LatLng[] = [];
    objects.filter((o) => o.floorId === activeFloorId).forEach((o) => {
      if (o.points) o.points.forEach(([px, pz]) => pts.push(toLatLng(px, pz, mapRotation)));
      else if (o.position_absolute) pts.push(toLatLng(o.position_absolute[0], o.position_absolute[2], mapRotation));
    });
    navNodes.filter((n) => n.floorId === activeFloorId)
      .forEach((n) => pts.push(toLatLng(n.position[0], n.position[2], mapRotation)));
    if (pts.length === 0) m.setView([0, 0], 2);
    else m.fitBounds(L.latLngBounds(pts).pad(0.2));
  }, [objects, navNodes, activeFloorId, mapRef, mapRotation]);

  return (
    <button onClick={handleReset} title="Reset view"
      className="absolute bottom-4 left-4 z-[1000] flex items-center gap-1.5 px-3 py-2 rounded-lg
        bg-white border border-gray-200 shadow-md text-xs font-medium text-gray-700 hover:bg-gray-50 transition-all">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>
      </svg>
      Fit View
    </button>
  );
}

/* ── Public component ─────────────────────────────────────────────────────── */
export interface LeafletEditorMapProps {
  mode: EditorMode;
  pendingNodeId: string | null;
  drawPoints: [number, number][];
  onNodeClick: (id: string) => void;
  onEdgeClick: (id: string) => void;
  onNodePlaced: (id: string) => void;
  onObjectClick: (obj: EditorObject) => void;
  onMapClick: (x: number, z: number) => void;
  onMapDblClick: (x: number, z: number) => void;
}

export default function LeafletEditorMap(props: LeafletEditorMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const handleMapReady = useCallback((map: L.Map) => {
    mapRef.current = map; setMapReady(true);
    const { objects, navNodes, activeFloorId, mapRotation } = useEditorStore.getState();
    const pts: L.LatLng[] = [];
    objects.filter((o) => o.floorId === activeFloorId).forEach((o) => {
      if (o.points) o.points.forEach(([px, pz]) => pts.push(toLatLng(px, pz, mapRotation)));
      else if (o.position_absolute) pts.push(toLatLng(o.position_absolute[0], o.position_absolute[2], mapRotation));
    });
    navNodes.filter((n) => n.floorId === activeFloorId).forEach((n) => pts.push(toLatLng(n.position[0], n.position[2], mapRotation)));
    if (pts.length > 0) map.fitBounds(L.latLngBounds(pts).pad(0.2));
  }, []);

  return (
    <div className="relative w-full h-full">
      <MapContainer center={[0, 0]} zoom={2} minZoom={-2} maxZoom={6}
        zoomSnap={0.5} zoomDelta={0.5} crs={L.CRS.Simple}
        maxBounds={[[-300, -300], [300, 300]]} maxBoundsViscosity={0.8}
        style={{ width: "100%", height: "100%", background: "#f5f1ea" }}
        zoomControl={true} doubleClickZoom={false}>
        <InnerMap {...props} onMapReady={handleMapReady} />
      </MapContainer>

      {mapReady && <ResetView mapRef={mapRef} />}

      {(props.mode === "drawPolygon" || props.mode === "drawLine") && props.drawPoints.length > 0 && (
        <div className="pointer-events-none absolute bottom-4 right-4 z-[1000] bg-black/75 text-white text-[10px] px-3 py-1.5 rounded-lg">
          {props.drawPoints.length} point{props.drawPoints.length !== 1 ? "s" : ""} — double-click to finish
        </div>
      )}
    </div>
  );
}
