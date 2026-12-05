/* ============================================================
   engine-ext.js — what this lab adds to the shared activity engine.

   Two activity types the Classification Lab added, which this lab needs as well:
     grid     a table of ticks — things down the side, properties along the top —
              marked row by row, so a wrong row is named but never corrected
     hotspot  click the features on a photograph or a drawing; the answer is the set of regions
   And one of its own:
     quick    a timed check of a station's facts, two answers to each question (Daniel, 5 Dec 2026; below)
   And one thing a question can SHOW beside its prompt, which is not the answer:
     svg      one of the lab's own drawings, by name (js/learn.js, DIAGRAMS)
   ============================================================ */
(function (global) {
  'use strict';
  var E = global.Engine, U = E.util, h = U.h;

  /* ============================= GRID ============================= */
  function grid(a, idx, id, draft) {
    var card = U.shell(a, idx);
    var wrap = h('div', 'gridq');
    var tbl = document.createElement('table');
    var thead = document.createElement('thead'), hr = document.createElement('tr');
    hr.appendChild(h('th', null, ''));
    (a.cols || []).forEach(function (c) {
      var th = document.createElement('th');
      th.innerHTML = '<span>' + esc(c.label || c) + '</span>' + (c.short ? '<small>' + esc(c.short) + '</small>' : '');
      hr.appendChild(th);
    });
    thead.appendChild(hr); tbl.appendChild(thead);
    var tb = document.createElement('tbody');
    var boxes = [];
    (a.rows || []).forEach(function (r, ri) {
      var tr = document.createElement('tr');
      var th = document.createElement('th'); th.setAttribute('scope', 'row');
      th.innerHTML = esc(r.label) + (r.note ? '<small>' + esc(r.note) + '</small>' : '');
      tr.appendChild(th);
      boxes[ri] = [];
      (a.cols || []).forEach(function (c, ci) {
        var td = document.createElement('td');
        var cb = document.createElement('input'); cb.type = 'checkbox';
        cb.setAttribute('aria-label', (r.label) + ' — ' + (c.label || c));
        td.appendChild(cb); tr.appendChild(td); boxes[ri][ci] = cb;
      });
      tb.appendChild(tr);
    });
    tbl.appendChild(tb); wrap.appendChild(tbl); card.appendChild(wrap);
    card.appendChild(h('p', 'act__hint', 'Tick every box that is true. A row is marked as a whole: it is right only when every tick in it is right.'));

    U.foot(card, function () {
      var resp = {};
      boxes.forEach(function (row, ri) { resp[ri] = row.map(function (cb, ci) { return cb.checked ? ci : -1; }).filter(function (x) { return x >= 0; }); });
      return global.Marking.check(a, id, resp).then(function (res) {
        Array.prototype.forEach.call(tb.children, function (tr, ri) {
          tr.classList.toggle('ok', !!res.gaps[ri]);
          tr.classList.toggle('no', !res.gaps[ri]);
        });
        return res;
      });
    }, function () {
      Array.prototype.forEach.call(tb.children, function (tr) { tr.classList.remove('ok', 'no'); });
    });
    /* kept through a reload (18 Nov 2026, engine.js keepable; an older engine.js has none): c: the boxes ticked, [row, column] */
    if (U.keepable) U.keepable(card, function () {
      var c = [];
      boxes.forEach(function (row, ri) { row.forEach(function (cb, ci) { if (cb.checked) c.push([ri, ci]); }); });
      return { c: c };
    }, function (d) {
      (Array.isArray(d.c) ? d.c : []).forEach(function (rc) { var cb = rc && boxes[rc[0]] && boxes[rc[0]][rc[1]]; if (cb) cb.checked = true; });
    }, draft);
    return card;
  }

  /* ============================= HOTSPOT ============================= */
  function hotspot(a, idx, id, draft) {
    var card = U.shell(a, idx);
    var stage = h('div', 'hs__stage');
    if (a.svg) {
      stage.innerHTML = global.Learn ? global.Learn.svgFor(a.svg) : '';
      if (stage.querySelector('svg.hs__fig')) stage.classList.add('hs__stage--fig');   /* a cell drawing: narrow, centred */
    } else if (a.img) {
      /* .hs__stage is position:relative and every clickable region is placed at left:x%,
         top:y%, so until the photograph lands the stage has no height and the regions pile
         into the corner. A student on a slow link could then click a region that is not yet
         where it will be — inside a question that is marked. The size comes from PHOTO_SIZE,
         which the build keys by the WHOLE filename for exactly this call. */
      var im = new Image();
      var whh = (global.PHOTO_SIZE || {})[a.img];
      if (whh) { im.width = whh[0]; im.height = whh[1]; }
      im.decoding = 'async'; im.alt = a.imgCap || ''; im.loading = 'lazy';
      im.src = 'assets/photos/' + a.img;
      /* a drawing (SVG) has no width of its own, so in the stage's fit-content box it shrank to nothing (found 5 Dec 2026: the
         nephron's "press the part where filtration happens" drew at 0 x 0). The stage takes a width from the card instead: all
         of it, or less where the drawing would be taller than a photograph may be (the stylesheet's min(520px, 62vh)). */
      if (/\.svg$/i.test(a.img) && whh) { stage.style.width = 'min(100%, calc(min(520px, 62vh) * ' + (whh[0] / whh[1]).toFixed(4) + '))'; im.style.width = '100%'; }
      stage.appendChild(im);
    }
    var picked = {}, btnOf = {};
    var count = h('p', 'hs__count');
    function paintCount() {
      var n = Object.keys(picked).length;
      count.innerHTML = '<b>' + n + '</b> of ' + a.need + ' chosen. Press a part to choose it; press it again to remove your choice.';
    }
    /* the rings in a new order each time (the audit of 5 Dec 2026): in the master's order the right one was nearly always the
       first, so "Place 1", the first ring a keyboard or a screen reader reaches, was the answer */
    qkShuffle(a.regions || []).forEach(function (r, k) {
      var b = h('button', 'hs__pt'); b.type = 'button';
      b.style.left = r.x + '%'; b.style.top = r.y + '%';
      var d = (r.r || 7) * 2;
      b.style.width = d + '%';            /* a circle: the stylesheet keeps it square with aspect-ratio */
      b.setAttribute('aria-pressed', 'false');
      /* a place on the picture, by its number only: its id is the answer's name (the audit, 4 Dec 2026: a screen reader read "Feature cortex") */
      b.setAttribute('aria-label', 'Place ' + (k + 1) + ' of ' + a.regions.length + ' on the picture');
      btnOf[r.id] = b;
      b.addEventListener('click', function () {
        if (b.dataset.locked === '1') return;
        if (picked[r.id]) { delete picked[r.id]; b.setAttribute('aria-pressed', 'false'); }
        else { picked[r.id] = 1; b.setAttribute('aria-pressed', 'true'); }
        paintCount();
      });
      stage.appendChild(b);
    });
    card.appendChild(stage);
    if (a.credit) { var cr = h('p', 'act__credit'); cr.innerHTML = a.credit; card.appendChild(cr); }
    card.appendChild(count); paintCount();

    /* its own wrong-answer words: a hotspot colours none of the features chosen (the right ones stay hidden), so the
       engine's "look again at the ones marked in red" would point at nothing (answers audit 3, 8 Oct 2026) */
    U.foot(card, function () {
      var sel = Object.keys(picked);
      if (!sel.length) return null;
      return global.Marking.check(a, id, sel);
    }, function () {
      picked = {};
      Array.prototype.forEach.call(stage.querySelectorAll('.hs__pt'), function (b) { b.setAttribute('aria-pressed', 'false'); b.dataset.locked = ''; });
      paintCount();
    }, 'Not right yet. Check each feature you chose, and how many the question asks for, then try once more.');
    if (U.keepable) U.keepable(card, function () {                      /* p: the parts chosen */
      return { p: Object.keys(picked) };
    }, function (d) {
      (Array.isArray(d.p) ? d.p : []).forEach(function (rid) {
        var b = Object.prototype.hasOwnProperty.call(btnOf, rid) ? btnOf[rid] : null;
        if (b) { picked[rid] = 1; b.setAttribute('aria-pressed', 'true'); }
      });
      paintCount();
    }, draft);
    return card;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }

  /* ============================= QUICK CHECK ============================= */
  /* A timed check of the facts of a station (Daniel, 5 Dec 2026, for the nephron: "a final check … they have to be able to
     answer these questions … get a certain number of correct answers in a specific number of seconds … it needs to be
     realistic and feasible"). The Gas Exchange Lab's quick-fire card (widgets.js quickfire, 4 Dec 2026) trains such facts
     on the Learn tab and never counts; this is a question of the station, and it counts like every other.
       spec (tools/build.mjs writes it; the page holds no answer):
         { type: 'quick', prompt, tags: { key: label }, pick: { key: n }, pass, secs, more,
           items: [{ id, tag, say, opts: [x, y] }], k: [the fingerprint of each item's right option] }
     Practise first, as often as wanted: every item once, in a new order, no clock, nothing recorded; a wrong answer shows the
     correct sentence until Next, and the item comes back later in the round (the quick-fire card's rules). The timed check:
     `pick` items of each group, mixed; the clock runs while a question waits for an answer, and the check ends at the last
     answer or when the time is up; a wrong answer is marked and the next question comes at once, and at the end the questions
     not right are listed WITHOUT their answers (a marked question never shows the answer; the practice shows each one). It is right when at least `pass` answers are right within `secs` seconds (`more` times as long
     for a pupil the teacher gave the Accommodation, LabHelp.on()), and that result is this question's Check: the first timed
     check of a round is its first try, as for every question. Each answer is checked as a two-option multiple-choice
     question by the lab's own Marking.check, so no answer is written in the page, and the two options change places at
     random. tools/build.mjs proves that the limit leaves a reader at 120 words a minute time to read every question of the
     longest draw and one second to decide each. */
  function qkShuffle(x) { x = x.slice(); for (var i = x.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = x[i]; x[i] = x[j]; x[j] = t; } return x; }
  function qkNow() { return (global.performance && global.performance.now) ? global.performance.now() : Date.now(); }
  function hx(tag, cls, html) { var n = h(tag, cls); n.innerHTML = html; return n; }    /* engine h() writes text; these lines carry <b> and the tag */
  function qkClock(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function qkStyle() {
    if (!document.head || document.getElementById('qk-style')) return;
    var st = document.createElement('style'); st.id = 'qk-style';
    st.textContent = [
      '.qk{border:2px solid var(--edge);border-radius:var(--r-lg);background:var(--card);padding:14px 14px 16px;margin:8px 0 4px}',
      '.qk.is-ok{border-color:var(--ok)}.qk.is-no{border-color:var(--bad)}',
      '.qk__top{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 10px;font-size:13.5px;color:var(--grey)}',
      '.qk__top b{color:var(--ink)}',
      '.qk__clock{margin-left:auto;font-family:var(--mono);font-size:15px;color:var(--ink);white-space:nowrap}',
      '.qk__tag{display:inline-block;font-size:12.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;line-height:1.3;color:var(--ink);background:var(--teal-tint);border:1.5px solid var(--teal);border-radius:var(--r-pill);padding:2px 10px;vertical-align:middle}',
      '.qk__say{font-size:19px;line-height:1.45;color:var(--ink);margin:10px 0 12px;min-height:2.9em}',
      '.qk__opts{display:flex;gap:10px;flex-wrap:wrap}',
      '.qk__opt{flex:1 1 130px;min-height:54px;font:inherit;font-size:17px;font-weight:600;line-height:1.3;color:var(--ink);background:var(--card-2);border:2px solid var(--edge);border-radius:var(--r-lg);padding:10px 12px;cursor:pointer}',
      '.qk__opt:focus-visible,.qk__go:focus-visible{outline:3px solid var(--ink);outline-offset:2px}',
      '@media (hover:hover){.qk__opt:hover{border-color:var(--ink)}}',
      '.qk__go{font:inherit;font-size:16px;font-weight:700;color:var(--paper);background:var(--ink);border:2px solid var(--ink);border-radius:var(--r-pill);padding:9px 20px;margin:6px 8px 0 0;cursor:pointer}',
      '.qk__go--quiet{color:var(--ink);background:var(--card-2);border-color:var(--edge)}',
      '.qk__no{border-left:4px solid var(--bad);background:var(--bad-tint);color:var(--ink);border-radius:var(--r-lg);padding:10px 12px;margin:0 0 10px;font-size:17px;line-height:1.5}',
      '.qk__lead{font-size:16px;line-height:1.5;color:var(--ink);margin:0 0 6px}',
      '.qk__end{font-size:18px;font-weight:700;color:var(--ink);margin:0 0 8px}',
      '.qk__list{margin:0 0 10px;padding-left:20px;font-size:15.5px;line-height:1.6;color:var(--ink)}',
      '.qk__list .qk__tag{font-size:11.5px;padding:1px 8px}',
      '.qk__note{font-size:14.5px;line-height:1.5;color:var(--grey);margin:10px 0 0}',
      /* a phone: the whole check fits between the station's pinned picture and the station bar, two-line answers too */
      '@media (max-width:480px){.qk{padding:10px 10px 12px}.qk__top{margin-bottom:8px}.qk__say{font-size:18px;margin:8px 0 10px;min-height:2.6em}.qk__opt{min-height:50px;padding:8px 10px}}'
    ].join('');
    document.head.appendChild(st);
  }
  function quick(a, idx, id) {
    qkStyle();
    var card = U.shell(a, idx);
    var tags = a.tags || {}, pick = a.pick || {}, pass = +a.pass || 0, secs = +a.secs || 0, more = +a.more || 1, keys = a.k || [];
    var items = (a.items || []).map(function (it, n) { return { n: n, id: it.id, tag: it.tag, say: it.say, opts: it.opts || [] }; });
    var nDraw = 0; Object.keys(pick).forEach(function (t) { nDraw += +pick[t] || 0; });
    var stage = h('div', 'qk'), S = { phase: 'home' }, timer = 0, result = null, F = null, clock = null;
    card.appendChild(stage);

    function helped() { return !!(global.LabHelp && global.LabHelp.on && global.LabHelp.on()); }
    function limit() { return Math.round(secs * (helped() ? more : 1)) * 1000; }
    function spent() { return S.ms + (S.phase === 'ask' && S.t0 ? qkNow() - S.t0 : 0); }
    function button(cls, text, fn) { var b = h('button', cls); b.type = 'button'; b.textContent = text; b.addEventListener('click', fn); return b; }
    function sentence(it, opt) {
      var say = String(it.say), whole = say.indexOf('…') >= 0 ? say.replace('…', opt) : say + ' ' + opt;
      var html = say.indexOf('…') >= 0 ? esc(say).replace('…', '<u>' + esc(opt) + '</u>') : esc(say) + ' <u>' + esc(opt) + '</u>';
      return '<span class="qk__tag">' + esc(tags[it.tag] || '') + '</span> ' + html + (/[.!?]$/.test(whole) ? '' : '.');
    }
    /* On a phone the station's picture stays pinned above the questions (the Practise rule, 30 Nov 2026). While the check
       runs, the check itself is kept in sight below it (the clock, the question and both answers), so no time goes on
       scrolling. The pinned elements are found once, when a check or a practice starts. */
    function pinned() {
      var out = [];
      [].forEach.call(document.querySelectorAll('body *'), function (e) {
        var pos = getComputedStyle(e).position;
        if ((pos === 'sticky' || pos === 'fixed') && !e.contains(card)) out.push(e);
      });
      return out;
    }
    function inView() {
      if (!stage.isConnected || !S.pins) return;
      var r = stage.getBoundingClientRect(), vh = global.innerHeight || 0, cover = 0, floor = vh, sc = card.parentElement;
      S.pins.forEach(function (e) {                              /* pinned above it (the picture) and below it (the station bar) */
        var b = e.getBoundingClientRect();
        if (!(b.height > 0) || b.left >= r.right || b.right <= r.left) return;
        if (b.top < vh / 2) cover = Math.max(cover, b.bottom); else floor = Math.min(floor, b.top);
      });
      if (r.top >= cover + 4 && r.bottom <= floor) return;
      while (sc && sc !== document.body && !(/auto|scroll/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
      var base = (sc && sc !== document.body) ? sc.getBoundingClientRect().top : 0;   /* scroll-margin counts from the scroller's own top */
      stage.style.scrollMarginTop = Math.max(0, Math.round(cover - base + 8)) + 'px';
      stage.scrollIntoView({ block: 'start' });
    }
    /* `pick` items of each group, then mixed: every check asks about every group */
    function draw() {
      var out = [];
      Object.keys(pick).forEach(function (t) { out = out.concat(qkShuffle(items.filter(function (it) { return it.tag === t; })).slice(0, +pick[t] || 0)); });
      return qkShuffle(out);
    }
    function next() {
      S.cur = S.queue.shift() || null;
      if (S.cur) { S.show = qkShuffle(S.cur.opts); S.phase = 'ask'; S.t0 = qkNow(); }
    }
    function start(timed) {
      clearInterval(timer); timer = 0;
      S = { timed: timed, queue: timed ? draw() : qkShuffle(items), right: 0, wrong: 0, missed: [], ms: 0, t0: 0, busy: false, limit: timed ? limit() : 0 };
      S.total = S.queue.length; S.pins = pinned();
      next(); paint(true);
      if (timed) timer = setInterval(tick, 250);
    }
    /* the clock is wall time: a pupil who leaves the question (another tab, another station) is still on the clock */
    function tick() {
      if (!S.timed || (S.phase !== 'ask' && S.phase !== 'wait')) { clearInterval(timer); timer = 0; return; }
      if (clock) clock.textContent = qkClock(spent()) + ' of ' + qkClock(S.limit);
      if (S.phase === 'ask' && spent() >= S.limit) end(true);
    }
    function press(opt) {
      if (S.busy || S.phase !== 'ask' || !S.cur) return;
      var it = S.cur, k = it.opts.indexOf(opt), other = it.opts[k === 0 ? 1 : 0];
      S.busy = true; S.ms += qkNow() - S.t0; S.t0 = 0; S.phase = 'wait';
      Promise.resolve().then(function () { return global.Marking.check({ type: 'mcq', k: keys[it.n] }, it.id, [k]); }).then(function (res) {
        S.busy = false;
        if (S.phase !== 'wait') return;
        var ok = !!(res && res.correct);
        if (ok) S.right += 1;
        else { S.wrong += 1; if (!S.missed.some(function (m) { return m.it === it; })) S.missed.push({ it: it, opt: other }); }
        if (!S.timed && !ok) {                                   /* practice: read the correct sentence; asked again later */
          S.queue.splice(Math.min(S.queue.length, 2 + Math.floor(Math.random() * 3)), 0, it);
          S.other = other; S.phase = 'wrong'; paint(true); return;
        }
        if (S.timed && S.ms >= S.limit) { S.cur = null; end(true); return; }   /* answered, but the time is up */
        next();
        if (S.cur) { S.flash = ok ? 'is-ok' : 'is-no'; paint(true); } else end(false);
      }, function () { S.busy = false; S.phase = 'broken'; paint(); });
    }
    function end(timeUp) {
      if (S.timed) {
        if (S.phase === 'ask' && S.t0) S.ms += qkNow() - S.t0;
        clearInterval(timer); timer = 0;
        S.timeUp = !!timeUp; S.ms = Math.min(S.ms, S.limit);
        S.left = timeUp ? S.queue.length + (S.cur ? 1 : 0) : 0;      /* the questions the time left unanswered */
        S.cur = null; S.queue = [];
        S.ok = S.right >= pass;                                  /* this many right within the time */
        S.phase = 'done'; paint(true);
        result = { correct: S.ok };
        if (F) F.check.click();                                  /* the timed check is this question's Check */
      } else { S.phase = 'done'; paint(true); }
    }

    function paint(focus) {
      var had = focus && card.contains(document.activeElement), first = null;
      stage.innerHTML = ''; stage.className = 'qk'; clock = null;
      if (S.phase === 'ask' || S.phase === 'wait') {
        var top = hx('div', 'qk__top', S.timed
          ? '<span><b>Timed check</b> · ' + (S.total - S.queue.length) + ' of ' + S.total + '</span>'
          : '<span><b>Practice</b> · right: <b>' + S.right + '</b> · left: <b>' + (S.queue.length + 1) + '</b></span>');
        if (S.timed) { clock = h('span', 'qk__clock', qkClock(spent()) + ' of ' + qkClock(S.limit)); clock.setAttribute('aria-hidden', 'true'); top.appendChild(clock); }
        var q = hx('div', 'qk__q', '<span class="qk__tag">' + esc(tags[S.cur.tag] || '') + '</span><p class="qk__say">' + esc(S.cur.say) + '</p>');
        q.setAttribute('aria-live', 'polite');
        var row = h('div', 'qk__opts');
        S.show.forEach(function (o) { var b = button('qk__opt', o, function () { press(o); }); row.appendChild(b); first = first || b; });
        stage.appendChild(top); stage.appendChild(q); stage.appendChild(row);
        if (S.flash) { var fl = S.flash; S.flash = ''; stage.classList.add(fl); setTimeout(function () { stage.classList.remove(fl); }, 350); }
      } else if (S.phase === 'wrong') {
        var no = hx('div', 'qk__no', '<b>Not correct.</b> The correct sentence is:<br>' + sentence(S.cur, S.other));
        no.setAttribute('role', 'status');
        first = button('qk__go', 'Next', function () { if (S.phase !== 'wrong') return; next(); paint(true); });
        stage.appendChild(no); stage.appendChild(first);
        stage.appendChild(h('p', 'qk__note', 'You will see this question again in this practice.'));
      } else if (S.phase === 'done') {
        var d = h('div', 'qk__res'), html;
        if (S.timed) {
          html = S.ok
            ? '<p class="qk__end">Passed: ' + S.right + ' of ' + S.total + ' right in ' + qkClock(S.ms) + '.</p>'
            : '<p class="qk__end">Not yet: ' + S.right + ' of ' + S.total + ' right' + (S.timeUp ? ' when the time was up' : ' in ' + qkClock(S.ms)) + '.</p>' +
              '<p class="qk__lead">To pass, you need ' + pass + ' right within ' + qkClock(S.limit) + '.</p>';
        } else html = '<p class="qk__end">Practice finished.</p>';
        var list = S.missed.map(function (m) { return '<li>' + (S.timed ? '<span class="qk__tag">' + esc(tags[m.it.tag] || '') + '</span> ' + esc(m.it.say) : sentence(m.it, m.opt)) + '</li>'; });
        html += list.length
          ? '<p class="qk__lead">' + (S.timed ? 'Not right: <b>' + S.wrong + '</b>. Practise these: the practice shows each correct sentence.' : 'Wrong answers: <b>' + S.wrong + '</b>. Read these sentences again:') + '</p><ul class="qk__list">' + list.join('') + '</ul>'
          : '<p class="qk__lead">' + (S.timed && S.left ? 'No wrong answers.' : 'Every answer was correct the first time.') + '</p>';
        if (S.timed && S.left) html += '<p class="qk__lead">Not answered when the time was up: <b>' + S.left + '</b>.</p>';
        d.innerHTML = html; d.setAttribute('role', 'status'); stage.appendChild(d);
        if (!S.timed || S.ok) { first = button('qk__go qk__go--quiet', 'Practise again', function () { start(false); }); stage.appendChild(first); }
        if (!S.timed) stage.appendChild(button('qk__go', 'Start the timed check', function () { start(true); }));
      } else if (S.phase === 'broken') {
        stage.appendChild(h('p', 'qk__note', 'This browser could not check the answer. Reload the page and start again.'));
      } else {
        var lim = limit();
        stage.appendChild(hx('p', 'qk__lead', nDraw + ' questions, each with two answers, in a new order every time. To pass the timed check: at least <b>' + pass +
          ' right</b> within <b>' + qkClock(lim) + '</b>' + (helped() && more > 1 ? ' (your extra time is included)' : '') + '.'));
        first = button('qk__go qk__go--quiet', 'Practise first', function () { start(false); });
        stage.appendChild(first);
        stage.appendChild(button('qk__go', 'Start the timed check', function () { start(true); }));
        stage.appendChild(h('p', 'qk__note', 'Practice has no clock and is not marked: it asks all ' + items.length + ' questions until each is right. The timed check is your answer to this question.'));
      }
      if (had && first && first.focus) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
      if (focus && S.pins && S.phase !== 'home') inView();
    }

    F = U.foot(card, function () {
      if (!result) return null;
      var r = result; result = null;
      return { correct: r.correct, score: r.correct ? 1 : 0, total: 1 };
    }, function () { result = null; clearInterval(timer); timer = 0; S = { phase: 'home' }; paint(true); },
    'Not yet. Read the sentences above, practise once more, then start a new timed check.');
    F.check.style.display = 'none';                              /* the end of the timed check presses it */
    F.again.addEventListener('click', function () { F.check.style.display = 'none'; });
    paint();
    return card;
  }

  E.register('grid', grid, 'Tick the grid');
  E.register('hotspot', hotspot, 'Find it on the picture');
  E.register('quick', quick, 'Quick check');

  /* ---------- what a question shows beside its prompt ---------- */

  /* ============================= A GRAPH IN A QUESTION ============================= */
  /* `graph` on any question (30 Nov 2026, the practice-questions audit: pupils read no graph in 442 questions):
     { kind: 'line' | 'bar' | 'hist', x: { label, min, max, step } or { label, names: [...] }, y: { label, min, max, step },
       series: [{ name, pts: [[x, y] …], curve: true }], bars: [numbers], fig: 'Figure 1. …', alt: '…' }
     The ink is the page's own, so it reads in the bright and the dark version. Lines are straight from point to point (ruled,
     as 0610 asks) unless `curve`; a histogram's bars touch. */
  function qgraph(g) {
    var W = 470, left = 78, right = W - 18, top = 16, base = 250, s = '', ink = 'fill:var(--ink)', soft = 'fill:var(--muted)';
    var DASH = ['', '7 5', '2 5'], MARK = ['circle', 'square', 'cross'];
    var yv = g.y, xv = g.x, hist = g.kind === 'hist', names = xv.names;
    function Y(n) { return base - (n - yv.min) * (base - top) / (yv.max - yv.min); }
    function X(n) { return names ? left + (right - left) * (n + .5) / names.length : left + (n - xv.min) * (right - left) / (xv.max - xv.min); }
    function num(v) { return String(Math.round(v * 1000) / 1000); }
    var v, i;
    for (v = yv.min; v <= yv.max + 1e-9; v += yv.step) {
      s += '<line x1="' + left + '" x2="' + right + '" y1="' + Y(v) + '" y2="' + Y(v) + '" style="stroke:var(--line);stroke-width:1"/>' +
           '<text x="' + (left - 8) + '" y="' + (Y(v) + 4.5) + '" text-anchor="end" font-size="13" style="' + soft + '">' + num(v) + '</text>';
    }
    if (names) names.forEach(function (n, k) { s += '<text x="' + X(k) + '" y="' + (base + 19) + '" text-anchor="middle" font-size="' + (names.length > 6 ? 11 : 13) + '" style="' + ink + '">' + esc(n) + '</text>'; });
    else for (v = xv.min; v <= xv.max + 1e-9; v += xv.step) s += '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="' + base + '" y2="' + (base + 5) + '" style="stroke:var(--ink);stroke-width:1.4"/><text x="' + X(v) + '" y="' + (base + 19) + '" text-anchor="middle" font-size="13" style="' + soft + '">' + num(v) + '</text>';
    if (g.bars) {
      var slot = (right - left) / g.bars.length, w = hist ? slot : slot * .6;
      g.bars.forEach(function (n, k) { s += '<rect x="' + (left + slot * (k + .5) - w / 2) + '" y="' + Y(n) + '" width="' + w + '" height="' + (base - Y(n)) + '" style="fill:var(--accent-tint);stroke:var(--accent);stroke-width:1.6"/>'; });
    }
    (g.series || []).forEach(function (se, k) {
      var p = se.pts.map(function (q) { return [X(q[0]), Y(q[1])]; }), d = 'M' + p[0][0] + ' ' + p[0][1];
      for (i = 1; i < p.length; i++) {
        if (se.curve) { var a0 = p[Math.max(0, i - 2)], a1 = p[i - 1], a2 = p[i], a3 = p[Math.min(p.length - 1, i + 1)];
          d += 'C' + (a1[0] + (a2[0] - a0[0]) / 6) + ' ' + (a1[1] + (a2[1] - a0[1]) / 6) + ' ' + (a2[0] - (a3[0] - a1[0]) / 6) + ' ' + (a2[1] - (a3[1] - a1[1]) / 6) + ' ' + a2[0] + ' ' + a2[1]; }
        else d += 'L' + p[i][0] + ' ' + p[i][1];
      }
      s += '<path d="' + d + '" fill="none" style="stroke:var(--accent);stroke-width:2.2" stroke-dasharray="' + DASH[k % 3] + '"/>';
      if (!se.plain) p.forEach(function (q) {
        s += MARK[k % 3] === 'circle' ? '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="3.6" style="fill:var(--accent)"/>'
           : MARK[k % 3] === 'square' ? '<rect x="' + (q[0] - 3.4) + '" y="' + (q[1] - 3.4) + '" width="6.8" height="6.8" style="fill:var(--accent)"/>'
           : '<path d="M' + (q[0] - 4) + ' ' + (q[1] - 4) + 'l8 8m0-8l-8 8" style="stroke:var(--accent);stroke-width:2"/>';
      });
      if (se.name) { var at = se.at || se.pts[se.pts.length - 1]; s += '<text x="' + (X(at[0]) + (se.dx || 0)) + '" y="' + (Y(at[1]) + (se.dy == null ? -10 : se.dy)) + '" text-anchor="' + (se.anchor || 'end') + '" font-size="14" font-weight="700" style="' + ink + ';paint-order:stroke;stroke:var(--card);stroke-width:4px;stroke-linejoin:round">' + esc(se.name) + '</text>'; }
    });
    s += '<path d="M' + left + ' ' + top + 'V' + base + 'H' + right + '" fill="none" style="stroke:var(--ink);stroke-width:1.6"/>' +
         '<text x="' + ((left + right) / 2) + '" y="' + (base + 42) + '" text-anchor="middle" font-size="14" font-weight="600" style="' + ink + '">' + esc(xv.label) + '</text>' +
         '<text transform="translate(18 ' + ((top + base) / 2) + ') rotate(-90)" text-anchor="middle" font-size="14" font-weight="600" style="' + ink + '">' +
           String(yv.label).split('|').map(function (t, k, l) { return '<tspan x="0" dy="' + (k ? 17 : l.length > 1 ? -2 : 5) + '">' + esc(t) + '</tspan>'; }).join('') + '</text>';
    var lines = [], cur = '';
    String(g.fig || '').split(' ').forEach(function (wd) { if ((cur + ' ' + wd).length > 62) { lines.push(cur); cur = wd; } else cur = cur ? cur + ' ' + wd : wd; });
    if (cur) lines.push(cur);
    s += lines.map(function (t, k) { return '<text x="10" y="' + (base + 70 + k * 18) + '" font-size="13.5" font-style="italic" style="' + ink + '">' + esc(t) + '</text>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + (base + 62 + lines.length * 18) + '" role="img" aria-label="' + esc(g.alt || g.fig || 'a graph') + '">' + s + '</svg>';
  }

  var render = E.render;
  E.render = function (a, idx, id, draft) {
    var card = render(a, idx, id, draft);
    var L = global.Learn;
    var after = card.querySelector('.act__prompt') || card.querySelector('.act__top');
    var shows = [];
    if (a.svg && a.type !== 'hotspot' && L) { var sb = h('div', 'svgbox'); sb.innerHTML = L.svgFor(a.svg); shows.push(sb); }
    if (a.graph) { var gb = h('div', 'svgbox qgraph'); gb.innerHTML = qgraph(a.graph); shows.push(gb); }
    shows.reverse().forEach(function (el) {
      var box = h('div', 'qshow'); box.appendChild(el);
      after.parentNode.insertBefore(box, after.nextSibling);
    });
    return card;
  };
})(window);
