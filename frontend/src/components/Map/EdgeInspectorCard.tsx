"use client";

import type { SelectedEdge } from "./mapShared";

/**
 * Shared floating road segment inspector card displayed on hover
 * across both MapLibre 3D Twin and Google Maps Live engines.
 */
export function EdgeInspectorCard({ edge }: { edge: SelectedEdge }) {
  return (
    <div
      className="absolute bottom-12 left-3 right-3 sm:left-auto sm:right-3 sm:w-72 z-20 rounded p-2.5 text-xs transition-all"
      style={{
        background: "rgba(11,29,43,0.95)",
        border: "1px solid #00B8D9",
        color: "#EAF3F8",
        backdropFilter: "blur(6px)",
        boxShadow: "0 4px 20px rgba(0,0,0,0.8)",
      }}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="font-bold truncate" style={{ color: "#00B8D9", maxWidth: "180px" }}>
          {edge.name}
        </span>
        <span
          className="px-1.5 py-0.5 text-[8px] uppercase font-bold rounded"
          style={{ background: "rgba(54,198,160,0.2)", color: "#36C6A0" }}
        >
          {edge.highway}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]" style={{ color: "#8DA5B5" }}>
        <div>
          Speed: <b style={{ color: "#EAF3F8" }}>{edge.speed_kmh} km/h</b>
        </div>
        <div>
          Lanes: <b style={{ color: "#EAF3F8" }}>{edge.lanes}</b>
        </div>
        <div>
          Capacity: <b style={{ color: "#EAF3F8" }}>{edge.capacity} veh/h</b>
        </div>
        <div>
          Length: <b style={{ color: "#EAF3F8" }}>{edge.length_m.toFixed(1)} m</b>
        </div>
      </div>
      <div
        className="mt-1 pt-1 text-[8px] font-mono truncate"
        style={{ borderTop: "1px solid #1B3445", color: "#8DA5B5" }}
      >
        Edge ID: {edge.edge_id}
      </div>
    </div>
  );
}
