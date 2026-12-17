/* 利用状況の数え上げ on the Worker: only the five names and four sources count, nothing else is kept, the operator reads the last days with small numbers hidden.   node test/counts.api.test.mjs */
import assert from 'node:assert';
import { startServer } from './wrangler-dev.mjs';
import { startFakeLine } from './fake-line.mjs';

const line = await startFakeLine(9953);
const srv = await startServer(8803, { LINE_CHANNEL_ID: line.clientId, LINE_CHANNEL_SECRET: line.clientSecret, AUTH_SECRET: 'contact-test-secret-0123456789abcdef0123', LINE_AUTH_BASE: line.base, LINE_API_BASE: line.base, TEST_HOOKS: '1', LINE_OA_ACCESS_TOKEN: 'oa-test-token', ADMIN_TOKEN: 'test-admin-passphrase-123' });
const B = srv.base;
let ipN = 0; const newIp = () => '10.9.8.' + (++ipN);
const j = async (p, { cookie, method = 'GET', body, ip, origin = true } = {}) => {
  const r = await fetch(B + p, { method, headers: { ...(method !== 'GET' && origin ? { Origin: B } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...(ip ? { 'CF-Connecting-IP': ip } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch (e) {} return { status: r.status, data, headers: r.headers };
};
async function login(sub, name) {
  line.setIdentity(sub, name); const b = await j('/api/auth/begin', { method: 'POST', body: {} });
  const s = await fetch(B + b.data.url, { redirect: 'manual' }); const a = await fetch(s.headers.get('Location'), { redirect: 'manual' }); await fetch(a.headers.get('Location'), { redirect: 'manual' });
  const p = await j('/api/auth/poll', { method: 'POST', body: { id: b.data.id, secret: b.data.secret } }); assert.strictEqual(p.status, 200); return p.headers.get('set-cookie').split(';')[0];
}

const count = (e, s) => j('/api/count', { method: 'POST', ip: newIp(), body: { e, s } });
try {
  // only the known names count; anything else is dropped quietly (the app never waits on it)
  for (let i = 0; i < 6; i++) assert.strictEqual((await count('visit', 'ig')).status, 200);
  for (let i = 0; i < 2; i++) await count('trip_create', 'direct');
  for (const [e, s] of [['nope', 'ig'], ['visit', 'facebook'], [undefined, undefined], ['visit', undefined]]) assert.strictEqual((await count(e, s)).status, 200, 'dropped, not an error');
  assert.strictEqual((await j('/api/count', { method: 'POST', ip: newIp(), body: undefined })).status, 200, 'an empty body is dropped');
  // the list is for the operator only
  assert.strictEqual((await j('/api/admin/counts')).status, 403, 'nobody signed in');
  const cA = await login('U-admin', '運営者'), cB = await login('U-other', 'ほかの人');
  assert.strictEqual((await j('/api/admin/counts', { cookie: cA })).status, 403, 'signed in is not enough');
  assert.strictEqual((await j('/api/admin/claim', { cookie: cA, method: 'POST', body: { token: 'test-admin-passphrase-123' }, ip: newIp() })).status, 200);
  assert.strictEqual((await j('/api/admin/counts', { cookie: cB })).status, 403, 'someone else');
  const r = await j('/api/admin/counts', { cookie: cA }); assert.strictEqual(r.status, 200);
  const today = r.data.rows; const v = today.find(x => x.event === 'visit' && x.src === 'ig'), tc = today.find(x => x.event === 'trip_create' && x.src === 'direct');
  assert.strictEqual(v.n, 6, '6 visits from Instagram'); assert.strictEqual(tc.n, null, 'under 5 is shown as null (under 5), never as the number');
  assert.strictEqual(today.length, 2, 'only the two names that were counted: nothing from the dropped calls'); assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(v.day), 'a day, no time');
  assert.deepStrictEqual(Object.keys(v).sort(), ['day', 'event', 'n', 'src'], 'no user, device or address in a row');
  assert.strictEqual(r.data.min, 5); assert.strictEqual(r.data.totals.find(x => x.event === 'visit' && x.src === 'ig').n, 6, 'the window\'s total'); assert.strictEqual(r.data.totals.find(x => x.event === 'trip_create').n, null, 'a total under 5 is hidden too');
  console.log('counts api tests passed');
} finally { srv.stop(); line.stop(); }
