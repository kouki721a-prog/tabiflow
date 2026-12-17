/* 利用状況の数え上げ (v?): totals only. One row per (day, event, source) with a count. No user id, device id, IP address, cookie or time of day is kept.
   The app says which of five things happened and which of four kinds of link the visit came from; anything else is thrown away.
   The operator (the account that claimed the role) reads the last days; a number under MIN_SHOWN is shown as "under 5" so a tiny count cannot point to a person. */
import { reply } from './util.js';
import { userFrom, isAdmin } from './account.js';

export const COUNT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS daily_counts (day TEXT NOT NULL, event TEXT NOT NULL, src TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, event, src))`
];
export const EVENTS = ['visit', 'trip_create', 'share_start', 'share_join', 'recap_share'], SRCS = ['ig', 'line', 'direct', 'other'];
const MIN_SHOWN = 5, DAY_CAP = 50000, KEEP_DAYS = 400, SHOW_DAYS = 14;
export const jstDay = (ms = Date.now()) => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);

export async function handleCounts(req, env, url) {
  const p = url.pathname;
  if (p === '/api/count' && req.method === 'POST') {
    let b = null; try { b = await req.json(); } catch (e) { /* not json */ }
    if (!b || typeof b !== 'object' || EVENTS.indexOf(b.e) < 0 || SRCS.indexOf(b.s) < 0) return reply({ ok: true });   // unknown names are dropped, quietly (the app never waits on this)
    const day = jstDay(), tot = await env.DB.prepare('SELECT COALESCE(SUM(n), 0) AS n FROM daily_counts WHERE day = ?1').bind(day).first();
    if (tot && tot.n >= DAY_CAP) return reply({ ok: true });   // a runaway sender cannot grow the table: one day's total is capped
    await env.DB.prepare('INSERT INTO daily_counts(day, event, src, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT(day, event, src) DO UPDATE SET n = n + 1').bind(day, b.e, b.s).run();
    return reply({ ok: true });
  }
  if (p === '/api/admin/counts' && req.method === 'GET') {
    const u = await userFrom(req, env); if (!u || !(await isAdmin(env, u.id))) return reply({ error: 'forbidden' }, 403);
    const from = jstDay(Date.now() - (SHOW_DAYS - 1) * 86400000);
    const rows = (await env.DB.prepare('SELECT day, event, src, n FROM daily_counts WHERE day >= ?1 ORDER BY day DESC, event, src').bind(from).all()).results;
    const sum = {}; rows.forEach(r => { const k = r.event + '|' + r.src; sum[k] = (sum[k] || 0) + r.n; });   // the window's total per (event, source): what the app's table shows
    const shown = n => n < MIN_SHOWN ? null : n;   // null = under 5
    return reply({ min: MIN_SHOWN, days: SHOW_DAYS, totals: Object.keys(sum).map(k => { const [event, src] = k.split('|'); return { event, src, n: shown(sum[k]) }; }), rows: rows.map(r => ({ day: r.day, event: r.event, src: r.src, n: shown(r.n) })) });
  }
  return null;
}
export async function purgeCounts(env, nowS) {
  await env.DB.prepare('DELETE FROM daily_counts WHERE day < ?1').bind(jstDay(nowS * 1000 - KEEP_DAYS * 86400000)).run();
}
