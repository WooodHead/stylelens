// StyleLens 页面渲染层：独立暖纸白(#FAFAF8) + 深墨色(#14161A) + 翠青(#0F766E) + 琥珀(#D97706)视觉体系
// 零左侧彩条、零卡片套卡片，首屏内置无需安装的实时网页地址设计变量与对比度检测台。

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SHARED_STYLES = `
:root {
  --paper: #fafaf8;
  --surface: #ffffff;
  --ink: #14161a;
  --muted: #525866;
  --line: #e4e4dd;
  --teal: #0f766e;
  --teal-dark: #0d5d57;
  --teal-soft: #ecfdf5;
  --amber: #d97706;
  --amber-dark: #b45309;
  --amber-soft: #fffbeb;
  --code-bg: #14161a;
  --code-fg: #e8edf2;
  --font-display: "Space Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-sans);
  line-height: 1.55;
  overflow-x: clip;
}
a { color: var(--teal); text-decoration: none; }
a:hover { text-decoration: underline; }
.wrap { width: min(1100px, 100% - 36px); margin: 0 auto; }
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 0;
  gap: 16px;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--ink);
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 18px;
  letter-spacing: -0.02em;
  text-decoration: none;
  white-space: nowrap;
}
.brand img { border-radius: 7px; display: block; }
.nav-links {
  display: flex;
  align-items: center;
  gap: 20px;
  font-size: 14px;
  font-weight: 500;
}
.nav-links a { color: var(--muted); white-space: nowrap; }
.nav-links a:hover { color: var(--ink); text-decoration: none; }
.nav-links a.btn-teal, .nav-links a.btn-teal:hover { color: #ffffff; }
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 20px;
  border-radius: 9px;
  border: 1px solid transparent;
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  text-decoration: none;
  transition: background 140ms ease, border-color 140ms ease;
}
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn:hover { text-decoration: none; }
.btn-teal { background: var(--teal); color: #ffffff; }
.btn-teal:hover:not(:disabled) { background: var(--teal-dark); }
.btn-amber { background: var(--amber); color: #ffffff; }
.btn-amber:hover:not(:disabled) { background: var(--amber-dark); }
.btn-outline { background: var(--surface); color: var(--ink); border-color: var(--line); }
.btn-outline:hover:not(:disabled) { background: #f3f3ee; }
.btn-sm { padding: 8px 13px; font-size: 13px; }
.btn-xs { padding: 5px 10px; font-size: 12px; border-radius: 7px; }
.hero {
  display: grid;
  grid-template-columns: minmax(0, 0.96fr) minmax(0, 1.04fr);
  gap: 40px;
  align-items: start;
  padding: 40px 0 56px;
}
.eyebrow {
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--teal);
  letter-spacing: 0.03em;
  margin-bottom: 14px;
}
h1 {
  margin: 0 0 18px;
  font-family: var(--font-display);
  font-size: clamp(32px, 4.4vw, 50px);
  line-height: 1.08;
  letter-spacing: -0.035em;
  font-style: normal;
  overflow-wrap: anywhere;
  min-width: 0;
}
.lead {
  margin: 0 0 26px;
  font-size: 16.5px;
  color: var(--muted);
  max-width: 50ch;
}
.hero-cta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.meta-note { margin: 14px 0 0; font-size: 13px; color: var(--muted); }
.workbench {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.wb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.wb-title {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}
.url-form {
  display: flex;
  gap: 8px;
  align-items: center;
}
.url-input {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 13px;
}
.url-input:focus { outline: 2px solid var(--teal); outline-offset: 1px; }
.sample-controls { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
.try-label { font-size: 12px; color: var(--muted); }
.preset-btn {
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  font-family: var(--font-mono);
  background: var(--paper);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
}
.preset-btn:hover { background: #efefe9; }
.preset-btn.is-active { background: var(--ink); color: #ffffff; border-color: var(--ink); }
.stats-bar {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
  background: var(--paper);
  padding: 8px 10px;
  border-radius: 8px;
}
.swatch-row { display: flex; flex-wrap: wrap; gap: 6px; }
.swatch-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 7px;
  background: var(--paper);
  color: var(--ink);
  border: 1px solid var(--line);
  font-family: var(--font-mono);
  font-size: 11px;
  cursor: pointer;
  white-space: nowrap;
}
.swatch-dot {
  width: 11px;
  height: 11px;
  border-radius: 3px;
  border: 1px solid rgba(0, 0, 0, 0.14);
}
.font-row { display: flex; flex-wrap: wrap; gap: 6px; }
.font-pill {
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--teal-soft);
  color: var(--teal-dark);
  font-size: 11.5px;
  font-weight: 600;
}
.fmt-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.code-out {
  margin: 0;
  padding: 13px;
  background: var(--code-bg);
  color: var(--code-fg);
  border-radius: 10px;
  font-family: var(--font-mono);
  font-size: 11.5px;
  line-height: 1.5;
  overflow-x: auto;
  max-height: 210px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
}
.action-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.audit-mini { display: flex; flex-direction: column; gap: 5px; }
.audit-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 6px 9px;
  border-radius: 7px;
  background: var(--paper);
  font-family: var(--font-mono);
  font-size: 11px;
}
.contrast-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}
.pill-pass { background: var(--teal-soft); color: var(--teal-dark); }
.pill-fail { background: #fef2f2; color: #991b1b; }
.pill-pro { background: var(--amber-soft); color: #92400e; }
.key-inline { display: flex; gap: 7px; align-items: center; padding-top: 4px; }
.link-btn {
  appearance: none;
  background: transparent;
  border: 0;
  padding: 0;
  color: var(--teal);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.upsell-note {
  padding: 10px 12px;
  border-radius: 9px;
  background: var(--amber-soft);
  color: #78350f;
  font-size: 12.5px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
section.band { padding: 52px 0; }
.band-head { max-width: 60ch; margin-bottom: 28px; }
h2 {
  margin: 0 0 10px;
  font-family: var(--font-display);
  font-size: clamp(26px, 3vw, 34px);
  letter-spacing: -0.025em;
  line-height: 1.15;
  font-style: normal;
}
.band-head p { margin: 0; color: var(--muted); font-size: 16px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; }
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 24px;
}
.card h3 { margin: 0 0 8px; font-size: 17px; font-family: var(--font-display); font-style: normal; }
.card p { margin: 0; font-size: 14px; color: var(--muted); }
.price-num {
  font-family: var(--font-display);
  font-size: 40px;
  font-weight: 700;
  letter-spacing: -0.03em;
  margin: 10px 0 4px;
}
.price-sub { font-size: 13px; color: var(--muted); margin: 0 0 18px; }
ul.feat { list-style: none; padding: 0; margin: 0 0 22px; display: flex; flex-direction: column; gap: 9px; font-size: 14px; }
ul.feat li::before { content: "✓ "; color: var(--teal); font-weight: 700; }
.status-msg { margin-top: 4px; font-size: 13px; color: var(--muted); min-height: 18px; }
.status-msg.err { color: #b91c1c; }
.key-box {
  padding: 14px;
  background: var(--code-bg);
  color: #a7f3d0;
  border-radius: 9px;
  font-family: var(--font-mono);
  font-size: 14px;
  word-break: break-all;
  margin: 12px 0;
}
.doc { max-width: 72ch; padding: 36px 0 64px; }
.doc h1 { font-size: 34px; margin-bottom: 14px; }
.doc h2 { font-size: 20px; margin-top: 28px; }
.doc p, .doc li { color: var(--muted); font-size: 15px; }
footer {
  padding: 36px 0 46px;
  border-top: 1px solid var(--line);
  margin-top: 40px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  font-size: 13px;
  color: var(--muted);
}
.foot-links { display: flex; flex-wrap: wrap; gap: 18px; }
.foot-links a { color: var(--muted); white-space: nowrap; }
@media (max-width: 860px) {
  .hero { grid-template-columns: minmax(0, 1fr); gap: 28px; padding: 26px 0 42px; }
  .grid-3, .grid-2 { grid-template-columns: minmax(0, 1fr); }
  .url-form { flex-direction: column; align-items: stretch; }
  .nav-links { gap: 12px; font-size: 13px; }
  .nav-links .hide-sm { display: none; }
}
`;

function layout(title: string, description: string, body: string, script = ''): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="icon" type="image/png" href="/icon-32.png">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="https://stylelens.windseed.app/icon-128.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <div class="wrap">
    <header class="nav">
      <a class="brand" href="/">
        <img src="/icon-32.png" alt="StyleLens" width="28" height="28">
        <span>StyleLens</span>
      </a>
      <nav class="nav-links" aria-label="Primary">
        <a class="hide-sm" href="/#features">Features</a>
        <a href="/#pricing">Pricing</a>
        <a href="/account">Account</a>
        <a class="btn btn-teal btn-sm" href="/#pricing">Pro · $19</a>
      </nav>
    </header>
    ${body}
    <footer>
      <span>StyleLens by WindSeed — Public URL scans run on demand and are never stored.</span>
      <div class="foot-links">
        <a href="/account">Account</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="https://github.com/WooodHead/stylelens">GitHub</a>
      </div>
    </footer>
  </div>
  ${script ? `<script>${script}</script>` : ''}
</body>
</html>`;
}

export function renderLandingPage(amoUrl: string): string {
  const safeAmo = escapeHtml(amoUrl);
  const body = `
    <main>
      <section class="hero">
        <div>
          <span class="eyebrow">WEB URL INSPECTOR + FIREFOX &amp; CHROMIUM EXTENSION</span>
          <h1>Extract CSS, Tailwind tokens &amp; WCAG audits from any URL.</h1>
          <p class="lead">Paste any public website to extract colors, fonts, spacing, radii, WCAG 2.1 contrast ratios, and inline SVGs instantly — zero install required on Chrome, Safari, Firefox, or mobile. Also includes the local browser extension bundle.</p>
          <div class="hero-cta">
            <button type="button" class="btn btn-amber" id="hero-buy-btn">Unlock Pro — $19 Lifetime</button>
            <a class="btn btn-outline" href="${safeAmo}">Download Extension (v1.0.0)</a>
          </div>
          <p class="meta-note">Free preview on any URL forever. One-time $19 Pro key unlocks both the Web Inspector exports and the browser extension — zero subscriptions.</p>
          <div id="hero-status" class="status-msg"></div>
        </div>

        <div class="workbench" id="live-inspector" aria-label="Live URL Design-Token Inspector">
          <div class="wb-head">
            <span class="wb-title">LIVE URL INSPECTOR</span>
            <span id="wb-tier-pill" class="contrast-pill pill-pass">FREE PREVIEW</span>
          </div>

          <form class="url-form" id="inspect-form">
            <input id="inspect-url" class="url-input" type="text" placeholder="https://tailwindcss.com" value="https://stylelens.windseed.app" autocomplete="off" spellcheck="false" aria-label="Website URL to inspect">
            <button type="submit" class="btn btn-teal btn-sm" id="btn-inspect">Inspect URL</button>
          </form>

          <div class="sample-controls" role="group" aria-label="Quick try websites">
            <span class="try-label">Try:</span>
            <button type="button" class="preset-btn is-active" data-url="https://stylelens.windseed.app">stylelens</button>
            <button type="button" class="preset-btn" data-url="https://tailwindcss.com">tailwindcss.com</button>
            <button type="button" class="preset-btn" data-url="https://linear.app">linear.app</button>
          </div>

          <div id="wb-status" class="status-msg">Enter any public website URL above and click Inspect URL.</div>
          <div id="wb-stats" class="stats-bar" hidden></div>
          <div id="wb-colors" class="swatch-row"></div>
          <div id="wb-fonts" class="font-row"></div>

          <div class="fmt-tabs" role="tablist" aria-label="Export formats">
            <button type="button" class="preset-btn is-active" data-fmt="cssVars">:root CSS</button>
            <button type="button" class="preset-btn" data-fmt="tailwindV4">Tailwind v4</button>
            <button type="button" class="preset-btn" data-fmt="tailwindV3">Tailwind v3</button>
            <button type="button" class="preset-btn" data-fmt="w3cJson">W3C JSON</button>
          </div>

          <pre id="wb-code" class="code-out">/* Sample CSS custom properties output */
:root {
  --color-1: #0F766E;
  --color-2: #14161A;
  --color-3: #FAFAF8;
  --font-sans: "Space Grotesk", sans-serif;
}</pre>

          <div class="action-row">
            <button type="button" class="btn btn-outline btn-xs" id="btn-copy-fmt">Copy Export</button>
            <button type="button" class="btn btn-outline btn-xs" id="btn-dl-csv">Contrast CSV</button>
            <button type="button" class="btn btn-outline btn-xs" id="btn-dl-md">Contrast Markdown</button>
            <button type="button" class="btn btn-outline btn-xs" id="btn-copy-svg">SVGs</button>
          </div>

          <div id="wb-audit" class="audit-mini"></div>

          <div id="wb-upsell" class="upsell-note" hidden>
            <span id="wb-upsell-text">Full 4-format exports, audit downloads &amp; SVG markup require a one-time $19 Pro key.</span>
            <button type="button" class="btn btn-amber btn-xs" id="btn-upsell-buy">Unlock $19</button>
          </div>

          <div>
            <button type="button" class="link-btn" id="btn-toggle-key">Have an SL-PRO key? Activate on web</button>
            <div class="key-inline" id="key-inline-box" hidden>
              <input id="web-key-input" class="url-input" type="text" placeholder="SL-PRO-..." autocomplete="off" spellcheck="false" aria-label="StyleLens Pro license key">
              <button type="button" class="btn btn-teal btn-xs" id="btn-web-activate">Activate</button>
            </div>
          </div>
        </div>
      </section>

      <section id="features" class="band">
        <div class="band-head">
          <h2>Built for frontend engineers, designers &amp; agencies.</h2>
          <p>Use the live Web URL Inspector anywhere right now, or run the local extension for element-by-element hover inspection.</p>
        </div>
        <div class="grid-3">
          <article class="card">
            <h3>Zero-Install URL Scan</h3>
            <p>Fetch public HTML and stylesheets on demand to pull exact HEX palettes, Google and CSS font families, border radii, and spacing scales in seconds.</p>
          </article>
          <article class="card">
            <h3>4 Design-Token Exports</h3>
            <p>Generate ready-to-paste CSS Custom Properties, Tailwind v4 @theme blocks, Tailwind v3 configs, and W3C Design Tokens JSON in one click.</p>
          </article>
          <article class="card">
            <h3>Contrast Matrix &amp; SVGs</h3>
            <p>Spot failing WCAG 2.1 AA/AAA color pairs sorted worst-first. Export CSV or Markdown client audit reports and copy detected inline SVG icons.</p>
          </article>
        </div>
      </section>

      <section id="pricing" class="band">
        <div class="band-head">
          <h2>Simple one-time pricing. Pay once, keep forever.</h2>
          <p>One SL-PRO license key unlocks full exports on both the Web URL Inspector and the Firefox/Chromium extension.</p>
        </div>
        <div class="grid-2">
          <article class="card">
            <h3>Free Preview</h3>
            <div class="price-num">$0</div>
            <p class="price-sub">No account required</p>
            <ul class="feat">
              <li>Live URL design-token preview on any browser</li>
              <li>Top 6 colors (click to copy HEX) &amp; top 4 fonts</li>
              <li>Sample CSS custom properties snippet</li>
              <li>Top 3 WCAG 2.1 contrast findings &amp; SVG count</li>
              <li>Free core hover inspector in the browser extension</li>
            </ul>
            <a class="btn btn-outline" href="#live-inspector">Try Live Inspector</a>
          </article>

          <article class="card">
            <h3>Pro Lifetime</h3>
            <div class="price-num">$19</div>
            <p class="price-sub">One-time payment · lifetime updates</p>
            <ul class="feat">
              <li>Everything in Free Preview (Web + Extension)</li>
              <li>Full 24-color, 8-font, radius &amp; spacing extraction</li>
              <li>Copy &amp; download :root CSS, Tailwind v4, v3 &amp; W3C JSON</li>
              <li>Full WCAG contrast audit CSV &amp; Markdown reports</li>
              <li>One-click inline SVG markup copy &amp; Tailwind classes</li>
            </ul>
            <button type="button" class="btn btn-amber" id="pricing-buy-btn">Buy Pro Lifetime — $19</button>
            <div id="pricing-status" class="status-msg"></div>
          </article>
        </div>
      </section>
    </main>
  `;

  const script = `
(function() {
  var lastData = null;
  var activeFmt = 'cssVars';
  var savedKey = '';
  try { savedKey = localStorage.getItem('stylelens_pro_key') || ''; } catch (e) {}

  function el(id) { return document.getElementById(id); }

  function setStatus(msg, isErr) {
    var box = el('wb-status');
    box.textContent = msg;
    box.className = isErr ? 'status-msg err' : 'status-msg';
  }

  function downloadFile(name, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
  }

  function triggerUpsell(reason) {
    el('wb-upsell-text').textContent = reason;
    el('wb-upsell').hidden = false;
    fetch('/api/upsell-event', { method: 'POST' }).catch(function() {});
  }

  async function copyStr(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied ' + label + '.', false);
    } catch (e) {
      setStatus('Clipboard blocked. Select and copy manually.', true);
    }
  }

  function renderCode() {
    if (!lastData) return;
    if (lastData.proUnlocked && lastData.exports && lastData.exports[activeFmt]) {
      el('wb-code').textContent = lastData.exports[activeFmt];
      return;
    }
    if (activeFmt === 'cssVars') {
      el('wb-code').textContent = lastData.exportsPreview || '';
    } else {
      var names = { tailwindV4: 'Tailwind v4 @theme', tailwindV3: 'Tailwind v3 config', w3cJson: 'W3C Design Tokens JSON' };
      el('wb-code').textContent = '/* ' + (names[activeFmt] || activeFmt) + ' is included in Pro Lifetime ($19 one-time). */\\n' + (lastData.exportsPreview || '');
    }
  }

  function renderResult(data) {
    lastData = data;
    var pill = el('wb-tier-pill');
    if (data.proUnlocked) {
      pill.textContent = 'PRO ACTIVE';
      pill.className = 'contrast-pill pill-pro';
      el('wb-upsell').hidden = true;
    } else {
      pill.textContent = 'FREE PREVIEW';
      pill.className = 'contrast-pill pill-pass';
    }

    var s = data.stats || {};
    var statsBar = el('wb-stats');
    statsBar.hidden = false;
    statsBar.textContent = (s.colorCount || 0) + ' colors · ' + (s.fontCount || 0) + ' fonts · ' + (s.radiusCount || 0) + ' radii · ' + (s.spacingCount || 0) + ' spacing · ' + (s.svgCount || 0) + ' SVGs · ' + (s.contrastFailing || 0) + ' failing AA';

    var colorWrap = el('wb-colors');
    var colorEls = (data.colors || []).map(function(c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-chip';
      var dot = document.createElement('span');
      dot.className = 'swatch-dot';
      dot.style.background = c.hex;
      var txt = document.createElement('span');
      txt.textContent = c.hex;
      btn.appendChild(dot);
      btn.appendChild(txt);
      btn.addEventListener('click', function() { copyStr(c.hex, c.hex); });
      return btn;
    });
    colorWrap.replaceChildren.apply(colorWrap, colorEls);

    var fontWrap = el('wb-fonts');
    var fontEls = (data.fonts || []).map(function(f) {
      var sp = document.createElement('span');
      sp.className = 'font-pill';
      sp.textContent = f.name;
      return sp;
    });
    fontWrap.replaceChildren.apply(fontWrap, fontEls);

    var auditWrap = el('wb-audit');
    var rows = (data.contrastRows || []).slice(0, data.proUnlocked ? 6 : 3).map(function(r) {
      var line = document.createElement('div');
      line.className = 'audit-line';
      var left = document.createElement('span');
      left.textContent = r.fgHex + ' on ' + r.bgHex;
      var right = document.createElement('span');
      right.className = 'contrast-pill ' + (r.passes ? 'pill-pass' : 'pill-fail');
      right.textContent = r.ratio + ':1 ' + r.label;
      line.appendChild(left);
      line.appendChild(right);
      return line;
    });
    auditWrap.replaceChildren.apply(auditWrap, rows);
    el('btn-copy-svg').textContent = 'SVGs (' + (s.svgCount || 0) + ')';
    renderCode();
  }

  async function runInspect(targetUrl) {
    var btn = el('btn-inspect');
    btn.disabled = true;
    btn.textContent = 'Scanning...';
    setStatus('Fetching public HTML & stylesheets from ' + targetUrl + '...', false);
    try {
      var resp = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl, licenseKey: savedKey })
      });
      var data = await resp.json();
      if (!resp.ok || !data.ok) {
        setStatus(data.error || 'Could not inspect this URL.', true);
        return;
      }
      renderResult(data);
      setStatus('Extracted tokens from ' + data.url + ' (' + (data.stats.stylesheetsFetched || 0) + ' stylesheet(s)).', false);
    } catch (e) {
      setStatus('Network error while scanning website.', true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Inspect URL';
    }
  }

  async function startCheckout(statusId) {
    var box = el(statusId);
    box.className = 'status-msg';
    box.textContent = 'Opening secure checkout...';
    try {
      var resp = await fetch('/api/account/guest-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: 'stylelens', planSlug: 'pro' })
      });
      var data = await resp.json();
      var checkoutUrl = data.checkoutUrl || data.url;
      if (!resp.ok || !checkoutUrl) {
        box.className = 'status-msg err';
        box.textContent = data.error || 'Checkout could not be started. Try again shortly.';
        return;
      }
      window.location.href = checkoutUrl;
    } catch (e) {
      box.className = 'status-msg err';
      box.textContent = 'Network error while opening checkout.';
    }
  }

  el('inspect-form').addEventListener('submit', function(e) {
    e.preventDefault();
    var u = el('inspect-url').value.trim();
    if (!u) return setStatus('Enter a public website URL first.', true);
    runInspect(u);
  });

  document.querySelectorAll('.sample-controls .preset-btn').forEach(function(b) {
    b.addEventListener('click', function() {
      document.querySelectorAll('.sample-controls .preset-btn').forEach(function(x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      var u = b.getAttribute('data-url');
      el('inspect-url').value = u;
      runInspect(u);
    });
  });

  document.querySelectorAll('.fmt-tabs .preset-btn').forEach(function(b) {
    b.addEventListener('click', function() {
      document.querySelectorAll('.fmt-tabs .preset-btn').forEach(function(x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      activeFmt = b.getAttribute('data-fmt');
      renderCode();
    });
  });

  el('btn-copy-fmt').addEventListener('click', function() {
    if (!lastData) return setStatus('Inspect a URL first.', true);
    if (!lastData.proUnlocked) {
      triggerUpsell('Full 4-format token exports require a $19 one-time Pro Lifetime key.');
      return;
    }
    copyStr(lastData.exports[activeFmt] || '', activeFmt);
  });

  el('btn-dl-csv').addEventListener('click', function() {
    if (!lastData) return setStatus('Inspect a URL first.', true);
    if (!lastData.proUnlocked) {
      triggerUpsell('Downloadable WCAG contrast CSV audit reports require a $19 one-time Pro Lifetime key.');
      return;
    }
    downloadFile('wcag-contrast-audit.csv', lastData.auditCsv || '', 'text/csv;charset=utf-8');
  });

  el('btn-dl-md').addEventListener('click', function() {
    if (!lastData) return setStatus('Inspect a URL first.', true);
    if (!lastData.proUnlocked) {
      triggerUpsell('Downloadable WCAG contrast Markdown reports require a $19 one-time Pro Lifetime key.');
      return;
    }
    downloadFile('wcag-contrast-audit.md', lastData.auditMarkdown || '', 'text/markdown;charset=utf-8');
  });

  el('btn-copy-svg').addEventListener('click', function() {
    if (!lastData) return setStatus('Inspect a URL first.', true);
    if (!lastData.proUnlocked) {
      triggerUpsell('Inline SVG markup extraction requires a $19 one-time Pro Lifetime key.');
      return;
    }
    var joined = (lastData.svgs || []).map(function(s) { return '<!-- SVG #' + s.index + ' -->\\n' + s.markup; }).join('\\n\\n');
    if (!joined) return setStatus('No inline SVGs found on that page.', false);
    copyStr(joined, (lastData.svgs || []).length + ' SVGs');
  });

  el('btn-toggle-key').addEventListener('click', function() {
    var box = el('key-inline-box');
    box.hidden = !box.hidden;
  });

  el('btn-web-activate').addEventListener('click', async function() {
    var key = el('web-key-input').value.trim();
    if (!key) return setStatus('Paste your SL-PRO license key first.', true);
    try {
      var resp = await fetch('/api/license/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: key })
      });
      var data = await resp.json();
      if (!resp.ok || !data.valid) {
        return setStatus(data.error || 'Invalid or revoked key.', true);
      }
      savedKey = key;
      try { localStorage.setItem('stylelens_pro_key', key); } catch (e) {}
      el('key-inline-box').hidden = true;
      setStatus('Pro Lifetime key activated. Re-running scan to unlock full exports...', false);
      runInspect(el('inspect-url').value.trim() || 'https://stylelens.windseed.app');
    } catch (e) {
      setStatus('Could not reach verification server.', true);
    }
  });

  el('btn-upsell-buy').addEventListener('click', function() { startCheckout('wb-status'); });
  el('hero-buy-btn').addEventListener('click', function() { startCheckout('hero-status'); });
  el('pricing-buy-btn').addEventListener('click', function() { startCheckout('pricing-status'); });
})();
`;

  return layout(
    'StyleLens — Live Web URL CSS, Tailwind & WCAG Token Inspector',
    'Inspect any public website URL to extract colors, fonts, CSS variables, Tailwind v4 @theme tokens, W3C JSON, and WCAG 2.1 contrast audit reports. Free preview; optional $19 one-time Pro Lifetime key.',
    body,
    script,
  );
}

export function renderAccountPage(): string {
  const body = `
    <main class="doc">
      <span class="eyebrow">STYLELENS ACCOUNT</span>
      <h1>Manage your Pro license key</h1>
      <p>Sign in with the Google account email used at checkout to mint or rotate your lifetime <strong>SL-PRO-...</strong> license key for both the Web URL Inspector and the browser extension.</p>

      <section class="card" id="acct-card" style="margin-top:20px;">
        <div id="acct-loading">Checking sign-in status...</div>
        <div id="acct-signed-out" hidden>
          <p style="margin-bottom:16px;">Not signed in yet.</p>
          <a class="btn btn-teal" href="/api/account/google/start?returnTo=%2Faccount">Sign in with Google</a>
        </div>
        <div id="acct-signed-in" hidden>
          <p>Signed in as <strong id="acct-email"></strong></p>
          <p id="acct-entitlement" style="margin-bottom:16px;"></p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="btn btn-amber" id="btn-mint" hidden>Generate Lifetime Key</button>
            <button type="button" class="btn btn-amber" id="btn-buy-acct" hidden>Buy Pro Lifetime — $19</button>
            <button type="button" class="btn btn-outline" id="btn-logout">Sign out</button>
          </div>
          <div id="key-panel" hidden>
            <div class="key-box" id="key-value"></div>
            <button type="button" class="btn btn-teal btn-sm" id="btn-copy-key">Copy License Key</button>
            <p class="meta-note">Save this key — generating a new one revokes the previous key. Paste it in the Web URL Inspector or the extension <strong>Pro</strong> tab.</p>
          </div>
          <div id="acct-status" class="status-msg"></div>
        </div>
      </section>
    </main>
  `;

  const script = `
(function() {
  async function loadAccount() {
    var loading = document.getElementById('acct-loading');
    var outBox = document.getElementById('acct-signed-out');
    var inBox = document.getElementById('acct-signed-in');
    try {
      var resp = await fetch('/api/account/me?productId=stylelens', { credentials: 'include' });
      var data = await resp.json();
      loading.hidden = true;
      if (!data.signedIn || !data.user) {
        outBox.hidden = false;
        return;
      }
      inBox.hidden = false;
      document.getElementById('acct-email').textContent = data.user.email || '';
      var active = Boolean(data.entitlement && data.entitlement.active);
      document.getElementById('acct-entitlement').textContent = active
        ? 'Plan status: Pro Lifetime Active'
        : 'Plan status: Free (no Pro Lifetime license found on this email)';
      document.getElementById('btn-mint').hidden = !active;
      document.getElementById('btn-buy-acct').hidden = active;
    } catch (e) {
      loading.textContent = 'Could not load account status. Refresh to retry.';
    }
  }

  document.getElementById('btn-mint').addEventListener('click', async function() {
    var status = document.getElementById('acct-status');
    status.className = 'status-msg';
    status.textContent = 'Generating key...';
    var resp = await fetch('/api/license/mint', { method: 'POST', credentials: 'include' });
    var data = await resp.json();
    if (!resp.ok || !data.licenseKey) {
      status.className = 'status-msg err';
      status.textContent = data.error || 'Could not generate key.';
      return;
    }
    document.getElementById('key-value').textContent = data.licenseKey;
    document.getElementById('key-panel').hidden = false;
    status.textContent = 'Key ready. Copy it now and paste it in the Web URL Inspector or extension popup.';
  });

  document.getElementById('btn-copy-key').addEventListener('click', async function() {
    var key = document.getElementById('key-value').textContent || '';
    try {
      await navigator.clipboard.writeText(key);
      document.getElementById('acct-status').textContent = 'Copied license key.';
    } catch (e) {
      document.getElementById('acct-status').textContent = 'Select and copy the key manually.';
    }
  });

  document.getElementById('btn-buy-acct').addEventListener('click', async function() {
    var status = document.getElementById('acct-status');
    status.textContent = 'Opening checkout...';
    var resp = await fetch('/api/account/guest-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 'stylelens', planSlug: 'pro' })
    });
    var data = await resp.json();
    var checkoutUrl = data.checkoutUrl || data.url;
    if (checkoutUrl) window.location.href = checkoutUrl;
    else { status.className = 'status-msg err'; status.textContent = data.error || 'Checkout unavailable.'; }
  });

  document.getElementById('btn-logout').addEventListener('click', async function() {
    await fetch('/api/account/logout', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    window.location.reload();
  });

  loadAccount();
})();
`;

  return layout(
    'Account — StyleLens Pro',
    'Sign in to manage and retrieve your StyleLens Pro lifetime license key.',
    body,
    script,
  );
}

export function renderPrivacyPage(): string {
  const body = `
    <main class="doc">
      <span class="eyebrow">PRIVACY POLICY</span>
      <h1>Privacy Policy</h1>
      <p>Effective date: December 29, 2026.</p>
      <h2>Web URL Inspector</h2>
      <p>When you submit a public website URL on stylelens.windseed.app, our server fetches that public page and up to 4 linked stylesheets strictly on demand to extract colors, fonts, spacing, contrast ratios, and inline SVG metadata. We do not store the inspected HTML, CSS, or extracted tokens.</p>
      <h2>Browser Extension</h2>
      <p>The optional StyleLens browser extension inspects CSS, typography, color tokens, SVG markup, and WCAG contrast strictly inside your active browser tab after you click the toolbar button. We do not transmit page HTML, screenshots, or browsing history.</p>
      <h2>Payments &amp; Accounts</h2>
      <p>Optional $19 one-time purchases are processed by Dodo Payments. We store only your WindSeed account email, plan status, and a SHA-256 hash of your license key (never the raw key).</p>
    </main>
  `;
  return layout('Privacy Policy — StyleLens', 'Privacy policy for the StyleLens Web URL Inspector, extension, and license service.', body);
}

export function renderTermsPage(): string {
  const body = `
    <main class="doc">
      <span class="eyebrow">TERMS OF SERVICE</span>
      <h1>Terms of Service</h1>
      <p>Effective date: December 29, 2026.</p>
      <h2>License</h2>
      <p>Free preview scanning may be used without charge. A StyleLens Pro Lifetime license ($19 one-time USD) grants one individual developer or designer ongoing access to full exports, WCAG CSV/Markdown reports, Tailwind conversion, and SVG extraction on both the Web URL Inspector and browser extension.</p>
      <h2>Acceptable Use &amp; Accuracy</h2>
      <p>StyleLens reports publicly observable CSS rules and WCAG contrast ratios for informational engineering and design review purposes only. Contrast audit outputs do not constitute formal legal accessibility certification.</p>
      <h2>Support</h2>
      <p>Need help with a license key or order? Open <a href="/account">stylelens.windseed.app/account</a> using your checkout email or file an issue on <a href="https://github.com/WooodHead/stylelens">GitHub</a>.</p>
    </main>
  `;
  return layout('Terms of Service — StyleLens', 'Terms of service for StyleLens Web URL Inspector and Pro Lifetime license.', body);
}
