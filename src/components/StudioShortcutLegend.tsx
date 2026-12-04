import type { Locale } from '../types/legal';
import { XIcon } from './Icons';

interface StudioShortcutLegendProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
}

export function StudioShortcutLegend({
  open,
  locale,
  onClose,
}: StudioShortcutLegendProps) {
  if (!open) return null;

  const items = [
    {
      keys: '1 – 5',
      desc:
        locale === 'vi'
          ? 'Chuyển nhanh Tháp M&A 3D · Hợp Đồng · Redline · Cap-Table · Tư Vấn'
          : 'Jump to 3D Monument · Contracts · Redline · Cap-Table · Consult',
    },
    {
      keys: 'Space',
      desc:
        locale === 'vi'
          ? 'Tạm dừng / tiếp tục dòng chảy vốn 3D & vương miện M&A'
          : 'Play / pause 3D capital conduits & Exit Valuation crown',
    },
    {
      keys: 'R',
      desc:
        locale === 'vi'
          ? 'Đặt lại góc camera 3D về Monument View chuẩn'
          : 'Smoothly reset 3D camera to Monument preset',
    },
    {
      keys: 'L',
      desc:
        locale === 'vi'
          ? 'Chuyển đổi nhanh song ngữ VI / EN'
          : 'Toggle Vietnamese / English chambers view',
    },
    {
      keys: '? / Esc',
      desc:
        locale === 'vi'
          ? 'Mở hoặc đóng bảng phím tắt Legal Studio'
          : 'Open or dismiss Legal Studio hotkey legend',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={locale === 'vi' ? 'Phím tắt Veritas Chambers' : 'Veritas Chambers Keyboard Shortcuts'}
      data-testid="studio-shortcut-legend"
      className="no-print fixed right-4 bottom-4 z-50 w-[min(92vw,375px)] rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)]/95 p-4 text-[var(--ink-primary)] shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <div>
          <div className="font-mono-legal text-[10px] font-semibold tracking-[0.16em] uppercase text-[#b88940]">
            VIP PRO CHAMBERS · HOTKEYS
          </div>
          <div className="font-editorial text-base font-bold">
            {locale === 'vi' ? 'Phím Tắt Phòng Luật 3D' : 'Legal Studio Shortcuts'}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={locale === 'vi' ? 'Đóng bảng phím tắt' : 'Close keyboard shortcuts'}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] transition-colors hover:border-[#b88940] hover:text-[#b88940]"
        >
          <XIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li
            key={item.keys}
            className="flex items-start justify-between gap-3 text-xs leading-snug"
          >
            <kbd className="shrink-0 rounded-sm border border-[var(--border-brass)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono-legal text-[10px] font-semibold text-[#b88940]">
              {item.keys}
            </kbd>
            <span className="text-right text-[var(--ink-secondary)]">{item.desc}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
