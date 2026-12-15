// /keuken — the kitchen screen. No framework, no build step. It asks the server every 15 seconds
// (and whenever the screen wakes) for today's paid orders; everything on screen comes from
// /keuken/api/orders. A new order rings once and is outlined until someone taps it.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  var POLL = 15000, B = null, seen = null, fresh = {}, skew = 0, lastOk = 0, timer = null, busy = false;
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;

  function api(method, path, body) {
    return fetch(path, { method: method, credentials: 'same-origin', cache: 'no-store', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); });
  }
  function now() { return Date.now() + skew; }   // the server's clock: a tablet's own may be minutes off
  function hm(d) { return new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false }).format(d); }
  function money(c) { return new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(c / 100); }

  // ---- sound: a browser only lets a page make noise after a touch, so the first tap arms it
  var ctx = null, wantSound = true; try { wantSound = localStorage.getItem('keuken.sound') !== 'off'; } catch (e) {}
  function armed() { return !!ctx && ctx.state === 'running'; }
  function arm() {
    if (!wantSound) return;
    try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!ctx) ctx = new AC(); if (ctx.state !== 'running') ctx.resume().then(paintSound, function () {}); } catch (e) {}
    paintSound();
  }
  function ring() {
    if (!wantSound || !armed()) return;
    [0, 0.28, 0.56].forEach(function (at, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + at;
      o.type = 'sine'; o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.6, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
      o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 0.26);
    });
  }
  function paintSound() {
    var b = $('sound'); b.setAttribute('aria-pressed', wantSound ? 'true' : 'false'); b.textContent = wantSound ? 'Geluid aan' : 'Geluid uit';
    $('hint').hidden = !wantSound || armed() || !B;
  }
  $('sound').addEventListener('click', function (ev) {
    ev.stopPropagation(); wantSound = !wantSound; try { localStorage.setItem('keuken.sound', wantSound ? 'on' : 'off'); } catch (e) {}
    if (wantSound) { arm(); setTimeout(ring, 150); } paintSound();
  });
  document.addEventListener('pointerdown', arm, { passive: true });

  // ---- keep the screen awake while the board is showing (the tablet's own auto-lock still wins without this)
  var lock = null;
  function wake() { try { if (navigator.wakeLock && document.visibilityState === 'visible' && B) navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () {}); } catch (e) {} }

  // ---- painting
  function card(o) {
    var c = el('article', 'card'), mins = Math.round((Date.parse(o.ready_ts) - now()) / 60000);
    if (!o.done) { if (mins < 0) c.classList.add('late'); else if (mins <= 15) c.classList.add('soon'); if (fresh[o.id]) c.classList.add('fresh'); }
    var h = el('div', 'head'); h.appendChild(el('span', 'when', o.ready));
    if (!o.done) h.appendChild(el('span', 'left', mins < 0 ? Math.abs(mins) + ' min te laat' : mins === 0 ? 'nu' : 'over ' + mins + ' min'));
    if (fresh[o.id] && !o.done) h.appendChild(el('span', 'new', 'Nieuw'));
    h.appendChild(el('span', 'ref', o.ref)); c.appendChild(h);
    var ul = el('ul', 'lines');
    o.lines.forEach(function (l) {
      var li = el('li'); li.appendChild(el('span', 'qty', l.qty + '×')); li.appendChild(el('span', 'nm', l.name));
      if (l.options) li.appendChild(el('span', 'opt', l.options));
      if (l.note) li.appendChild(el('span', 'lnote', l.note));
      ul.appendChild(li);
    });
    c.appendChild(ul);
    if (o.note) c.appendChild(el('p', 'onote', 'Opmerking: ' + o.note));
    if (o.refund_cents) c.appendChild(el('p', 'refund', 'Let op: ' + money(o.refund_cents) + ' terugbetaald'));
    var w = el('p', 'who'), nm = el('b', null, o.name || 'Geen naam'); w.appendChild(nm);
    if (o.phone) { var a = el('a', null, o.phone); a.href = 'tel:' + o.phone.replace(/[^0-9+]/g, ''); w.appendChild(a); }
    w.appendChild(el('span', null, 'besteld ' + o.ordered)); w.appendChild(el('span', null, money(o.total_cents) + ' betaald')); c.appendChild(w);
    var act = el('div', 'act'), b = el('button', o.done ? 'undo' : 'big', o.done ? 'Terugzetten' : 'Klaar'); b.type = 'button';
    b.addEventListener('click', function (ev) { ev.stopPropagation(); b.disabled = true; setState(o, o.done ? 'new' : 'done'); });
    act.appendChild(b); c.appendChild(act);
    c.addEventListener('click', function () { if (fresh[o.id]) { delete fresh[o.id]; paint(); } });
    return c;
  }
  function paint() {
    if (!B) return;
    var todo = B.takeaway.filter(function (o) { return !o.done; }), done = B.takeaway.filter(function (o) { return o.done; });
    $('date').textContent = new Intl.DateTimeFormat('nl-NL', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(B.today + 'T12:00:00Z'));
    $('count').textContent = todo.length === 0 ? 'Niets open' : todo.length === 1 ? '1 bestelling open' : todo.length + ' bestellingen open';
    var T = $('todo'); T.textContent = ''; todo.forEach(function (o) { T.appendChild(card(o)); });
    $('empty').hidden = todo.length > 0; $('todo-title').textContent = 'Te maken' + (todo.length ? ' (' + todo.length + ')' : '');
    var Dn = $('done'); Dn.textContent = ''; done.slice().reverse().forEach(function (o) { Dn.appendChild(card(o)); });
    $('donebox').hidden = !done.length; $('done-title').textContent = 'Klaar (' + done.length + ')';
    var F = $('fonduelist'); F.textContent = '';
    B.fondue.forEach(function (f) {
      var li = el('li'); li.appendChild(el('span', 't', f.time)); li.appendChild(el('span', 'g', f.guests + ' personen'));
      li.appendChild(el('span', 'n', (f.name || 'Geen naam') + ' · ' + f.ref)); if (f.note) li.appendChild(el('span', 'lnote fn', f.note)); F.appendChild(li);
    });
    $('fondue').hidden = !B.fondue.length;
    $('label').textContent = B.label || 'Keukenscherm';
    document.title = (todo.length ? '(' + todo.length + ') ' : '') + 'Keuken · ' + (B.cafe || 'Oud-Kempen');
    paintSound();
  }
  function paintNet() {
    var n = $('net'), old = lastOk && Date.now() - lastOk > 45000;
    n.className = 'net' + (old ? ' bad' : '');
    n.textContent = !lastOk ? '' : old ? 'Geen verbinding sinds ' + hm(new Date(lastOk)) : '';
    $('upd').textContent = lastOk ? 'bijgewerkt ' + new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(lastOk)) : '';
    $('clock').textContent = hm(new Date(now()));
  }
  function show(which) { $('pair').hidden = which !== 'pair'; $('board').hidden = which !== 'board'; }

  // ---- data
  function load() {
    if (busy) return; busy = true;
    api('GET', '/keuken/api/orders').then(function (r) {
      busy = false;
      if (r.status === 401) { B = null; seen = null; show('pair'); $('hometip').hidden = standalone; return; }
      if (!r.ok) return;
      lastOk = Date.now(); skew = Date.parse(r.j.now) - lastOk; if (!isFinite(skew)) skew = 0;
      var first = seen === null, ids = {}, rang = false;
      r.j.takeaway.forEach(function (o) { ids[o.id] = 1; if (!first && !seen[o.id] && !o.done) { fresh[o.id] = 1; rang = true; } });
      seen = ids; B = r.j; show('board'); paint(); paintNet(); wake(); if (rang) ring();
    }).catch(function () { busy = false; paintNet(); });
  }
  function setState(o, state) {
    api('POST', '/keuken/api/state', { id: o.id, state: state }).then(function (r) {
      if (r.ok) { o.done = state === 'done'; delete fresh[o.id]; paint(); }
      load();
    }).catch(function () { paint(); paintNet(); });
  }
  $('pairform').addEventListener('submit', function (ev) {
    ev.preventDefault(); var err = $('pairerr'); err.hidden = true;
    api('POST', '/keuken/pair', { code: $('code').value }).then(function (r) {
      if (r.ok) { $('code').value = ''; load(); return; }
      err.textContent = r.j.error === 'code' ? 'Deze code klopt niet of is verlopen. Vraag de eigenaar om een nieuwe.' : 'Dat lukte niet. Controleer de verbinding en probeer het opnieuw.'; err.hidden = false;
    }).catch(function () { err.textContent = 'Dat lukte niet. Controleer de verbinding en probeer het opnieuw.'; err.hidden = false; });
  });
  var unArmed = 0;
  $('unpair').addEventListener('click', function (ev) {
    ev.stopPropagation(); var b = $('unpair');
    if (Date.now() - unArmed > 5000) { unArmed = Date.now(); b.textContent = 'Tik nog een keer om te ontkoppelen'; setTimeout(function () { b.textContent = 'Dit scherm ontkoppelen'; }, 5000); return; }
    api('POST', '/keuken/unpair', {}).then(function () { location.reload(); }).catch(function () {});
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { load(); wake(); } });
  window.addEventListener('online', load);
  timer = setInterval(load, POLL);
  setInterval(function () { paintNet(); if (B && new Date().getSeconds() < 5) paint(); }, 5000);   // the "over 12 min" labels move once a minute
  paintSound(); load();
})();
