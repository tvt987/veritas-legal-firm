import type { ContractRiskReport, ContractTemplate, Locale } from '../types/legal';
import { ArrowRightIcon, ScaleIcon, ShieldCheckIcon } from './Icons';

interface HeroSectionProps {
  locale: Locale;
  activeTemplate: ContractTemplate;
  riskReport: ContractRiskReport;
}

export function HeroSection({ locale, activeTemplate, riskReport }: HeroSectionProps) {
  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeOffset = ringCircumference * (1 - riskReport.score / 100);

  const scoreTone =
    riskReport.grade === 'institutional'
      ? { stroke: '#15803d', text: 'text-[#15803d] dark:text-[#22c55e]', label: locale === 'vi' ? 'Chuẩn Định Chế' : 'Institutional Grade' }
      : riskReport.grade === 'guarded'
      ? { stroke: '#b88940', text: 'text-[#b88940] dark:text-[#d4a962]', label: locale === 'vi' ? 'Cần Rà Soát' : 'Guarded Review' }
      : { stroke: '#b91c1c', text: 'text-[#b91c1c] dark:text-[#ef4444]', label: locale === 'vi' ? 'Rủi Ro Cao' : 'High Exposure' };

  const stats = [
    {
      value: '$1.4B+',
      label: locale === 'vi' ? 'Giao Dịch Cố Vấn' : 'Deals Advised',
    },
    {
      value: '420+',
      label: locale === 'vi' ? 'Hợp Đồng Song Ngữ' : 'Bilingual Contracts',
    },
    {
      value: '99.4%',
      label: locale === 'vi' ? 'Tránh Tranh Chấp' : 'Dispute Avoidance',
    },
    {
      value: 'VIAC / SIAC',
      label: locale === 'vi' ? 'Trọng Tài Quốc Tế' : 'Arbitral Standing',
    },
  ];

  return (
    <section
      id="top"
      className="no-print relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      {/* Subtle architectural brass hairline grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #b88940 1px, transparent 1px), linear-gradient(to bottom, #b88940 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-sm border border-[var(--border-brass)] bg-[#b88940]/10 px-3 py-1 text-[11px] font-mono-legal uppercase tracking-[0.18em] text-[#9f732e] dark:text-[#d4a962]">
              <ScaleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>
                {locale === 'vi'
                  ? 'Văn Phòng Luật TP.HCM & Bàn Đại Diện Singapore'
                  : 'Ho Chi Minh City Chambers · Singapore Desk'}
              </span>
            </div>

            <h1 className="font-editorial mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-[var(--ink-primary)] sm:text-5xl xl:text-[3.65rem]">
              {locale === 'vi' ? (
                <>
                  Kiến Trúc Pháp Lý Doanh Nghiệp{' '}
                  <span className="italic text-[#b88940]">&amp; Soạn Thảo Hợp Đồng</span> Song Ngữ.
                </>
              ) : (
                <>
                  Precision Corporate Law{' '}
                  <span className="italic text-[#b88940]">&amp; Executable Contract</span> Architecture.
                </>
              )}
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              {locale === 'vi'
                ? 'Hãng luật doanh nghiệp boutique chuyên sâu về M&A, công nghệ, sở hữu trí tuệ và trọng tài thương mại VIAC. Trải nghiệm ngay Contract Studio tương tác để cấu hình điều khoản bảo vệ, chấm điểm rủi ro pháp lý theo thời gian thực và xuất bản nháp song ngữ chuẩn A4.'
                : 'A boutique international corporate law house specializing in M&A, technology IP, Decree 13 data governance, and VIAC commercial arbitration. Engineer bilingual contracts in our live Contract Studio with real-time risk auditing and print-ready A4 execution drafts.'}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#contract-studio"
                className="inline-flex items-center gap-2 rounded bg-[#b88940] px-5 py-3 text-sm font-semibold text-[#0c0d10] shadow-sm transition-colors hover:bg-[#cfa157]"
              >
                <span>
                  {locale === 'vi' ? 'Mở Contract Studio' : 'Launch Contract Studio'}
                </span>
                <ArrowRightIcon className="h-4 w-4" />
              </a>
              <a
                href="#redline-studio"
                className="inline-flex items-center gap-2 rounded bg-[#1e3a5f] px-5 py-3 text-sm font-semibold text-[#faf8f3] shadow-sm transition-colors hover:bg-[#7f1d2d]"
              >
                <span>
                  {locale === 'vi' ? 'Đối Chiếu Redline & NĐ 13' : 'Redline Diff & Decree 13'}
                </span>
              </a>
              <a
                href="#cap-table-studio"
                className="inline-flex items-center gap-2 rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[#7f1d2d] hover:text-[#7f1d2d] dark:hover:text-[#fda4af]"
              >
                <span>
                  {locale === 'vi' ? 'Cap-Table M&A & Waterfall' : 'M&A Cap-Table Waterfall'}
                </span>
              </a>
            </div>

            {/* Institutional Credentials Strip */}
            <div className="mt-9 grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <div className="font-mono-legal text-lg font-semibold text-[var(--ink-primary)] sm:text-xl">
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Chambers Editorial Showcase + Live Risk Telemetry Overlay */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-lg border border-[var(--border-brass)] bg-[#0c0d10] shadow-2xl">
              <div className="relative aspect-[16/11] w-full overflow-hidden">
                <img
                  src="./media/chambers-boardroom.webp"
                  alt={
                    locale === 'vi'
                      ? 'Phòng họp hội đồng Veritas nhìn ra trung tâm Quận 1 TP.HCM'
                      : 'Veritas executive boardroom overlooking Ho Chi Minh City skyline'
                  }
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c0d10] via-[#0c0d10]/35 to-transparent" />

                {/* Top Chambers Tag */}
                <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-sm bg-[#0c0d10]/80 px-2.5 py-1 text-[10px] font-mono-legal uppercase tracking-[0.15em] text-[#f2efe8] backdrop-blur-sm border border-[#b88940]/35">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                  <span>DEUTSCHES HAUS · DIST. 1</span>
                </div>
              </div>

              {/* Embedded Live Contract Protection Card */}
              <div className="border-t border-[#b88940]/25 bg-[#13151b] p-5 text-[#f2efe8]">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono-legal uppercase tracking-[0.16em] text-[#d4a962]">
                      <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {locale === 'vi' ? 'Chỉ Số Bảo Vệ Hợp Đồng Trực Tiếp' : 'Live Contract Risk Telemetry'}
                      </span>
                    </div>
                    <div className="mt-1 font-editorial text-xl font-semibold leading-snug text-[#f2efe8]">
                      {activeTemplate.name[locale]}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#aba69b]">
                      <span className="font-mono-legal text-[#d4a962]">{activeTemplate.code}</span>
                      <span>·</span>
                      <span>
                        {riskReport.enabledCount}/{riskReport.totalClauses}{' '}
                        {locale === 'vi' ? 'điều khoản bật' : 'clauses active'}
                      </span>
                    </div>
                  </div>

                  {/* Crisp SVG Radial Risk Ring */}
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                    <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                      <circle
                        cx="40"
                        cy="40"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(242,239,232,0.12)"
                        strokeWidth="5"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r={ringRadius}
                        fill="none"
                        stroke={scoreTone.stroke}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={strokeOffset}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-mono-legal text-lg font-bold leading-none text-[#f2efe8]">
                        {riskReport.score}
                      </span>
                      <span className="text-[9px] font-mono-legal uppercase tracking-wider text-[#aba69b]">
                        /100
                      </span>
                    </div>
                  </div>
                </div>

                {/* Category Mini Bars */}
                <div className="mt-4 grid grid-cols-3 gap-2.5 border-t border-white/10 pt-3.5 text-[11px]">
                  <div>
                    <div className="flex justify-between text-[#aba69b]">
                      <span>IP &amp; Data</span>
                      <span className="font-mono-legal text-[#f2efe8]">{riskReport.categoryScores.ipAndData}%</span>
                    </div>
                    <div className="mt-1 h-1 rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#b88940] transition-all duration-300"
                        style={{ width: `${riskReport.categoryScores.ipAndData}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[#aba69b]">
                      <span>{locale === 'vi' ? 'Tài Chính' : 'Financial'}</span>
                      <span className="font-mono-legal text-[#f2efe8]">{riskReport.categoryScores.financial}%</span>
                    </div>
                    <div className="mt-1 h-1 rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#15803d] transition-all duration-300"
                        style={{ width: `${riskReport.categoryScores.financial}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[#aba69b]">
                      <span>{locale === 'vi' ? 'Trọng Tài' : 'Governance'}</span>
                      <span className="font-mono-legal text-[#f2efe8]">{riskReport.categoryScores.governance}%</span>
                    </div>
                    <div className="mt-1 h-1 rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#3b82f6] transition-all duration-300"
                        style={{ width: `${riskReport.categoryScores.governance}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between text-[11px]">
                  <span className={`font-medium ${scoreTone.text}`}>{scoreTone.label}</span>
                  <a
                    href="#contract-studio"
                    className="inline-flex items-center gap-1 font-medium text-[#d4a962] hover:underline"
                  >
                    <span>{locale === 'vi' ? 'Tùy biến điều khoản' : 'Audit & edit clauses'}</span>
                    <ArrowRightIcon className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
