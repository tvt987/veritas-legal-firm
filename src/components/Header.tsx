import { useState } from 'react';
import type { Currency, Locale, ThemeMode } from '../types/legal';
import {
  BookmarkIcon,
  MenuIcon,
  MoonIcon,
  SunIcon,
  VeritasCrestIcon,
  XIcon,
} from './Icons';

interface HeaderProps {
  locale: Locale;
  onLocaleChange: (next: Locale) => void;
  currency: Currency;
  onCurrencyChange: (next: Currency) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  savedCount: number;
  onOpenVault: () => void;
  onToggleShortcuts?: () => void;
}

export function Header({
  locale,
  onLocaleChange,
  currency,
  onCurrencyChange,
  theme,
  onToggleTheme,
  savedCount,
  onOpenVault,
  onToggleShortcuts,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: '#contract-studio', label: locale === 'vi' ? 'Hợp Đồng' : 'Contracts' },
    { href: '#redline-studio', label: locale === 'vi' ? 'Redline' : 'Redline' },
    { href: '#cap-table-studio', label: locale === 'vi' ? 'Cap-Table' : 'Cap-Table' },
    { href: '#practice-retainer', label: locale === 'vi' ? 'Lĩnh Vực' : 'Practice' },
    { href: '#partners', label: locale === 'vi' ? 'Luật Sư' : 'Partners' },
    { href: '#consultation', label: locale === 'vi' ? 'Tư Vấn' : 'Consult' },
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand Monogram & Wordmark */}
        <a href="#top" className="flex shrink-0 items-center gap-2.5 group">
          <VeritasCrestIcon className="h-9 w-9 shrink-0 text-[#b88940] transition-transform duration-300 group-hover:scale-105" />
          <div className="leading-none">
            <div className="font-editorial text-xl font-bold tracking-[0.16em] text-[var(--ink-primary)] whitespace-nowrap">
              VERITAS
            </div>
            <div className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.16em] text-[var(--ink-muted)] hidden 2xl:block whitespace-nowrap">
              {locale === 'vi' ? 'Luật Doanh Nghiệp & Hợp Đồng' : 'Corporate Law & Contract Studio'}
            </div>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-5" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--ink-secondary)] transition-colors hover:text-[#b88940]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Utility Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Locale VI/EN */}
          <div
            className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[11px] font-mono-legal"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => onLocaleChange('vi')}
              className={`rounded-sm px-2 py-1 font-medium transition-colors cursor-pointer ${
                locale === 'vi'
                  ? 'bg-[#b88940] text-[#0c0d10]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => onLocaleChange('en')}
              className={`rounded-sm px-2 py-1 font-medium transition-colors cursor-pointer ${
                locale === 'en'
                  ? 'bg-[#b88940] text-[#0c0d10]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              EN
            </button>
          </div>

          {/* Currency VND/USD */}
          <div
            className="hidden sm:inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[11px] font-mono-legal"
            role="group"
            aria-label="Currency switcher"
          >
            <button
              type="button"
              onClick={() => onCurrencyChange('VND')}
              className={`rounded-sm px-2 py-1 font-medium transition-colors cursor-pointer ${
                currency === 'VND'
                  ? 'bg-[#1e3a5f] text-[#f8f6f1]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              VNĐ
            </button>
            <button
              type="button"
              onClick={() => onCurrencyChange('USD')}
              className={`rounded-sm px-2 py-1 font-medium transition-colors cursor-pointer ${
                currency === 'USD'
                  ? 'bg-[#1e3a5f] text-[#f8f6f1]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              USD
            </button>
          </div>

          {/* Keyboard Shortcuts Legend Pill */}
          {onToggleShortcuts && (
            <button
              type="button"
              data-testid="shortcut-legend-trigger"
              onClick={onToggleShortcuts}
              aria-label={locale === 'vi' ? 'Phím tắt Chambers (?)' : 'Chambers keyboard shortcuts (?)'}
              title={locale === 'vi' ? 'Phím tắt Studio (?)' : 'Studio shortcuts (?)'}
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono-legal text-xs font-bold text-[#b88940] transition-colors hover:border-[#b88940] cursor-pointer"
            >
              ?
            </button>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to archival light mode' : 'Switch to obsidian dark mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition-colors hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
          >
            {theme === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>

          {/* Saved Drafts Vault Button */}
          <button
            type="button"
            onClick={onOpenVault}
            data-testid="open-vault-btn"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[#b88940] hover:text-[#b88940] cursor-pointer"
          >
            <BookmarkIcon className="h-3.5 w-3.5 shrink-0 text-[#b88940]" />
            <span className="hidden md:inline">
              {locale === 'vi' ? 'Bản Lưu' : 'Vault'}
            </span>
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-[#b88940]/20 px-1 font-mono-legal text-[10px] font-semibold text-[#b88940]">
              {savedCount}
            </span>
          </button>

          {/* Book Counsel CTA (Desktop) */}
          <a
            href="#consultation"
            className="hidden xl:inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded bg-[#b88940] px-3.5 text-xs font-semibold tracking-wide text-[#0c0d10] transition-colors hover:bg-[#cfa157]"
          >
            {locale === 'vi' ? 'Đặt Luật Sư' : 'Book Counsel'}
          </a>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] cursor-pointer"
          >
            {mobileMenuOpen ? <XIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-sm font-medium text-[var(--ink-primary)] hover:text-[#b88940]"
              >
                {item.label}
              </a>
            ))}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
              <span className="text-xs text-[var(--ink-muted)]">
                {locale === 'vi' ? 'Tiền tệ hiển thị' : 'Display Currency'}
              </span>
              <div className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-xs font-mono-legal">
                <button
                  type="button"
                  onClick={() => onCurrencyChange('VND')}
                  className={`rounded-sm px-2.5 py-1 cursor-pointer ${
                    currency === 'VND' ? 'bg-[#1e3a5f] text-white' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  VNĐ
                </button>
                <button
                  type="button"
                  onClick={() => onCurrencyChange('USD')}
                  className={`rounded-sm px-2.5 py-1 cursor-pointer ${
                    currency === 'USD' ? 'bg-[#1e3a5f] text-white' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  USD
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
