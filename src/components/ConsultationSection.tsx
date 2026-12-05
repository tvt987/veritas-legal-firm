import { useMemo, useState } from 'react';
import type {
  ConfidentialityTier,
  ConsultationBooking,
  Currency,
  Locale,
  PracticeAreaId,
} from '../types/legal';
import { formatContractCurrency } from '../engines/contractEngine';
import {
  buildVietQrEmvPayload,
  generateConsultationSlots,
  getPartnerById,
  getUpcomingBusinessDates,
  PARTNER_DIRECTORY,
  PRACTICE_AREAS,
  VIETQR_ACCOUNT,
} from '../engines/retainer';
import {
  CalendarIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  LockIcon,
  QrCodeIcon,
  ShieldCheckIcon,
} from './Icons';
import { VietQrSvg } from './VietQrSvg';

interface ConsultationSectionProps {
  locale: Locale;
  currency: Currency;
  selectedPartnerId: string;
  selectedPracticeId: PracticeAreaId;
  retainerAmountVnd: number;
  lockedBookings: ConsultationBooking[];
  latestBooking: ConsultationBooking | null;
  onChangePartner: (partnerId: string) => void;
  onChangePractice: (practiceId: PracticeAreaId) => void;
  onLockConsultation: (payload: {
    dateIso: string;
    time: string;
    partnerId: string;
    practiceAreaId: PracticeAreaId;
    clientName: string;
    clientEmail: string;
    organization: string;
    confidentiality: ConfidentialityTier;
    ndaPreCleared: boolean;
    includeVietQrRetainer: boolean;
    retainerAmountVnd: number;
    matterSummary: string;
  }) => { ok: true } | { ok: false; error: string };
  onDownloadIcs: (booking: ConsultationBooking) => void;
}

export function ConsultationSection({
  locale,
  currency,
  selectedPartnerId,
  selectedPracticeId,
  retainerAmountVnd,
  lockedBookings,
  latestBooking,
  onChangePartner,
  onChangePractice,
  onLockConsultation,
  onDownloadIcs,
}: ConsultationSectionProps) {
  const businessDates = useMemo(() => getUpcomingBusinessDates(5), []);
  const [selectedDate, setSelectedDate] = useState<string>(businessDates[0]);
  const [selectedTime, setSelectedTime] = useState<string>('10:30');
  const [clientName, setClientName] = useState<string>('');
  const [clientEmail, setClientEmail] = useState<string>('');
  const [organization, setOrganization] = useState<string>('');
  const [confidentiality, setConfidentiality] = useState<ConfidentialityTier>('standard-privilege');
  const [ndaPreCleared, setNdaPreCleared] = useState<boolean>(true);
  const [includeVietQrRetainer, setIncludeVietQrRetainer] = useState<boolean>(true);
  const [matterSummary, setMatterSummary] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);

  const slots = useMemo(
    () => generateConsultationSlots(selectedPartnerId, selectedDate, lockedBookings),
    [selectedPartnerId, selectedDate, lockedBookings]
  );

  const activePartner = getPartnerById(selectedPartnerId);

  const qrDescription = latestBooking
    ? `${latestBooking.matterCode} VERITAS RETAINER`
    : `VERITAS ${selectedPracticeId.toUpperCase()} RETAINER`;

  const vietQrPayload = useMemo(
    () =>
      buildVietQrEmvPayload({
        amountVnd: retainerAmountVnd,
        description: qrDescription,
      }),
    [retainerAmountVnd, qrDescription]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const result = onLockConsultation({
      dateIso: selectedDate,
      time: selectedTime,
      partnerId: selectedPartnerId,
      practiceAreaId: selectedPracticeId,
      clientName,
      clientEmail,
      organization,
      confidentiality,
      ndaPreCleared,
      includeVietQrRetainer,
      retainerAmountVnd,
      matterSummary,
    });

    if (!result.ok) {
      if (result.error === 'SLOT_ALREADY_LOCKED') {
        setFormError(
          locale === 'vi'
            ? 'Khung giờ này đã được khóa bởi hồ sơ khác. Vui lòng chọn khung giờ trống kế tiếp.'
            : 'This time slot is already locked. Please choose another available chambers window.'
        );
      } else {
        setFormError(
          locale === 'vi'
            ? 'Vui lòng nhập đầy đủ Họ Tên và Email doanh nghiệp hợp lệ để mở hồ sơ bảo mật.'
            : 'Please provide your full name and a valid corporate email to lock this consultation.'
        );
      }
      return;
    }

    // Advance selection to next available slot cleanly
    const remaining = slots.find((s) => s.time !== selectedTime && s.status === 'available');
    if (remaining) {
      setSelectedTime(remaining.time);
    }
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(VIETQR_ACCOUNT.accountNumber);
      setCopiedAccount(true);
      window.setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      setCopiedAccount(false);
    }
  };

  return (
    <section
      id="consultation"
      className="no-print bg-[var(--bg-canvas)] py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono-legal uppercase tracking-[0.2em] text-[#b88940]">
            06 · {locale === 'vi' ? 'KHÓA LỊCH TƯ VẤN BẢO MẬT & KÝ QUỸ VIETQR' : 'CONFIDENTIAL CONSULTATION LOCKER'}
          </div>
          <h2 className="font-editorial mt-2 text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
            {locale === 'vi'
              ? 'Đặt Lịch Luật Sư Thành Viên & Xuất Vé Lịch .ICS'
              : 'Confidential Partner Slot Locker & Retainer Desk'}
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            {locale === 'vi'
              ? 'Khóa khung giờ tư vấn độc quyền tại Deutsches Haus Quận 1 hoặc phòng họp mã hóa, tùy chọn đặt cọc giữ suất bằng Techcombank VietQR và tải tệp lịch .ics ngay lập tức.'
              : 'Reserve a conflict-checked confidential window at our District 1 chambers or encrypted bridge, optionally secure your 30% retainer via Techcombank VietQR, and download an instant .ics calendar pass.'}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT: Interactive Slot Locker Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-7 space-y-5"
          >
            {/* Partner & Practice Selectors */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="consult-partner-select"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {locale === 'vi' ? 'Luật Sư Thành Viên Phụ Trách' : 'Assigned Senior Partner'}
                </label>
                <select
                  id="consult-partner-select"
                  value={selectedPartnerId}
                  onChange={(e) => onChangePartner(e.target.value)}
                  className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                >
                  {PARTNER_DIRECTORY.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.barNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="consult-practice-select"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {locale === 'vi' ? 'Ban Pháp Lý Liên Quan' : 'Practice Desk'}
                </label>
                <select
                  id="consult-practice-select"
                  value={selectedPracticeId}
                  onChange={(e) => onChangePractice(e.target.value as PracticeAreaId)}
                  className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                >
                  {PRACTICE_AREAS.map((pa) => (
                    <option key={pa.id} value={pa.id}>
                      {pa.name[locale]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Business Date Strip */}
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                <CalendarIcon className="h-3.5 w-3.5 text-[#b88940]" />
                <span>{locale === 'vi' ? 'Chọn Ngày Làm Việc (ICT)' : 'Select Chambers Date (ICT)'}</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {businessDates.map((d) => {
                  const active = d === selectedDate;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      className={`rounded border px-2 py-2 text-center font-mono-legal text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[#b88940] bg-[#b88940] font-semibold text-[#0c0d10]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[var(--border-brass)]'
                      }`}
                    >
                      {d.slice(5)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Confidential Slot Locker Grid */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ink-secondary)]">
                <span className="flex items-center gap-1.5">
                  <LockIcon className="h-3.5 w-3.5 text-[#b88940]" />
                  <span>
                    {locale === 'vi'
                      ? `Khung Giờ Riêng — ${activePartner.name}`
                      : `Chambers Time Windows — ${activePartner.name}`}
                  </span>
                </span>
                <span className="font-mono-legal text-[10px] text-[var(--ink-muted)]">UTC+7</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {slots.map((slot) => {
                  const isLocked = slot.status === 'locked';
                  const isSelected = slot.time === selectedTime && !isLocked;
                  return (
                    <button
                      key={slot.slotKey}
                      type="button"
                      disabled={isLocked}
                      data-testid={`slot-btn-${slot.time.replace(':', '')}`}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`flex flex-col items-center justify-center rounded border px-2 py-2.5 font-mono-legal text-xs transition-all ${
                        isLocked
                          ? 'border-[#b91c1c]/30 bg-[#b91c1c]/8 text-[var(--ink-muted)] cursor-not-allowed line-through opacity-75'
                          : isSelected
                          ? 'border-[#15803d] bg-[#15803d] font-semibold text-white cursor-pointer'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[#b88940] cursor-pointer'
                      }`}
                    >
                      <span>{slot.time}</span>
                      <span className="mt-0.5 text-[9px] uppercase tracking-wider opacity-85">
                        {isLocked
                          ? locale === 'vi'
                            ? 'Đã khóa'
                            : 'Locked'
                          : locale === 'vi'
                          ? 'Trống'
                          : 'Open'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Client Identification Inputs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="consult-client-name"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {locale === 'vi' ? 'Họ Tên Người Liên Hệ *' : 'Executive Name *'}
                </label>
                <input
                  id="consult-client-name"
                  type="text"
                  required
                  placeholder={locale === 'vi' ? 'Nguyễn Văn An' : 'Alex Nguyen'}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="consult-client-email"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {locale === 'vi' ? 'Email Doanh Nghiệp *' : 'Corporate Email *'}
                </label>
                <input
                  id="consult-client-email"
                  type="email"
                  required
                  placeholder="counsel@company.com"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="consult-client-org"
                  className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {locale === 'vi' ? 'Doanh Nghiệp / Quỹ' : 'Organization / Fund'}
                </label>
                <input
                  id="consult-client-org"
                  type="text"
                  placeholder="Meridian Ventures JSC"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
                />
              </div>
            </div>

            {/* Confidentiality Tier + Retainer Toggle */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="text-[11px] font-medium text-[var(--ink-secondary)]">
                  {locale === 'vi' ? 'Cấp Độ Đặc Quyền Bảo Mật' : 'Privilege Classification'}
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfidentiality('standard-privilege')}
                    className={`flex-1 rounded border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                      confidentiality === 'standard-privilege'
                        ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white'
                        : 'border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {locale === 'vi' ? 'Chuẩn Luật Sư' : 'Standard'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfidentiality('board-sensitive')}
                    className={`flex-1 rounded border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                      confidentiality === 'board-sensitive'
                        ? 'border-[#b88940] bg-[#b88940] text-[#0c0d10]'
                        : 'border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {locale === 'vi' ? 'M&A Tối Mật' : 'Board M&A'}
                  </button>
                </div>
              </div>

              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 flex flex-col justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-[var(--ink-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ndaPreCleared}
                    onChange={(e) => setNdaPreCleared(e.target.checked)}
                    className="accent-[#b88940]"
                  />
                  <span>
                    {locale === 'vi'
                      ? 'Kích hoạt Bảo Mật Tiền Hồ Sơ (Conflict Check)'
                      : 'Enable Pre-Matter NDA Conflict Check'}
                  </span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[var(--ink-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeVietQrRetainer}
                    onChange={(e) => setIncludeVietQrRetainer(e.target.checked)}
                    className="accent-[#b88940]"
                  />
                  <span>
                    {locale === 'vi'
                      ? 'Kèm mã VietQR Ký Quỹ 30% giữ suất ưu tiên'
                      : 'Attach 30% Techcombank VietQR Priority Retainer'}
                  </span>
                </label>
              </div>
            </div>

            {/* Brief Summary */}
            <div>
              <label
                htmlFor="consult-matter-summary"
                className="block text-[11px] font-medium text-[var(--ink-secondary)]"
              >
                {locale === 'vi' ? 'Tóm Tắt Ngắn Yêu Cầu Pháp Lý (Tùy chọn)' : 'Confidential Matter Brief (Optional)'}
              </label>
              <textarea
                id="consult-matter-summary"
                rows={2}
                value={matterSummary}
                onChange={(e) => setMatterSummary(e.target.value)}
                placeholder={
                  locale === 'vi'
                    ? 'VD: Rà soát redline hợp đồng SaaS MSA xuyên biên giới và hồ sơ PDPD Nghị định 13...'
                    : 'e.g., Cross-border SaaS MSA redline review and Decree 13 PDPD filing scope...'
                }
                className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#b88940] focus:outline-none"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded border border-[#b91c1c]/45 bg-[#b91c1c]/10 px-3 py-2 text-xs text-[#b91c1c] dark:text-[#fca5a5]"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              data-testid="lock-consultation-submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-[#b88940] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#0c0d10] transition-colors hover:bg-[#cfa157] cursor-pointer"
            >
              <LockIcon className="h-4 w-4" />
              <span>
                {locale === 'vi'
                  ? `Khóa Lịch Tư Vấn (${selectedDate} · ${selectedTime})`
                  : `Lock Confidential Slot (${selectedDate} · ${selectedTime})`}
              </span>
            </button>
          </form>

          {/* RIGHT: Techcombank VietQR Retainer Panel + Active Confirmation & Locked Slots */}
          <div className="space-y-5 lg:col-span-5">
            {/* Techcombank VietQR Retainer Card */}
            <div className="rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#b88940]">
                  <QrCodeIcon className="h-4 w-4" />
                  <span>
                    {locale === 'vi' ? 'Cổng Ký Quỹ Techcombank VietQR' : 'Techcombank VietQR Retainer'}
                  </span>
                </div>
                <span className="rounded bg-[#15803d]/15 px-2 py-0.5 font-mono-legal text-[10px] font-semibold text-[#15803d] dark:text-[#22c55e]">
                  NAPAS 247
                </span>
              </div>

              {includeVietQrRetainer ? (
                <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                  <div className="shrink-0 rounded-lg border border-[var(--border-brass)] bg-white p-2.5 shadow-sm">
                    <VietQrSvg emvPayload={vietQrPayload} className="h-36 w-36" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2 text-xs w-full">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                        {locale === 'vi' ? 'Ngân hàng thụ hưởng' : 'Beneficiary Bank'}
                      </div>
                      <div className="font-semibold text-[var(--ink-primary)]">
                        {VIETQR_ACCOUNT.bankName} · BIN {VIETQR_ACCOUNT.bankBin}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                        {locale === 'vi' ? 'Số tài khoản ký quỹ' : 'Trust Account Number'}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className="font-mono-legal text-sm font-bold text-[#b88940]">
                          {VIETQR_ACCOUNT.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          aria-label="Copy account number"
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--ink-secondary)] hover:border-[#b88940] cursor-pointer"
                        >
                          {copiedAccount ? (
                            <>
                              <CheckIcon className="h-3 w-3 text-[#15803d]" />
                              <span>{locale === 'vi' ? 'Đã chép' : 'Copied'}</span>
                            </>
                          ) : (
                            <>
                              <CopyIcon className="h-3 w-3" />
                              <span>{locale === 'vi' ? 'Chép' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                        {locale === 'vi' ? 'Chủ tài khoản' : 'Account Holder'}
                      </div>
                      <div className="font-mono-legal font-semibold text-[var(--ink-primary)]">
                        {VIETQR_ACCOUNT.accountName}
                      </div>
                    </div>

                    <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2">
                      <div className="text-[10px] text-[var(--ink-muted)]">
                        {locale === 'vi' ? 'Số tiền ký quỹ 30% đề xuất' : '30% Retainer Commitment'}
                      </div>
                      <div className="font-mono-legal text-sm font-bold text-[var(--ink-primary)]">
                        {formatContractCurrency(retainerAmountVnd, currency, locale)}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[var(--ink-secondary)]">
                  {locale === 'vi'
                    ? 'Đang chọn chế độ tư vấn thẩm định xung đột lợi ích ban đầu không cần đặt cọc. Bạn có thể bật tùy chọn VietQR bất kỳ lúc nào để ưu tiên xếp lịch trong 24 giờ.'
                    : 'Initial conflict-check briefing selected without upfront retainer. Toggle VietQR anytime to attach a 30% priority retainer commitment.'}
                </p>
              )}
            </div>

            {/* Confirmation & Locked Consultation Passes */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
                  <ShieldCheckIcon className="h-4 w-4 text-[#15803d]" />
                  <span>
                    {locale === 'vi' ? 'Hồ Sơ Lịch Hẹn Đã Khóa' : 'Locked Consultation Registry'}
                  </span>
                </div>
                <span className="font-mono-legal text-[11px] text-[var(--ink-muted)]">
                  {lockedBookings.length}
                </span>
              </div>

              {latestBooking && (
                <div
                  data-testid="consultation-confirmed-card"
                  className="mt-3.5 rounded-md border border-[#15803d]/45 bg-[#15803d]/10 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-legal text-xs font-bold text-[#15803d] dark:text-[#22c55e]">
                      {latestBooking.matterCode}
                    </span>
                    <span className="rounded bg-[#15803d] px-2 py-0.5 font-mono-legal text-[10px] font-semibold uppercase text-white">
                      {locale === 'vi' ? 'ĐÃ KHÓA SUẤT' : 'SLOT LOCKED'}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-[var(--ink-primary)]">
                    <strong>{latestBooking.partnerName}</strong> · {latestBooking.dateIso} ({latestBooking.time} ICT)
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    {latestBooking.clientName} · {latestBooking.organization}
                  </div>
                  <button
                    type="button"
                    data-testid="download-ics-btn"
                    onClick={() => onDownloadIcs(latestBooking)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded bg-[#1e3a5f] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#b88940] hover:text-[#0c0d10] cursor-pointer"
                  >
                    <DownloadIcon className="h-3.5 w-3.5" />
                    <span>
                      {locale === 'vi' ? 'Tải Vé Lịch .ICS (Outlook / Google Calendar)' : 'Download .ICS Calendar Pass'}
                    </span>
                  </button>
                </div>
              )}

              {lockedBookings.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--ink-muted)]">
                  {locale === 'vi'
                    ? 'Chưa có khung giờ nào được khóa trong phiên này. Chọn ngày, khung giờ trống và điền thông tin bên trái để nhận mã hồ sơ & vé lịch .ics.'
                    : 'No consultation windows locked yet. Pick an open slot on the left to lock your private partner briefing and generate an .ics calendar pass.'}
                </p>
              ) : (
                <div className="mt-3 space-y-2 max-h-48 overflow-y-auto pr-1">
                  {lockedBookings.map((b) => (
                    <div
                      key={b.matterCode}
                      className="flex items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-legal font-semibold text-[#b88940]">
                          {b.matterCode} · {b.dateIso} {b.time}
                        </div>
                        <div className="break-words text-[var(--ink-secondary)]">
                          {b.partnerName} · {b.clientName}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDownloadIcs(b)}
                        className="shrink-0 rounded border border-[var(--border-subtle)] px-2 py-1 font-mono-legal text-[10px] text-[var(--ink-primary)] hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
                      >
                        .ICS
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
