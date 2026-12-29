// StyleLens 许可证密钥生成、哈希核验、漏斗计数与 WindSeed 账号服务代理
// 所有 D1 查询均严格命中主键或显式二级索引，不保存明文 License Key 或明文 IP

export const PRODUCT_ID = 'stylelens';
export const PLAN_SLUG = 'pro';

export interface Env {
  DB?: D1Database;
  WINDSEED_AUTH?: Fetcher;
  WINDSEED_ACCOUNT_ORIGIN?: string;
  AMO_INSTALL_URL?: string;
}

export interface LicenseRow {
  id: string;
  account_id: string;
  email: string;
  plan_slug: string;
  key_prefix: string;
  status: string;
  activations: number;
  created_at: string;
  last_verified_at: string | null;
}

export interface SignedInAccount {
  id: string;
  email: string;
  planSlug: string | null;
  active: boolean;
}

export const BOT_UA_RE = /bot|crawler|spider|preview|slack|discord|twitter|facebookexternalhit|linkedin|whatsapp|telegram|headless|curl\/|wget|python-requests|go-http-client|uptime|pingdom|statuscake|monitor|googlebot|bingbot|duckduckbot|yandex|baiduspider|semrush|ahrefs|mj12bot|bytespider|gptbot|claudebot|anthropic/i;

export function isLikelyBot(request: Request): boolean {
  const ua = request.headers.get('user-agent') || '';
  if (!ua.trim()) return true;
  return BOT_UA_RE.test(ua);
}

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateLicenseKey(): { plain: string; prefix: string } {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const grouped = hex.match(/.{1,6}/g)!.join('-');
  const plain = `SL-PRO-${grouped}`;
  const prefix = `SL-PRO-${hex.slice(0, 6)}...${hex.slice(-4)}`;
  return { plain, prefix };
}

export function isValidLicenseFormat(raw: string): boolean {
  return /^SL-PRO-[A-F0-9]{6}-[A-F0-9]{6}-[A-F0-9]{6}-[A-F0-9]{6}$/i.test(raw.trim());
}

export async function recordFunnelEvent(env: Env, eventName: string): Promise<void> {
  if (!env.DB) return;
  const day = todayUtc();
  const now = new Date().toISOString();
  try {
    await env.DB.prepare(
      `INSERT INTO funnel_daily (day_utc, event_name, event_count, updated_at)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(day_utc, event_name) DO UPDATE SET
         event_count = event_count + 1,
         updated_at = excluded.updated_at`,
    )
      .bind(day, eventName, now)
      .run();
  } catch {
    // 统计写入失败不影响正常业务响应
  }
}

export async function fetchWindseedAuth(env: Env, path: string, init: RequestInit): Promise<Response> {
  const origin = (env.WINDSEED_ACCOUNT_ORIGIN || 'https://windseed.app').replace(/\/$/, '');
  const targetUrl = `${origin}${path}`;
  if (env.WINDSEED_AUTH) {
    return env.WINDSEED_AUTH.fetch(new Request(targetUrl, init));
  }
  return fetch(targetUrl, init);
}

export async function getSignedInAccount(request: Request, env: Env): Promise<SignedInAccount | null> {
  const cookie = request.headers.get('cookie') || '';
  if (!cookie) return null;
  try {
    const resp = await fetchWindseedAuth(env, `/api/account/me?productId=${PRODUCT_ID}`, {
      method: 'GET',
      headers: {
        cookie,
        accept: 'application/json',
      },
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      signedIn?: boolean;
      user?: { id?: string; email?: string };
      entitlement?: { active?: boolean; planSlug?: string | null };
    };
    if (!data.signedIn || !data.user?.id || !data.user?.email) return null;
    return {
      id: data.user.id,
      email: data.user.email,
      planSlug: data.entitlement?.planSlug || null,
      active: Boolean(data.entitlement?.active),
    };
  } catch {
    return null;
  }
}

export async function mintLicenseForAccount(
  env: Env,
  account: SignedInAccount,
): Promise<{ plain: string; prefix: string; createdAt: string }> {
  if (!env.DB) throw new Error('Database unavailable');
  const { plain, prefix } = generateLicenseKey();
  const keyHash = await sha256Hex(plain.toUpperCase());
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  // 命中二级索引 idx_licenses_account_status
  await env.DB.prepare(
    `UPDATE licenses SET status = 'revoked' WHERE account_id = ? AND status = 'active'`,
  )
    .bind(account.id)
    .run();

  await env.DB.prepare(
    `INSERT INTO licenses (id, account_id, email, plan_slug, key_prefix, key_hash, status, activations, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'active', 0, ?)`,
  )
    .bind(id, account.id, account.email, account.planSlug || PLAN_SLUG, prefix, keyHash, now)
    .run();

  return { plain, prefix, createdAt: now };
}

export async function verifyLicenseKey(
  env: Env,
  rawKey: string,
): Promise<{ valid: boolean; plan?: string; keyPrefix?: string; verifiedAt?: string; error?: string }> {
  const normalized = rawKey.trim().toUpperCase();
  if (!isValidLicenseFormat(normalized)) {
    await recordFunnelEvent(env, 'license_verify_invalid');
    return { valid: false, error: 'License key format should be SL-PRO-XXXXXX-XXXXXX-XXXXXX-XXXXXX.' };
  }
  if (!env.DB) {
    return { valid: false, error: 'Verification service temporarily unavailable.' };
  }
  const keyHash = await sha256Hex(normalized);
  // 命中 UNIQUE 约束索引 key_hash
  const row = await env.DB.prepare(
    `SELECT id, plan_slug, key_prefix, status FROM licenses WHERE key_hash = ? LIMIT 1`,
  )
    .bind(keyHash)
    .first<Pick<LicenseRow, 'id' | 'plan_slug' | 'key_prefix' | 'status'>>();

  if (!row || row.status !== 'active') {
    await recordFunnelEvent(env, 'license_verify_invalid');
    return { valid: false, error: 'License key not found or revoked.' };
  }
  const now = new Date().toISOString();
  // 命中主键 id
  await env.DB.prepare(
    `UPDATE licenses SET activations = activations + 1, last_verified_at = ? WHERE id = ?`,
  )
    .bind(now, row.id)
    .run();
  await recordFunnelEvent(env, 'license_verify_ok');
  return {
    valid: true,
    plan: row.plan_slug || PLAN_SLUG,
    keyPrefix: row.key_prefix,
    verifiedAt: now,
  };
}
