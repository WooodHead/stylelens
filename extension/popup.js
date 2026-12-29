// StyleLens 弹窗控制器：严格使用安全 DOM API（零 innerHTML），所有 Pro 导出在本地即时生成

(function () {
  'use strict';

  const api = typeof browser !== 'undefined' ? browser : chrome;
  const Engine = window.StyleLensEngine;
  const API_ORIGIN = 'https://stylelens.windseed.app';

  const state = {
    tabId: null,
    inspecting: false,
    locked: null,
    scan: null,
    proActive: false,
    keyPrefix: null,
  };

  function el(id) {
    return document.getElementById(id);
  }

  function showStatus(msg, isError) {
    const bar = el('status-bar');
    bar.textContent = msg;
    bar.className = isError ? 'status-bar is-error' : 'status-bar';
    bar.hidden = false;
    clearTimeout(showStatus._t);
    showStatus._t = setTimeout(() => { bar.hidden = true; }, 3200);
  }

  function openUrl(url) {
    if (api.tabs && api.tabs.create) {
      api.tabs.create({ url });
    } else {
      window.open(url, '_blank', 'noopener');
    }
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showStatus(`Copied ${label}.`);
    } catch (_) {
      showStatus('Clipboard permission blocked on this browser context.', true);
    }
  }

  function storageGet(keys) {
    return new Promise((resolve) => {
      try {
        const res = api.storage.local.get(keys, (data) => resolve(data || {}));
        if (res && typeof res.then === 'function') res.then(resolve).catch(() => resolve({}));
      } catch (_) {
        resolve({});
      }
    });
  }

  function storageSet(obj) {
    return new Promise((resolve) => {
      try {
        const res = api.storage.local.set(obj, () => resolve());
        if (res && typeof res.then === 'function') res.then(resolve).catch(() => resolve());
      } catch (_) {
        resolve();
      }
    });
  }

  async function getActiveTab() {
    const tabs = await new Promise((resolve) => {
      try {
        const r = api.tabs.query({ active: true, currentWindow: true }, (list) => resolve(list || []));
        if (r && typeof r.then === 'function') r.then(resolve).catch(() => resolve([]));
      } catch (_) {
        resolve([]);
      }
    });
    return tabs[0] || null;
  }

  async function ensureInjected(tabId) {
    if (!api.scripting || !api.scripting.executeScript) {
      throw new Error('Scripting API unavailable on this tab.');
    }
    const exec = api.scripting.executeScript({
      target: { tabId },
      files: ['lib/engine.js', 'content.js'],
    });
    if (exec && typeof exec.then === 'function') await exec;
  }

  async function sendToTab(tabId, message) {
    await ensureInjected(tabId);
    return new Promise((resolve, reject) => {
      try {
        const r = api.tabs.sendMessage(tabId, message, (resp) => {
          if (api.runtime.lastError) reject(new Error(api.runtime.lastError.message));
          else resolve(resp);
        });
        if (r && typeof r.then === 'function') r.then(resolve).catch(reject);
      } catch (err) {
        reject(err);
      }
    });
  }

  function updateProUi() {
    const badge = el('tier-badge');
    const pill = el('license-state-pill');
    const cta = el('tokens-cta');
    const deact = el('btn-deactivate');
    const desc = el('license-desc');

    if (state.proActive) {
      badge.textContent = 'Pro';
      badge.className = 'tier-badge tier-pro';
      pill.textContent = 'Pro Active';
      cta.hidden = true;
      deact.hidden = false;
      desc.textContent = `Active lifetime license (${state.keyPrefix || 'SL-PRO'}). All exports, Tailwind conversion, WCAG reports, and SVG extraction are unlocked.`;
    } else {
      badge.textContent = 'Free';
      badge.className = 'tier-badge tier-free';
      pill.textContent = 'Free';
      cta.hidden = false;
      deact.hidden = true;
      desc.textContent = 'Enter your SL-PRO license key to unlock full design token exports, Tailwind conversion, WCAG CSV/Markdown reports, and SVG extraction forever.';
    }
    renderLocked();
    renderScan();
  }

  function renderLocked() {
    const summary = el('locked-summary');
    const cssBox = el('locked-css');
    const copyCssBtn = el('btn-copy-css');
    const twBox = el('tailwind-box');
    const twBtn = el('btn-copy-tailwind');

    if (!state.locked) {
      summary.textContent = 'No element locked yet. Start the inspector and click any element on the page.';
      cssBox.hidden = true;
      copyCssBtn.disabled = true;
      twBox.textContent = 'Lock an element first to convert computed CSS into clean Tailwind classes.';
      twBtn.disabled = true;
      return;
    }

    const snap = state.locked;
    const row = document.createElement('div');
    row.className = 'meta-kv';
    const sel = document.createElement('strong');
    sel.textContent = `${snap.selector} (${snap.width}×${snap.height})`;
    const font = document.createElement('span');
    font.textContent = `${snap.fontFamily} ${snap.fontSize}`;
    const pill = document.createElement('span');
    pill.className = snap.contrast && snap.contrast.passes ? 'badge-pass' : 'badge-fail';
    pill.textContent = snap.contrast ? `${snap.contrast.ratio}:1 ${snap.contrast.label}` : '';
    row.append(sel, font, pill);
    summary.replaceChildren(row);

    cssBox.textContent = snap.cleanCss || '';
    cssBox.hidden = false;
    copyCssBtn.disabled = false;

    const allClasses = (snap.tailwind || '').split(/\s+/).filter(Boolean);
    if (state.proActive) {
      twBox.textContent = allClasses.join(' ') || '(no mapped utility classes)';
      twBtn.textContent = 'Copy Full Tailwind Classes';
      twBtn.disabled = allClasses.length === 0;
    } else {
      const preview = allClasses.slice(0, 3).join(' ');
      const rest = Math.max(0, allClasses.length - 3);
      twBox.textContent = `${preview}${rest > 0 ? ` ... (+${rest} more classes locked in Pro)` : ''}`;
      twBtn.textContent = 'Unlock Full Tailwind — $19 Pro';
      twBtn.disabled = false;
    }
  }

  function renderScan() {
    const colorsEl = el('snapshot-colors');
    const fontsEl = el('snapshot-fonts');
    const tokensStats = el('tokens-stats');
    const tokensPreview = el('tokens-preview');
    const auditStats = el('audit-stats');
    const auditList = el('audit-list');
    const csvBtn = el('btn-dl-csv');
    const mdBtn = el('btn-dl-md');
    const svgCount = el('svg-count');
    const svgList = el('svg-list');

    if (!state.scan) return;
    const s = state.scan;

    const colorChips = (s.colors || []).slice(0, 6).map((c) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'swatch-chip';
      const dot = document.createElement('span');
      dot.className = 'swatch-dot';
      dot.style.background = c.hex;
      const label = document.createElement('span');
      label.textContent = c.hex;
      chip.append(dot, label);
      chip.addEventListener('click', () => copyText(c.hex, c.hex));
      return chip;
    });
    colorsEl.replaceChildren(...colorChips);

    const fontItems = (s.fonts || []).slice(0, 3).map((f) => {
      const line = document.createElement('div');
      line.textContent = `Font: ${f.name} (${f.count} nodes)`;
      return line;
    });
    fontsEl.replaceChildren(...fontItems);

    tokensStats.textContent = `${(s.colors || []).length} colors · ${(s.fonts || []).length} fonts · ${(s.radii || []).length} radii · ${(s.spacing || []).length} spacing tokens`;
    const cssLines = (s.exports && s.exports.cssVars ? s.exports.cssVars.split('\n') : []);
    if (state.proActive) {
      tokensPreview.textContent = s.exports.cssVars;
    } else {
      const snippet = cssLines.slice(0, 4).join('\n');
      tokensPreview.textContent = `${snippet}\n  /* ... full tokens unlocked in Pro ($19 one-time) */\n}`;
    }
    tokensPreview.hidden = false;

    const total = s.audit ? s.audit.total : 0;
    const failed = s.audit ? s.audit.failed : 0;
    auditStats.textContent = `Checked ${total} text nodes · ${total - failed} passing · ${failed} failing WCAG`;

    const shownRows = (s.audit ? s.audit.rows : []).slice(0, state.proActive ? 6 : 2).map((r) => {
      const row = document.createElement('div');
      row.className = 'audit-row';
      const left = document.createElement('span');
      left.textContent = `${r.selector} (${r.fgHex}/${r.bgHex})`;
      const right = document.createElement('span');
      right.className = r.passes ? 'badge-pass' : 'badge-fail';
      right.textContent = `${r.ratio}:1 ${r.label}`;
      row.append(left, right);
      return row;
    });
    auditList.replaceChildren(...shownRows);
    csvBtn.disabled = total === 0;
    mdBtn.disabled = total === 0;
    csvBtn.textContent = state.proActive ? 'Download CSV' : 'CSV Report (Pro)';
    mdBtn.textContent = state.proActive ? 'Download Markdown' : 'Markdown (Pro)';

    svgCount.textContent = String(s.svgCount || 0);
    if (!s.svgs || s.svgs.length === 0) {
      svgList.textContent = 'No inline SVG assets detected on this page.';
    } else {
      const svgRows = s.svgs.slice(0, 5).map((item) => {
        const row = document.createElement('div');
        row.className = 'svg-row';
        const info = document.createElement('span');
        info.textContent = `SVG #${item.index} · ${item.width}×${item.height} (${item.bytes}B)`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-ghost btn-sm';
        btn.textContent = state.proActive ? 'Copy SVG' : 'Pro';
        btn.addEventListener('click', () => {
          if (!state.proActive) {
            openUrl(`${API_ORIGIN}/#pricing`);
            return;
          }
          copyText(item.markup, `SVG #${item.index}`);
        });
        row.append(info, btn);
        return row;
      });
      svgList.replaceChildren(...svgRows);
    }
  }

  async function runScan() {
    try {
      const tab = await getActiveTab();
      if (!tab || !tab.id) return showStatus('Open a regular web page to scan.', true);
      const res = await sendToTab(tab.id, { action: 'SCAN_PAGE_TOKENS' });
      if (!res || !res.ok) return showStatus((res && res.error) || 'Unable to scan this page.', true);
      state.scan = res;
      renderScan();
      showStatus(`Scanned ${res.scannedNodes} visible elements.`);
    } catch (err) {
      showStatus('Cannot run on restricted browser pages.', true);
    }
  }

  function wireTabs() {
    document.querySelectorAll('.tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const target = tabBtn.dataset.tab;
        document.querySelectorAll('.tab').forEach((b) => {
          const active = b.dataset.tab === target;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        document.querySelectorAll('.panel').forEach((p) => {
          p.hidden = p.id !== `panel-${target}`;
        });
      });
    });
  }

  async function init() {
    wireTabs();

    const saved = await storageGet(['stylelensLicense', 'lastLockedElement']);
    if (saved.lastLockedElement) state.locked = saved.lastLockedElement;
    if (saved.stylelensLicense && saved.stylelensLicense.active) {
      state.proActive = true;
      state.keyPrefix = saved.stylelensLicense.keyPrefix;
    }
    updateProUi();

    try {
      const tab = await getActiveTab();
      if (tab && tab.id) {
        state.tabId = tab.id;
        const st = await sendToTab(tab.id, { action: 'GET_STATE' }).catch(() => null);
        if (st && st.ok) {
          state.inspecting = Boolean(st.active);
          if (st.lastLocked) state.locked = st.lastLocked;
          el('btn-toggle-inspect').textContent = state.inspecting ? 'Stop Inspector' : 'Start Hover Inspector';
          renderLocked();
        }
      }
    } catch (_) {
      // 忽略内部页面注入限制
    }

    el('btn-toggle-inspect').addEventListener('click', async () => {
      try {
        const tab = await getActiveTab();
        if (!tab || !tab.id) return showStatus('Open a regular web page first.', true);
        const action = state.inspecting ? 'STOP_INSPECT' : 'START_INSPECT';
        const res = await sendToTab(tab.id, { action });
        state.inspecting = Boolean(res && res.active);
        if (res && res.lastLocked) state.locked = res.lastLocked;
        el('btn-toggle-inspect').textContent = state.inspecting ? 'Stop Inspector' : 'Start Hover Inspector';
        renderLocked();
        if (state.inspecting) {
          showStatus('Inspector active. Hover and click any element on the page.');
        }
      } catch (_) {
        showStatus('Cannot inspect internal browser pages.', true);
      }
    });

    el('btn-copy-css').addEventListener('click', () => {
      if (state.locked && state.locked.cleanCss) copyText(state.locked.cleanCss, 'CSS block');
    });

    el('btn-scan-page').addEventListener('click', runScan);
    el('btn-rescan-tokens').addEventListener('click', runScan);

    document.querySelectorAll('.export-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.proActive) {
          openUrl(`${API_ORIGIN}/#pricing`);
          return;
        }
        if (!state.scan || !state.scan.exports) {
          showStatus('Click Rescan first to extract page tokens.', true);
          return;
        }
        const key = btn.dataset.export;
        const text = state.scan.exports[key];
        const names = {
          cssVars: ['design-tokens.css', 'text/css'],
          tailwindV4: ['tailwind-theme.css', 'text/css'],
          tailwindV3: ['tailwind.config.js', 'text/javascript'],
          w3cJson: ['design-tokens.json', 'application/json'],
        };
        const [fname, mime] = names[key] || ['tokens.txt', 'text/plain'];
        copyText(text, btn.textContent);
        downloadFile(fname, text, mime);
      });
    });

    el('btn-copy-tailwind').addEventListener('click', () => {
      if (!state.proActive) {
        openUrl(`${API_ORIGIN}/#pricing`);
        return;
      }
      if (state.locked && state.locked.tailwind) copyText(state.locked.tailwind, 'Tailwind classes');
    });

    el('btn-dl-csv').addEventListener('click', () => {
      if (!state.proActive) { openUrl(`${API_ORIGIN}/#pricing`); return; }
      if (!state.scan || !state.scan.audit) return;
      const csv = Engine.buildContrastAuditCsv(state.scan.audit.rows);
      downloadFile('wcag-contrast-audit.csv', csv, 'text/csv;charset=utf-8');
      showStatus('Downloaded WCAG CSV report.');
    });

    el('btn-dl-md').addEventListener('click', () => {
      if (!state.proActive) { openUrl(`${API_ORIGIN}/#pricing`); return; }
      if (!state.scan || !state.scan.audit) return;
      const md = Engine.buildContrastAuditMarkdown(state.scan.audit.rows, state.scan.url);
      downloadFile('wcag-contrast-audit.md', md, 'text/markdown;charset=utf-8');
      showStatus('Downloaded WCAG Markdown report.');
    });

    document.querySelectorAll('.open-pricing').forEach((btn) => {
      btn.addEventListener('click', () => openUrl(`${API_ORIGIN}/#pricing`));
    });
    el('btn-open-account').addEventListener('click', () => openUrl(`${API_ORIGIN}/account`));

    el('btn-activate').addEventListener('click', async () => {
      const key = el('license-input').value.trim();
      if (!key) return showStatus('Paste your SL-PRO license key first.', true);
      try {
        const resp = await fetch(`${API_ORIGIN}/api/license/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ licenseKey: key }),
        });
        const data = await resp.json();
        if (!resp.ok || !data.valid) {
          return showStatus(data.error || 'License key is invalid or revoked.', true);
        }
        state.proActive = true;
        state.keyPrefix = data.keyPrefix;
        await storageSet({
          stylelensLicense: {
            active: true,
            keyPrefix: data.keyPrefix,
            verifiedAt: data.verifiedAt,
          },
        });
        el('license-input').value = '';
        updateProUi();
        showStatus('Pro Lifetime license activated.');
      } catch (_) {
        showStatus('Could not reach license server. Check your connection.', true);
      }
    });

    el('btn-deactivate').addEventListener('click', async () => {
      state.proActive = false;
      state.keyPrefix = null;
      await storageSet({ stylelensLicense: { active: false } });
      updateProUi();
      showStatus('Removed saved license key from this browser.');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
