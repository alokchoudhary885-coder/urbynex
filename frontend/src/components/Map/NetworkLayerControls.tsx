"use client";

/**
 * frontend/src/components/Map/NetworkLayerControls.tsx
 *
 * Command Center Layer and Road Network Visualization Controls
 * - Switch highway hierarchy, speed limits, or capacity coloring
 * - Dynamic legend with command center colors
 * - Quick corridor focus camera triggers
 * - Selected intervention segment inspector
 */

import React from "react";
import type { ColorMode, SelectedEdge } from "./CityMap";

interface NetworkLayerControlsProps {
  cityId?: string;
  colorMode: ColorMode;
  onColorModeChange: (mode: ColorMode) => void;
  selectedEdges: SelectedEdge[];
  onClearSelection: () => void;
  onQuickZoom?: (name: string, coords: [number, number], zoom: number) => void;
}

const CITY_QUICK_LOCATIONS: Record<
  string,
  { name: string; coords: [number, number]; zoom: number; desc: string }[]
> = {
  jaipur: [
    { name: "Jaipur Center", coords: [75.7873, 26.9124], zoom: 13.5, desc: "City wide view" },
    { name: "MI Road Corridor", coords: [75.8055, 26.9189], zoom: 15, desc: "Commercial artery" },
    { name: "JLN Marg", coords: [75.8142, 26.8920], zoom: 14.5, desc: "North-South transit" },
    { name: "Amer Road", coords: [75.8344, 26.9421], zoom: 14.5, desc: "Historic corridor" },
  ],
  delhi: [
    { name: "Connaught Place", coords: [77.2190, 28.6315], zoom: 14.5, desc: "Central Business District" },
    { name: "Janpath Axis", coords: [77.2185, 28.6225], zoom: 15, desc: "Retail & Metro corridor" },
    { name: "Barakhamba Towers", coords: [77.2280, 28.6290], zoom: 15, desc: "Financial hub" },
    { name: "India Gate Circle", coords: [77.2295, 28.6129], zoom: 14.5, desc: "Ceremonial junction" },
  ],
  bengaluru: [
    { name: "Silk Board Hub", coords: [77.6230, 12.9172], zoom: 15, desc: "Major interchange" },
    { name: "Outer Ring Road", coords: [77.6350, 12.9230], zoom: 14.5, desc: "Tech IT corridor" },
    { name: "Bellandur Ecospace", coords: [77.6320, 12.9280], zoom: 15, desc: "IT park bottleneck" },
    { name: "Electronic City Flyover", coords: [77.6190, 12.9090], zoom: 14.5, desc: "Express elevated axis" },
  ],
};

export function NetworkLayerControls({
  cityId = "jaipur",
  colorMode,
  onColorModeChange,
  selectedEdges,
  onClearSelection,
  onQuickZoom,
}: NetworkLayerControlsProps) {
  const quickLocations = CITY_QUICK_LOCATIONS[cityId] ?? CITY_QUICK_LOCATIONS.jaipur;
  return (
    <div
      className="p-4 rounded-lg space-y-4"
      style={{ background: "#0B1D2B", border: "1px solid #1B3445" }}
    >
      {/* Layer Coloring Mode */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-white mb-2.5">
          Road Color Coding
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "highway", label: "Road Hierarchy" },
              { id: "speed", label: "Speed Limit" },
              { id: "capacity", label: "Link Capacity" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => onColorModeChange(m.id)}
              className="px-2 py-1.5 text-xs font-mono font-medium rounded transition-all"
              style={{
                background: colorMode === m.id ? "rgba(0,184,217,0.15)" : "rgba(6,17,28,0.6)",
                border: `1px solid ${colorMode === m.id ? "#00B8D9" : "#1B3445"}`,
                color: colorMode === m.id ? "#00B8D9" : "#8DA5B5",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Legend */}
      <div
        className="p-3 rounded space-y-2 text-xs"
        style={{ background: "rgba(6,17,28,0.7)", border: "1px solid #1B3445" }}
      >
        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider block" style={{ color: "#00B8D9" }}>
          Legend ({colorMode.toUpperCase()})
        </span>

        {colorMode === "highway" && (
          <div className="grid grid-cols-2 gap-1.5 text-[11px]" style={{ color: "#EAF3F8" }}>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#FF9100" }} />
              <span>Trunk Arterials</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#00E5FF" }} />
              <span>Primary Roads</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#00E676" }} />
              <span>Secondary Corridors</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#2979FF" }} />
              <span>Tertiary Feeders</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#546E7A" }} />
              <span>Residential Streets</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1.5 rounded" style={{ background: "#EF5350" }} />
              <span>Targeted Interventions</span>
            </div>
          </div>
        )}

        {colorMode === "speed" && (
          <div className="grid grid-cols-2 gap-1.5 text-[11px]" style={{ color: "#EAF3F8" }}>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#38bdf8" }} />
              <span>&lt; 30 km/h (Slow)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#34d399" }} />
              <span>30 - 50 km/h (Urban)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#F5A623" }} />
              <span>50 - 65 km/h (Express)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#EF5350" }} />
              <span>&gt; 65 km/h (High Speed)</span>
            </div>
          </div>
        )}

        {colorMode === "capacity" && (
          <div className="grid grid-cols-2 gap-1.5 text-[11px]" style={{ color: "#EAF3F8" }}>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#94a3b8" }} />
              <span>≤ 1,800 veh/hr</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#00B8D9" }} />
              <span>1,801 - 3,600 veh/hr</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#36C6A0" }} />
              <span>3,601 - 5,400 veh/hr</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 rounded" style={{ background: "#F5A623" }} />
              <span>&gt; 5,400 veh/hr</span>
            </div>
          </div>
        )}
      </div>

      {/* Quick Corridor Focus */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-white mb-2">
          Major Corridors Focus
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {quickLocations.map((loc) => (
            <button
              key={loc.name}
              onClick={() => onQuickZoom?.(loc.name, loc.coords, loc.zoom)}
              className="text-left p-2 rounded transition-colors group"
              style={{
                background: "rgba(6,17,28,0.6)",
                border: "1px solid #1B3445",
              }}
            >
              <div className="text-xs font-mono font-medium text-white group-hover:text-[#00B8D9]">
                {loc.name}
              </div>
              <div className="text-[10px]" style={{ color: "#8DA5B5" }}>{loc.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Selected Segments List */}
      {selectedEdges.length > 0 && (
        <div className="pt-3 space-y-2" style={{ borderTop: "1px solid #1B3445" }}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-semibold" style={{ color: "#EF5350" }}>
              Selected Interventions ({selectedEdges.length})
            </span>
            <button
              onClick={onClearSelection}
              className="text-[10px] font-mono hover:underline"
              style={{ color: "#8DA5B5" }}
            >
              Clear All
            </button>
          </div>
          <div className="max-h-40 overflow-y-auto space-y-1 pr-1 text-xs font-mono">
            {selectedEdges.map((e) => (
              <div
                key={e.edge_id}
                className="flex items-center justify-between p-2 rounded"
                style={{
                  background: "rgba(239,83,80,0.1)",
                  border: "1px solid rgba(239,83,80,0.3)",
                }}
              >
                <div>
                  <div className="font-medium text-white">{e.name}</div>
                  <div className="text-[9px]" style={{ color: "#8DA5B5" }}>{e.edge_id}</div>
                </div>
                <div className="text-[10px] font-semibold" style={{ color: "#EF5350" }}>
                  {e.length_m.toFixed(0)}m
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
