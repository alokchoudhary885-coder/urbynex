"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  CITY_CENTERS,
  CITY_LANDMARKS,
  resolveEdgeColor,
  type CityMapProps,
  type SelectedEdge,
} from "./mapShared";
import { EdgeInspectorCard } from "./EdgeInspectorCard";
import {
  GOOGLE_MAPS_STORAGE_KEY,
  loadGoogleMapsApi,
  onGoogleMapsAuthFailure,
  resolveGoogleMapsApiKey,
  type GMapDataFeature,
  type GMapInfoWindow,
  type GMapInstance,
  type GMapMarker,
  type GMapTrafficLayer,
  type GMapTypeStyle,
} from "@/lib/maps/googleMapsLoader";

export type GoogleBasemapMode = "hybrid" | "satellite" | "roadmap" | "dark";

// Command Center dark night style for Google Maps roadmap mode
const DARK_GMAP_STYLES: GMapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#06111C" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#06111C" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8DA5B5" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#0B1D2B" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1B3445" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#13324A" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#00B8D9" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#030B14" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#0A2029" }] },
];

function extractEdgeFromFeature(feat: GMapDataFeature): SelectedEdge {
  return {
    edge_id: String(feat.getProperty("edge_id") || ""),
    name: String(feat.getProperty("name") || "Urban Arterial"),
    highway: String(feat.getProperty("highway") || "road"),
    length_m: Number(feat.getProperty("length_m") || 0),
    speed_kmh: Number(feat.getProperty("speed_kmh") || 40),
    lanes: Number(feat.getProperty("lanes") || 1),
    capacity: Number(feat.getProperty("capacity") || 1800),
  };
}

interface GoogleCityMapProps extends CityMapProps {
  onSwitchToMapLibre?: () => void;
}

export function GoogleCityMap({
  networkId,
  initialCenter,
  initialZoom = 14,
  colorMode = "highway",
  selectedEdgeIds = [],
  onEdgeSelect,
  onEdgeDeselect,
  heightClass = "h-[650px]",
  flyToTarget = null,
  onSwitchToMapLibre,
}: GoogleCityMapProps) {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<GMapInstance | null>(null);
  const trafficLayerRef = useRef<GMapTrafficLayer | null>(null);
  const infoWindowRef = useRef<GMapInfoWindow | null>(null);
  const markersRef = useRef<GMapMarker[]>([]);
  const geoFeaturesRef = useRef<GMapDataFeature[]>([]);
  const selectedIdsRef = useRef<Set<string>>(new Set(selectedEdgeIds));
  const showTwinNetworkRef = useRef<boolean>(true);
  const colorModeRef = useRef(colorMode);

  const envHasKey = Boolean((process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "").trim());

  const [apiKey, setApiKey] = useState<string>(() => resolveGoogleMapsApiKey());
  const [keyInput, setKeyInput] = useState<string>("");
  const [editingKey, setEditingKey] = useState<boolean>(false);
  const [basemap, setBasemap] = useState<GoogleBasemapMode>("hybrid");
  const [showLiveTraffic, setShowLiveTraffic] = useState<boolean>(true);
  const [showTwinNetwork, setShowTwinNetwork] = useState<boolean>(true);
  const [isTilt3D, setIsTilt3D] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [featureCount, setFeatureCount] = useState<number>(0);
  const [hoveredEdge, setHoveredEdge] = useState<SelectedEdge | null>(null);

  useEffect(() => {
    selectedIdsRef.current = new Set(selectedEdgeIds);
    colorModeRef.current = colorMode;
    showTwinNetworkRef.current = showTwinNetwork;

    if (mapRef.current) {
      mapRef.current.data.setStyle((feature) => {
        if (!showTwinNetworkRef.current) {
          return { strokeOpacity: 0, strokeWeight: 0 };
        }
        const edgeId = String(feature.getProperty("edge_id") || "");
        const isSelected = selectedIdsRef.current.has(edgeId);
        const color = isSelected
          ? "#FF1744"
          : resolveEdgeColor(colorModeRef.current, {
              highway: String(feature.getProperty("highway") || ""),
              speed_kmh: Number(feature.getProperty("speed_kmh") || 40),
              capacity: Number(feature.getProperty("capacity") || 1800),
            });
        return {
          strokeColor: color,
          strokeWeight: isSelected ? 5 : 2.5,
          strokeOpacity: isSelected ? 1 : 0.85,
        };
      });
    }
  }, [selectedEdgeIds, colorMode, showTwinNetwork]);

  // Listen for invalid/restricted Google Maps key failures
  useEffect(() => {
    return onGoogleMapsAuthFailure(() => {
      setLoadError(
        "Google Maps authentication failed. Verify your API key has Maps JavaScript API enabled and billing active.",
      );
      setLoading(false);
    });
  }, []);

  // Load Google Maps + network GeoJSON when apiKey or networkId changes
  useEffect(() => {
    if (!apiKey || !mapContainer.current) return;
    let cancelled = false;

    const init = async () => {
      try {
        setLoading(true);
        setLoadError(null);

        const google = await loadGoogleMapsApi(apiKey);
        if (cancelled || !mapContainer.current) return;

        const centerTuple =
          initialCenter ?? CITY_CENTERS[networkId] ?? CITY_CENTERS.jaipur_v1;
        const centerLatLng = { lat: centerTuple[1], lng: centerTuple[0] };

        const map = new google.maps.Map(mapContainer.current, {
          center: centerLatLng,
          zoom: initialZoom,
          mapTypeId: basemap === "dark" ? "roadmap" : basemap,
          tilt: isTilt3D ? 45 : 0,
          heading: isTilt3D ? -18 : 0,
          styles: basemap === "dark" ? DARK_GMAP_STYLES : undefined,
          mapTypeControl: false,
          streetViewControl: true,
          fullscreenControl: false,
        });
        mapRef.current = map;

        const trafficLayer = new google.maps.TrafficLayer();
        trafficLayer.setMap(showLiveTraffic ? map : null);
        trafficLayerRef.current = trafficLayer;

        const infoWindow = new google.maps.InfoWindow();
        infoWindowRef.current = infoWindow;

        // Add city landmark markers
        markersRef.current.forEach((m) => m.setMap(null));
        markersRef.current = [];
        const landmarks = CITY_LANDMARKS[networkId] ?? CITY_LANDMARKS.jaipur_v1 ?? [];
        landmarks.forEach((lm) => {
          const marker = new google.maps.Marker({
            position: { lat: lm.coords[1], lng: lm.coords[0] },
            map,
            title: `${lm.name} — ${lm.category}`,
            label: {
              text: lm.name,
              color: "#EAF3F8",
              fontSize: "10px",
              fontWeight: "bold",
            },
          });
          marker.addListener("click", () => {
            map.panTo({ lat: lm.coords[1], lng: lm.coords[0] });
            map.setZoom(16);
          });
          markersRef.current.push(marker);
        });

        // Style GeoJSON overlay
        map.data.setStyle((feature) => {
          if (!showTwinNetworkRef.current) {
            return { strokeOpacity: 0, strokeWeight: 0 };
          }
          const edgeId = String(feature.getProperty("edge_id") || "");
          const isSelected = selectedIdsRef.current.has(edgeId);
          const color = isSelected
            ? "#FF1744"
            : resolveEdgeColor(colorModeRef.current, {
                highway: String(feature.getProperty("highway") || ""),
                speed_kmh: Number(feature.getProperty("speed_kmh") || 40),
                capacity: Number(feature.getProperty("capacity") || 1800),
              });
          return {
            strokeColor: color,
            strokeWeight: isSelected ? 5 : 2.5,
            strokeOpacity: isSelected ? 1 : 0.85,
          };
        });

        map.data.addListener("mouseover", (ev) => {
          setHoveredEdge(extractEdgeFromFeature(ev.feature));
        });

        map.data.addListener("mouseout", () => {
          setHoveredEdge(null);
        });

        map.data.addListener("click", (ev) => {
          const edge = extractEdgeFromFeature(ev.feature);
          if (selectedIdsRef.current.has(edge.edge_id)) {
            selectedIdsRef.current.delete(edge.edge_id);
            onEdgeDeselect?.(edge.edge_id);
          } else {
            selectedIdsRef.current.add(edge.edge_id);
            onEdgeSelect?.(edge);
          }

          if (ev.latLng) {
            const isSel = selectedIdsRef.current.has(edge.edge_id);
            infoWindow.setContent(`
              <div style="font-family:sans-serif;font-size:11px;color:#06111C;min-width:190px;">
                <div style="font-weight:700;font-size:12px;margin-bottom:2px;">${edge.name}</div>
                <div style="font-size:10px;color:#475569;margin-bottom:4px;">${edge.highway} · ${edge.edge_id}</div>
                <div>Speed: <b>${edge.speed_kmh} km/h</b> | Lanes: <b>${edge.lanes}</b></div>
                <div>Capacity: <b>${edge.capacity} veh/h</b> | Length: <b>${edge.length_m.toFixed(1)} m</b></div>
                <div style="margin-top:4px;font-weight:600;color:${isSel ? "#D32F2F" : "#00796B"}">
                  ${isSel ? "● Targeted for Scenario" : "○ Click to toggle intervention"}
                </div>
              </div>
            `);
            infoWindow.setPosition({ lat: ev.latLng.lat(), lng: ev.latLng.lng() });
            infoWindow.open(map);
          }
        });

        // Fetch Urbynex GeoJSON network overlay from FastAPI backend
        const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
        const res = await fetch(`${apiUrl}/api/networks/${networkId}/geojson`);
        if (res.ok && !cancelled) {
          const geojsonData = (await res.json()) as {
            features?: unknown[];
            bbox?: number[];
          };
          geoFeaturesRef.current.forEach((f) => map.data.remove(f));
          geoFeaturesRef.current = map.data.addGeoJson(geojsonData);
          setFeatureCount(geojsonData.features?.length ?? 0);

          if (geojsonData.bbox && geojsonData.bbox.length === 4) {
            const bounds = new google.maps.LatLngBounds();
            bounds.extend({ lat: geojsonData.bbox[1], lng: geojsonData.bbox[0] });
            bounds.extend({ lat: geojsonData.bbox[3], lng: geojsonData.bbox[2] });
            map.fitBounds(bounds);
          }
        }

        if (!cancelled) setLoading(false);
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to initialize Google Maps.",
          );
          setLoading(false);
        }
      }
    };

    init();

    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];
      trafficLayerRef.current?.setMap(null);
      infoWindowRef.current?.close();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, networkId]);

  // Apply basemap updates cleanly without reloading the Google Maps instance
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (basemap === "dark") {
      map.setOptions({ mapTypeId: "roadmap", styles: DARK_GMAP_STYLES });
    } else {
      map.setOptions({ mapTypeId: basemap, styles: null });
    }
  }, [basemap]);

  // Toggle live traffic layer
  useEffect(() => {
    if (!trafficLayerRef.current || !mapRef.current) return;
    trafficLayerRef.current.setMap(showLiveTraffic ? mapRef.current : null);
  }, [showLiveTraffic]);

  // Toggle 3D tilt
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setTilt(isTilt3D ? 45 : 0);
    mapRef.current.setHeading(isTilt3D ? -18 : 0);
  }, [isTilt3D]);

  // External quick-zoom handler
  const flyToLandmark = useCallback((coords: [number, number], zoom = 16) => {
    if (!mapRef.current) return;
    mapRef.current.panTo({ lat: coords[1], lng: coords[0] });
    mapRef.current.setZoom(zoom);
  }, []);

  useEffect(() => {
    if (!flyToTarget || !mapRef.current) return;
    flyToLandmark(flyToTarget.coords, flyToTarget.zoom ?? 15);
  }, [flyToTarget, flyToLandmark]);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    if (!cleaned) return;
    try {
      localStorage.setItem(GOOGLE_MAPS_STORAGE_KEY, cleaned);
    } catch {
      // ignore storage failures
    }
    setApiKey(cleaned);
    setKeyInput("");
    setEditingKey(false);
    setLoadError(null);
  };

  const handleClearKey = () => {
    try {
      localStorage.removeItem(GOOGLE_MAPS_STORAGE_KEY);
    } catch {
      // ignore
    }
    setApiKey(envHasKey ? resolveGoogleMapsApiKey() : "");
    setEditingKey(false);
    setLoadError(null);
  };

  // API key onboarding screen if key is not configured yet (or user clicked Edit Key)
  if (!apiKey || editingKey) {
    return (
      <div
        className={`relative w-full ${heightClass} flex items-center justify-center p-6`}
        style={{ background: "#06111C" }}
      >
        <div
          className="max-w-md w-full rounded-lg p-6 space-y-4"
          style={{
            background: "#0B1D2B",
            border: "1px solid rgba(0,184,217,0.4)",
            boxShadow: "0 12px 40px rgba(0,0,0,0.8)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase"
              style={{
                background: "rgba(0,184,217,0.15)",
                color: "#00B8D9",
                border: "1px solid rgba(0,184,217,0.3)",
              }}
            >
              GOOGLE MAPS LIVE ENGINE
            </span>
            {onSwitchToMapLibre && (
              <button
                onClick={onSwitchToMapLibre}
                className="text-[10px] font-mono hover:underline"
                style={{ color: "#8DA5B5" }}
              >
                ← Switch to MapLibre 3D
              </button>
            )}
          </div>

          <div>
            <h3 className="text-base font-bold text-white">
              Connect Google Maps API Key
            </h3>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: "#8DA5B5" }}>
              Render real Google Maps Satellite, Hybrid &amp; Live Google Traffic
              directly inside Urbynex alongside your OSM Digital Twin overlay.
            </p>
          </div>

          <form onSubmit={handleSaveKey} className="space-y-3">
            <label className="block">
              <span
                className="text-[10px] font-mono uppercase block mb-1"
                style={{ color: "#8DA5B5" }}
              >
                Maps JavaScript API Key
              </span>
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                required
                className="w-full rounded px-3 py-2 text-xs font-mono outline-none"
                style={{
                  background: "#06111C",
                  border: "1px solid #1B3445",
                  color: "#EAF3F8",
                }}
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded text-xs font-bold"
                style={{ background: "#00B8D9", color: "#06111C" }}
              >
                Activate Real Google Maps
              </button>
              {editingKey && apiKey && (
                <button
                  type="button"
                  onClick={() => setEditingKey(false)}
                  className="px-3 py-2 rounded text-xs font-mono"
                  style={{
                    background: "#06111C",
                    border: "1px solid #1B3445",
                    color: "#8DA5B5",
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div
            className="p-3 rounded text-[11px] space-y-1 font-mono"
            style={{
              background: "rgba(6,17,28,0.8)",
              border: "1px solid #1B3445",
              color: "#8DA5B5",
            }}
          >
            <p className="text-white font-semibold">Or configure via environment:</p>
            <p>
              Add <code style={{ color: "#36C6A0" }}>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...</code>{" "}
              in <code style={{ color: "#00B8D9" }}>frontend/.env.local</code> and rebuild.
            </p>
            <p className="text-[10px]">
              Browser-entered keys stay only in your local browser storage.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden`}
      style={{ background: "#06111C" }}
    >
      {/* Google Map Canvas */}
      <div ref={mapContainer} className="absolute inset-0 w-full h-full" />

      {/* Loading Overlay */}
      {loading && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center z-20 gap-2"
          style={{ background: "rgba(6,17,28,0.85)", backdropFilter: "blur(6px)" }}
        >
          <div
            className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
            style={{ borderColor: "#00B8D9", borderTopColor: "transparent" }}
          />
          <p className="text-xs font-semibold" style={{ color: "#EAF3F8" }}>
            Loading Real Google Maps &amp; Live Traffic…
          </p>
          <span className="text-[10px] font-mono" style={{ color: "#8DA5B5" }}>
            {networkId} · Google Maps JS API
          </span>
        </div>
      )}

      {/* Auth / Network Error Banner */}
      {loadError && (
        <div
          className="absolute top-14 left-3 right-3 z-30 px-3 py-2 rounded text-xs flex flex-wrap items-center justify-between gap-2"
          style={{
            background: "rgba(239,83,80,0.18)",
            border: "1px solid #EF5350",
            color: "#EF5350",
            backdropFilter: "blur(6px)",
          }}
        >
          <span>
            <b>Google Maps Error:</b> {loadError}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditingKey(true)}
              className="px-2 py-0.5 rounded text-[10px] font-bold"
              style={{ background: "#EF5350", color: "#fff" }}
            >
              Change API Key
            </button>
            {onSwitchToMapLibre && (
              <button
                onClick={onSwitchToMapLibre}
                className="px-2 py-0.5 rounded text-[10px] font-bold"
                style={{ background: "#0B1D2B", color: "#00B8D9", border: "1px solid #00B8D9" }}
              >
                Use MapLibre 3D
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Controls HUD */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
        <div
          className="flex items-center gap-0.5 p-0.5 rounded"
          style={{
            background: "rgba(6,17,28,0.92)",
            border: "1px solid #1B3445",
            backdropFilter: "blur(6px)",
          }}
        >
          {(
            [
              { id: "hybrid", label: "🛰 Hybrid" },
              { id: "satellite", label: "🌎 Satellite" },
              { id: "roadmap", label: "🏙 Streets" },
              { id: "dark", label: "🌑 Night" },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              onClick={() => setBasemap(b.id)}
              className="px-2 py-0.5 rounded text-[9px] font-bold transition-all"
              style={{
                background: basemap === b.id ? "rgba(0,184,217,0.25)" : "transparent",
                color: basemap === b.id ? "#00B8D9" : "#8DA5B5",
                border:
                  basemap === b.id
                    ? "1px solid rgba(0,184,217,0.5)"
                    : "1px solid transparent",
              }}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Live Google Traffic Toggle */}
        <button
          onClick={() => setShowLiveTraffic((v) => !v)}
          className="px-2.5 py-1 rounded text-[10px] font-bold tracking-wide transition-all"
          style={{
            background: showLiveTraffic ? "rgba(54,198,160,0.22)" : "rgba(8,24,39,0.88)",
            border: `1px solid ${showLiveTraffic ? "#36C6A0" : "#1B3445"}`,
            color: showLiveTraffic ? "#36C6A0" : "#8DA5B5",
            backdropFilter: "blur(4px)",
          }}
          title="Toggle Real-Time Google Maps Traffic Layer"
        >
          {showLiveTraffic ? "🚦 LIVE TRAFFIC ON" : "🚦 TRAFFIC OFF"}
        </button>

        {/* Twin Network GeoJSON Toggle */}
        <button
          onClick={() => setShowTwinNetwork((v) => !v)}
          className="px-2.5 py-1 rounded text-[10px] font-bold tracking-wide transition-all"
          style={{
            background: showTwinNetwork ? "rgba(0,184,217,0.2)" : "rgba(8,24,39,0.88)",
            border: `1px solid ${showTwinNetwork ? "#00B8D9" : "#1B3445"}`,
            color: showTwinNetwork ? "#00B8D9" : "#8DA5B5",
            backdropFilter: "blur(4px)",
          }}
          title="Toggle Urbynex OSM Simulation Network Overlay"
        >
          {showTwinNetwork ? "🕸 TWIN NETWORK" : "🕸 OVERLAY OFF"}
        </button>

        {/* 3D Tilt Toggle */}
        <button
          onClick={() => setIsTilt3D((v) => !v)}
          className="px-2.5 py-1 rounded text-[10px] font-bold tracking-wide transition-all"
          style={{
            background: isTilt3D ? "rgba(0,184,217,0.2)" : "rgba(8,24,39,0.88)",
            border: `1px solid ${isTilt3D ? "#00B8D9" : "#1B3445"}`,
            color: isTilt3D ? "#00B8D9" : "#8DA5B5",
            backdropFilter: "blur(4px)",
          }}
        >
          {isTilt3D ? "🏙 45° TILT" : "🗺 2D"}
        </button>

        {!envHasKey && (
          <button
            onClick={() => setEditingKey(true)}
            onDoubleClick={handleClearKey}
            className="px-2 py-1 rounded text-[9px] font-mono"
            style={{
              background: "rgba(8,24,39,0.88)",
              border: "1px solid #1B3445",
              color: "#8DA5B5",
            }}
            title="Update browser Google Maps API Key"
          >
            🔑 Key
          </button>
        )}

        {featureCount > 0 && (
          <span
            className="px-2 py-1 rounded text-[9px] font-mono"
            style={{
              background: "rgba(8,24,39,0.88)",
              border: "1px solid #1B3445",
              color: "#8DA5B5",
            }}
          >
            {featureCount.toLocaleString()} segments
          </span>
        )}
      </div>

      {/* Landmark Quick-Fly Bar */}
      <div className="absolute top-12 right-3 z-20 hidden md:flex items-center gap-1">
        {(CITY_LANDMARKS[networkId] || []).slice(0, 3).map((lm) => (
          <button
            key={lm.name}
            onClick={() => flyToLandmark(lm.coords)}
            className="px-2 py-1 rounded text-[8.5px] font-bold transition-all truncate max-w-[140px]"
            style={{
              background: "rgba(6,17,28,0.92)",
              border: "1px solid rgba(0,184,217,0.35)",
              color: "#EAF3F8",
              backdropFilter: "blur(6px)",
            }}
            title={`Fly to ${lm.name}`}
          >
            {lm.icon} {lm.name}
          </button>
        ))}
      </div>

      {/* Selected Interventions Pill */}
      {selectedEdgeIds.length > 0 && (
        <div
          className="absolute top-12 left-3 z-20 flex items-center gap-2 px-2.5 py-1 rounded text-[10px]"
          style={{
            background: "rgba(255,23,68,0.2)",
            border: "1px solid #FF1744",
            color: "#FF1744",
            backdropFilter: "blur(4px)",
          }}
        >
          <span>{selectedEdgeIds.length} segment(s) targeted for intervention</span>
        </div>
      )}

      {/* Hover Edge Inspector Pill */}
      {hoveredEdge && <EdgeInspectorCard edge={hoveredEdge} />}
    </div>
  );
}
