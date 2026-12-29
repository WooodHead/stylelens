// StyleLens 按需注入的内容脚本：使用 Shadow DOM 隔离高亮遮罩、悬停 HUD 与全页设计变量扫描
// 仅在用户点击弹窗按钮后注入当前标签页，不占用常驻后台权限，不含任何 innerHTML 或远程脚本。

(function () {
  'use strict';

  const api = typeof browser !== 'undefined' ? browser : chrome;
  if (window.__stylelensContentLoaded) {
    return;
  }
  window.__stylelensContentLoaded = true;

  const Engine = window.StyleLensEngine;
  const HOST_ID = 'stylelens-shadow-root';
  const MAX_SCAN_NODES = 1500;

  let active = false;
  let hostEl = null;
  let shadow = null;
  let outlineBox = null;
  let hudEl = null;
  let hoveredEl = null;
  let lastLocked = null;

  function buildSelector(el) {
    if (!el || el.nodeType !== 1) return 'element';
    const tag = el.tagName.toLowerCase();
    if (el.id) return `${tag}#${el.id.slice(0, 32)}`;
    const cls = typeof el.className === 'string'
      ? el.className.trim().split(/\s+/).filter((c) => c && !c.startsWith('stylelens-')).slice(0, 2)
      : [];
    return cls.length ? `${tag}.${cls.join('.')}`.slice(0, 64) : tag;
  }

  function findEffectiveBgColor(el) {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const bgRaw = getComputedStyle(cur).backgroundColor;
      const rgba = Engine.parseColorToRgba(bgRaw);
      if (rgba && rgba.a > 0.05) {
        return bgRaw;
      }
      cur = cur.parentElement;
    }
    return 'rgb(255, 255, 255)';
  }

  function readStyleMap(el) {
    const cs = getComputedStyle(el);
    const effectiveBg = findEffectiveBgColor(el);
    const borderTop = `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`;
    const map = {
      display: cs.display,
      position: cs.position,
      'flex-direction': cs.flexDirection,
      'flex-wrap': cs.flexWrap,
      'justify-content': cs.justifyContent,
      'align-items': cs.alignItems,
      gap: cs.gap,
      width: `${Math.round(el.getBoundingClientRect().width)}px`,
      height: `${Math.round(el.getBoundingClientRect().height)}px`,
      padding: cs.padding,
      margin: cs.margin,
      'font-family': cs.fontFamily,
      'font-size': cs.fontSize,
      'font-weight': cs.fontWeight,
      'line-height': cs.lineHeight,
      'letter-spacing': cs.letterSpacing,
      'text-align': cs.textAlign,
      'text-transform': cs.textTransform,
      color: cs.color,
      'background-color': cs.backgroundColor,
      border: borderTop,
      'border-radius': cs.borderRadius,
      'box-shadow': cs.boxShadow,
      opacity: cs.opacity,
      cursor: cs.cursor,
    };
    const fgRgba = Engine.parseColorToRgba(cs.color);
    const bgRgba = Engine.parseColorToRgba(effectiveBg);
    const ratio = Engine.wcagContrastRatio(fgRgba, bgRgba);
    const grade = Engine.wcagGrades(ratio, cs.fontSize, cs.fontWeight);
    const selector = buildSelector(el);
    const rect = el.getBoundingClientRect();

    return {
      selector,
      tag: el.tagName.toLowerCase(),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      fontFamily: cs.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, ''),
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      colorHex: Engine.rgbaToHex(fgRgba),
      bgHex: Engine.rgbaToHex(bgRgba),
      contrast: grade,
      cleanCss: Engine.computedStyleToCleanCss(map, selector),
      tailwind: Engine.computedStyleToTailwind(map),
      margin: cs.margin,
      padding: cs.padding,
      boxModel: {
        mt: parseFloat(cs.marginTop) || 0,
        mr: parseFloat(cs.marginRight) || 0,
        mb: parseFloat(cs.marginBottom) || 0,
        ml: parseFloat(cs.marginLeft) || 0,
        pt: parseFloat(cs.paddingTop) || 0,
        pr: parseFloat(cs.paddingRight) || 0,
        pb: parseFloat(cs.paddingBottom) || 0,
        pl: parseFloat(cs.paddingLeft) || 0,
      },
    };
  }

  function ensureOverlay() {
    if (hostEl && document.documentElement.contains(hostEl)) return;
    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
    shadow = hostEl.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = [
      ':host { all: initial; }',
      '.sl-box { position: fixed; border: 2px solid #0F766E; background: rgba(15, 118, 110, 0.08); border-radius: 3px; pointer-events: none; box-sizing: border-box; }',
      '.sl-hud { position: fixed; max-width: 300px; background: #14161A; color: #FAFAF8; border: 1px solid #2A3038; border-radius: 10px; padding: 10px 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; line-height: 1.45; box-shadow: 0 12px 28px rgba(0,0,0,0.32); pointer-events: none; }',
      '.sl-title { color: #10B981; font-weight: 700; word-break: break-all; margin-bottom: 4px; }',
      '.sl-row { display: flex; align-items: center; gap: 6px; margin-top: 3px; color: #D4D7DC; }',
      '.sl-swatch { width: 10px; height: 10px; border-radius: 3px; border: 1px solid rgba(255,255,255,0.28); display: inline-block; flex: none; }',
      '.sl-pill { display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 10px; font-weight: 700; }',
      '.sl-pass { background: #065F46; color: #A7F3D0; }',
      '.sl-fail { background: #7F1D1D; color: #FECACA; }',
      '.sl-hint { color: #9CA3AF; font-size: 10px; margin-top: 5px; }',
    ].join('\n');

    outlineBox = document.createElement('div');
    outlineBox.className = 'sl-box';
    outlineBox.style.display = 'none';

    hudEl = document.createElement('div');
    hudEl.className = 'sl-hud';
    hudEl.style.display = 'none';

    shadow.appendChild(style);
    shadow.appendChild(outlineBox);
    shadow.appendChild(hudEl);
    document.documentElement.appendChild(hostEl);
  }

  function removeOverlay() {
    if (hostEl && hostEl.parentNode) {
      hostEl.parentNode.removeChild(hostEl);
    }
    hostEl = null;
    shadow = null;
    outlineBox = null;
    hudEl = null;
  }

  function renderHud(snap, rect) {
    if (!outlineBox || !hudEl) return;
    outlineBox.style.display = 'block';
    outlineBox.style.left = `${rect.left}px`;
    outlineBox.style.top = `${rect.top}px`;
    outlineBox.style.width = `${rect.width}px`;
    outlineBox.style.height = `${rect.height}px`;

    const title = document.createElement('div');
    title.className = 'sl-title';
    title.textContent = `${snap.selector}  (${snap.width}×${snap.height})`;

    const fontRow = document.createElement('div');
    fontRow.className = 'sl-row';
    fontRow.textContent = `${snap.fontFamily} · ${snap.fontSize} · w${snap.fontWeight}`;

    const colorRow = document.createElement('div');
    colorRow.className = 'sl-row';
    const swFg = document.createElement('span');
    swFg.className = 'sl-swatch';
    swFg.style.background = snap.colorHex;
    const fgTxt = document.createElement('span');
    fgTxt.textContent = snap.colorHex;
    const swBg = document.createElement('span');
    swBg.className = 'sl-swatch';
    swBg.style.background = snap.bgHex;
    const bgTxt = document.createElement('span');
    bgTxt.textContent = snap.bgHex;
    const pill = document.createElement('span');
    pill.className = `sl-pill ${snap.contrast.passes ? 'sl-pass' : 'sl-fail'}`;
    pill.textContent = `${snap.contrast.ratio}:1 ${snap.contrast.label}`;
    colorRow.append(swFg, fgTxt, swBg, bgTxt, pill);

    const hint = document.createElement('div');
    hint.className = 'sl-hint';
    hint.textContent = 'Click to lock element · Esc to exit';

    hudEl.replaceChildren(title, fontRow, colorRow, hint);
    hudEl.style.display = 'block';

    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - 316));
    const top = rect.bottom + 10 + 105 < window.innerHeight ? rect.bottom + 10 : Math.max(8, rect.top - 110);
    hudEl.style.left = `${left}px`;
    hudEl.style.top = `${top}px`;
  }

  function onMouseMove(evt) {
    if (!active) return;
    const target = evt.target;
    if (!target || target === hostEl || (hostEl && hostEl.contains(target))) return;
    hoveredEl = target;
    const snap = readStyleMap(target);
    renderHud(snap, target.getBoundingClientRect());
  }

  function onClick(evt) {
    if (!active) return;
    const target = evt.target;
    if (!target || target === hostEl || (hostEl && hostEl.contains(target))) return;
    evt.preventDefault();
    evt.stopPropagation();
    lastLocked = readStyleMap(target);
    window.__stylelensLastLocked = lastLocked;
    try {
      api.storage.local.set({ lastLockedElement: lastLocked, lastLockedUrl: location.href });
    } catch (_) {
      // 忽略本地存储写入异常
    }
    stopInspector();
  }

  function onKeyDown(evt) {
    if (!active) return;
    if (evt.key === 'Escape') {
      stopInspector();
    }
  }

  function startInspector() {
    ensureOverlay();
    if (!active) {
      active = true;
      document.addEventListener('mousemove', onMouseMove, true);
      document.addEventListener('click', onClick, true);
      document.addEventListener('keydown', onKeyDown, true);
    }
    return { ok: true, active: true };
  }

  function stopInspector() {
    if (active) {
      active = false;
      document.removeEventListener('mousemove', onMouseMove, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
    }
    removeOverlay();
    return { ok: true, active: false, lastLocked };
  }

  function scanPageTokens() {
    const colorCounts = new Map();
    const fontCounts = new Map();
    const radiiSet = new Map();
    const spacingSet = new Map();
    const auditRows = [];
    const seenAudit = new Set();

    const all = document.body ? document.body.querySelectorAll('*') : [];
    const limit = Math.min(all.length, MAX_SCAN_NODES);

    for (let i = 0; i < limit; i++) {
      const el = all[i];
      if (!el || el.id === HOST_ID || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'NOSCRIPT') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const cs = getComputedStyle(el);
      const fgRgba = Engine.parseColorToRgba(cs.color);
      const bgRgba = Engine.parseColorToRgba(cs.backgroundColor);

      if (fgRgba && fgRgba.a > 0.2) {
        const hex = Engine.rgbaToHex(fgRgba);
        colorCounts.set(hex, (colorCounts.get(hex) || 0) + 1);
      }
      if (bgRgba && bgRgba.a > 0.2) {
        const hex = Engine.rgbaToHex(bgRgba);
        colorCounts.set(hex, (colorCounts.get(hex) || 0) + 1);
      }

      const fam = cs.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
      if (fam) fontCounts.set(fam, (fontCounts.get(fam) || 0) + 1);

      const br = cs.borderRadius;
      if (br && br !== '0px' && !br.includes(' ')) {
        radiiSet.set(br, (radiiSet.get(br) || 0) + 1);
      }

      for (const sp of [cs.paddingTop, cs.gap]) {
        if (sp && sp !== '0px' && sp !== 'normal' && /^[0-9.]+px$/.test(sp)) {
          spacingSet.set(sp, (spacingSet.get(sp) || 0) + 1);
        }
      }

      // 仅收集叶子可见文本节点用于 WCAG 对比度审计
      if (auditRows.length < 80 && el.children.length === 0) {
        const txt = (el.textContent || '').trim().replace(/\s+/g, ' ');
        if (txt.length >= 2) {
          const effBg = findEffectiveBgColor(el);
          const effBgRgba = Engine.parseColorToRgba(effBg);
          const ratio = Engine.wcagContrastRatio(fgRgba, effBgRgba);
          const grade = Engine.wcagGrades(ratio, cs.fontSize, cs.fontWeight);
          const fgHex = Engine.rgbaToHex(fgRgba);
          const bgHex = Engine.rgbaToHex(effBgRgba);
          const sig = `${fgHex}|${bgHex}|${txt.slice(0, 20)}`;
          if (!seenAudit.has(sig)) {
            seenAudit.add(sig);
            auditRows.push({
              selector: buildSelector(el),
              text: txt.slice(0, 48),
              fgHex,
              bgHex,
              fontSize: cs.fontSize,
              ratio: grade.ratio,
              label: grade.label,
              passes: grade.passes,
            });
          }
        }
      }
    }

    const svgNodes = document.querySelectorAll('svg');
    const svgs = [];
    for (let i = 0; i < Math.min(svgNodes.length, 30); i++) {
      const node = svgNodes[i];
      const r = node.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      const serialized = new XMLSerializer().serializeToString(node);
      if (serialized.length <= 24000) {
        svgs.push({
          index: svgs.length + 1,
          width: Math.round(r.width),
          height: Math.round(r.height),
          bytes: serialized.length,
          markup: serialized,
        });
      }
    }

    const colors = [...colorCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 24)
      .map(([hex, count]) => ({ hex, count }));
    const fonts = [...fontCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));
    const radii = [...radiiSet.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([value, count]) => ({ value, count }));
    const spacing = [...spacingSet.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([value, count]) => ({ value, count }));

    // 失败项排在前面方便直接定位修复
    auditRows.sort((a, b) => Number(a.passes) - Number(b.passes) || a.ratio - b.ratio);

    return {
      ok: true,
      url: location.href,
      title: document.title,
      scannedNodes: limit,
      colors,
      fonts,
      radii,
      spacing,
      exports: Engine.buildDesignSystemExports({ colors, fonts, radii, spacing }),
      audit: {
        total: auditRows.length,
        failed: auditRows.filter((r) => !r.passes).length,
        rows: auditRows,
      },
      svgCount: svgs.length,
      svgs,
    };
  }

  api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || !msg.action) return false;
    try {
      if (msg.action === 'START_INSPECT') {
        sendResponse(startInspector());
      } else if (msg.action === 'STOP_INSPECT') {
        sendResponse(stopInspector());
      } else if (msg.action === 'GET_STATE') {
        sendResponse({
          ok: true,
          active,
          lastLocked: lastLocked || window.__stylelensLastLocked || null,
        });
      } else if (msg.action === 'SCAN_PAGE_TOKENS') {
        sendResponse(scanPageTokens());
      }
    } catch (err) {
      sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
    }
    return false;
  });
})();
