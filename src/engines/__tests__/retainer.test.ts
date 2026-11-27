import { describe, expect, it } from 'vitest';
import {
  buildVietQrEmvPayload,
  computeCrc16Ccitt,
  estimateCorporateRetainer,
  generateConsultationIcs,
  generateConsultationSlots,
  getUpcomingBusinessDates,
  LEGAL_DELIVERABLES,
  lockConsultationSlot,
  PARTNER_DIRECTORY,
  PRACTICE_AREAS,
  VIETQR_ACCOUNT,
} from '../retainer';
import type { ConsultationBooking } from '../../types/legal';

describe('retainer — Corporate Fee Estimator, Techcombank VietQR & Consultation Slot Locker', () => {
  it('provides 4 practice areas, 4 senior partners, and 4 optional legal deliverables', () => {
    expect(PRACTICE_AREAS).toHaveLength(4);
    expect(PARTNER_DIRECTORY).toHaveLength(4);
    expect(LEGAL_DELIVERABLES).toHaveLength(4);
  });

  it('calculates fixed-project startup M&A estimate with 10% VAT and 30% retainer deposit', () => {
    const est = estimateCorporateRetainer({
      practiceAreaId: 'ma-due-diligence',
      engagementModel: 'fixed-project',
      companyTier: 'startup-sme',
      deliverableIds: [],
    });

    expect(est.baseFeeVnd).toBe(68_000_000);
    expect(est.adjustedBaseVnd).toBe(68_000_000);
    expect(est.vatVnd).toBe(6_800_000);
    expect(est.totalVnd).toBe(74_800_000);
    expect(est.retainerDeposit30Vnd).toBe(Math.round(74_800_000 * 0.3));
    expect(est.leadPartner.id).toBe('partner-quan');
  });

  it('applies Enterprise MNC and Urgent Sprint multipliers while compressing delivery timeline', () => {
    const standard = estimateCorporateRetainer({
      practiceAreaId: 'tech-ip',
      engagementModel: 'fixed-project',
      companyTier: 'startup-sme',
      deliverableIds: [],
    });
    const urgentEnterprise = estimateCorporateRetainer({
      practiceAreaId: 'tech-ip',
      engagementModel: 'urgent-sprint',
      companyTier: 'enterprise-mnc',
      deliverableIds: [],
    });

    expect(urgentEnterprise.tierMultiplier).toBe(1.85);
    expect(urgentEnterprise.modelMultiplier).toBe(1.4);
    expect(urgentEnterprise.totalVnd).toBeGreaterThan(standard.totalVnd * 2.5);
    expect(urgentEnterprise.estimatedDaysMax).toBeLessThan(standard.estimatedDaysMax);
  });

  it('applies 15% Monthly Corporate Retainer discount compared to Fixed Project', () => {
    const fixed = estimateCorporateRetainer({
      practiceAreaId: 'labor-compliance',
      engagementModel: 'fixed-project',
      companyTier: 'scaleup',
      deliverableIds: [],
    });
    const retainer = estimateCorporateRetainer({
      practiceAreaId: 'labor-compliance',
      engagementModel: 'monthly-retainer',
      companyTier: 'scaleup',
      deliverableIds: [],
    });

    expect(retainer.modelMultiplier).toBe(0.85);
    expect(retainer.adjustedBaseVnd).toBeLessThan(fixed.adjustedBaseVnd);
    expect(Math.round(fixed.adjustedBaseVnd * 0.85)).toBe(retainer.adjustedBaseVnd);
  });

  it('adds legal deliverables cleanly and deduplicates repeated IDs', () => {
    const est = estimateCorporateRetainer({
      practiceAreaId: 'cross-border-tax',
      engagementModel: 'fixed-project',
      companyTier: 'startup-sme',
      deliverableIds: ['bilingual-redline', 'pdpd-privacy-audit', 'bilingual-redline'],
    });

    // 12M + 14M = 26M deliverables
    expect(est.deliverablesVnd).toBe(26_000_000);
    expect(est.subtotalVnd).toBe(45_000_000 + 26_000_000);
    expect(est.leadPartner.id).toBe('partner-khang');
  });

  it('maps each practice area to its dedicated senior partner', () => {
    const map = PRACTICE_AREAS.map((p) =>
      estimateCorporateRetainer({
        practiceAreaId: p.id,
        engagementModel: 'fixed-project',
        companyTier: 'startup-sme',
        deliverableIds: [],
      }).leadPartner.id
    );
    expect(map).toEqual(['partner-quan', 'partner-vy', 'partner-linh', 'partner-khang']);
  });

  it('computes deterministic 4-char uppercase CRC16-CCITT hex checksum', () => {
    const crc1 = computeCrc16Ccitt('123456789');
    expect(crc1).toBe('29B1');
    expect(crc1).toMatch(/^[0-9A-F]{4}$/);
  });

  it('generates valid Techcombank VietQR EMVCo NAPAS 247 payload with BIN 970407 and account 19077742964012', () => {
    const payload = buildVietQrEmvPayload({
      amountVnd: 22_440_000,
      description: 'VRT-2026-4812 RETAINER',
    });

    expect(payload.startsWith('000201010212')).toBe(true);
    expect(payload).toContain('A000000727');
    expect(payload).toContain(VIETQR_ACCOUNT.bankBin);
    expect(payload).toContain(VIETQR_ACCOUNT.accountNumber);
    expect(payload).toContain('5303704');
    expect(payload).toContain('540822440000');
    expect(payload).toContain('5802VN');
    expect(payload).toContain('VRT-2026-4812 RETAINER');

    // Verify trailing CRC16 integrity
    const bodyWithoutCrc = payload.slice(0, -4);
    const trailingCrc = payload.slice(-4);
    expect(computeCrc16Ccitt(bodyWithoutCrc)).toBe(trailingCrc);
  });

  it('returns strictly weekday dates when computing upcoming business dates', () => {
    // Friday, Nov 27, 2026
    const dates = getUpcomingBusinessDates(5, new Date(2026, 10, 27));
    expect(dates).toHaveLength(5);
    for (const iso of dates) {
      const [y, m, d] = iso.split('-').map(Number);
      const dayOfWeek = new Date(y, m - 1, d).getDay();
      expect(dayOfWeek).not.toBe(0);
      expect(dayOfWeek).not.toBe(6);
    }
  });

  it('locks a consultation slot successfully and prevents double booking on identical partner+date+time', () => {
    const first = lockConsultationSlot(
      {
        dateIso: '2026-12-02',
        time: '10:30',
        partnerId: 'partner-quan',
        practiceAreaId: 'ma-due-diligence',
        clientName: 'Le Minh Tuan',
        clientEmail: 'tuan.le@apexventures.vn',
        organization: 'Apex Ventures JSC',
        confidentiality: 'board-sensitive',
        ndaPreCleared: true,
        includeVietQrRetainer: true,
        retainerAmountVnd: 22_440_000,
        matterSummary: 'Series B SPA redline & cap-table audit.',
      },
      [],
      '2026-11-27T08:00:00.000Z'
    );

    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.booking.matterCode).toMatch(/^VRT-2026-\d{4}$/);
    expect(first.updatedBookings).toHaveLength(1);

    // Slot status should now reflect locked
    const slots = generateConsultationSlots('partner-quan', '2026-12-02', first.updatedBookings);
    expect(slots.find((s) => s.time === '10:30')?.status).toBe('locked');
    expect(slots.find((s) => s.time === '14:00')?.status).toBe('available');

    // Attempt double booking
    const duplicate = lockConsultationSlot(
      {
        dateIso: '2026-12-02',
        time: '10:30',
        partnerId: 'partner-quan',
        practiceAreaId: 'ma-due-diligence',
        clientName: 'Another Executive',
        clientEmail: 'exec@othercorp.com',
        organization: 'Other Corp',
        confidentiality: 'standard-privilege',
        ndaPreCleared: false,
        includeVietQrRetainer: false,
        retainerAmountVnd: 0,
        matterSummary: 'Duplicate attempt',
      },
      first.updatedBookings
    );

    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.error).toBe('SLOT_ALREADY_LOCKED');
    }
  });

  it('rejects consultation booking with invalid email or blank client name', () => {
    const res = lockConsultationSlot(
      {
        dateIso: '2026-12-02',
        time: '09:00',
        partnerId: 'partner-vy',
        practiceAreaId: 'tech-ip',
        clientName: '  ',
        clientEmail: 'not-an-email',
        organization: 'Test Co',
        confidentiality: 'standard-privilege',
        ndaPreCleared: true,
        includeVietQrRetainer: false,
        retainerAmountVnd: 0,
        matterSummary: '',
      },
      []
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toBe('INVALID_CLIENT_INFO');
    }
  });

  it('generates valid RFC 5545 .ics calendar pass with CRLF endings, UTC time & chambers metadata', () => {
    const booking: ConsultationBooking = {
      matterCode: 'VRT-2026-7721',
      createdAtIso: '2026-11-27T08:30:00.000Z',
      slotKey: 'partner-vy::2026-12-03::14:00',
      dateIso: '2026-12-03',
      time: '14:00',
      partnerId: 'partner-vy',
      partnerName: 'Ls. Trần Thảo Vy',
      practiceAreaId: 'tech-ip',
      clientName: 'Tran Bao An',
      clientEmail: 'an@cloudscale.vn',
      organization: 'CloudScale Vietnam',
      confidentiality: 'board-sensitive',
      ndaPreCleared: true,
      includeVietQrRetainer: true,
      retainerAmountVnd: 10_560_000,
      matterSummary: 'Decree 13 PDPD compliance review',
    };

    const ics = generateConsultationIcs(booking, 'en');
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('UID:VRT-2026-7721@veritas-legal-studio.vn');
    expect(ics).toContain('DTSTART:20261203T070000Z');
    expect(ics).toContain('DTEND:20261203T080000Z');
    expect(ics).toContain('Deutsches Haus');
    expect(ics).toContain(VIETQR_ACCOUNT.accountNumber);
    expect(ics).toContain('END:VCALENDAR');
  });
});
