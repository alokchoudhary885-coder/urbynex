/**
 * frontend/src/lib/api/client.ts
 *
 * Typed HTTP client for the Urbynex FastAPI backend.
 *
 * Usage:
 *   import { api } from "@/lib/api/client";
 *   const cities = await api.getCities();
 */

import type {
  City,
  CityNetwork,
  Scenario,
  CreateScenarioRequest,
  SimulationRunStatus,
  SimulationMetrics,
  RunSimulationRequest,
  MonteCarloRunRequest,
  MonteCarloResponse,
  CompareRequest,
  ComparisonResult,
  LoginRequest,
  RegisterRequest,
  TokenResponse,
  UserProfile,
  WorkerStatus,
  ApiError,
  CopilotChatRequest,
  CopilotChatResponse,
  CopilotToolsResponse,
  LiveProvidersListResponse,
  HistoricalImportResponse,
} from "./types";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ---------------------------------------------------------------------------
// Internal fetch helper
// ---------------------------------------------------------------------------

class ApiClientError extends Error {
  constructor(
    public status: number,
    public body: ApiError,
  ) {
    super(body.message ?? `HTTP ${status}`);
    this.name = "ApiClientError";
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  token?: string,
  contentType = "application/json",
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": contentType,
    Accept: "application/json",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const payload =
    body !== undefined
      ? typeof body === "string"
        ? body
        : JSON.stringify(body)
      : undefined;

  const res = await fetch(`${BASE_URL}/api${path}`, {
    method,
    headers,
    body: payload,
    // No-store: simulation results change; let callers add caching headers
    cache: "no-store",
  });

  if (!res.ok) {
    let errBody: ApiError;
    try {
      errBody = await res.json();
    } catch {
      errBody = { error: "unknown", message: `HTTP ${res.status}` };
    }
    throw new ApiClientError(res.status, errBody);
  }

  // 204 No Content
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

const get = <T>(path: string, token?: string) =>
  request<T>("GET", path, undefined, token);
const post = <T>(path: string, body: unknown, token?: string) =>
  request<T>("POST", path, body, token);

// ---------------------------------------------------------------------------
// Public API surface
// ---------------------------------------------------------------------------

export const api = {
  // ── Cities & Networks ────────────────────────────────────────────────────

  getCities: (): Promise<{ cities: City[]; total?: number }> =>
    get("/cities"),

  getCityNetworks: async (
    cityId?: string,
  ): Promise<{ networks: CityNetwork[]; total: number }> => {
    if (cityId) {
      const res = await get<{ networks: CityNetwork[] }>(`/cities/${cityId}/networks`);
      const networks = res.networks ?? [];
      return { networks, total: networks.length };
    }
    const citiesRes = await get<{ cities: City[] }>("/cities");
    const perCity = await Promise.all(
      (citiesRes.cities ?? []).map((c) =>
        get<{ networks: CityNetwork[] }>(`/cities/${c.city_id}/networks`).catch(() => ({
          networks: [] as CityNetwork[],
        })),
      ),
    );
    const networks = perCity.flatMap((p) => p.networks ?? []);
    return { networks, total: networks.length };
  },

  getNetworkGeoJSON: (networkId: string): Promise<object> =>
    get(`/networks/${networkId}/geojson`),

  getNetworkEdges: (
    cityId: string,
    networkId: string,
    limit = 500,
  ): Promise<{ edges: object[]; total: number }> =>
    get(`/cities/${cityId}/networks/${networkId}/edges?limit=${limit}`),

  // ── Scenarios ────────────────────────────────────────────────────────────

  createScenario: (
    req: CreateScenarioRequest,
    token?: string,
  ): Promise<Scenario> => post("/scenarios", req, token),

  getScenario: (scenarioId: string, token?: string): Promise<Scenario> =>
    get(`/scenarios/${scenarioId}`, token),

  listScenarios: (
    cityId?: string,
    token?: string,
  ): Promise<{ scenarios: Scenario[]; total: number }> =>
    get(cityId ? `/scenarios?city_id=${cityId}` : "/scenarios", token),

  // ── Simulations ──────────────────────────────────────────────────────────

  runSimulation: (
    req: RunSimulationRequest,
    token?: string,
  ): Promise<SimulationRunStatus> => post("/simulations/run", req, token),

  getSimulationStatus: (
    runId: string,
    token?: string,
  ): Promise<SimulationRunStatus> => get(`/simulations/${runId}`, token),

  getSimulationMetrics: (
    runId: string,
    token?: string,
  ): Promise<SimulationMetrics> => get(`/simulations/${runId}/metrics`, token),

  listSimulations: (
    limit = 20,
    token?: string,
  ): Promise<{ runs: SimulationRunStatus[]; total: number }> =>
    get(`/simulations?limit=${limit}`, token),

  runMonteCarlo: (
    req: MonteCarloRunRequest,
    token?: string,
  ): Promise<MonteCarloResponse> => post("/simulations/monte-carlo", req, token),

  // ── Comparison ────────────────────────────────────────────────────────────

  compareRuns: (
    req: CompareRequest,
    token?: string,
  ): Promise<ComparisonResult> => post("/compare", req, token),

  // ── Auth ──────────────────────────────────────────────────────────────────

  login: (req: LoginRequest): Promise<TokenResponse> =>
    post("/auth/login", req),

  register: (req: RegisterRequest): Promise<TokenResponse> =>
    post("/auth/register", req),

  getMe: (token: string): Promise<UserProfile> => get("/auth/me", token),

  // ── Worker Status ────────────────────────────────────────────────────────

  getWorkerStatus: (): Promise<WorkerStatus> => get("/worker/status"),

  // ── Data Ingestion & Live Status (Phase 4 / Phase 6) ─────────────────────

  getLiveProviders: (): Promise<LiveProvidersListResponse> =>
    get("/data/live/status"),

  uploadHistoricalTraffic: (
    data: string,
    format: "csv" | "json",
    networkId = "jaipur_v1",
    sourceName = "user_upload",
  ): Promise<HistoricalImportResponse> =>
    request<HistoricalImportResponse>(
      "POST",
      `/data/historical/upload?network_id=${networkId}&source_name=${sourceName}&format=${format}`,
      data,
      undefined,
      format === "csv" ? "text/csv" : "application/json",
    ),

  // ── AI Copilot (Phase 5) ──────────────────────────────────────────────────

  copilotChat: (req: CopilotChatRequest): Promise<CopilotChatResponse> =>
    post("/ai/chat", req),

  copilotTools: (): Promise<CopilotToolsResponse> => get("/ai/tools"),

  copilotAudit: (
    limit = 20,
  ): Promise<{ entries: import("./types").CopilotAuditEntry[]; total: number }> =>
    get(`/ai/audit?limit=${limit}`),

  // ── Health ────────────────────────────────────────────────────────────────

  health: (): Promise<{ status: string; version: string }> => get("/health"),
};

export { ApiClientError };
