import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import overviewDoc from '../../docs/01-project-overview.md?raw';
import userGuideDoc from '../../docs/02-user-guide.md?raw';
import techArchDoc from '../../docs/03-tech-architecture.md?raw';
import skillsDoc from '../../docs/04-engineering-skills.md?raw';
import type { Locale } from '../types/legal';

export interface ProjectDocEntry {
  readonly id: string;
  readonly code: string;
  readonly filePath: string;
  readonly tabVi: string;
  readonly tabEn: string;
  readonly titleVi: string;
  readonly titleEn: string;
  readonly content: string;
}

export const PROJECT_DOCS_CATALOG: readonly ProjectDocEntry[] = [
  {
    id: 'overview',
    code: '01',
    filePath: 'docs/01-project-overview.md',
    tabVi: '01 Tổng Quan',
    tabEn: '01 Overview',
    titleVi: 'Tổng Quan Dự Án & Bối Cảnh Pháp Lý',
    titleEn: 'Project Overview & Domain Context',
    content: overviewDoc,
  },
  {
    id: 'user-guide',
    code: '02',
    filePath: 'docs/02-user-guide.md',
    tabVi: '02 Hướng Dẫn',
    tabEn: '02 User Guide',
    titleVi: 'Hướng Dẫn Sử Dụng & Phòng Luật Sống 3D',
    titleEn: 'User Guide & Living Chambers 3D',
    content: userGuideDoc,
  },
  {
    id: 'tech-architecture',
    code: '03',
    filePath: 'docs/03-tech-architecture.md',
    tabVi: '03 Công Nghệ',
    tabEn: '03 Tech Stack',
    titleVi: 'Công Nghệ Bên Trong & Kiến Trúc 60 FPS',
    titleEn: 'Tech Stack, Shaders & 60 FPS Architecture',
    content: techArchDoc,
  },
  {
    id: 'engineering-skills',
    code: '04',
    filePath: 'docs/04-engineering-skills.md',
    tabVi: '04 Kỹ Năng',
    tabEn: '04 Skills',
    titleVi: 'Ma Trận Kỹ Năng Solution Architect',
    titleEn: 'Engineering & Solution Architect Skills',
    content: skillsDoc,
  },
] as const;

export interface MarkdownListItem {
  readonly text: string;
  readonly subItems: readonly string[];
}

export type MarkdownBlock =
  | { readonly kind: 'heading'; readonly level: 1 | 2 | 3 | 4; readonly text: string; readonly id: string }
  | { readonly kind: 'hr' }
  | { readonly kind: 'code'; readonly lang: string; readonly code: string }
  | { readonly kind: 'blockquote'; readonly lines: readonly string[] }
  | { readonly kind: 'table'; readonly headers: readonly string[]; readonly rows: readonly (readonly string[])[] }
  | { readonly kind: 'ul'; readonly items: readonly MarkdownListItem[] }
  | { readonly kind: 'ol'; readonly items: readonly MarkdownListItem[] }
  | { readonly kind: 'paragraph'; readonly text: string };

export interface TocHeading {
  readonly id: string;
  readonly text: string;
  readonly level: 2 | 3;
}

function slugifyHeading(text: string, index: number): string {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `doc-sec-${index}-${base || 'section'}`;
}

function splitTableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableCells(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const clean = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const lines = clean.split('\n');
  const blocks: MarkdownBlock[] = [];
  let headingCounter = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ kind: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: 'hr' });
      i += 1;
      continue;
    }

    // Heading (# .. ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      const text = headingMatch[2].trim();
      headingCounter += 1;
      blocks.push({
        kind: 'heading',
        level,
        text,
        id: slugifyHeading(text, headingCounter),
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const q = lines[i].trim().replace(/^>\s?/, '');
        quoteLines.push(q);
        i += 1;
      }
      blocks.push({ kind: 'blockquote', lines: quoteLines });
      continue;
    }

    // Pipe Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableCells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableCells(lines[i]));
        i += 1;
      }
      blocks.push({ kind: 'table', headers, rows });
      continue;
    }

    // Unordered list (supports indented sub-bullets)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: Array<{ text: string; subItems: string[] }> = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (!curTrim) break;
        const subMatch = /^\s{2,}[-*]\s+(.+)$/.exec(cur);
        if (subMatch && items.length > 0) {
          items[items.length - 1].subItems.push(subMatch[1].trim());
          i += 1;
          continue;
        }
        const topMatch = /^[-*]\s+(.+)$/.exec(curTrim);
        if (topMatch && !/^\s{2,}/.test(cur)) {
          items.push({ text: topMatch[1].trim(), subItems: [] });
          i += 1;
          continue;
        }
        break;
      }
      blocks.push({ kind: 'ul', items });
      continue;
    }

    // Ordered list (supports indented sub-bullets)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: Array<{ text: string; subItems: string[] }> = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (!curTrim) break;
        const subMatch = /^\s{2,}[-*]\s+(.+)$/.exec(cur);
        if (subMatch && items.length > 0) {
          items[items.length - 1].subItems.push(subMatch[1].trim());
          i += 1;
          continue;
        }
        const numMatch = /^\d+\.\s+(.+)$/.exec(curTrim);
        if (numMatch && !/^\s{2,}/.test(cur)) {
          items.push({ text: numMatch[1].trim(), subItems: [] });
          i += 1;
          continue;
        }
        break;
      }
      blocks.push({ kind: 'ol', items });
      continue;
    }

    // Paragraph (coalesce plain lines until blank or next block token)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const nextTrim = lines[i].trim();
      if (
        !nextTrim ||
        nextTrim.startsWith('```') ||
        nextTrim.startsWith('#') ||
        nextTrim.startsWith('>') ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(nextTrim) ||
        /^[-*]\s+/.test(nextTrim) ||
        /^\d+\.\s+/.test(nextTrim) ||
        (nextTrim.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(nextTrim);
      i += 1;
    }
    blocks.push({ kind: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

export function extractTocHeadings(blocks: readonly MarkdownBlock[]): TocHeading[] {
  const out: TocHeading[] = [];
  for (const b of blocks) {
    if (b.kind === 'heading' && b.level === 2) {
      out.push({ id: b.id, text: b.text, level: 2 });
    }
  }
  return out;
}

function isSafeMarkdownHref(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('#')
  );
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let tokenIdx = 0;

  let match = tokenRe.exec(text);
  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    const k = `${keyPrefix}-${tokenIdx}`;
    tokenIdx += 1;

    if (raw.startsWith('`') && raw.endsWith('`')) {
      nodes.push(
        <code
          key={k}
          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono-legal text-[11px] font-medium text-[#9a7238] dark:text-[#e8c468]"
        >
          {raw.slice(1, -1)}
        </code>,
      );
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      nodes.push(
        <strong key={k} className="font-semibold text-[var(--ink-primary)]">
          {renderInlineMarkdown(raw.slice(2, -2), `${k}-b`)}
        </strong>,
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      nodes.push(
        <em key={k} className="italic text-[var(--ink-secondary)]">
          {renderInlineMarkdown(raw.slice(1, -1), `${k}-i`)}
        </em>,
      );
    } else if (raw.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(raw);
      if (linkMatch && isSafeMarkdownHref(linkMatch[2])) {
        const href = linkMatch[2].trim();
        const isExternal = href.startsWith('https://') || href.startsWith('http://');
        nodes.push(
          <a
            key={k}
            href={href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="font-medium text-[#9a7238] underline decoration-[#9a7238]/50 underline-offset-2 hover:text-[#1e3a5f] dark:text-[#e8c468]"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(raw);
      }
    } else {
      nodes.push(raw);
    }

    lastIndex = match.index + raw.length;
    match = tokenRe.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function DocsBookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3.5 4.25A1.75 1.75 0 0 1 5.25 2.5H15.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5.25A1.75 1.75 0 0 1 3.5 15.75V4.25Z" />
      <path d="M6.5 2.5v15" />
      <path d="M9.25 6.75h4.5" />
      <path d="M9.25 10h4.5" />
      <path d="M9.25 13.25h3" />
    </svg>
  );
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="7" y="7" width="9.5" height="9.5" rx="1.5" />
      <path d="M13 7V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13H7" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 5l10 10" />
      <path d="M15 5L5 15" />
    </svg>
  );
}

export interface ProjectDocsDrawerProps {
  locale: Locale;
  open?: boolean;
  onClose?: () => void;
}

export default function ProjectDocsDrawer({
  locale,
  open: controlledOpen,
  onClose,
}: ProjectDocsDrawerProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const closeDrawer = useCallback(() => {
    if (isControlled) {
      onClose?.();
    } else {
      setInternalOpen(false);
    }
  }, [isControlled, onClose]);

  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const prevOpenRef = useRef(false);
  const scrollPaneRef = useRef<HTMLDivElement | null>(null);

  const activeDoc = PROJECT_DOCS_CATALOG[activeTabIdx] ?? PROJECT_DOCS_CATALOG[0];

  const parsedBlocks = useMemo(
    () => parseMarkdownBlocks(activeDoc.content),
    [activeDoc.content],
  );
  const tocHeadings = useMemo(() => extractTocHeadings(parsedBlocks), [parsedBlocks]);

  const docStats = useMemo(() => {
    const clean = activeDoc.content.replace(/^\uFEFF/, '');
    const lineCount = clean.split('\n').length;
    const byteCount = new TextEncoder().encode(clean).length;
    return { lineCount, byteCount };
  }, [activeDoc.content]);

  // Pause background WebGL2 stage while reading docs -> 0% GPU burn!
  useEffect(() => {
    if (isControlled) return;
    if (prevOpenRef.current === open) return;
    prevOpenRef.current = open;
    window.dispatchEvent(
      new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: open } }),
    );
  }, [open, isControlled]);

  useEffect(() => {
    return () => {
      if (!isControlled && prevOpenRef.current) {
        window.dispatchEvent(
          new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: false } }),
        );
      }
    };
  }, [isControlled]);

  // Escape key closes drawer cleanly
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, closeDrawer]);

  // Reset scroll pane to top when switching documents
  useEffect(() => {
    if (scrollPaneRef.current) {
      scrollPaneRef.current.scrollTop = 0;
    }
  }, [activeTabIdx, open]);

  const handleCopyMarkdown = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(activeDoc.content);
      setCopiedId(activeDoc.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === activeDoc.id ? null : cur));
      }, 2000);
    } catch {
      setCopiedId(null);
    }
  }, [activeDoc.content, activeDoc.id]);

  const handleJumpHeading = useCallback((headingId: string) => {
    const pane = scrollPaneRef.current;
    if (!pane) return;
    const target = pane.querySelector<HTMLElement>(`[data-doc-heading="${headingId}"]`);
    target?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, []);

  const modalPortal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#090e18]/72 p-2.5 sm:p-5"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeDrawer();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={
                locale === 'vi'
                  ? 'Hồ sơ Tài liệu Dự án Veritas Legal Chambers'
                  : 'Veritas Legal Chambers Documentation Dossier'
              }
              data-testid="project-docs-drawer"
              className="flex h-[min(90vh,840px)] w-full max-w-[1080px] flex-col overflow-hidden rounded-lg border border-[var(--border-brass)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xl"
            >
              {/* Top Dossier Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <div className="font-mono-legal text-[10px] font-bold uppercase tracking-[0.14em] text-[#9a7238]">
                    VERITAS CHAMBERS // ENGINEERING DOSSIER (v4.0.0)
                  </div>
                  <h2 className="font-editorial truncate text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                    {locale === 'vi' ? activeDoc.titleVi : activeDoc.titleEn}
                  </h2>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="inline-flex h-8 items-center gap-1.5 rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] px-2.5 font-mono-legal text-[11px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[#9a7238] hover:text-[#9a7238] cursor-pointer"
                  >
                    <CopyIcon className="h-3.5 w-3.5 shrink-0 text-[#9a7238]" />
                    <span>
                      {copiedId === activeDoc.id
                        ? locale === 'vi'
                          ? 'Đã Sao Chép'
                          : 'Copied .md'
                        : locale === 'vi'
                        ? 'Chép Markdown'
                        : 'Copy Markdown'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={closeDrawer}
                    aria-label={locale === 'vi' ? 'Đóng trình đọc tài liệu' : 'Close documentation reader'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition-colors hover:border-[#9a7238] hover:text-[#9a7238] cursor-pointer"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 4 Standalone Document Tabs */}
              <div
                role="tablist"
                aria-label={locale === 'vi' ? '4 tài liệu dự án' : '4 standalone project documents'}
                className="grid grid-cols-2 gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-4 py-2 sm:grid-cols-4 sm:px-5"
              >
                {PROJECT_DOCS_CATALOG.map((doc, idx) => {
                  const isActive = idx === activeTabIdx;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`project-docs-tab-${idx}`}
                      onClick={() => setActiveTabIdx(idx)}
                      className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left font-mono-legal text-[11px] font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#1e3a5f] bg-[#1e3a5f] text-[#f8f5ee] shadow-xs'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#9a7238]'
                      }`}
                    >
                      <span className="truncate">{locale === 'vi' ? doc.tabVi : doc.tabEn}</span>
                      <span
                        className={`shrink-0 text-[9px] font-bold ${
                          isActive ? 'text-[#f3cf7a]' : 'text-[#9a7238]'
                        }`}
                      >
                        MD
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Body: Left Section Jump Rail + Right Scrollable Markdown Pane */}
              <div className="flex min-h-0 flex-1 overflow-hidden">
                <aside
                  aria-label={locale === 'vi' ? 'Mục lục tài liệu' : 'Document sections'}
                  className="scroll-contain hidden w-60 shrink-0 flex-col gap-3 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-3.5 md:flex"
                >
                  <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-surface)] p-2.5 font-mono-legal text-[10px]">
                    <div className="font-bold uppercase tracking-[0.1em] text-[#9a7238]">
                      {activeDoc.filePath}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[var(--ink-secondary)]">
                      <span>{docStats.lineCount} lines</span>
                      <span>{(docStats.byteCount / 1024).toFixed(1)} kB</span>
                    </div>
                    <div className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-[9px] text-[#15803d] dark:text-[#4ade80]">
                      Pure React JSX · Zero innerHTML
                    </div>
                  </div>

                  <div>
                    <div className="px-1 font-mono-legal text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                      {locale === 'vi' ? 'Mục Lục Nhanh' : 'Quick Section Jump'}
                    </div>
                    <nav className="mt-1.5 space-y-1">
                      {tocHeadings.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => handleJumpHeading(h.id)}
                          className="block w-full rounded px-2 py-1.5 text-left text-[11px] leading-snug text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          {h.text}
                        </button>
                      ))}
                    </nav>
                  </div>
                </aside>

                <article
                  ref={scrollPaneRef}
                  className="scroll-contain min-w-0 flex-1 overflow-y-auto bg-[var(--bg-surface)] px-4 py-5 sm:px-7 sm:py-6"
                >
                  <div className="mx-auto max-w-[760px] space-y-4">
                    {parsedBlocks.map((block, bIdx) => {
                      const bKey = `${activeDoc.id}-b-${bIdx}`;
                      switch (block.kind) {
                        case 'heading': {
                          if (block.level === 1) {
                            return (
                              <h1
                                key={bKey}
                                data-doc-heading={block.id}
                                className="font-editorial border-b border-[var(--border-brass)] pb-2.5 text-2xl font-bold leading-snug text-[var(--ink-primary)] sm:text-[26px]"
                              >
                                {renderInlineMarkdown(block.text, bKey)}
                              </h1>
                            );
                          }
                          if (block.level === 2) {
                            return (
                              <h2
                                key={bKey}
                                data-doc-heading={block.id}
                                className="font-editorial mt-6 border-b border-[var(--border-subtle)] pb-1.5 text-lg font-bold text-[var(--ink-primary)] sm:text-xl"
                              >
                                {renderInlineMarkdown(block.text, bKey)}
                              </h2>
                            );
                          }
                          if (block.level === 3) {
                            return (
                              <h3
                                key={bKey}
                                data-doc-heading={block.id}
                                className="mt-4 font-mono-legal text-xs font-bold uppercase tracking-[0.08em] text-[#9a7238]"
                              >
                                {renderInlineMarkdown(block.text, bKey)}
                              </h3>
                            );
                          }
                          return (
                            <h4
                              key={bKey}
                              data-doc-heading={block.id}
                              className="mt-3 text-sm font-bold text-[var(--ink-primary)]"
                            >
                              {renderInlineMarkdown(block.text, bKey)}
                            </h4>
                          );
                        }
                        case 'hr':
                          return (
                            <hr
                              key={bKey}
                              className="my-4 border-t border-[var(--border-subtle)]"
                            />
                          );
                        case 'blockquote':
                          return (
                            <blockquote
                              key={bKey}
                              className="space-y-1.5 rounded-r border-l-3 border-[#9a7238] bg-[var(--bg-elevated)]/70 px-4 py-3 text-xs leading-relaxed text-[var(--ink-secondary)]"
                            >
                              {block.lines.map((ql, qIdx) =>
                                ql.trim() ? (
                                  <p key={`${bKey}-q-${qIdx}`}>
                                    {renderInlineMarkdown(ql, `${bKey}-q-${qIdx}`)}
                                  </p>
                                ) : null,
                              )}
                            </blockquote>
                          );
                        case 'code':
                          return (
                            <div
                              key={bKey}
                              className="overflow-hidden rounded-md border border-[#9a7238]/35 bg-[#0e1524] text-[#e5ebf5]"
                            >
                              {block.lang && (
                                <div className="border-b border-[#c89b3c]/25 bg-[#152036] px-3 py-1 font-mono-legal text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e8c468]">
                                  {block.lang}
                                </div>
                              )}
                              <pre className="overflow-x-auto p-3.5 font-mono-legal text-[11px] leading-relaxed">
                                <code>{block.code}</code>
                              </pre>
                            </div>
                          );
                        case 'table':
                          return (
                            <div
                              key={bKey}
                              className="overflow-x-auto rounded-md border border-[var(--border-subtle)]"
                            >
                              <table className="w-full border-collapse text-left text-xs">
                                <thead>
                                  <tr className="border-b border-[var(--border-brass)] bg-[var(--bg-elevated)]">
                                    {block.headers.map((head, hIdx) => (
                                      <th
                                        key={`${bKey}-th-${hIdx}`}
                                        className="px-3 py-2 font-mono-legal text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--ink-primary)]"
                                      >
                                        {renderInlineMarkdown(head, `${bKey}-th-${hIdx}`)}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border-subtle)]">
                                  {block.rows.map((row, rIdx) => (
                                    <tr
                                      key={`${bKey}-tr-${rIdx}`}
                                      className="odd:bg-[var(--bg-surface)] even:bg-[var(--bg-canvas)]/60"
                                    >
                                      {row.map((cell, cIdx) => (
                                        <td
                                          key={`${bKey}-td-${rIdx}-${cIdx}`}
                                          className="px-3 py-2 align-top leading-relaxed text-[var(--ink-secondary)]"
                                        >
                                          {renderInlineMarkdown(
                                            cell,
                                            `${bKey}-td-${rIdx}-${cIdx}`,
                                          )}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          );
                        case 'ul':
                          return (
                            <ul
                              key={bKey}
                              className="list-disc space-y-2 pl-5 text-[13px] leading-relaxed text-[var(--ink-secondary)]"
                            >
                              {block.items.map((item, liIdx) => (
                                <li key={`${bKey}-li-${liIdx}`}>
                                  <span>
                                    {renderInlineMarkdown(item.text, `${bKey}-li-${liIdx}`)}
                                  </span>
                                  {item.subItems.length > 0 && (
                                    <ul className="mt-1.5 list-circle space-y-1 pl-4 text-xs text-[var(--ink-secondary)]">
                                      {item.subItems.map((sub, sIdx) => (
                                        <li key={`${bKey}-li-${liIdx}-s-${sIdx}`}>
                                          {renderInlineMarkdown(
                                            sub,
                                            `${bKey}-li-${liIdx}-s-${sIdx}`,
                                          )}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </li>
                              ))}
                            </ul>
                          );
                        case 'ol':
                          return (
                            <ol
                              key={bKey}
                              className="list-decimal space-y-2 pl-5 text-[13px] leading-relaxed text-[var(--ink-secondary)]"
                            >
                              {block.items.map((item, liIdx) => (
                                <li key={`${bKey}-ol-${liIdx}`}>
                                  <span>
                                    {renderInlineMarkdown(item.text, `${bKey}-ol-${liIdx}`)}
                                  </span>
                                  {item.subItems.length > 0 && (
                                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--ink-secondary)]">
                                      {item.subItems.map((sub, sIdx) => (
                                        <li key={`${bKey}-ol-${liIdx}-s-${sIdx}`}>
                                          {renderInlineMarkdown(
                                            sub,
                                            `${bKey}-ol-${liIdx}-s-${sIdx}`,
                                          )}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </li>
                              ))}
                            </ol>
                          );
                        case 'paragraph':
                          return (
                            <p
                              key={bKey}
                              className="text-[13px] leading-relaxed text-[var(--ink-secondary)]"
                            >
                              {renderInlineMarkdown(block.text, bKey)}
                            </p>
                          );
                      }
                    })}
                  </div>
                </article>
              </div>

              {/* Footer Status & Prev/Next Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 sm:px-5">
                <div className="flex items-center gap-2 font-mono-legal text-[10px] text-[var(--ink-muted)]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#16a34a]" />
                  <span>
                    {locale === 'vi'
                      ? 'WebGL nền đã tạm dừng (0% GPU) · Esc để đóng'
                      : 'Background WebGL Paused (0% GPU) · Press Esc to close'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeTabIdx === 0}
                    onClick={() => setActiveTabIdx((idx) => Math.max(0, idx - 1))}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono-legal text-[10px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[#9a7238] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    {locale === 'vi' ? 'Trước' : 'Prev'}
                  </button>
                  <button
                    type="button"
                    disabled={activeTabIdx === PROJECT_DOCS_CATALOG.length - 1}
                    onClick={() =>
                      setActiveTabIdx((idx) =>
                        Math.min(PROJECT_DOCS_CATALOG.length - 1, idx + 1),
                      )
                    }
                    className="rounded border border-[var(--border-brass)] bg-[#1e3a5f] px-2.5 py-1 font-mono-legal text-[10px] font-semibold text-[#f8f5ee] transition-colors hover:bg-[#9a7238] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    {locale === 'vi' ? 'Tiếp Theo' : 'Next'}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  if (isControlled) {
    return modalPortal;
  }

  return (
    <>
      <button
        type="button"
        data-testid="project-docs-launcher"
        onClick={() => setInternalOpen(true)}
        aria-label={
          locale === 'vi'
            ? 'Mở Tài Liệu Dự Án & Kiến Trúc Kỹ Thuật'
            : 'Open Project Docs & Tech Architecture'
        }
        className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[#9a7238] bg-[#1e3a5f] px-1.5 font-mono-legal text-[10px] font-semibold text-[#f8f5ee] transition-colors hover:bg-[#9a7238] md:px-2.5 md:text-[11px] cursor-pointer"
      >
        <DocsBookIcon className="h-3.5 w-3.5 shrink-0 text-[#f3cf7a]" />
        <span className="md:hidden">Docs</span>
        <span className="hidden md:inline">
          {locale === 'vi' ? 'Tài Liệu' : 'Docs & Tech'}
        </span>
      </button>
      {modalPortal}
    </>
  );
}
