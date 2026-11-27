import type {
  ClauseId,
  ContractDraftConfig,
  ContractRiskReport,
  ContractTemplate,
  ContractTemplateId,
  Currency,
  JurisdictionId,
  JurisdictionOption,
  LegalClauseDefinition,
  Locale,
  RiskGrade,
  RiskSeverity,
  RiskWarning,
  SavedContractDraft,
} from '../types/legal';

export const USD_VND_RATE = 25400;
export const HIGH_VALUE_THRESHOLD_VND = 500_000_000;
export const SAVED_DRAFTS_STORAGE_KEY = 'veritas_legal_saved_drafts_v1';

export function formatContractCurrency(
  amountVnd: number,
  currency: Currency,
  locale: Locale
): string {
  const safeVnd = Math.max(0, Math.round(amountVnd));
  if (currency === 'USD') {
    const usd = Math.round(safeVnd / USD_VND_RATE);
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(usd);
  }
  const formatted = new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US').format(safeVnd);
  return locale === 'vi' ? `${formatted} VNĐ` : `VND ${formatted}`;
}

export const JURISDICTIONS: JurisdictionOption[] = [
  {
    id: 'vn-hcmc',
    label: {
      en: 'Ho Chi Minh City, Vietnam (Vietnam Law)',
      vi: 'TP. Hồ Chí Minh, Việt Nam (Pháp luật Việt Nam)',
    },
    governingLawClause: {
      en: 'This Agreement shall be governed by and construed in accordance with the laws of the Socialist Republic of Vietnam, including the Civil Code 2015 and Commercial Law 2005.',
      vi: 'Hợp Đồng này được điều chỉnh và giải thích theo pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam, bao gồm Bộ luật Dân sự 2015 và Luật Thương mại 2005.',
    },
    arbitrationSeat: {
      en: 'Ho Chi Minh City, Vietnam',
      vi: 'Thành phố Hồ Chí Minh, Việt Nam',
    },
  },
  {
    id: 'sg-siac',
    label: {
      en: 'Singapore (Singapore Law · ASEAN Cross-Border)',
      vi: 'Singapore (Pháp luật Singapore · Xuyên Biên Giới ASEAN)',
    },
    governingLawClause: {
      en: 'This Agreement shall be governed by the substantive laws of the Republic of Singapore, excluding its conflict-of-laws principles, for regional enforceability under the New York Convention.',
      vi: 'Hợp Đồng này được điều chỉnh bởi pháp luật nội dung của Cộng hòa Singapore, không bao gồm quy phạm xung đột pháp luật, bảo đảm khả năng thi hành theo Công ước New York.',
    },
    arbitrationSeat: {
      en: 'Singapore / HCMC Dual Chambers',
      vi: 'Singapore / Văn phòng Song song TP.HCM',
    },
  },
  {
    id: 'vn-sg-dual',
    label: {
      en: 'Vietnam–Singapore Dual Cross-Border B2B',
      vi: 'Song Phương Việt Nam – Singapore (B2B Xuyên Biên Giới)',
    },
    governingLawClause: {
      en: 'This Agreement is structured for cross-border execution between Vietnam and Singapore entities under Vietnamese commercial law with international arbitral enforceability.',
      vi: 'Hợp Đồng này được cấu trúc cho giao dịch xuyên biên giới giữa pháp nhân Việt Nam và Singapore theo Luật Thương mại Việt Nam kèm hiệu lực công nhận phán quyết trọng tài quốc tế.',
    },
    arbitrationSeat: {
      en: 'Ho Chi Minh City (VIAC International Panel)',
      vi: 'TP. Hồ Chí Minh (Hội đồng Quốc tế VIAC)',
    },
  },
  {
    id: 'us-vn-b2b',
    label: {
      en: 'US–Vietnam Cross-Border Tech & B2B Export',
      vi: 'Xuyên Biên Giới Mỹ – Việt Nam (Xuất Khẩu Công Nghệ B2B)',
    },
    governingLawClause: {
      en: 'This Agreement governs cross-border B2B technology services between a U.S. Counterparty and a Vietnam Delivery Entity with harmonized IP assignment and dual tax compliance.',
      vi: 'Hợp Đồng này điều chỉnh dịch vụ công nghệ B2B xuyên biên giới giữa Đối tác Hoa Kỳ và Đơn vị Triển khai Việt Nam với cơ chế chuyển giao SHTT và tuân thủ thuế song phương.',
    },
    arbitrationSeat: {
      en: 'Ho Chi Minh City / Neutral English-Language Tribunal',
      vi: 'TP. Hồ Chí Minh / Hội đồng Trọng tài Ngôn ngữ Tiếng Anh',
    },
  },
];

export const CONTRACT_TEMPLATES: ContractTemplate[] = [
  {
    id: 'software-msa',
    code: 'VRT-MSA-01',
    name: {
      en: 'Software Development MSA',
      vi: 'Hợp Đồng Khung Phát Triển Phần Mềm (MSA)',
    },
    shortName: {
      en: 'Software MSA',
      vi: 'Hợp Đồng MSA',
    },
    tagline: {
      en: 'Enterprise engineering master framework governing milestones, IP assignment, acceptance testing & SLA warranties.',
      vi: 'Khung pháp lý phát triển phần mềm cấp doanh nghiệp điều chỉnh cột mốc, chuyển giao mã nguồn, nghiệm thu & bảo hành SLA.',
    },
    statutoryBasis: {
      en: 'Civil Code No. 91/2015/QH13 · Commercial Law 2005 · Intellectual Property Law 2022',
      vi: 'Bộ luật Dân sự 91/2015/QH13 · Luật Thương mại 2005 · Luật Sở hữu Trí tuệ 2022',
    },
    recitals: {
      en: 'WHEREAS Party A seeks bespoke enterprise software architecture and production engineering services, and Party B possesses specialized technical capability to deliver the Deliverables under Statements of Work (SOW).',
      vi: 'XÉT RẰNG Bên A có nhu cầu thuê kiến trúc và phát triển phần mềm cấp doanh nghiệp, và Bên B có đầy đủ năng lực chuyên môn để bàn giao Sản Phẩm Công Việc theo từng Phụ Lục Phạm Vi (SOW).',
    },
    coreScope: {
      en: 'Party B shall architect, develop, test, and deploy the software deliverables specified in Schedule A in accordance with industry-standard security controls, clean code documentation, and agreed acceptance criteria.',
      vi: 'Bên B có trách nhiệm thiết kế kiến trúc, phát triển, kiểm thử và triển khai các sản phẩm phần mềm quy định tại Phụ lục A tuân thủ chuẩn an toàn thông tin, tài liệu mã nguồn và tiêu chí nghiệm thu đã thống nhất.',
    },
    defaultValueVnd: 850_000_000,
    recommendedClauses: [
      'ip_transfer',
      'liability_cap',
      'milestone_escrow',
      'viac_arbitration',
      'confidentiality_survival',
      'late_payment_penalty',
      'non_solicitation',
      'force_majeure',
    ],
    criticalClauses: ['ip_transfer', 'liability_cap', 'milestone_escrow', 'confidentiality_survival'],
  },
  {
    id: 'mutual-nda',
    code: 'VRT-NDA-02',
    name: {
      en: 'Mutual NDA',
      vi: 'Thỏa Thuận Bảo Mật Hai Chiều (Mutual NDA)',
    },
    shortName: {
      en: 'Mutual NDA',
      vi: 'Thỏa Thuận NDA',
    },
    tagline: {
      en: 'Reciprocal trade-secret, source-code, M&A data-room, and commercial pricing protection for pre-contract negotiations.',
      vi: 'Bảo vệ bí mật kinh doanh, mã nguồn, phòng dữ liệu M&A và cấu trúc giá hai chiều trong giai đoạn đàm phán tiền hợp đồng.',
    },
    statutoryBasis: {
      en: 'Civil Code 2015 · Intellectual Property Law 2022 (Art. 84–85 Trade Secrets) · Law on Competition',
      vi: 'Bộ luật Dân sự 2015 · Luật Sở hữu Trí tuệ 2022 (Điều 84–85 Bí mật Kinh doanh) · Luật Cạnh tranh',
    },
    recitals: {
      en: 'WHEREAS Party A and Party B intend to exchange proprietary technical, financial, and commercial Confidential Information solely to evaluate a prospective strategic transaction or collaboration.',
      vi: 'XÉT RẰNG Bên A và Bên B dự kiến trao đổi các Thông Tin Bảo Mật về kỹ thuật, tài chính và thương mại duy nhất nhằm đánh giá cơ hội hợp tác hoặc giao dịch chiến lược.',
    },
    coreScope: {
      en: 'Each Receiving Party shall safeguard all Confidential Information using at least the same degree of care it applies to its own crown-jewel trade secrets, and never less than reasonable institutional care, restricting access strictly to need-to-know authorized personnel.',
      vi: 'Mỗi Bên Nhận có nghĩa vụ bảo vệ toàn bộ Thông Tin Bảo Mật với mức độ cẩn trọng tối thiểu tương đương bí mật kinh doanh cốt lõi của chính mình, chỉ cấp quyền tiếp cận cho nhân sự có thẩm quyền trên nguyên tắc cần biết.',
    },
    defaultValueVnd: 0,
    recommendedClauses: [
      'confidentiality_survival',
      'liability_cap',
      'non_solicitation',
      'viac_arbitration',
      'force_majeure',
    ],
    criticalClauses: ['confidentiality_survival', 'viac_arbitration', 'non_solicitation'],
    nonMonetary: true,
  },
  {
    id: 'b2b-contractor',
    code: 'VRT-B2B-03',
    name: {
      en: 'Freelance / B2B Contractor Agreement',
      vi: 'Hợp Đồng Chuyên Gia Độc Lập / Nhà Thầu B2B',
    },
    shortName: {
      en: 'B2B Contractor',
      vi: 'Nhà Thầu B2B',
    },
    tagline: {
      en: 'Independent consultant & cross-border B2B engineering agreement protecting contractor autonomy, milestone payout & IP.',
      vi: 'Hợp đồng dịch vụ chuyên gia độc lập & nhà thầu B2B xuyên biên giới bảo vệ quyền tự chủ, thanh toán theo mốc và SHTT.',
    },
    statutoryBasis: {
      en: 'Civil Code 2015 (Service Contracts Art. 513–521) · Commercial Law 2005 · Foreign Contractor Tax Circular 103',
      vi: 'Bộ luật Dân sự 2015 (HĐ Dịch vụ Điều 513–521) · Luật Thương mại 2005 · Thông tư 103 Thuế Nhà Thầu',
    },
    recitals: {
      en: 'WHEREAS Party A desires to engage Party B strictly as an independent B2B contractor (and not an employee or legal agent) to perform specialized engineering, advisory, or product delivery mandates.',
      vi: 'XÉT RẰNG Bên A mong muốn thuê Bên B với tư cách hoàn toàn là nhà thầu B2B độc lập (không phải người lao động hay đại diện pháp lý) để thực hiện các hạng mục kỹ thuật, tư vấn hoặc sản phẩm chuyên sâu.',
    },
    coreScope: {
      en: 'Party B controls the methodology, working schedule, and tools required to achieve agreed milestone deliverables, invoicing Party A upon objective milestone sign-off with zero payroll or employment misclassification liability.',
      vi: 'Bên B toàn quyền quyết định phương pháp kỹ thuật, lịch trình làm việc và công cụ để hoàn thành sản phẩm theo mốc, xuất hóa đơn thanh toán khi nghiệm thu mốc mà không phát sinh quan hệ lao động.',
    },
    defaultValueVnd: 320_000_000,
    recommendedClauses: [
      'ip_transfer',
      'liability_cap',
      'milestone_escrow',
      'late_payment_penalty',
      'confidentiality_survival',
      'viac_arbitration',
      'force_majeure',
    ],
    criticalClauses: ['ip_transfer', 'liability_cap', 'milestone_escrow', 'late_payment_penalty'],
  },
  {
    id: 'saas-dpa',
    code: 'VRT-DPA-04',
    name: {
      en: 'SaaS Terms & DPA',
      vi: 'Điều Khoản SaaS & Thỏa Thuận Xử Lý Dữ Liệu (DPA)',
    },
    shortName: {
      en: 'SaaS & DPA',
      vi: 'SaaS & DPA',
    },
    tagline: {
      en: 'Cloud subscription framework paired with Vietnam Decree 13/2023 PDPD & cross-border data processor safeguards.',
      vi: 'Khung thuê bao phần mềm đám mây tích hợp tuân thủ Nghị định 13/2023/NĐ-CP về Bảo vệ Dữ liệu Cá nhân & kiểm soát xử lý dữ liệu.',
    },
    statutoryBasis: {
      en: 'Decree 13/2023/ND-CP (PDPD) · Law on Cybersecurity 2018 · Law on E-Transactions 2023',
      vi: 'Nghị định 13/2023/NĐ-CP (PDPD) · Luật An ninh Mạng 2018 · Luật Giao dịch Điện tử 2023',
    },
    recitals: {
      en: 'WHEREAS Party B operates a cloud-hosted Software-as-a-Service platform and processes Customer Personal Data strictly as a Data Processor on behalf of Party A (Data Controller) pursuant to Vietnam Decree 13/2023/ND-CP.',
      vi: 'XÉT RẰNG Bên B vận hành nền tảng Phần mềm dưới dạng Dịch vụ (SaaS) và xử lý Dữ Liệu Cá Nhân Khách Hàng thuần túy với tư cách Bên Xử Lý Dữ Liệu theo ủy quyền của Bên A (Bên Kiểm Soát Dữ Liệu) tuân thủ Nghị định 13/2023/NĐ-CP.',
    },
    coreScope: {
      en: 'Party B grants Party A a non-exclusive subscription license at 99.9% monthly uptime SLA, maintaining AES-256 encryption at rest, 72-hour personal data breach notification, and verifiable sub-processor governance.',
      vi: 'Bên B cấp cho Bên A quyền sử dụng thuê bao không độc quyền với cam kết uptime 99,9%/tháng, mã hóa dữ liệu AES-256, thông báo sự cố dữ liệu cá nhân trong vòng 72 giờ và quản trị danh mục bên xử lý phụ minh bạch.',
    },
    defaultValueVnd: 600_000_000,
    recommendedClauses: [
      'confidentiality_survival',
      'liability_cap',
      'ip_transfer',
      'viac_arbitration',
      'milestone_escrow',
      'late_payment_penalty',
      'force_majeure',
    ],
    criticalClauses: ['confidentiality_survival', 'liability_cap', 'viac_arbitration'],
  },
];

export const LEGAL_CLAUSES: LegalClauseDefinition[] = [
  {
    id: 'ip_transfer',
    articleCode: 'ART. 04',
    category: 'ip_data',
    weight: 20,
    omissionSeverity: 'critical',
    title: {
      en: 'IP Ownership Transfer upon Full Settlement',
      vi: 'Chuyển Giao Quyền SHTT Khi Thanh Toán Đủ',
    },
    summary: {
      en: 'Transfers foreground source code & deliverables IP exclusively to Party A only upon 100% cleared invoice settlement; preserves Party B background frameworks.',
      vi: 'Chuyển giao độc quyền SHTT mã nguồn & sản phẩm cho Bên A chỉ khi thanh toán đủ 100%; bảo toàn thư viện nền tảng của Bên B.',
    },
    riskIfOmitted: {
      en: 'CRITICAL IP AMBIGUITY: Without explicit conditional IP transfer, ownership of custom software deliverables remains disputed under Vietnam IP Law 2022 and contractors lose leverage against non-payment.',
      vi: 'RỦI RO NGHIÊM TRỌNG VỀ SHTT: Thiếu điều khoản chuyển giao có điều kiện khiến quyền sở hữu mã nguồn tùy chỉnh dễ phát sinh tranh chấp theo Luật SHTT 2022 và mất công cụ bảo vệ dòng tiền.',
    },
    renderText: ({ partyA, partyB }) => ({
      en: `Subject to and conditioned strictly upon ${partyA}'s full and irrevocable settlement of all undisputed Fees due hereunder, ${partyB} hereby assigns to ${partyA} all worldwide right, title, and interest in the Foreground Deliverables specifically created under this Agreement. ${partyB} retains exclusive ownership of all pre-existing tools, generic architectural patterns, and Background IP, granting ${partyA} a perpetual, royalty-free internal license to use any Background IP embedded in the Deliverables.`,
      vi: `Phụ thuộc tuyệt đối vào điều kiện ${partyA} đã thanh toán đầy đủ và không hủy ngang toàn bộ Phí Dịch Vụ đến hạn, ${partyB} chuyển giao cho ${partyA} toàn bộ quyền sở hữu và quyền tài sản trên phạm vi toàn cầu đối với Sản Phẩm Tạo Mới theo Hợp Đồng này. ${partyB} giữ nguyên quyền sở hữu độc quyền đối với công cụ có sẵn, khung kiến trúc nền tảng (Background IP) và cấp cho ${partyA} quyền sử dụng nội bộ vĩnh viễn, miễn phí bản quyền đối với phần Background IP tích hợp trong Sản Phẩm.`,
    }),
  },
  {
    id: 'liability_cap',
    articleCode: 'ART. 05',
    category: 'financial',
    weight: 18,
    omissionSeverity: 'critical',
    title: {
      en: 'Liability Cap 100% of Fees',
      vi: 'Giới Hạn Trách Nhiệm 100% Giá Trị Phí',
    },
    summary: {
      en: 'Caps aggregate contractual damages at 100% of fees paid in the preceding 12 months and excludes indirect or consequential profit loss.',
      vi: 'Giới hạn tổng mức bồi thường thiệt hại tối đa bằng 100% phí đã thanh toán trong 12 tháng gần nhất và loại trừ thiệt hại gián tiếp.',
    },
    riskIfOmitted: {
      en: 'UNLIMITED FINANCIAL EXPOSURE: Omitting a liability ceiling exposes both corporate entities to uncapped consequential damages and lost-profit claims exceeding the contract value.',
      vi: 'PHƠI NHIỄM TÀI CHÍNH KHÔNG GIỚI HẠN: Thiếu trần trách nhiệm bồi thường khiến doanh nghiệp đối mặt rủi ro yêu cầu bồi thường thiệt hại gián tiếp vượt xa giá trị hợp đồng.',
    },
    renderText: ({ partyA, partyB, formattedValue }) => ({
      en: `Except for willful misconduct, fraud, or breach of confidentiality, the aggregate cumulative liability of either ${partyA} or ${partyB} arising out of or relating to this Agreement shall not exceed one hundred percent (100%) of the total Fees actually paid or payable hereunder (referenced at ${formattedValue}) during the twelve (12) months preceding the claim. Neither Party shall be liable for indirect, incidental, punitive, or consequential loss of revenue or data.`,
      vi: `Ngoại trừ hành vi cố ý vi phạm, gian lận hoặc vi phạm nghĩa vụ bảo mật, tổng trách nhiệm bồi thường cộng dồn của ${partyA} hoặc ${partyB} phát sinh từ Hợp Đồng này không vượt quá một trăm phần trăm (100%) tổng Phí thực tế đã thanh toán hoặc đến hạn (giá trị tham chiếu ${formattedValue}) trong mười hai (12) tháng liền trước thời điểm khiếu nại. Không Bên nào chịu trách nhiệm đối với thiệt hại gián tiếp, mất doanh thu hoặc mất lợi nhuận phát sinh.`,
    }),
  },
  {
    id: 'milestone_escrow',
    articleCode: 'ART. 06',
    category: 'financial',
    weight: 14,
    omissionSeverity: 'high',
    title: {
      en: '30/40/30 Milestone Escrow',
      vi: 'Thanh Toán Ký Quỹ Theo Cột Mốc 30/40/30',
    },
    summary: {
      en: 'Splits settlement into 30% kickoff retainer, 40% UAT/staging sign-off, and 30% production handover within 7 business days.',
      vi: 'Phân bổ thanh toán: 30% khởi động, 40% nghiệm thu UAT/Staging, và 30% bàn giao Production trong 07 ngày làm việc.',
    },
    riskIfOmitted: {
      en: 'HIGH CASH-FLOW & DELIVERY DEFAULT RISK: Without structured 30/40/30 milestone tranches, work-in-progress credit risk and scope-creep payment holds escalate sharply.',
      vi: 'RỦI RO DÒNG TIỀN & ĐÌNH TRỆ NGHIỆM THU CAO: Thiếu cơ cấu phân kỳ 30/40/30 làm tăng nguy cơ chiếm dụng vốn thi công và bế tắc thanh toán cuối kỳ.',
    },
    renderText: ({ partyA, partyB, formattedValue }) => ({
      en: `The Total Contract Value (${formattedValue}) shall be disbursed by ${partyA} to ${partyB} via bank transfer or designated escrow in three objective tranches: (a) 30% non-refundable mobilization deposit upon execution; (b) 40% upon written UAT / staging milestone approval; and (c) 30% final settlement within seven (7) business days of production handover. Deemed acceptance occurs if ${partyA} submits no material defect report within five (5) business days of delivery.`,
      vi: `Tổng Giá Trị Hợp Đồng (${formattedValue}) được ${partyA} thanh toán cho ${partyB} qua chuyển khoản ngân hàng hoặc tài khoản ký quỹ theo ba đợt minh bạch: (a) 30% đặt cọc khởi động ngay khi ký kết; (b) 40% khi ký biên bản nghiệm thu mốc UAT / Staging; và (c) 30% quyết toán trong vòng bảy (07) ngày làm việc kể từ ngày bàn giao Production. Sản phẩm được mặc nhiên xem là đã nghiệm thu nếu ${partyA} không gửi phản hồi lỗi trọng yếu trong năm (05) ngày làm việc.`,
    }),
  },
  {
    id: 'confidentiality_survival',
    articleCode: 'ART. 07',
    category: 'ip_data',
    weight: 13,
    omissionSeverity: 'critical',
    title: {
      en: 'Confidentiality 3-Year Survival',
      vi: 'Hiệu Lực Bảo Mật Duy Trì 3 Năm',
    },
    summary: {
      en: 'Mandates strict non-disclosure of source code, pricing, client lists & personal data surviving 36 months post-termination.',
      vi: 'Bắt buộc bảo mật mã nguồn, cấu trúc giá, danh sách khách hàng và dữ liệu cá nhân kéo dài 36 tháng sau khi chấm dứt hợp đồng.',
    },
    riskIfOmitted: {
      en: 'CRITICAL DATA & TRADE-SECRET LEAKAGE: Without post-termination survival, confidentiality duties lapse immediately upon expiration or early termination.',
      vi: 'LỖ HỔNG BẢO MẬT & DỮ LIỆU NGHIÊM TRỌNG: Nếu không có điều khoản hiệu lực tồn tại sau chấm dứt, nghĩa vụ bảo mật chấm dứt ngay khi hợp đồng kết thúc.',
    },
    renderText: ({ partyA, partyB }) => ({
      en: `Both ${partyA} and ${partyB} shall hold all technical architectures, source code, commercial terms, and personal data in strict confidence. These confidentiality and data-protection obligations shall survive expiration or early termination of this Agreement for a period of three (3) years (36 months), and indefinitely for statutory trade secrets and personal data regulated under Decree 13/2023/ND-CP.`,
      vi: `Cả ${partyA} và ${partyB} cam kết bảo mật tuyệt đối toàn bộ kiến trúc kỹ thuật, mã nguồn, điều kiện thương mại và dữ liệu cá nhân. Nghĩa vụ bảo mật và bảo vệ dữ liệu này tiếp tục duy trì hiệu lực trong thời hạn ba (03) năm (36 tháng) sau khi Hợp Đồng hết hạn hoặc chấm dứt trước hạn, và vô thời hạn đối với bí mật kinh doanh cũng như dữ liệu cá nhân thuộc phạm vi Nghị định 13/2023/NĐ-CP.`,
    }),
  },
  {
    id: 'viac_arbitration',
    articleCode: 'ART. 08',
    category: 'governance',
    weight: 13,
    omissionSeverity: 'high',
    title: {
      en: 'VIAC Arbitration HCMC',
      vi: 'Trọng Tài Thương Mại VIAC TP.HCM',
    },
    summary: {
      en: 'Directs unresolved disputes to confidential, final & binding arbitration at Vietnam International Arbitration Centre (VIAC) in HCMC.',
      vi: 'Giải quyết tranh chấp bằng trọng tài bảo mật, chung thẩm tại Trung tâm Trọng tài Quốc tế Việt Nam (VIAC) chi nhánh TP.HCM.',
    },
    riskIfOmitted: {
      en: 'PUBLIC LITIGATION & ENFORCEMENT DELAY: Defaulting to public local courts risks multi-year appeals, public exposure of commercial terms, and weak cross-border enforcement.',
      vi: 'RỦI RO KIỆN TỤNG CÔNG KHAI & KÉO DÀI: Thiếu thỏa thuận trọng tài khiến tranh chấp bị đưa ra tòa án công khai nhiều cấp, dễ lộ bí mật kinh doanh và khó thi hành án quốc tế.',
    },
    renderText: ({ jurisdictionNameEn, jurisdictionNameVi }) => ({
      en: `Any dispute arising out of or in relation to this Agreement shall first be negotiated in good faith by executive officers for fifteen (15) days. Failing resolution, the dispute shall be finally resolved by arbitration administered by the Vietnam International Arbitration Centre (VIAC) in accordance with its Rules of Arbitration. Seat of arbitration: ${jurisdictionNameEn} (HCMC Chambers). The tribunal shall consist of one (1) bilingual arbitrator, proceedings shall remain strictly confidential, and the arbitral award shall be final and binding.`,
      vi: `Mọi tranh chấp phát sinh từ hoặc liên quan đến Hợp Đồng này trước hết sẽ được lãnh đạo cấp cao hai Bên thương lượng thiện chí trong mười lăm (15) ngày. Nếu không đạt thỏa thuận, tranh chấp sẽ được giải quyết chung thẩm tại Trung tâm Trọng tài Quốc tế Việt Nam (VIAC) theo Quy tắc Tố tụng Trọng tài của VIAC. Địa điểm trọng tài: ${jurisdictionNameVi} (Chi nhánh TP.HCM). Hội đồng trọng tài gồm một (01) trọng tài viên song ngữ, phiên họp bảo mật tuyệt đối và phán quyết có giá trị chung thẩm bắt buộc thi hành.`,
    }),
  },
  {
    id: 'late_payment_penalty',
    articleCode: 'ART. 09',
    category: 'financial',
    weight: 8,
    omissionSeverity: 'medium',
    title: {
      en: 'Penalty for Late Payment 0.05%/day',
      vi: 'Phạt Chậm Thanh Toán 0,05%/Ngày',
    },
    summary: {
      en: 'Imposes 0.05% daily late-interest accrual (capped at 8% statutory Commercial Law limit) plus right to suspend deliverables after 10 overdue days.',
      vi: 'Áp dụng lãi chậm thanh toán 0,05%/ngày (tối đa 8% phần nghĩa vụ vi phạm theo Luật Thương mại) kèm quyền tạm dừng dịch vụ sau 10 ngày quá hạn.',
    },
    riskIfOmitted: {
      en: 'RECEIVABLES DELAY EXPOSURE: Without liquidated late-payment remedies and suspension rights, invoices frequently stretch 45–90 days past due.',
      vi: 'RỦI RO CHẬM CÔNG NỢ: Thiếu chế tài lãi phạt và quyền tạm ngừng bàn giao khiến thời gian thu hồi công nợ dễ kéo dài 45–90 ngày.',
    },
    renderText: ({ partyA, partyB }) => ({
      en: `Any undisputed invoice remaining unpaid beyond its due date shall accrue late-payment interest at 0.05% per calendar day on the overdue balance, subject to the statutory 8% penalty cap under Article 301 of Vietnam Commercial Law 2005 where applicable. Should any overdue balance exceed ten (10) business days after written notice, ${partyB} reserves the right to suspend ongoing milestones without penalty until ${partyA} cures payment in full.`,
      vi: `Mọi khoản thanh toán không có tranh chấp bị quá hạn sẽ phát sinh khoản phạt và lãi chậm trả ở mức 0,05%/ngày trên số dư quá hạn, tuân thủ mức trần phạt vi phạm 8% theo Điều 301 Luật Thương mại 2005 (nếu áp dụng). Nếu khoản quá hạn kéo dài quá mười (10) ngày làm việc sau thông báo bằng văn bản, ${partyB} có quyền tạm ngưng triển khai các cột mốc tiếp theo mà không bị phạt cho đến khi ${partyA} hoàn tất thanh toán.`,
    }),
  },
  {
    id: 'non_solicitation',
    articleCode: 'ART. 10',
    category: 'governance',
    weight: 8,
    omissionSeverity: 'medium',
    title: {
      en: 'Non-Solicitation 12 Months',
      vi: 'Cấm Lôi Kéo Nhân Sự & Khách Hàng 12 Tháng',
    },
    summary: {
      en: 'Prevents either party from directly poaching key engineers, legal counsel, or assigned staff for 12 months post-engagement.',
      vi: 'Ngăn chặn cả hai bên trực tiếp tuyển dụng hoặc lôi kéo kỹ sư chủ chốt, nhân sự dự án trong 12 tháng sau khi kết thúc hợp đồng.',
    },
    riskIfOmitted: {
      en: 'KEY TALENT POACHING RISK: Embedded engineers and senior project leads remain exposed to direct solicitation without enforceable liquidated recruitment fees.',
      vi: 'RỦI RO LÔI KÉO NHÂN SỰ CHỦ CHỐT: Đội ngũ kỹ sư và chuyên gia tham gia dự án thiếu hàng rào pháp lý chống tuyển dụng trực tiếp không qua thỏa thuận.',
    },
    renderText: ({ partyA, partyB }) => ({
      en: `During the term of this Agreement and for twelve (12) months following its completion, neither ${partyA} nor ${partyB} shall directly or indirectly solicit, recruit, or engage any key engineering, management, or advisory personnel of the other Party who materially participated in the engagement, without prior written consent. Breach shall entitle the aggrieved Party to liquidated recruitment compensation equal to six (6) months of the solicited individual's gross remuneration.`,
      vi: `Trong suốt thời hạn Hợp Đồng và mười hai (12) tháng tiếp theo sau khi kết thúc, cả ${partyA} và ${partyB} cam kết không trực tiếp hoặc gián tiếp lôi kéo, tuyển dụng hoặc ký hợp đồng riêng với bất kỳ nhân sự kỹ thuật, quản lý hoặc cố vấn chủ chốt nào của Bên kia đã trực tiếp tham gia dự án nếu không có chấp thuận bằng văn bản. Bên vi phạm phải thanh toán khoản bồi thường chi phí tuyển dụng tương đương sáu (06) tháng tổng thu nhập của nhân sự đó.`,
    }),
  },
  {
    id: 'force_majeure',
    articleCode: 'ART. 11',
    category: 'governance',
    weight: 6,
    omissionSeverity: 'medium',
    title: {
      en: 'Force Majeure & Suspension Notice',
      vi: 'Bất Khả Kháng & Thông Báo Tạm Ngưng',
    },
    summary: {
      en: 'Excuses non-performance caused by objective extraordinary events with mandatory 5-day notice and equitable timeline extension.',
      vi: 'Miễn trừ trách nhiệm vi phạm do sự kiện khách quan bất khả kháng kèm nghĩa vụ thông báo trong 05 ngày và gia hạn tiến độ tương ứng.',
    },
    riskIfOmitted: {
      en: 'STRICT LIABILITY DURING DISRUPTIONS: Omitting Force Majeure notice rules creates friction over timeline extensions during cloud outages, regulatory freezes, or natural disasters.',
      vi: 'RỦI RO TRÁCH NHIỆM NGHIÊM NGẶT KHI SỰ CỐ: Thiếu điều khoản Bất khả kháng gây tranh cãi về gia hạn tiến độ khi phát sinh thiên tai, gián đoạn hạ tầng diện rộng hoặc thay đổi chính sách đột ngột.',
    },
    renderText: () => ({
      en: 'Neither Party shall be liable for delay or non-performance (excluding payment obligations already due) caused by a Force Majeure Event under Article 156 of the Vietnam Civil Code 2015, including natural disasters, sovereign embargoes, or nationwide utility failures. The affected Party must notify the other in writing within five (5) business days and mitigate impacts; schedules extend day-for-day. If disruption persists beyond forty-five (45) days, either Party may terminate without fault.',
      vi: 'Không Bên nào phải chịu trách nhiệm đối với sự chậm trễ hoặc không thực hiện nghĩa vụ (trừ nghĩa vụ thanh toán đã đến hạn) do Sự Kiện Bất Khả Kháng theo Điều 156 Bộ luật Dân sự 2015 bao gồm thiên tai, lệnh cấm vận hoặc gián đoạn hạ tầng diện rộng. Bên bị ảnh hưởng phải thông báo bằng văn bản trong vòng năm (05) ngày làm việc và nỗ lực khắc phục; tiến độ được gia hạn tương ứng. Nếu sự kiện kéo dài quá bốn mươi lăm (45) ngày, mỗi Bên có quyền chấm dứt Hợp Đồng mà không bị phạt.',
    }),
  },
];

export function getTemplateById(id: ContractTemplateId): ContractTemplate {
  const found = CONTRACT_TEMPLATES.find((t) => t.id === id);
  return found ?? CONTRACT_TEMPLATES[0];
}

export function getJurisdictionById(id: JurisdictionId): JurisdictionOption {
  const found = JURISDICTIONS.find((j) => j.id === id);
  return found ?? JURISDICTIONS[0];
}

export function getClauseById(id: ClauseId): LegalClauseDefinition {
  const found = LEGAL_CLAUSES.find((c) => c.id === id);
  return found ?? LEGAL_CLAUSES[0];
}

export function createDefaultContractConfig(
  templateId: ContractTemplateId = 'software-msa'
): ContractDraftConfig {
  const template = getTemplateById(templateId);
  return {
    templateId: template.id,
    partyA: 'Apex Meridian Ventures JSC',
    partyARep: 'Nguyen Quang Minh — Chief Executive Officer',
    partyB: 'TVT Engineering & Digital Architecture Co., Ltd.',
    partyBRep: 'Truong Van Tinh — Principal Solution Architect',
    contractValueVnd: template.defaultValueVnd,
    effectiveDate: '2026-12-01',
    jurisdictionId: 'vn-hcmc',
    enabledClauses: [...template.recommendedClauses],
  };
}

const SEVERITY_RANK: Record<RiskSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  advisory: 3,
};

/**
 * Computes live 0-100 Contract Protection & Legal Risk Score along with
 * itemized omission warnings, template-specific compliance flags, and clause conflicts.
 */
export function evaluateContractRisk(config: ContractDraftConfig): ContractRiskReport {
  const template = getTemplateById(config.templateId);
  const enabledSet = new Set<ClauseId>(config.enabledClauses);
  const warnings: RiskWarning[] = [];

  // Calculate base weighted coverage tailored to template applicability
  const applicableClauses = template.nonMonetary
    ? LEGAL_CLAUSES.filter((c) => c.id !== 'milestone_escrow' && c.id !== 'late_payment_penalty')
    : LEGAL_CLAUSES;

  const maxWeight = applicableClauses.reduce((acc, c) => acc + c.weight, 0);
  const earnedWeight = applicableClauses.reduce(
    (acc, c) => acc + (enabledSet.has(c.id) ? c.weight : 0),
    0
  );

  let rawScore = maxWeight > 0 ? Math.round((earnedWeight / maxWeight) * 100) : 0;

  // Missing clause warnings
  for (const clause of applicableClauses) {
    if (!enabledSet.has(clause.id)) {
      const isTemplateCritical = template.criticalClauses.includes(clause.id);
      const severity: RiskSeverity = isTemplateCritical ? 'critical' : clause.omissionSeverity;

      // Extra deduction if template-critical clause is omitted
      if (isTemplateCritical) {
        rawScore -= 4;
      }

      warnings.push({
        id: `omit-${clause.id}`,
        severity,
        code: `OMIT-${clause.articleCode.replace(/[^A-Z0-9]/g, '')}`,
        title: {
          en: `Omitted: ${clause.title.en}`,
          vi: `Thiếu điều khoản: ${clause.title.vi}`,
        },
        detail: clause.riskIfOmitted,
        suggestedClauseId: clause.id,
      });
    }
  }

  // Template-specific statutory compliance alert: SaaS DPA without 3-year confidentiality survival
  if (template.id === 'saas-dpa' && !enabledSet.has('confidentiality_survival')) {
    rawScore -= 8;
    warnings.push({
      id: 'pdpd-compliance-alert',
      severity: 'critical',
      code: 'PDPD-13/2023',
      title: {
        en: 'Vietnam Decree 13/2023 PDPD Data Survival Gap',
        vi: 'Lỗ Hổng Tuân Thủ Nghị Định 13/2023/NĐ-CP (PDPD)',
      },
      detail: {
        en: 'SaaS Data Processing Agreements must mandate post-termination confidentiality & personal data erasure survival to satisfy Vietnam PDPD obligations.',
        vi: 'Thỏa thuận Xử lý Dữ liệu SaaS bắt buộc quy định duy trì nghĩa vụ bảo mật và hủy dữ liệu sau chấm dứt theo Nghị định 13/2023/NĐ-CP.',
      },
      suggestedClauseId: 'confidentiality_survival',
    });
  }

  // High-value commercial exposure check (>= 500M VND)
  if (!template.nonMonetary && config.contractValueVnd >= HIGH_VALUE_THRESHOLD_VND) {
    if (!enabledSet.has('milestone_escrow') || !enabledSet.has('viac_arbitration')) {
      rawScore -= 6;
      const missingTarget: ClauseId = !enabledSet.has('milestone_escrow')
        ? 'milestone_escrow'
        : 'viac_arbitration';
      warnings.push({
        id: 'high-value-exposure',
        severity: 'high',
        code: 'VAL-500M+',
        title: {
          en: 'High-Value Transaction Safeguard Alert (>= 500M VND)',
          vi: 'Cảnh Báo Bảo Vệ Giao Dịch Giá Trị Lớn (>= 500 Triệu VNĐ)',
        },
        detail: {
          en: 'Commercial contracts at or above VND 500M (~$20,000) require both 30/40/30 Milestone Escrow and VIAC Arbitration to insulate balance-sheet exposure.',
          vi: 'Hợp đồng thương mại từ 500 triệu VNĐ (~$20,000) trở lên cần kích hoạt đồng thời Ký quỹ 30/40/30 và Trọng tài VIAC để phòng ngừa rủi ro công nợ.',
        },
        suggestedClauseId: missingTarget,
      });
    }
  }

  // Clause conflict / structural redundancy alert on Mutual NDA
  if (template.nonMonetary) {
    if (enabledSet.has('milestone_escrow')) {
      rawScore -= 3;
      warnings.push({
        id: 'conflict-nda-escrow',
        severity: 'advisory',
        code: 'CONFLICT-NDA-01',
        title: {
          en: 'Clause Mismatch: Payment Escrow in Non-Monetary Mutual NDA',
          vi: 'Xung Đột Cấu Trúc: Ký Quỹ Thanh Toán Trong Mutual NDA Phi Tài Chính',
        },
        detail: {
          en: 'Mutual NDAs typically involve no milestone fee disbursements. Retain payment escrow only if paired with a binding commercial option fee.',
          vi: 'Thỏa thuận NDA hai chiều thông thường không phát sinh thanh toán theo mốc. Chỉ nên giữ điều khoản ký quỹ nếu có phí độc quyền đàm phán.',
        },
        conflictClauseId: 'milestone_escrow',
      });
    }
    if (enabledSet.has('late_payment_penalty')) {
      rawScore -= 3;
      warnings.push({
        id: 'conflict-nda-late-fee',
        severity: 'advisory',
        code: 'CONFLICT-NDA-02',
        title: {
          en: 'Clause Mismatch: Late Payment Penalty in Pure Mutual NDA',
          vi: 'Xung Đột Cấu Trúc: Phạt Chậm Thanh Toán Trong Mutual NDA',
        },
        detail: {
          en: 'Late invoice interest has no commercial base inside a standalone NDA and may confuse counterparty legal counsel during redline review.',
          vi: 'Điều khoản lãi phạt chậm trả không có cơ sở hóa đơn trong NDA độc lập và có thể làm kéo dài vòng rà soát pháp chế đối tác.',
        },
        conflictClauseId: 'late_payment_penalty',
      });
    }
  }

  // Party legal entity validation
  if (!config.partyA.trim() || !config.partyB.trim()) {
    rawScore -= 5;
    warnings.push({
      id: 'missing-party-identity',
      severity: 'high',
      code: 'EXEC-PARTY',
      title: {
        en: 'Incomplete Legal Counterparty Identification',
        vi: 'Thiếu Tên Pháp Nhân Các Bên Giao Kết',
      },
      detail: {
        en: 'Specify full registered legal entity names for both Party A and Party B to ensure binding enforceability upon execution.',
        vi: 'Cần điền đầy đủ tên pháp nhân đăng ký của cả Bên A và Bên B để bảo đảm hiệu lực ràng buộc khi ký kết.',
      },
    });
  }

  const score = Math.max(0, Math.min(100, rawScore));
  const grade: RiskGrade =
    score >= 80 ? 'institutional' : score >= 55 ? 'guarded' : 'exposed';

  // Category scores (0 - 100)
  const calcCat = (cat: 'ip_data' | 'financial' | 'governance'): number => {
    const items = applicableClauses.filter((c) => c.category === cat);
    if (items.length === 0) return 100;
    const total = items.reduce((sum, c) => sum + c.weight, 0);
    const active = items.reduce((sum, c) => sum + (enabledSet.has(c.id) ? c.weight : 0), 0);
    return Math.round((active / total) * 100);
  };

  warnings.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

  return {
    score,
    grade,
    enabledCount: config.enabledClauses.length,
    totalClauses: LEGAL_CLAUSES.length,
    categoryScores: {
      ipAndData: calcCat('ip_data'),
      financial: calcCat('financial'),
      governance: calcCat('governance'),
    },
    warnings,
  };
}

/**
 * Generates an executive bilingual Markdown legal draft ready for redlining or archival storage.
 */
export function generateContractMarkdown(
  config: ContractDraftConfig,
  currency: Currency,
  locale: Locale
): string {
  const template = getTemplateById(config.templateId);
  const jurisdiction = getJurisdictionById(config.jurisdictionId);
  const report = evaluateContractRisk(config);
  const formattedVal = formatContractCurrency(config.contractValueVnd, currency, locale);
  const partyA = config.partyA.trim() || '[PARTY A LEGAL ENTITY]';
  const partyB = config.partyB.trim() || '[PARTY B LEGAL ENTITY]';
  const partyARep = config.partyARep.trim() || '[Authorized Signatory]';
  const partyBRep = config.partyBRep.trim() || '[Authorized Signatory]';

  const activeClauseDefs = LEGAL_CLAUSES.filter((c) => config.enabledClauses.includes(c.id));

  const lines: string[] = [
    `# VERITAS CORPORATE LAW & CONTRACT STUDIO`,
    `## ${template.name.en} / ${template.name.vi}`,
    '',
    `- **Document Reference:** \`${template.code}-${config.effectiveDate.replace(/-/g, '')}\``,
    `- **Effective Date:** ${config.effectiveDate}`,
    `- **Governing Jurisdiction:** ${jurisdiction.label.en} | ${jurisdiction.label.vi}`,
    `- **Contract Value:** ${formattedVal}`,
    `- **Veritas Legal Protection Score:** **${report.score}/100** (${report.grade.toUpperCase()})`,
    `- **Statutory Basis:** ${template.statutoryBasis.en}`,
    '',
    '---',
    '',
    '### 1. CONTRACTING PARTIES / CÁC BÊN GIAO KẾT',
    '',
    `| Role / Vai trò | Legal Entity / Pháp nhân | Representative / Người đại diện |`,
    `| :--- | :--- | :--- |`,
    `| **Party A (Client / Disclosing)** | ${partyA} | ${partyARep} |`,
    `| **Party B (Provider / Receiving)** | ${partyB} | ${partyBRep} |`,
    '',
    '### 2. RECITALS & SCOPE / XÉT RẰNG & PHẠM VI CÔNG VIỆC',
    '',
    `**[EN]** ${template.recitals.en}`,
    '',
    `**[VI]** ${template.recitals.vi}`,
    '',
    `**[EN — Scope]** ${template.coreScope.en}`,
    '',
    `**[VI — Phạm vi]** ${template.coreScope.vi}`,
    '',
    '### 3. GOVERNING LAW / LUẬT ĐIỀU CHỈNH',
    '',
    `**[EN]** ${jurisdiction.governingLawClause.en}`,
    '',
    `**[VI]** ${jurisdiction.governingLawClause.vi}`,
    '',
    '---',
    '',
    '### 4. OPERATIVE PROTECTIVE CLAUSES / CÁC ĐIỀU KHOẢN BẢO VỆ CHÍNH THỨC',
    '',
  ];

  if (activeClauseDefs.length === 0) {
    lines.push(
      '> **WARNING:** No protective clauses enabled. Immediate legal review is required prior to execution.',
      ''
    );
  } else {
    activeClauseDefs.forEach((clause, idx) => {
      const rendered = clause.renderText({
        partyA,
        partyB,
        formattedValue: formattedVal,
        jurisdictionNameEn: jurisdiction.arbitrationSeat.en,
        jurisdictionNameVi: jurisdiction.arbitrationSeat.vi,
      });
      lines.push(
        `#### 4.${idx + 1}. ${clause.title.en} / ${clause.title.vi} (${clause.articleCode})`,
        '',
        `**[EN]** ${rendered.en}`,
        '',
        `**[VI]** ${rendered.vi}`,
        ''
      );
    });
  }

  if (report.warnings.length > 0) {
    lines.push('---', '', '### 5. VERITAS RISK AUDIT NOTES / GHI CHÚ KIỂM TOÁN RỦI RO', '');
    report.warnings.forEach((w) => {
      lines.push(`- **[${w.severity.toUpperCase()} · ${w.code}]** ${w.title.en} — ${w.detail.en}`);
    });
    lines.push('');
  }

  lines.push(
    '---',
    '',
    '### EXECUTION & SIGNATURES / KÝ KẾT XÁC NHẬN',
    '',
    `| FOR AND ON BEHALF OF PARTY A / ĐẠI DIỆN BÊN A | FOR AND ON BEHALF OF PARTY B / ĐẠI DIỆN BÊN B |`,
    `| :--- | :--- |`,
    `| **${partyA}** | **${partyB}** |`,
    `| Signatory: ${partyARep} | Signatory: ${partyBRep} |`,
    `| Signature & Seal: ________________________ | Signature & Seal: ________________________ |`,
    `| Date / Ngày: ${config.effectiveDate} | Date / Ngày: ${config.effectiveDate} |`,
    '',
    '> *Generated via Veritas Corporate Law & Contract Studio (Ho Chi Minh City & Singapore Desk). For institutional execution, schedule final partner redline sign-off.*'
  );

  return lines.join('\n');
}

export function buildSavedDraftRecord(
  config: ContractDraftConfig,
  customTitle?: string,
  nowIso = new Date().toISOString()
): SavedContractDraft {
  const template = getTemplateById(config.templateId);
  const report = evaluateContractRisk(config);
  const suffix = nowIso.replace(/[^0-9]/g, '').slice(-6);
  return {
    id: `draft-${suffix}-${Math.random().toString(36).slice(2, 6)}`,
    refCode: `${template.code}-${suffix.slice(-4)}`,
    title:
      customTitle?.trim() ||
      `${template.shortName.en} · ${config.partyA.trim() || 'Untitled Counterparty'}`,
    savedAtIso: nowIso,
    score: report.score,
    grade: report.grade,
    config: {
      ...config,
      enabledClauses: [...config.enabledClauses],
    },
  };
}

export function loadSavedDrafts(): SavedContractDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedContractDraft =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SavedContractDraft).id === 'string' &&
        typeof (item as SavedContractDraft).config === 'object'
    );
  } catch {
    return [];
  }
}

export function persistSavedDrafts(drafts: SavedContractDraft[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_DRAFTS_STORAGE_KEY, JSON.stringify(drafts.slice(0, 20)));
  } catch {
    // Graceful no-op under private browsing quota restrictions
  }
}
