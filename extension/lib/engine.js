// StyleLens 核心纯逻辑引擎：色彩解析、WCAG 对比度、CSS 精简、Tailwind 映射与设计变量导出
// 在浏览器扩展端与测试环境中共同复用，不含任何远程请求或 DOM 写入操作。

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.StyleLensEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_SKIP_VALUES = {
    'align-items': 'normal',
    'align-self': 'auto',
    'background-color': 'rgba(0, 0, 0, 0)',
    'border-top-style': 'none',
    'border-right-style': 'none',
    'border-bottom-style': 'none',
    'border-left-style': 'none',
    'border-radius': '0px',
    'box-shadow': 'none',
    'color-scheme': 'normal',
    'cursor': 'auto',
    'display': 'inline',
    'flex-direction': 'row',
    'flex-wrap': 'nowrap',
    'gap': 'normal',
    'justify-content': 'normal',
    'letter-spacing': 'normal',
    'margin': '0px',
    'opacity': '1',
    'overflow': 'visible',
    'padding': '0px',
    'position': 'static',
    'text-align': 'start',
    'text-decoration': 'none',
    'text-transform': 'none',
    'z-index': 'auto',
  };

  const SPACING_SCALE = {
    0: '0',
    1: 'px',
    2: '0.5',
    4: '1',
    6: '1.5',
    8: '2',
    10: '2.5',
    12: '3',
    14: '3.5',
    16: '4',
    20: '5',
    24: '6',
    28: '7',
    32: '8',
    36: '9',
    40: '10',
    44: '11',
    48: '12',
    56: '14',
    64: '16',
    80: '20',
    96: '24',
  };

  const FONT_SIZE_SCALE = [
    [12, 'text-xs'],
    [14, 'text-sm'],
    [16, 'text-base'],
    [18, 'text-lg'],
    [20, 'text-xl'],
    [24, 'text-2xl'],
    [30, 'text-3xl'],
    [36, 'text-4xl'],
    [48, 'text-5xl'],
    [60, 'text-6xl'],
  ];

  const FONT_WEIGHT_SCALE = {
    100: 'font-thin',
    200: 'font-extralight',
    300: 'font-light',
    400: 'font-normal',
    500: 'font-medium',
    600: 'font-semibold',
    700: 'font-bold',
    800: 'font-extrabold',
    900: 'font-black',
  };

  const RADIUS_SCALE = [
    [0, 'rounded-none'],
    [2, 'rounded-sm'],
    [4, 'rounded'],
    [6, 'rounded-md'],
    [8, 'rounded-lg'],
    [12, 'rounded-xl'],
    [16, 'rounded-2xl'],
    [24, 'rounded-3xl'],
  ];

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function parseColorToRgba(input) {
    if (!input || typeof input !== 'string') return null;
    const raw = input.trim().toLowerCase();
    if (raw === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };

    const hexMatch = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
    if (hexMatch) {
      let h = hexMatch[1];
      if (h.length === 3 || h.length === 4) {
        h = h.split('').map((c) => c + c).join('');
      }
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }

    const rgbMatch = raw.match(/^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/);
    if (rgbMatch) {
      const r = clamp(Math.round(parseFloat(rgbMatch[1])), 0, 255);
      const g = clamp(Math.round(parseFloat(rgbMatch[2])), 0, 255);
      const b = clamp(Math.round(parseFloat(rgbMatch[3])), 0, 255);
      let a = 1;
      if (rgbMatch[4] !== undefined) {
        a = rgbMatch[4].endsWith('%')
          ? clamp(parseFloat(rgbMatch[4]) / 100, 0, 1)
          : clamp(parseFloat(rgbMatch[4]), 0, 1);
      }
      return { r, g, b, a };
    }
    return null;
  }

  function rgbaToHex(rgba) {
    if (!rgba) return '#000000';
    const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(rgba.r)}${toHex(rgba.g)}${toHex(rgba.b)}`;
  }

  function compositeOver(fg, bg) {
    const a = clamp(fg.a, 0, 1);
    const outA = a + bg.a * (1 - a);
    if (outA <= 0) return { r: 255, g: 255, b: 255, a: 1 };
    return {
      r: (fg.r * a + bg.r * bg.a * (1 - a)) / outA,
      g: (fg.g * a + bg.g * bg.a * (1 - a)) / outA,
      b: (fg.b * a + bg.b * bg.a * (1 - a)) / outA,
      a: outA,
    };
  }

  function relativeLuminance(rgba) {
    const channel = (v) => {
      const s = clamp(v / 255, 0, 1);
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(rgba.r) + 0.7152 * channel(rgba.g) + 0.0722 * channel(rgba.b);
  }

  function wcagContrastRatio(fgInput, bgInput) {
    const fg = typeof fgInput === 'string' ? parseColorToRgba(fgInput) : fgInput;
    const bg = typeof bgInput === 'string' ? parseColorToRgba(bgInput) : bgInput;
    if (!fg || !bg) return 1;
    const solidBg = bg.a < 1 ? compositeOver(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg;
    const solidFg = fg.a < 1 ? compositeOver(fg, solidBg) : fg;
    const l1 = relativeLuminance(solidFg);
    const l2 = relativeLuminance(solidBg);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return Math.floor(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
  }

  function wcagGrades(ratio, fontSizePx, fontWeight) {
    const size = parseFloat(fontSizePx) || 16;
    const weight = parseInt(fontWeight, 10) || 400;
    const isLarge = size >= 24 || (size >= 18.66 && weight >= 700);
    const aaNormal = ratio >= 4.5;
    const aaLarge = ratio >= 3.0;
    const aaaNormal = ratio >= 7.0;
    const aaaLarge = ratio >= 4.5;
    let label = 'FAIL';
    if (isLarge) {
      if (aaaLarge) label = 'AAA';
      else if (aaLarge) label = 'AA Large';
    } else {
      if (aaaNormal) label = 'AAA';
      else if (aaNormal) label = 'AA';
      else if (aaLarge) label = 'AA Large';
    }
    return {
      ratio,
      isLarge,
      aaNormal,
      aaLarge,
      aaaNormal,
      aaaLarge,
      passes: isLarge ? aaLarge : aaNormal,
      label,
    };
  }

  function parsePx(val) {
    if (typeof val === 'number') return val;
    if (!val || typeof val !== 'string') return NaN;
    const m = val.trim().match(/^(-?[0-9.]+)px$/);
    return m ? parseFloat(m[1]) : NaN;
  }

  function mapSpacingToken(prefix, rawVal) {
    if (!rawVal) return null;
    const parts = rawVal.trim().split(/\s+/).map(parsePx);
    if (parts.some((n) => Number.isNaN(n))) return null;
    if (parts.every((n) => n === 0)) return null;

    const toToken = (px) => {
      const rounded = Math.round(px);
      if (Math.abs(rounded - px) < 0.5 && Object.prototype.hasOwnProperty.call(SPACING_SCALE, rounded)) {
        return SPACING_SCALE[rounded];
      }
      return `[${Math.round(px * 10) / 10}px]`;
    };

    if (parts.length === 1) return `${prefix}-${toToken(parts[0])}`;
    if (parts.length === 2) {
      const out = [];
      if (parts[0] !== 0) out.push(`${prefix}y-${toToken(parts[0])}`);
      if (parts[1] !== 0) out.push(`${prefix}x-${toToken(parts[1])}`);
      return out.join(' ') || null;
    }
    if (parts.length === 4) {
      if (parts[0] === parts[2] && parts[1] === parts[3]) {
        const out = [];
        if (parts[0] !== 0) out.push(`${prefix}y-${toToken(parts[0])}`);
        if (parts[1] !== 0) out.push(`${prefix}x-${toToken(parts[1])}`);
        return out.join(' ') || null;
      }
      const sides = ['t', 'r', 'b', 'l'];
      return parts
        .map((n, idx) => (n !== 0 ? `${prefix}${sides[idx]}-${toToken(n)}` : ''))
        .filter(Boolean)
        .join(' ') || null;
    }
    return null;
  }

  function computedStyleToCleanCss(styleMap, selector) {
    const orderedKeys = [
      'display',
      'position',
      'flex-direction',
      'flex-wrap',
      'justify-content',
      'align-items',
      'gap',
      'width',
      'height',
      'padding',
      'margin',
      'font-family',
      'font-size',
      'font-weight',
      'line-height',
      'letter-spacing',
      'text-align',
      'text-transform',
      'color',
      'background-color',
      'border',
      'border-radius',
      'box-shadow',
      'opacity',
      'cursor',
    ];
    const lines = [];
    for (const key of orderedKeys) {
      const raw = styleMap[key];
      if (!raw) continue;
      const val = String(raw).trim();
      if (!val || val === 'initial' || val === 'none' && (key === 'border' || key === 'box-shadow')) continue;
      if (DEFAULT_SKIP_VALUES[key] && val.toLowerCase() === DEFAULT_SKIP_VALUES[key]) continue;
      if (key === 'border' && /^0px\b/.test(val)) continue;
      if (key === 'color' || key === 'background-color') {
        const parsed = parseColorToRgba(val);
        if (parsed && parsed.a === 0 && key === 'background-color') continue;
        lines.push(`  ${key}: ${parsed && parsed.a >= 0.999 ? rgbaToHex(parsed) : val};`);
      } else {
        lines.push(`  ${key}: ${val};`);
      }
    }
    if (selector) {
      return `${selector} {\n${lines.join('\n')}\n}`;
    }
    return lines.map((l) => l.trim()).join('\n');
  }

  function computedStyleToTailwind(styleMap) {
    const classes = [];
    const displayMap = {
      flex: 'flex',
      'inline-flex': 'inline-flex',
      grid: 'grid',
      'inline-grid': 'inline-grid',
      block: 'block',
      'inline-block': 'inline-block',
      hidden: 'hidden',
      none: 'hidden',
    };
    const d = (styleMap.display || '').trim().toLowerCase();
    if (displayMap[d]) classes.push(displayMap[d]);

    if (d.includes('flex')) {
      const dir = (styleMap['flex-direction'] || '').trim();
      if (dir === 'column') classes.push('flex-col');
      else if (dir === 'row-reverse') classes.push('flex-row-reverse');
      else if (dir === 'column-reverse') classes.push('flex-col-reverse');
      if (styleMap['flex-wrap'] === 'wrap') classes.push('flex-wrap');
    }

    const jcMap = {
      center: 'justify-center',
      'space-between': 'justify-between',
      'space-around': 'justify-around',
      'space-evenly': 'justify-evenly',
      'flex-end': 'justify-end',
      end: 'justify-end',
    };
    if (jcMap[styleMap['justify-content']]) classes.push(jcMap[styleMap['justify-content']]);

    const aiMap = {
      center: 'items-center',
      'flex-start': 'items-start',
      start: 'items-start',
      'flex-end': 'items-end',
      end: 'items-end',
      stretch: 'items-stretch',
      baseline: 'items-baseline',
    };
    if (aiMap[styleMap['align-items']]) classes.push(aiMap[styleMap['align-items']]);

    const gapPx = parsePx(styleMap.gap);
    if (!Number.isNaN(gapPx) && gapPx > 0) {
      const rounded = Math.round(gapPx);
      classes.push(SPACING_SCALE[rounded] ? `gap-${SPACING_SCALE[rounded]}` : `gap-[${Math.round(gapPx)}px]`);
    }

    const pad = mapSpacingToken('p', styleMap.padding);
    if (pad) classes.push(pad);
    const mar = mapSpacingToken('m', styleMap.margin);
    if (mar) classes.push(mar);

    const fsPx = parsePx(styleMap['font-size']);
    if (!Number.isNaN(fsPx) && fsPx > 0) {
      const hit = FONT_SIZE_SCALE.find(([px]) => Math.abs(px - fsPx) <= 0.5);
      classes.push(hit ? hit[1] : `text-[${Math.round(fsPx)}px]`);
    }

    const fw = parseInt(styleMap['font-weight'], 10);
    if (fw && fw !== 400 && FONT_WEIGHT_SCALE[fw]) {
      classes.push(FONT_WEIGHT_SCALE[fw]);
    }

    const taMap = { center: 'text-center', right: 'text-right', justify: 'text-justify' };
    if (taMap[styleMap['text-align']]) classes.push(taMap[styleMap['text-align']]);

    const ttMap = { uppercase: 'uppercase', lowercase: 'lowercase', capitalize: 'capitalize' };
    if (ttMap[styleMap['text-transform']]) classes.push(ttMap[styleMap['text-transform']]);

    const pos = styleMap.position;
    if (pos && pos !== 'static') classes.push(pos);

    const fg = parseColorToRgba(styleMap.color);
    if (fg && fg.a > 0) {
      classes.push(`text-[${rgbaToHex(fg)}]`);
    }

    const bg = parseColorToRgba(styleMap['background-color']);
    if (bg && bg.a > 0.01) {
      classes.push(bg.a >= 0.99 ? `bg-[${rgbaToHex(bg)}]` : `bg-[${rgbaToHex(bg)}]/${Math.round(bg.a * 100)}`);
    }

    const brPx = parsePx(styleMap['border-radius']);
    if (!Number.isNaN(brPx) && brPx > 0) {
      if (brPx >= 999) classes.push('rounded-full');
      else {
        const hit = RADIUS_SCALE.find(([px]) => Math.abs(px - brPx) <= 1);
        classes.push(hit ? hit[1] : `rounded-[${Math.round(brPx)}px]`);
      }
    }

    const borderStr = (styleMap.border || '').trim();
    const borderMatch = borderStr.match(/^([0-9.]+)px\s+solid\s+(.+)$/i);
    if (borderMatch && parseFloat(borderMatch[1]) > 0) {
      const bw = Math.round(parseFloat(borderMatch[1]));
      classes.push(bw === 1 ? 'border' : `border-[${bw}px]`);
      const bc = parseColorToRgba(borderMatch[2]);
      if (bc && bc.a > 0) classes.push(`border-[${rgbaToHex(bc)}]`);
    }

    const op = parseFloat(styleMap.opacity);
    if (!Number.isNaN(op) && op < 0.99) {
      classes.push(`opacity-[${Math.round(op * 100) / 100}]`);
    }

    if (styleMap['box-shadow'] && styleMap['box-shadow'] !== 'none') {
      classes.push('shadow-sm');
    }

    return [...new Set(classes)].join(' ');
  }

  function sanitizeFontName(raw) {
    if (!raw) return 'sans-serif';
    return raw.split(',')[0].trim().replace(/^["']|["']$/g, '') || 'sans-serif';
  }

  function buildDesignSystemExports(tokens) {
    const colors = (tokens.colors || []).slice(0, 24);
    const fonts = (tokens.fonts || []).slice(0, 8);
    const radii = (tokens.radii || []).slice(0, 10);
    const spacing = (tokens.spacing || []).slice(0, 12);

    const cssLines = [':root {'];
    const tw4Lines = ['@theme {'];
    const tw3Colors = {};
    const tw3Fonts = {};
    const tw3Radius = {};
    const tw3Spacing = {};
    const w3c = { color: {}, fontFamily: {}, radius: {}, spacing: {} };

    colors.forEach((c, idx) => {
      const hex = c.hex || c;
      const key = `color-${idx + 1}`;
      cssLines.push(`  --${key}: ${hex};`);
      tw4Lines.push(`  --color-brand-${idx + 1}: ${hex};`);
      tw3Colors[`brand-${idx + 1}`] = hex;
      w3c.color[key] = { $type: 'color', $value: hex };
    });

    fonts.forEach((f, idx) => {
      const name = sanitizeFontName(f.name || f);
      const key = idx === 0 ? 'font-sans' : `font-${idx + 1}`;
      cssLines.push(`  --${key}: "${name}", sans-serif;`);
      tw4Lines.push(`  --${key}: "${name}", sans-serif;`);
      tw3Fonts[idx === 0 ? 'sans' : `custom-${idx + 1}`] = [name, 'sans-serif'];
      w3c.fontFamily[key] = { $type: 'fontFamily', $value: [name, 'sans-serif'] };
    });

    radii.forEach((r, idx) => {
      const val = typeof r === 'object' ? r.value : r;
      const key = `radius-${idx + 1}`;
      cssLines.push(`  --${key}: ${val};`);
      tw4Lines.push(`  --${key}: ${val};`);
      tw3Radius[String(idx + 1)] = val;
      w3c.radius[key] = { $type: 'dimension', $value: val };
    });

    spacing.forEach((s, idx) => {
      const val = typeof s === 'object' ? s.value : s;
      const key = `space-${idx + 1}`;
      cssLines.push(`  --${key}: ${val};`);
      tw4Lines.push(`  --spacing-custom-${idx + 1}: ${val};`);
      tw3Spacing[`custom-${idx + 1}`] = val;
      w3c.spacing[key] = { $type: 'dimension', $value: val };
    });

    cssLines.push('}');
    tw4Lines.push('}');

    const tw3Config = [
      '/** @type {import("tailwindcss").Config} */',
      'module.exports = {',
      '  theme: {',
      '    extend: ' + JSON.stringify({ colors: tw3Colors, fontFamily: tw3Fonts, borderRadius: tw3Radius, spacing: tw3Spacing }, null, 6).replace(/\n/g, '\n    '),
      '  },',
      '};',
    ].join('\n');

    return {
      cssVars: cssLines.join('\n'),
      tailwindV4: tw4Lines.join('\n'),
      tailwindV3: tw3Config,
      w3cJson: JSON.stringify(w3c, null, 2),
    };
  }

  function escapeCsvCell(value) {
    const str = String(value == null ? '' : value);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function buildContrastAuditCsv(rows) {
    const header = ['Selector', 'Text Sample', 'Foreground', 'Background', 'Font Size', 'Contrast Ratio', 'WCAG Grade', 'Pass'];
    const lines = [header.join(',')];
    for (const row of rows || []) {
      lines.push([
        escapeCsvCell(row.selector),
        escapeCsvCell(row.text),
        escapeCsvCell(row.fgHex),
        escapeCsvCell(row.bgHex),
        escapeCsvCell(row.fontSize),
        escapeCsvCell(row.ratio),
        escapeCsvCell(row.label),
        escapeCsvCell(row.passes ? 'PASS' : 'FAIL'),
      ].join(','));
    }
    return lines.join('\r\n') + '\r\n';
  }

  function buildContrastAuditMarkdown(rows, pageUrl) {
    const list = rows || [];
    const failed = list.filter((r) => !r.passes).length;
    const lines = [
      '# WCAG Contrast Audit Report',
      '',
      pageUrl ? `Page: ${pageUrl}` : '',
      `Total checked: ${list.length} | Passing: ${list.length - failed} | Failing: ${failed}`,
      '',
      '| Selector | Text Sample | FG | BG | Ratio | Grade | Status |',
      '| --- | --- | --- | --- | --- | --- | --- |',
    ].filter((l, idx) => idx !== 2 || Boolean(pageUrl));

    for (const row of list) {
      const cleanText = String(row.text || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').slice(0, 48);
      lines.push(`| \`${String(row.selector || '').replace(/\|/g, '\\|')}\` | ${cleanText} | ${row.fgHex} | ${row.bgHex} | ${row.ratio}:1 | ${row.label} | ${row.passes ? 'PASS' : 'FAIL'} |`);
    }
    return lines.join('\n') + '\n';
  }

  return {
    parseColorToRgba,
    rgbaToHex,
    compositeOver,
    relativeLuminance,
    wcagContrastRatio,
    wcagGrades,
    computedStyleToCleanCss,
    computedStyleToTailwind,
    buildDesignSystemExports,
    escapeCsvCell,
    buildContrastAuditCsv,
    buildContrastAuditMarkdown,
  };
});
