# Veritas Legal Studio v3.0 — Corporate M&A Cap-Table Dilution, SAFE Conversion, Decree 13 PDPD & LCS Contract Redline Monorepo

Production-grade **Boutique Corporate Law Chambers & LegalTech Workbench** combining a zero-telemetry **React 19 + TypeScript (strict) + Vite 6 + Tailwind CSS v4** frontend with a locally tested **Python 3.12 + FastAPI + Pydantic v2** Corporate M&A Cap-Table Waterfall, Vietnam Decree 13/2023 PDPD compliance, word-level LCS contract redline, and idempotent partner conflict-check API.

- **Live Frontend Chambers:** https://tvt987.github.io/veritas-legal-firm/
- **Source Repository:** https://github.com/tvt987/veritas-legal-firm
- **API Specification:** [docs/openapi.yaml](./docs/openapi.yaml) (OpenAPI 3.1.0)
- **Architecture Decision Records:**
  - [ADR-001: Deterministic Vietnam Decree 13/2023/ND-CP PDPD Compliance & Idempotent Conflict-Check Engine](./docs/ADR-001-Decree-13-PDPD-Deterministic-Compliance-Engine.md)
  - [ADR-002: Pure Word-Level LCS Contract Redline Diff Without `innerHTML` & Lazy Code-Splitting](./docs/ADR-002-Pure-LCS-Contract-Redline-Diff-No-InnerHTML.md)
  - [ADR-003: Closed-Form YC Post-Money SAFE Conversion & Multi-Class Liquidation Preference Waterfall Engine](./docs/ADR-003-Post-Money-SAFE-And-Liquidation-Preference-Waterfall-Engine.md)

---

## System Architecture

```mermaid
flowchart LR
    Client["Corporate Counsel Browser<br/>Legal Parchment #FAF8F3 UI<br/>Strict CSP · Zero innerHTML"]

    subgraph Frontend["Web Runtime (Nginx 1.27 Alpine · Port 8080)"]
        Entry["Lean Entry Chunk (38.03 kB)<br/>Header · Hero · Footer"]
        Lazy["React.lazy + Suspense Studios<br/>Contract Builder · Redline Diff<br/>M&A Cap-Table Waterfall · Retainer · VietQR"]
        CapEngine["Lazy Cap-Table Engine (17.31 kB)<br/>Post-Money SAFE · 1x/2x Waterfall"]
        TSEngines["TS Engines Chunk (81.46 kB)<br/>LCS Diff · Risk Scorer · EMVCo CRC16"]
        Entry --> Lazy
        Lazy --> CapEngine
        Lazy --> TSEngines
    end

    subgraph Backend["FastAPI Legal API (Python 3.12 · Port 8000)"]
        Routes["/health · /api/v1/clauses/templates<br/>/api/v1/corporate/cap-table-waterfall<br/>/api/v1/pdpd/audit · /api/v1/contracts/redline-diff<br/>/api/v1/consultations/book"]
        CapTable["M&A Cap-Table & Waterfall Engine<br/>min(Cap, Discount) · 1x NP / 1x Part / 2x NP"]
        PDPD["Decree 13/2023 PDPD Engine<br/>Art. 11/23/24/25/28 · 60-Day MPS A05"]
        Redline["Word-Level LCS Diff &<br/>Statutory Warning Detector"]
        Conflict["Idempotency-Key + Law on Lawyers<br/>Art. 9.1(a) Conflict Ledger"]
        Routes --> CapTable
        Routes --> PDPD
        Routes --> Redline
        Routes --> Conflict
    end

    subgraph Data["Production Persistence Stack (Docker Compose)"]
        PG[("PostgreSQL 16 Alpine<br/>Matters & Conflict Ledger")]
        Redis[("Redis 7 Alpine<br/>Idempotency & Slot Locks")]
    end

    Client -->|HTTPS / Static Assets| Frontend
    Client -->|/api/v1/* Reverse Proxy| Routes
    Backend --> PG
    Backend --> Redis
```

---

## Core Capabilities

### 1. Corporate M&A Cap-Table Dilution, Post-Money SAFE & Exit Waterfall Studio (`src/engines/capTableWaterfallEngine.ts` + Lazy `CapTableWaterfallStudio.tsx`)
- **Venture-Law Deal Parameter Modeling:**
  - **Pre-Seed / Seed Post-Money SAFE:** Principal (`$500K–$3M`), Valuation Cap (`$5M–$20M`), and Conversion Discount (`0%–30%`, `20%` standard) — deterministically computes `min(capPrice, discountPrice)` and flags whether Valuation Cap or Discount Rate governs conversion.
  - **Series A Priced Round:** New-money investment (`$3M–$15M`), Pre-Money Valuation (`$15M–$60M`), and pre-money **Employee Option Pool (ESOP) Refresh** (`10%–15%`) with exact 100.00% post-round ownership across **Founders**, **SAFE Angels (Series A-1 Shadow Preferred)**, **Series A Investors**, and **ESOP Pool**.
  - **Liquidation Preference Clause Toggle:** Switch live between **`1x Non-Participating`** (NVCA founder-friendly standard), **`1x Participating`** (uncapped double-dip), and **`2x Non-Participating`** (structured 2x senior multiple).
  - **Exit Valuation Slider (`$5M–$150M`):** Computes exact USD & VND (`25,400 VNĐ/USD`) exit payouts, MOIC multiples, preferred conversion inflection points, and the exact **Founder Double-Dip Delta (`1x Non-Participating` vs `1x Participating`)**.
- **Zero-Dependency Inline SVG Multi-Stakeholder Waterfall Curve (`$5M -> $150M`):** Plots Founders, Series A, SAFE Angels, and ESOP payout trajectories with exact piecewise-linear inflection knots, an interactive exit crosshair, and a Forest Burgundy shaded Double-Dip Delta Band, plus 1-click `.md` advisory memo export.

### 2. Side-by-Side Contract Clause Redline Diff & Decree 13 PDPD Risk Scorer (`src/engines/contractRedlineEngine.ts` + Lazy `ContractRedlineStudio.tsx`)
- **5 High-Stakes Commercial Clauses & 3 Postures + Custom Editor:** Pure word-level LCS diff rendered strictly with React JSX `<del>`, `<ins>`, and `<span>` nodes (zero `innerHTML`), live Risk Exposure (`0–100`), statutory trap flags, Vietnam Decree 13/2023 Art. 11/23/24/25 citations, and `.md`/`.txt` redline memo export.

### 3. Bilingual Contract Clause Builder & Retainer Desk
- **4 Bilingual (`EN | VI`) Templates & 8 Protective Clauses (`src/engines/contractEngine.ts`):** Live `0–100` protection score, print-ready A4 PDF (`@media print`), `.md` export, and lazy-loaded `localStorage` Saved Contract Vault.
- **Corporate Retainer Estimator & Consultation Slot Locker (`src/engines/retainer.ts`):** 4 Practice Desks, 4 Senior Partners, VNĐ/USD quote modeling with 10% VAT and 30% retainer deposit, offline EMVCo NAPAS 247 **Techcombank VietQR** (`970407`), and RFC 5545 **`.ics`** calendar pass export.

### 4. Production Python 3.12 FastAPI Legal Compliance & M&A API (`backend/`)

| Method | Endpoint | Capabilities & Guarantees |
| :--- | :--- | :--- |
| `GET` | `/health` | Service liveness, version (`3.0.0`), Python runtime, and Decree 13/2023 reference |
| `GET` | `/api/v1/clauses/templates` | Returns all 5 commercial clause templates with 3 postures & risk reduction metadata |
| `POST` | `/api/v1/corporate/cap-table-waterfall` | Computes Post-Money SAFE `min(capPrice, discountPrice)`, Series A + ESOP dilution (`100.00%` sum), exact `1x NP` / `1x Participating` / `2x NP` exit waterfall (`USD` & `VND`), inflection points, double-dip delta & `$5M–$150M` curve points |
| `POST` | `/api/v1/pdpd/audit` | Weighted Decree 13/2023 PDPD score (`0–100`), 60-day MPS A05 DPIA/TIA deadlines, 72h Art. 23 SLA compliance & prioritized remediation checklist |
| `POST` | `/api/v1/contracts/redline-diff` | Word-level LCS diff tokens (`equal \| delete \| insert`), risk delta, statutory warning flags & Decree 13 citations |
| `POST` | `/api/v1/consultations/book` | Requires `Idempotency-Key` header; returns `201 Created`, `200 OK` on exact replay, `409 Conflict` on opposing-party conflict / duplicate slot / key payload mismatch, `422` on validation failure |

---

## Local Development & Docker Compose

### Option A — Full-Stack Docker Compose (`web` + `api` + `postgres` + `redis`)
```bash
docker compose up --build -d
# Web Chambers (Nginx + /api reverse proxy): http://localhost:8080
# FastAPI Direct + Swagger Docs:             http://localhost:8000/docs
```

### Option B — Local Frontend & FastAPI Backend
```bash
# 1. Frontend (React 19 + Vite 6 + Vitest)
npm ci
npm test
npm run build
npm run preview

# 2. Backend (Python 3.12 + FastAPI + Pytest)
pip install -r backend/requirements.txt
pytest backend/tests/test_api.py -v
uvicorn app.main:app --app-dir backend --reload --port 8000
```

---

## Verification & Benchmark Summary

| Quality Gate | Tooling | Result |
| :--- | :--- | :--- |
| **Gate 1 — Frontend Unit Tests** | Vitest (`src/engines/__tests__/*.test.ts`) | **76 / 76 passed** (52 baseline + 24 new Cap-Table SAFE & Waterfall tests) |
| **Gate 2 — Code-Split Production Build** | `tsc -b && vite build` (`React.lazy` + `manualChunks`) | **0 errors** · Entry JS **`38.03 kB`** (`10.23 kB` gzip, `< 55 kB` budget) · Lazy `CapTableWaterfallStudio` **`38.20 kB`** + `cap-table-engine` **`17.31 kB`** |
| **Gate 3 — Backend Integration Tests** | Pytest + FastAPI `TestClient` (`backend/tests/test_api.py`) | **42 / 42 passed** (`100%`: 30 baseline + 12 new `/api/v1/corporate/cap-table-waterfall` tests) |
| **Gate 4 — Headless E2E & Security** | Playwright Chromium (`1440x900` & `390x844` on `vite preview`) | **0 console errors · 0 page errors · 0 failed requests · 0px overflow** · Legal Parchment `#FAF8F3`, Strict CSP, live `1x NP -> 1x Part` & Exit Slider SVG updates verified |

---

Engineered by **Truong Van Tinh (TVT Studio)**.
