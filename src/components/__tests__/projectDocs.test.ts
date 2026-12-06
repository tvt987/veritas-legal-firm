import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  extractTocHeadings,
  parseMarkdownBlocks,
  PROJECT_DOCS_CATALOG,
} from '../ProjectDocsDrawer';

const FORBIDDEN_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const FORBIDDEN_HTML_INJECTION_RE =
  /<script\b|<iframe\b|<object\b|<embed\b|onerror\s*=|onload\s*=|javascript:/i;

describe('Wave 18 Veritas Legal Chambers Documentation Dossier & Pure JSX Reader', () => {
  it('loads all 4 standalone markdown files non-empty and matches disk files 1:1', () => {
    expect(PROJECT_DOCS_CATALOG).toHaveLength(4);

    const expectedPaths = [
      'docs/01-project-overview.md',
      'docs/02-user-guide.md',
      'docs/03-tech-architecture.md',
      'docs/04-engineering-skills.md',
    ];

    PROJECT_DOCS_CATALOG.forEach((doc, idx) => {
      expect(doc.filePath).toBe(expectedPaths[idx]);
      expect(doc.content.trim().length).toBeGreaterThan(3500);

      const diskContent = readFileSync(
        new URL(`../../../${doc.filePath}`, import.meta.url),
        'utf-8',
      );
      expect(doc.content).toBe(diskContent);
    });
  });

  it('contains grounded bilingual domain content across overview, living chambers guide, tech stack, and skills', () => {
    const [overview, guide, arch, skills] = PROJECT_DOCS_CATALOG.map((d) => d.content);

    // 01 Overview
    expect(overview).toContain('Veritas Legal Chambers');
    expect(overview).toContain('fiveVesselWaterfallEngine.ts');
    expect(overview).toContain('Decree 13');
    expect(overview).toContain('Luật Sư Trưởng');

    // 02 User Guide (Living Chambers 4 phases + core workflows)
    expect(guide).toContain('Brief Review');
    expect(guide).toContain('Clause Audit');
    expect(guide).toContain('Arbitration');
    expect(guide).toContain('Final Award');
    expect(guide).toContain('NVCA');
    expect(guide).toContain('Decree 13');
    expect(guide).toContain('VietQR');

    // 03 Tech Architecture
    expect(arch).toContain('19.0.0');
    expect(arch).toContain('0.187.0');
    expect(arch).toContain('LiquidGoldWaterfallGLSL');
    expect(arch).toContain('CarraraMarbleVesselGLSL');
    expect(arch).toContain('BronzeCrownAnisotropicGLSL');
    expect(arch).toContain('SectionCutawayGLSL');
    expect(arch).toContain('0 PointLights');
    expect(arch).toContain('Content-Security-Policy');
    expect(arch).toContain('SwiftShader');

    // 04 Engineering Skills
    expect(skills).toContain('Solution Architect');
    expect(skills).toContain('golden_vectors.json');
    expect(skills).toContain('Idempotency-Key');
    expect(skills).toContain('Largest-Remainder');
  });

  it('contains zero UI emojis, zero dingbats, and zero raw HTML injection tags in docs and drawer code', () => {
    for (const doc of PROJECT_DOCS_CATALOG) {
      expect(FORBIDDEN_EMOJI_RE.test(doc.content), `${doc.filePath} emoji check`).toBe(false);
      expect(FORBIDDEN_HTML_INJECTION_RE.test(doc.content), `${doc.filePath} HTML injection check`).toBe(
        false,
      );
      expect(FORBIDDEN_EMOJI_RE.test(doc.tabVi)).toBe(false);
      expect(FORBIDDEN_EMOJI_RE.test(doc.tabEn)).toBe(false);
      expect(FORBIDDEN_EMOJI_RE.test(doc.titleVi)).toBe(false);
      expect(FORBIDDEN_EMOJI_RE.test(doc.titleEn)).toBe(false);
    }

    const drawerSource = readFileSync(
      new URL('../ProjectDocsDrawer.tsx', import.meta.url),
      'utf-8',
    );
    expect(FORBIDDEN_EMOJI_RE.test(drawerSource)).toBe(false);
    expect(drawerSource.includes('dangerouslySetInnerHTML')).toBe(false);
    expect(/\.\s*innerHTML\b/.test(drawerSource)).toBe(false);
    expect(/\beval\s*\(/.test(drawerSource)).toBe(false);
    expect(drawerSource.includes('tvt:pause-bg-webgl')).toBe(true);
    expect(drawerSource.includes('project-docs-launcher')).toBe(true);
    expect(drawerSource.includes('project-docs-drawer')).toBe(true);
  });

  it('parses headings, tables, code blocks, lists, and TOC sections deterministically', () => {
    for (const doc of PROJECT_DOCS_CATALOG) {
      const blocks = parseMarkdownBlocks(doc.content);
      const toc = extractTocHeadings(blocks);

      expect(blocks.some((b) => b.kind === 'heading' && b.level === 1), doc.filePath).toBe(true);
      expect(toc.length, `${doc.filePath} H2 count`).toBeGreaterThanOrEqual(4);
      expect(blocks.some((b) => b.kind === 'table'), `${doc.filePath} table check`).toBe(true);
    }

    const archBlocks = parseMarkdownBlocks(PROJECT_DOCS_CATALOG[2].content);
    expect(archBlocks.some((b) => b.kind === 'code')).toBe(true);
  });
});
