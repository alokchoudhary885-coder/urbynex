"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { SimulationMetrics } from "@/lib/api/types";

export interface DerivedNetworkTelemetry {
  runId: string;
  networkId: string;
  avgVcRatio: number | null;
  avgSpeedKmh: number | null;
  throughputVehPerHr: number | null;
  avgTravelTimeS: number | null;
  congestedEdgesCount: number;
}

/**
 * Fetches the latest completed simulation metrics for a specific network_id
 * from /api/simulations and /api/simulations/{run_id}/metrics.
 * Never fabricates values when no completed run exists.
 */
export function useLatestNetworkTelemetry(networkId: string) {
  const [telemetry, setTelemetry] = useState<DerivedNetworkTelemetry | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setTelemetry(null);

    api
      .listSimulations(25)
      .then(async (res) => {
        if (cancelled) return;
        const runs = Array.isArray(res?.runs) ? res.runs : [];
        const match = runs.find(
          (r) => r.status === "completed" && r.network_id === networkId
        );
        if (!match) return;

        const details: SimulationMetrics = await api.getSimulationMetrics(match.run_id);
        if (cancelled) return;

        const edges = details.edge_metrics ? Object.values(details.edge_metrics) : [];
        const activeEdges = edges.filter((e) => e.volume_veh > 0);
        const sample = activeEdges.length > 0 ? activeEdges : edges;

        let avgVcRatio: number | null = null;
        let avgSpeedKmh: number | null = null;
        if (sample.length > 0) {
          avgVcRatio =
            sample.reduce((acc, e) => acc + (e.volume_to_capacity_ratio ?? 0), 0) /
            sample.length;
          avgSpeedKmh =
            sample.reduce((acc, e) => acc + (e.average_speed_kmh ?? 0), 0) /
            sample.length;
        } else {
          const distM = details.metrics?.avg_distance_m?.value;
          const timeS = details.metrics?.avg_travel_time_s?.value;
          if (typeof distM === "number" && typeof timeS === "number" && timeS > 0) {
            avgSpeedKmh = (distM / timeS) * 3.6;
          }
        }

        const congestedEdgesCount = edges.filter((e) => e.congested).length;
        const throughput = details.metrics?.throughput_veh_per_hr?.value;
        const travelTime = details.metrics?.avg_travel_time_s?.value;

        setTelemetry({
          runId: details.run_id,
          networkId: details.network_id,
          avgVcRatio,
          avgSpeedKmh,
          throughputVehPerHr: typeof throughput === "number" ? throughput : null,
          avgTravelTimeS: typeof travelTime === "number" ? travelTime : null,
          congestedEdgesCount,
        });
      })
      .catch(() => {
        if (!cancelled) setTelemetry(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [networkId]);

  return { telemetry, loading };
}
