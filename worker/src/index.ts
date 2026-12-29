// StyleLens Cloudflare Worker 入口：落地页、许可证签发/核验 API、Google SSO 与 Dodo 结账代理

import {
  PLAN_SLUG,
  PRODUCT_ID,
  fetchWindseedAuth,
  getSignedInAccount,
  isLikelyBot,
  mintLicenseForAccount,
  recordFunnelEvent,
  verifyLicenseKey,
  type Env,
} from './auth';
import {
  renderAccountPage,
  renderLandingPage,
  renderPrivacyPage,
  renderTermsPage,
} from './pages';

const DEFAULT_AMO_URL = 'https://addons.mozilla.org/en-US/firefox/addon/stylelens/';

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  });
}

function html(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  });
}

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  if (
    origin.startsWith('moz-extension://') ||
    origin.startsWith('chrome-extension://') ||
    origin === 'https://stylelens.windseed.app'
  ) {
    return {
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
      vary: 'Origin',
    };
  }
  return {
    'access-control-allow-origin': 'https://stylelens.windseed.app',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'Content-Type',
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname, search } = url;
    const method = request.method.toUpperCase();
    const amoUrl = env.AMO_INSTALL_URL || DEFAULT_AMO_URL;

    if (pathname === '/health') {
      return json({ ok: true, product: PRODUCT_ID });
    }

    if (pathname === '/robots.txt') {
      return new Response(
        'User-agent: *\nAllow: /\nSitemap: https://stylelens.windseed.app/sitemap.xml\n',
        { headers: { 'content-type': 'text/plain; charset=utf-8' } },
      );
    }

    if (pathname === '/sitemap.xml') {
      const urls = ['/', '/account', '/privacy', '/terms']
        .map((p) => `<url><loc>https://stylelens.windseed.app${p}</loc></url>`)
        .join('');
      return new Response(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
        { headers: { 'content-type': 'application/xml; charset=utf-8' } },
      );
    }

    if (pathname === '/api/license/verify') {
      const cors = corsHeaders(request);
      if (method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: cors });
      }
      if (method !== 'POST') {
        return json({ valid: false, error: 'Method not allowed' }, 405, cors);
      }
      let licenseKey = '';
      try {
        const body = (await request.json()) as { licenseKey?: string };
        licenseKey = String(body.licenseKey || '');
      } catch {
        return json({ valid: false, error: 'Invalid JSON payload' }, 400, cors);
      }
      const result = await verifyLicenseKey(env, licenseKey);
      return json(result, result.valid ? 200 : 401, cors);
    }

    if (pathname === '/api/license/mint' && method === 'POST') {
      const account = await getSignedInAccount(request, env);
      if (!account) {
        return json({ ok: false, error: 'Please sign in with Google first.' }, 401);
      }
      if (!account.active) {
        return json({ ok: false, error: 'No active StyleLens Pro license on this account.' }, 403);
      }
      try {
        const minted = await mintLicenseForAccount(env, account);
        return json({
          ok: true,
          licenseKey: minted.plain,
          keyPrefix: minted.prefix,
          createdAt: minted.createdAt,
        });
      } catch {
        return json({ ok: false, error: 'Failed to generate license key.' }, 500);
      }
    }

    if (pathname === '/api/account/guest-checkout' && method === 'POST') {
      await recordFunnelEvent(env, 'checkout_click_pro');
      const forwardHeaders = new Headers({ 'content-type': 'application/json' });
      const cookie = request.headers.get('cookie');
      if (cookie) forwardHeaders.set('cookie', cookie);
      const upstream = await fetchWindseedAuth(env, '/api/account/guest-checkout', {
        method: 'POST',
        headers: forwardHeaders,
        body: JSON.stringify({ productId: PRODUCT_ID, planSlug: PLAN_SLUG }),
      });
      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          'content-type': upstream.headers.get('content-type') || 'application/json',
          'cache-control': 'no-store',
        },
      });
    }

    if (pathname.startsWith('/api/account/')) {
      const headers = new Headers();
      const cookie = request.headers.get('cookie');
      const contentType = request.headers.get('content-type');
      if (cookie) headers.set('cookie', cookie);
      if (contentType) headers.set('content-type', contentType);
      const upstream = await fetchWindseedAuth(env, `${pathname}${search}`, {
        method,
        headers,
        body: method === 'GET' || method === 'HEAD' ? undefined : request.body,
        redirect: 'manual',
      });
      const respHeaders = new Headers(upstream.headers);
      respHeaders.set('cache-control', 'no-store');
      return new Response(upstream.body, {
        status: upstream.status,
        headers: respHeaders,
      });
    }

    if (method === 'GET' && pathname === '/') {
      if (!isLikelyBot(request)) {
        await recordFunnelEvent(env, 'landing_view');
      }
      return html(renderLandingPage(amoUrl));
    }

    if (method === 'GET' && pathname === '/account') {
      return html(renderAccountPage());
    }

    if (method === 'GET' && pathname === '/privacy') {
      return html(renderPrivacyPage());
    }

    if (method === 'GET' && pathname === '/terms') {
      return html(renderTermsPage());
    }

    return html('<h1>404 Not Found</h1><p><a href="/">Back to StyleLens</a></p>', 404);
  },
};
