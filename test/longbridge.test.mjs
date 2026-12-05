import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import test from 'node:test';

import { createLongbridge, dcOf, fromLongbridge, hostFor, sign, toLongbridge } from '../lib/providers/longbridge.mjs';

/** A credential store in memory. */
function memoryStore(initial = null) {
  let value = initial;
  return { load: async () => (value ? structuredClone(value) : null), save: async (v) => (value = v ? structuredClone(v) : null), peek: () => value };
}

/** A fake Longbridge server: routes by path, records every request. */
function fakeServer(routes) {
  const requests = [];
  const fetchImpl = async (url, init = {}) => {
    const u = new URL(url);
    const headers = Object.fromEntries(Object.entries(init.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
    requests.push({ host: u.origin, path: u.pathname, query: u.search, method: init.method ?? 'GET', headers, body: init.body });
    const handler = routes[`${init.method ?? 'GET'} ${u.pathname}`];
    if (!handler) return new Response(JSON.stringify({ error: 'not_found' }), { status: 404 });
    const { status = 200, body } = handler({ url: u, headers, body: init.body, requests });
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  };
  return { fetchImpl, requests };
}

test('symbols convert to and from Longbridge form', () => {
  assert.equal(toLongbridge('00700.HK'), '700.HK');
  assert.equal(toLongbridge('09988.HK'), '9988.HK');
  assert.equal(toLongbridge('HSI.HK'), 'HSI.HK');
  assert.equal(toLongbridge('AAPL.US'), 'AAPL.US');
  assert.equal(toLongbridge('SPX.US'), '.SPX.US');
  assert.equal(toLongbridge('DJIA.US'), '.DJI.US');
  assert.equal(toLongbridge('600519.SH'), '600519.SH');
  assert.equal(fromLongbridge('700.HK'), '00700.HK');
  assert.equal(fromLongbridge('.DJI.US'), 'DJIA.US');
  assert.equal(fromLongbridge('TCEHY.US'), 'TCEHY.US');
  assert.equal(dcOf('us_abc'), 'us');
  assert.equal(dcOf('ap_abc'), 'ap');
  assert.equal(hostFor('cn', 'ap_x'), 'https://openapi.longbridge.cn');
  assert.equal(hostFor('cn', 'us_x'), 'https://openapi.longbridge.com', 'the US data center only answers on the global host');
});

test('the legacy signature follows the SDK algorithm', () => {
  const r = { method: 'get', path: '/v1/asset/account', query: 'currency=HKD', body: null, token: 'tok', appKey: 'key', appSecret: 'secret', timestamp: '1700000000' };
  const sha1 = (s) => createHash('sha1').update(s).digest('hex');
  const canonical = 'GET|/v1/asset/account|currency=HKD|authorization:tok\nx-api-key:key\nx-timestamp:1700000000\n|authorization;x-api-key;x-timestamp|';
  const want = createHmac('sha256', 'secret').update(`HMAC-SHA256|${sha1(canonical)}`).digest('hex');
  assert.equal(sign(r), `HMAC-SHA256 SignedHeaders=authorization;x-api-key;x-timestamp, Signature=${want}`);
  const withBody = sign({ ...r, method: 'POST', query: '', body: '{"a":1}' });
  const canonical2 = `POST|/v1/asset/account||authorization:tok\nx-api-key:key\nx-timestamp:1700000000\n|authorization;x-api-key;x-timestamp|${sha1('{"a":1}')}`;
  assert.ok(withBody.endsWith(createHmac('sha256', 'secret').update(`HMAC-SHA256|${sha1(canonical2)}`).digest('hex')));
});

test('device sign-in: register once, authorize, poll until approved, then call with a bearer token', async () => {
  let polls = 0;
  const server = fakeServer({
    'POST /oauth2/register': ({ body }) => {
      const b = JSON.parse(body);
      assert.equal(b.client_name, 'DSH Finance (DeepSeek Harness)');
      assert.deepEqual(b.redirect_uris, ['http://localhost:60355/callback']);
      return { body: { client_id: 'client-1', registration_access_token: 'r', registration_client_uri: 'u' } };
    },
    'POST /oauth2/device/authorize': ({ body }) => {
      assert.equal(new URLSearchParams(body).get('client_id'), 'client-1');
      return { body: { device_code: 'dev', user_code: 'ABCD-EFGH', verification_uri_complete: 'https://open.longbridge.com/device?code=ABCD-EFGH', expires_in: 300, interval: 5 } };
    },
    'POST /oauth2/token': ({ body, headers }) => {
      const p = new URLSearchParams(body);
      assert.equal(p.get('grant_type'), 'urn:ietf:params:oauth:grant-type:device_code');
      assert.equal(p.get('device_code'), 'dev');
      if (headers['x-dc-region'] === 'us') return { status: 400, body: { error: 'authorization_pending' } };
      polls += 1;
      if (polls < 2) return { status: 400, body: { error: 'authorization_pending' } };
      return { body: { access_token: 'ap_token', refresh_token: 'ap_refresh', expires_in: 2592000, token_type: 'Bearer' } };
    },
    'GET /v1/asset/stock': ({ headers }) => {
      assert.equal(headers.authorization, 'Bearer ap_token');
      assert.equal(headers['x-api-key'], 'client-1', 'X-Api-Key carries the client id, never empty');
      assert.equal(headers['x-dc-region'], 'ap');
      assert.match(headers['x-timestamp'], /^\d+$/);
      return { body: { code: 0, data: { list: [{ account_channel: 'lb', stock_info: [{ symbol: '700.HK', symbol_name: 'TENCENT', currency: 'HKD', quantity: '100', available_quantity: '100', cost_price: '300.5', market: 'HK' }] }] } } };
    },
  });
  const store = memoryStore();
  const lb = createLongbridge({ ...store, region: () => 'cn', fetchImpl: server.fetchImpl });
  assert.deepEqual(await lb.status(), { connected: false });
  await assert.rejects(lb.positions(), /not connected/);

  const start = await lb.startDeviceLogin();
  assert.equal(start.userCode, 'ABCD-EFGH');
  assert.match(start.verificationUri, /longbridge/);
  assert.equal((await lb.poll()).status, 'waiting');
  assert.equal((await lb.poll()).status, 'done');
  assert.equal(store.peek().accessToken, 'ap_token');
  assert.equal(store.peek().mode, 'oauth');
  assert.ok(server.requests.every((r) => r.host === 'https://openapi.longbridge.cn' || r.headers['x-dc-region'] === 'us'));
  assert.ok(server.requests.some((r) => r.host === 'https://openapi.longbridge.com' && r.headers['x-dc-region'] === 'us'), 'the US data center is polled on the global host');

  const status = await lb.status();
  assert.equal(status.connected, true);
  assert.equal(status.mode, 'oauth');
  const positions = await lb.positions();
  assert.deepEqual(positions, [{ symbol: '00700.HK', name: 'TENCENT', market: 'HK', currency: 'HKD', quantity: 100, available: 100, costPrice: 300.5, channel: 'lb' }]);

  // A second sign-in reuses the registration.
  await lb.startDeviceLogin();
  assert.equal(server.requests.filter((r) => r.path === '/oauth2/register').length, 1);
});

test('a token about to expire is refreshed first; errors come back in words', async () => {
  const now = 1_700_000_000_000;
  const server = fakeServer({
    'POST /oauth2/token': ({ body }) => {
      const p = new URLSearchParams(body);
      assert.equal(p.get('grant_type'), 'refresh_token');
      assert.equal(p.get('refresh_token'), 'old_refresh');
      return { body: { access_token: 'new_token', expires_in: 3600 } };
    },
    'GET /v1/asset/account': ({ headers }) => {
      if (headers.authorization !== 'Bearer new_token') return { status: 401, body: { code: 401003, message: 'expired' } };
      return { body: { code: 0, data: { list: [{ currency: 'HKD', net_assets: '1000.5', total_cash: '200', buy_power: '300', cash_infos: [{ currency: 'HKD', available_cash: '200', frozen_cash: '0', settling_cash: '0', withdraw_cash: '200' }] }] } } };
    },
    'GET /v1/trade/order/today': () => ({ body: { code: 403308, message: 'scope' } }),
  });
  const store = memoryStore({ mode: 'oauth', clientId: 'c', clientHost: 'https://openapi.longbridge.cn', accessToken: 'old', refreshToken: 'old_refresh', expiresAt: Math.floor(now / 1000) + 60 });
  const lb = createLongbridge({ ...store, region: () => 'cn', fetchImpl: server.fetchImpl, now: () => now });
  const balances = await lb.balances();
  assert.equal(balances[0].netAssets, 1000.5);
  assert.equal(balances[0].cash[0].available, 200);
  assert.equal(store.peek().accessToken, 'new_token');
  assert.equal(store.peek().refreshToken, 'old_refresh', 'kept when the server sends no new one');
  await assert.rejects(lb.orders(), /lacks this permission/);
});

test('App Key mode signs each request; quotes and static info decode either key style', async () => {
  const server = fakeServer({
    'POST /quote/quotes': ({ headers, body }) => {
      assert.equal(headers.authorization, 'legacy-token', 'no Bearer prefix for App Key tokens');
      assert.equal(headers['x-api-key'], 'app');
      assert.match(headers['x-api-signature'], /^HMAC-SHA256 SignedHeaders=authorization;x-api-key;x-timestamp, Signature=[0-9a-f]{64}$/);
      assert.deepEqual(JSON.parse(body), { symbol: ['700.HK', '.SPX.US'] });
      return { body: { code: 0, data: { secuQuote: [{ symbol: '700.HK', lastDone: '432.2', prev_close: '430', volume: '100', timestamp: '1700000000' }] } } };
    },
    'POST /quote/static-info': () => ({ body: { code: 0, data: { secu_static_info: [{ symbol: '700.HK', name_cn: '腾讯控股', lot_size: 100, eps_ttm: '25', currency: 'HKD' }] } } }),
  });
  const store = memoryStore({ mode: 'apikey', appKey: 'app', appSecret: 'sec', accessToken: 'legacy-token' });
  const lb = createLongbridge({ ...store, region: () => 'global', fetchImpl: server.fetchImpl });
  const [q] = await lb.quotes(['00700.HK', 'SPX.US']);
  assert.equal(q.symbol, '00700.HK');
  assert.equal(q.price, 432.2);
  assert.equal(q.changePct, 0.51);
  assert.equal(server.requests[0].host, 'https://openapi.longbridge.com');
  const [s] = await lb.staticInfo(['00700.HK']);
  assert.deepEqual([s.symbol, s.name, s.lotSize, s.epsTtm], ['00700.HK', '腾讯控股', 100, 25]);
});
