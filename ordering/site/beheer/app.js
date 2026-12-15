// /beheer — the back office page. Stage 1: opening hours (calendar + weekly rule) and the change log.
// No framework and no build step; every number on screen comes from /beheer/api/hours.
(function () {
  var T = {
    nl: { 'a.title': 'Beheer', 'a.logout': 'Uitloggen', 't.hours': 'Openingstijden', 't.log': 'Logboek', 't.menu': 'Menukaart', 'g.menu': 'Menukaart gewijzigd',
      'h.cal': 'Kalender', 'h.cal.hint': 'Tik op een dag om het café die dag te sluiten of andere tijden te geven. Voor een vakantie kiest u een begin- en einddatum.',
      'h.today': 'Vandaag', 'h.l.open': 'Normale tijden', 'h.l.diff': 'Andere tijden', 'h.l.shut': 'Gesloten', 'h.up': 'Komende afwijkingen', 'h.up.none': 'Geen afwijkingen gepland.',
      'h.week': 'Vaste openingstijden', 'h.week.hint': 'Deze tijden gelden elke week, tenzij de kalender voor een dag iets anders zegt.', 'h.week.save': 'Vaste tijden opslaan',
      'h.offs': 'Online bestellen kan vanaf {f} en sluit {n} minuten voor sluitingstijd.', 'w.closed': 'Gesloten', 'w.open': 'Open', 'w.close': 'Dicht', 'shut': 'Gesloten', 'shut.s': 'Dicht',
      'd.from': 'Van', 'd.to': 'Tot en met', 'd.closed': 'Gesloten', 'd.times': 'Andere tijden', 'd.open': 'Open', 'd.close': 'Dicht', 'd.normal': 'Normale tijden (afwijking weghalen)',
      'd.note': 'Toelichting voor gasten (mag leeg blijven)', 'd.more': 'Engels en Duits', 'd.cancel': 'Annuleren', 'd.save': 'Opslaan', 'd.usual': 'Normaal op deze dag: {h}', 'edit': 'Wijzigen',
      'g.title': 'Logboek', 'g.hint': 'Elke wijziging in het beheer: wie, wanneer en wat.', 'g.none': 'Nog geen wijzigingen.',
      'g.login': 'Ingelogd', 'g.logout': 'Uitgelogd', 'g.logout_all': 'Overal uitgelogd', 'g.all': 'Overal uitloggen', 'g.all.hint': 'Beëindigt elke sessie van uw adres, op elk apparaat. Handig bij een verloren telefoon.',
      'r.one': '{n} fondue', 'r.title': 'Betaalde fonduereserveringen', 'r.line': '{t} · {g} personen · {n} · {e} · {r}', 'r.warn': 'Let op: voor deze dag(en) heeft een gast al betaald. Neem contact op met de gast en betaal terug in MultiSafepay voordat u sluit.', 'r.force': 'Toch opslaan', 'r.warn.week': 'Let op: met deze vaste tijden valt een betaalde reservering buiten de openingstijden. Neem contact op met de gast en betaal terug in MultiSafepay voordat u opslaat.', 'r.owner': 'Alleen de eigenaar kan de vaste tijden wijzigen.', 'e.role': 'Daar heeft u geen rechten voor.', 'e.reservations': 'Er zijn betaalde reserveringen op deze dag(en).', 'g.hours_week': 'Vaste tijden gewijzigd', 'g.hours_day': 'Kalender gewijzigd', 'g.hours_day_clear': 'Afwijking weggehaald',
      's.open': 'Online bestellen is nu open tot {l}. Het café sluit om {c}.', 's.today': 'Online bestellen is nu dicht. Vandaag weer vanaf {t}.', 's.tomorrow': 'Online bestellen is nu dicht. Morgen weer vanaf {t}.', 's.later': 'Online bestellen is nu dicht. Weer op {d} vanaf {t}.', 's.never': 'Er staat de komende twee maanden geen open dag in de kalender.',
      'f.saved': 'Opgeslagen. Gasten zien dit binnen een minuut.', 'e.times': 'De openingstijd moet voor de sluitingstijd liggen.', 'e.dates': 'Controleer de datums: de einddatum moet op of na de begindatum liggen.', 'e.past': 'Deze dag is al voorbij.', 'e.range': 'Maximaal drie maanden in één keer.',
      't.kitchen': 'Keuken', 'k.title': 'Keukenscherm', 'k.hint': 'Een tablet in de keuken die de betaalde bestellingen van vandaag laat zien, met een bel bij elke nieuwe. Het scherm kan bestellingen op "klaar" zetten en verder niets: geen prijzen, geen openingstijden, geen btw.',
      'k.s1': 'Open op de tablet in Safari het adres hieronder.', 'k.s2': 'Tik op Deel en kies "Zet op beginscherm". Open daarna het nieuwe icoon "Keuken".', 'k.s3': 'Maak hier een koppelcode en typ die op de tablet in.',
      'k.label': 'Naam van het scherm', 'k.make': 'Koppelcode maken', 'k.code.hint': 'Typ deze code op de tablet in. Hij werkt 15 minuten en één keer.', 'k.devices': 'Gekoppelde schermen', 'k.revoke.hint': 'Is een tablet weg of vervangen? Trek hem in: het scherm vraagt dan meteen om een nieuwe code.',
      'k.none': 'Nog geen scherm gekoppeld.', 'k.wait': 'wacht op de code, tot {t}', 'k.on': 'gekoppeld {d} · laatst gezien {s} · werkt tot {u}', 'k.revoke': 'Intrekken', 'k.revoke.sure': 'Nog een keer tikken om in te trekken', 'k.never': 'nog niet',
      'e.kitchen_full': 'Er zijn al tien schermen gekoppeld. Trek er eerst een in.', 'g.kitchen_code': 'Koppelcode voor keukenscherm gemaakt', 'g.kitchen_paired': 'Keukenscherm gekoppeld', 'g.kitchen_revoke': 'Keukenscherm ingetrokken',
      't.vat': 'Btw', 'v.title': 'Btw-overzicht', 'v.hint': 'Voor de boekhouder: alle betaalde online bestellingen en vooruitbetaalde fonduereserveringen, op de dag van betaling.',
      'v.m0': 'Deze maand', 'v.m1': 'Vorige maand', 'v.q0': 'Dit kwartaal', 'v.q1': 'Vorig kwartaal', 'v.rate': 'Tarief', 'v.gross': 'Omzet incl. btw', 'v.vat': 'Btw', 'v.net': 'Omzet excl. btw', 'v.total': 'Totaal',
      'v.count.0': 'Geen betaalde bestellingen in deze periode.', 'v.count.1': '1 betaalde bestelling.', 'v.count.n': '{n} betaalde bestellingen.',
      'v.refund': 'Terugbetaald op bestellingen uit deze periode: {a} ({n}×). Dit bedrag is NIET van de cijfers hierboven afgetrokken: de datum van een terugbetaling staat in MultiSafepay, niet hier.',
      'v.check': 'Controleer deze bestelling(en) met de hand, de regels tellen niet op tot het betaalde bedrag: {r}', 'v.csv': 'Download voor de boekhouder (CSV)',
      'v.csv.hint': 'Eén regel per bestelling, met het MultiSafepay-transactienummer. Opent in Excel. Bevat geen namen of adressen van gasten.', 'v.orders': 'Bestellingen in deze periode',
      'v.date': 'Datum', 'v.ref': 'Ref.', 'v.kind': 'Soort', 'v.g9': '9% incl.', 'v.g21': '21% incl.', 'v.tot': 'Totaal', 'v.rf': 'Terugbetaald', 'v.k.takeaway': 'Afhaal', 'v.k.fondue': 'Fondue', 'v.k.test': 'Test',
      'e.period': 'Maximaal een jaar in één keer.', 'g.vat_export': 'Btw-overzicht gedownload',
      'e.all_closed': 'Elke dag staat op gesloten. Gebruik de kalender voor een vakantie.', 'e.mode': 'Kies gesloten, andere tijden of normale tijden.', 'e.net': 'Dat lukte niet. Controleer de verbinding en probeer het opnieuw.', 'other': 'English' },
    en: { 'a.title': 'Back office', 'a.logout': 'Log out', 't.hours': 'Opening hours', 't.log': 'Change log', 't.menu': 'Menu', 'g.menu': 'Menu changed',
      'h.cal': 'Calendar', 'h.cal.hint': 'Tap a day to close the café that day or give it different hours. For a holiday, choose a first and a last date.',
      'h.today': 'Today', 'h.l.open': 'Usual hours', 'h.l.diff': 'Different hours', 'h.l.shut': 'Closed', 'h.up': 'Coming changes', 'h.up.none': 'Nothing planned.',
      'h.week': 'Usual opening hours', 'h.week.hint': 'These hours apply every week, unless the calendar says something else for a day.', 'h.week.save': 'Save usual hours',
      'h.offs': 'Online ordering starts at {f} and stops {n} minutes before closing time.', 'w.closed': 'Closed', 'w.open': 'Open', 'w.close': 'Close', 'shut': 'Closed', 'shut.s': 'Shut',
      'd.from': 'From', 'd.to': 'Up to and including', 'd.closed': 'Closed', 'd.times': 'Different hours', 'd.open': 'Open', 'd.close': 'Close', 'd.normal': 'Usual hours (remove the change)',
      'd.note': 'Note for guests (may stay empty)', 'd.more': 'English and German', 'd.cancel': 'Cancel', 'd.save': 'Save', 'd.usual': 'Usually on this day: {h}', 'edit': 'Change',
      'g.title': 'Change log', 'g.hint': 'Every change made here: who, when and what.', 'g.none': 'No changes yet.',
      'g.login': 'Logged in', 'g.logout': 'Logged out', 'g.logout_all': 'Logged out everywhere', 'g.all': 'Log out everywhere', 'g.all.hint': 'Ends every session of your address, on every device. Useful after a lost phone.',
      'r.one': '{n} fondue', 'r.title': 'Paid fondue reservations', 'r.line': '{t} · {g} guests · {n} · {e} · {r}', 'r.warn': 'Careful: a guest has already paid for a table on these dates. Contact the guest and refund in MultiSafepay before you close.', 'r.force': 'Save anyway', 'r.warn.week': 'Careful: with these usual hours a paid reservation falls outside opening time. Contact the guest and refund in MultiSafepay before you save.', 'r.owner': 'Only the owner can change the usual hours.', 'e.role': 'You do not have the rights for that.', 'e.reservations': 'There are paid reservations on these dates.', 'g.hours_week': 'Usual hours changed', 'g.hours_day': 'Calendar changed', 'g.hours_day_clear': 'Change removed',
      's.open': 'Online ordering is open now until {l}. The café closes at {c}.', 's.today': 'Online ordering is closed now. Today from {t}.', 's.tomorrow': 'Online ordering is closed now. Tomorrow from {t}.', 's.later': 'Online ordering is closed now. Again on {d} from {t}.', 's.never': 'The calendar has no open day in the next two months.',
      'f.saved': 'Saved. Guests see this within a minute.', 'e.times': 'The opening time must be before the closing time.', 'e.dates': 'Check the dates: the last date must be on or after the first.', 'e.past': 'This day has already passed.', 'e.range': 'At most three months at a time.',
      't.kitchen': 'Kitchen', 'k.title': 'Kitchen screen', 'k.hint': 'A tablet in the kitchen that shows today\'s paid orders and rings at every new one. The screen can mark orders "done" and nothing else: no prices, no opening hours, no VAT.',
      'k.s1': 'On the tablet, open the address below in Safari.', 'k.s2': 'Tap Share and choose "Add to Home Screen". Then open the new "Keuken" icon.', 'k.s3': 'Make a pairing code here and type it in on the tablet.',
      'k.label': 'Name of the screen', 'k.make': 'Make a pairing code', 'k.code.hint': 'Type this code in on the tablet. It works once, for 15 minutes.', 'k.devices': 'Paired screens', 'k.revoke.hint': 'Tablet lost or replaced? Revoke it: the screen then asks for a new code at once.',
      'k.none': 'No screen paired yet.', 'k.wait': 'waiting for the code, until {t}', 'k.on': 'paired {d} · last seen {s} · works until {u}', 'k.revoke': 'Revoke', 'k.revoke.sure': 'Tap again to revoke', 'k.never': 'not yet',
      'e.kitchen_full': 'Ten screens are already paired. Revoke one first.', 'g.kitchen_code': 'Pairing code for a kitchen screen made', 'g.kitchen_paired': 'Kitchen screen paired', 'g.kitchen_revoke': 'Kitchen screen revoked',
      't.vat': 'VAT', 'v.title': 'VAT report', 'v.hint': 'For the bookkeeper: every paid online order and prepaid fondue reservation, on the day it was paid.',
      'v.m0': 'This month', 'v.m1': 'Last month', 'v.q0': 'This quarter', 'v.q1': 'Last quarter', 'v.rate': 'Rate', 'v.gross': 'Turnover incl. VAT', 'v.vat': 'VAT', 'v.net': 'Turnover excl. VAT', 'v.total': 'Total',
      'v.count.0': 'No paid orders in this period.', 'v.count.1': '1 paid order.', 'v.count.n': '{n} paid orders.',
      'v.refund': 'Refunded on orders from this period: {a} ({n}×). This amount is NOT subtracted from the figures above: the date of a refund is in MultiSafepay, not here.',
      'v.check': 'Check these orders by hand, their lines do not add up to the amount paid: {r}', 'v.csv': 'Download for the bookkeeper (CSV)',
      'v.csv.hint': 'One line per order, with the MultiSafepay transaction number. Opens in Excel. Holds no guest names or addresses.', 'v.orders': 'Orders in this period',
      'v.date': 'Date', 'v.ref': 'Ref.', 'v.kind': 'Kind', 'v.g9': '9% incl.', 'v.g21': '21% incl.', 'v.tot': 'Total', 'v.rf': 'Refunded', 'v.k.takeaway': 'Takeaway', 'v.k.fondue': 'Fondue', 'v.k.test': 'Test',
      'e.period': 'At most one year at a time.', 'g.vat_export': 'VAT report downloaded',
      'e.all_closed': 'Every day is set to closed. Use the calendar for a holiday.', 'e.mode': 'Choose closed, different hours or usual hours.', 'e.net': 'That did not work. Check the connection and try again.', 'other': 'Nederlands' }
  };
  var lang = 'nl'; try { lang = localStorage.getItem('beheer.lang') || 'nl'; } catch (e) {}
  if (!T[lang]) lang = 'nl';
  var loc = function () { return lang === 'nl' ? 'nl-NL' : 'en-GB'; };
  function t(k, v) { var s = T[lang][k] || k; if (v) for (var x in v) s = s.replace('{' + x + '}', v[x]); return s; }
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }

  // ---- dates: plain YYYY-MM-DD strings, arithmetic at noon UTC so no timezone can shift a day
  function D(ymd) { return new Date(ymd + 'T12:00:00Z'); }
  function ymdOf(d) { return d.toISOString().slice(0, 10); }
  function addDays(ymd, n) { var d = D(ymd); d.setUTCDate(d.getUTCDate() + n); return ymdOf(d); }
  function wd(ymd) { return D(ymd).getUTCDay(); }
  function longDate(ymd) { return new Intl.DateTimeFormat(loc(), { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(D(ymd)); }
  function shortDate(ymd) { return new Intl.DateTimeFormat(loc(), { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(D(ymd)); }
  function dayName(n, style) { return new Intl.DateTimeFormat(loc(), { timeZone: 'UTC', weekday: style || 'long' }).format(D(addDays('2026-11-15', n))); }   // 2026-11-15 is a Sunday

  var H = null, EX = {}, RES = {}, ME = { can: {} }, view = null;   // view = first day of the month on screen
  function api(method, path, body) {
    return fetch(path, { method: method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { if (r.status === 401) { location.replace('/beheer'); throw new Error('login'); } return r.json().then(function (j) { return { ok: r.ok, j: j }; }); });
  }
  function usual(ymd) { var w = H.week[wd(ymd)]; return w.closed ? null : w.open + '–' + w.close; }
  function take(j) { H = j; EX = {}; RES = {}; j.exceptions.forEach(function (e) { EX[e.date] = e; }); (j.reservations || []).forEach(function (r) { (RES[r.date] = RES[r.date] || []).push(r); }); if (!view) view = j.today.slice(0, 8) + '01'; paintAll(); }
  function flash(k) { var f = $('flash'); f.textContent = t(k); f.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(function () { f.hidden = true; }, 5000); }

  function paintState() {
    var s = H.state, m = function (n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }, e = $('state');
    e.className = 'state ' + (s.open ? 'is-open' : 'is-shut');
    e.textContent = s.open ? t('s.open', { c: m(s.close), l: m(s.last) }) : s.at === null ? t('s.never') : s.when === 'later' ? t('s.later', { d: longDate(s.date), t: m(s.at) }) : t('s.' + s.when, { t: m(s.at) });
  }
  function paintCal() {
    var first = view, y = +first.slice(0, 4), mo = +first.slice(5, 7), cal = $('cal');
    $('month').textContent = new Intl.DateTimeFormat(loc(), { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(D(first));
    cal.textContent = '';
    for (var i = 1; i <= 7; i++) cal.appendChild(el('div', 'dow', dayName(i % 7, 'short')));
    var lead = (wd(first) + 6) % 7, start = addDays(first, -lead);
    for (var c = 0; c < 42; c++) {
      var d = addDays(start, c), inMonth = +d.slice(5, 7) === mo && +d.slice(0, 4) === y;
      if (c >= 35 && !inMonth && +addDays(start, 35).slice(5, 7) !== mo) break;
      var ex = EX[d], u = usual(d), past = d < H.today;
      var b = el('button', 'day' + (inMonth ? '' : ' out') + (past ? ' past' : '') + (d === H.today ? ' today' : '') + (ex ? (ex.closed ? ' shut ex' : ' diff ex') : (u ? '' : ' shut')));
      b.type = 'button'; b.setAttribute('data-d', d); b.disabled = past;
      b.appendChild(el('span', 'num', String(+d.slice(8))));
      // two spans so a phone-width cell can stack "15:00" over "21:00" and say "Dicht" where "Gesloten" will not fit
      var hrs = el('span', 'hrs'), o = ex ? (ex.closed ? null : ex.open) : (u ? H.week[wd(d)].open : null), cl = ex ? (ex.closed ? null : ex.close) : (u ? H.week[wd(d)].close : null);
      if (o) { hrs.appendChild(el('span', 'o', o)); hrs.appendChild(el('span', 'sep', '–')); hrs.appendChild(el('span', 'c', cl)); }
      else { hrs.appendChild(el('span', 'full', t('shut'))); hrs.appendChild(el('span', 'short', t('shut.s'))); }
      b.appendChild(hrs);
      if (RES[d]) b.appendChild(el('span', 'res', t('r.one', { n: RES[d].length })));
      var note = ex && ex.note && (ex.note[lang] || ex.note.nl); if (note) b.appendChild(el('span', 'note', note));
      b.setAttribute('aria-label', longDate(d) + ': ' + (ex ? (ex.closed ? t('shut') : ex.open + '–' + ex.close) : (u || t('shut'))));
      cal.appendChild(b);
    }
  }
  function paintUpcoming() {
    var ul = $('upcoming'), rows = H.exceptions.filter(function (e) { return e.date >= H.today; }); ul.textContent = '';
    if (!rows.length) { ul.appendChild(el('li', 'none', t('h.up.none'))); return; }
    // fold consecutive days with the same setting into one line: "ma 21 dec – zo 3 jan · Gesloten"
    var runs = [], same = function (a, b) { return a.closed === b.closed && a.open === b.open && a.close === b.close && (a.note.nl || '') === (b.note.nl || ''); };
    rows.forEach(function (e) { var r = runs[runs.length - 1]; if (r && addDays(r.to, 1) === e.date && same(r.e, e)) r.to = e.date; else runs.push({ from: e.date, to: e.date, e: e }); });
    runs.forEach(function (r) {
      var li = el('li'), b = el('button', 'quiet', t('edit')); b.type = 'button';
      li.appendChild(el('span', 'when', r.from === r.to ? shortDate(r.from) : shortDate(r.from) + ' – ' + shortDate(r.to)));
      li.appendChild(el('span', 'what ' + (r.e.closed ? 'shut' : 'diff'), r.e.closed ? t('shut') : r.e.open + '–' + r.e.close));
      li.appendChild(el('span', 'why', r.e.note[lang] || r.e.note.nl || ''));
      b.addEventListener('click', function () { openDay(r.from, r.to); }); li.appendChild(b); ul.appendChild(li);
    });
  }
  function paintWeek() {
    var box = $('weekrows'); box.textContent = '';
    [1, 2, 3, 4, 5, 6, 0].forEach(function (n) {
      var w = H.week[n], row = el('div', 'wrow' + (w.closed ? ' off' : '')); row.setAttribute('data-wd', n);
      row.appendChild(el('span', 'wname', dayName(n)));
      var o = el('input'); o.type = 'time'; o.step = 300; o.value = w.open; o.className = 'wo'; o.setAttribute('aria-label', dayName(n) + ' ' + t('w.open'));
      var c = el('input'); c.type = 'time'; c.step = 300; c.value = w.close === '24:00' ? '23:59' : w.close; c.className = 'wc'; c.setAttribute('aria-label', dayName(n) + ' ' + t('w.close'));
      var lab = el('label', 'wshut'), cb = el('input'); cb.type = 'checkbox'; cb.checked = w.closed; cb.className = 'wx';
      cb.addEventListener('change', function () { row.classList.toggle('off', cb.checked); });
      lab.appendChild(cb); lab.appendChild(el('span', null, t('w.closed')));
      row.appendChild(o); row.appendChild(el('span', 'dash', '–')); row.appendChild(c); row.appendChild(lab); box.appendChild(row);
    });
    $('offs').textContent = t('h.offs', { n: H.last_orders_offset_min, f: H.orders_from });
    var mayWeek = !!ME.can.hours_week; $('week').querySelector('button[type=submit]').hidden = !mayWeek; $('weekowner').hidden = mayWeek;
    box.querySelectorAll('input').forEach(function (i) { i.disabled = !mayWeek; });
  }
  function paintText() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = t(e.getAttribute('data-t')); });
    $('langbtn').textContent = t('other');
  }
  function paintAll() { paintText(); if (!H) return; paintState(); paintCal(); paintUpcoming(); paintWeek(); }

  // ---- the day dialog
  var dlg = $('dlg');
  function mode() { var r = document.querySelector('input[name=mode]:checked'); return r ? r.value : ''; }
  var force = false;
  function resIn(from, to) { var out = []; Object.keys(RES).sort().forEach(function (d) { if (d >= from && d <= to) out = out.concat(RES[d]); }); return out; }
  function paintRes(list, warn) {
    var box = $('d-res'), ul = $('d-reslist'); ul.textContent = ''; box.hidden = !list.length; $('d-warn').hidden = !warn;
    list.forEach(function (r) { ul.appendChild(el('li', null, shortDate(r.date) + ' · ' + t('r.line', { t: r.time, g: r.guests, n: r.name || '–', e: r.email || '–', r: r.ref }))); });
  }
  function unforce() { force = false; $('d-save').textContent = t('d.save'); $('d-warn').hidden = true; }
  function syncDlg() { var m = mode(); $('d-timesrow').hidden = m !== 'times'; $('d-notes').hidden = m === 'normal' || !m; unforce(); paintRes(resIn($('d-from').value, $('d-to').value || $('d-from').value), false); }
  function openDay(from, to) {
    var ex = EX[from], u = usual(from);
    $('d-title').textContent = from === to ? longDate(from) : shortDate(from) + ' – ' + shortDate(to);
    $('d-normal').textContent = t('d.usual', { h: u || t('shut') });
    $('d-from').value = from; $('d-to').value = to; $('d-from').min = H.today; $('d-to').min = H.today;
    var m = ex ? (ex.closed ? 'closed' : 'times') : 'closed';
    document.querySelectorAll('input[name=mode]').forEach(function (r) { r.checked = r.value === m; });
    $('d-open').value = ex && !ex.closed ? ex.open : (H.week[wd(from)].open); $('d-close').value = ex && !ex.closed ? ex.close : (H.week[wd(from)].close);
    $('d-nl').value = ex ? ex.note.nl : ''; $('d-en').value = ex ? ex.note.en : ''; $('d-de').value = ex ? ex.note.de : '';
    $('d-err').hidden = true; syncDlg(); dlg.showModal();
  }
  document.querySelectorAll('input[name=mode]').forEach(function (r) { r.addEventListener('change', syncDlg); });
  $('d-from').addEventListener('change', function () { if ($('d-to').value < $('d-from').value) $('d-to').value = $('d-from').value; syncDlg(); });
  $('d-to').addEventListener('change', syncDlg);
  ['d-open', 'd-close'].forEach(function (id) { $(id).addEventListener('change', unforce); });
  $('d-cancel').addEventListener('click', function () { dlg.close(); });
  $('day').addEventListener('submit', function (ev) {
    ev.preventDefault(); var err = $('d-err'); err.hidden = true;
    var body = { from: $('d-from').value, to: $('d-to').value, mode: mode(), open: $('d-open').value, close: $('d-close').value, note: { nl: $('d-nl').value, en: $('d-en').value, de: $('d-de').value }, confirm: force };
    api('PUT', '/beheer/api/hours/days', body).then(function (r) {
      if (!r.ok && r.j.error === 'reservations') { paintRes(r.j.reservations, true); force = true; $('d-save').textContent = t('r.force'); return; }   // the server names the guests; a second, deliberate press saves
      if (!r.ok) { err.textContent = t('e.' + (r.j.error || 'net')); err.hidden = false; return; }
      dlg.close(); take(r.j); flash('f.saved');
    }).catch(function () { err.textContent = t('e.net'); err.hidden = false; });
  });
  $('cal').addEventListener('click', function (ev) { var b = ev.target.closest('button.day'); if (b && !b.disabled) openDay(b.getAttribute('data-d'), b.getAttribute('data-d')); });
  function shift(n) { var d = D(view); d.setUTCMonth(d.getUTCMonth() + n, 1); view = ymdOf(d); paintCal(); }
  $('prev').addEventListener('click', function () { shift(-1); }); $('next').addEventListener('click', function () { shift(1); });
  $('tod').addEventListener('click', function () { view = H.today.slice(0, 8) + '01'; paintCal(); });

  // ---- the weekly rule
  var wforce = false;
  function wunforce() { wforce = false; $('w-res').hidden = true; $('w-save').textContent = t('h.week.save'); }
  $('weekrows').addEventListener('change', wunforce);   // any edit takes the confirmation back
  $('week').addEventListener('submit', function (ev) {
    ev.preventDefault(); var week = [];
    document.querySelectorAll('#weekrows .wrow').forEach(function (row) { week[+row.getAttribute('data-wd')] = { closed: row.querySelector('.wx').checked, open: row.querySelector('.wo').value, close: row.querySelector('.wc').value }; });
    var btn = ev.target.querySelector('button[type=submit]'); btn.disabled = true;
    api('PUT', '/beheer/api/hours/week', { week: week, confirm: wforce }).then(function (r) {
      btn.disabled = false;
      if (!r.ok && r.j.error === 'reservations') {   // the server names the guests; a second, deliberate press saves
        var ul = $('w-reslist'); ul.textContent = ''; r.j.reservations.forEach(function (x) { ul.appendChild(el('li', null, shortDate(x.date) + ' · ' + t('r.line', { t: x.time, g: x.guests, n: x.name || '–', e: x.email || '–', r: x.ref }))); });
        $('w-res').hidden = false; wforce = true; $('w-save').textContent = t('r.force'); return; }
      if (!r.ok) { flash('e.' + (r.j.error || 'net')); return; } wunforce(); take(r.j); flash('f.saved');
    }).catch(function () { btn.disabled = false; flash('e.net'); });
  });

  // ---- log, tabs, language, logout
  function loadLog() {
    api('GET', '/beheer/api/log').then(function (r) {
      var tb = $('logrows'); tb.textContent = '';
      if (!r.j.rows.length) { var tr0 = el('tr'); tr0.appendChild(el('td', 'none', t('g.none'))); tb.appendChild(tr0); return; }
      r.j.rows.forEach(function (x) {
        var tr = el('tr'), detail = ''; try { var d = JSON.parse(x.detail || 'null'); if (Array.isArray(d) && x.action !== 'menu') detail = d.join('  '); else if (d && d.sessions !== undefined) detail = String(d.sessions); else if (x.action === 'menu' && Array.isArray(d)) detail = d.map(function (o) { return o.op + ' ' + (o.id || o.cat || '') + (o.fields ? ' (' + o.fields.join(', ') + ')' : '') + (o.price_cents != null ? ' ' + (o.price_cents / 100).toFixed(2) : ''); }).join('; '); else if (d) detail = (d.from === d.to ? d.from : d.from + ' – ' + d.to) + (d.mode === 'closed' ? ' · ' + t('shut') : d.mode === 'times' ? ' · ' + d.open + '–' + d.close : '') + (d.note ? ' · ' + d.note : ''); } catch (e) {}
        tr.appendChild(el('td', 'at', new Intl.DateTimeFormat(loc(), { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(x.at))));
        tr.appendChild(el('td', 'act', t('g.' + x.action))); tr.appendChild(el('td', 'det', detail)); tr.appendChild(el('td', 'who', x.who)); tb.appendChild(tr);
      });
    }).catch(function () {});
  }
  // ---- VAT report (owner only; the server refuses anyone else)
  var V = null, vp = '';
  function money(c) { return new Intl.NumberFormat(loc(), { style: 'currency', currency: 'EUR' }).format(c / 100); }
  function period(k) {   // month or quarter, this one or the one before, on the Amsterdam calendar
    var y = +H.today.slice(0, 4), m = +H.today.slice(5, 7) - 1, len = k.charAt(0) === 'q' ? 3 : 1, start = len === 3 ? m - m % 3 : m;
    if (k.charAt(1) === '1') start -= len;
    var a = new Date(Date.UTC(y, start, 1, 12)), b = new Date(Date.UTC(y, start + len, 0, 12));
    return { from: ymdOf(a), to: ymdOf(b) };
  }
  function paintVat() {
    document.querySelectorAll('#v-quick button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === vp ? 'true' : 'false'); });
    if (!V) return;
    $('v-period').textContent = longDate(V.from) + ' ' + V.from.slice(0, 4) + ' – ' + longDate(V.to) + ' ' + V.to.slice(0, 4);
    var sb = $('v-sumrows'); sb.textContent = '';
    V.rates.concat([{ sum: true, gross: V.total.gross, vat: V.total.vat, net: V.total.net }]).forEach(function (r) {
      var tr = el('tr', r.sum ? 'sum' : ''); tr.appendChild(el('td', null, r.sum ? t('v.total') : r.rate + '%'));
      tr.appendChild(el('td', null, money(r.gross))); tr.appendChild(el('td', null, money(r.vat))); tr.appendChild(el('td', null, money(r.net))); sb.appendChild(tr);
    });
    $('v-count').textContent = V.orders === 0 ? t('v.count.0') : V.orders === 1 ? t('v.count.1') : t('v.count.n', { n: V.orders });
    $('v-refund').hidden = !V.refunds.cents; $('v-refund').textContent = t('v.refund', { a: money(V.refunds.cents), n: V.refunds.orders });
    $('v-check').hidden = !V.check.length; $('v-check').textContent = t('v.check', { r: V.check.join(', ') });
    $('v-csv').href = '/beheer/api/vat.csv?from=' + V.from + '&to=' + V.to;
    var tb = $('v-rows'); tb.textContent = '';
    if (!V.rows.length) { var tr0 = el('tr'), td0 = el('td', 'none', t('v.count.0')); td0.colSpan = 8; tr0.appendChild(td0); tb.appendChild(tr0); }
    V.rows.forEach(function (r) {
      var tr = el('tr');
      [shortDate(r.date) + ' ' + r.time, r.ref, t('v.k.' + r.kind), money(r.gross9), money(r.gross21), money(r.vat9 + r.vat21), money(r.total), r.refund ? money(r.refund) : ''].forEach(function (x) { tr.appendChild(el('td', null, x)); });
      tb.appendChild(tr);
    });
  }
  function loadVat() {
    var f = $('v-from').value, to = $('v-to').value, err = $('v-err'); err.hidden = true; if (!f || !to) return;
    api('GET', '/beheer/api/vat?from=' + f + '&to=' + to).then(function (r) {
      if (!r.ok) { err.textContent = t('e.' + (r.j.error || 'net')); err.hidden = false; return; }
      V = r.j; paintVat();
    }).catch(function () { err.textContent = t('e.net'); err.hidden = false; });
  }
  function setPeriod(k) { var p = period(k); vp = k; $('v-from').value = p.from; $('v-to').value = p.to; loadVat(); }
  $('v-quick').addEventListener('click', function (ev) { var b = ev.target.closest('button[data-p]'); if (b) setPeriod(b.getAttribute('data-p')); });
  ['v-from', 'v-to'].forEach(function (id) { $(id).addEventListener('change', function () { vp = ''; paintVat(); loadVat(); }); });
  $('v-form').addEventListener('submit', function (ev) { ev.preventDefault(); loadVat(); });

  // ---- kitchen screens (owner only): make a pairing code, see and revoke the paired tablets
  var K = null;
  function dt(iso, withTime) { return iso ? new Intl.DateTimeFormat(loc(), withTime ? { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)) : t('k.never'); }
  function paintKitchen() {
    $('k-url').textContent = location.host + '/keuken';
    var ul = $('k-list'); ul.textContent = ''; if (!K) return;
    if (!K.length) { ul.appendChild(el('li', 'none', t('k.none'))); return; }
    K.forEach(function (d) {
      var li = el('li'), b = el('button', 'quiet', t('k.revoke')), armed = 0; b.type = 'button';
      li.appendChild(el('strong', null, d.label));
      li.appendChild(el('span', 'kmeta', d.paired ? t('k.on', { d: dt(d.paired_at), s: dt(d.last_seen_at, true), u: dt(d.until) }) : t('k.wait', { t: new Intl.DateTimeFormat(loc(), { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit' }).format(new Date(d.until)) })));
      b.addEventListener('click', function () {
        if (Date.now() - armed > 5000) { armed = Date.now(); b.textContent = t('k.revoke.sure'); return; }
        api('POST', '/beheer/api/kitchen/revoke', { id: d.id }).then(loadKitchen).catch(function () {});
      });
      li.appendChild(b); ul.appendChild(li);
    });
  }
  function loadKitchen() { return api('GET', '/beheer/api/kitchen/devices').then(function (r) { if (r.ok) { K = r.j.devices; paintKitchen(); } }).catch(function () {}); }
  $('k-form').addEventListener('submit', function (ev) {
    ev.preventDefault(); var err = $('k-err'); err.hidden = true;
    api('POST', '/beheer/api/kitchen/pair', { label: $('k-label').value }).then(function (r) {
      if (!r.ok) { err.textContent = t('e.' + (r.j.error || 'net')); err.hidden = false; return; }
      $('k-code').textContent = r.j.code; $('k-codebox').hidden = false; loadKitchen();
    }).catch(function () { err.textContent = t('e.net'); err.hidden = false; });
  });

  document.querySelectorAll('#tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      var tab = b.getAttribute('data-tab');
      document.querySelectorAll('#tabs button').forEach(function (x) { if (x === b) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
      $('p-hours').hidden = tab !== 'hours'; $('p-log').hidden = tab !== 'log'; $('p-vat').hidden = tab !== 'vat'; $('p-kitchen').hidden = tab !== 'kitchen'; if (tab === 'kitchen') { $('k-codebox').hidden = true; loadKitchen(); } if (tab === 'log') loadLog(); if (tab === 'vat' && !V) setPeriod('m0');
    });
  });
  $('langbtn').addEventListener('click', function () { lang = lang === 'nl' ? 'en' : 'nl'; try { localStorage.setItem('beheer.lang', lang); } catch (e) {} paintAll(); paintVat(); paintKitchen(); if (!$('p-log').hidden) loadLog(); });
  $('logout-all').addEventListener('click', function () { api('POST', '/beheer/logout-all', {}).then(function () { location.replace('/beheer'); }).catch(function () {}); });
  $('logout').addEventListener('click', function () { api('POST', '/beheer/logout', {}).then(function () { location.replace('/beheer'); }).catch(function () {}); });

  paintText();
  api('GET', '/beheer/api/me').then(function (r) { ME = r.j; $('me').textContent = r.j.email; $('tab-vat').hidden = !r.j.can.vat_report; $('tab-kitchen').hidden = !r.j.can.kitchen_devices; paintKitchen(); return api('GET', '/beheer/api/hours'); }).then(function (r) { take(r.j); }).catch(function () { flash('e.net'); });
})();
