/**
 * Longbridge Securities (长桥) OpenAPI, read-only: the user's balances,
 * positions and orders, and quotes with the user's own quote entitlements.
 *
 * Two ways in, both plain HTTPS from Node (no SDK, no native module):
 * - OAuth 2.0 device flow (what Longbridge recommends): the plugin registers a
 *   public client once (RFC 7591), the user signs in to Longbridge in a
 *   browser and approves it, and the plugin gets a bearer token (30 days,
 *   refreshed automatically). No developer account needed.
 * - Legacy App Key / App Secret / Access Token from open.longbridge.com, with
 *   each request signed (HMAC-SHA256).
 *
 * The plugin never places, changes or cancels orders and never asks for the
 * trade-write scope.
 *
 * Protocol details follow Longbridge's own SDK and CLI (github.com/longbridge/openapi,
 * github.com/longbridge/longbridge-terminal).
 *
 * @module lib/providers/longbridge
 */

import { createHash, createHmac } from 'node:crypto';

import { ProviderError, getText, qs } from '../http.mjs';
import { normalize, split } from '../symbols.mjs';

const NAME = 'longbridge';
export const HOSTS = { cn: 'https://openapi.longbridge.cn', global: 'https://openapi.longbridge.com' };
const CLIENT_NAME = 'DSH Finance (DeepSeek Harness)';
const REDIRECT_URI = 'http://localhost:60355/callback';
/** Refresh a token this long before it expires. */
const REFRESH_MARGIN_S = 300;

/** Longbridge's error codes people meet, in words. */
const ERRORS = {
  401003: 'the Longbridge token has expired; sign in again in the Finance panel',
  401004: 'the Longbridge token is not valid; sign in again in the Finance panel',
  403201: 'Longbridge rejected the request signature (check App Key / App Secret / Access Token)',
  403202: 'Longbridge saw the same request twice (clock skew?)',
  403203: 'Longbridge does not know this App Key',
  403205: 'this IP address is not allowed for the Longbridge App Key',
  403308: 'the Longbridge authorization lacks this permission (account or trade read); sign in again and allow it',
  429001: 'Longbridge rate limit (too many requests from this IP); try again shortly',
  429002: 'Longbridge rate limit for this API; try again shortly',
};

/** Data center of a credential: tokens of US accounts start with `us_`. */
export const dcOf = (token) => (String(token ?? '').startsWith('us_') ? 'us' : 'ap');

/** Host for a credential: the US data center is only reachable through the global host. */
export const hostFor = (region, token) => (dcOf(token) === 'us' ? HOSTS.global : (HOSTS[region] ?? HOSTS.cn));

/**
 * The legacy request signature (X-Api-Signature).
 * @param {{method: string, path: string, query?: string, body?: string|null, token: string, appKey: string, appSecret: string, timestamp: string}} r
 */
export function sign(r) {
  const sha1 = (s) => createHash('sha1').update(s).digest('hex');
  let canonical = `${r.method.toUpperCase()}|${r.path}|${r.query ?? ''}|authorization:${r.token}\nx-api-key:${r.appKey}\nx-timestamp:${r.timestamp}\n|authorization;x-api-key;x-timestamp|`;
  if (r.body !== undefined && r.body !== null) canonical += sha1(r.body);
  const signature = createHmac('sha256', r.appSecret).update(`HMAC-SHA256|${sha1(canonical)}`).digest('hex');
  return `HMAC-SHA256 SignedHeaders=authorization;x-api-key;x-timestamp, Signature=${signature}`;
}

/** Our symbol to Longbridge's (`00700.HK` → `700.HK`, `SPX.US` → `.SPX.US`). */
export function toLongbridge(symbol) {
  const { code, market } = split(symbol);
  if (market === 'HK') return /^\d+$/.test(code) ? `${Number(code)}.HK` : `${code}.HK`;
  if (market === 'US') {
    const index = { SPX: '.SPX', IXIC: '.IXIC', DJIA: '.DJI', NDX: '.NDX' }[code];
    return `${index ?? code}.US`;
  }
  return symbol;
}

/** Longbridge's symbol back to ours. */
export function fromLongbridge(symbol) {
  const s = String(symbol ?? '');
  const index = { '.SPX.US': 'SPX.US', '.IXIC.US': 'IXIC.US', '.DJI.US': 'DJIA.US', '.NDX.US': 'NDX.US' }[s];
  return index ?? normalize(s) ?? s;
}

const num = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * A Longbridge client over a credential store.
 * @param {{load: () => Promise<object|null>, save: (cred: object|null) => Promise<void>, region: () => 'cn'|'global', fetchImpl?: typeof fetch, now?: () => number}} deps
 */
export function createLongbridge(deps) {
  const now = deps.now ?? (() => Date.now());
  let pending = null;

  async function credential() {
    const c = await deps.load();
    if (!c || (c.mode !== 'oauth' && c.mode !== 'apikey')) return null;
    return c;
  }

  async function oauthPost(host, path, form, headers = {}) {
    const text = await getText(`${host}/oauth2${path}`, {
      provider: NAME,
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json', ...headers },
      body: qs(form),
      fetchImpl: deps.fetchImpl,
    }).catch((error) => {
      // OAuth errors come back as 400 with a JSON body; surface its `error`.
      const m = /HTTP \d+: (.*)$/s.exec(error.message);
      if (m) {
        try {
          const body = JSON.parse(m[1]);
          if (body.error) return JSON.stringify(body);
        } catch {
          // Not JSON.
        }
      }
      throw error;
    });
    return JSON.parse(text);
  }

  /** A client id for this install, registered on first use. */
  async function clientId(host) {
    const c = (await deps.load()) ?? {};
    if (c.clientId && c.clientHost === host) return c.clientId;
    const text = await getText(`${host}/oauth2/register`, {
      provider: NAME,
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      // The same body Longbridge's own CLI registers with before a device sign-in.
      body: JSON.stringify({ client_name: CLIENT_NAME, redirect_uris: [REDIRECT_URI] }),
      fetchImpl: deps.fetchImpl,
    });
    const reg = JSON.parse(text);
    if (!reg.client_id) throw new ProviderError(NAME, 'client registration returned no client_id');
    await deps.save({ ...c, clientId: reg.client_id, clientHost: host });
    return reg.client_id;
  }

  /**
   * Start a device sign-in. Resolves with what the user must open; the token
   * arrives through `poll()` (which the host runs in the background).
   */
  async function startDeviceLogin() {
    const host = HOSTS[deps.region()] ?? HOSTS.cn;
    const id = await clientId(host);
    const auth = await oauthPost(host, '/device/authorize', { client_id: id });
    if (!auth.device_code) throw new ProviderError(NAME, `device authorization failed: ${auth.error_description ?? auth.error ?? 'no device code'}`);
    pending = {
      host,
      clientId: id,
      deviceCode: auth.device_code,
      userCode: auth.user_code ?? '',
      verificationUri: auth.verification_uri_complete ?? auth.verification_uri ?? '',
      expiresAt: now() + (Number(auth.expires_in) || 300) * 1000,
      intervalMs: (Number(auth.interval) || 5) * 1000,
      status: 'waiting',
      error: '',
    };
    return { userCode: pending.userCode, verificationUri: pending.verificationUri, expiresAt: pending.expiresAt };
  }

  /**
   * Poll once for the pending device sign-in, on both data centers (an account
   * may authorize on either). Resolves with the login state.
   */
  async function poll() {
    if (!pending || pending.status !== 'waiting') return loginState();
    if (now() > pending.expiresAt) {
      pending.status = 'expired';
      return loginState();
    }
    for (const [dc, host] of [['ap', pending.host], ['us', HOSTS.global]]) {
      let body;
      try {
        body = await oauthPost(host, '/token', { client_id: pending.clientId, grant_type: 'urn:ietf:params:oauth:grant-type:device_code', device_code: pending.deviceCode }, { 'x-dc-region': dc });
      } catch (error) {
        if (dc === 'us') continue;
        pending.error = error.message;
        continue;
      }
      if (body.access_token) {
        const c = (await deps.load()) ?? {};
        await deps.save({
          ...c,
          mode: 'oauth',
          clientId: pending.clientId,
          clientHost: pending.host,
          accessToken: body.access_token,
          refreshToken: body.refresh_token ?? c.refreshToken ?? '',
          expiresAt: Math.floor(now() / 1000) + (Number(body.expires_in) || 3600),
          connectedAt: now(),
        });
        pending.status = 'done';
        return loginState();
      }
      if (body.error === 'slow_down') pending.intervalMs += 5000;
      else if (body.error && body.error !== 'authorization_pending' && dc === 'ap') {
        pending.status = 'failed';
        pending.error = body.error_description ?? body.error;
        return loginState();
      }
    }
    return loginState();
  }

  function loginState() {
    if (!pending) return { status: 'idle' };
    return { status: pending.status, userCode: pending.userCode, verificationUri: pending.verificationUri, expiresAt: pending.expiresAt, intervalMs: pending.intervalMs, error: pending.error || undefined };
  }

  function cancelLogin() {
    pending = null;
  }

  async function refreshIfNeeded(c) {
    if (c.mode !== 'oauth' || !c.refreshToken) return c;
    if (Number(c.expiresAt) - REFRESH_MARGIN_S > Math.floor(now() / 1000)) return c;
    const host = dcOf(c.refreshToken) === 'us' || dcOf(c.accessToken) === 'us' ? HOSTS.global : (c.clientHost ?? HOSTS.cn);
    const body = await oauthPost(host, '/token', { grant_type: 'refresh_token', client_id: c.clientId, refresh_token: c.refreshToken }, { 'x-dc-region': dcOf(c.accessToken) });
    if (!body.access_token) throw new ProviderError(NAME, `${ERRORS[401003]} (${body.error_description ?? body.error ?? 'refresh failed'})`, { code: 'auth' });
    const next = { ...c, accessToken: body.access_token, refreshToken: body.refresh_token ?? c.refreshToken, expiresAt: Math.floor(now() / 1000) + (Number(body.expires_in) || 3600) };
    await deps.save(next);
    return next;
  }

  /**
   * One API call.
   * @param {'GET'|'POST'} method
   * @param {string} path
   * @param {{query?: Record<string, unknown>, body?: unknown}} [options]
   */
  async function call(method, path, options = {}) {
    let c = await credential();
    if (!c) throw new ProviderError(NAME, 'Longbridge is not connected. The user can connect it in the Finance panel (sidebar → 金融 → 设置).', { code: 'setup' });
    c = await refreshIfNeeded(c);
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(options.query ?? {})) {
      if (v === undefined || v === null || v === '') continue;
      for (const item of Array.isArray(v) ? v : [v]) params.append(k, String(item));
    }
    const query = params.toString();
    const body = options.body === undefined ? undefined : JSON.stringify(options.body);
    const timestamp = String(Math.floor(now() / 1000));
    const token = c.accessToken;
    const headers = { 'content-type': 'application/json; charset=utf-8', accept: 'application/json', 'x-timestamp': timestamp };
    if (c.mode === 'oauth') {
      headers.authorization = `Bearer ${token}`;
      headers['x-api-key'] = c.clientId;
      headers['x-dc-region'] = dcOf(token);
    } else {
      headers.authorization = token;
      headers['x-api-key'] = c.appKey;
      headers['x-api-signature'] = sign({ method, path, query, body: body ?? null, token, appKey: c.appKey, appSecret: c.appSecret, timestamp });
    }
    const host = hostFor(deps.region(), token);
    let text;
    try {
      text = await getText(`${host}${path}${query ? `?${query}` : ''}`, { provider: NAME, method, headers, body, timeoutMs: 15_000, fetchImpl: deps.fetchImpl });
    } catch (error) {
      const m = /HTTP \d+: (.*)$/s.exec(error.message);
      if (m) {
        try {
          const j = JSON.parse(m[1]);
          if (j.code) throw new ProviderError(NAME, ERRORS[j.code] ?? `${j.message ?? 'error'} (code ${j.code})`, { code: String(j.code) });
        } catch (inner) {
          if (inner instanceof ProviderError) throw inner;
        }
      }
      throw error;
    }
    const j = JSON.parse(text);
    if (j && typeof j === 'object' && 'code' in j && Number(j.code) !== 0) throw new ProviderError(NAME, ERRORS[j.code] ?? `${j.message ?? 'error'} (code ${j.code})`, { code: String(j.code) });
    return j && typeof j === 'object' && 'data' in j ? j.data : j;
  }

  return {
    startDeviceLogin,
    poll,
    loginState,
    cancelLogin,
    call,
    /** Whether a credential is stored, and which kind. */
    async status() {
      const c = await credential();
      if (!c) return { connected: false };
      return { connected: true, mode: c.mode, dc: dcOf(c.accessToken), expiresAt: c.mode === 'oauth' ? Number(c.expiresAt) * 1000 : undefined, connectedAt: c.connectedAt };
    },

    /** Cash and buying power per currency. */
    async balances(currency) {
      const data = await call('GET', '/v1/asset/account', { query: { currency } });
      return (data?.list ?? []).map((a) => ({
        currency: a.currency,
        netAssets: num(a.net_assets),
        totalCash: num(a.total_cash),
        buyPower: num(a.buy_power),
        maxFinance: num(a.max_finance_amount),
        remainingFinance: num(a.remaining_finance_amount),
        initMargin: num(a.init_margin),
        maintenanceMargin: num(a.maintenance_margin),
        riskLevel: a.risk_level,
        cash: (a.cash_infos ?? []).map((x) => ({ currency: x.currency, available: num(x.available_cash), withdrawable: num(x.withdraw_cash), frozen: num(x.frozen_cash), settling: num(x.settling_cash) })),
      }));
    },

    /** Stock positions, flattened over account channels. */
    async positions() {
      const data = await call('GET', '/v1/asset/stock');
      const out = [];
      for (const ch of data?.list ?? []) {
        for (const s of ch.stock_info ?? []) {
          out.push({ symbol: fromLongbridge(s.symbol), name: s.symbol_name, market: s.market, currency: s.currency, quantity: num(s.quantity), available: num(s.available_quantity), costPrice: num(s.cost_price), channel: ch.account_channel });
        }
      }
      return out;
    },

    /** Fund positions. */
    async funds() {
      const data = await call('GET', '/v1/asset/fund');
      const out = [];
      for (const ch of data?.list ?? []) {
        for (const f of ch.fund_info ?? []) {
          out.push({ isin: f.symbol, name: f.symbol_name, currency: f.currency, units: num(f.holding_units), nav: num(f.current_net_asset_value), navDate: f.net_asset_value_day, costNav: num(f.cost_net_asset_value), channel: ch.account_channel });
        }
      }
      return out;
    },

    /**
     * Orders: today's, or history between dates.
     * @param {{history?: boolean, start?: string, end?: string, symbol?: string}} [q]
     */
    async orders(q = {}) {
      const query = { symbol: q.symbol ? toLongbridge(q.symbol) : undefined };
      if (q.history) {
        if (q.start) query.start_at = Math.floor(Date.parse(q.start) / 1000);
        if (q.end) query.end_at = Math.floor(Date.parse(q.end) / 1000) + 86399;
      }
      const data = await call('GET', q.history ? '/v1/trade/order/history' : '/v1/trade/order/today', { query });
      return (data?.orders ?? []).map((o) => ({
        id: o.order_id,
        symbol: fromLongbridge(o.symbol),
        name: o.stock_name,
        side: o.side,
        type: o.order_type,
        status: o.status,
        quantity: num(o.quantity),
        executedQuantity: num(o.executed_quantity),
        price: num(o.price),
        executedPrice: num(o.executed_price),
        currency: o.currency,
        submittedAt: o.submitted_at ? new Date(Number(o.submitted_at) * 1000).toISOString() : undefined,
      }));
    },

    /**
     * Quotes with the user's entitlements (HTTP quote channel of the SDK).
     * @param {string[]} symbols - canonical.
     */
    async quotes(symbols) {
      const data = await call('POST', '/quote/quotes', { body: { symbol: symbols.map(toLongbridge) } });
      const rows = data?.secu_quote ?? data?.secuQuote ?? [];
      return rows.map((q) => {
        const symbol = fromLongbridge(q.symbol);
        const last = num(q.last_done ?? q.lastDone);
        const prev = num(q.prev_close ?? q.prevClose);
        return {
          symbol,
          price: last,
          prevClose: prev,
          open: num(q.open),
          high: num(q.high),
          low: num(q.low),
          change: last !== null && prev ? Number((last - prev).toFixed(4)) : null,
          changePct: last !== null && prev ? Number((((last - prev) / prev) * 100).toFixed(2)) : null,
          volume: num(q.volume),
          amount: num(q.turnover),
          time: q.timestamp ? new Date(Number(q.timestamp) * 1000).toISOString() : undefined,
          tradeStatus: q.trade_status ?? q.tradeStatus,
          source: NAME,
        };
      });
    },

    /** Names, lot sizes, shares, EPS/BPS/dividend yield. */
    async staticInfo(symbols) {
      const data = await call('POST', '/quote/static-info', { body: { symbol: symbols.map(toLongbridge) } });
      return (data?.secu_static_info ?? data?.secuStaticInfo ?? []).map((s) => ({
        symbol: fromLongbridge(s.symbol),
        name: s.name_cn ?? s.nameCn ?? s.name_en,
        nameEn: s.name_en ?? s.nameEn,
        currency: s.currency,
        lotSize: num(s.lot_size ?? s.lotSize),
        totalShares: num(s.total_shares ?? s.totalShares),
        floatShares: num(s.circulating_shares ?? s.circulatingShares),
        epsTtm: num(s.eps_ttm ?? s.epsTtm),
        bps: num(s.bps),
        dividendYield: num(s.dividend_yield ?? s.dividendYield),
      }));
    },
  };
}
