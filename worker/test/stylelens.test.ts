import { describe, expect, it } from 'vitest';
import {
  generateLicenseKey,
  isLikelyBot,
  isValidLicenseFormat,
  sha256Hex,
} from '../src/auth';
import { renderAccountPage, renderLandingPage } from '../src/pages';
import { readFileSync } from 'node:fs';

// 直接加载扩展端纯 JS 引擎验证核心算法（避免依赖 node:module 类型声明）
const engineCode = readFileSync(new URL('../../extension/lib/engine.js', import.meta.url), 'utf8');
const engineModule = { exports: {} as Record<string, any> };
new Function('module', 'exports', 'globalThis', engineCode)(engineModule, engineModule.exports, {});
const Engine = engineModule.exports;

describe('StyleLens engine', () => {
  it('computes accurate WCAG contrast ratios and grades', () => {
    const blackWhite = Engine.wcagContrastRatio('#000000', '#FFFFFF');
    expect(blackWhite).toBe(21);
    expect(Engine.wcagGrades(blackWhite, '16px', 400).label).toBe('AAA');

    const tealWhite = Engine.wcagContrastRatio('#FFFFFF', '#0F766E');
    expect(tealWhite).toBeGreaterThan(5.4);
    expect(Engine.wcagGrades(tealWhite, '14px', 600).passes).toBe(true);

    const lowGray = Engine.wcagContrastRatio('#9CA3AF', '#FFFFFF');
    expect(lowGray).toBeLessThan(3);
    expect(Engine.wcagGrades(lowGray, '13px', 500).passes).toBe(false);
  });

  it('converts computed CSS into Tailwind utility classes', () => {
    const tw = Engine.computedStyleToTailwind({
      display: 'flex',
      'align-items': 'center',
      gap: '8px',
      padding: '8px 16px',
      'font-size': '14px',
      'font-weight': '600',
      color: 'rgb(255, 255, 255)',
      'background-color': 'rgb(15, 118, 110)',
      'border-radius': '8px',
    });
    expect(tw).toContain('flex');
    expect(tw).toContain('items-center');
    expect(tw).toContain('gap-2');
    expect(tw).toContain('py-2');
    expect(tw).toContain('px-4');
    expect(tw).toContain('text-sm');
    expect(tw).toContain('font-semibold');
    expect(tw).toContain('text-[#FFFFFF]');
    expect(tw).toContain('bg-[#0F766E]');
    expect(tw).toContain('rounded-lg');
  });

  it('builds all 4 design token export formats', () => {
    const exports = Engine.buildDesignSystemExports({
      colors: [{ hex: '#0F766E' }, { hex: '#FAFAF8' }],
      fonts: [{ name: '"Space Grotesk", sans-serif' }],
      radii: [{ value: '8px' }],
      spacing: [{ value: '16px' }],
    });
    expect(exports.cssVars).toContain('--color-1: #0F766E;');
    expect(exports.tailwindV4).toContain('@theme {');
    expect(exports.tailwindV3).toContain('module.exports');
    const parsed = JSON.parse(exports.w3cJson);
    expect(parsed.color['color-1'].$value).toBe('#0F766E');
  });

  it('escapes RFC-4180 CSV and formats Markdown audit report', () => {
    const csv = Engine.buildContrastAuditCsv([
      {
        selector: 'a.nav',
        text: 'Hello, "world"',
        fgHex: '#9CA3AF',
        bgHex: '#FFFFFF',
        fontSize: '13px',
        ratio: 2.54,
        label: 'FAIL',
        passes: false,
      },
    ]);
    expect(csv).toContain('"Hello, ""world"""');
    expect(csv.endsWith('\r\n')).toBe(true);

    const md = Engine.buildContrastAuditMarkdown(
      [
        {
          selector: 'p.muted',
          text: 'Sample | text',
          fgHex: '#9CA3AF',
          bgHex: '#FFFFFF',
          fontSize: '13px',
          ratio: 2.54,
          label: 'FAIL',
          passes: false,
        },
      ],
      'https://example.com',
    );
    expect(md).toContain('Failing: 1');
    expect(md).toContain('Sample \\| text');
  });
});

describe('StyleLens worker auth & pages', () => {
  it('generates valid SL-PRO license keys and hashes consistently', async () => {
    const { plain, prefix } = generateLicenseKey();
    expect(isValidLicenseFormat(plain)).toBe(true);
    expect(prefix.startsWith('SL-PRO-')).toBe(true);
    expect(await sha256Hex('test')).toBe(await sha256Hex('test'));
    expect(isValidLicenseFormat('INVALID')).toBe(false);
  });

  it('filters known bot user agents from landing_view', () => {
    expect(isLikelyBot(new Request('https://stylelens.windseed.app/', { headers: { 'user-agent': 'curl/8.5.0' } }))).toBe(true);
    expect(isLikelyBot(new Request('https://stylelens.windseed.app/', { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Gecko/20100101 Firefox/134.0' } }))).toBe(false);
  });

  it('emits valid inline JavaScript on landing and account pages', () => {
    for (const html of [
      renderLandingPage('https://addons.mozilla.org/en-US/firefox/addon/stylelens/'),
      renderAccountPage(),
    ]) {
      const m = html.match(/<script>([\s\S]*?)<\/script>/);
      expect(m).toBeTruthy();
      expect(() => new Function(m![1])).not.toThrow();
    }
  });
});
