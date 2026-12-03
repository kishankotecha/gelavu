"use client";

import React, { useEffect, useRef, useState } from "react";
import { Crosshair, Layers } from "lucide-react";
import "leaflet/dist/leaflet.css";

interface Props {
  center: { lat: number; lng: number };
  zoom?: number;
  marker?: { lat: number; lng: number } | null;
  draggable?: boolean;
  onMarkerDragEnd?: (lat: number, lng: number) => void;
  onMapClick?: (lat: number, lng: number) => void;
  className?: string;
}

const PIN_HTML = `
  <div style="position:relative;width:32px;height:40px;display:flex;align-items:center;justify-content:center;">
    <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:14px;height:5px;background:rgba(0,0,0,0.28);border-radius:50%;filter:blur(1.5px);"></div>
    <svg viewBox="0 0 28 36" width="28" height="36" style="filter:drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <path d="M14 0C6.27 0 0 6.27 0 14c0 9.6 12.2 20.6 13.4 21.7a.9.9 0 0 0 1.2 0C15.8 34.6 28 23.6 28 14 28 6.27 21.73 0 14 0z" fill="#EA4335"/>
      <circle cx="14" cy="14" r="5.5" fill="#8B1A12" opacity="0.28"/>
      <circle cx="14" cy="14" r="4.5" fill="#FFFFFF"/>
    </svg>
  </div>
`;

export function LeafletMap({
  center,
  zoom = 16,
  marker,
  draggable = false,
  onMarkerDragEnd,
  onMapClick,
  className = "relative z-0 isolate h-72 w-full rounded-xl overflow-hidden border border-slate-200 shadow-xs",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Marker | null>(null);
  const streetLayerRef = useRef<import("leaflet").TileLayer | null>(null);
  const satLayerRef = useRef<import("leaflet").TileLayer | null>(null);
  const labelsLayerRef = useRef<import("leaflet").TileLayer | null>(null);
  const [satellite, setSatellite] = useState(false);

  const callbacksRef = useRef({ onMarkerDragEnd, onMapClick });

  useEffect(() => {
    callbacksRef.current = { onMarkerDragEnd, onMapClick };
  }, [onMarkerDragEnd, onMapClick]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Crisp TomTom Map Display tiles (proxied server-side) with OpenStreetMap fallback
      const streetLayer = L.tileLayer("/api/places/tile/street/{z}/{x}/{y}", {
        maxNativeZoom: 19,
        maxZoom: 19,
      });

      // Satellite Imagery + Place Labels (Esri World Imagery capped at native zoom 17 so it never blanks out)
      const satLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { maxNativeZoom: 17, maxZoom: 19 }
      );
      const labelsLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        { maxNativeZoom: 17, maxZoom: 19 }
      );

      streetLayer.addTo(map);
      streetLayerRef.current = streetLayer;
      satLayerRef.current = satLayer;
      labelsLayerRef.current = labelsLayer;

      map.on("click", (e) => {
        callbacksRef.current.onMapClick?.(e.latlng.lat, e.latlng.lng);
      });

      mapRef.current = map;

      if (marker) {
        const icon = L.divIcon({
          className: "gelavu-gmap-pin",
          html: PIN_HTML,
          iconSize: [32, 40],
          iconAnchor: [16, 38],
        });
        const m = L.marker([marker.lat, marker.lng], { icon, draggable }).addTo(map);
        m.on("dragend", () => {
          const pos = m.getLatLng();
          callbacksRef.current.onMarkerDragEnd?.(pos.lat, pos.lng);
        });
        markerRef.current = m;
      }
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch between Street and Satellite layers
  useEffect(() => {
    const map = mapRef.current;
    const street = streetLayerRef.current;
    const sat = satLayerRef.current;
    const labels = labelsLayerRef.current;
    if (!map || !street || !sat || !labels) return;

    if (satellite) {
      if (map.hasLayer(street)) map.removeLayer(street);
      if (!map.hasLayer(sat)) sat.addTo(map);
      if (!map.hasLayer(labels)) labels.addTo(map);
    } else {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (map.hasLayer(labels)) map.removeLayer(labels);
      if (!map.hasLayer(street)) street.addTo(map);
    }
  }, [satellite]);

  // Sync marker position & fly smoothly when coordinates change
  useEffect(() => {
    let active = true;
    async function sync() {
      const map = mapRef.current;
      if (!map) return;
      const L = (await import("leaflet")).default;
      if (!active) return;

      if (marker) {
        if (markerRef.current) {
          markerRef.current.setLatLng([marker.lat, marker.lng]);
        } else {
          const icon = L.divIcon({
            className: "gelavu-gmap-pin",
            html: PIN_HTML,
            iconSize: [32, 40],
            iconAnchor: [16, 38],
          });
          const m = L.marker([marker.lat, marker.lng], { icon, draggable }).addTo(map);
          m.on("dragend", () => {
            const pos = m.getLatLng();
            callbacksRef.current.onMarkerDragEnd?.(pos.lat, pos.lng);
          });
          markerRef.current = m;
        }
        map.flyTo([marker.lat, marker.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
      }
    }
    sync();
    return () => {
      active = false;
    };
  }, [marker?.lat, marker?.lng, draggable]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (marker) {
      map.flyTo([marker.lat, marker.lng], 17, { duration: 0.5 });
      return;
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          map.flyTo([pos.coords.latitude, pos.coords.longitude], 16, { duration: 0.6 });
        },
        () => {
          map.flyTo([center.lat, center.lng], 14, { duration: 0.5 });
        }
      );
    }
  };

  return (
    <div className={className}>
      <div ref={containerRef} className="h-full w-full" />

      {/* Google Maps-style Satellite / Map Toggle (bottom-left) */}
      <button
        type="button"
        onClick={() => setSatellite((s) => !s)}
        className="absolute bottom-3 left-3 z-[450] inline-flex items-center gap-1.5 rounded-lg border border-slate-300/90 bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-slate-800 shadow-md backdrop-blur-xs hover:bg-white cursor-pointer"
      >
        <Layers className="h-3.5 w-3.5 text-coral" />
        <span>{satellite ? "Map" : "Satellite"}</span>
      </button>

      {/* Google Maps-style Recenter / My Location button (top-right) */}
      <button
        type="button"
        onClick={handleRecenter}
        title="Center map"
        aria-label="Center map"
        className="absolute right-2.5 top-2.5 z-[450] grid h-8 w-8 place-items-center rounded-lg border border-slate-300/90 bg-white/95 text-slate-700 shadow-md hover:bg-white hover:text-slate-950 cursor-pointer"
      >
        <Crosshair className="h-4 w-4" />
      </button>
    </div>
  );
}
