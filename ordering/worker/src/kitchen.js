// /keuken — the kitchen's screen: today's paid takeaway orders and tonight's fondue tables, on a
// tablet that stays on the counter. It reads orders and marks them done; it can do nothing else.
//
// A tablet has no mailbox, so it does not log in the way staff do. An owner makes a one-time
// pairing code in /beheer (Keuken tab); typed into /keuken within 15 minutes it becomes a device
// cookie, good for 180 days, that an owner can end at any moment. The cookie is scoped to /keuken
// and is not a staff session: it cannot open /beheer. Stored is only the SHA-256 of a code or a
// cookie (migration 0005).
//
// The code is 8 characters from a 32-letter alphabet (2^40): with one live code and a 15-minute
// life, guessing is not an attack worth a counter. The owner routes sit behind the staff session
// and the owner role (action `kitchen_devices`, in no staff list), with the same Origin rule as
// every other write.
import { json } from './orders.js';
import { ORDER_ID_RE } from './ids.js';
import { amsDate, readyAt } from './hours.js';
import { parseFondue, isFondue, FONDUE_ITEM } from './fondue.js';
import { session, can, sha256, newToken, TOKEN_RE, sameOrigin, audit } from './admin.js';

const COOKIE = '__Secure-keuken', DEVICE_DAYS = 180, CODE_MIN = 15, MAX_DEVICES = 10;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O, 1/I: read out loud across a kitchen
const CODE_RE = /^[A-HJ-NP-Z2-9]{8}$/;
const nowIso = () => new Date().toISOString();
const SEC = {
  'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};
const j = (o, status = 200, headers = {}) => json(o, status, { ...SEC, ...headers });
const notFound = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
const cookie = (v, age) => COOKIE + '=' + v + '; Path=/keuken; HttpOnly; Secure; SameSite=Lax; Max-Age=' + age;

export function newCode() { const b = crypto.getRandomValues(new Uint8Array(8)); let s = ''; for (const x of b) s += ALPHA[x % 32]; return s; }
// what a person types: any case, with or without the dash or spaces
export function normCode(v) { const s = typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '') : ''; return CODE_RE.test(s) ? s : ''; }
export function showCode(c) { return c.slice(0, 4) + '-' + c.slice(4); }
export function cleanLabel(v) { const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40) : ''; return s || 'Keukenscherm'; }
const clock = iso => new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));

// Pure: the board for one Amsterdam day. `orders` are paid orders, `items` their lines.
//  - takeaway: paid today, soonest pickup first; the go-live test order and fully refunded orders are left out
//  - fondue: tables reserved FOR today (whenever they were paid), by time
export function board(orders, items, today) {
  const by = {}; for (const i of items) (by[i.order_id] = by[i.order_id] || []).push(i);
  const takeaway = [], fondue = [];
  for (const o of orders) {
    const lines = (by[o.id] || []).slice().sort((a, b) => a.line - b.line);
    if (!lines.length || (o.total_cents > 0 && o.msp_refund_cents >= o.total_cents)) continue;
    if (lines.some(l => l.item_id === FONDUE_ITEM)) {
      const f = parseFondue(o, lines);
      if (f && f.date === today) fondue.push({ ref: o.public_ref, time: f.time, guests: f.guests, name: o.customer_name || '', note: f.note });
      continue;
    }
    if (lines.length === 1 && lines[0].item_id === 'test') continue;
    if (!o.paid_at || amsDate(new Date(o.paid_at)) !== today) continue;
    const readyTs = new Date(Date.parse(o.created_at) + (o.pickup_eta_min | 0) * 60000).toISOString();
    takeaway.push({
      id: o.id, ref: o.public_ref, done: o.kitchen_state === 'done', ready: readyAt(o.created_at, o.pickup_eta_min), ready_ts: readyTs, ordered: clock(o.created_at),
      name: o.customer_name || '', phone: o.customer_phone || '', note: o.order_note || '', total_cents: o.total_cents, refund_cents: o.msp_refund_cents || 0,
      lines: lines.map(l => ({ qty: l.qty, name: l.name_snapshot, options: l.options_snapshot || '', note: l.line_note || '' })),
    });
  }
  takeaway.sort((a, b) => a.ready_ts.localeCompare(b.ready_ts) || a.ref.localeCompare(b.ref));
  fondue.sort((a, b) => a.time.localeCompare(b.time) || a.ref.localeCompare(b.ref));
  return { today, takeaway, fondue };
}

function readCookie(request) {
  const c = (request.headers.get('cookie') || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '='));
  const v = c ? c.slice(COOKIE.length + 1) : ''; return TOKEN_RE.test(v) ? v : '';
}
async function device(request, env) {
  const id = readCookie(request); if (!id) return null;
  const h = await sha256(id), now = nowIso();
  const d = await env.DB.prepare('select id,label,expires_at,last_seen_at from kitchen_devices where id_hash=? and revoked_at is null and expires_at>?').bind(h, now).first();
  if (!d) return null;
  if (!d.last_seen_at || Date.parse(now) - Date.parse(d.last_seen_at) > 3600000) await env.DB.prepare('update kitchen_devices set last_seen_at=? where id=?').bind(now, d.id).run();
  return d;
}
async function asset(request, env, path, type) {
  const r = await env.ASSETS.fetch(new Request(new URL(path, request.url), { method: 'GET' }));
  if (r.status !== 200) return notFound();
  const h = new Headers(SEC); h.set('content-type', type || r.headers.get('content-type') || 'text/html; charset=utf-8');
  return new Response(r.body, { status: 200, headers: h });
}
export function manifest(env) {
  return { name: 'Keuken · ' + (env.CAFE_NAME || 'Oud-Kempen'), short_name: 'Keuken', start_url: '/keuken', scope: '/keuken', display: 'standalone', orientation: 'any',
    background_color: '#F6EFE4', theme_color: '#2B2118', lang: 'nl', icons: [{ src: '/keuken/icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] };
}

// ---- the tablet's side
export async function kitchen(request, env, p) {
  const m = request.method;
  if (m === 'GET' && (p === '/keuken' || p === '/keuken/')) return asset(request, env, '/keuken/app');   // the page holds no data; the API decides
  if (m === 'GET' && /^\/keuken\/app\.(js|css)$/.test(p)) return asset(request, env, p);
  if (m === 'GET' && p === '/keuken/icon.png') return asset(request, env, p, 'image/png');
  if (m === 'GET' && p === '/keuken/manifest.webmanifest') return j(manifest(env), 200, { 'content-type': 'application/manifest+json; charset=utf-8' });
  if (m !== 'GET' && !sameOrigin(request)) return j({ error: 'origin' }, 403);
  if (p === '/keuken/pair' && m === 'POST') return pair(request, env);
  const dev = await device(request, env);
  if (!dev) return p.startsWith('/keuken/api/') ? j({ error: 'pair' }, 401) : notFound();
  if (p === '/keuken/api/orders' && m === 'GET') return j({ ...(await loadBoard(env)), now: nowIso(), label: dev.label, cafe: env.CAFE_NAME || '', phone: env.CAFE_PHONE || '' });
  if (p === '/keuken/api/state' && m === 'POST') {
    const b = await request.json().catch(() => null), state = b && b.state;
    if (!b || !ORDER_ID_RE.test(String(b.id || '')) || (state !== 'done' && state !== 'new')) return j({ error: 'bad' }, 400);
    const r = await env.DB.prepare("update orders set kitchen_state=?, updated_at=? where id=? and status='paid'").bind(state, nowIso(), b.id).run();
    return r.meta && r.meta.changes ? j({ ok: true }) : j({ error: 'gone' }, 404);
  }
  if (p === '/keuken/unpair' && m === 'POST') {
    await env.DB.prepare('update kitchen_devices set revoked_at=? where id=?').bind(nowIso(), dev.id).run();
    return j({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
  }
  return notFound();
}
// paid in the last two days covers "today" in Amsterdam from any UTC hour; a fondue table for today
// may have been paid up to a year ago, so those are fetched by their one server-written line
export async function loadBoard(env, now) {
  const since = new Date((now || Date.now()) - 2 * 86400000).toISOString(), far = new Date((now || Date.now()) - 400 * 86400000).toISOString();
  const cols = 'o.id,o.public_ref,o.created_at,o.paid_at,o.pickup_eta_min,o.customer_name,o.customer_phone,o.order_note,o.total_cents,o.msp_refund_cents,o.kitchen_state';
  const where = "o.status='paid' and (o.paid_at>=? or (o.created_at>? and exists (select 1 from order_items f where f.order_id=o.id and f.item_id=?)))";
  const [o, i] = await env.DB.batch([
    env.DB.prepare('select ' + cols + ' from orders o where ' + where).bind(since, far, FONDUE_ITEM),
    env.DB.prepare('select i.order_id,i.line,i.item_id,i.qty,i.name_snapshot,i.options_snapshot,i.line_note from order_items i join orders o on o.id=i.order_id where ' + where).bind(since, far, FONDUE_ITEM),
  ]);
  return board(o.results, i.results, amsDate(new Date(now || Date.now())));
}
// POST /keuken/pair {code} — one statement decides it: the code is spent only if it was live
async function pair(request, env) {
  const b = await request.json().catch(() => null), code = normCode(b && b.code);
  if (!code) return j({ error: 'code' }, 400);
  const id = newToken(), now = nowIso(), until = new Date(Date.now() + DEVICE_DAYS * 86400000).toISOString();
  const d = await env.DB.prepare('update kitchen_devices set id_hash=?, paired_at=?, expires_at=?, last_seen_at=?, code_hash=null, code_expires_at=null where code_hash=? and code_expires_at>? and revoked_at is null and id_hash is null returning id,label,created_by')
    .bind(await sha256(id), now, until, now, await sha256(code), now).first();
  if (!d) return j({ error: 'code' }, 400);
  await audit(env, d.created_by, 'kitchen_paired', [d.label]);
  return j({ ok: true, label: d.label }, 200, { 'set-cookie': cookie(id, DEVICE_DAYS * 86400) });
}

// ---- the owner's side: /beheer/api/kitchen/*
export async function kitchenAdmin(request, env, p) {
  const m = request.method, me = await session(request, env);
  if (!me) return j({ error: 'login' }, 401);
  if (!can(me, 'kitchen_devices')) return j({ error: 'role' }, 403);
  if (m !== 'GET' && !sameOrigin(request)) return j({ error: 'origin' }, 403);
  const now = nowIso();
  if (p === '/beheer/api/kitchen/devices' && m === 'GET') {
    const rows = (await env.DB.prepare('select id,label,created_by,created_at,paired_at,expires_at,last_seen_at,code_expires_at from kitchen_devices where revoked_at is null and ((id_hash is not null and expires_at>?) or (id_hash is null and code_expires_at>?)) order by id desc').bind(now, now).all()).results;
    return j({ devices: rows.map(r => ({ id: r.id, label: r.label, by: r.created_by, paired: !!r.paired_at, paired_at: r.paired_at, last_seen_at: r.last_seen_at, until: r.paired_at ? r.expires_at : r.code_expires_at })) });
  }
  if (m !== 'POST') return notFound();
  const b = await request.json().catch(() => null);
  if (!b || typeof b !== 'object') return j({ error: 'bad_json' }, 400);
  if (p === '/beheer/api/kitchen/pair') {
    const n = await env.DB.prepare('select count(*) n from kitchen_devices where revoked_at is null and ((id_hash is not null and expires_at>?) or (id_hash is null and code_expires_at>?))').bind(now, now).first();
    if ((n && n.n || 0) >= MAX_DEVICES) return j({ error: 'kitchen_full' }, 409);
    const code = newCode(), label = cleanLabel(b.label), until = new Date(Date.now() + CODE_MIN * 60000).toISOString();
    await env.DB.batch([
      env.DB.prepare('delete from kitchen_devices where id_hash is null and code_expires_at<?').bind(now),   // codes nobody used
      env.DB.prepare('insert into kitchen_devices(label,created_by,created_at,code_hash,code_expires_at) values(?,?,?,?,?)').bind(label, me.email, now, await sha256(code), until),
    ]);
    await audit(env, me.email, 'kitchen_code', [label]);
    return j({ code: showCode(code), label, until, minutes: CODE_MIN });
  }
  if (p === '/beheer/api/kitchen/revoke') {
    const id = Number(b.id); if (!Number.isInteger(id) || id < 1) return j({ error: 'bad' }, 400);
    const r = await env.DB.prepare('update kitchen_devices set revoked_at=? where id=? and revoked_at is null returning label').bind(now, id).first();
    if (!r) return j({ error: 'gone' }, 404);
    await audit(env, me.email, 'kitchen_revoke', [r.label]);
    return j({ ok: true });
  }
  return notFound();
}
