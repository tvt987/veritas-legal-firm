import type {
  CompanyTier,
  Currency,
  DeliverableId,
  EngagementModel,
  Locale,
  PracticeAreaId,
  RetainerEstimate,
  RetainerEstimateInput,
} from '../types/legal';
import { formatContractCurrency } from '../engines/contractEngine';
import { LEGAL_DELIVERABLES, PRACTICE_AREAS } from '../engines/retainer';
import { ArrowRightIcon, BriefcaseIcon, CheckIcon, ScaleIcon } from './Icons';

interface PracticeAndRetainerSectionProps {
  locale: Locale;
  currency: Currency;
  input: RetainerEstimateInput;
  estimate: RetainerEstimate;
  onUpdateInput: (patch: Partial<RetainerEstimateInput>) => void;
  onToggleDeliverable: (id: DeliverableId) => void;
  onProceedToConsultation: (practiceAreaId: PracticeAreaId, partnerId: string, retainerVnd: number) => void;
}

export function PracticeAndRetainerSection({
  locale,
  currency,
  input,
  estimate,
  onUpdateInput,
  onToggleDeliverable,
  onProceedToConsultation,
}: PracticeAndRetainerSectionProps) {
  const models: { id: EngagementModel; label: { en: string; vi: string }; note: { en: string; vi: string } }[] = [
    {
      id: 'fixed-project',
      label: { en: 'Fixed Mandate', vi: 'Khoán Trọn Gói' },
      note: { en: '1.0x Standard Fee', vi: '1.0x Tiêu Chuẩn' },
    },
    {
      id: 'monthly-retainer',
      label: { en: 'Corporate Retainer', vi: 'Pháp Chế Thường Xuyên' },
      note: { en: '-15% Priority Rate', vi: 'Giảm 15% Ưu Tiên' },
    },
    {
      id: 'urgent-sprint',
      label: { en: '72h Deal Sprint', vi: 'Khẩn Cấp 72 Giờ' },
      note: { en: '+40% 2x Turnaround', vi: '+40% Rút Gọn 50%' },
    },
  ];

  const tiers: { id: CompanyTier; label: { en: string; vi: string } }[] = [
    { id: 'startup-sme', label: { en: 'Startup / SME', vi: 'Startup / SME' } },
    { id: 'scaleup', label: { en: 'Scale-Up (Series A–B)', vi: 'Scale-Up (Series A–B)' } },
    { id: 'enterprise-mnc', label: { en: 'Enterprise / MNC', vi: 'Tập Đoàn / MNC' } },
  ];

  return (
    <section
      id="practice-retainer"
      className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Chambers Atrium Strip */}
        <div className="relative overflow-hidden rounded-lg border border-[var(--border-brass)] bg-[#0c0d10]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6 lg:p-10">
              <div className="text-[11px] font-mono-legal uppercase tracking-[0.2em] text-[#d4a962]">
                04 · {locale === 'vi' ? 'LĨNH VỰC HÀNH NGHỀ & DỰ TOÁN PHÍ' : 'PRACTICE DESKS & FEE ARCHITECTURE'}
              </div>
              <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#f2efe8] sm:text-4xl">
                {locale === 'vi'
                  ? '4 Ban Chuyên Môn & Dự Toán Phí Pháp Chế Minh Bạch'
                  : 'Four Flagship Corporate Desks & Transparent Fee Estimator'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#aba69b]">
                {locale === 'vi'
                  ? 'Thay vì biểu phí theo giờ mập mờ, Veritas thiết kế mô hình phí minh bạch theo phạm vi, quy mô pháp nhân và tốc độ chốt giao dịch, đi kèm quyền giữ suất Luật sư Thành viên.'
                  : 'Replacing unpredictable billable hours with transparent scope-aligned corporate fee modeling across M&A, IP, labor compliance, and cross-border B2B structuring.'}
              </p>
            </div>
            <div className="relative min-h-[210px] lg:col-span-6">
              <img
                src="./media/arbitration-library.webp"
                alt={
                  locale === 'vi'
                    ? 'Thư viện pháp lý và phòng trọng tài riêng của Veritas'
                    : 'Veritas law library and private arbitration atrium'
                }
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0c0d10] via-[#0c0d10]/30 to-transparent lg:block hidden" />
            </div>
          </div>
        </div>

        {/* 4 Practice Area Interactive Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRACTICE_AREAS.map((area) => {
            const selected = area.id === input.practiceAreaId;
            return (
              <button
                key={area.id}
                type="button"
                data-testid={`practice-card-${area.id}`}
                onClick={() => onUpdateInput({ practiceAreaId: area.id })}
                className={`flex flex-col justify-between rounded-lg border p-5 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-[#b88940] bg-[#b88940]/10 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-brass)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.16em] text-[#b88940]">
                      {area.code}
                    </span>
                    <span className="font-mono-legal text-[11px] text-[var(--ink-muted)]">
                      {area.turnaroundDays[0]}–{area.turnaroundDays[1]}{' '}
                      {locale === 'vi' ? 'ngày' : 'days'}
                    </span>
                  </div>
                  <h3 className="font-editorial mt-2 text-xl font-semibold leading-snug text-[var(--ink-primary)]">
                    {area.name[locale]}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {area.summary[locale]}
                  </p>
                  <ul className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                    {area.highlights.map((h) => (
                      <li
                        key={h.en}
                        className="flex items-start gap-1.5 text-[11px] text-[var(--ink-secondary)]"
                      >
                        <CheckIcon className="mt-0.5 h-3 w-3 shrink-0 text-[#b88940]" />
                        <span>{h[locale]}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <span className="text-[var(--ink-muted)]">
                    {locale === 'vi' ? 'Từ' : 'From'}
                  </span>
                  <span className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                    {formatContractCurrency(area.baseFeeVnd, currency, locale)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Interactive Corporate Fee & Retainer Estimator */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Estimator Controls */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 lg:col-span-7 space-y-6">
            <div className="flex items-center gap-2">
              <BriefcaseIcon className="h-4 w-4 text-[#b88940]" />
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b88940]">
                {locale === 'vi' ? 'Cấu Hình Hồ Sơ Dự Toán Phí' : 'Configure Engagement Parameters'}
              </h3>
            </div>

            {/* Engagement Model */}
            <div>
              <div className="text-xs font-medium text-[var(--ink-secondary)]">
                {locale === 'vi' ? 'Mô Hình Triển Khai' : 'Engagement Model'}
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {models.map((m) => {
                  const active = input.engagementModel === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-testid={`model-btn-${m.id}`}
                      onClick={() => onUpdateInput({ engagementModel: m.id })}
                      className={`rounded-md border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#b88940] bg-[#b88940]/12'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-brass)]'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[var(--ink-primary)]">
                        {m.label[locale]}
                      </div>
                      <div className="mt-0.5 font-mono-legal text-[10px] text-[#b88940]">
                        {m.note[locale]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Company Tier */}
            <div>
              <div className="text-xs font-medium text-[var(--ink-secondary)]">
                {locale === 'vi' ? 'Quy Mô Pháp Nhân & Độ Phức Tạp' : 'Corporate Entity Tier'}
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {tiers.map((tier) => {
                  const active = input.companyTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      data-testid={`tier-btn-${tier.id}`}
                      onClick={() => onUpdateInput({ companyTier: tier.id })}
                      className={`rounded-md border px-3 py-2.5 text-center text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-brass)]'
                      }`}
                    >
                      {tier.label[locale]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Deliverables */}
            <div>
              <div className="text-xs font-medium text-[var(--ink-secondary)]">
                {locale === 'vi' ? 'Hạng Mục Bổ Sung Tùy Chọn' : 'Optional Legal Deliverables'}
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {LEGAL_DELIVERABLES.map((del) => {
                  const checked = input.deliverableIds.includes(del.id);
                  return (
                    <button
                      key={del.id}
                      type="button"
                      data-testid={`deliverable-toggle-${del.id}`}
                      onClick={() => onToggleDeliverable(del.id)}
                      className={`flex items-start gap-2.5 rounded-md border p-3 text-left transition-colors cursor-pointer ${
                        checked
                          ? 'border-[#b88940]/60 bg-[#b88940]/10'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-brass)]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-[#b88940] bg-[#b88940] text-[#0c0d10]'
                            : 'border-[var(--ink-muted)]/45'
                        }`}
                      >
                        {checked && <CheckIcon className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium leading-snug text-[var(--ink-primary)]">
                          {del.label[locale]}
                        </div>
                        <div className="mt-1 font-mono-legal text-[11px] text-[#b88940]">
                          +{formatContractCurrency(del.feeVnd, currency, locale)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Fee Ledger Output */}
          <div className="flex flex-col justify-between rounded-lg border border-[var(--border-brass)] bg-[#13151b] p-6 text-[#f2efe8] lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-1.5 font-mono-legal text-[10px] uppercase tracking-[0.16em] text-[#d4a962]">
                    <ScaleIcon className="h-3.5 w-3.5" />
                    <span>{locale === 'vi' ? 'Bảng Dự Toán Phí Pháp Chế' : 'Engagement Fee Ledger'}</span>
                  </div>
                  <div className="font-editorial mt-1 text-2xl font-semibold text-[#f2efe8]">
                    {estimate.practiceArea.name[locale]}
                  </div>
                </div>
                <span className="rounded bg-[#1e3a5f] px-2.5 py-1 font-mono-legal text-[11px] text-[#f2efe8]">
                  {estimate.estimatedDaysMin}–{estimate.estimatedDaysMax}{' '}
                  {locale === 'vi' ? 'ngày' : 'days'}
                </span>
              </div>

              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-[#aba69b]">
                  <dt>{locale === 'vi' ? 'Phí cơ sở chuyên ngành' : 'Base practice fee'}</dt>
                  <dd className="font-mono-legal text-[#f2efe8]">
                    {formatContractCurrency(estimate.baseFeeVnd, currency, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[#aba69b]">
                  <dt>
                    {locale === 'vi' ? 'Hệ số quy mô & mô hình' : 'Tier & speed adjustment'}
                  </dt>
                  <dd className="font-mono-legal text-[#d4a962]">
                    {estimate.tierMultiplier}x × {estimate.modelMultiplier}x
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[#aba69b]">
                  <dt>{locale === 'vi' ? 'Phí sau điều chỉnh' : 'Adjusted engagement base'}</dt>
                  <dd className="font-mono-legal text-[#f2efe8]">
                    {formatContractCurrency(estimate.adjustedBaseVnd, currency, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[#aba69b]">
                  <dt>{locale === 'vi' ? 'Hạng mục bổ sung' : 'Optional deliverables'}</dt>
                  <dd className="font-mono-legal text-[#f2efe8]">
                    {formatContractCurrency(estimate.deliverablesVnd, currency, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[#aba69b]">
                  <dt>{locale === 'vi' ? 'Thuế GTGT dịch vụ pháp lý (10%)' : 'Vietnam Legal VAT (10%)'}</dt>
                  <dd className="font-mono-legal text-[#f2efe8]">
                    {formatContractCurrency(estimate.vatVnd, currency, locale)}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 border-t border-white/15 pt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs uppercase tracking-wider text-[#aba69b]">
                    {locale === 'vi' ? 'Tổng Dự Toán' : 'Estimated Total'}
                  </span>
                  <span
                    data-testid="retainer-total-display"
                    className="font-mono-legal text-2xl font-bold text-[#f2efe8]"
                  >
                    {formatContractCurrency(estimate.totalVnd, currency, locale)}
                  </span>
                </div>

                <div className="mt-3 rounded border border-[#b88940]/40 bg-[#b88940]/12 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#d4a962]">
                      {locale === 'vi'
                        ? 'Mức Ký Quỹ Khởi Động 30% (VietQR)'
                        : '30% Retainer Commitment (VietQR)'}
                    </span>
                    <span
                      data-testid="retainer-deposit-display"
                      className="font-mono-legal font-bold text-[#f2efe8]"
                    >
                      {formatContractCurrency(estimate.retainerDeposit30Vnd, currency, locale)}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-[#aba69b]">
                    {locale === 'vi' ? 'Luật sư phụ trách:' : 'Matched Lead Partner:'}{' '}
                    <strong className="text-[#f2efe8]">{estimate.leadPartner.name}</strong> (
                    {estimate.leadPartner.barNumber})
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onProceedToConsultation(
                  estimate.practiceArea.id,
                  estimate.leadPartner.id,
                  estimate.retainerDeposit30Vnd
                )
              }
              data-testid="apply-retainer-to-booking-btn"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded bg-[#b88940] px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#0c0d10] transition-colors hover:bg-[#cfa157] cursor-pointer"
            >
              <span>
                {locale === 'vi'
                  ? 'Khóa Lịch Tư Vấn Với Mức Ký Quỹ Này'
                  : 'Lock Consultation With This Retainer'}
              </span>
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
