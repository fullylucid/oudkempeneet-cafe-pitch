// /beheer — the VAT report for the café's bookkeeper (Schyler, 2026-12-14). Read-only.
//
// What it counts: every order with status `paid`, on the Amsterdam calendar day the payment was
// confirmed (`paid_at`) — takeaway, prepaid fondue reservations and the go-live test cent alike,
// because each of them is money on the MultiSafepay statement.
// Turnover per rate comes from the order's own lines (price and rate as they were when the guest
// paid, never today's menu); the VAT is the amount stored on the order when it was placed, which is
// the amount the guest was shown. Nothing here is recomputed from a later price.
//
// Refunds are NOT subtracted. The Worker only knows a refund's total (`msp_refund_cents`), not its
// date nor which rate it belongs to, so it cannot place one in a period honestly. They are listed
// per order and summed, and the bookkeeper takes the date from MultiSafepay.
import { amsDate, addDays, validYmd } from './hours.js';
import { FONDUE_ITEM } from './fondue.js';

export const MAX_DAYS = 366;
// Pure: ?from=&to= → the period, or the reason it is refused.
export function validatePeriod(from, to) {
  if (!validYmd(from) || !validYmd(to) || to < from) return { error: 'dates' };
  if (to > addDays(from, MAX_DAYS - 1)) return { error: 'period' };
  return { ok: true, from, to };
}
const amsTime = d => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
// Pure: paid orders + their lines → the report for [from, to] (Amsterdam days, both included).
export function vatReport(orders, items, from, to) {
  const by = {}; for (const i of items) (by[i.order_id] = by[i.order_id] || []).push(i);
  const rows = [], days = {}, sum = { n: 0, gross9: 0, vat9: 0, gross21: 0, vat21: 0, refund: 0, refunded: 0 }, check = [];
  for (const o of orders) {
    const at = new Date(o.paid_at); if (isNaN(at)) continue;
    const date = amsDate(at); if (date < from || date > to) continue;
    const lines = by[o.id] || []; let gross9 = 0, gross21 = 0, other = 0;
    for (const l of lines) { const g = (l.unit_price_cents + (l.options_cents || 0)) * l.qty; if (l.vat_rate === 9) gross9 += g; else if (l.vat_rate === 21) gross21 += g; else other += g; }
    const vat9 = o.vat_low_cents, vat21 = o.vat_high_cents, refund = o.msp_refund_cents || 0;
    // the lines must add up to what was charged; an order where they do not is named, never silently summed
    if (other || gross9 + gross21 !== o.total_cents) check.push(o.public_ref);
    const kind = lines.length === 1 && lines[0].item_id === FONDUE_ITEM ? 'fondue' : lines.length === 1 && lines[0].item_id === 'test' ? 'test' : 'takeaway';
    rows.push({ date, time: amsTime(at), ref: o.public_ref, kind, gross9, vat9, gross21, vat21, total: o.total_cents, refund, txid: o.msp_order_id || '' });
    const d = days[date] = days[date] || { date, n: 0, gross9: 0, vat9: 0, gross21: 0, vat21: 0 };
    for (const t of [d, sum]) { t.n++; t.gross9 += gross9; t.vat9 += vat9; t.gross21 += gross21; t.vat21 += vat21; }
    if (refund) { sum.refund += refund; sum.refunded++; }
  }
  rows.sort((a, b) => (a.date + a.time + a.ref).localeCompare(b.date + b.time + b.ref));
  const rate = (r, gross, vat) => ({ rate: r, gross, vat, net: gross - vat });
  return { from, to, orders: sum.n, rates: [rate(9, sum.gross9, sum.vat9), rate(21, sum.gross21, sum.vat21)],
    total: { gross: sum.gross9 + sum.gross21, vat: sum.vat9 + sum.vat21, net: sum.gross9 + sum.gross21 - sum.vat9 - sum.vat21 },
    refunds: { cents: sum.refund, orders: sum.refunded }, check, days: Object.keys(days).sort().map(k => days[k]), rows };
}
// Pure: the report as a file a Dutch spreadsheet opens as it stands — semicolons, decimal commas, a BOM.
const eur = c => (c < 0 ? '-' : '') + Math.floor(Math.abs(c) / 100) + ',' + String(Math.abs(c) % 100).padStart(2, '0');
const cell = v => { const s = String(v); return /[";\n\r]/.test(s) || /^[=+\-@\t]/.test(s) ? '"' + (/^[=+\-@\t]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
const KIND = { takeaway: 'afhaal', fondue: 'fondue (vooruitbetaald)', test: 'testbetaling' };
export function vatCsv(rep) {
  const out = [['Datum', 'Tijd', 'Referentie', 'Soort', 'Omzet 9% incl. btw', 'Btw 9%', 'Omzet 9% excl. btw', 'Omzet 21% incl. btw', 'Btw 21%', 'Omzet 21% excl. btw', 'Totaal incl. btw', 'Terugbetaald (niet verrekend)', 'MultiSafepay-transactie']];
  for (const r of rep.rows) out.push([r.date, r.time, r.ref, KIND[r.kind], eur(r.gross9), eur(r.vat9), eur(r.gross9 - r.vat9), eur(r.gross21), eur(r.vat21), eur(r.gross21 - r.vat21), eur(r.total), eur(r.refund), r.txid]);
  const [a, b] = rep.rates;
  out.push(['Totaal ' + rep.from + ' t/m ' + rep.to, '', rep.orders + ' bestellingen', '', eur(a.gross), eur(a.vat), eur(a.net), eur(b.gross), eur(b.vat), eur(b.net), eur(rep.total.gross), eur(rep.refunds.cents), '']);
  return '﻿' + out.map(r => r.map(cell).join(';')).join('\r\n') + '\r\n';
}
// The paid orders whose payment can fall inside the period. `paid_at` is UTC and Amsterdam is ahead
// of it, so the window is a day wide on both sides and vatReport keeps the exact days.
export async function loadVat(env, from, to) {
  const lo = addDays(from, -1) + 'T00:00:00.000Z', hi = addDays(to, 2) + 'T00:00:00.000Z';
  const [o, i] = await Promise.all([
    env.DB.prepare("select id,public_ref,paid_at,total_cents,vat_low_cents,vat_high_cents,msp_refund_cents,msp_order_id from orders where status='paid' and paid_at>=? and paid_at<?").bind(lo, hi).all(),
    env.DB.prepare("select i.order_id,i.item_id,i.qty,i.unit_price_cents,i.options_cents,i.vat_rate from order_items i join orders o on o.id=i.order_id where o.status='paid' and o.paid_at>=? and o.paid_at<?").bind(lo, hi).all(),
  ]);
  return vatReport(o.results, i.results, from, to);
}
