# Veritas Legal Studio v2.0 — Full-Stack Decree 13/2023 PDPD Compliance & Contract Redline Monorepo

Production-grade **Boutique Corporate Law Chambers & LegalTech Workbench** combining a zero-telemetry **React 19 + TypeScript (strict) + Vite 6 + Tailwind CSS v4** frontend with a locally tested **Python 3.12 + FastAPI + Pydantic v2** legal compliance, word-level LCS contract redline, and idempotent conflict-check API.

- **Live Frontend Chambers:** https://tvt987.github.io/veritas-legal-firm/
- **Source Repository:** https://github.com/tvt987/veritas-legal-firm
- **API Specification:** [docs/openapi.yaml](./docs/openapi.yaml) (OpenAPI 3.1.0)
- **Architecture Decision Records:**
  - [ADR-001: Deterministic Vietnam Decree 13/2023/ND-CP PDPD Compliance & Idempotent Conflict-Check Engine](./docs/ADR-001-Decree-13-PDPD-Deterministic-Compliance-Engine.md)
  - [ADR-002: Pure Word-Level LCS Contract Redline Diff Without `innerHTML` & Lazy Code-Splitting](./docs/ADR-002-Pure-LCS-Contract-Redline-Diff-No-InnerHTML.md)

---

## System Architecture

```mermaid
flowchart LR
    Client["Corporate Counsel Browser<br/>Legal Parchment #FAF8F3 UI<br/>Strict CSP · Zero innerHTML"]

    subgraph Frontend["Web Runtime (Nginx 1.27 Alpine · Port 8080)"]
        Entry["Lean Entry Chunk (36.97 kB)<br/>Header · Hero · Footer"]
        Lazy["React.lazy + Suspense Labs<br/>Contract Builder · Redline Diff<br/>Retainer · Partners · VietQR Locker"]
        TSEngines["TS Engines Chunk (81.46 kB)<br/>LCS Diff · Risk Scorer · EMVCo CRC16"]
        Entry --> Lazy --> TSEngines
    end

    subgraph Backend["FastAPI Legal API (Python 3.12 · Port 8000)"]
        Routes["/health · /api/v1/clauses/templates<br/>/api/v1/pdpd/audit<br/>/api/v1/contracts/redline-diff<br/>/api/v1/consultations/book"]
        PDPD["Decree 13/2023 PDPD Engine<br/>Art. 11/23/24/25/28 · 60-Day MPS A05"]
        Redline["Word-Level LCS Diff &<br/>Statutory Warning Detector"]
        Conflict["Idempotency-Key + Law on Lawyers<br/>Art. 9.1(a) Conflict Ledger"]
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

### 1. Side-by-Side Contract Clause Redline Diff & Risk Scorer (`src/engines/contractRedlineEngine.ts` + Lazy `ContractRedlineStudio.tsx`)
- **5 High-Stakes Commercial Contract Clauses:**
  1. `RDL-PDPD-01` — Vietnam Decree 13/2023 Cross-Border Data Transfer
  2. `RDL-LOL-02` — Limitation of Liability
  3. `RDL-IP-03` — IP Ownership & Work-for-Hire
  4. `RDL-TRM-04` — Termination for Convenience & Cure Period
  5. `RDL-ARB-05` — Governing Law & VIAC Arbitration
- **3 Negotiation Postures + Custom Clause Editor:** Switch live between `Vendor-Favorable Standard`, `Balanced Commercial`, and `Client-Protective Redline`, or paste/edit arbitrary clause language in the custom editor.
- **Pure Word-Level LCS Diff (Zero `innerHTML`):** Common prefix/suffix pruning + bottom-up suffix LCS DP + deletion-before-insertion hunk normalization rendered strictly with React JSX `<del>`, `<ins>`, and `<span>` nodes.
- **Live Risk Exposure (`0–100`) & Decree 13 Citations:** Tracks statutory exposure reduction across postures, flags traps (`uncapped liability`, `missing 72h breach window`, `unilateral IP assignment`, `missing Art. 25 TIA`), and cites Decree 13/2023 **Art. 25 (Cross-Border TIA)**, **Art. 24 (DPIA)**, **Art. 23 (72h Breach Notification)**, and **Art. 11 (Granular Consent)**.
- **1-Click Redline Export:** Downloads formatted Executive Redline Memos as `.md` or `.txt`.

### 2. Bilingual Contract Clause Builder & Retainer Desk
- **4 Bilingual (`EN | VI`) Templates & 8 Protective Clauses (`src/engines/contractEngine.ts`):** Live `0–100` protection score, print-ready A4 PDF (`@media print`), `.md` export, and lazy-loaded `localStorage` Saved Contract Vault.
- **Corporate Retainer Estimator & Consultation Slot Locker (`src/engines/retainer.ts`):** 4 Practice Desks, 4 Senior Partners, VNĐ/USD quote modeling with 10% VAT and 30% retainer deposit, offline EMVCo NAPAS 247 **Techcombank VietQR** (`970407`), and RFC 5545 **`.ics`** calendar pass export.

### 3. Production Python 3.12 FastAPI Legal Compliance & Booking API (`backend/`)

| Method | Endpoint | Capabilities & Guarantees |
| :--- | :--- | :--- |
| `GET` | `/health` | Service status, Python runtime, and Decree 13/2023 reference |
| `GET` | `/api/v1/clauses/templates` | Returns all 5 commercial clause templates with 3 postures & risk reduction metadata |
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
| **Gate 1 — Frontend Unit Tests** | Vitest (`src/engines/__tests__/*.test.ts`) | **52 / 52 passed** (26 baseline + 26 new LCS Redline & Decree 13 tests) |
| **Gate 2 — Code-Split Production Build** | `tsc -b && vite build` (`React.lazy` + `manualChunks`) | **0 errors** · Entry JS **`36.97 kB`** (`9.97 kB` gzip, down **90.7%** from `396.09 kB`) |
| **Gate 3 — Backend Integration Tests** | Pytest + FastAPI `TestClient` (`backend/tests/test_api.py`) | **30 / 30 passed** (`100%` across PDPD, Redline LCS, Conflict `409`, Idempotency & `422`) |
| **Gate 4 — Headless E2E & Security** | Playwright Chromium (`1440x900` & `390x844` on `vite preview`) | **0 console errors · 0 page errors · 0 failed requests · 0px overflow** · Legal Parchment `#FAF8F3` & Strict CSP verified |

---

Engineered by **Truong Van Tinh (TVT Studio)**.
