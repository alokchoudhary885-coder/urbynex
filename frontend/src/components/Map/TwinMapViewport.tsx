"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import type { CityMapProps } from "./mapShared";

const CityMap = dynamic(
  () => import("./CityMap").then((m) => m.CityMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex flex-col items-center justify-center bg-[#06111C] text-[#8DA5B5] gap-3">
        <div className="w-8 h-8 border-2 border-[#00B8D9] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-mono">Initializing MapLibre 3D Digital Twin...</span>
      </div>
    ),
  },
);

const GoogleCityMap = dynamic(
  () => import("./GoogleCityMap").then((m) => m.GoogleCityMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex flex-col items-center justify-center bg-[#06111C] text-[#8DA5B5] gap-3">
        <div className="w-8 h-8 border-2 border-[#36C6A0] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-mono">Loading Google Maps Live Engine...</span>
      </div>
    ),
  },
);

export type MapEngine = "maplibre" | "google";

interface TwinMapViewportProps extends CityMapProps {
  switcherPlacement?: "top-left" | "top-center-sub";
}

const ENGINE_STORAGE_KEY = "urbynex_map_engine";

export function TwinMapViewport({
  switcherPlacement = "top-left",
  ...mapProps
}: TwinMapViewportProps) {
  const [engine, setEngine] = useState<MapEngine>("maplibre");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ENGINE_STORAGE_KEY);
      if (saved === "google" || saved === "maplibre") {
        setEngine(saved);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  const switchEngine = (next: MapEngine) => {
    setEngine(next);
    try {
      localStorage.setItem(ENGINE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const posClass =
    switcherPlacement === "top-center-sub"
      ? "top-3 sm:top-14 left-1/2 -translate-x-1/2"
      : "top-3 left-3";

  return (
    <div className={`relative w-full ${mapProps.heightClass ?? "h-full"}`}>
      {/* Map Engine Switcher Pill */}
      <div
        className={`absolute ${posClass} z-20 flex items-center gap-1 p-0.5 rounded`}
        style={{
          background: "rgba(6,17,28,0.92)",
          border: "1px solid rgba(0,184,217,0.4)",
          backdropFilter: "blur(8px)",
          boxShadow: "0 4px 16px rgba(0,0,0,0.6)",
        }}
      >
        <button
          onClick={() => switchEngine("maplibre")}
          className="px-2.5 py-1 rounded text-[9px] font-bold transition-all whitespace-nowrap"
          style={{
            background: engine === "maplibre" ? "rgba(0,184,217,0.28)" : "transparent",
            border: engine === "maplibre" ? "1px solid #00B8D9" : "1px solid transparent",
            color: engine === "maplibre" ? "#00B8D9" : "#8DA5B5",
          }}
        >
          🛰 MapLibre 3D
        </button>
        <button
          onClick={() => switchEngine("google")}
          className="px-2.5 py-1 rounded text-[9px] font-bold transition-all whitespace-nowrap"
          style={{
            background: engine === "google" ? "rgba(54,198,160,0.25)" : "transparent",
            border: engine === "google" ? "1px solid #36C6A0" : "1px solid transparent",
            color: engine === "google" ? "#36C6A0" : "#8DA5B5",
          }}
        >
          🗺 Google Maps Live
        </button>
      </div>

      {engine === "google" ? (
        <GoogleCityMap
          {...mapProps}
          onSwitchToMapLibre={() => switchEngine("maplibre")}
        />
      ) : (
        <CityMap {...mapProps} />
      )}
    </div>
  );
}
