// node tests/kitchen.test.js — the kitchen screen's pure parts (/keuken): what lands on the board
// for a day, the pairing code, and who the routes let in (against a stub D1 — the SQL itself is
// run against `wrangler dev --local` before a deploy, the studio deploy notes, "Kitchen screen").
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) fails.push(m); };
(async () => {
  const k = await import('../ordering/worker/src/kitchen.js');
  const { FONDUE_ITEM } = await import('../ordering/worker/src/fondue.js');
  const O = (id, o) => ({ id, public_ref: id.toUpperCase(), created_at: '2026-12-14T17:00:00Z', paid_at: '2026-12-14T17:01:00Z', pickup_eta_min: 45, customer_name: 'Jan', customer_phone: '0612345678', order_note: null, total_cents: 1000, msp_refund_cents: 0, kitchen_state: 'new', ...o });
  const L = (order_id, line, o) => ({ order_id, line, item_id: 'sate', qty: 1, name_snapshot: 'Saté', options_snapshot: null, line_note: null, ...o });
  const T = '2026-12-14';

  // ---- the board
  let b = k.board([O('a'), O('b', { created_at: '2026-12-14T16:30:00Z', paid_at: '2026-12-14T16:31:00Z' })], [L('a', 1), L('b', 2, { name_snapshot: 'Friet' }), L('b', 1, { qty: 3, options_snapshot: 'Saus: Mayo', line_note: 'zonder ui' })], T);
  ok(b.takeaway.length === 2 && b.takeaway[0].ref === 'B' && b.takeaway[1].ref === 'A', 'soonest pickup first');
  ok(b.takeaway[0].ready === '18:15' && b.takeaway[0].ordered === '17:30' && b.takeaway[1].ready === '18:45', 'ready = ordered + wait, on the Amsterdam clock');
  ok(b.takeaway[0].lines[0].qty === 3 && b.takeaway[0].lines[0].options === 'Saus: Mayo' && b.takeaway[0].lines[0].note === 'zonder ui' && b.takeaway[0].lines[1].name === 'Friet', 'lines in ticket order, with the choices and the per-dish note');
  ok(b.takeaway[0].name === 'Jan' && b.takeaway[0].phone === '0612345678' && !b.takeaway[0].done, 'who it is for; new orders are not done');
  ok(!('customer_email' in b.takeaway[0]) && !JSON.stringify(b).includes('@'), 'no e-mail address reaches the kitchen');
  b = k.board([O('a', { kitchen_state: 'done' })], [L('a', 1)], T);
  ok(b.takeaway[0].done === true, 'a done order is marked done');
  b = k.board([O('a', { paid_at: '2026-12-13T22:30:00Z' }), O('b', { paid_at: '2026-12-13T23:30:00Z' }), O('c', { paid_at: '2026-12-14T22:59:00Z' }), O('d', { paid_at: '2026-12-14T23:01:00Z' })], [L('a', 1), L('b', 1), L('c', 1), L('d', 1)], T);
  ok(b.takeaway.map(o => o.ref).sort().join('') === 'BC', 'today is Amsterdam\'s day: 00:30 local counts, 23:30 the evening before and 00:01 the next day do not');
  b = k.board([O('a', { msp_refund_cents: 1000 }), O('b', { msp_refund_cents: 400 })], [L('a', 1), L('b', 1)], T);
  ok(b.takeaway.length === 1 && b.takeaway[0].ref === 'B' && b.takeaway[0].refund_cents === 400, 'a fully refunded order is not cooked; a partly refunded one is shown with the amount');
  b = k.board([O('a', { total_cents: 1 }), O('b', { paid_at: null })], [L('a', 1, { item_id: 'test' })], T);
  ok(b.takeaway.length === 0, 'the go-live test order and an order without lines stay off the board');
  ok(k.board([O('a', { order_note: 'KAASFONDUE-RESERVERING 2026-12-14 18:00 · 4 personen' })], [L('a', 1)], T).takeaway.length === 1, 'a takeaway order whose note imitates a fondue tag is still a takeaway order');

  // ---- fondue tables for today, whenever they were paid
  const F = (id, note, o) => O(id, { order_note: note, created_at: '2026-11-20T10:00:00Z', paid_at: '2026-11-20T10:01:00Z', ...o });
  b = k.board([F('f', 'KAASFONDUE-RESERVERING 2026-12-14 19:00 · 4 personen · opmerking: notenallergie'), F('g', 'KAASFONDUE-RESERVERING 2026-12-15 18:00 · 2 personen'), F('h', 'KAASFONDUE-RESERVERING 2026-12-14 18:00 · 2 personen'), F('r', 'KAASFONDUE-RESERVERING 2026-12-14 17:00 · 2 personen', { msp_refund_cents: 1000 })],
    ['f', 'g', 'h', 'r'].map(id => L(id, 1, { item_id: FONDUE_ITEM })), T);
  ok(b.fondue.length === 2 && b.fondue[0].ref === 'H' && b.fondue[1].time === '19:00' && b.fondue[1].guests === 4 && b.fondue[1].note === 'notenallergie', 'today\'s tables by time, with the guest\'s note; tomorrow\'s and refunded ones are not shown');
  ok(b.takeaway.length === 0, 'a fondue reservation is never a takeaway ticket');

  // ---- the pairing code
  const c = k.newCode();
  ok(/^[A-HJ-NP-Z2-9]{8}$/.test(c) && k.newCode() !== c, 'a code is 8 characters without 0/O/1/I, and not the same twice');
  ok(k.showCode('ABCDEFGH') === 'ABCD-EFGH' && k.normCode('abcd-efgh') === 'ABCDEFGH' && k.normCode(' ABCD EFGH ') === 'ABCDEFGH', 'typed in any case, with or without the dash');
  ok(k.normCode('ABCD-EFG') === '' && k.normCode('ABCD-EFG0') === '' && k.normCode('ABCDEFGHJ') === '' && k.normCode(null) === '' && k.normCode({}) === '', 'too short, a zero, too long, not a string: refused');
  ok(k.cleanLabel('  iPad keuken ') === 'iPad keuken' && k.cleanLabel('') === 'Keukenscherm' && k.cleanLabel(7) === 'Keukenscherm' && k.cleanLabel('x'.repeat(90)).length === 40 && !/[\n\r]/.test(k.cleanLabel('a\nb')), 'a label is trimmed, capped at 40 and never empty');
  const m = k.manifest({ CAFE_NAME: 'Oud-Kempen Eetcafé' });
  ok(m.start_url === '/keuken' && m.scope === '/keuken' && m.display === 'standalone' && m.icons[0].src === '/keuken/icon.png', 'the home-screen app opens /keuken, full screen, and cannot wander outside it');

  // ---- who gets in (stub D1: no device, no staff session)
  const db = { calls: [], prepare(sql) { const self = this; return { bind() { return this; }, async first() { self.calls.push(sql); return null; }, async all() { self.calls.push(sql); return { results: [] }; }, async run() { self.calls.push(sql); return { meta: { changes: 0 } }; } }; }, async batch() { return []; } };
  const env = { DB: db, ASSETS: { fetch: async r => new Response('<html>', { status: 200, headers: { 'content-type': 'text/html' } }) }, CAFE_NAME: 'X' };
  const req = (path, method, headers, body) => new Request('https://bestellen.oudkempeneetcafe.nl' + path, { method: method || 'GET', headers: headers || {}, body: body ? JSON.stringify(body) : undefined });
  const same = { origin: 'https://bestellen.oudkempeneetcafe.nl', 'content-type': 'application/json' };
  let r = await k.kitchen(req('/keuken'), env, '/keuken');
  ok(r.status === 200 && r.headers.get('cache-control') === 'no-store' && /manifest-src 'self'/.test(r.headers.get('content-security-policy')), 'the page itself is public (it holds no data), uncached, under a strict policy');
  r = await k.kitchen(req('/keuken/api/orders'), env, '/keuken/api/orders');
  ok(r.status === 401 && (await r.json()).error === 'pair', 'no device cookie: no orders');
  r = await k.kitchen(req('/keuken/api/orders', 'GET', { cookie: '__Secure-keuken=' + 'a'.repeat(64) }), env, '/keuken/api/orders');
  ok(r.status === 401, 'an unknown device cookie: no orders');
  r = await k.kitchen(req('/keuken/api/orders', 'GET', { cookie: '__Secure-beheer=' + 'a'.repeat(64) }), env, '/keuken/api/orders');
  ok(r.status === 401 && !db.calls.some(s => /staff_sessions/.test(s)), 'a staff cookie is not a kitchen cookie, and is not even looked up');
  r = await k.kitchen(req('/keuken/api/state', 'POST', same, { id: 'A'.repeat(24), state: 'done' }), env, '/keuken/api/state');
  ok(r.status === 401, 'no device cookie: nothing can be marked done');
  r = await k.kitchen(req('/keuken/pair', 'POST', { 'content-type': 'application/json' }, { code: 'ABCD-EFGH' }), env, '/keuken/pair');
  ok(r.status === 403, 'pairing from another origin (or none) is refused');
  r = await k.kitchen(req('/keuken/pair', 'POST', same, { code: 'nope' }), env, '/keuken/pair');
  ok(r.status === 400 && !r.headers.get('set-cookie'), 'a malformed code: refused, no cookie');
  r = await k.kitchen(req('/keuken/pair', 'POST', same, { code: 'ABCD-EFGH' }), env, '/keuken/pair');
  ok(r.status === 400 && !r.headers.get('set-cookie'), 'a well-formed code that matches nothing: refused, no cookie');
  r = await k.kitchen(req('/keuken/geheim'), env, '/keuken/geheim');
  ok(r.status === 404, 'anything else under /keuken does not exist');
  for (const [path, method] of [['/beheer/api/kitchen/devices', 'GET'], ['/beheer/api/kitchen/pair', 'POST'], ['/beheer/api/kitchen/revoke', 'POST']]) {
    r = await k.kitchenAdmin(req(path, method, same, method === 'POST' ? { id: 1 } : null), env, path);
    ok(r.status === 401, path + ' without a staff session: 401');
  }
  const admin = await import('../ordering/worker/src/admin.js');
  ok(!admin.can({ role: 'staff' }, 'kitchen_devices') && admin.can({ role: 'owner' }, 'kitchen_devices'), 'pairing and revoking are the owner\'s, not staff\'s');

  console.log(fails.length ? 'FAILED\n  ' + fails.join('\n  ') : 'tests/kitchen.test.js: ' + n + ' checks passed');
  process.exit(fails.length ? 1 : 0);
})();
