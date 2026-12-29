// StyleLens 页面渲染层：独立暖纸白(#FAFAF8) + 深墨色(#14161A) + 翠青(#0F766E) + 琥珀(#D97706)视觉体系
// 避开竞品深蓝渐变与薄荷绿，也与兄弟产品完全区分；零左侧彩条、零卡片套卡片。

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
.wrap { width: min(1080px, 100% - 36px); margin: 0 auto; }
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
.btn:hover { text-decoration: none; }
.btn-teal { background: var(--teal); color: #ffffff; }
.btn-teal:hover { background: var(--teal-dark); }
.btn-amber { background: var(--amber); color: #ffffff; }
.btn-amber:hover { background: var(--amber-dark); }
.btn-outline { background: var(--surface); color: var(--ink); border-color: var(--line); }
.btn-outline:hover { background: #f3f3ee; }
.btn-sm { padding: 8px 14px; font-size: 13px; }
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 44px;
  align-items: center;
  padding: 46px 0 60px;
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
  font-size: clamp(34px, 4.6vw, 52px);
  line-height: 1.08;
  letter-spacing: -0.035em;
  font-style: normal;
  overflow-wrap: anywhere;
  min-width: 0;
}
.lead {
  margin: 0 0 28px;
  font-size: 17px;
  color: var(--muted);
  max-width: 52ch;
}
.hero-cta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.meta-note { margin: 14px 0 0; font-size: 13px; color: var(--muted); }
.workbench {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 20px;
}
.wb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}
.wb-title {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}
.wb-stage {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px;
  background: var(--paper);
  border-radius: 10px;
  margin-bottom: 14px;
}
.sample-btn {
  padding: 10px 18px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  border: 0;
  cursor: pointer;
}
.sample-controls { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.preset-btn {
  padding: 6px 11px;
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
.preset-btn.is-active { background: var(--ink); color: #ffffff; border-color: var(--ink); }
.code-out {
  margin: 0;
  padding: 14px;
  background: var(--code-bg);
  color: var(--code-fg);
  border-radius: 10px;
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.55;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
}
.contrast-pill {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
}
.pill-pass { background: var(--teal-soft); color: var(--teal-dark); }
.pill-fail { background: #fef2f2; color: #991b1b; }
section.band { padding: 56px 0; }
.band-head { max-width: 60ch; margin-bottom: 30px; }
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
.status-msg { margin-top: 12px; font-size: 13px; color: var(--muted); min-height: 20px; }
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
@media (max-width: 820px) {
  .hero { grid-template-columns: minmax(0, 1fr); gap: 28px; padding: 28px 0 44px; }
  .grid-3, .grid-2 { grid-template-columns: minmax(0, 1fr); }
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
      <span>StyleLens by WindSeed — 100% local page inspection. Zero browsing history collected.</span>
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
          <span class="eyebrow">FIREFOX MV3 EXTENSION</span>
          <h1>Inspect CSS, Tailwind tokens &amp; WCAG contrast in one click.</h1>
          <p class="lead">Hover any live element to read computed styles, fonts, spacing, and contrast ratios. Export clean CSS variables, Tailwind v4 themes, W3C JSON tokens, and client-ready contrast audit reports locally.</p>
          <div class="hero-cta">
            <a class="btn btn-teal" href="${safeAmo}">Download Extension (v1.0.0)</a>
            <button type="button" class="btn btn-amber" id="hero-buy-btn">Unlock Pro — $19 Lifetime</button>
          </div>
          <p class="meta-note">Free core hover inspector forever. Optional one-time $19 Pro license for exports &amp; audits — zero subscriptions.</p>
          <div id="hero-status" class="status-msg"></div>
        </div>

        <div class="workbench" aria-label="Interactive StyleLens Preview">
          <div class="wb-head">
            <span class="wb-title">LIVE OUTPUT PREVIEW</span>
            <span id="wb-badge" class="contrast-pill pill-pass">5.47:1 AA</span>
          </div>
          <div class="sample-controls" role="group" aria-label="Sample presets">
            <button type="button" class="preset-btn is-active" data-preset="cta">Primary Button</button>
            <button type="button" class="preset-btn" data-preset="card">Badge Pill</button>
            <button type="button" class="preset-btn" data-preset="warn">Low-Contrast Link</button>
          </div>
          <div class="wb-stage">
            <button type="button" id="wb-sample" class="sample-btn" style="background:#0F766E;color:#FFFFFF;border-radius:8px;padding:10px 18px;font-size:14px;font-weight:600;">Start Free Trial</button>
            <span id="wb-meta" class="wb-title">14px · w600 · #FFFFFF / #0F766E</span>
          </div>
          <pre id="wb-code" class="code-out"></pre>
        </div>
      </section>

      <section id="features" class="band">
        <div class="band-head">
          <h2>Built for frontend engineers, designers &amp; agencies.</h2>
          <p>Runs locally on the active tab with minimal permissions. No remote scripts, no page tracking, no bloated browser suite.</p>
        </div>
        <div class="grid-3">
          <article class="card">
            <h3>Live Hover Inspector</h3>
            <p>Isolated Shadow DOM overlay shows selector, dimensions, font family, weight, color swatches, and exact WCAG contrast on every element without breaking page CSS.</p>
          </article>
          <article class="card">
            <h3>4 Design-Token Exports</h3>
            <p>Scan up to 1,500 visible nodes and generate ready-to-paste CSS Custom Properties, Tailwind v4 @theme blocks, Tailwind v3 configs, and W3C Design Tokens JSON.</p>
          </article>
          <article class="card">
            <h3>Contrast Audit &amp; SVGs</h3>
            <p>Flag failing WCAG AA/AAA text pairs sorted worst-first. Export CSV or Markdown client audit reports and copy detected inline SVG icons in one click.</p>
          </article>
        </div>
      </section>

      <section id="pricing" class="band">
        <div class="band-head">
          <h2>Simple one-time pricing. Pay once, keep forever.</h2>
          <p>Test the free hover inspector on your own sites first. Upgrade only when you need design token exports, Tailwind conversion, or audit reports.</p>
        </div>
        <div class="grid-2">
          <article class="card">
            <h3>Free Core</h3>
            <div class="price-num">$0</div>
            <p class="price-sub">No account required</p>
            <ul class="feat">
              <li>Live hover CSS, font &amp; box inspector</li>
              <li>Real-time WCAG contrast badge on hover</li>
              <li>Copy clean computed CSS block</li>
              <li>Top page color swatches &amp; font snapshot</li>
              <li>Contrast pass/fail summary counts</li>
            </ul>
            <a class="btn btn-outline" href="${safeAmo}">Download Free Extension</a>
          </article>

          <article class="card">
            <h3>Pro Lifetime</h3>
            <div class="price-num">$19</div>
            <p class="price-sub">One-time payment · lifetime updates</p>
            <ul class="feat">
              <li>Everything in Free Core</li>
              <li>Full element-to-Tailwind utility conversion</li>
              <li>CSS Variables, Tailwind v4, Tailwind v3 &amp; W3C JSON exports</li>
              <li>Full WCAG contrast audit CSV &amp; Markdown downloads</li>
              <li>One-click inline SVG markup extraction</li>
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
  const presets = {
    cta: {
      label: 'Start Free Trial',
      style: { background: '#0F766E', color: '#FFFFFF', borderRadius: '8px', padding: '10px 18px', fontSize: '14px', fontWeight: '600' },
      meta: '14px · w600 · #FFFFFF / #0F766E',
      badge: '5.47:1 AA',
      pass: true,
      out: [
        '/* Tailwind classes */',
        'inline-flex items-center px-[18px] py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#0F766E] rounded-lg',
        '',
        '/* Tailwind v4 @theme */',
        '@theme {',
        '  --color-brand-1: #0F766E;',
        '  --color-brand-2: #FFFFFF;',
        '  --radius-1: 8px;',
        '}'
      ].join('\\n')
    },
    card: {
      label: 'PRO LIFETIME',
      style: { background: '#FFFBEB', color: '#92400E', borderRadius: '999px', padding: '6px 14px', fontSize: '12px', fontWeight: '700' },
      meta: '12px · w700 · #92400E / #FFFBEB',
      badge: '6.84:1 AA',
      pass: true,
      out: [
        '/* Tailwind classes */',
        'inline-block px-3.5 py-1.5 text-xs font-bold text-[#92400E] bg-[#FFFBEB] rounded-full',
        '',
        '/* CSS Custom Properties */',
        ':root {',
        '  --color-1: #FFFBEB;',
        '  --color-2: #92400E;',
        '  --radius-1: 999px;',
        '}'
      ].join('\\n')
    },
    warn: {
      label: 'Read release notes',
      style: { background: '#FFFFFF', color: '#9CA3AF', borderRadius: '4px', padding: '6px 10px', fontSize: '13px', fontWeight: '500' },
      meta: '13px · w500 · #9CA3AF / #FFFFFF',
      badge: '2.54:1 FAIL',
      pass: false,
      out: [
        '/* WCAG Contrast Audit Finding */',
        'Status: FAIL (minimum 4.5:1 required for 13px text)',
        'Measured: 2.54:1 (#9CA3AF on #FFFFFF)',
        '',
        '/* Suggestion */',
        'Darken text token to #525866 (7.13:1 AAA)'
      ].join('\\n')
    }
  };

  function applyPreset(key) {
    const p = presets[key];
    if (!p) return;
    document.querySelectorAll('.preset-btn').forEach(function(b) {
      b.classList.toggle('is-active', b.getAttribute('data-preset') === key);
    });
    const btn = document.getElementById('wb-sample');
    btn.textContent = p.label;
    Object.assign(btn.style, p.style);
    document.getElementById('wb-meta').textContent = p.meta;
    const badge = document.getElementById('wb-badge');
    badge.textContent = p.badge;
    badge.className = p.pass ? 'contrast-pill pill-pass' : 'contrast-pill pill-fail';
    document.getElementById('wb-code').textContent = p.out;
  }

  document.querySelectorAll('.preset-btn').forEach(function(b) {
    b.addEventListener('click', function() { applyPreset(b.getAttribute('data-preset')); });
  });
  applyPreset('cta');

  async function startCheckout(statusId) {
    const box = document.getElementById(statusId);
    box.className = 'status-msg';
    box.textContent = 'Opening secure checkout...';
    try {
      const resp = await fetch('/api/account/guest-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: 'stylelens', planSlug: 'pro' })
      });
      const data = await resp.json();
      const checkoutUrl = data.checkoutUrl || data.url;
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

  document.getElementById('hero-buy-btn').addEventListener('click', function() { startCheckout('hero-status'); });
  document.getElementById('pricing-buy-btn').addEventListener('click', function() { startCheckout('pricing-status'); });
})();
`;

  return layout(
    'StyleLens — CSS, Tailwind & Design Token Inspector for Firefox',
    'Inspect computed CSS, fonts, colors, and WCAG contrast on hover. Export CSS variables, Tailwind v4 @theme tokens, W3C JSON, and contrast audit reports with a one-time $19 Pro license.',
    body,
    script,
  );
}

export function renderAccountPage(): string {
  const body = `
    <main class="doc">
      <span class="eyebrow">STYLELENS ACCOUNT</span>
      <h1>Manage your Pro license key</h1>
      <p>Sign in with the Google account email used at checkout to mint or rotate your lifetime <strong>SL-PRO-...</strong> license key for Firefox.</p>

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
            <p class="meta-note">Save this key — generating a new one revokes the previous key. Paste it in the StyleLens popup under the <strong>Pro</strong> tab.</p>
          </div>
          <div id="acct-status" class="status-msg"></div>
        </div>
      </section>
    </main>
  `;

  const script = `
(function() {
  async function loadAccount() {
    const loading = document.getElementById('acct-loading');
    const outBox = document.getElementById('acct-signed-out');
    const inBox = document.getElementById('acct-signed-in');
    try {
      const resp = await fetch('/api/account/me?productId=stylelens', { credentials: 'include' });
      const data = await resp.json();
      loading.hidden = true;
      if (!data.signedIn || !data.user) {
        outBox.hidden = false;
        return;
      }
      inBox.hidden = false;
      document.getElementById('acct-email').textContent = data.user.email || '';
      const active = Boolean(data.entitlement && data.entitlement.active);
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
    const status = document.getElementById('acct-status');
    status.className = 'status-msg';
    status.textContent = 'Generating key...';
    const resp = await fetch('/api/license/mint', { method: 'POST', credentials: 'include' });
    const data = await resp.json();
    if (!resp.ok || !data.licenseKey) {
      status.className = 'status-msg err';
      status.textContent = data.error || 'Could not generate key.';
      return;
    }
    document.getElementById('key-value').textContent = data.licenseKey;
    document.getElementById('key-panel').hidden = false;
    status.textContent = 'Key ready. Copy it now and paste it in the extension popup.';
  });

  document.getElementById('btn-copy-key').addEventListener('click', async function() {
    const key = document.getElementById('key-value').textContent || '';
    try {
      await navigator.clipboard.writeText(key);
      document.getElementById('acct-status').textContent = 'Copied license key.';
    } catch (e) {
      document.getElementById('acct-status').textContent = 'Select and copy the key manually.';
    }
  });

  document.getElementById('btn-buy-acct').addEventListener('click', async function() {
    const status = document.getElementById('acct-status');
    status.textContent = 'Opening checkout...';
    const resp = await fetch('/api/account/guest-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 'stylelens', planSlug: 'pro' })
    });
    const data = await resp.json();
    const checkoutUrl = data.checkoutUrl || data.url;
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
      <h2>Browser Extension</h2>
      <p>StyleLens inspects CSS, typography, color tokens, SVG markup, and WCAG contrast strictly inside your active browser tab after you click the toolbar button. We do not transmit page HTML, screenshots, browsing history, or scanned tokens to any server.</p>
      <p>The extension requests minimal permissions: <code>activeTab</code>, <code>scripting</code>, and <code>storage</code>, plus optional HTTPS access to <code>stylelens.windseed.app</code> solely to verify a Pro license key when you click Activate.</p>
      <h2>Payments &amp; Accounts</h2>
      <p>Optional $19 one-time purchases are processed by Dodo Payments. We store only your WindSeed account email, plan status, and a SHA-256 hash of your license key (never the raw key).</p>
    </main>
  `;
  return layout('Privacy Policy — StyleLens', 'Privacy policy for the StyleLens Firefox extension and license service.', body);
}

export function renderTermsPage(): string {
  const body = `
    <main class="doc">
      <span class="eyebrow">TERMS OF SERVICE</span>
      <h1>Terms of Service</h1>
      <p>Effective date: December 29, 2026.</p>
      <h2>License</h2>
      <p>The Free Core hover inspector may be used without charge. A StyleLens Pro Lifetime license ($19 one-time USD) grants one individual developer or designer ongoing access to design-token exports, Tailwind conversion, contrast audit downloads, and SVG extraction features.</p>
      <h2>Acceptable Use &amp; Accuracy</h2>
      <p>StyleLens reports computed styles and WCAG contrast ratios from the rendered DOM for informational engineering and design review purposes. Contrast audit outputs do not constitute formal legal accessibility certification.</p>
      <h2>Support</h2>
      <p>Need help with a license key or order? Open <a href="/account">stylelens.windseed.app/account</a> using your checkout email or file an issue on <a href="https://github.com/WooodHead/stylelens">GitHub</a>.</p>
    </main>
  `;
  return layout('Terms of Service — StyleLens', 'Terms of service for the StyleLens Firefox extension and Pro Lifetime license.', body);
}
