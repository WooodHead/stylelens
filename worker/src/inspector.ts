// StyleLens 网页地址分析引擎：严格校验目标域名防止内网探测，提取色彩、字体、圆角、间距、对比度与矢量图
// 仅在服务端执行按需读取，不对免费请求返回完整导出内容或矢量图源码。

export interface ColorToken {
  hex: string;
  count: number;
}

export interface FontToken {
  name: string;
  count: number;
}

export interface ValueToken {
  value: string;
  count: number;
}

export interface ContrastRow {
  fgHex: string;
  bgHex: string;
  ratio: number;
  label: string;
  passes: boolean;
}

export interface SvgAsset {
  index: number;
  width: string;
  height: string;
  viewBox: string;
  bytes: number;
  markup: string;
}

export interface FullInspectResult {
  url: string;
  title: string;
  stylesheetsFetched: number;
  colors: ColorToken[];
  fonts: FontToken[];
  radii: ValueToken[];
  spacing: ValueToken[];
  contrastRows: ContrastRow[];
  svgs: SvgAsset[];
  exports: {
    cssVars: string;
    tailwindV4: string;
    tailwindV3: string;
    w3cJson: string;
  };
  auditCsv: string;
  auditMarkdown: string;
}

const GENERIC_FONTS = new Set([
  'sans-serif',
  'serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-sans-serif',
  'ui-serif',
  'ui-monospace',
  'ui-rounded',
  '-apple-system',
  'blinkmacsystemfont',
  'segoe ui',
  'roboto',
  'arial',
  'helvetica',
  'helvetica neue',
  'inherit',
  'initial',
  'unset',
  'normal',
  'none',
]);

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.arpa', '.home', '.lan'];

/** 校验用户输入的公开网页地址，拒绝内网域名、IP 字面量、非标准端口与凭据 */
export function validateTargetUrl(rawInput: string): URL {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed || /\s/.test(trimmed)) {
    throw new Error('Enter a valid public website URL (for example https://tailwindcss.com).');
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Only default web ports (80 and 443) are allowed.');
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || host === 'localhost' || !host.includes('.')) {
    throw new Error('Local or single-label hostnames are not allowed.');
  }
  if (BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) {
    throw new Error('Private network domains are not allowed.');
  }
  if (host.startsWith('[') || host.includes(':')) {
    throw new Error('IPv6 literal addresses are not allowed.');
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    throw new Error('Raw IPv4 addresses are not allowed.');
  }
  if (/^(0x[0-9a-f]+|\d+)$/i.test(host) || host.split('.').every((part) => /^(0x[0-9a-f]+|\d+)$/i.test(part))) {
    throw new Error('Numeric IP hostnames are not allowed.');
  }
  return parsed;
}

async function readLimitedText(resp: Response, maxBytes: number): Promise<string> {
  if (!resp.body) {
    const txt = await resp.text();
    return txt.slice(0, maxBytes);
  }
  const reader = resp.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < maxBytes) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    const remaining = maxBytes - total;
    if (value.byteLength > remaining) {
      chunks.push(value.slice(0, remaining));
      total += remaining;
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(merged);
}

/** 带跳数限制与逐跳安全校验的网页抓取 */
export async function safeFetchText(
  rawUrl: string,
  maxBytes: number,
  timeoutMs = 8000,
): Promise<{ finalUrl: string; contentType: string; text: string }> {
  let current = validateTargetUrl(rawUrl).toString();
  for (let hop = 0; hop <= 3; hop++) {
    const checked = validateTargetUrl(current);
    const resp = await fetch(checked.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'user-agent': 'StyleLensBot/1.1 (+https://stylelens.windseed.app)',
        accept: 'text/html,text/css,*/*;q=0.8',
      },
    });
    if (resp.status >= 300 && resp.status < 400) {
      const loc = resp.headers.get('location');
      if (!loc) throw new Error(`Redirect (${resp.status}) missing Location header.`);
      current = validateTargetUrl(new URL(loc, checked).toString()).toString();
      continue;
    }
    if (resp.status < 200 || resp.status >= 300) {
      throw new Error(`Target site returned HTTP ${resp.status}.`);
    }
    const contentType = resp.headers.get('content-type') || '';
    const text = await readLimitedText(resp, maxBytes);
    return { finalUrl: checked.toString(), contentType, text };
  }
  throw new Error('Too many redirects from target site.');
}

/** 提取页面外链样式表（优先同源与 Google Fonts），最多取 4 份 */
export function extractStylesheetUrls(baseUrl: string, html: string): string[] {
  let base: URL;
  try {
    base = new URL(baseUrl);
  } catch {
    return [];
  }
  const sameOrigin: string[] = [];
  const other: string[] = [];
  const seen = new Set<string>();
  const linkRe = /<link\b[^>]*>/gi;
  for (const match of html.matchAll(linkRe)) {
    const tag = match[0];
    if (!/\brel\s*=\s*["']?[^"'>]*stylesheet/i.test(tag)) continue;
    const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i) || tag.match(/\bhref\s*=\s*([^\s>]+)/i);
    if (!hrefMatch) continue;
    try {
      const resolved = validateTargetUrl(new URL(hrefMatch[1].replace(/&amp;/g, '&'), base).toString());
      const str = resolved.toString();
      if (seen.has(str)) continue;
      seen.add(str);
      if (resolved.hostname === base.hostname || resolved.hostname === 'fonts.googleapis.com') {
        sameOrigin.push(str);
      } else {
        other.push(str);
      }
    } catch {
      // 跳过不安全或非法样式表地址
    }
  }
  return [...sameOrigin, ...other].slice(0, 4);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const ch = (v: number) => {
    const s = clamp(v / 255, 0, 1);
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = luminance(fgHex);
  const l2 = luminance(bgHex);
  return Math.floor(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
}

function gradeContrast(ratio: number): { label: string; passes: boolean } {
  if (ratio >= 7.0) return { label: 'AAA', passes: true };
  if (ratio >= 4.5) return { label: 'AA', passes: true };
  if (ratio >= 3.0) return { label: 'AA Large', passes: false };
  return { label: 'FAIL', passes: false };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function recordColor(map: Map<string, number>, rawHex: string): void {
  let h = rawHex.toUpperCase();
  if (h.length === 4) {
    h = `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
  }
  if (/^#[0-9A-F]{6}$/.test(h)) {
    map.set(h, (map.get(h) || 0) + 1);
  }
}

function recordFont(map: Map<string, number>, rawName: string): void {
  const cleaned = rawName.trim().replace(/^["']|["']$/g, '').replace(/\+/g, ' ').trim();
  if (!cleaned || cleaned.length > 48 || cleaned.includes('(') || cleaned.includes('{')) return;
  if (GENERIC_FONTS.has(cleaned.toLowerCase())) return;
  if (/^var\b/i.test(cleaned)) return;
  map.set(cleaned, (map.get(cleaned) || 0) + 1);
}

/** 从网页 HTML 与样式表文本提取设计变量、对比度矩阵、矢量图及 4 种导出格式 */
export function extractTokensFromHtmlAndCss(
  pageUrl: string,
  html: string,
  cssChunks: string[],
): FullInspectResult {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch
    ? titleMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 120)
    : '';

  const styleBlocks: string[] = [];
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    styleBlocks.push(m[1]);
  }
  const inlineAttrs: string[] = [];
  for (const m of html.matchAll(/\bstyle\s*=\s*["']([^"']+)["']/gi)) {
    inlineAttrs.push(m[1]);
  }
  const combinedCss = [...cssChunks, ...styleBlocks, ...inlineAttrs].join('\n');

  const colorMap = new Map<string, number>();
  for (const m of combinedCss.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/gi)) {
    recordColor(colorMap, m[0]);
  }
  for (const m of combinedCss.matchAll(/rgba?\(\s*(\d{1,3})[,\s]+(\d{1,3})[,\s]+(\d{1,3})(?:\s*[,/]\s*([0-9.]+%?))?\s*\)/gi)) {
    const aRaw = m[4];
    const alpha = aRaw ? (aRaw.endsWith('%') ? parseFloat(aRaw) / 100 : parseFloat(aRaw)) : 1;
    if (alpha < 0.2) continue;
    recordColor(colorMap, rgbToHex(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)));
  }

  const fontMap = new Map<string, number>();
  for (const m of html.matchAll(/fonts\.googleapis\.com\/css2?\?[^"'\s>]*family=([^"'&\s>]+)/gi)) {
    const name = decodeURIComponent(m[1]).split(':')[0];
    recordFont(fontMap, name);
  }
  for (const m of combinedCss.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
    for (const part of m[1].split(',')) {
      recordFont(fontMap, part);
    }
  }

  const radiiMap = new Map<string, number>();
  for (const m of combinedCss.matchAll(/border-radius\s*:\s*([0-9.]+(?:px|rem))/gi)) {
    const val = m[1].toLowerCase();
    if (val === '0px' || val === '0rem') continue;
    radiiMap.set(val, (radiiMap.get(val) || 0) + 1);
  }

  const spacingMap = new Map<string, number>();
  for (const m of combinedCss.matchAll(/(?:padding|gap)\s*:\s*([0-9.]+(?:px|rem))/gi)) {
    const val = m[1].toLowerCase();
    if (val === '0px' || val === '0rem') continue;
    spacingMap.set(val, (spacingMap.get(val) || 0) + 1);
  }

  const svgs: SvgAsset[] = [];
  for (const m of html.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi)) {
    if (svgs.length >= 20) break;
    const markup = m[0];
    if (markup.length > 24000) continue;
    const open = markup.slice(0, markup.indexOf('>') + 1);
    const w = open.match(/\bwidth\s*=\s*["']([^"']+)["']/i)?.[1] || 'auto';
    const h = open.match(/\bheight\s*=\s*["']([^"']+)["']/i)?.[1] || 'auto';
    const vb = open.match(/\bviewBox\s*=\s*["']([^"']+)["']/i)?.[1] || '';
    svgs.push({
      index: svgs.length + 1,
      width: w,
      height: h,
      viewBox: vb,
      bytes: markup.length,
      markup,
    });
  }

  const colors = [...colorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([hex, count]) => ({ hex, count }));
  const fonts = [...fontMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));
  const radii = [...radiiMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([value, count]) => ({ value, count }));
  const spacing = [...spacingMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([value, count]) => ({ value, count }));

  // 基于提取出的高亮度底色与深色/品牌色计算 WCAG 2.1 对比度矩阵
  const lightColors = colors.filter((c) => luminance(c.hex) >= 0.72).slice(0, 3).map((c) => c.hex);
  const bgPool = lightColors.length ? lightColors : ['#FFFFFF'];
  const fgPool = colors.filter((c) => luminance(c.hex) < 0.72).slice(0, 6).map((c) => c.hex);

  const contrastRows: ContrastRow[] = [];
  const seenPairs = new Set<string>();
  const addPair = (fg: string, bg: string) => {
    const key = `${fg}|${bg}`;
    if (seenPairs.has(key) || fg === bg) return;
    seenPairs.add(key);
    const ratio = contrastRatio(fg, bg);
    const g = gradeContrast(ratio);
    contrastRows.push({ fgHex: fg, bgHex: bg, ratio, label: g.label, passes: g.passes });
  };
  for (const bg of bgPool) {
    for (const fg of fgPool) addPair(fg, bg);
  }
  for (const darkBg of fgPool.slice(0, 4)) {
    if (luminance(darkBg) < 0.45) addPair('#FFFFFF', darkBg);
  }
  contrastRows.sort((a, b) => Number(a.passes) - Number(b.passes) || a.ratio - b.ratio);
  const cappedContrast = contrastRows.slice(0, 24);

  const cssLines = [':root {'];
  const tw4Lines = ['@theme {'];
  const tw3Colors: Record<string, string> = {};
  const tw3Fonts: Record<string, string[]> = {};
  const tw3Radii: Record<string, string> = {};
  const tw3Spacing: Record<string, string> = {};
  const w3c: Record<string, Record<string, { $type: string; $value: unknown }>> = {
    color: {},
    fontFamily: {},
    radius: {},
    spacing: {},
  };

  colors.forEach((c, i) => {
    cssLines.push(`  --color-${i + 1}: ${c.hex};`);
    tw4Lines.push(`  --color-brand-${i + 1}: ${c.hex};`);
    tw3Colors[`brand-${i + 1}`] = c.hex;
    w3c.color[`color-${i + 1}`] = { $type: 'color', $value: c.hex };
  });
  fonts.forEach((f, i) => {
    const k = i === 0 ? 'font-sans' : `font-${i + 1}`;
    cssLines.push(`  --${k}: "${f.name}", sans-serif;`);
    tw4Lines.push(`  --${k}: "${f.name}", sans-serif;`);
    tw3Fonts[i === 0 ? 'sans' : `custom-${i + 1}`] = [f.name, 'sans-serif'];
    w3c.fontFamily[k] = { $type: 'fontFamily', $value: [f.name, 'sans-serif'] };
  });
  radii.forEach((r, i) => {
    cssLines.push(`  --radius-${i + 1}: ${r.value};`);
    tw4Lines.push(`  --radius-${i + 1}: ${r.value};`);
    tw3Radii[String(i + 1)] = r.value;
    w3c.radius[`radius-${i + 1}`] = { $type: 'dimension', $value: r.value };
  });
  spacing.forEach((s, i) => {
    cssLines.push(`  --space-${i + 1}: ${s.value};`);
    tw4Lines.push(`  --spacing-custom-${i + 1}: ${s.value};`);
    tw3Spacing[`custom-${i + 1}`] = s.value;
    w3c.spacing[`space-${i + 1}`] = { $type: 'dimension', $value: s.value };
  });
  cssLines.push('}');
  tw4Lines.push('}');

  const tw3Config = [
    '/** @type {import("tailwindcss").Config} */',
    'module.exports = {',
    '  theme: {',
    '    extend: ' + JSON.stringify({ colors: tw3Colors, fontFamily: tw3Fonts, borderRadius: tw3Radii, spacing: tw3Spacing }, null, 6).replace(/\n/g, '\n    '),
    '  },',
    '};',
  ].join('\n');

  const csvLines = ['Foreground,Background,Contrast Ratio,WCAG Grade,Pass'];
  const mdLines = [
    '# WCAG Contrast Matrix Report',
    '',
    `Source: ${pageUrl}`,
    `Pairs checked: ${cappedContrast.length} | Failing AA: ${cappedContrast.filter((r) => !r.passes).length}`,
    '',
    '| Foreground | Background | Ratio | Grade | Status |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const row of cappedContrast) {
    csvLines.push([
      escapeCsvCell(row.fgHex),
      escapeCsvCell(row.bgHex),
      escapeCsvCell(row.ratio),
      escapeCsvCell(row.label),
      escapeCsvCell(row.passes ? 'PASS' : 'FAIL'),
    ].join(','));
    mdLines.push(`| ${row.fgHex} | ${row.bgHex} | ${row.ratio}:1 | ${row.label} | ${row.passes ? 'PASS' : 'FAIL'} |`);
  }

  return {
    url: pageUrl,
    title,
    stylesheetsFetched: cssChunks.length,
    colors,
    fonts,
    radii,
    spacing,
    contrastRows: cappedContrast,
    svgs,
    exports: {
      cssVars: cssLines.join('\n'),
      tailwindV4: tw4Lines.join('\n'),
      tailwindV3: tw3Config,
      w3cJson: JSON.stringify(w3c, null, 2),
    },
    auditCsv: csvLines.join('\r\n') + '\r\n',
    auditMarkdown: mdLines.join('\n') + '\n',
  };
}

/** 严格按付费状态裁剪响应，未激活 Pro 时绝不下发完整导出文本、报告文件或矢量图源码 */
export function buildPublicInspectResponse(full: FullInspectResult, proUnlocked: boolean) {
  const failingCount = full.contrastRows.filter((r) => !r.passes).length;
  const stats = {
    colorCount: full.colors.length,
    fontCount: full.fonts.length,
    radiusCount: full.radii.length,
    spacingCount: full.spacing.length,
    svgCount: full.svgs.length,
    contrastChecked: full.contrastRows.length,
    contrastFailing: failingCount,
    stylesheetsFetched: full.stylesheetsFetched,
  };

  if (proUnlocked) {
    return {
      ok: true,
      proUnlocked: true,
      url: full.url,
      title: full.title,
      stats,
      colors: full.colors,
      fonts: full.fonts,
      radii: full.radii,
      spacing: full.spacing,
      contrastRows: full.contrastRows,
      svgs: full.svgs,
      exports: full.exports,
      auditCsv: full.auditCsv,
      auditMarkdown: full.auditMarkdown,
    };
  }

  const previewLines = full.exports.cssVars.split('\n').slice(0, 6);
  if (full.exports.cssVars.split('\n').length > 6) {
    previewLines.push('  /* ... remaining tokens unlocked in Pro ($19 Lifetime) */', '}');
  }

  return {
    ok: true,
    proUnlocked: false,
    url: full.url,
    title: full.title,
    stats,
    colors: full.colors.slice(0, 6),
    fonts: full.fonts.slice(0, 4),
    radii: full.radii.slice(0, 4),
    spacing: full.spacing.slice(0, 4),
    contrastRows: full.contrastRows.slice(0, 3),
    svgs: full.svgs.slice(0, 6).map(({ markup: _omit, ...meta }) => meta),
    exportsPreview: previewLines.join('\n'),
  };
}
