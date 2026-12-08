# Urbynex — Multi-City Smart City Digital Twin & Traffic Simulation Platform

[![CI/CD Pipeline](https://github.com/alokchoudhary885-coder/urbynex/actions/workflows/ci.yml/badge.svg)](https://github.com/alokchoudhary885-coder/urbynex/actions)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-15-black.svg?logo=next.js&logoColor=white)](https://nextjs.org)
[![Python](https://img.shields.io/badge/Python-3.12%20|%203.14-blue.svg?logo=python&logoColor=white)](https://python.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg?logo=docker&logoColor=white)](https://docker.com)
[![Test Suite](https://img.shields.io/badge/Tests-90%20Passed-emerald.svg)](backend/tests)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> **Urbynex** is a production-grade, multi-city traffic simulation platform and digital twin engine. It enables urban planners and transportation researchers to model real-world road networks, execute BPR-calibrated and Webster signal-controlled simulations, run multi-seed Monte Carlo uncertainty analyses, and query a grounded AI Copilot that adheres to a strict zero-fabrication data policy.

---

## 🏛️ Platform Architecture

```mermaid
graph TB
    subgraph Frontend["Frontend Client (Next.js 15 App Router)"]
        Landing["/ Landing Page"]
        CitiesMap["/cities (MapLibre GIS Twin)"]
        Studio["/scenarios (Scenario Studio & Monte Carlo)"]
        Monitor["/simulations (Telemetry & Queue Monitor)"]
        Compare["/compare (Delta Impact Studio)"]
        DataGov["/data (Ingestion & Quality Auditing)"]
        AICopilot["/ai (Grounded RAG Chat)"]
    end

    subgraph BackendAPI["Backend Core (FastAPI REST Service)"]
        AuthJWT["JWT Auth & RBAC"]
        NetLoader["OSM Network Loader (Jaipur, Delhi & Bengaluru)"]
        SimService["Simulation Engine (BPR + Webster + Queue)"]
        MonteCarlo["Monte Carlo 95% CI Engine"]
        Comparator["Scenario Difference Analyzer"]
        DataAdapters["Historical CSV/JSON & Live Adapters"]
        RAG["Hybrid Vector Store (BM25 + Cosine) & Tool Registry"]
    end

    subgraph AsyncWorker["Task Execution Layer"]
        Broker[("Redis Broker (redis:6379)")]
        CeleryWorker["Celery Worker (simulations queue)"]
        Fallback["FastAPI In-Process BackgroundTasks Fallback"]
    end

    subgraph Storage["Persistent Layer"]
        DB[("SQLite WAL Database (urbynex.db)")]
        OSMData[("GraphML + GeoJSON Networks (21,517 edges)")]
        Docs[("Planning Docs (Delhi MPD-2041, Jaipur CMP, Bengaluru CMP-2035)")]
    end

    Frontend -->|REST / JWT| BackendAPI
    BackendAPI --> NetLoader
    BackendAPI --> SimService
    BackendAPI --> Broker
    Broker --> CeleryWorker
    BackendAPI -.->|No Redis Fallback| Fallback
    CeleryWorker --> SimService
    BackendAPI --> DB
    NetLoader --> OSMData
    RAG --> Docs
```

---

## 🚀 Key Capabilities

### 1. Real OpenStreetMap Road Networks (Digital Twin)
- **Jaipur MI Road Corridor:** 2,538 nodes, 5,196 edges ingested via OSMnx with single strongly-connected component validation.
- **Delhi Connaught Place Corridor:** 2,887 nodes, 4,949 edges with radial avenues and outer circle topology.
- **Bengaluru Silk Board - Outer Ring Road:** 5,418 nodes, 11,372 edges covering critical tech corridors and high-density interchanges.
- **Total Network Topology:** 21,517 road links modeled with realistic link capacities, free-flow speeds, and lane hierarchies.
- **Command Center 3D Visualization:** Full-bleed MapLibre GL 3D digital twin with extruded buildings, Esri HD satellite imagery, dynamic congestion heatmaps, and glowing highway corridor hierarchies.

### 2. High-Fidelity Simulation Engine
- **Bureau of Public Roads (BPR) Link-Performance:** Dynamic travel time calculation based on volume-to-capacity ($V/C$) ratios:
  $$t = t_0 \left(1 + \alpha \left(\frac{V}{C}\right)^\beta\right)$$
- **Webster Intersection Signal Timing:** Green-to-cycle ratio calculation minimizing junction control delay:
  $$C_{\text{opt}} = \frac{1.5L + 5}{1 - Y}$$
- **Incident Queue Delay Model:** Shockwave bottleneck progression and capacity degradation along affected road links.

### 3. Stochastic Monte Carlo Uncertainty Analysis
- Multi-seed batch simulation (default 5 seeds) accounting for non-deterministic driver routing and origin-destination variability.
- Automatic computation of **95% Confidence Intervals**, standard deviation, min/max bounds, and mean metrics across the corridor.

### 4. Grounded AI Copilot (RAG Engine)
- Zero-fabrication policy: answers are strictly grounded in indexed municipal planning documentation:
  - *Jaipur Comprehensive Mobility Plan (CMP) 2025*
  - *Delhi Master Plan 2041 (MPD-2041)*
  - *Bengaluru Comprehensive Mobility Plan (CMP) 2035*
- Hybrid retrieval combining **BM25 keyword search** and **cosine vector embeddings**.
- Approved Tool Registry executing read-only simulation queries (`get_cities`, `get_simulation_metrics`, `compare_scenarios`) with an immutable audit log.

### 5. Data Ingestion & Quality Governance
- Upload and audit historical traffic observations in CSV or JSON format.
- Automated data quality reports: completeness score, valid/invalid row counts, duplicate detection, and outlier rejection.
- Calibrated 24-hour diurnal flow factor profiles for peak-hour expansion.
- Live traffic provider health dashboard with explicit `credentials_missing` transparency.

---

## 📂 Project Structure

```
urbynex/
├── backend/
│   ├── ai/                 # RAG DocumentProcessor, HybridVectorStore, ToolRegistry, CopilotEngine
│   ├── api/                # FastAPI application, routers (cities, scenarios, simulations, copilot, data)
│   ├── auth/               # JWT authentication, password hashing, and user dependencies
│   ├── data/               # OSM road networks (Jaipur, Delhi, Bengaluru), adapters, planning documents
│   ├── db/                 # SQLite repository with WAL mode and schema migrations
│   ├── simulation/         # GraphEngine, Webster signal timing, BPR curves, NetworkLoader
│   ├── worker/             # Celery application, task queues, and async dispatch
│   ├── tests/              # 90 automated unit, integration, and E2E acceptance tests
│   ├── Dockerfile          # Python 3.12 production container
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js 15 App Router (/, /cities, /scenarios, /simulations, /compare, /data, /ai)
│   │   ├── components/     # Command Center UI (TopNav, Sidebar, CityMap, Telemetry Panels, BottomAnalytics)
│   │   ├── hooks/          # Client persistence hooks (useCityPersist)
│   │   └── lib/api/        # Typed API client, React hooks, and FastAPI-aligned schemas
│   ├── Dockerfile          # Node.js production container
│   └── package.json        # Frontend dependencies
├── docs/                   # Engineering specifications, architectural decisions, and API contracts
├── .github/workflows/      # Automated CI/CD pipeline (Pytest, Next.js build, Docker validate)
├── docker-compose.yml      # Multi-container orchestration (Redis, Backend, Celery, Frontend)
└── .env.example            # Environment configuration template
```

---

## 🖥️ Command Center 3D UI Modules

- **Command Center Dashboard (`/`):** Full-bleed dual-engine viewport switching seamlessly between **MapLibre 3D Twin** (Esri World Imagery / OSM Streets / Night + procedural 3D buildings + heatmap) and **Real Google Maps Live** (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` or in-UI key setup, with Google Satellite/Hybrid/Night, native `TrafficLayer`, and interactive Urbynex GeoJSON network overlay), alongside floating intelligence panels and a 7-card bottom telemetry strip.
- **City Digital Twin Explorer (`/cities`):** Multi-city GIS explorer (`jaipur_v1`, `delhi_v1`, `bengaluru_v1`) supporting both MapLibre 3D and Real Google Maps Live with road hierarchy / speed / capacity color modes, corridor quick-zoom focus, and interactive edge targeting for scenario closures.
- **Scenario Engineering Studio (`/scenarios`):** Configure baseline, demand fluctuation, road closure, or incident bottleneck scenarios and run single-seed deterministic or 5-seed Monte Carlo batches with 95% confidence intervals.
- **Simulation Monitor (`/simulations`):** Live auto-polling execution queue with refresh countdown, worker/broker status telemetry, BPR & Webster convergence inspection, and link-level congestion metrics.
- **Scenario Comparison Studio (`/compare`):** Side-by-side baseline vs. intervention comparison computing net deltas, improvement classifications, and executive summary verdicts.
- **Data Ingestion & Governance (`/data`):** CSV/JSON historical telemetry upload with automated completeness/outlier auditing, diurnal flow factor calibration, and transparent `credentials_missing` live provider checks.
- **Grounded AI Copilot (`/ai`):** Hybrid BM25 + vector RAG chat backed by *Jaipur CMP 2025*, *Delhi MPD 2041*, and *Bengaluru CMP 2035*, with citation badges and read-only tool execution audit logs.
- **Operator Auth & Command HUD (`/login`):** JWT sign-in/registration wired to `/api/auth/*`, interactive TopNav corridor search (`flyTo` landmarks across cities), live simulation/feed notification popover, and one-click AI scenario creation from the dashboard insight panel.

---

## 🔌 REST API Reference

All endpoints are mounted under both `/api` and `/api/v1`:

| Category | Method & Path | Description |
|----------|---------------|-------------|
| Health & Root | `GET /` · `GET /api/health` | Service status, health probe, and metadata |
| Cities & Networks | `GET /api/cities` · `GET /api/cities/{city_id}/networks` | Registered cities and validated OSM road networks |
| Network GIS | `GET /api/networks/{network_id}/geojson` · `GET /api/cities/{city_id}/networks/{network_id}/edges` | Network GeoJSON layer and paginated edge properties |
| Scenarios | `POST /api/scenarios` · `GET /api/scenarios` · `GET /api/scenarios/{scenario_id}` | Create and list reproducible simulation scenarios |
| Simulations | `POST /api/simulations/run` · `GET /api/simulations` · `GET /api/simulations/{run_id}` | Execute simulations and poll execution status |
| Metrics & Monte Carlo | `GET /api/simulations/{run_id}/metrics` · `POST /api/simulations/monte-carlo` | Retrieve edge/network metrics or run multi-seed CI batches |
| Comparison & Worker | `POST /api/compare` · `GET /api/worker/status` | Side-by-side run comparison and Celery/Redis status |
| Data Ingestion | `GET /api/data/live/status` · `POST /api/data/historical/upload` | Provider credential health and CSV/JSON quality auditing |
| AI Copilot | `POST /api/ai/chat` · `GET /api/ai/tools` · `GET /api/ai/audit` | Citation-grounded RAG queries and tool audit trail |
| Authentication | `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` | JWT authentication and user profile retrieval |

---

## ⚡ Quickstart Guide

### Option A: Run with Docker Compose (Recommended)

To launch the full platform (FastAPI backend, Redis, Celery worker, and Next.js frontend):

```bash
# 1. Clone the repository
git clone https://github.com/alokchoudhary885-coder/urbynex.git
cd urbynex

# 2. Configure environment
cp .env.example .env

# 3. Build and launch all services
docker compose up --build
```

- **Frontend Application:** http://localhost:3000
- **FastAPI Interactive Docs:** http://localhost:8000/docs
- **Health Endpoint:** http://localhost:8000/api/health

---

### Option B: Local Development Setup

#### 1. Backend Setup
```bash
# Create virtual environment
python -m venv backend/.venv

# Activate virtual environment
# Windows:
backend\.venv\Scripts\activate
# Linux/macOS:
source backend/.venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Run test suite (90 tests)
pytest

# Start FastAPI development server
uvicorn backend.api.main:app --reload --port 8000
```

#### 2. Frontend Setup
```bash
cd frontend

# Install Node dependencies
npm install

# Build production bundle
npm run build

# Start Next.js development server
npm run dev
```

---

## 🧪 Testing & Verification

The platform maintains a comprehensive automated test suite with **90 tests** passing:

```bash
& "backend\.venv\Scripts\pytest.exe" -v
```

```
backend/tests/integration/test_acceptance_pipeline.py ...... [  6%]
backend/tests/integration/test_api.py .....................  [ 30%]
backend/tests/integration/test_auth.py ............          [ 43%]
backend/tests/integration/test_worker.py .........           [ 53%]
backend/tests/unit/test_adapters.py ........                 [ 62%]
backend/tests/unit/test_comparison.py ...                    [ 65%]
backend/tests/unit/test_copilot.py .....                     [ 71%]
backend/tests/unit/test_graph_engine.py .........            [ 81%]
backend/tests/unit/test_monte_carlo.py ...                   [ 84%]
backend/tests/unit/test_network_loader.py ......             [ 91%]
backend/tests/unit/test_repository.py ...                    [ 94%]
backend/tests/unit/test_webster.py .....                     [100%]

======================= 90 passed in 24.87s =======================
```

---

## 🛡️ Data Provenance & Ethics

- **Zero-Fabrication Policy:** Urbynex never invents live traffic telemetry or sensor data. If third-party API credentials are not provided, feeds are labeled `credentials_missing`.
- **Traceable Simulation Metrics:** All simulation outputs are marked `SIMULATED` to differentiate synthetic modeling results from measured field observations.
- **Evidence-Grounded AI:** The AI Copilot provides citation badges linking directly to indexed municipal planning publications. Unsubstantiated or out-of-domain queries trigger a transparent `insufficient evidence` notice.

---

## 👤 Author & Maintainer

**Alok Kumar Choudhary**  
- **GitHub:** [@alokchoudhary885-coder](https://github.com/alokchoudhary885-coder)  
- **Portfolio:** [alokchoudhary.vercel.app](https://alokchoudhary.vercel.app)  
- **Contact:** alokchoudhary885@gmail.com  

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
