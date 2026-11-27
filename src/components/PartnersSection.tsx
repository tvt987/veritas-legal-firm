import type { Locale, PracticeAreaId } from '../types/legal';
import { PARTNER_DIRECTORY } from '../engines/retainer';
import { ArrowRightIcon, CheckIcon } from './Icons';

interface PartnersSectionProps {
  locale: Locale;
  selectedPartnerId: string;
  onSelectPartnerForConsult: (partnerId: string, defaultPracticeId: PracticeAreaId) => void;
}

export function PartnersSection({
  locale,
  selectedPartnerId,
  onSelectPartnerForConsult,
}: PartnersSectionProps) {
  return (
    <section
      id="partners"
      className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono-legal uppercase tracking-[0.2em] text-[#b88940]">
            05 · {locale === 'vi' ? 'HỘI ĐỒNG LUẬT SƯ THÀNH VIÊN' : 'SENIOR PARTNER CHAMBERS'}
          </div>
          <h2 className="font-editorial mt-2 text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
            {locale === 'vi'
              ? 'Đội Ngũ Luật Sư Thành Viên & Trọng Tài Viên VIAC'
              : 'Senior Partners & Accredited VIAC Arbitrators'}
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            {locale === 'vi'
              ? 'Mọi hồ sơ tại Veritas đều do Luật sư Thành viên trực tiếp tham gia đàm phán, rà soát bản nháp song ngữ và chịu trách nhiệm xuyên suốt quá trình đóng giao dịch.'
              : 'Every Veritas mandate is personally led by an admitted senior partner from initial term-sheet architecture through closing and post-closing governance.'}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {PARTNER_DIRECTORY.map((partner) => {
            const isSelected = partner.id === selectedPartnerId;
            return (
              <div
                key={partner.id}
                className={`flex flex-col justify-between rounded-lg border p-6 transition-all ${
                  isSelected
                    ? 'border-[#b88940] bg-[var(--bg-surface)] shadow-md'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-brass)]'
                }`}
              >
                <div>
                  {/* Header Row: Monogram Seal + Name & Bar Credentials */}
                  <div className="flex items-start gap-4">
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-md border border-[#b88940]/55 bg-[#1e3a5f] text-[#f2efe8] shadow-inner">
                      <span className="font-editorial text-2xl font-bold tracking-wider text-[#d4a962]">
                        {partner.monogram}
                      </span>
                      <span className="font-mono-legal text-[8px] uppercase tracking-widest text-[#f2efe8]/75">
                        {partner.yearsExperience}Y
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#b88940]/15 px-2 py-0.5 font-mono-legal text-[10px] font-semibold tracking-wider text-[#9f732e] dark:text-[#d4a962]">
                          {partner.barNumber}
                        </span>
                        <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">
                          {partner.desk[locale]}
                        </span>
                      </div>
                      <h3 className="font-editorial mt-1.5 text-2xl font-semibold leading-tight text-[var(--ink-primary)]">
                        {partner.name}
                      </h3>
                      <div className="mt-0.5 text-xs font-medium text-[#b88940]">
                        {partner.role[locale]}
                      </div>
                    </div>
                  </div>

                  {/* Education & Signature Metric Strip */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
                    <span className="text-[var(--ink-secondary)]">{partner.education}</span>
                    <span className="font-mono-legal font-semibold text-[#15803d] dark:text-[#22c55e]">
                      {partner.signatureMetric[locale]}
                    </span>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {partner.bio[locale]}
                  </p>

                  {/* Notable Mandates */}
                  <div className="mt-4 border-t border-[var(--border-subtle)] pt-3.5">
                    <div className="font-mono-legal text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                      {locale === 'vi' ? 'Thương Vụ Tiêu Biểu' : 'Representative Mandates'}
                    </div>
                    <ul className="mt-2 space-y-1.5">
                      {partner.notableMandates.map((m) => (
                        <li
                          key={m.en}
                          className="flex items-start gap-2 text-xs text-[var(--ink-secondary)]"
                        >
                          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b88940]" />
                          <span>{m[locale]}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer Row: Languages + Direct Booking CTA */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {partner.languages.map((lang) => (
                      <span
                        key={lang}
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono-legal text-[10px] text-[var(--ink-muted)]"
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    data-testid={`consult-partner-${partner.id}`}
                    onClick={() => onSelectPartnerForConsult(partner.id, partner.practiceIds[0])}
                    className="inline-flex items-center gap-1.5 rounded bg-[#1e3a5f] px-3.5 py-2 text-xs font-semibold text-[#f8f6f1] transition-colors hover:bg-[#b88940] hover:text-[#0c0d10] cursor-pointer"
                  >
                    <span>{locale === 'vi' ? 'Đặt Lịch Riêng' : 'Request Counsel'}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
