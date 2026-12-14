// node tests/vat.test.js — the VAT report for the bookkeeper (/beheer, vat.js): which orders fall in a
// period, what is summed per rate, what a refund does (nothing, loudly), and the file Excel opens.
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) fails.push(m); };
(async () => {
  const vat = await import('../ordering/worker/src/vat.js');
  const admin = await import('../ordering/worker/src/admin.js');
  const { tally } = require('../src/tally.js');

  // ---- the period
  ok(vat.validatePeriod('2026-10-01', '2026-12-31').ok && vat.validatePeriod('2026-12-14', '2026-12-14').ok, 'a quarter and a single day are periods');
  ok(vat.validatePeriod('2026-12-31', '2026-12-01').error === 'dates' && vat.validatePeriod('2026-02-30', '2026-03-01').error === 'dates' && vat.validatePeriod(null, '2026-03-01').error === 'dates' && vat.validatePeriod("2026-01-01' or 1=1", '2026-03-01').error === 'dates', 'backwards, impossible, missing or hostile dates are refused');
  ok(vat.validatePeriod('2026-01-01', '2026-12-31').ok && vat.validatePeriod('2026-01-01', '2027-01-02').error === 'period', 'a whole year is allowed, more than 366 days is not');

  // ---- orders as the Worker stores them: totals from tally(), lines with the price of the day
  const menu = { pizza: { price_cents: 1250, vat_rate: 9, orderable: true, kind: 'food' }, wijn: { price_cents: 1795, vat_rate: 21, orderable: true, kind: 'drink' },
    friet: { price_cents: 395, vat_rate: 9, orderable: true, kind: 'food', options: [{ id: 'saus', required: false, options: [{ id: 'mayo', price_cents: 85 }] }] } };
  const orders = [], items = [];
  function order(ref, paidAt, lines, extra) {
    const t = tally(lines, menu); if (!t.ok) throw new Error(ref + ' ' + t.error);
    orders.push(Object.assign({ id: 'id-' + ref, public_ref: ref, paid_at: paidAt, total_cents: t.total, vat_low_cents: t.vat9, vat_high_cents: t.vat21, msp_refund_cents: 0, msp_order_id: 'tx-' + ref }, extra || {}));
    t.lines.forEach(l => items.push({ order_id: 'id-' + ref, item_id: l.id, qty: l.qty, unit_price_cents: menu[l.id].price_cents, options_cents: l.opts.reduce((a, o) => a + o.price, 0), vat_rate: l.vat }));
  }
  order('AAAA', '2026-11-30T22:59:59.000Z', [{ id: 'pizza', qty: 2 }]);                                   // 23:59 Amsterdam, 30 Nov
  order('BBBB', '2026-11-30T23:00:00.000Z', [{ id: 'pizza', qty: 1 }, { id: 'wijn', qty: 1 }]);           // 00:00 Amsterdam, 1 Dec
  order('CCCC', '2026-12-13T17:30:00.000Z', [{ id: 'friet', qty: 3, opts: { saus: 'mayo' } }]);           // an option's surcharge is turnover too
  order('DDDD', '2026-12-31T22:59:00.000Z', [{ id: 'wijn', qty: 2 }], { msp_refund_cents: 1795 });        // 23:59 Amsterdam, 31 Dec; half refunded
  order('EEEE', '2026-12-31T23:00:00.000Z', [{ id: 'pizza', qty: 1 }]);                                   // 00:00 Amsterdam, 1 Jan
  orders.push({ id: 'id-FOND', public_ref: 'FOND', paid_at: '2026-12-05T10:00:00.000Z', total_cents: 4 * 2595, vat_low_cents: Math.round(4 * 2595 * 9 / 109), vat_high_cents: 0, msp_refund_cents: 0, msp_order_id: 'tx-F' });
  items.push({ order_id: 'id-FOND', item_id: 'fondue-reservering', qty: 4, unit_price_cents: 2595, options_cents: 0, vat_rate: 9 });
  orders.push({ id: 'id-TEST', public_ref: 'TEST', paid_at: '2026-12-02T10:00:00.000Z', total_cents: 1, vat_low_cents: 0, vat_high_cents: 0, msp_refund_cents: 0, msp_order_id: null });
  items.push({ order_id: 'id-TEST', item_id: 'test', qty: 1, unit_price_cents: 1, options_cents: 0, vat_rate: 9 });

  const dec = vat.vatReport(orders, items, '2026-12-01', '2026-12-31');
  ok(dec.rows.map(r => r.ref).join() === 'BBBB,TEST,FOND,CCCC,DDDD', 'December holds the order paid at 00:00 on the 1st and the one at 23:59 on the 31st, Amsterdam time, not the ones a minute outside: ' + dec.rows.map(r => r.ref).join());
  ok(dec.rows[0].date === '2026-12-01' && dec.rows[0].time === '00:00' && dec.rows[4].date === '2026-12-31' && dec.rows[4].time === '23:59', 'dates and times are Amsterdam, not UTC');
  const g9 = 1250 + 1 + 4 * 2595 + 3 * (395 + 85), g21 = 1795 + 2 * 1795;
  ok(dec.rates[0].rate === 9 && dec.rates[0].gross === g9 && dec.rates[1].rate === 21 && dec.rates[1].gross === g21, '9% and 21% turnover, options and fondue included: ' + dec.rates[0].gross + ' / ' + dec.rates[1].gross);
  const v9 = orders.filter(o => dec.rows.some(r => r.ref === o.public_ref)).reduce((a, o) => a + o.vat_low_cents, 0), v21 = orders.filter(o => dec.rows.some(r => r.ref === o.public_ref)).reduce((a, o) => a + o.vat_high_cents, 0);
  ok(dec.rates[0].vat === v9 && dec.rates[1].vat === v21 && dec.rates[0].net === g9 - v9 && dec.rates[1].net === g21 - v21, 'the VAT is the sum of what each order stored when it was placed; net = gross − VAT');
  ok(dec.total.gross === g9 + g21 && dec.total.vat === v9 + v21 && dec.total.net === dec.total.gross - dec.total.vat && dec.orders === 5, 'totals add up, 5 orders');
  ok(dec.total.gross === dec.rows.reduce((a, r) => a + r.total, 0), 'the total equals the sum of what was charged, order by order');
  ok(dec.refunds.cents === 1795 && dec.refunds.orders === 1 && dec.rows[4].refund === 1795 && dec.rates[1].gross === g21, 'a refund is listed and summed, and NOT subtracted from turnover');
  ok(dec.rows.find(r => r.ref === 'FOND').kind === 'fondue' && dec.rows.find(r => r.ref === 'TEST').kind === 'test' && dec.rows[0].kind === 'takeaway', 'each row says what it was: takeaway, fondue, test cent');
  ok(dec.days.length === 5 && dec.days[0].date === '2026-12-01' && dec.days[0].gross9 === 1250 && dec.days[0].gross21 === 1795, 'per-day figures');
  ok(dec.check.length === 0, 'nothing to check by hand when every order adds up');
  const nov = vat.vatReport(orders, items, '2026-11-01', '2026-11-30');
  ok(nov.orders === 1 && nov.rows[0].ref === 'AAAA' && nov.total.gross === 2500 && nov.total.vat === Math.round(2500 * 9 / 109), 'November has only the order paid at 23:59 on the 30th');
  const q4 = vat.vatReport(orders, items, '2026-10-01', '2026-12-31');
  ok(q4.orders === 6 && q4.total.gross === nov.total.gross + dec.total.gross && q4.total.vat === nov.total.vat + dec.total.vat, 'the quarter is exactly its months added up');
  const none = vat.vatReport(orders, items, '2026-08-01', '2026-08-31');
  ok(none.orders === 0 && none.total.gross === 0 && none.rates.length === 2 && none.rows.length === 0, 'an empty period is zeros, not an error');
  // summer time: 1 July 00:30 Amsterdam is 30 June 22:30 UTC
  ok(vat.vatReport([{ id: 'x', public_ref: 'SUMR', paid_at: '2026-06-30T22:30:00.000Z', total_cents: 1250, vat_low_cents: 103, vat_high_cents: 0, msp_refund_cents: 0 }], [{ order_id: 'x', item_id: 'pizza', qty: 1, unit_price_cents: 1250, options_cents: 0, vat_rate: 9 }], '2026-07-01', '2026-07-31').orders === 1, 'summer time is followed too');
  // an order whose lines do not add up to the charge is named
  const odd = vat.vatReport([{ id: 'y', public_ref: 'ODDD', paid_at: '2026-12-10T12:00:00.000Z', total_cents: 1300, vat_low_cents: 107, vat_high_cents: 0, msp_refund_cents: 0 }], [{ order_id: 'y', item_id: 'pizza', qty: 1, unit_price_cents: 1250, options_cents: 0, vat_rate: 9 }], '2026-12-01', '2026-12-31');
  ok(odd.check.join() === 'ODDD', 'an order whose lines do not add up to the amount charged is named for a hand check');

  // ---- the file
  const csv = vat.vatCsv(dec), L = csv.replace(/^﻿/, '').trim().split('\r\n');
  ok(csv.charCodeAt(0) === 0xfeff && L.length === 7 && L[0].split(';').length === 13 && L.every(l => l.split(';').length === 13), 'CSV: BOM, header + 5 orders + total, 13 columns each');
  ok(L[1] === '2026-12-01;00:00;BBBB;afhaal;12,50;1,03;11,47;17,95;3,12;14,83;30,45;0,00;tx-BBBB', 'a row in Dutch notation: ' + L[1]);
  ok(/^Totaal 2026-12-01 t\/m 2026-12-31;;5 bestellingen;/.test(L[6]) && L[6].split(';')[10] === (dec.total.gross / 100).toFixed(2).replace('.', ','), 'the last line is the total');
  ok(!/@|Jan|naam/i.test(csv.split('\r\n').slice(1).join()), 'no guest names or addresses in the file');
  ok(vat.vatCsv({ ...none }).split('\r\n').length === 3, 'an empty period still gives a header and a zero total');

  // ---- who may see it
  ok(admin.can({ role: 'owner' }, 'vat_report') && !admin.can({ role: 'staff' }, 'vat_report') && !admin.can(null, 'vat_report'), 'the report is the owner\'s: staff and strangers are refused');
  const src = require('fs').readFileSync(__dirname + '/../ordering/worker/src/admin.js', 'utf8');
  ok(/api\/vat\.csv'\) && m === 'GET'\) \{[^\n]*\n\s*if \(!can\(me, 'vat_report'\)\)/.test(src) && src.indexOf("api/vat'") > src.indexOf("if (!me) return p.startsWith('/beheer/api/')"), 'both routes sit behind the session check and the role check');

  if (fails.length) { console.log(fails.map(f => 'FAIL ' + f).join('\n')); process.exit(1); }
  console.log('tests/vat.test.js: ' + n + ' checks passed');
})();
