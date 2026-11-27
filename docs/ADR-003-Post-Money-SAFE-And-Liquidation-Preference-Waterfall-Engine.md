# ADR-003: Closed-Form YC Post-Money SAFE Conversion & Multi-Class Liquidation Preference Waterfall Engine

- **Status:** Accepted
- **Date:** 2026-11-28
- **Decision Makers:** Truong Van Tinh (Principal Solution Architect, Veritas Legal Studio)

## Context

In Southeast Asia and US/Singapore cross-border startup M&A financings, founders and corporate counsel routinely negotiate two high-impact economic instruments back-to-back:
1. A **Pre-Seed / Seed YC Post-Money SAFE** carrying both a Valuation Cap (`$5M–$20M`) and a Conversion Discount (`20%` standard), converting into **Series A-1 Shadow Preferred Stock** at the Series A priced round; and
2. A **Series A Priced Round** (`$3M–$15M` new money, `$15M–$60M` pre-money valuation) with an **NVCA Pre-Money Employee Option Pool Refresh** (`10%–15%`) and a **Liquidation Preference Clause** (`1x Non-Participating`, `1x Participating / Double-Dip`, or `2x Non-Participating`).

Spreadsheet models often suffer from circular-reference iteration bugs between the SAFE conversion price, the pre-money option pool shuffle, and Series A share price, or ignore multi-class preferred conversion inflections in exit waterfalls (causing discontinuous jumps or misstating the true Founder double-dip loss).

## Decision

We designed a **deterministic, zero-iteration, algebraically closed-form engine** with strict mathematical parity across both TypeScript (`src/engines/capTableWaterfallEngine.ts`) and Python (`backend/app/cap_table_engine.py`):

1. **Exact Post-Money SAFE + Pre-Money Option Pool Shuffle Solution:**
   - Let $V_{\text{post}} = V_{\text{pre}} + I_A$, $p_A = I_A / V_{\text{post}}$, and $p_E = \text{esopPoolRefreshPct} / 100$.
   - The effective valuation allocable to pre-Series A holders (Founders + SAFE investors) after carving out the pre-money option pool refresh is $V_{\text{eff}} = V_{\text{post}} (1 - p_A - p_E)$.
   - Under `conversionPrice = min(capPrice, discountPrice)`:
     - **Valuation Cap regime** applies iff $C \le (1 - d) V_{\text{eff}}$:
       $$p_{\text{SAFE}} = \frac{I_{\text{SAFE}}}{C} (1 - p_A - p_E), \quad p_F = \left(1 - \frac{I_{\text{SAFE}}}{C}\right)(1 - p_A - p_E)$$
     - **Discount Rate regime** applies iff $(1 - d) V_{\text{eff}} < C$:
       $$p_{\text{SAFE}} = \frac{I_{\text{SAFE}}}{(1 - d) V_{\text{post}}}, \quad p_F = 1 - p_A - p_E - p_{\text{SAFE}}$$
   - Both branches are algebraically continuous at $C = (1 - d) V_{\text{eff}}$, strictly conserve $p_F + p_{\text{SAFE}} + p_A + p_E = 100.00\%$, and satisfy $P_{\text{SAFE}} = \min(P_{\text{cap}}, P_{\text{disc}})$ identically.

2. **Exact Multi-Class Rational Preferred Conversion Waterfall (No Preference Overhang):**
   - Converted SAFE Shadow Preferred (Series A-1) carries liquidation preference based on original SAFE cash invested ($I_{\text{SAFE}}$), eliminating liquidation preference overhang per YC Post-Money SAFE Section 1(a).
   - For **Non-Participating Preferred** (`1x` or `2x`), preferred classes convert rationally in ascending order of their per-equity preference threshold $\theta_i = L_i / p_i$:
     - SAFE Shadow Preferred converts at $E_{\text{conv, SAFE}} = L_A + \theta_{\text{SAFE}} (1 - p_A)$.
     - Series A Preferred converts at $E_{\text{conv, Series A}} = \theta_A = m \cdot V_{\text{post}}$ (`1x` or `2x` post-money valuation).
   - For **1x Participating Preferred (Double-Dip)**, preferred holders collect $L_A + L_{\text{SAFE}}$ off the top and participate pro-rata in remaining proceeds; conversion inflections are explicitly `null`, quantifying the exact Founder double-dip tax $\Delta_F = -p_F (I_A + I_{\text{SAFE}})$ above $V_{\text{post}}$.

3. **Zero-Chart-Library Inline SVG & Dedicated Lazy Chunking:**
   - The `$5M -> $150M` multi-stakeholder SVG waterfall curve injects exact piecewise-linear inflection knots so geometric kinks align to the dollar.
   - `capTableWaterfallEngine.ts` is isolated into its own Vite manual chunk (`cap-table-engine`) and loaded exclusively by the `React.lazy` `CapTableWaterfallStudio.tsx` component, preserving a sub-40 kB entry JS bundle and strict Content-Security-Policy compliance.

## Consequences

- **Positive:** 100% parity between client-side instant sliders and FastAPI `POST /api/v1/corporate/cap-table-waterfall` API; zero third-party charting dependency bloat; verified by 24 Vitest unit tests + 12 Pytest integration tests + Playwright E2E checks.
- **Trade-off:** Models a single consolidated Pre-Seed/Seed Post-Money SAFE tranche plus a Series A priced round; stacked multi-cap SAFEs and participating preference caps (`2x–3x` cap on participation) remain future v4.0 extensions.
