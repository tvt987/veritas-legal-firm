# ADR-002: Pure Word-Level LCS Contract Redline Diff Without `innerHTML` & Lazy Code-Splitting

- **Status:** Accepted
- **Date:** 2026-11-28
- **Decision Makers:** Veritas Chambers LegalTech Architecture (Truong Van Tinh)
- **Scope:** `src/engines/contractRedlineEngine.ts`, `src/components/ContractRedlineStudio.tsx`, `backend/app/redline_engine.py`, `vite.config.ts`

---

## 1. Context & Security Constraints

Law firms reviewing confidential M&A, SaaS DPA, and IP assignment agreements face two strict engineering constraints:

1. **Zero XSS / Zero `innerHTML` Under Strict CSP:** Pasted counterparty contract clauses are untrusted external text. Traditional diff libraries that emit raw HTML strings (`<del>...</del><ins>...</ins>`) injected via `dangerouslySetInnerHTML` or `element.innerHTML` introduce stored/reflected XSS risk if sanitization fails and violate Veritas Chambers' strict zero-`innerHTML` security posture (`Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'`).
2. **Confidential Client-Side Processing + Fast Initial Load:** Corporate counsel reviewing clauses on the static GitHub Pages showcase expect zero external contract telemetry AND instant initial paint despite adding a full interactive redline studio alongside the Bilingual Contract Builder, Retainer Estimator, and offline VietQR generator.

## 2. Decision

### A. Pure Structured-Token Word-Level LCS Engine (`DiffToken[]`)
Both TypeScript (`src/engines/contractRedlineEngine.ts`) and Python (`backend/app/redline_engine.py`) implement an identical deterministic algorithm returning pure typed tokens (`{ type: "equal" | "delete" | "insert", value: string }`):

1. **Common Prefix & Suffix Pruning:** Strips unchanged leading and trailing words in $O(\min(m, n))$ time before allocating DP memory.
2. **Exact Bottom-Up Suffix LCS Dynamic Programming:** Uses a flat `Uint32Array` in TypeScript for cache-friendly, zero-GC execution on standard clauses ($m \times n \le 250{,}000$ cells executes in `< 1 ms`).
3. **Bounded Memory Fallback:** Adversarial multi-thousand-word pastes exceeding `250,000` DP cells fall back deterministically to linear multiset matching, preventing browser tab freezes or API memory spikes.
4. **Legal Hunk Normalization:** Within each contiguous non-equal change hunk between equal anchors, all `delete` tokens are grouped cleanly before `insert` tokens while preserving relative order. This preserves exact mathematical projection invariants:
   - `tokens.filter(t => t.type !== 'insert') === originalWords`
   - `tokens.filter(t => t.type !== 'delete') === revisedWords`
   while producing institutional Word/Litera-style redlines (`<del>thirty days</del> <ins>72 hours</ins>`).

### B. Pure React JSX Rendering (Zero `innerHTML`)
`ContractRedlineStudio.tsx` maps `DiffToken[]` directly to native React `<del>`, `<ins>`, and `<span>` elements. React escapes all text nodes automatically, completely eliminating HTML injection even if a user pastes `<img src=x onerror=alert(1)>` into the custom clause editor.

### C. Route-Free Section Lazy-Splitting & Vendor/Engine Chunking
`vite.config.ts` separates `react` (`react`, `react-dom`, `scheduler`) and `engines` (`src/engines/*`) via `manualChunks`, while `src/App.tsx` wraps all 6 heavy interactive modules (`ContractStudioSection`, `ContractRedlineStudio`, `PracticeAndRetainerSection`, `PartnersSection`, `ConsultationSection` with `qrcode`, and `SavedDraftsDrawer`) in `React.lazy` + `Suspense`.

## 3. Alternatives Considered

| Option | Verdict | Rationale |
| :--- | :--- | :--- |
| **`diff-match-patch` HTML renderer + DOMPurify** | Rejected | Adds third-party runtime weight, relies on `dangerouslySetInnerHTML`, and produces noisy character-level diffs rather than legal word-level redlines. |
| **Server-Only Redline Diffing** | Rejected | Breaks offline / static GitHub Pages privacy guarantees where legal counsel pastes confidential clauses locally. |
| **Dual-Parity Pure LCS Token Engine (TS + Python) + React JSX + `React.lazy`** | **Accepted** | Zero `innerHTML`, zero runtime diff dependencies, identical algorithm across Frontend & FastAPI API, and **90.7% entry JS bundle reduction** (`396.09 kB -> 36.97 kB`). |

## 4. Consequences & Verification

- **Bundle Impact:** Initial entry JS dropped from `396.09 kB` (`121.15 kB` gzip) to **`36.97 kB`** (`9.97 kB` gzip) — well below the `< 130 kB` threshold.
- **Security Guarantee:** Verified zero occurrences of `dangerouslySetInnerHTML`, `innerHTML`, or `eval` across `src/`, with Strict CSP and `Referrer-Policy` intact in `index.html` and `nginx.conf`.
- **Verification:** Covered by **26 dedicated Vitest unit tests** (`src/engines/__tests__/contractRedlineEngine.test.ts`), **8 backend redline Pytest integration tests**, and **Playwright headless E2E verification** at `1440x900` and `390x844`.
