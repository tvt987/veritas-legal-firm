import type {
  ClauseRiskAssessment,
  Decree13Citation,
  DiffToken,
  Locale,
  RedlineClauseId,
  RedlineClauseTemplate,
  RedlineComparisonResult,
  RedlineDiffStats,
  RedlinePosture,
  StatutoryFlagCode,
  StatutoryRiskFlag,
} from '../types/legal';

const MAX_EXACT_DP_CELLS = 250_000;

export const REDLINE_CLAUSE_TEMPLATES: RedlineClauseTemplate[] = [
  {
    id: 'decree-13-cross-border',
    code: 'RDL-PDPD-01',
    title: {
      en: 'Vietnam Decree 13/2023 Cross-Border Data Transfer',
      vi: 'Chuyển Dữ Liệu Xuyên Biên Giới (Nghị Định 13/2023)',
    },
    category: {
      en: 'Data Privacy & PDPD',
      vi: 'Bảo Vệ Dữ Liệu & PDPD',
    },
    statutoryFocus: 'Decree 13/2023/ND-CP Art. 11, 23, 24 & 25',
    postures: {
      'vendor-standard':
        'Vendor may transfer, store, and process Customer personal data across any global cloud region or sub-processor selected at Vendor sole discretion without prior written notice. Customer assumes sole regulatory liability for local privacy filings and consents. In the event of a security incident, Vendor will use commercially reasonable efforts to notify Customer after completing its internal forensic investigation.',
      'balanced-commercial':
        'Vendor may transfer Customer personal data outside Vietnam only to vetted sub-processors with AES-256 encryption and 30 days prior notice. Both Parties shall cooperate in preparing the Data Processing Impact Assessment (DPIA) under Decree 13/2023/ND-CP Article 24 and Cross-Border Transfer Impact Assessment (TIA) under Article 25. Vendor shall notify Customer of any personal data breach within 72 hours pursuant to Article 23.',
      'client-protective':
        'Vendor shall process Customer personal data strictly as a Data Processor on documented instructions with granular opt-in consent compliance under Decree 13/2023/ND-CP Article 11. Any cross-border transfer outside Vietnam requires Customer prior written authorization, binding sub-processor flow-down obligations, and completion of the Article 24 DPIA and Article 25 Cross-Border Transfer Impact Assessment (TIA) filed with MPS Department A05 within 60 days. Vendor shall notify Customer of any confirmed or suspected personal data breach within 48 hours (strictly within the statutory 72-hour Article 23 window) and permanently erase or return all personal data within 15 days of termination.',
    },
    keyNegotiationPoints: [
      {
        en: 'Mandate <= 48h internal notice so Controller meets Decree 13 Art. 23 72-hour MPS A05 statutory deadline.',
        vi: 'Bắt buộc thông báo nội bộ <= 48 giờ để Bên Kiểm Soát kịp hạn 72 giờ gửi Cục A05 theo Điều 23 Nghị định 13.',
      },
      {
        en: 'Allocate Art. 24 DPIA & Art. 25 Cross-Border TIA dossier duties within the mandatory 60-day filing window.',
        vi: 'Phân định rõ trách nhiệm lập hồ sơ Đánh giá Tác động Điều 24 (DPIA) và Điều 25 (TIA) trong hạn 60 ngày.',
      },
    ],
  },
  {
    id: 'limitation-of-liability',
    code: 'RDL-LOL-02',
    title: {
      en: 'Limitation of Liability',
      vi: 'Giới Hạn Trách Nhiệm Bồi Thường',
    },
    category: {
      en: 'Financial Risk Allocation',
      vi: 'Phân Bổ Rủi Ro Tài Chính',
    },
    statutoryFocus: 'Civil Code 2015 Art. 360 & 419 · Commercial Law 2005 Art. 302',
    postures: {
      'vendor-standard':
        'Vendor total aggregate liability for all claims arising under this Agreement shall never exceed one (1) month of fees paid prior to the claim, regardless of breach severity, negligence, or data loss. Customer shall hold Vendor harmless and assumes uncapped liability for all third-party claims arising from Customer use of the platform.',
      'balanced-commercial':
        'Except for fraud, willful misconduct, or breach of confidentiality, each Party aggregate cumulative liability arising under this Agreement shall be capped at one hundred percent (100%) of total fees paid or payable during the twelve (12) months preceding the claim. Neither Party is liable for indirect or consequential damages.',
      'client-protective':
        'General cumulative liability of either Party is capped at one hundred percent (100%) of total fees paid or payable in the preceding twelve (12) months, provided that a super-cap of two hundred percent (200%) of annual fees applies to data protection breaches under Decree 13/2023/ND-CP and security SLA failures. Liability remains uncapped solely for willful misconduct, fraud, breach of confidentiality, and Vendor third-party intellectual property infringement indemnification.',
    },
    keyNegotiationPoints: [
      {
        en: 'Eliminate sub-market 1-month vendor caps and asymmetric uncapped customer indemnities.',
        vi: 'Loại bỏ trần bồi thường quá thấp (1 tháng phí) của nhà cung cấp và nghĩa vụ bồi hoàn không giới hạn một chiều.',
      },
      {
        en: 'Carve out a 200% data/security super-cap plus uncapped IP infringement & willful misconduct remedies.',
        vi: 'Thiết lập trần siêu bảo vệ 200% cho sự cố dữ liệu và loại trừ trần đối với gian lận, cố ý và vi phạm SHTT.',
      },
    ],
  },
  {
    id: 'ip-ownership-work-for-hire',
    code: 'RDL-IP-03',
    title: {
      en: 'IP Ownership & Work-for-Hire',
      vi: 'Quyền Sở Hữu Trí Tuệ & Tác Phẩm Đặt Hàng',
    },
    category: {
      en: 'Intellectual Property',
      vi: 'Sở Hữu Trí Tuệ (SHTT)',
    },
    statutoryFocus: 'Vietnam IP Law 2022 Art. 39 & 41 · Civil Code 2015 Art. 513',
    postures: {
      'vendor-standard':
        'Vendor retains sole and exclusive worldwide ownership of all source code, algorithms, workflows, and custom deliverables created under this Agreement through unilateral IP assignment to Vendor. Customer receives only a revocable, non-transferable license to use the deliverables strictly during an active paid subscription.',
      'balanced-commercial':
        'Upon full settlement of undisputed milestone fees, Vendor assigns to Customer worldwide ownership of Foreground Deliverables specifically commissioned under this Agreement. Vendor retains ownership of pre-existing Background IP and grants Customer a perpetual, royalty-free internal license for any Background IP embedded in the Deliverables.',
      'client-protective':
        'All custom source code, architecture artifacts, models, and Foreground Deliverables developed under this Agreement constitute work-for-hire owned exclusively and irrevocably worldwide by Customer upon creation and milestone payment under Vietnam IP Law 2022 Article 39. Vendor explicitly discloses any pre-existing Background IP in Schedule B, grants Customer a perpetual, irrevocable, transferable, royalty-free license to embedded Background IP, warrants zero copyleft open-source contamination, and indemnifies Customer against third-party IP infringement claims.',
    },
    keyNegotiationPoints: [
      {
        en: 'Replace revocable vendor licenses with explicit work-for-hire ownership of custom Foreground Deliverables.',
        vi: 'Thay thế giấy phép có thể thu hồi bằng quyền sở hữu tuyệt đối tác phẩm đặt hàng theo Điều 39 Luật SHTT 2022.',
      },
      {
        en: 'Require Schedule B Background IP disclosure, perpetual embedded license, and copyleft/IP indemnity warranties.',
        vi: 'Yêu cầu liệt kê Background IP tại Phụ lục B, cấp quyền sử dụng vĩnh viễn và cam kết bảo đảm không dính mã nguồn mở copyleft.',
      },
    ],
  },
  {
    id: 'termination-convenience-cure',
    code: 'RDL-TRM-04',
    title: {
      en: 'Termination for Convenience & Cure Period',
      vi: 'Chấm Dứt Đơn Phương & Thời Hạn Khắc Phục',
    },
    category: {
      en: 'Exit & Operational Continuity',
      vi: 'Chấm Dứt & Chuyển Giao Vận Hành',
    },
    statutoryFocus: 'Civil Code 2015 Art. 428 · Commercial Law 2005 Art. 310–312',
    postures: {
      'vendor-standard':
        'Vendor may immediately suspend services or terminate this Agreement without prior written notice or cure period for any alleged default. Customer has no right to terminate for convenience prior to expiration of the initial 36-month lock-in term and forfeits all prepaid fees upon early exit.',
      'balanced-commercial':
        'Either Party may terminate this Agreement for material breach if the breaching Party fails to cure within fifteen (15) business days after receiving written notice. Customer may terminate for convenience upon sixty (60) days prior written notice, paying only for completed and accepted milestones.',
      'client-protective':
        'Neither Party may terminate for material breach without providing a thirty (30) day written cure period specifying the breach in reasonable detail. Customer may terminate this Agreement or any Statement of Work for convenience upon thirty (30) days prior written notice without early termination penalty, paying solely for accepted work completed to date with a pro-rata refund of prepaid unearned fees. Upon any termination, Vendor shall provide up to sixty (60) days of structured transition assistance and complete data export.',
    },
    keyNegotiationPoints: [
      {
        en: 'Block instant vendor kill-switches with a mandatory 30-day written cure window.',
        vi: 'Chặn quyền cắt dịch vụ đột ngột bằng thời hạn khắc phục vi phạm tối thiểu 30 ngày bằng văn bản.',
      },
      {
        en: 'Secure termination for convenience, pro-rata refund of unearned fees, and 60-day transition assistance.',
        vi: 'Bảo đảm quyền chấm dứt linh hoạt, hoàn phí chưa sử dụng theo tỷ lệ và nghĩa vụ hỗ trợ bàn giao 60 ngày.',
      },
    ],
  },
  {
    id: 'governing-law-viac',
    code: 'RDL-ARB-05',
    title: {
      en: 'Governing Law & VIAC Arbitration',
      vi: 'Luật Điều Chỉnh & Trọng Tài VIAC',
    },
    category: {
      en: 'Dispute Resolution & Venue',
      vi: 'Giải Quyết Tranh Chấp & Tài Phán',
    },
    statutoryFocus: 'Law on Commercial Arbitration 2010 Art. 5 & 16 · New York Convention 1958',
    postures: {
      'vendor-standard':
        'This Agreement is governed exclusively by the laws of Vendor home foreign jurisdiction, and Vendor may elect at its sole discretion to bring proceedings in any local court while Customer waives jury trial, class remedies, and objections to inconvenient forum.',
      'balanced-commercial':
        'This Agreement is governed by the laws of the Socialist Republic of Vietnam. Any unresolved dispute after fifteen (15) days of good-faith executive negotiation shall be finally settled by confidential arbitration at the Vietnam International Arbitration Centre (VIAC) in Ho Chi Minh City under VIAC Rules.',
      'client-protective':
        'This Agreement shall be governed by and construed under the substantive laws of the Socialist Republic of Vietnam (Civil Code 2015 and Commercial Law 2005). Following a mandatory fifteen (15) day executive negotiation window, any dispute shall be finally and confidentially resolved by arbitration administered by the Vietnam International Arbitration Centre (VIAC) in Ho Chi Minh City before a bilingual tribunal in English and Vietnamese, with arbitral awards enforceable globally under the 1958 New York Convention and reasonable attorneys fees awarded to the prevailing Party.',
    },
    keyNegotiationPoints: [
      {
        en: 'Eliminate unilateral vendor forum-shopping and distant foreign litigation costs.',
        vi: 'Loại bỏ quyền chọn tòa án nước ngoài đơn phương gây bất lợi chi phí tố tụng.',
      },
      {
        en: 'Anchor disputes in confidential VIAC HCMC bilingual arbitration with New York Convention enforceability.',
        vi: 'Ấn định trọng tài bảo mật song ngữ tại VIAC TP.HCM kèm hiệu lực thi hành toàn cầu theo Công ước New York.',
      },
    ],
  },
];

export function getRedlineClauseById(id: RedlineClauseId): RedlineClauseTemplate {
  return REDLINE_CLAUSE_TEMPLATES.find((c) => c.id === id) ?? REDLINE_CLAUSE_TEMPLATES[0];
}

export function tokenizeWords(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  return trimmed.split(/\s+/).filter(Boolean);
}

/**
 * Reorders mixed delete/insert runs between equal anchors so deletions appear
 * cleanly before insertions, mirroring institutional Word/Litera redlines
 * while preserving exact reconstruction of both original and revised word sequences.
 */
function normalizeChangeHunks(tokens: DiffToken[]): DiffToken[] {
  const out: DiffToken[] = [];
  let deletes: DiffToken[] = [];
  let inserts: DiffToken[] = [];

  const flush = () => {
    if (deletes.length > 0) {
      out.push(...deletes);
      deletes = [];
    }
    if (inserts.length > 0) {
      out.push(...inserts);
      inserts = [];
    }
  };

  for (const token of tokens) {
    if (token.type === 'equal') {
      flush();
      out.push(token);
    } else if (token.type === 'delete') {
      deletes.push(token);
    } else {
      inserts.push(token);
    }
  }
  flush();
  return out;
}

/**
 * Deterministic word-level LCS diff engine with common prefix/suffix pruning
 * and bounded DP fallback for very large custom texts.
 * Zero HTML string generation — returns pure structured tokens for React JSX rendering.
 */
export function computeWordDiff(originalText: string, revisedText: string): DiffToken[] {
  const orig = tokenizeWords(originalText);
  const rev = tokenizeWords(revisedText);

  if (orig.length === 0 && rev.length === 0) return [];
  if (orig.length === 0) {
    return rev.map((value) => ({ type: 'insert', value }));
  }
  if (rev.length === 0) {
    return orig.map((value) => ({ type: 'delete', value }));
  }

  // 1. Common prefix pruning
  let prefixLen = 0;
  const minLen = Math.min(orig.length, rev.length);
  while (prefixLen < minLen && orig[prefixLen] === rev[prefixLen]) {
    prefixLen += 1;
  }

  // 2. Common suffix pruning
  let suffixLen = 0;
  while (
    suffixLen < minLen - prefixLen &&
    orig[orig.length - 1 - suffixLen] === rev[rev.length - 1 - suffixLen]
  ) {
    suffixLen += 1;
  }

  const prefixTokens: DiffToken[] = orig
    .slice(0, prefixLen)
    .map((value) => ({ type: 'equal', value }));
  const suffixTokens: DiffToken[] =
    suffixLen > 0
      ? orig.slice(orig.length - suffixLen).map((value) => ({ type: 'equal', value }))
      : [];

  const midOrig = orig.slice(prefixLen, orig.length - suffixLen);
  const midRev = rev.slice(prefixLen, rev.length - suffixLen);

  const m = midOrig.length;
  const n = midRev.length;

  if (m === 0 && n === 0) {
    return [...prefixTokens, ...suffixTokens];
  }
  if (m === 0) {
    return [
      ...prefixTokens,
      ...midRev.map<DiffToken>((value) => ({ type: 'insert', value })),
      ...suffixTokens,
    ];
  }
  if (n === 0) {
    return [
      ...prefixTokens,
      ...midOrig.map<DiffToken>((value) => ({ type: 'delete', value })),
      ...suffixTokens,
    ];
  }

  // Guard against adversarial multi-thousand-word paste exceeding DP memory budget
  if (m * n > MAX_EXACT_DP_CELLS) {
    const revSet = new Map<string, number>();
    for (const w of midRev) {
      revSet.set(w, (revSet.get(w) ?? 0) + 1);
    }
    const fallbackMid: DiffToken[] = [];
    for (const w of midOrig) {
      const rem = revSet.get(w) ?? 0;
      if (rem > 0) {
        fallbackMid.push({ type: 'equal', value: w });
        revSet.set(w, rem - 1);
      } else {
        fallbackMid.push({ type: 'delete', value: w });
      }
    }
    const origSet = new Map<string, number>();
    for (const w of midOrig) {
      origSet.set(w, (origSet.get(w) ?? 0) + 1);
    }
    for (const w of midRev) {
      const rem = origSet.get(w) ?? 0;
      if (rem > 0) {
        origSet.set(w, rem - 1);
      } else {
        fallbackMid.push({ type: 'insert', value: w });
      }
    }
    return [...prefixTokens, ...normalizeChangeHunks(fallbackMid), ...suffixTokens];
  }

  // 3. Exact LCS DP table (bottom-up suffix LCS lengths)
  const cols = n + 1;
  const dp = new Uint32Array((m + 1) * cols);

  for (let i = m - 1; i >= 0; i -= 1) {
    const rowOffset = i * cols;
    const nextRowOffset = (i + 1) * cols;
    const wordA = midOrig[i];
    for (let j = n - 1; j >= 0; j -= 1) {
      if (wordA === midRev[j]) {
        dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1;
      } else {
        const down = dp[nextRowOffset + j];
        const right = dp[rowOffset + j + 1];
        dp[rowOffset + j] = down >= right ? down : right;
      }
    }
  }

  // 4. Deterministic forward backtrack
  const midTokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (midOrig[i] === midRev[j]) {
      midTokens.push({ type: 'equal', value: midOrig[i] });
      i += 1;
      j += 1;
    } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
      midTokens.push({ type: 'delete', value: midOrig[i] });
      i += 1;
    } else {
      midTokens.push({ type: 'insert', value: midRev[j] });
      j += 1;
    }
  }
  while (i < m) {
    midTokens.push({ type: 'delete', value: midOrig[i] });
    i += 1;
  }
  while (j < n) {
    midTokens.push({ type: 'insert', value: midRev[j] });
    j += 1;
  }

  return [...prefixTokens, ...normalizeChangeHunks(midTokens), ...suffixTokens];
}

export function summarizeDiffStats(tokens: DiffToken[]): RedlineDiffStats {
  let equalWords = 0;
  let deletedWords = 0;
  let insertedWords = 0;

  for (const token of tokens) {
    if (token.type === 'equal') equalWords += 1;
    else if (token.type === 'delete') deletedWords += 1;
    else insertedWords += 1;
  }

  const originalWordCount = equalWords + deletedWords;
  const revisedWordCount = equalWords + insertedWords;
  const denom = Math.max(1, originalWordCount + insertedWords);
  const changeRatio =
    originalWordCount === 0 && revisedWordCount === 0
      ? 0
      : Number(((deletedWords + insertedWords) / denom).toFixed(3));

  return {
    originalWordCount,
    revisedWordCount,
    equalWords,
    deletedWords,
    insertedWords,
    changeRatio,
  };
}

/**
 * Deterministic risk exposure scorer (0 = minimal risk / client-protected, 100 = extreme exposure)
 * plus Vietnam Decree 13/2023/ND-CP & commercial statute citation evaluation.
 */
export function evaluateClauseRisk(
  clauseText: string,
  clauseId: RedlineClauseId
): ClauseRiskAssessment {
  const normalized = clauseText.trim();
  const lower = normalized.toLowerCase();

  if (!normalized) {
    return {
      exposureScore: 100,
      exposureLevel: 'critical',
      flags: [
        {
          code: 'UNCAPPED_LIABILITY',
          label: 'empty clause omission',
          severity: 'critical',
          title: {
            en: 'Blank Clause Creates Statutory Default Exposure',
            vi: 'Điều Khoản Trống Gây Phơi Nhiễm Pháp Lý Mặc Định',
          },
          detail: {
            en: 'An empty operative clause leaves the commercial relationship governed by unmitigated statutory defaults without contractual caps or procedural safeguards.',
            vi: 'Điều khoản để trống khiến giao dịch chịu quy định mặc định không có trần trách nhiệm hoặc cơ chế bảo vệ theo thỏa thuận.',
          },
          statute: 'Civil Code 2015 · Decree 13/2023/ND-CP',
          penaltyPoints: 100,
        },
      ],
      citations: buildCitations(lower, clauseId),
    };
  }

  const flags: StatutoryRiskFlag[] = [];
  let exposure = 14; // Baseline residual contractual friction floor

  const isDataContext =
    clauseId === 'decree-13-cross-border' ||
    (/personal data/i.test(lower) && /cross-border|sub-processor|transfer|data processor/i.test(lower));
  const isLiabilityContext = clauseId === 'limitation-of-liability';
  const isIpContext = clauseId === 'ip-ownership-work-for-hire';
  const isTerminationContext = clauseId === 'termination-convenience-cure';
  const isArbitrationContext = clauseId === 'governing-law-viac';

  // 1. Liability & Indemnity checks
  const hasAsymmetricUncapped =
    /(customer|client).{0,60}(uncapped|unlimited)\s+liability/i.test(lower) ||
    (/(uncapped|unlimited)\s+liability/i.test(lower) &&
      !/uncapped\s+solely\s+for|willful misconduct|fraud|ip infringement/i.test(lower));
  if (hasAsymmetricUncapped) {
    exposure += 34;
    flags.push({
      code: 'UNCAPPED_LIABILITY',
      label: 'uncapped liability',
      severity: 'critical',
      title: {
        en: 'Uncapped Liability Exposure Detected',
        vi: 'Phát Hiện Trách Nhiệm Bồi Thường Không Giới Hạn',
      },
      detail: {
        en: 'Clause exposes the counterparty to uncapped financial liability without proportional carve-out boundaries.',
        vi: 'Điều khoản đặt khách hàng trước nghĩa vụ bồi thường không giới hạn mà không có phạm vi loại trừ tương xứng.',
      },
      statute: 'Civil Code 2015 Art. 360 & 419',
      penaltyPoints: 34,
    });
  }

  const hasSubmarketCap =
    /one\s*\(1\)\s*month|1\s*month\s+of\s+fees|thirty\s*\(30\)\s*days\s+of\s+fees/i.test(lower);
  if (hasSubmarketCap) {
    exposure += 36;
    flags.push({
      code: 'SUBMARKET_CAP',
      label: 'sub-market 1-month liability cap',
      severity: 'critical',
      title: {
        en: 'Sub-Market Vendor Liability Cap (1 Month Fees)',
        vi: 'Trần Trách Nhiệm Nhà Cung Cấp Dưới Chuẩn Thị Trường (1 Tháng Phí)',
      },
      detail: {
        en: 'Capping Vendor liability at 1 month of fees shifts catastrophic outage and data breach losses entirely onto Customer. Market standard is 100% 12-month fees with 200% data/IP super-cap.',
        vi: 'Trần 1 tháng phí đẩy toàn bộ thiệt hại sự cố và lộ dữ liệu sang Khách hàng. Chuẩn thị trường là 100% phí 12 tháng kèm trần 200% cho dữ liệu/SHTT.',
      },
      statute: 'Commercial Law 2005 Art. 302–303',
      penaltyPoints: 36,
    });
  } else if (isLiabilityContext && !/100%|one hundred percent|twelve\s*\(12\)\s*months/i.test(lower)) {
    exposure += 18;
  }

  if (isLiabilityContext && /200%|super-cap/i.test(lower)) {
    exposure -= 6;
  }
  if (isLiabilityContext && /willful misconduct|fraud/i.test(lower) && /intellectual property infringement|ip infringement/i.test(lower)) {
    exposure -= 5;
  }

  // 2. Vietnam Decree 13/2023 PDPD checks
  const has72hBreachWindow =
    /(72[\s-]*hour|72\s*hours|48[\s-]*hour|48\s*hours|24[\s-]*hour|24\s*hours).{0,80}(breach|incident|notify|article 23|art\.\s*23)/i.test(
      lower
    ) ||
    /(breach|incident|notify).{0,80}(72[\s-]*hour|72\s*hours|48[\s-]*hour|48\s*hours|article 23|art\.\s*23)/i.test(
      lower
    );

  if (isDataContext && !has72hBreachWindow) {
    exposure += 28;
    flags.push({
      code: 'MISSING_72H_BREACH_WINDOW',
      label: 'missing 72h breach window',
      severity: 'critical',
      title: {
        en: 'Missing Decree 13 Art. 23 72-Hour Breach Notification SLA',
        vi: 'Thiếu Thời Hạn Thông Báo Sự Cố 72 Giờ (Điều 23 NĐ 13)',
      },
      detail: {
        en: 'Vietnam Decree 13/2023/ND-CP Article 23 mandates reporting personal data violations to MPS Department A05 within 72 hours. Vague "commercially reasonable efforts" causes statutory non-compliance.',
        vi: 'Điều 23 Nghị định 13/2023/NĐ-CP bắt buộc thông báo vi phạm dữ liệu cá nhân cho Cục A05 trong 72 giờ. Cam kết chung chung sẽ gây vi phạm hành chính.',
      },
      statute: 'Decree 13/2023/ND-CP Art. 23',
      penaltyPoints: 28,
    });
  }

  const hasCrossBorderTia =
    /(article\s*25|art\.\s*25|transfer impact assessment|\btia\b)/i.test(lower);
  if (isDataContext && !hasCrossBorderTia) {
    exposure += 26;
    flags.push({
      code: 'MISSING_CROSS_BORDER_TIA',
      label: 'missing Art. 25 cross-border TIA',
      severity: 'critical',
      title: {
        en: 'Missing Decree 13 Art. 25 Cross-Border TIA Filing Duty',
        vi: 'Thiếu Hồ Sơ Đánh Giá Tác Động Chuyển Dữ Liệu Xuyên Biên Giới (Điều 25)',
      },
      detail: {
        en: 'Unrestricted cross-border transfers without an Article 25 Transfer Impact Assessment (TIA) dossier submitted to MPS A05 within 60 days expose the Data Controller to suspension orders.',
        vi: 'Chuyển dữ liệu ra nước ngoài không có hồ sơ TIA Điều 25 nộp Cục A05 trong 60 ngày có nguy cơ bị đình chỉ luồng dữ liệu.',
      },
      statute: 'Decree 13/2023/ND-CP Art. 25',
      penaltyPoints: 26,
    });
  }

  const hasDpia = /(article\s*24|art\.\s*24|data processing impact assessment|\bdpia\b)/i.test(lower);
  if (isDataContext && !hasDpia) {
    exposure += 18;
    flags.push({
      code: 'MISSING_DPIA_GOVERNANCE',
      label: 'missing Art. 24 DPIA governance',
      severity: 'high',
      title: {
        en: 'Missing Decree 13 Art. 24 DPIA & Sub-Processor Controls',
        vi: 'Thiếu Hồ Sơ Đánh Giá Tác Động Xử Lý Dữ Liệu (DPIA Điều 24)',
      },
      detail: {
        en: 'Data processors and controllers must maintain an Article 24 DPIA dossier and prior authorization controls over downstream sub-processors.',
        vi: 'Bên Kiểm soát và Bên Xử lý dữ liệu bắt buộc lập hồ sơ DPIA Điều 24 và kiểm soát danh sách bên xử lý phụ.',
      },
      statute: 'Decree 13/2023/ND-CP Art. 24',
      penaltyPoints: 18,
    });
  }

  if (isDataContext) {
    if (/48\s*hours|48-hour/i.test(lower)) exposure -= 4;
    if (/article\s*11|art\.\s*11|opt-in consent/i.test(lower)) exposure -= 4;
    if (/60\s*days|a05/i.test(lower)) exposure -= 4;
    if (/erase|erasure|return all personal data/i.test(lower)) exposure -= 3;
    if (/prior written authorization|prior written consent/i.test(lower)) exposure -= 3;
    if (/sole discretion without prior written notice|sole regulatory liability/i.test(lower)) {
      exposure += 12;
    }
  }

  // 3. IP Ownership & Work-for-Hire checks
  const hasUnilateralIp =
    /unilateral ip assignment|vendor retains sole and exclusive|revocable,\s*non-transferable license/i.test(
      lower
    );
  if (hasUnilateralIp) {
    exposure += 64;
    flags.push({
      code: 'UNILATERAL_IP_ASSIGNMENT',
      label: 'unilateral IP assignment',
      severity: 'critical',
      title: {
        en: 'Unilateral Vendor IP Capture & Revocable License Trap',
        vi: 'Chiếm Hữu SHTT Một Chiều & Bẫy Giấy Phép Có Thể Thu Hồi',
      },
      detail: {
        en: 'Vendor captures ownership of customer-funded custom code while issuing only a revocable license, creating fatal M&A chain-of-title defects under Vietnam IP Law 2022 Art. 39.',
        vi: 'Nhà cung cấp giữ quyền sở hữu mã nguồn do khách hàng tài trợ và chỉ cấp quyền dùng có thể thu hồi, gây rủi ro chí mạng khi thẩm định M&A theo Điều 39 Luật SHTT 2022.',
      },
      statute: 'Vietnam IP Law 2022 Art. 39 & 41',
      penaltyPoints: 64,
    });
  } else if (isIpContext && !/assigns to customer|work-for-hire|owned exclusively/i.test(lower)) {
    exposure += 32;
  }

  if (isIpContext) {
    if (/work-for-hire|irrevocably worldwide/i.test(lower)) exposure -= 4;
    if (/copyleft|open-source/i.test(lower)) exposure -= 4;
    if (/indemnifies customer|ip infringement/i.test(lower)) exposure -= 4;
    if (/background ip/i.test(lower) && /perpetual/i.test(lower)) exposure -= 2;
  }

  // 4. Termination & Cure Period checks
  const hasNoCure =
    /without prior written notice or cure period|immediately suspend|no right to terminate for convenience|forfeits all prepaid fees/i.test(
      lower
    );
  if (hasNoCure) {
    exposure += 62;
    flags.push({
      code: 'NO_CURE_PERIOD',
      label: 'missing cure period & lock-in trap',
      severity: 'critical',
      title: {
        en: 'Zero Cure Window & Unilateral Suspension Risk',
        vi: 'Thiếu Thời Hạn Khắc Phục & Rủi Ro Tạm Ngưng Đơn Phương',
      },
      detail: {
        en: 'Immediate suspension without a written cure period paired with a multi-year lock-in and prepaid fee forfeiture creates severe operational hostage risk.',
        vi: 'Quyền cắt dịch vụ tức thì không qua thời hạn khắc phục kèm khóa hợp đồng dài hạn và mất toàn bộ phí trả trước gây rủi ro đình trệ vận hành nghiêm trọng.',
      },
      statute: 'Civil Code 2015 Art. 428 · Commercial Law 2005 Art. 310',
      penaltyPoints: 62,
    });
  } else if (isTerminationContext && !/cure/i.test(lower)) {
    exposure += 28;
  }

  if (isTerminationContext) {
    if (/thirty\s*\(30\)\s*day/i.test(lower)) exposure -= 4;
    if (/transition assistance/i.test(lower)) exposure -= 4;
    if (/pro-rata refund/i.test(lower)) exposure -= 4;
  }

  // 5. Governing Law & VIAC Arbitration checks
  const hasAsymmetricVenue =
    /vendor home foreign jurisdiction|sole discretion to bring proceedings|waives.*objections to inconvenient forum/i.test(
      lower
    );
  if (hasAsymmetricVenue) {
    exposure += 60;
    flags.push({
      code: 'ASYMMETRIC_VENUE',
      label: 'asymmetric foreign court venue',
      severity: 'high',
      title: {
        en: 'Asymmetric Foreign Court Venue & Missing VIAC Arbitration',
        vi: 'Tài Phán Tòa Án Nước Ngoài Bất Đối Xứng & Thiếu Trọng Tài VIAC',
      },
      detail: {
        en: 'Unilateral foreign litigation forum exposes Vietnamese enterprises to prohibitive defense costs and weak local enforceability compared to VIAC arbitration under the 1958 New York Convention.',
        vi: 'Điều khoản chọn tòa án nước ngoài đơn phương làm tăng vọt chi phí tranh tụng và khó thi hành bản án so với trọng tài VIAC theo Công ước New York 1958.',
      },
      statute: 'Law on Commercial Arbitration 2010 Art. 5 & 16',
      penaltyPoints: 60,
    });
  } else if (isArbitrationContext && !/viac|siac|arbitration/i.test(lower)) {
    exposure += 28;
  }

  if (isArbitrationContext) {
    if (/viac/i.test(lower)) exposure -= 4;
    if (/new york convention/i.test(lower)) exposure -= 4;
    if (/prevailing party|attorneys fees/i.test(lower)) exposure -= 3;
  }

  // Slight balanced posture adjustment so balanced sits cleanly in moderate range when key client-protective upgrades are absent
  if (isDataContext && has72hBreachWindow && hasCrossBorderTia && hasDpia && !/48\s*hours|article\s*11|60\s*days/i.test(lower)) {
    exposure += 18;
  }
  if (isLiabilityContext && !hasSubmarketCap && !hasAsymmetricUncapped && !/200%|super-cap/i.test(lower)) {
    exposure += 16;
  }
  if (isIpContext && !hasUnilateralIp && !/work-for-hire|copyleft|indemnifies customer/i.test(lower)) {
    exposure += 18;
  }
  if (isTerminationContext && !hasNoCure && !/transition assistance|pro-rata refund/i.test(lower)) {
    exposure += 18;
  }
  if (isArbitrationContext && !hasAsymmetricVenue && !/new york convention|prevailing party/i.test(lower)) {
    exposure += 18;
  }

  const clampedScore = Math.max(5, Math.min(98, Math.round(exposure)));
  const exposureLevel: ClauseRiskAssessment['exposureLevel'] =
    clampedScore >= 75
      ? 'critical'
      : clampedScore >= 50
      ? 'high'
      : clampedScore >= 26
      ? 'moderate'
      : 'low';

  return {
    exposureScore: clampedScore,
    exposureLevel,
    flags,
    citations: buildCitations(lower, clauseId),
  };
}

function buildCitations(lowerText: string, clauseId: RedlineClauseId): Decree13Citation[] {
  const citations: Decree13Citation[] = [];
  const showDecree13 =
    clauseId === 'decree-13-cross-border' ||
    /personal data|decree 13|pdpd|cross-border|data breach|data protection/i.test(lowerText);

  if (showDecree13) {
    const hasArt25 = /(article\s*25|art\.\s*25|transfer impact assessment|\btia\b)/i.test(lowerText);
    const has60Day = /60\s*days|a05/i.test(lowerText);
    citations.push({
      article: 'Art. 25',
      statute: 'Decree 13/2023/ND-CP',
      topic: {
        en: 'Cross-Border Transfer Impact Assessment (TIA)',
        vi: 'Đánh Giá Tác Động Chuyển Dữ Liệu Xuyên Biên Giới (TIA)',
      },
      status: hasArt25 && has60Day ? 'addressed' : hasArt25 ? 'partial' : 'missing',
      guidance: {
        en: 'Requires filing a Cross-Border TIA dossier with MPS Dept. A05 within 60 days of transfer initiation.',
        vi: 'Bắt buộc nộp Hồ sơ Đánh giá Tác động Chuyển dữ liệu ra nước ngoài cho Cục A05 trong vòng 60 ngày.',
      },
    });

    const hasArt24 = /(article\s*24|art\.\s*24|data processing impact assessment|\bdpia\b)/i.test(
      lowerText
    );
    citations.push({
      article: 'Art. 24',
      statute: 'Decree 13/2023/ND-CP',
      topic: {
        en: 'Data Processing Impact Assessment (DPIA)',
        vi: 'Đánh Giá Tác Động Xử Lý Dữ Liệu Cá Nhân (DPIA)',
      },
      status: hasArt24 ? 'addressed' : 'missing',
      guidance: {
        en: 'Mandates maintaining an auditable DPIA dossier from processing commencement and filing with MPS A05.',
        vi: 'Bắt buộc lập và lưu giữ hồ sơ DPIA sẵn sàng cho Bộ Công an kiểm tra kể từ ngày bắt đầu xử lý.',
      },
    });

    const hasArt23 =
      /(72[\s-]*hour|72\s*hours|48[\s-]*hour|48\s*hours|article\s*23|art\.\s*23)/i.test(lowerText);
    citations.push({
      article: 'Art. 23',
      statute: 'Decree 13/2023/ND-CP',
      topic: {
        en: '72-Hour Personal Data Breach Notification',
        vi: 'Thông Báo Vi Phạm Dữ Liệu Cá Nhân Trong 72 Giờ',
      },
      status: hasArt23 ? 'addressed' : 'missing',
      guidance: {
        en: 'Mandatory reporting to MPS Dept. A05 within 72 hours of detecting a personal data protection breach.',
        vi: 'Phải thông báo cho Cục A05 (Bộ Công an) chậm nhất 72 giờ sau khi xảy ra hành vi vi phạm.',
      },
    });

    const hasArt11 = /(article\s*11|art\.\s*11|granular|opt-in consent)/i.test(lowerText);
    citations.push({
      article: 'Art. 11',
      statute: 'Decree 13/2023/ND-CP',
      topic: {
        en: 'Granular & Verifiable Data Subject Consent',
        vi: 'Sự Đồng Ý Rõ Ràng, Cụ Thể Của Chủ Thể Dữ Liệu',
      },
      status: hasArt11 ? 'addressed' : 'partial',
      guidance: {
        en: 'Silence or inaction does not constitute valid consent; consent must be purpose-specific and printable/verifiable.',
        vi: 'Sự im lặng hoặc không phản hồi không được xem là đồng ý; phải tách bạch từng mục đích xử lý.',
      },
    });
  }

  if (clauseId === 'limitation-of-liability') {
    const hasCap = /100%|one hundred percent/i.test(lowerText);
    const hasSuperCap = /200%|super-cap/i.test(lowerText);
    citations.push({
      article: 'Art. 360 & 419',
      statute: 'Civil Code 2015',
      topic: {
        en: 'Direct Commercial Damages & Contractual Liability Cap',
        vi: 'Bồi Thường Thiệt Hại Thực Tế & Trần Trách Nhiệm',
      },
      status: hasCap && hasSuperCap ? 'addressed' : hasCap ? 'partial' : 'missing',
      guidance: {
        en: 'Contractual caps should align with actual direct damages while carving out willful misconduct and statutory data breaches.',
        vi: 'Trần trách nhiệm cần tương xứng giá trị hợp đồng và loại trừ hành vi cố ý hoặc vi phạm bảo vệ dữ liệu.',
      },
    });
    citations.push({
      article: 'Art. 302–303',
      statute: 'Commercial Law 2005',
      topic: {
        en: 'Basis for Commercial Compensation & Burden of Proof',
        vi: 'Căn Cứ Phát Sinh Trách Nhiệm Bồi Thường Thương Mại',
      },
      status: /consequential|indirect|actual|willful misconduct/i.test(lowerText) ? 'addressed' : 'partial',
      guidance: {
        en: 'Limits recoverable damages to actual, direct losses unless explicitly carved out for IP or data indemnities.',
        vi: 'Xác định rõ thiệt hại trực tiếp thực tế và các ngoại lệ bồi hoàn cho SHTT hoặc sự cố bảo mật.',
      },
    });
  }

  if (clauseId === 'ip-ownership-work-for-hire') {
    const hasTransfer = /assigns to customer|work-for-hire|owned exclusively/i.test(lowerText);
    citations.push({
      article: 'Art. 39 & 41',
      statute: 'Vietnam IP Law 2022',
      topic: {
        en: 'Commissioned Software Copyright & Work-for-Hire Ownership',
        vi: 'Quyền Sở Hữu Tác Phẩm Phần Mềm Đặt Hàng',
      },
      status: hasTransfer ? 'addressed' : 'missing',
      guidance: {
        en: 'Commissioning party holds economic rights to custom software only when expressly vested via contract.',
        vi: 'Bên đặt hàng chỉ nắm quyền tài sản phần mềm khi hợp đồng quy định rõ việc chuyển giao quyền sở hữu.',
      },
    });
  }

  if (clauseId === 'termination-convenience-cure') {
    const hasCure = /cure/i.test(lowerText);
    const hasTransition = /transition assistance|pro-rata refund/i.test(lowerText);
    citations.push({
      article: 'Art. 428',
      statute: 'Civil Code 2015',
      topic: {
        en: 'Unilateral Termination Notice & Material Breach Cure',
        vi: 'Đơn Phương Chấm Dứt Hợp Đồng & Thông Báo Trước',
      },
      status: hasCure && hasTransition ? 'addressed' : hasCure ? 'partial' : 'missing',
      guidance: {
        en: 'Requires formal prior written notice and proportionate cure window before exercising unilateral termination.',
        vi: 'Bắt buộc thông báo trước bằng văn bản và cho thời hạn khắc phục hợp lý trước khi chấm dứt.',
      },
    });
  }

  if (clauseId === 'governing-law-viac') {
    const hasViac = /viac/i.test(lowerText);
    const hasNy = /new york convention/i.test(lowerText);
    citations.push({
      article: 'Art. 5 & 16',
      statute: 'Law on Commercial Arbitration 2010',
      topic: {
        en: 'Valid Written Arbitration Agreement & VIAC Jurisdiction',
        vi: 'Hiệu Lực Thỏa Thuận Trọng Tài & Thẩm Quyền VIAC',
      },
      status: hasViac && hasNy ? 'addressed' : hasViac ? 'partial' : 'missing',
      guidance: {
        en: 'Designating VIAC HCMC in writing strips local court litigation jurisdiction and enables cross-border enforcement under the 1958 New York Convention.',
        vi: 'Chỉ định rõ VIAC TP.HCM bằng văn bản giúp bảo mật tranh chấp và bảo đảm thi hành quốc tế theo Công ước New York 1958.',
      },
    });
  }

  return citations;
}

export function compareContractClause(params: {
  clauseId: RedlineClauseId;
  posture: RedlinePosture;
  baselineText?: string;
  proposedText?: string;
}): RedlineComparisonResult {
  const template = getRedlineClauseById(params.clauseId);
  const baselineText = params.baselineText ?? template.postures['vendor-standard'];
  const proposedText = params.proposedText ?? template.postures[params.posture];

  const tokens = computeWordDiff(baselineText, proposedText);
  const stats = summarizeDiffStats(tokens);
  const baselineRisk = evaluateClauseRisk(baselineText, params.clauseId);
  const proposedRisk = evaluateClauseRisk(proposedText, params.clauseId);

  const proposedFlagSet = new Set<StatutoryFlagCode>(proposedRisk.flags.map((f) => f.code));
  const resolvedFlagCodes = baselineRisk.flags
    .map((f) => f.code)
    .filter((code) => !proposedFlagSet.has(code));

  return {
    clauseId: params.clauseId,
    posture: params.posture,
    baselineText,
    proposedText,
    tokens,
    stats,
    baselineRisk,
    proposedRisk,
    riskDelta: proposedRisk.exposureScore - baselineRisk.exposureScore,
    resolvedFlagCodes,
  };
}

export function exportRedlineMemo(
  result: RedlineComparisonResult,
  format: 'md' | 'txt',
  locale: Locale
): string {
  const template = getRedlineClauseById(result.clauseId);
  const inlineMarkup = result.tokens
    .map((token) => {
      if (token.type === 'equal') return token.value;
      if (token.type === 'delete') {
        return format === 'md' ? `~~${token.value}~~` : `[-${token.value}-]`;
      }
      return format === 'md' ? `**+${token.value}+**` : `[+${token.value}+]`;
    })
    .join(' ');

  const deltaPrefix = result.riskDelta > 0 ? `+${result.riskDelta}` : `${result.riskDelta}`;

  if (format === 'txt') {
    const lines = [
      'VERITAS LEGAL STUDIO v2.0 — CONTRACT CLAUSE REDLINE MEMO',
      '========================================================',
      `Clause: ${template.code} — ${template.title[locale]}`,
      `Posture: ${result.posture}`,
      `Statutory Focus: ${template.statutoryFocus}`,
      `Risk Exposure Score: ${result.baselineRisk.exposureScore}/100 -> ${result.proposedRisk.exposureScore}/100 (Delta: ${deltaPrefix})`,
      `Diff Metrics: ${result.stats.deletedWords} deletions | ${result.stats.insertedWords} insertions | ${result.stats.equalWords} unchanged words`,
      '',
      'MARKED-UP REDLINE ([-deleted-] / [+inserted+]):',
      inlineMarkup || '(empty)',
      '',
      'CLEAN PROPOSED CLAUSE:',
      result.proposedText.trim() || '(empty)',
      '',
      'STATUTORY & DECREE 13/2023 CITATIONS:',
      ...result.proposedRisk.citations.map(
        (c) => `- [${c.status.toUpperCase()}] ${c.statute} ${c.article}: ${c.topic[locale]} — ${c.guidance[locale]}`
      ),
    ];
    if (result.proposedRisk.flags.length > 0) {
      lines.push(
        '',
        'REMAINING STATUTORY RISK FLAGS:',
        ...result.proposedRisk.flags.map(
          (f) => `- [${f.severity.toUpperCase()} | ${f.code}] ${f.title[locale]} (${f.statute})`
        )
      );
    }
    return lines.join('\n');
  }

  const mdLines = [
    '# VERITAS LEGAL STUDIO v2.0 — EXECUTIVE REDLINE MEMO',
    '',
    `- **Clause Reference:** \`${template.code}\` — ${template.title[locale]}`,
    `- **Negotiation Posture:** \`${result.posture}\``,
    `- **Statutory Basis:** ${template.statutoryFocus}`,
    `- **Risk Exposure Score:** **${result.baselineRisk.exposureScore}/100 → ${result.proposedRisk.exposureScore}/100** (\`${deltaPrefix} pts\`)`,
    `- **Word-Level Diff Summary:** \`-${result.stats.deletedWords}\` deletions · \`+${result.stats.insertedWords}\` insertions · \`${result.stats.equalWords}\` retained words`,
    '',
    '## 1. Inline Redline Markup',
    '',
    inlineMarkup || '*(empty clause)*',
    '',
    '## 2. Clean Proposed Execution Language',
    '',
    `> ${result.proposedText.trim() || '(empty clause)'}`,
    '',
    '## 3. Statutory & Decree 13/2023/ND-CP Citations',
    '',
    '| Statute | Article | Status | Topic |',
    '| :--- | :--- | :--- | :--- |',
    ...result.proposedRisk.citations.map(
      (c) => `| ${c.statute} | **${c.article}** | \`${c.status.toUpperCase()}\` | ${c.topic[locale]} |`
    ),
    '',
  ];

  if (result.proposedRisk.flags.length > 0) {
    mdLines.push('## 4. Open Risk Warnings', '');
    for (const flag of result.proposedRisk.flags) {
      mdLines.push(
        `- **[${flag.severity.toUpperCase()} · ${flag.code}]** ${flag.title[locale]} — ${flag.detail[locale]} (*${flag.statute}*)`
      );
    }
    mdLines.push('');
  } else {
    mdLines.push(
      '## 4. Open Risk Warnings',
      '',
      '- **NONE** — All critical statutory red-flags resolved in proposed execution wording.',
      ''
    );
  }

  mdLines.push(
    '---',
    '*Prepared deterministically by Veritas Legal Studio v2.0 (Ho Chi Minh City & Singapore Chambers).*'
  );

  return mdLines.join('\n');
}
