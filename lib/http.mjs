/**
 * The one way providers reach the network: built-in fetch with a timeout, a
 * small in-memory cache, GBK decoding for the sites that still send it, and
 * JSONP unwrapping. No dependencies.
 *
 * @module lib/http
 */

export const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

/** A provider's error the tools turn into a readable sentence. */
export class ProviderError extends Error {
  /**
   * @param {string} provider
   * @param {string} message
   * @param {{status?: number, code?: string}} [extra]
   */
  constructor(provider, message, extra = {}) {
    super(`${provider}: ${message}`);
    this.name = 'ProviderError';
    this.provider = provider;
    this.status = extra.status;
    this.code = extra.code;
  }
}

const cache = new Map();
const CACHE_MAX = 400;

/** Forget everything cached (tests, settings changes). */
export function clearCache() {
  cache.clear();
}

/**
 * Fetch `url` and return its body as text.
 * @param {string} url
 * @param {{provider?: string, method?: string, headers?: Record<string,string>, body?: string, timeoutMs?: number, ttlMs?: number, encoding?: 'utf-8'|'gbk'|'gb18030', fetchImpl?: typeof fetch, signal?: AbortSignal}} [options]
 */
export async function getText(url, options = {}) {
  const { provider = new URL(url).hostname, method = 'GET', headers = {}, body, timeoutMs = 12_000, ttlMs = 0, encoding = 'utf-8', fetchImpl = globalThis.fetch, signal } = options;
  const key = ttlMs > 0 ? `${method} ${url} ${body ?? ''}` : '';
  if (key) {
    const hit = cache.get(key);
    if (hit && hit.until > Date.now()) return hit.text;
    if (hit) cache.delete(key);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('timeout')), timeoutMs);
  const onAbort = () => controller.abort(signal?.reason);
  signal?.addEventListener?.('abort', onAbort, { once: true });
  let res;
  try {
    res = await fetchImpl(url, { method, headers: { 'user-agent': UA, accept: '*/*', ...headers }, body, signal: controller.signal, redirect: 'follow' });
  } catch (error) {
    const reason = controller.signal.aborted && !signal?.aborted ? `no answer within ${Math.round(timeoutMs / 1000)}s` : (error?.cause?.code ?? error?.message ?? String(error));
    throw new ProviderError(provider, `request failed (${reason})`, { code: 'network' });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.('abort', onAbort);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const text = new TextDecoder(encoding === 'utf-8' ? 'utf-8' : 'gb18030').decode(buf);
  if (!res.ok) throw new ProviderError(provider, `HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ''}`, { status: res.status, code: 'http' });
  if (key) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(key, { text, until: Date.now() + ttlMs });
  }
  return text;
}

/**
 * Fetch JSON (or JSONP: `cb({...})`, `var x = {...};`).
 * @param {string} url
 * @param {Parameters<typeof getText>[1]} [options]
 */
export async function getJson(url, options = {}) {
  const text = await getText(url, options);
  return parseJsonLoose(text, options.provider ?? new URL(url).hostname);
}

/** JSON, or the JSON inside a JSONP call or a `var x = …;` line. */
export function parseJsonLoose(text, provider = 'provider') {
  const t = String(text ?? '').trim();
  try {
    return JSON.parse(t);
  } catch {
    // JSONP below.
  }
  const start = t.search(/[[{]/);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(t.slice(start, end + 1));
    } catch {
      // Not JSON at all.
    }
  }
  throw new ProviderError(provider, `unexpected answer: ${t.slice(0, 160)}`, { code: 'parse' });
}

/** `?a=1&b=2` from an object, skipping undefined. */
export function qs(params) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) u.set(k, String(v));
  return u.toString();
}

/** Run `fn` over `items` with at most `limit` at a time, keeping order. */
export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
