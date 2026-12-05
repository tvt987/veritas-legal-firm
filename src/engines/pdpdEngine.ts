export type PdpdRole = 'controller' | 'processor' | 'controller_and_processor';
export type PdpdCheckStatus = 'pass' | 'warn' | 'fail';
export type PdpdRiskTier = 'compliant' | 'remediation_required' | 'high_regulatory_exposure';
export type PdpdRemediationPriority = 'critical' | 'high' | 'medium';

export interface PdpdAuditInput {
  organization_name: string;
  role?: PdpdRole;
  processes_sensitive_data?: boolean;
  sensitive_data_categories?: string[];
  cross_border_transfer?: boolean;
  destination_countries?: string[];
  data_subject_count?: number;
  has_dpia_dossier?: boolean;
  has_tia_dossier?: boolean;
  breach_notification_sla_hours?: number;
  has_dpo_appointed?: boolean;
  has_granular_consent?: boolean;
  has_encryption_at_rest?: boolean;
  processing_start_date?: string;
}

export interface PdpdArticleCheckResult {
  article: string;
  title: string;
  status: PdpdCheckStatus;
  weight: number;
  earned: number;
  citation: string;
}

export interface PdpdRemediationResult {
  priority: PdpdRemediationPriority;
  article: string;
  action: string;
  owner: string;
  statutory_deadline: string | null;
}

export interface PdpdStatutoryDeadlinesResult {
  dpia_filing_deadline: string;
  tia_filing_deadline: string | null;
  breach_notification_limit_hours: number;
  breach_sla_compliant: boolean;
  mps_authority: string;
}

export interface PdpdAuditResult {
  organization_name: string;
  role: PdpdRole;
  decree_reference: string;
  compliance_score: number;
  risk_tier: PdpdRiskTier;
  sensitive_data_flagged: boolean;
  cross_border_flagged: boolean;
  statutory_deadlines: PdpdStatutoryDeadlinesResult;
  article_checks: PdpdArticleCheckResult[];
  remediation_checklist: PdpdRemediationResult[];
}

export const DECREE_13_REF = 'Decree 13/2023/ND-CP (Vietnam Personal Data Protection Decree)';
export const MPS_A05_AUTHORITY =
  'Department of Cybersecurity and Hi-Tech Crime Prevention (A05), Ministry of Public Security (MPS)';

/**
 * Adds exact calendar days to an ISO YYYY-MM-DD date in pure UTC (leap-year safe,
 * zero local timezone DST drift, 1:1 parity with Python datetime.date + timedelta).
 */
export function addCalendarDaysIso(startDateIso: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateIso.trim());
  const y = m ? Number(m[1]) : 2026;
  const mo = m ? Number(m[2]) - 1 : 10;
  const d = m ? Number(m[3]) : 1;
  const utc = new Date(Date.UTC(y, mo, d + Math.trunc(days)));
  const ry = String(utc.getUTCFullYear()).padStart(4, '0');
  const rmo = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(utc.getUTCDate()).padStart(2, '0');
  return `${ry}-${rmo}-${rd}`;
}

function dedupeTrimmed(items: readonly string[] | undefined): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = typeof raw === 'string' ? raw.trim() : '';
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

export function evaluatePdpdCompliance(input: PdpdAuditInput): PdpdAuditResult {
  const organizationName = (input.organization_name || 'Enterprise Entity').trim();
  const role: PdpdRole = input.role ?? 'controller_and_processor';
  const sensitiveCategories = dedupeTrimmed(input.sensitive_data_categories);
  const destinationCountries = dedupeTrimmed(input.destination_countries);
  const processesSensitive = Boolean(input.processes_sensitive_data);
  const crossBorder = Boolean(input.cross_border_transfer);
  const dataSubjectCount =
    typeof input.data_subject_count === 'number' && Number.isFinite(input.data_subject_count)
      ? Math.max(0, Math.trunc(input.data_subject_count))
      : 1000;
  const hasDpia = Boolean(input.has_dpia_dossier);
  const hasTia = Boolean(input.has_tia_dossier);
  const breachSlaHours =
    typeof input.breach_notification_sla_hours === 'number' &&
    Number.isFinite(input.breach_notification_sla_hours)
      ? Math.max(1, Math.min(720, Math.trunc(input.breach_notification_sla_hours)))
      : 72;
  const hasDpo = Boolean(input.has_dpo_appointed);
  const hasConsent = input.has_granular_consent ?? true;
  const hasEncryption = input.has_encryption_at_rest ?? true;
  const startDate = input.processing_start_date?.trim() || '2026-11-01';

  const dpiaDeadline = addCalendarDaysIso(startDate, 60);
  const tiaDeadline = crossBorder ? addCalendarDaysIso(startDate, 60) : null;
  const breachSlaCompliant = breachSlaHours <= 72;
  const sensitiveFlagged = processesSensitive || sensitiveCategories.length > 0;

  const checks: PdpdArticleCheckResult[] = [];
  const remediations: PdpdRemediationResult[] = [];

  // 1. Art. 11 — Granular Consent (15 pts)
  let art11Earned = 0;
  let art11Status: PdpdCheckStatus = 'fail';
  if (hasConsent) {
    art11Earned = 15;
    art11Status = 'pass';
  } else {
    remediations.push({
      priority: 'critical',
      article: 'Art. 11',
      action:
        'Replace bundled/implied consent with unbundled, printable/verifiable opt-in consent records separated by processing purpose.',
      owner: 'Legal Counsel & Product Engineering',
      statutory_deadline: null,
    });
  }
  checks.push({
    article: 'Art. 11',
    title: 'Granular & Verifiable Data Subject Consent',
    status: art11Status,
    weight: 15,
    earned: art11Earned,
    citation: 'Decree 13/2023/ND-CP Art. 11.2–11.6 (silence is not valid consent)',
  });

  // 2. Art. 23 — 72-Hour Breach Notification SLA (20 pts)
  let art23Earned = 0;
  let art23Status: PdpdCheckStatus = 'fail';
  if (breachSlaHours <= 48) {
    art23Earned = 20;
    art23Status = 'pass';
  } else if (breachSlaHours <= 72) {
    art23Earned = 17;
    art23Status = 'warn';
    remediations.push({
      priority: 'medium',
      article: 'Art. 23',
      action: `Tighten internal processor-to-controller breach escalation SLA from ${breachSlaHours}h to <=48h to preserve buffer for Form 03 filing with MPS A05 before the 72-hour statutory ceiling.`,
      owner: 'Security Operations (SecOps) & DPO',
      statutory_deadline: 'Within 72 hours of incident detection',
    });
  } else {
    remediations.push({
      priority: 'critical',
      article: 'Art. 23',
      action: `Current breach reporting SLA (${breachSlaHours}h) violates the mandatory 72-hour statutory limit. Establish a 24/7 incident runbook and Form 03 MPS A05 reporting workflow within <=72h.`,
      owner: 'CISO & Legal Counsel',
      statutory_deadline: 'Within 72 hours of incident detection',
    });
  }
  checks.push({
    article: 'Art. 23',
    title: '72-Hour Personal Data Breach Notification to MPS A05',
    status: art23Status,
    weight: 20,
    earned: art23Earned,
    citation: 'Decree 13/2023/ND-CP Art. 23.1 (Form 03 notice within 72h)',
  });

  // 3. Art. 24 — DPIA Dossier (20 pts)
  let art24Earned = 0;
  let art24Status: PdpdCheckStatus = 'fail';
  if (hasDpia) {
    art24Earned = 20;
    art24Status = 'pass';
  } else {
    remediations.push({
      priority: 'critical',
      article: 'Art. 24',
      action:
        'Compile and submit the Data Processing Impact Assessment (DPIA) dossier (Form 04) to MPS Department A05 within 60 days of processing commencement and retain an auditable copy at chambers/headquarters.',
      owner: 'Data Protection Officer & Corporate Legal',
      statutory_deadline: dpiaDeadline,
    });
  }
  checks.push({
    article: 'Art. 24',
    title: 'Data Processing Impact Assessment (DPIA) Dossier',
    status: art24Status,
    weight: 20,
    earned: art24Earned,
    citation: 'Decree 13/2023/ND-CP Art. 24.1 & 24.4 (60-day MPS A05 filing)',
  });

  // 4. Art. 25 — Cross-Border Transfer Impact Assessment (TIA) (20 pts)
  let art25Earned = 0;
  let art25Status: PdpdCheckStatus = 'fail';
  let art25Citation = '';
  if (!crossBorder) {
    art25Earned = 20;
    art25Status = 'pass';
    art25Citation = 'Decree 13/2023/ND-CP Art. 25 (domestic-only processing — TIA N/A)';
  } else if (hasTia) {
    art25Earned = 20;
    art25Status = 'pass';
    const dest = destinationCountries.length > 0 ? destinationCountries.join(', ') : 'overseas';
    art25Citation = `Decree 13/2023/ND-CP Art. 25 (TIA dossier ready for ${dest})`;
  } else {
    const dest =
      destinationCountries.length > 0 ? destinationCountries.join(', ') : 'foreign cloud regions';
    art25Citation = 'Decree 13/2023/ND-CP Art. 25.1–25.3 (60-day Cross-Border TIA filing required)';
    remediations.push({
      priority: 'critical',
      article: 'Art. 25',
      action: `Prepare and file Form 06 Cross-Border Transfer Impact Assessment (TIA) covering outbound transfers to ${dest} with MPS Department A05 within 60 days, attaching executed Data Transfer Agreements with overseas recipients.`,
      owner: 'External Privacy Counsel & Cloud Architect',
      statutory_deadline: tiaDeadline,
    });
  }
  checks.push({
    article: 'Art. 25',
    title: 'Cross-Border Personal Data Transfer Impact Assessment (TIA)',
    status: art25Status,
    weight: 20,
    earned: art25Earned,
    citation: art25Citation,
  });

  // 5. Art. 26 & 27 — Technical & Encryption Controls (10 pts)
  let art26Earned = 2;
  let art26Status: PdpdCheckStatus = 'fail';
  if (hasEncryption) {
    art26Earned = 10;
    art26Status = 'pass';
  } else {
    remediations.push({
      priority: 'high',
      article: 'Art. 26 & 27',
      action:
        'Enable AES-256 encryption at rest, TLS 1.3 in transit, role-based access control, and immutable audit logging for personal data stores.',
      owner: 'Platform Security & Infrastructure Lead',
      statutory_deadline: null,
    });
  }
  checks.push({
    article: 'Art. 26–27',
    title: 'Technical Encryption & Organizational Data Safeguards',
    status: art26Status,
    weight: 10,
    earned: art26Earned,
    citation: 'Decree 13/2023/ND-CP Art. 26 & 27 (technical & management protection measures)',
  });

  // 6. Art. 28 — DPO & Sensitive Personal Data Governance (15 pts)
  let art28Earned = 0;
  let art28Status: PdpdCheckStatus = 'fail';
  if (sensitiveFlagged) {
    if (hasDpo) {
      art28Earned = 15;
      art28Status = 'pass';
    } else {
      const cats =
        sensitiveCategories.length > 0 ? sensitiveCategories.join(', ') : 'sensitive personal data';
      remediations.push({
        priority: 'critical',
        article: 'Art. 28',
        action: `Processing ${cats} triggers mandatory appointment of a dedicated Data Protection Department and Data Protection Officer (DPO) notified to MPS A05.`,
        owner: 'Executive Board & Legal Department',
        statutory_deadline: dpiaDeadline,
      });
    }
  } else if (hasDpo) {
    art28Earned = 15;
    art28Status = 'pass';
  } else {
    art28Earned = 10;
    art28Status = 'warn';
    remediations.push({
      priority: 'medium',
      article: 'Art. 28',
      action:
        'Designate an internal privacy point-of-contact (DPO) to manage Art. 9 data-subject access/erasure requests within the statutory 72-hour response rule.',
      owner: 'Compliance & Operations',
      statutory_deadline: null,
    });
  }
  checks.push({
    article: 'Art. 28',
    title: 'DPO Appointment & Sensitive Data Controls',
    status: art28Status,
    weight: 15,
    earned: art28Earned,
    citation: 'Decree 13/2023/ND-CP Art. 28.2 (mandatory DPO/Department for sensitive data)',
  });

  if (dataSubjectCount >= 100_000 && !hasDpia) {
    remediations.push({
      priority: 'high',
      article: 'Art. 24 & 28',
      action: `High-volume register (${dataSubjectCount.toLocaleString('en-US')} data subjects) requires quarterly automated DSAR/erasure SLA verification and annual MPS dossier update.`,
      owner: 'Data Protection Officer',
      statutory_deadline: null,
    });
  }

  const rawScore = checks.reduce((sum, item) => sum + item.earned, 0);
  const score = Math.max(0, Math.min(100, rawScore));

  let riskTier: PdpdRiskTier = 'high_regulatory_exposure';
  if (score >= 80 && breachSlaCompliant) {
    riskTier = 'compliant';
  } else if (score >= 55) {
    riskTier = 'remediation_required';
  }

  const priorityRank: Record<PdpdRemediationPriority, number> = {
    critical: 0,
    high: 1,
    medium: 2,
  };
  remediations.sort((a, b) => {
    const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
    return pDiff !== 0 ? pDiff : a.article.localeCompare(b.article);
  });

  return {
    organization_name: organizationName,
    role,
    decree_reference: DECREE_13_REF,
    compliance_score: score,
    risk_tier: riskTier,
    sensitive_data_flagged: sensitiveFlagged,
    cross_border_flagged: crossBorder,
    statutory_deadlines: {
      dpia_filing_deadline: dpiaDeadline,
      tia_filing_deadline: tiaDeadline,
      breach_notification_limit_hours: 72,
      breach_sla_compliant: breachSlaCompliant,
      mps_authority: MPS_A05_AUTHORITY,
    },
    article_checks: checks,
    remediation_checklist: remediations,
  };
}
