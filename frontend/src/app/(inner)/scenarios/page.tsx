"use client";

/**
 * frontend/src/app/(inner)/scenarios/page.tsx
 *
 * Command Center Scenario Engineering Studio
 * - Define reproducible traffic simulations across Jaipur, Delhi, and Bengaluru
 * - Apply targeted interventions: road closures and incident bottlenecks
 * - Single-run simulation and 5-seed Monte Carlo batch with 95% confidence intervals
 */

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useScenarios } from "@/lib/hooks/useApi";
import { api, ApiClientError } from "@/lib/api/client";
import { useCityPersist } from "@/hooks/useCityPersist";
import type { CreateScenarioRequest, ScenarioType, MonteCarloResponse } from "@/lib/api/types";

const SCENARIO_TYPES: { value: ScenarioType; label: string; desc: string }[] = [
  { value: "baseline", label: "Baseline Network", desc: "Standard traffic flow under normal capacity." },
  { value: "demand_change", label: "Demand Fluctuation", desc: "Model peak surge or reduced city traffic demand." },
  { value: "road_closure", label: "Road Closure Intervention", desc: "Completely close targeted road segments and evaluate rerouting." },
  { value: "incident", label: "Traffic Incident / Bottleneck", desc: "Simulate lane obstructions, speed drops, or roadwork." },
];

const NETWORK_OPTIONS = [
  { city_id: "jaipur", network_id: "jaipur_v1", label: "Jaipur (MI Road Corridor)" },
  { city_id: "delhi", network_id: "delhi_v1", label: "Delhi (Connaught Place Hub)" },
  { city_id: "bengaluru", network_id: "bengaluru_v1", label: "Bengaluru (Silk Board - ORR)" },
];

function ScenariosContent() {
  const searchParams = useSearchParams();
  const [persistedCity] = useCityPersist("Jaipur");
  const { data, loading, error, refetch } = useScenarios();

  const [creating, setCreating] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const [closuresInput, setClosuresInput] = useState<string>("");
  const [closureReason, setClosureReason] = useState<string>("Planned Corridor Maintenance");
  const [incidentEdgesInput, setIncidentEdgesInput] = useState<string>("");
  const [capacityReduction, setCapacityReduction] = useState<number>(0.5);
  const [speedReduction, setSpeedReduction] = useState<number>(0.5);

  const [form, setForm] = useState<CreateScenarioRequest>({
    name: "",
    description: "",
    city_id: "jaipur",
    network_id: "jaipur_v1",
    scenario_type: "baseline",
    demand: { vehicle_count: 200, duration_seconds: 3600, seed: 42 },
  });

  // Pre-fill from URL parameters or sync default city from localStorage preference
  useEffect(() => {
    const netId = searchParams.get("network_id");
    const cityId = searchParams.get("city_id");
    const closures = searchParams.get("closures");

    if (netId || cityId || closures) {
      setForm((prev) => ({
        ...prev,
        network_id: netId || prev.network_id,
        city_id: cityId || prev.city_id,
        scenario_type: closures ? "road_closure" : prev.scenario_type,
        name: closures ? `Intervention on ${closures.split(",").length} Segment(s)` : prev.name,
      }));

      if (closures) {
        setClosuresInput(closures.split(",").join("\n"));
      }
    } else if (persistedCity) {
      const opt = NETWORK_OPTIONS.find(
        (n) => n.city_id === persistedCity.toLowerCase(),
      );
      if (opt) {
        setForm((prev) => ({
          ...prev,
          city_id: opt.city_id,
          network_id: opt.network_id,
        }));
      }
    }
  }, [searchParams, persistedCity]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const payload: CreateScenarioRequest = {
        ...form,
      };

      if (form.scenario_type === "road_closure") {
        const edgeIds = closuresInput
          .split(/[\n,]/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (edgeIds.length === 0) {
          throw new Error("Please specify at least one edge ID to close for a road closure scenario.");
        }
        payload.closures = {
          edge_ids: edgeIds,
          description: closureReason,
        };
      }

      if (form.scenario_type === "incident") {
        const edgeIds = incidentEdgesInput
          .split(/[\n,]/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (edgeIds.length === 0) {
          throw new Error("Please specify at least one edge ID affected by the incident.");
        }
        payload.incidents = {
          edge_ids: edgeIds,
          capacity_reduction_factor: capacityReduction,
          speed_reduction_factor: speedReduction,
        };
      }

      const scenario = await api.createScenario(payload);
      setSubmitSuccess(`Created scenario: ${scenario.name} (${scenario.scenario_id})`);
      refetch();
    } catch (err: unknown) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.body.message
          : err instanceof Error
            ? err.message
            : String(err)
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div
      className="min-h-screen px-6 py-6 space-y-6"
      style={{ background: "#06111C", color: "#EAF3F8" }}
    >
      {/* Page Header */}
      <div className="pb-4" style={{ borderBottom: "1px solid #1B3445" }}>
        <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded text-[11px] font-mono mb-2" style={{ background: "rgba(0,184,217,0.12)", color: "#00B8D9", border: "1px solid rgba(0,184,217,0.3)" }}>
          URBAN SCENARIO INTELLIGENCE · STOCHASTIC MODELING
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          <span style={{ color: "#00B8D9" }}>🧪</span> Scenario Engineering &amp; Simulation Studio
        </h1>
        <p className="text-xs mt-0.5 max-w-2xl" style={{ color: "#8DA5B5" }}>
          Define reproducible traffic simulations, modify vehicle demand volume, or apply real network interventions such as road closures and incident bottlenecks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Scenario Config Form */}
        <div
          className="lg:col-span-5 p-5 rounded-lg space-y-4"
          style={{ background: "#0B1D2B", border: "1px solid #1B3445" }}
        >
          <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid #1B3445" }}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: "#00B8D9" }} />
              Configure New Scenario
            </h2>
            <span
              className="text-[10px] font-mono px-2 py-0.5 rounded"
              style={{ background: "rgba(0,184,217,0.1)", color: "#00B8D9", border: "1px solid rgba(0,184,217,0.3)" }}
            >
              {form.network_id.toUpperCase()}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="text-[10px] uppercase font-mono block mb-1" style={{ color: "#8DA5B5" }}>City &amp; Road Network *</span>
              <select
                value={form.network_id}
                onChange={(e) => {
                  const sel = NETWORK_OPTIONS.find((n) => n.network_id === e.target.value);
                  setForm({
                    ...form,
                    network_id: e.target.value,
                    city_id: sel?.city_id || "jaipur",
                  });
                }}
                className="w-full rounded px-3 py-2 text-xs font-mono outline-none"
                style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
              >
                {NETWORK_OPTIONS.map((opt) => (
                  <option key={opt.network_id} value={opt.network_id} style={{ background: "#0B1D2B" }}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[10px] uppercase font-mono block mb-1" style={{ color: "#8DA5B5" }}>Scenario Title *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded px-3 py-2 text-xs outline-none"
                style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
                placeholder="e.g. MI Road Peak Closure Test"
              />
            </label>

            <label className="block">
              <span className="text-[10px] uppercase font-mono block mb-1" style={{ color: "#8DA5B5" }}>Intervention Strategy *</span>
              <select
                value={form.scenario_type}
                onChange={(e) =>
                  setForm({ ...form, scenario_type: e.target.value as ScenarioType })
                }
                className="w-full rounded px-3 py-2 text-xs outline-none"
                style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
              >
                {SCENARIO_TYPES.map((t) => (
                  <option key={t.value} value={t.value} style={{ background: "#0B1D2B" }}>{t.label}</option>
                ))}
              </select>
              <p className="text-[11px] mt-1 leading-relaxed" style={{ color: "#8DA5B5" }}>
                {SCENARIO_TYPES.find((t) => t.value === form.scenario_type)?.desc}
              </p>
            </label>

            {/* Road Closure Configuration Box */}
            {form.scenario_type === "road_closure" && (
              <div
                className="p-3.5 rounded-lg space-y-2.5"
                style={{ background: "rgba(239,83,80,0.08)", border: "1px solid rgba(239,83,80,0.3)" }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-semibold" style={{ color: "#EF5350" }}>Target Road Segments (Closed)</span>
                  <Link href="/cities" className="text-[10px] font-mono underline" style={{ color: "#00B8D9" }}>
                    Pick on Map →
                  </Link>
                </div>
                <textarea
                  rows={3}
                  value={closuresInput}
                  onChange={(e) => setClosuresInput(e.target.value)}
                  placeholder="Paste edge IDs (one per line or comma-separated) e.g. 316420519_8637161036_0"
                  className="w-full rounded p-2 text-xs font-mono outline-none resize-none"
                  style={{ background: "#06111C", border: "1px solid rgba(239,83,80,0.4)", color: "#EF5350" }}
                />
                <input
                  type="text"
                  value={closureReason}
                  onChange={(e) => setClosureReason(e.target.value)}
                  placeholder="Closure justification / reason"
                  className="w-full rounded px-2.5 py-1.5 text-xs outline-none"
                  style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
                />
              </div>
            )}

            {/* Incident Configuration Box */}
            {form.scenario_type === "incident" && (
              <div
                className="p-3.5 rounded-lg space-y-2.5"
                style={{ background: "rgba(245,166,35,0.08)", border: "1px solid rgba(245,166,35,0.3)" }}
              >
                <span className="text-[11px] font-mono font-semibold block" style={{ color: "#F5A623" }}>Incident Degradation Parameters</span>
                <textarea
                  rows={2}
                  value={incidentEdgesInput}
                  onChange={(e) => setIncidentEdgesInput(e.target.value)}
                  placeholder="Affected edge IDs (e.g. 316420519_8637161036_0)"
                  className="w-full rounded p-2 text-xs font-mono outline-none resize-none"
                  style={{ background: "#06111C", border: "1px solid rgba(245,166,35,0.4)", color: "#F5A623" }}
                />
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label>
                    <span className="block mb-1 text-[10px] font-mono" style={{ color: "#8DA5B5" }}>Capacity ({Math.round(capacityReduction * 100)}%)</span>
                    <input
                      type="range"
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      value={capacityReduction}
                      onChange={(e) => setCapacityReduction(+e.target.value)}
                      className="w-full accent-[#00B8D9]"
                    />
                  </label>
                  <label>
                    <span className="block mb-1 text-[10px] font-mono" style={{ color: "#8DA5B5" }}>Speed ({Math.round(speedReduction * 100)}%)</span>
                    <input
                      type="range"
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      value={speedReduction}
                      onChange={(e) => setSpeedReduction(+e.target.value)}
                      className="w-full accent-[#00B8D9]"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Demand Settings */}
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[10px] uppercase font-mono block mb-1" style={{ color: "#8DA5B5" }}>Vehicle Trips</span>
                <input
                  type="number"
                  min={10}
                  max={10000}
                  value={form.demand.vehicle_count}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      demand: { ...form.demand, vehicle_count: +e.target.value },
                    })
                  }
                  className="w-full rounded px-2.5 py-1.5 text-xs font-mono outline-none"
                  style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
                />
              </label>
              <label className="block">
                <span className="text-[10px] uppercase font-mono block mb-1" style={{ color: "#8DA5B5" }}>Duration (sec)</span>
                <input
                  type="number"
                  min={300}
                  max={86400}
                  step={300}
                  value={form.demand.duration_seconds}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      demand: { ...form.demand, duration_seconds: +e.target.value },
                    })
                  }
                  className="w-full rounded px-2.5 py-1.5 text-xs font-mono outline-none"
                  style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[10px] uppercase font-mono block mb-1" style={{ color: "#8DA5B5" }}>RNG Seed (Deterministic Simulation)</span>
              <input
                type="number"
                value={form.demand.seed}
                onChange={(e) =>
                  setForm({ ...form, demand: { ...form.demand, seed: +e.target.value } })
                }
                className="w-full rounded px-2.5 py-1.5 text-xs font-mono outline-none"
                style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
              />
            </label>

            {submitError && (
              <div
                className="p-3 rounded text-xs font-mono"
                style={{ background: "rgba(239,83,80,0.12)", border: "1px solid #EF5350", color: "#EF5350" }}
              >
                {submitError}
              </div>
            )}
            {submitSuccess && (
              <div
                className="p-3 rounded text-xs font-mono"
                style={{ background: "rgba(54,198,160,0.12)", border: "1px solid #36C6A0", color: "#36C6A0" }}
              >
                {submitSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 text-xs font-mono font-medium rounded transition-all disabled:opacity-50"
              style={{ background: "#00B8D9", color: "#06111C" }}
            >
              {creating ? "Persisting Scenario…" : "Save Scenario Definition"}
            </button>
          </form>
        </div>

        {/* Existing Scenarios List & Run Runner */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid #1B3445" }}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <span>Saved Scenarios</span>
              <span
                className="px-2 py-0.5 rounded text-[10px] font-mono"
                style={{ background: "rgba(0,184,217,0.1)", color: "#00B8D9", border: "1px solid rgba(0,184,217,0.3)" }}
              >
                {data?.total ?? 0}
              </span>
            </h2>
            <button
              onClick={() => refetch()}
              className="text-xs font-mono transition-colors"
              style={{ color: "#00B8D9" }}
            >
              ↻ Refresh
            </button>
          </div>

          {loading && (
            <div className="flex items-center justify-center p-12 text-xs font-mono" style={{ color: "#8DA5B5" }}>
              Loading scenarios from database...
            </div>
          )}

          {error && (
            <div
              className="p-3 rounded text-xs font-mono"
              style={{ background: "rgba(239,83,80,0.12)", border: "1px solid #EF5350", color: "#EF5350" }}
            >
              Error fetching scenarios: {error}
            </div>
          )}

          <div className="space-y-3">
            {data?.scenarios.map((s) => (
              <ScenarioCard key={s.scenario_id} scenario={s} />
            ))}

            {data?.total === 0 && !loading && (
              <div
                className="p-8 text-center text-xs font-mono rounded-lg"
                style={{ background: "#0B1D2B", border: "1px dashed #1B3445", color: "#8DA5B5" }}
              >
                No scenarios registered yet. Configure your first baseline or intervention scenario on the left.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const NETWORK_CITY_META: Record<string, { flag: string; city: string; corridor: string }> = {
  jaipur_v1:    { flag: "🏯", city: "Jaipur",    corridor: "MI Road Corridor" },
  delhi_v1:     { flag: "🏛️", city: "Delhi",     corridor: "Connaught Place" },
  bengaluru_v1: { flag: "🌿", city: "Bengaluru", corridor: "Silk Board - ORR" },
};

function ScenarioCard({
  scenario,
}: {
  scenario: {
    scenario_id: string;
    name: string;
    scenario_type: string;
    network_id: string;
    demand: { vehicle_count: number; duration_seconds: number; seed?: number };
    created_at: string;
  };
}) {
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<{ run_id: string; status: string } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [runAsync, setRunAsync] = useState(false);

  const [mcRunning, setMcRunning] = useState(false);
  const [mcResult, setMcResult] = useState<MonteCarloResponse | null>(null);
  const [mcError, setMcError] = useState<string | null>(null);

  async function handleRun() {
    setRunning(true);
    setRunError(null);
    setRunResult(null);
    try {
      const result = await api.runSimulation({
        scenario_id: scenario.scenario_id,
        run_async: runAsync,
      });
      setRunResult({ run_id: result.run_id, status: result.status });
    } catch (err: unknown) {
      setRunError(err instanceof ApiClientError ? err.body.message : String(err));
    } finally {
      setRunning(false);
    }
  }

  async function handleMonteCarloRun() {
    setMcRunning(true);
    setMcError(null);
    try {
      const res = await api.runMonteCarlo({
        scenario_id: scenario.scenario_id,
        seeds: [42, 101, 202, 303, 404],
      });
      setMcResult(res);
    } catch (err: unknown) {
      setMcError(err instanceof ApiClientError ? err.body.message : String(err));
    } finally {
      setMcRunning(false);
    }
  }

  return (
    <div
      className="p-4 rounded-lg space-y-3 transition-colors"
      style={{ background: "#0B1D2B", border: "1px solid #1B3445" }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-bold text-white text-sm">{scenario.name}</h3>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="font-mono text-[10px]" style={{ color: "#8DA5B5" }}>{scenario.scenario_id}</span>
            <span style={{ color: "#1B3445" }}>·</span>
            <span className="font-mono text-[10px]" style={{ color: "#00B8D9" }}>{scenario.network_id}</span>
            {/* City flag + corridor badge */}
            {NETWORK_CITY_META[scenario.network_id] && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold"
                style={{
                  background: "rgba(0,184,217,0.1)",
                  border: "1px solid rgba(0,184,217,0.25)",
                  color: "#00B8D9",
                }}
              >
                {NETWORK_CITY_META[scenario.network_id].flag}{" "}
                {NETWORK_CITY_META[scenario.network_id].city}
                <span style={{ color: "#8DA5B5", fontWeight: 400 }}>
                  · {NETWORK_CITY_META[scenario.network_id].corridor}
                </span>
              </span>
            )}
          </div>
        </div>
        <span
          className="px-2 py-0.5 rounded text-[10px] font-mono uppercase"
          style={{ background: "rgba(255,255,255,0.05)", color: "#8DA5B5", border: "1px solid #1B3445" }}
        >
          {scenario.scenario_type}
        </span>
      </div>

      <div
        className="grid grid-cols-3 gap-2 p-2.5 rounded text-xs font-mono"
        style={{ background: "rgba(6,17,28,0.7)", border: "1px solid #1B3445" }}
      >
        <div>
          <span className="text-[9px] uppercase block" style={{ color: "#8DA5B5" }}>Vehicles</span>
          <span className="font-semibold text-white">
            {scenario.demand.vehicle_count.toLocaleString()}
          </span>
        </div>
        <div>
          <span className="text-[9px] uppercase block" style={{ color: "#8DA5B5" }}>Duration</span>
          <span className="font-semibold text-white">
            {scenario.demand.duration_seconds}s
          </span>
        </div>
        <div>
          <span className="text-[9px] uppercase block" style={{ color: "#8DA5B5" }}>Seed</span>
          <span className="font-semibold text-white">
            {scenario.demand.seed ?? 42}
          </span>
        </div>
      </div>

      {runResult && (
        <div
          className="p-3 rounded text-xs space-y-1.5 font-mono"
          style={{ background: "rgba(54,198,160,0.12)", border: "1px solid rgba(54,198,160,0.3)" }}
        >
          <div className="flex items-center justify-between" style={{ color: "#36C6A0" }}>
            <span>✓ Simulation {runResult.status}:</span>
            <span className="font-bold">{runResult.run_id}</span>
          </div>
          <div className="flex items-center gap-3 pt-1 text-[11px]" style={{ borderTop: "1px solid rgba(54,198,160,0.2)" }}>
            <Link
              href="/simulations"
              className="underline font-semibold hover:opacity-80"
              style={{ color: "#00B8D9" }}
            >
              Inspect Metrics →
            </Link>
            <Link
              href="/compare"
              className="underline font-semibold hover:opacity-80"
              style={{ color: "#00B8D9" }}
            >
              Compare with Baseline →
            </Link>
          </div>
        </div>
      )}

      {runError && (
        <div
          className="p-3 rounded text-xs font-mono"
          style={{ background: "rgba(239,83,80,0.12)", border: "1px solid #EF5350", color: "#EF5350" }}
        >
          {runError}
        </div>
      )}

      {mcResult && (
        <div
          className="p-3.5 rounded-lg space-y-2.5 text-xs"
          style={{ background: "rgba(0,184,217,0.06)", border: "1px solid rgba(0,184,217,0.3)" }}
        >
          <div className="flex items-center justify-between" style={{ color: "#00B8D9" }}>
            <span className="font-semibold flex items-center gap-1.5 font-mono text-[11px]">
              <span>🎲</span> Monte Carlo Batch Simulation (95% CI)
            </span>
            <span className="font-mono text-[10px]" style={{ color: "#8DA5B5" }}>
              {mcResult.seed_count} seeds · {mcResult.total_execution_time_seconds.toFixed(2)}s
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.entries(mcResult.metrics_summary).map(([metricKey, m]) => (
              <div
                key={metricKey}
                className="p-2 rounded"
                style={{ background: "rgba(6,17,28,0.7)", border: "1px solid #1B3445" }}
              >
                <span className="text-[9px] block truncate" style={{ color: "#8DA5B5" }}>{m.metric_name}</span>
                <div className="text-white font-mono font-bold text-xs mt-0.5">
                  {m.mean.toFixed(1)} <span className="text-[9px] font-normal" style={{ color: "#8DA5B5" }}>{m.unit}</span>
                </div>
                <div className="text-[10px] font-mono mt-1" style={{ color: "#00B8D9" }}>
                  ±{((m.ci_95_upper - m.ci_95_lower) / 2).toFixed(1)} (95% CI)
                </div>
                <div className="text-[9px] font-mono mt-0.5" style={{ color: "#8DA5B5" }}>
                  [{m.ci_95_lower.toFixed(1)} - {m.ci_95_upper.toFixed(1)}]
                </div>
              </div>
            ))}
          </div>

          <div className="text-[10px] font-mono flex items-center justify-between pt-1.5" style={{ borderTop: "1px solid #1B3445", color: "#8DA5B5" }}>
            <span>RNG Seeds: [{mcResult.seeds.join(", ")}]</span>
            <span>{mcResult.individual_run_ids.length} batch runs</span>
          </div>
        </div>
      )}

      {mcError && (
        <div
          className="p-3 rounded text-xs font-mono"
          style={{ background: "rgba(239,83,80,0.12)", border: "1px solid #EF5350", color: "#EF5350" }}
        >
          Monte Carlo Error: {mcError}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2" style={{ borderTop: "1px solid #1B3445" }}>
        <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: "#8DA5B5" }}>
          <input
            type="checkbox"
            checked={runAsync}
            onChange={(e) => setRunAsync(e.target.checked)}
            className="rounded"
          />
          <span>Background Execution (Celery/Async queue)</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            onClick={handleMonteCarloRun}
            disabled={mcRunning || running}
            className="px-3 py-1.5 text-xs font-mono font-medium rounded transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
            style={{ background: "rgba(0,184,217,0.15)", color: "#00B8D9", border: "1px solid #00B8D9" }}
            title="Execute 5 stochastic seed runs and compute 95% Confidence Intervals"
          >
            {mcRunning ? (
              <>
                <div className="w-2.5 h-2.5 border-2 border-[#00B8D9] border-t-transparent rounded-full animate-spin" />
                <span>Simulating 5 Seeds...</span>
              </>
            ) : (
              <>
                <span>🎲 5-Seed Monte Carlo</span>
              </>
            )}
          </button>

          <button
            onClick={handleRun}
            disabled={running || mcRunning}
            className="px-3 py-1.5 text-xs font-mono font-medium rounded transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
            style={{ background: "#36C6A0", color: "#06111C" }}
          >
            {running ? (
              <>
                <div className="w-2.5 h-2.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                <span>Simulating...</span>
              </>
            ) : (
              <>
                <span>▶ Execute Single</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ScenariosPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-mono" style={{ color: "#8DA5B5" }}>Loading Scenario Engineering Studio...</div>}>
      <ScenariosContent />
    </Suspense>
  );
}
