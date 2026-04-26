"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { EditorObject, getMarkerAsset } from "@/types/editor";

/* ── Coord helpers ─────────────────────────────────────────────────────────── */
const SCALE = 111000; // ~1 meter per unit in degrees
const toLngLat = (x: number, z: number): [number, number] => [x / SCALE, -z / SCALE];

export default function MapLibrePreviewMap({ pathNodeIds }: { pathNodeIds: string[] }) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  
  const { objects, navNodes, navEdges, activeFloorId, floors } = useEditorStore();
  const [isLoaded, setIsLoaded] = useState(false);

  // ── Initialize Map ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {},
        layers: [{ id: "background", type: "background", paint: { "background-color": "#f1f3f4" } }]
      },
      center: [0.001, -0.0003], // Data is near [0,0] with new scale
      zoom: 18,
      pitch: 60,
      bearing: -20
    });

    map.on("load", () => {
      setIsLoaded(true);
      
      // Add a light source for 3D shadows
      map.setLight({
        anchor: "viewport",
        color: "white",
        intensity: 0.4,
        position: [1.5, 90, 80]
      });
      
      // Add Sources
      map.addSource("indoor-objects", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addSource("nav-edges", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addSource("active-path", { type: "geojson", data: { type: "FeatureCollection", features: [] } });

      // Add Layers
      
      // 1. Fill Extrusion (Rooms)
      map.addLayer({
        id: "room-extrusion",
        type: "fill-extrusion",
        source: "indoor-objects",
        filter: ["==", ["get", "type"], "polygon"],
        paint: {
          "fill-extrusion-color": [
            "case",
            ["boolean", ["feature-state", "hover"], false],
            "#f3f4f6",
            "#ffffff"
          ],
          "fill-extrusion-height": 4,
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.9
        }
      });

      // 2. Room Outlines (top)
      map.addLayer({
        id: "room-outline",
        type: "line",
        source: "indoor-objects",
        filter: ["==", ["get", "type"], "polygon"],
        paint: {
          "line-color": "#dadce0",
          "line-width": 1
        }
      });

      // 3. Simple Lines (Walls/Dividers) - Render as narrow extrusion for "height"
      // Note: MapLibre doesn't extrude lines directly, but we can use a wide line or multiple layers
      map.addLayer({
        id: "line-objects",
        type: "line",
        source: "indoor-objects",
        filter: ["==", ["get", "type"], "line"],
        paint: {
          "line-color": "#4b5563",
          "line-width": 2,
          "line-opacity": 0.8
        }
      });
      
      // Add a second line layer higher up to simulate wall height if needed, 
      // but for now let's just make the polygons look good.

      // 4. Nav Edges (Walkways)
      map.addLayer({
        id: "walkways",
        type: "line",
        source: "nav-edges",
        paint: {
          "line-color": "#a8b8c8",
          "line-width": 8,
          "line-opacity": 0.4,
          "line-blur": 2
        }
      });

      // 5. Active Path
      map.addLayer({
        id: "path-line",
        type: "line",
        source: "active-path",
        layout: {
          "line-cap": "round",
          "line-join": "round"
        },
        paint: {
          "line-color": "#3B82F6",
          "line-width": 4
        }
      });
      
      // Path glow
      map.addLayer({
        id: "path-glow",
        type: "line",
        source: "active-path",
        paint: {
          "line-color": "#60A5FA",
          "line-width": 8,
          "line-opacity": 0.3,
          "line-blur": 4
        }
      });
    });

    mapRef.current = map;
    return () => map.remove();
  }, []);

  // ── Sync Data to Sources ──────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoaded || !mapRef.current) return;
    const map = mapRef.current;
    
    // Sync bearing
    const currentBearing = map.getBearing();
    const targetBearing = useEditorStore.getState().mapRotation;
    if (Math.abs(currentBearing - targetBearing) > 0.1) {
      map.setBearing(targetBearing);
    }

    // 1. Objects Source
    const objectFeatures = objects
      .filter(o => o.floorId === activeFloorId)
      .map(obj => {
        if (obj.type === "polygon") {
          return {
            type: "Feature",
            properties: { id: obj.id, type: "polygon", name: obj.name },
            geometry: {
              type: "Polygon",
              coordinates: [ obj.points && obj.points.length > 0 ? [...obj.points.map(([x, z]) => toLngLat(x, z)), toLngLat(obj.points[0][0], obj.points[0][1])] : [] ]
            }
          };
        }
        if (obj.type === "line") {
          return {
            type: "Feature",
            properties: { id: obj.id, type: "line", name: obj.name },
            geometry: {
              type: "LineString",
              coordinates: (obj.points ?? []).map(([x, z]) => toLngLat(x, z))
            }
          };
        }
        return null;
      }).filter(Boolean);
    
    (map.getSource("indoor-objects") as maplibregl.GeoJSONSource).setData({
      type: "FeatureCollection",
      features: objectFeatures as any
    });

    // 2. Nav Edges Source
    const edgeFeatures = navEdges
      .filter(e => {
        const from = navNodes.find(n => n.id === e.fromId);
        const to = navNodes.find(n => n.id === e.toId);
        return from?.floorId === activeFloorId || to?.floorId === activeFloorId;
      })
      .map(e => {
        const from = navNodes.find(n => n.id === e.fromId);
        const to = navNodes.find(n => n.id === e.toId);
        if (!from || !to) return null;
        return {
          type: "Feature",
          properties: { id: e.id },
          geometry: {
            type: "LineString",
            coordinates: [toLngLat(from.position[0], from.position[2]), toLngLat(to.position[0], to.position[2])]
          }
        };
      }).filter(Boolean);

    (map.getSource("nav-edges") as maplibregl.GeoJSONSource).setData({
      type: "FeatureCollection",
      features: edgeFeatures as any
    });

    // 3. Active Path Source
    const pathCoords: [number, number][] = [];
    pathNodeIds.forEach(id => {
      const node = navNodes.find(n => n.id === id);
      if (node && node.floorId === activeFloorId) {
        pathCoords.push(toLngLat(node.position[0], node.position[2]));
      }
    });

    (map.getSource("active-path") as maplibregl.GeoJSONSource).setData({
      type: "Feature",
      geometry: { type: "LineString", coordinates: pathCoords }
    } as any);

    // 4. Markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    navNodes.filter(n => n.floorId === activeFloorId).forEach(node => {
      const el = document.createElement("div");
      if (node.role === "poi") {
        const assetPath = getMarkerAsset(node.category);
        const onPath = pathNodeIds.includes(node.id);
        el.className = "cursor-pointer";
        el.innerHTML = `
          <div style="display:flex;flex-direction:column;align-items:center;">
            <div style="width:32px;height:32px;border-radius:50%;background:white;border:2px solid ${onPath ? '#3B82F6' : '#9ca3af'};box-shadow:0 2px 8px rgba(0,0,0,0.2);display:flex;align-items:center;justify-content:center;overflow:hidden;">
              <img src="${assetPath}" style="width:18px;height:18px;object-fit:contain;" />
            </div>
            <div style="width:2px;height:6px;background:${onPath ? '#3B82F6' : '#9ca3af'};"></div>
          </div>
        `;

        // Tooltip logic
        const popup = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: [0, -35],
          className: "custom-preview-popup"
        }).setHTML(`
          <div style="padding:8px 10px;min-width:140px;max-width:200px;background:#111827;border-radius:10px;border:1px solid #374151;box-shadow:0 4px 16px rgba(0,0,0,0.5);font-family:sans-serif;">
            <p style="font-size:12px;font-weight:700;color:#f9fafb;margin:0 0 2px">${node.name || "POI"}</p>
            ${node.category ? `<p style="font-size:10px;color:#9ca3af;margin:0;text-transform:capitalize">${node.category}</p>` : ""}
            ${node.description ? `<p style="font-size:10px;color:#d1d5db;margin:4px 0 0;line-height:1.4">${node.description}</p>` : ""}
            <div style="margin-top:6px;padding-top:6px;border-top:1px solid #374151;display:flex;justify-between;align-items:center;">
               <span style="font-size:9px;color:#6b7280;text-transform:uppercase;letter-spacing:0.05em">Floor ${node.floorId}</span>
            </div>
          </div>
        `);

        el.addEventListener("mouseenter", () => popup.setLngLat(toLngLat(node.position[0], node.position[2])).addTo(map));
        el.addEventListener("mouseleave", () => popup.remove());

      } else {
        const onPath = pathNodeIds.includes(node.id);
        if (!onPath) return; // Only show junction markers if they are on path
        el.className = "w-3 h-3 rounded-full border-2 border-white shadow-sm";
        el.style.backgroundColor = "#EF4444";
      }

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(toLngLat(node.position[0], node.position[2]))
        .addTo(map);
      
      markersRef.current.push(marker);
    });

    // Fit view on load or floor change if no path
    if (pathNodeIds.length === 0) {
      const pts = objectFeatures.flatMap(f => {
        const g = (f!.geometry as any);
        return g.type === "Polygon" ? g.coordinates[0] : g.coordinates;
      });
      if (pts.length > 0) {
        const bounds = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
        map.fitBounds(bounds, { padding: 50, duration: 1000 });
      }
    } else {
      // Fit to path
      const pts = pathCoords;
      if (pts.length > 0) {
        const bounds = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
        map.fitBounds(bounds, { padding: 100, duration: 1000 });
      }
    }

  }, [isLoaded, objects, navNodes, navEdges, activeFloorId, pathNodeIds, useEditorStore((s) => s.mapRotation)]);

  const { setActiveFloor } = useEditorStore();
  const sortedFloors = [...floors].sort((a, b) => b.level - a.level);

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainerRef} className="w-full h-full" />
      
      <style jsx global>{`
        .custom-preview-popup .maplibregl-popup-content {
          background: transparent;
          border: none;
          box-shadow: none;
          padding: 0;
        }
        .custom-preview-popup .maplibregl-popup-tip {
          display: none;
        }
      `}</style>
      
      {/* Floor switcher — left vertical strip */}
      <div className="absolute top-1/2 left-4 -translate-y-1/2 z-10 flex flex-col gap-1.5">
        {sortedFloors.map((floor) => (
          <button 
            key={floor.id} 
            onClick={() => setActiveFloor(floor.id)}
            title={floor.label}
            className={`w-9 h-9 rounded-lg text-xs font-bold border shadow-md transition-all
              ${activeFloorId === floor.id
                ? "bg-[#2563EB] text-white border-[#1d4ed8] scale-105"
                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"}`}
          >
            {floor.level}
          </button>
        ))}
      </div>

      {/* Reset view */}
      <button onClick={() => {
        if (!mapRef.current) return;
        const map = mapRef.current;
        const { objects, navNodes, activeFloorId: fid } = useEditorStore.getState();
        const objectFeatures = objects
          .filter(o => o.floorId === fid)
          .map(obj => {
            if (obj.type === "polygon") {
              return { type: "Feature", geometry: { type: "Polygon", coordinates: [obj.points ? obj.points.map(([x, z]) => toLngLat(x, z)) : []] } };
            }
            if (obj.type === "line") {
              return { type: "Feature", geometry: { type: "LineString", coordinates: (obj.points ?? []).map(([x, z]) => toLngLat(x, z)) } };
            }
            return null;
          }).filter(Boolean);

        const pts = objectFeatures.flatMap(f => {
          const g = (f!.geometry as any);
          return g.type === "Polygon" ? g.coordinates[0] : g.coordinates;
        });

        if (pts.length > 0) {
          const bounds = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
          map.fitBounds(bounds, { padding: 50, duration: 1000 });
        }
      }}
        className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 px-3 py-2 rounded-lg
          bg-white border border-gray-200 shadow-md text-xs font-medium text-gray-700 hover:bg-gray-50 transition-all">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>
        </svg>
        Fit View
      </button>

      {/* 3D controls reminder */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <div className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-lg px-3 py-2 shadow-sm text-[10px] text-gray-500 font-medium">
          <p>🖱️ Right-click + drag to rotate 3D</p>
          <p>🖱️ Left-click + drag to pan</p>
          <p>🖱️ Scroll to zoom</p>
        </div>
      </div>
    </div>
  );
}
