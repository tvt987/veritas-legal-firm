import type { Currency, Locale, SavedContractDraft } from '../types/legal';
import { formatContractCurrency, getTemplateById } from '../engines/contractEngine';
import { BookmarkIcon, DownloadIcon, TrashIcon, XIcon } from './Icons';

interface SavedDraftsDrawerProps {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  currency: Currency;
  drafts: SavedContractDraft[];
  onLoadDraft: (draft: SavedContractDraft) => void;
  onDeleteDraft: (id: string) => void;
  onExportDraftMarkdown: (draft: SavedContractDraft) => void;
}

export function SavedDraftsDrawer({
  open,
  onClose,
  locale,
  currency,
  drafts,
  onLoadDraft,
  onDeleteDraft,
  onExportDraftMarkdown,
}: SavedDraftsDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'vi' ? 'Kho Bản Nháp Hợp Đồng Đã Lưu' : 'Saved Contract Drafts Vault'}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-brass)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BookmarkIcon className="h-5 w-5 text-[#b88940]" />
            <div>
              <h2 className="font-editorial text-xl font-semibold leading-tight">
                {locale === 'vi' ? 'Kho Bản Nháp Hợp Đồng' : 'Saved Contract Vault'}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {locale === 'vi'
                  ? 'Lưu trữ cục bộ an toàn trên trình duyệt của bạn'
                  : 'Persisted securely in your local browser vault'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved drafts vault"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {drafts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-8 text-center">
              <BookmarkIcon className="mx-auto h-8 w-8 text-[var(--ink-muted)] opacity-60" />
              <p className="mt-3 text-sm font-medium text-[var(--ink-primary)]">
                {locale === 'vi' ? 'Chưa có bản nháp nào được lưu' : 'No saved contract drafts yet'}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {locale === 'vi'
                  ? 'Cấu hình hợp đồng tại Contract Studio rồi nhấn "Lưu Bản Nháp" để đối chiếu và tải lại bất kỳ lúc nào.'
                  : 'Configure a contract in the Studio and click "Save Draft" to archive versions and reload anytime.'}
              </p>
            </div>
          ) : (
            drafts.map((draft) => {
              const tmpl = getTemplateById(draft.config.templateId);
              const badgeColor =
                draft.grade === 'institutional'
                  ? 'bg-[#15803d]/15 text-[#15803d] dark:text-[#22c55e] border-[#15803d]/30'
                  : draft.grade === 'guarded'
                  ? 'bg-[#b88940]/15 text-[#9f732e] dark:text-[#d4a962] border-[#b88940]/35'
                  : 'bg-[#b91c1c]/15 text-[#b91c1c] dark:text-[#ef4444] border-[#b91c1c]/35';

              return (
                <div
                  key={draft.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 transition-colors hover:border-[var(--border-brass)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono-legal text-[10px] uppercase tracking-wider text-[#b88940]">
                        {draft.refCode} · {tmpl.shortName[locale]}
                      </div>
                      <div className="mt-0.5 truncate text-sm font-semibold text-[var(--ink-primary)]">
                        {draft.title}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 font-mono-legal text-xs font-semibold ${badgeColor}`}
                    >
                      {draft.score}/100
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--ink-muted)]">
                    <span>
                      {draft.config.enabledClauses.length}/8 {locale === 'vi' ? 'điều khoản' : 'clauses'}
                    </span>
                    <span>·</span>
                    <span className="font-mono-legal">
                      {formatContractCurrency(draft.config.contractValueVnd, currency, locale)}
                    </span>
                    <span>·</span>
                    <span>{draft.savedAtIso.slice(0, 10)}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadDraft(draft);
                        onClose();
                      }}
                      className="flex-1 rounded bg-[#b88940] px-3 py-1.5 text-xs font-semibold text-[#0c0d10] transition-colors hover:bg-[#cfa157] cursor-pointer"
                    >
                      {locale === 'vi' ? 'Nạp Vào Studio' : 'Load into Studio'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportDraftMarkdown(draft)}
                      aria-label="Export Markdown draft"
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
                    >
                      <DownloadIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(draft.id)}
                      aria-label="Delete saved draft"
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[#b91c1c] hover:text-[#b91c1c] cursor-pointer"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
