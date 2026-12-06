import { useState, type ReactNode } from 'react';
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
  onJumpSection: (sectionId: string) => void;
  onToggleShortcuts?: () => void;
  docsTriggerSlot?: ReactNode;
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
  onJumpSection,
  onToggleShortcuts,
  docsTriggerSlot,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'top', label: locale === 'vi' ? 'Phòng 3D' : '3D Chambers' },
    { id: 'closing-rfc-brief', label: locale === 'vi' ? 'Hồ Sơ RFC' : 'Closing RFC' },
    { id: 'contract-studio', label: locale === 'vi' ? 'Hợp Đồng' : 'Contracts' },
    { id: 'redline-studio', label: locale === 'vi' ? 'Đối Chiếu' : 'Redline' },
    { id: 'cap-table-studio', label: locale === 'vi' ? 'Cổ Phần' : 'Cap-Table' },
    { id: 'consultation', label: locale === 'vi' ? 'Đặt Lịch' : 'Consult' },
  ];

  // Rule 11: Crisp opaque architectural parchment / evening navy surface over WebGL2.
  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border-brass)] bg-[var(--bg-canvas)]">
      <div className="mx-auto flex h-[52px] max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-4">
        {/* Brand Crest & Wordmark */}
        <button
          type="button"
          onClick={() => onJumpSection('top')}
          className="flex shrink-0 items-center gap-2 text-left cursor-pointer"
        >
          <VeritasCrestIcon className="h-7 w-7 shrink-0 text-[#9a7238]" />
          <div className="leading-none">
            <div className="font-editorial text-lg font-bold tracking-[0.14em] text-[var(--ink-primary)]">
              VERITAS
            </div>
            <div className="hidden text-[9px] font-mono-legal uppercase tracking-[0.12em] text-[var(--ink-muted)] xl:block">
              {locale === 'vi' ? 'Phòng Đàm Phán M&A Tư Nhân' : 'Private M&A Chambers'}
            </div>
          </div>
        </button>

        {/* Desktop Compact Nav */}
        <nav className="hidden lg:flex items-center gap-3 xl:gap-4" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onJumpSection(item.id)}
              className="whitespace-nowrap font-mono-legal text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ink-secondary)] transition-colors hover:text-[#9a7238] cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right Utility Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Locale Switcher EN / VI */}
          <div
            className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 font-mono-legal text-[10px]"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              data-testid="locale-en-btn"
              onClick={() => onLocaleChange('en')}
              className={`rounded-sm px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                locale === 'en'
                  ? 'bg-[#9a7238] text-[#f8f5ee]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              data-testid="locale-vi-btn"
              onClick={() => onLocaleChange('vi')}
              className={`rounded-sm px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                locale === 'vi'
                  ? 'bg-[#9a7238] text-[#f8f5ee]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              VI
            </button>
          </div>

          {/* Currency Switcher USD / VND */}
          <div
            className="hidden sm:inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 font-mono-legal text-[10px]"
            role="group"
            aria-label="Currency switcher"
          >
            <button
              type="button"
              onClick={() => onCurrencyChange('USD')}
              className={`rounded-sm px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                currency === 'USD'
                  ? 'bg-[#1e3a5f] text-[#f8f5ee]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              USD
            </button>
            <button
              type="button"
              onClick={() => onCurrencyChange('VND')}
              className={`rounded-sm px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                currency === 'VND'
                  ? 'bg-[#1e3a5f] text-[#f8f5ee]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              VND
            </button>
          </div>

          {/* Shortcuts Legend (?) */}
          {onToggleShortcuts && (
            <button
              type="button"
              data-testid="shortcut-legend-trigger"
              onClick={onToggleShortcuts}
              aria-label={locale === 'vi' ? 'Phím tắt (?)' : 'Shortcuts (?)'}
              className="hidden md:inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono-legal text-xs font-bold text-[#9a7238] transition-colors hover:border-[#9a7238] cursor-pointer"
            >
              ?
            </button>
          )}

          {/* Daylight Chambers / Evening Salon Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Daylight mode' : 'Evening mode'}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition-colors hover:border-[#9a7238] hover:text-[#9a7238] cursor-pointer"
          >
            {theme === 'dark' ? <SunIcon className="h-3.5 w-3.5" /> : <MoonIcon className="h-3.5 w-3.5" />}
          </button>

          {/* Project Docs & Engineering Dossier Drawer Trigger */}
          {docsTriggerSlot}

          {/* Saved Drafts Archive Button */}
          <button
            type="button"
            onClick={onOpenVault}
            data-testid="open-drafts-btn"
            className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] px-2 text-[11px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[#9a7238] cursor-pointer"
          >
            <BookmarkIcon className="h-3.5 w-3.5 shrink-0 text-[#9a7238]" />
            <span className="hidden md:inline">
              {locale === 'vi' ? 'Bản Nháp' : 'Drafts'}
            </span>
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-[#9a7238]/20 px-1 font-mono-legal text-[10px] font-semibold text-[#9a7238]">
              {savedCount}
            </span>
          </button>

          {/* Mobile Nav Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex lg:hidden h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] cursor-pointer"
          >
            {mobileMenuOpen ? <XIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-3">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onJumpSection(item.id);
                }}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-left font-mono-legal text-xs font-medium text-[var(--ink-primary)]"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
