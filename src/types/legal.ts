export type Locale = 'vi' | 'en';
export type Currency = 'VND' | 'USD';
export type ThemeMode = 'dark' | 'light';

export interface BilingualText {
  en: string;
  vi: string;
}

export type ContractTemplateId =
  | 'software-msa'
  | 'mutual-nda'
  | 'b2b-contractor'
  | 'saas-dpa';

export type ClauseId =
  | 'ip_transfer'
  | 'liability_cap'
  | 'milestone_escrow'
  | 'non_solicitation'
  | 'force_majeure'
  | 'viac_arbitration'
  | 'late_payment_penalty'
  | 'confidentiality_survival';

export type JurisdictionId =
  | 'vn-hcmc'
  | 'sg-siac'
  | 'vn-sg-dual'
  | 'us-vn-b2b';

export type RiskSeverity = 'critical' | 'high' | 'medium' | 'advisory';

export type RiskGrade = 'institutional' | 'guarded' | 'exposed';

export interface ContractTemplate {
  id: ContractTemplateId;
  code: string;
  name: BilingualText;
  shortName: BilingualText;
  tagline: BilingualText;
  statutoryBasis: BilingualText;
  recitals: BilingualText;
  coreScope: BilingualText;
  defaultValueVnd: number;
  recommendedClauses: ClauseId[];
  criticalClauses: ClauseId[];
  nonMonetary?: boolean;
}

export interface LegalClauseDefinition {
  id: ClauseId;
  articleCode: string;
  category: 'ip_data' | 'financial' | 'governance';
  weight: number;
  omissionSeverity: Exclude<RiskSeverity, 'advisory'>;
  title: BilingualText;
  summary: BilingualText;
  riskIfOmitted: BilingualText;
  renderText: (ctx: {
    partyA: string;
    partyB: string;
    formattedValue: string;
    jurisdictionNameEn: string;
    jurisdictionNameVi: string;
  }) => BilingualText;
}

export interface JurisdictionOption {
  id: JurisdictionId;
  label: BilingualText;
  governingLawClause: BilingualText;
  arbitrationSeat: BilingualText;
}

export interface ContractDraftConfig {
  templateId: ContractTemplateId;
  partyA: string;
  partyARep: string;
  partyB: string;
  partyBRep: string;
  contractValueVnd: number;
  effectiveDate: string;
  jurisdictionId: JurisdictionId;
  enabledClauses: ClauseId[];
}

export interface RiskWarning {
  id: string;
  severity: RiskSeverity;
  code: string;
  title: BilingualText;
  detail: BilingualText;
  suggestedClauseId?: ClauseId;
  conflictClauseId?: ClauseId;
}

export interface ContractRiskReport {
  score: number;
  grade: RiskGrade;
  enabledCount: number;
  totalClauses: number;
  categoryScores: {
    ipAndData: number;
    financial: number;
    governance: number;
  };
  warnings: RiskWarning[];
}

export interface SavedContractDraft {
  id: string;
  refCode: string;
  title: string;
  savedAtIso: string;
  score: number;
  grade: RiskGrade;
  config: ContractDraftConfig;
}

export type PracticeAreaId =
  | 'ma-due-diligence'
  | 'tech-ip'
  | 'labor-compliance'
  | 'cross-border-tax';

export type EngagementModel = 'fixed-project' | 'monthly-retainer' | 'urgent-sprint';

export type CompanyTier = 'startup-sme' | 'scaleup' | 'enterprise-mnc';

export type DeliverableId =
  | 'bilingual-redline'
  | 'viac-filing'
  | 'board-charter-pack'
  | 'pdpd-privacy-audit';

export interface PracticeArea {
  id: PracticeAreaId;
  code: string;
  name: BilingualText;
  summary: BilingualText;
  highlights: BilingualText[];
  baseFeeVnd: number;
  turnaroundDays: [number, number];
  leadPartnerId: string;
}

export interface PartnerProfile {
  id: string;
  monogram: string;
  name: string;
  credentials: string;
  role: BilingualText;
  barNumber: string;
  education: string;
  yearsExperience: number;
  signatureMetric: BilingualText;
  practiceIds: PracticeAreaId[];
  languages: string[];
  desk: BilingualText;
  bio: BilingualText;
  notableMandates: BilingualText[];
}

export interface RetainerDeliverable {
  id: DeliverableId;
  label: BilingualText;
  feeVnd: number;
  extraDays: number;
}

export interface RetainerEstimateInput {
  practiceAreaId: PracticeAreaId;
  engagementModel: EngagementModel;
  companyTier: CompanyTier;
  deliverableIds: DeliverableId[];
}

export interface RetainerEstimate {
  practiceArea: PracticeArea;
  engagementModel: EngagementModel;
  companyTier: CompanyTier;
  baseFeeVnd: number;
  tierMultiplier: number;
  modelMultiplier: number;
  adjustedBaseVnd: number;
  deliverablesVnd: number;
  subtotalVnd: number;
  vatVnd: number;
  totalVnd: number;
  totalUsd: number;
  retainerDeposit30Vnd: number;
  retainerDeposit30Usd: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  leadPartner: PartnerProfile;
}

export interface ConsultationSlot {
  time: string;
  slotKey: string;
  status: 'available' | 'locked';
}

export type ConfidentialityTier = 'standard-privilege' | 'board-sensitive';

export interface ConsultationBooking {
  matterCode: string;
  createdAtIso: string;
  slotKey: string;
  dateIso: string;
  time: string;
  partnerId: string;
  partnerName: string;
  practiceAreaId: PracticeAreaId;
  clientName: string;
  clientEmail: string;
  organization: string;
  confidentiality: ConfidentialityTier;
  ndaPreCleared: boolean;
  includeVietQrRetainer: boolean;
  retainerAmountVnd: number;
  matterSummary: string;
}

export type RedlineClauseId =
  | 'limitation-of-liability'
  | 'decree-13-cross-border'
  | 'ip-ownership-work-for-hire'
  | 'termination-convenience-cure'
  | 'governing-law-viac';

export type RedlinePosture =
  | 'vendor-standard'
  | 'balanced-commercial'
  | 'client-protective';

export type DiffTokenType = 'equal' | 'delete' | 'insert';

export interface DiffToken {
  type: DiffTokenType;
  value: string;
}

export interface RedlineDiffStats {
  originalWordCount: number;
  revisedWordCount: number;
  equalWords: number;
  deletedWords: number;
  insertedWords: number;
  changeRatio: number;
}

export type StatutoryFlagCode =
  | 'UNCAPPED_LIABILITY'
  | 'SUBMARKET_CAP'
  | 'MISSING_72H_BREACH_WINDOW'
  | 'MISSING_CROSS_BORDER_TIA'
  | 'MISSING_DPIA_GOVERNANCE'
  | 'UNILATERAL_IP_ASSIGNMENT'
  | 'NO_CURE_PERIOD'
  | 'ASYMMETRIC_VENUE';

export interface StatutoryRiskFlag {
  code: StatutoryFlagCode;
  label: string;
  severity: 'critical' | 'high' | 'medium';
  title: BilingualText;
  detail: BilingualText;
  statute: string;
  penaltyPoints: number;
}

export interface Decree13Citation {
  article: string;
  statute: string;
  topic: BilingualText;
  status: 'addressed' | 'missing' | 'partial';
  guidance: BilingualText;
}

export interface RedlineClauseTemplate {
  id: RedlineClauseId;
  code: string;
  title: BilingualText;
  category: BilingualText;
  statutoryFocus: string;
  postures: Record<RedlinePosture, string>;
  keyNegotiationPoints: BilingualText[];
}

export interface ClauseRiskAssessment {
  exposureScore: number;
  exposureLevel: 'low' | 'moderate' | 'high' | 'critical';
  flags: StatutoryRiskFlag[];
  citations: Decree13Citation[];
}

export interface RedlineComparisonResult {
  clauseId: RedlineClauseId;
  posture: RedlinePosture;
  baselineText: string;
  proposedText: string;
  tokens: DiffToken[];
  stats: RedlineDiffStats;
  baselineRisk: ClauseRiskAssessment;
  proposedRisk: ClauseRiskAssessment;
  riskDelta: number;
  resolvedFlagCodes: StatutoryFlagCode[];
}
