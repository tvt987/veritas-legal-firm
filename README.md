# Veritas Corporate Law & Contract Studio

Flagship international corporate law chambers & interactive Bilingual LegalTech Contract Studio engineered with **React 19, TypeScript (strict), Vite 6, and Tailwind CSS v4**.

## Live Demo
- **Production URL:** https://tvt987.github.io/veritas-legal-firm/
- **Repository:** https://github.com/tvt987/veritas-legal-firm

## Key Capabilities
- **Interactive Bilingual Contract Clause Builder & Risk Analyzer (`src/engines/contractEngine.ts`)**:
  - 4 real commercial templates: *Software Development MSA*, *Mutual NDA*, *Freelance / B2B Contractor Agreement*, and *SaaS Terms & DPA* (Decree 13/2023 PDPD).
  - 8 toggleable protective legal clauses (*IP Ownership Transfer upon Full Settlement*, *Liability Cap 100% Fees*, *30/40/30 Milestone Escrow*, *Non-Solicitation 12m*, *Force Majeure*, *VIAC Arbitration HCMC*, *Late Payment Penalty 0.05%/day*, *Confidentiality 3-Year Survival*).
  - Real-time **0–100 Contract Protection & Legal Risk Score** with itemized omission warnings, Decree 13 PDPD compliance checks, high-value exposure flags, and structural conflict detection.
  - Formal Bilingual (`EN | VI`) archival preview with **1-click A4 PDF Print (`@media print`)**, **`.md` Bilingual Legal Draft export**, and `localStorage` **Saved Contract Vault**.
- **Corporate Fee & Retainer Estimator + Confidential Consultation Slot Locker (`src/engines/retainer.ts`)**:
  - 4 practice desks (*M&A Due Diligence*, *Tech/IP Registration*, *Labor Compliance*, *Cross-Border Tax/B2B*) and 4 Senior Partner profiles with Bar Admission credentials.
  - Real-time engagement quote calculator in **VNĐ / USD** with 10% Vietnam VAT and 30% retainer commitment.
  - Confidential consultation slot locker backed by `localStorage` double-booking prevention, offline EMVCo NAPAS 247 **Techcombank VietQR** (`970407` / `19077742964012` / `TRUONG VAN TINH`), and RFC 5545 **`.ics` Calendar Pass** export.

## Local Development & Verification
```bash
npm ci
npm test
npm run build
npm run preview
```

---
Engineered by **Truong Van Tinh (TVT Studio)**.
