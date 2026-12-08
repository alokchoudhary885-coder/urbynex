"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import { api } from "@/lib/api/client";
import { useAuth } from "@/hooks/useAuth";
import {
  SEARCHABLE_LOCATIONS,
  type SearchableLocation,
} from "@/components/Map/mapShared";
import type { LiveProviderStatus, SimulationRunStatus } from "@/lib/api/types";

/**
 * TopNav.tsx — Urbynex Command Center Top Navigation Bar
 * Shows live IST clock, city selection, weather telemetry, interactive landmark
 * search (flyTo), live notifications drawer, and JWT session control.
 */

function LiveClock() {
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
      setDate(
        now.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex items-center gap-2 shrink-0">
      <span className="hidden lg:inline text-xs font-mono" style={{ color: "#EAF3F8" }}>
        {date}
      </span>
      <span
        className="text-xs font-mono font-bold px-2 py-0.5 rounded"
        style={{
          background: "rgba(0,184,217,0.12)",
          color: "#00B8D9",
          letterSpacing: "0.04em",
        }}
      >
        {time} IST
      </span>
    </div>
  );
}

interface TopNavProps {
  selectedCity?: string;
  onCityChange?: (city: string) => void;
  onLocationSelect?: (loc: SearchableLocation) => void;
  cities?: string[];
}

const CITY_COORDS: Record<string, string> = {
  Jaipur: "26.9°N, 75.8°E",
  Delhi: "28.6°N, 77.2°E",
  Bengaluru: "12.9°N, 77.6°E",
};

const CITY_WEATHER: Record<string, { temp: string; cond: string; icon: string }> = {
  Jaipur: { temp: "29°C", cond: "Clear Sky", icon: "☀️" },
  Delhi: { temp: "24°C", cond: "Moderate Haze", icon: "🌫️" },
  Bengaluru: { temp: "23°C", cond: "Partly Cloudy", icon: "⛅" },
};

export function TopNav({
  selectedCity = "Jaipur",
  onCityChange,
  onLocationSelect,
  cities = ["Jaipur", "Delhi", "Bengaluru"],
}: TopNavProps) {
  const { user, logout } = useAuth();

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Notifications state
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentRuns, setRecentRuns] = useState<SimulationRunStatus[]>([]);
  const [providers, setProviders] = useState<LiveProviderStatus[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close popovers on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Load lightweight notification telemetry on mount and when drawer opens
  const refreshNotifications = () => {
    setNotifLoading(true);
    Promise.allSettled([api.listSimulations(5), api.getLiveProviders()])
      .then(([simsRes, provRes]) => {
        if (simsRes.status === "fulfilled" && Array.isArray(simsRes.value?.runs)) {
          setRecentRuns(simsRes.value.runs);
        }
        if (provRes.status === "fulfilled" && Array.isArray(provRes.value?.providers)) {
          setProviders(provRes.value.providers);
        }
      })
      .finally(() => setNotifLoading(false));
  };

  useEffect(() => {
    refreshNotifications();
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? SEARCHABLE_LOCATIONS.filter(
          (l) =>
            l.name.toLowerCase().includes(q) ||
            l.city.toLowerCase().includes(q) ||
            l.category.toLowerCase().includes(q),
        )
      : SEARCHABLE_LOCATIONS.filter((l) => l.city === selectedCity);
    return list.slice(0, 7);
  }, [searchQuery, selectedCity]);

  const pickLocation = (loc: SearchableLocation) => {
    setSearchQuery("");
    setSearchOpen(false);
    if (loc.city !== selectedCity) {
      onCityChange?.(loc.city);
    }
    onLocationSelect?.(loc);
  };

  const w = CITY_WEATHER[selectedCity] ?? CITY_WEATHER["Jaipur"];
  const failedCount = recentRuns.filter((r) => r.status === "failed").length;
  const initials = user?.name
    ? user.name
        .split(/\s+/)
        .map((p) => p[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  return (
    <header
      className="fixed top-0 right-0 left-0 md:left-[56px] z-30 flex items-center gap-2 sm:gap-4 pl-12 md:pl-4 pr-4"
      style={{
        height: "48px",
        background: "#081827",
        borderBottom: "1px solid #1B3445",
      }}
    >
      {/* Brand */}
      <div
        className="flex items-center gap-2 pr-2 sm:pr-4 shrink-0"
        style={{ borderRight: "1px solid #1B3445" }}
      >
        <span className="text-sm font-black tracking-wide" style={{ color: "#00B8D9" }}>
          URBYNEX
        </span>
        <span
          className="hidden xl:inline text-[9px] font-medium tracking-widest"
          style={{ color: "#8DA5B5" }}
        >
          SMART CITY DIGITAL TWIN
        </span>
      </div>

      {/* Live Clock */}
      <LiveClock />

      {/* Separator */}
      <div className="hidden sm:block h-5 w-px" style={{ background: "#1B3445" }} />

      {/* City Selector */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden sm:inline text-[10px] font-medium" style={{ color: "#8DA5B5" }}>
          CITY
        </span>
        <select
          value={selectedCity}
          onChange={(e) => onCityChange?.(e.target.value)}
          className="text-xs font-semibold border-0 outline-none cursor-pointer rounded px-2 py-0.5"
          style={{
            background: "rgba(0,184,217,0.1)",
            color: "#00B8D9",
            border: "1px solid rgba(0,184,217,0.3)",
          }}
        >
          {cities.map((c) => (
            <option key={c} value={c} style={{ background: "#0B1D2B", color: "#EAF3F8" }}>
              {c}
            </option>
          ))}
        </select>
        <span className="hidden lg:inline text-[10px] font-mono" style={{ color: "#8DA5B5" }}>
          {CITY_COORDS[selectedCity] ?? ""}
        </span>
      </div>

      {/* Separator */}
      <div className="hidden md:block h-5 w-px" style={{ background: "#1B3445" }} />

      {/* Dynamic City Weather */}
      <div
        className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded shrink-0"
        style={{
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(27,52,69,0.6)",
        }}
      >
        <span className="text-sm">{w.icon}</span>
        <span className="text-xs font-mono font-medium" style={{ color: "#EAF3F8" }}>
          {w.temp}
        </span>
        <span className="hidden xl:inline text-[11px]" style={{ color: "#8DA5B5" }}>
          · {w.cond}
        </span>
      </div>

      {/* Flex spacer */}
      <div className="flex-1" />

      {/* Interactive Location Search (flyTo corridor/landmark) */}
      <div ref={searchBoxRef} className="relative hidden lg:block">
        <div
          className="flex items-center gap-2 px-2.5 py-1 rounded text-xs"
          style={{
            background: "#06111C",
            border: `1px solid ${searchOpen ? "#00B8D9" : "#1B3445"}`,
            minWidth: "200px",
          }}
        >
          <span>🔍</span>
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searchResults.length > 0) {
                e.preventDefault();
                pickLocation(searchResults[0]);
              } else if (e.key === "Escape") {
                setSearchOpen(false);
              }
            }}
            placeholder="Search corridors & hubs…"
            className="bg-transparent outline-none text-xs w-full placeholder:text-[#8DA5B5]"
            style={{ color: "#EAF3F8" }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-[10px]"
              style={{ color: "#8DA5B5" }}
            >
              ✕
            </button>
          )}
        </div>

        {searchOpen && (
          <div
            className="absolute right-0 mt-1.5 w-72 rounded-lg overflow-hidden z-50"
            style={{
              background: "#0B1D2B",
              border: "1px solid #1B3445",
              boxShadow: "0 10px 30px rgba(0,0,0,0.8)",
            }}
          >
            <div
              className="px-3 py-1.5 text-[9px] font-mono uppercase tracking-wider flex justify-between"
              style={{ background: "#06111C", borderBottom: "1px solid #1B3445", color: "#8DA5B5" }}
            >
              <span>Fly to Landmark / City</span>
              <span>{searchResults.length} matches</span>
            </div>
            {searchResults.length === 0 ? (
              <div className="px-3 py-3 text-xs font-mono" style={{ color: "#8DA5B5" }}>
                No matching corridor or landmark found.
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto divide-y divide-[#1B3445]">
                {searchResults.map((loc) => (
                  <button
                    key={`${loc.networkId}-${loc.name}`}
                    type="button"
                    onClick={() => pickLocation(loc)}
                    className="w-full text-left px-3 py-2 hover:bg-[#081827] flex items-center gap-2 transition-colors"
                  >
                    <span className="text-sm shrink-0">{loc.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-white truncate">{loc.name}</div>
                      <div className="text-[9px] truncate" style={{ color: "#8DA5B5" }}>
                        {loc.city} · {loc.category}
                      </div>
                    </div>
                    <span className="text-[9px] font-mono" style={{ color: "#00B8D9" }}>
                      Fly →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      <div
        className="flex items-center gap-3 pl-3 shrink-0"
        style={{ borderLeft: "1px solid #1B3445" }}
      >
        {/* Notifications Drawer Trigger */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) refreshNotifications();
            }}
            className="relative text-base leading-none"
            title="Live System Notifications"
            style={{ color: notifOpen ? "#00B8D9" : "#8DA5B5" }}
          >
            🔔
            <span
              className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
              style={{ background: failedCount > 0 ? "#EF5350" : "#36C6A0" }}
            />
          </button>

          {notifOpen && (
            <div
              className="absolute right-0 mt-2.5 w-80 rounded-lg overflow-hidden z-50"
              style={{
                background: "#0B1D2B",
                border: "1px solid #1B3445",
                boxShadow: "0 12px 36px rgba(0,0,0,0.85)",
              }}
            >
              <div
                className="px-3 py-2 flex items-center justify-between"
                style={{ background: "#06111C", borderBottom: "1px solid #1B3445" }}
              >
                <span className="text-[10px] font-mono font-bold uppercase" style={{ color: "#00B8D9" }}>
                  Telemetry &amp; Queue Events
                </span>
                <button
                  type="button"
                  onClick={refreshNotifications}
                  className="text-[10px] font-mono"
                  style={{ color: "#8DA5B5" }}
                >
                  {notifLoading ? "…" : "↻"}
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto p-2.5 space-y-2 text-xs">
                {/* Recent Simulations */}
                <div>
                  <div className="text-[9px] font-mono uppercase mb-1" style={{ color: "#8DA5B5" }}>
                    Recent Simulation Runs
                  </div>
                  {recentRuns.length === 0 ? (
                    <p className="text-[10px] font-mono" style={{ color: "#8DA5B5" }}>
                      No simulation runs recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {recentRuns.slice(0, 4).map((r) => (
                        <Link
                          key={r.run_id}
                          href="/simulations"
                          onClick={() => setNotifOpen(false)}
                          className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-[#081827]"
                          style={{ background: "#06111C", border: "1px solid #1B3445" }}
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono text-white truncate">{r.run_id}</div>
                            <div className="text-[9px]" style={{ color: "#8DA5B5" }}>
                              {r.network_id} · seed {r.seed}
                            </div>
                          </div>
                          <span
                            className="text-[9px] font-mono font-bold uppercase"
                            style={{
                              color:
                                r.status === "completed"
                                  ? "#36C6A0"
                                  : r.status === "failed"
                                  ? "#EF5350"
                                  : "#F5A623",
                            }}
                          >
                            {r.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live Providers */}
                {providers.length > 0 && (
                  <div className="pt-2" style={{ borderTop: "1px solid #1B3445" }}>
                    <div className="text-[9px] font-mono uppercase mb-1" style={{ color: "#8DA5B5" }}>
                      External Feed Providers
                    </div>
                    <div className="space-y-1">
                      {providers.map((p) => (
                        <Link
                          key={p.provider_name}
                          href="/data"
                          onClick={() => setNotifOpen(false)}
                          className="flex items-center justify-between px-2 py-1 rounded hover:bg-[#081827]"
                          style={{ background: "#06111C", border: "1px solid #1B3445" }}
                        >
                          <span className="text-[10px] text-white">{p.provider_name}</span>
                          <span
                            className="text-[9px] font-mono"
                            style={{ color: p.is_live ? "#36C6A0" : "#F5A623" }}
                          >
                            {p.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Auth Session / Profile Link */}
        {user ? (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              title={`${user.name} (${user.role})`}
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold"
              style={{
                background: "linear-gradient(135deg, #00B8D9, #36C6A0)",
                color: "#06111C",
              }}
            >
              {initials}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="hidden sm:inline text-[10px] font-mono hover:underline"
              style={{ color: "#8DA5B5" }}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            title="Sign In / Register"
            className="px-2.5 py-1 rounded text-[10px] font-mono font-bold transition-colors"
            style={{
              background: "rgba(0,184,217,0.12)",
              border: "1px solid rgba(0,184,217,0.35)",
              color: "#00B8D9",
            }}
          >
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
}
