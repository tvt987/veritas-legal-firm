import type {
  CompanyTier,
  ConsultationBooking,
  ConsultationSlot,
  EngagementModel,
  Locale,
  PartnerProfile,
  PracticeArea,
  PracticeAreaId,
  RetainerDeliverable,
  RetainerEstimate,
  RetainerEstimateInput,
} from '../types/legal';
import { USD_VND_RATE } from './contractEngine';

export const VIETQR_ACCOUNT = {
  bankName: 'Techcombank (TCB)',
  bankBin: '970407',
  accountNumber: '19077742964012',
  accountName: 'TRUONG VAN TINH',
  chambersAddress: 'Level 28, Deutsches Haus, 33 Le Duan, District 1, Ho Chi Minh City',
} as const;

export const LOCKED_SLOTS_STORAGE_KEY = 'veritas_legal_locked_slots_v1';

export const PRACTICE_AREAS: PracticeArea[] = [
  {
    id: 'ma-due-diligence',
    code: 'PRAC-01',
    name: {
      en: 'M&A & Corporate Due Diligence',
      vi: 'Thẩm Định Pháp Lý & M&A Doanh Nghiệp',
    },
    summary: {
      en: 'Buy-side & sell-side legal due diligence, Share Purchase Agreements (SPA), cap-table cleanups, and IRC/ERC investment approvals.',
      vi: 'Thẩm định pháp lý bên mua/bán, soạn thảo Hợp đồng Chuyển nhượng Cổ phần (SPA), chuẩn hóa cấu trúc vốn và cấp phép đầu tư IRC/ERC.',
    },
    highlights: [
      { en: 'Red-Flag Legal Due Diligence Report', vi: 'Báo cáo Thẩm định Pháp lý Cờ Đỏ' },
      { en: 'SPA, SHA & Escrow Closing Mechanics', vi: 'SPA, Thỏa thuận Cổ đông & Cơ chế Ký quỹ' },
      { en: 'Antitrust & M&A Approval Filings', vi: 'Hồ sơ Thông báo Tập trung Kinh tế' },
    ],
    baseFeeVnd: 68_000_000,
    turnaroundDays: [7, 14],
    leadPartnerId: 'partner-quan',
  },
  {
    id: 'tech-ip',
    code: 'PRAC-02',
    name: {
      en: 'Tech, AI & IP Registration',
      vi: 'Công Nghệ, AI & Đăng Ký Sở Hữu Trí Tuệ',
    },
    summary: {
      en: 'Software copyright registration, trademark portfolios, AI training-data compliance, SaaS commercial licensing & Decree 13/2023 PDPD.',
      vi: 'Đăng ký quyền tác giả phần mềm, bảo hộ nhãn hiệu, tuân thủ dữ liệu AI, cấp phép SaaS và Nghị định 13/2023/NĐ-CP PDPD.',
    },
    highlights: [
      { en: 'Software & Trademark IP Filing (NOIP)', vi: 'Đăng ký Bản quyền Mã nguồn & Nhãn hiệu' },
      { en: 'SaaS MSA, SLA & Decree 13 DPA Suite', vi: 'Bộ Hợp đồng SaaS MSA, SLA & DPA PDPD' },
      { en: 'IP Chain-of-Title & Open-Source Audit', vi: 'Kiểm toán Chuỗi SHTT & Mã nguồn mở' },
    ],
    baseFeeVnd: 32_000_000,
    turnaroundDays: [4, 8],
    leadPartnerId: 'partner-vy',
  },
  {
    id: 'labor-compliance',
    code: 'PRAC-03',
    name: {
      en: 'Labor & Executive Compliance',
      vi: 'Tuân Thủ Lao Động & Hợp Đồng Điều Hành',
    },
    summary: {
      en: 'C-Suite employment contracts, ESOP vesting governance, Internal Labor Regulations (ILR) registration, and non-compete risk structuring.',
      vi: 'Hợp đồng nhân sự C-Suite, cơ chế thưởng cổ phần ESOP, đăng ký Nội quy Lao động và cấu trúc bảo mật không cạnh tranh.',
    },
    highlights: [
      { en: 'Executive Employment & ESOP Plans', vi: 'Hợp đồng C-Suite & Quy chế ESOP' },
      { en: 'DOLISA Internal Labor Regulations', vi: 'Đăng ký Nội quy Lao động tại Sở LĐ-TB&XH' },
      { en: 'Termination & Dispute Risk Mitigation', vi: 'Kiểm soát Rủi ro Chấm dứt & Tranh chấp' },
    ],
    baseFeeVnd: 26_000_000,
    turnaroundDays: [3, 6],
    leadPartnerId: 'partner-linh',
  },
  {
    id: 'cross-border-tax',
    code: 'PRAC-04',
    name: {
      en: 'Cross-Border Tax & B2B Structuring',
      vi: 'Cấu Trúc Thuế Xuyên Biên Giới & B2B',
    },
    summary: {
      en: 'Foreign Contractor Tax (FCT) optimization, Vietnam–Singapore holding structures, Double Taxation Agreement (DTA) relief & VIAC defense.',
      vi: 'Tối ưu Thuế Nhà thầu Nước ngoài (FCT), cấu trúc công ty mẹ Singapore–Việt Nam, miễn giảm theo Hiệp định Tránh Đánh thuế Hai lần (DTA).',
    },
    highlights: [
      { en: 'Foreign Contractor Tax (Circular 103)', vi: 'Cấu trúc Thuế Nhà thầu (Thông tư 103)' },
      { en: 'VN–SG DTA & Transfer Pricing Review', vi: 'Áp dụng Hiệp định DTA & Giao dịch Liên kết' },
      { en: 'Cross-Border Remittance & VIAC Clauses', vi: 'Cơ chế Chuyển tiền Quốc tế & Trọng tài VIAC' },
    ],
    baseFeeVnd: 45_000_000,
    turnaroundDays: [5, 10],
    leadPartnerId: 'partner-khang',
  },
];

export const PARTNER_DIRECTORY: PartnerProfile[] = [
  {
    id: 'partner-quan',
    monogram: 'MQ',
    name: 'Ls. Nguyễn Minh Quân',
    credentials: 'LL.M. (Harvard) · Managing Partner',
    role: {
      en: 'Managing Partner · M&A & Cross-Border Structuring',
      vi: 'Luật Sư Điều Hành · M&A & Cấu Trúc Xuyên Biên Giới',
    },
    barNumber: 'HCMC BAR #4812',
    education: 'Harvard Law School · HCMC University of Law',
    yearsExperience: 16,
    signatureMetric: {
      en: '$620M+ Closed M&A Volume',
      vi: 'Hơn $620M Tổng Giá Trị M&A',
    },
    practiceIds: ['ma-due-diligence', 'cross-border-tax'],
    languages: ['Vietnamese', 'English'],
    desk: {
      en: 'District 1 HCMC & Singapore Desk',
      vi: 'Quận 1 TP.HCM & Bàn Đại Diện Singapore',
    },
    bio: {
      en: 'Advises private equity sponsors, regional technology holdings, and founders on complex Series B–D financings, control acquisitions, and joint venture governance.',
      vi: 'Cố vấn cho các quỹ đầu tư tư nhân, tập đoàn công nghệ khu vực và nhà sáng lập về gọi vốn Series B–D, thâu tóm cổ phần chi phối và quản trị liên doanh.',
    },
    notableMandates: [
      {
        en: 'Lead sell-side counsel on $84M ASEAN retail-tech majority acquisition (2025).',
        vi: 'Luật sư trưởng bên bán thương vụ M&A bán lẻ công nghệ $84M tại ASEAN (2025).',
      },
      {
        en: 'Structured dual Vietnam–Singapore IP holding for Series B FinTech platform.',
        vi: 'Thiết kế cấu trúc công ty mẹ giữ SHTT Việt Nam–Singapore cho nền tảng FinTech Series B.',
      },
    ],
  },
  {
    id: 'partner-vy',
    monogram: 'TV',
    name: 'Ls. Trần Thảo Vy',
    credentials: 'J.D. (NUS) · Senior Partner',
    role: {
      en: 'Senior Partner · Technology, IP & Data Privacy',
      vi: 'Luật Sư Thành Viên Cấp Cao · Công Nghệ, SHTT & Dữ Liệu',
    },
    barNumber: 'HCMC BAR #5390',
    education: 'National University of Singapore · Foreign Trade University',
    yearsExperience: 13,
    signatureMetric: {
      en: '180+ SaaS & AI IP Portfolios',
      vi: '180+ Danh Mục SHTT SaaS & AI',
    },
    practiceIds: ['tech-ip', 'ma-due-diligence'],
    languages: ['Vietnamese', 'English', 'Mandarin'],
    desk: {
      en: 'Technology & AI Chambers · HCMC',
      vi: 'Ban Pháp Chế Công Nghệ & AI · TP.HCM',
    },
    bio: {
      en: 'Architects commercial software MSAs, enterprise AI licensing frameworks, and Vietnam Decree 13/2023 PDPD cross-border data impact assessments.',
      vi: 'Chuyên gia xây dựng Hợp đồng khung phần mềm MSA, cấp phép AI doanh nghiệp và Hồ sơ đánh giá tác động dữ liệu xuyên biên giới theo Nghị định 13/2023.',
    },
    notableMandates: [
      {
        en: 'Cleared Decree 13/2023 PDPD regulatory dossier for 700-store omnichannel enterprise.',
        vi: 'Hoàn tất hồ sơ tuân thủ Nghị định 13/2023 PDPD cho chuỗi bán lẻ đa kênh 700+ cửa hàng.',
      },
      {
        en: 'Negotiated multi-year cloud SaaS MSA with Tier-1 Japanese banking group.',
        vi: 'Đàm phán thành công Hợp đồng SaaS đa năm với tập đoàn ngân hàng hàng đầu Nhật Bản.',
      },
    ],
  },
  {
    id: 'partner-khang',
    monogram: 'HK',
    name: 'Ls. Lê Hoàng Khang',
    credentials: 'M.Jur. (Oxford) · Partner',
    role: {
      en: 'Partner · International Arbitration & Cross-Border Tax',
      vi: 'Luật Sư Thành Viên · Trọng Tài Quốc Tế & Thuế B2B',
    },
    barNumber: 'VIAC ARBITRATOR #219',
    education: 'University of Oxford · Hanoi Law University',
    yearsExperience: 14,
    signatureMetric: {
      en: '94% Favorable Arbitral Awards',
      vi: '94% Phán Quyết Trọng Tài Thắng Lợi',
    },
    practiceIds: ['cross-border-tax', 'ma-due-diligence'],
    languages: ['Vietnamese', 'English'],
    desk: {
      en: 'Dispute Resolution & Tax · HCMC',
      vi: 'Ban Trọng Tài & Thuế Quốc Tế · TP.HCM',
    },
    bio: {
      en: 'Represents institutional clients in high-stakes VIAC and SIAC commercial arbitrations, Foreign Contractor Tax rulings, and cross-border B2B payment recovery.',
      vi: 'Đại diện khách hàng doanh nghiệp trong các vụ tranh chấp thương mại giá trị lớn tại VIAC, SIAC, giải trình Thuế Nhà thầu và thu hồi công nợ xuyên biên giới.',
    },
    notableMandates: [
      {
        en: 'Secured $11.2M enforceable VIAC arbitral award in enterprise ERP delivery dispute.',
        vi: 'Giành phán quyết VIAC trị giá $11,2M trong tranh chấp triển khai hệ thống ERP.',
      },
      {
        en: 'Obtained favorable FCT & DTA tax ruling saving $1.8M for US–Vietnam SaaS exporter.',
        vi: 'Bảo vệ thành công hồ sơ miễn giảm DTA tiết kiệm $1,8M thuế cho doanh nghiệp xuất khẩu SaaS.',
      },
    ],
  },
  {
    id: 'partner-linh',
    monogram: 'NL',
    name: 'Ls. Phạm Ngọc Linh',
    credentials: 'LL.M. (Sorbonne) · Partner',
    role: {
      en: 'Partner · Labor Governance & Corporate Retainers',
      vi: 'Luật Sư Thành Viên · Quản Trị Lao Động & Pháp Chế Thường Xuyên',
    },
    barNumber: 'HCMC BAR #6104',
    education: 'Université Paris 1 Panthéon-Sorbonne · HCMC Univ. of Law',
    yearsExperience: 11,
    signatureMetric: {
      en: '75+ Active Corporate Retainers',
      vi: '75+ Doanh Nghiệp Cố Vấn Thường Xuyên',
    },
    practiceIds: ['labor-compliance', 'tech-ip'],
    languages: ['Vietnamese', 'English', 'French'],
    desk: {
      en: 'Corporate Governance Desk · HCMC',
      vi: 'Ban Quản Trị Doanh Nghiệp · TP.HCM',
    },
    bio: {
      en: 'Guides multinational subsidiaries and high-growth tech ventures on executive contracting, ESOP structuring, B2B independent contractor compliance, and labor audits.',
      vi: 'Đồng hành cùng công ty đa quốc gia và doanh nghiệp công nghệ về hợp đồng điều hành, quy chế ESOP, tuân thủ nhà thầu B2B và kiểm toán lao động.',
    },
    notableMandates: [
      {
        en: 'Designed bilingual ESOP & C-Suite retention package across 240 regional engineers.',
        vi: 'Thiết kế bộ quy chế ESOP và hợp đồng giữ chân nhân sự cấp cao cho 240 kỹ sư khu vực.',
      },
      {
        en: 'Zero-litigation restructuring for European engineering center expansion in HCMC.',
        vi: 'Tái cấu trúc lao động không phát sinh tranh chấp cho trung tâm kỹ thuật Châu Âu tại TP.HCM.',
      },
    ],
  },
];

export const LEGAL_DELIVERABLES: RetainerDeliverable[] = [
  {
    id: 'bilingual-redline',
    label: {
      en: 'Bilingual Counterparty Redline & Negotiation Round',
      vi: 'Rà Soát Redline Song Ngữ & 01 Vòng Đàm Phán Đối Tác',
    },
    feeVnd: 12_000_000,
    extraDays: 2,
  },
  {
    id: 'viac-filing',
    label: {
      en: 'Regulatory / NOIP / VIAC Official Dossier Filing',
      vi: 'Đại Diện Nộp Hồ Sơ Cục SHTT / Sở KHĐT / VIAC',
    },
    feeVnd: 15_000_000,
    extraDays: 3,
  },
  {
    id: 'board-charter-pack',
    label: {
      en: 'Board Resolution, Charter & Signatory Authority Pack',
      vi: 'Bộ Nghị Quyết HĐQT, Điều Lệ & Ủy Quyền Ký Kết',
    },
    feeVnd: 9_500_000,
    extraDays: 1,
  },
  {
    id: 'pdpd-privacy-audit',
    label: {
      en: 'Decree 13/2023 PDPD Privacy & Cross-Border Data Audit',
      vi: 'Kiểm Toán Bảo Vệ Dữ Liệu Nghị Định 13/2023/NĐ-CP',
    },
    feeVnd: 14_000_000,
    extraDays: 2,
  },
];

export const COMPANY_TIER_MULTIPLIERS: Record<CompanyTier, number> = {
  'startup-sme': 1.0,
  scaleup: 1.35,
  'enterprise-mnc': 1.85,
};

export const ENGAGEMENT_MODEL_MULTIPLIERS: Record<EngagementModel, number> = {
  'fixed-project': 1.0,
  'monthly-retainer': 0.85,
  'urgent-sprint': 1.4,
};

export function getPracticeAreaById(id: PracticeAreaId): PracticeArea {
  return PRACTICE_AREAS.find((p) => p.id === id) ?? PRACTICE_AREAS[0];
}

export function getPartnerById(id: string): PartnerProfile {
  return PARTNER_DIRECTORY.find((p) => p.id === id) ?? PARTNER_DIRECTORY[0];
}

/**
 * Calculates itemized corporate legal engagement fees, Vietnam 10% legal services VAT,
 * and 30% initial retainer commitment in both VND and USD.
 */
export function estimateCorporateRetainer(input: RetainerEstimateInput): RetainerEstimate {
  const practiceArea = getPracticeAreaById(input.practiceAreaId);
  const leadPartner = getPartnerById(practiceArea.leadPartnerId);
  const tierMultiplier = COMPANY_TIER_MULTIPLIERS[input.companyTier];
  const modelMultiplier = ENGAGEMENT_MODEL_MULTIPLIERS[input.engagementModel];

  const baseFeeVnd = practiceArea.baseFeeVnd;
  const adjustedBaseVnd = Math.round(baseFeeVnd * tierMultiplier * modelMultiplier);

  const uniqueDeliverables = Array.from(new Set(input.deliverableIds));
  const selectedDeliverables = LEGAL_DELIVERABLES.filter((d) =>
    uniqueDeliverables.includes(d.id)
  );
  const deliverablesVnd = selectedDeliverables.reduce((sum, d) => sum + d.feeVnd, 0);
  const extraDays = selectedDeliverables.reduce((sum, d) => sum + d.extraDays, 0);

  const subtotalVnd = adjustedBaseVnd + deliverablesVnd;
  const vatVnd = Math.round(subtotalVnd * 0.1);
  const totalVnd = subtotalVnd + vatVnd;
  const totalUsd = Math.round(totalVnd / USD_VND_RATE);

  const retainerDeposit30Vnd = Math.round(totalVnd * 0.3);
  const retainerDeposit30Usd = Math.round(retainerDeposit30Vnd / USD_VND_RATE);

  const speedFactor = input.engagementModel === 'urgent-sprint' ? 0.5 : 1.0;
  const estimatedDaysMin = Math.max(
    2,
    Math.round((practiceArea.turnaroundDays[0] + extraDays * 0.5) * speedFactor)
  );
  const estimatedDaysMax = Math.max(
    estimatedDaysMin + 1,
    Math.round((practiceArea.turnaroundDays[1] + extraDays) * speedFactor)
  );

  return {
    practiceArea,
    engagementModel: input.engagementModel,
    companyTier: input.companyTier,
    baseFeeVnd,
    tierMultiplier,
    modelMultiplier,
    adjustedBaseVnd,
    deliverablesVnd,
    subtotalVnd,
    vatVnd,
    totalVnd,
    totalUsd,
    retainerDeposit30Vnd,
    retainerDeposit30Usd,
    estimatedDaysMin,
    estimatedDaysMax,
    leadPartner,
  };
}

/**
 * Computes CRC-16/CCITT-FALSE checksum per EMVCo / VietQR NAPAS 247 specification.
 */
export function computeCrc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, '0')}${value}`;
}

/**
 * Builds an official EMVCo VietQR (NAPAS 247) payment payload string
 * targeting Techcombank BIN 970407 · Account 19077742964012 · TRUONG VAN TINH.
 */
export function buildVietQrEmvPayload(params: {
  amountVnd: number;
  description: string;
  bankBin?: string;
  accountNumber?: string;
}): string {
  const bankBin = params.bankBin ?? VIETQR_ACCOUNT.bankBin;
  const accountNumber = params.accountNumber ?? VIETQR_ACCOUNT.accountNumber;
  const cleanAmount = String(Math.max(0, Math.round(params.amountVnd)));
  const cleanDesc = params.description
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 -]/g, '')
    .trim()
    .slice(0, 50);

  const beneficiaryInfo = tlv('00', bankBin) + tlv('01', accountNumber);
  const merchantAccountInfo =
    tlv('00', 'A000000727') + tlv('01', beneficiaryInfo) + tlv('02', 'QRIBFTTA');
  const additionalData = cleanDesc ? tlv('08', cleanDesc) : '';

  const body =
    tlv('00', '01') +
    tlv('01', '12') +
    tlv('38', merchantAccountInfo) +
    tlv('53', '704') +
    (cleanAmount !== '0' ? tlv('54', cleanAmount) : '') +
    tlv('58', 'VN') +
    (additionalData ? tlv('62', additionalData) : '') +
    '6304';

  return `${body}${computeCrc16Ccitt(body)}`;
}

export const CONSULTATION_TIMES = ['09:00', '10:30', '14:00', '15:30', '17:00'] as const;

export function makeSlotKey(partnerId: string, dateIso: string, time: string): string {
  return `${partnerId}::${dateIso}::${time}`;
}

export function getUpcomingBusinessDates(count = 5, fromDate = new Date()): string[] {
  const dates: string[] = [];
  const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  // Start from next business day
  cursor.setDate(cursor.getDate() + 1);
  while (dates.length < count) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      dates.push(`${y}-${m}-${d}`);
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export function generateConsultationSlots(
  partnerId: string,
  dateIso: string,
  existingBookings: ConsultationBooking[]
): ConsultationSlot[] {
  const lockedSet = new Set(existingBookings.map((b) => b.slotKey));
  return CONSULTATION_TIMES.map((time) => {
    const slotKey = makeSlotKey(partnerId, dateIso, time);
    return {
      time,
      slotKey,
      status: lockedSet.has(slotKey) ? 'locked' : 'available',
    };
  });
}

export function lockConsultationSlot(
  draft: Omit<ConsultationBooking, 'matterCode' | 'createdAtIso' | 'slotKey' | 'partnerName'>,
  existingBookings: ConsultationBooking[],
  nowIso = new Date().toISOString()
): { ok: true; booking: ConsultationBooking; updatedBookings: ConsultationBooking[] } | { ok: false; error: 'SLOT_ALREADY_LOCKED' | 'INVALID_CLIENT_INFO' } {
  if (!draft.clientName.trim() || !draft.clientEmail.trim() || !draft.clientEmail.includes('@')) {
    return { ok: false, error: 'INVALID_CLIENT_INFO' };
  }

  const slotKey = makeSlotKey(draft.partnerId, draft.dateIso, draft.time);
  if (existingBookings.some((b) => b.slotKey === slotKey)) {
    return { ok: false, error: 'SLOT_ALREADY_LOCKED' };
  }

  const partner = getPartnerById(draft.partnerId);
  const hashNum = Math.abs(
    Array.from(`${slotKey}${draft.clientEmail}`).reduce(
      (acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 9000,
      1000
    )
  );
  const matterCode = `VRT-${draft.dateIso.slice(0, 4)}-${String(1000 + (hashNum % 9000))}`;

  const booking: ConsultationBooking = {
    ...draft,
    clientName: draft.clientName.trim(),
    clientEmail: draft.clientEmail.trim(),
    organization: draft.organization.trim() || 'Confidential Corporate Client',
    matterSummary: draft.matterSummary.trim(),
    matterCode,
    createdAtIso: nowIso,
    slotKey,
    partnerName: partner.name,
  };

  return {
    ok: true,
    booking,
    updatedBookings: [booking, ...existingBookings],
  };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Generates an RFC 5545 compliant .ics calendar invitation for a locked partner consultation.
 */
export function generateConsultationIcs(booking: ConsultationBooking, locale: Locale): string {
  const practice = getPracticeAreaById(booking.practiceAreaId);
  const [hourStr, minStr] = booking.time.split(':');
  const startHour = Number(hourStr) || 9;
  const startMin = Number(minStr) || 0;
  // Convert ICT (UTC+7) to UTC
  const dateCompact = booking.dateIso.replace(/-/g, '');
  const startUtcHour = String(Math.max(0, startHour - 7)).padStart(2, '0');
  const endUtcHour = String(Math.max(0, startHour - 6)).padStart(2, '0');
  const minPad = String(startMin).padStart(2, '0');

  const dtStart = `${dateCompact}T${startUtcHour}${minPad}00Z`;
  const dtEnd = `${dateCompact}T${endUtcHour}${minPad}00Z`;
  const dtStamp = booking.createdAtIso.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

  const summary =
    locale === 'vi'
      ? `Tư Vấn Bảo Mật Veritas [${booking.matterCode}] — ${booking.partnerName}`
      : `Veritas Confidential Counsel [${booking.matterCode}] — ${booking.partnerName}`;

  const descriptionLines = [
    `Matter Reference: ${booking.matterCode}`,
    `Partner: ${booking.partnerName}`,
    `Practice Area: ${practice.name.en} / ${practice.name.vi}`,
    `Client: ${booking.clientName} (${booking.organization})`,
    `Privilege Tier: ${booking.confidentiality === 'board-sensitive' ? 'Board-Sensitive M&A Privilege' : 'Attorney-Client Standard Privilege'}`,
    booking.includeVietQrRetainer
      ? `Techcombank VietQR Retainer Reserved: VND ${booking.retainerAmountVnd.toLocaleString('en-US')} (Acc ${VIETQR_ACCOUNT.accountNumber} · ${VIETQR_ACCOUNT.accountName})`
      : 'Initial Chambers Conflict-Check & Scope Briefing',
  ].join('\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Veritas Corporate Law & Contract Studio//Consultation Locker//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking.matterCode}@veritas-legal-studio.vn`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(VIETQR_ACCOUNT.chambersAddress)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function loadLockedConsultations(): ConsultationBooking[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCKED_SLOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ConsultationBooking =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ConsultationBooking).slotKey === 'string' &&
        typeof (item as ConsultationBooking).matterCode === 'string'
    );
  } catch {
    return [];
  }
}

export function persistLockedConsultations(bookings: ConsultationBooking[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCKED_SLOTS_STORAGE_KEY, JSON.stringify(bookings.slice(0, 30)));
  } catch {
    // Safe fallback in restricted browsing modes
  }
}
