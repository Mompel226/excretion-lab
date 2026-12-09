/* ============================================================
   ex-stage.js — how this lab puts a moving picture on the page.

   A picture is a canvas (the particles, the membranes and the cells: hundreds of moving things) under an svg (the names,
   on ruled level lines that end ON their parts: CircLearn.labels). Two users:

   ExFilm(cfg)   a step animation in its own card (WKit: shell, timeline, stepper, mount). While a step waits for the
                  reader the particles go on moving: particles never stop, at equilibrium either (0610 3.1.1). With Reduce
                  motion nothing moves and each step shows one still with every name.
   ExView(o)     a station's left picture, with its own buttons and read-outs, running while it is on the screen.

   A scene is { W, H, seek(t), to(t), idle(dt), draw(c, t, lay), labels(t), read?(t, pill) }: every frame is worked out from
   the scene's own time, so any moment can be drawn on demand (window.__rsFreeze stops the idle motion for the tools).
   ============================================================ */
(function (global) {
  'use strict';
  var L = global.CircLearn, K = global.WKit;
  if (!L || !K) return;
  var h = L.h;

  /* The picture takes the whole width of its column, and its names stand in a band above it and a band below it, each
     joined to its part by one upright line that ends ON the part (Daniel, 5 Nov 2026: "put it at the top if you need it").
     Upright lines at different places cannot cross. On a phone each name is a numbered pin, with the words in a key. */
  /* EDGE: how far every name stands inside its picture's edge, as a share of the names' font (10 px at 14 px). A name in a
     band of two lines had stood 3 to 7 px from the edge, and a third line ran past it, cut ("from the" of "from the renal
     artery", station 5; Daniel, 9 Dec 2026: "make sure that no labels are close to the edges"; tools/edge-names.mjs) */
  var EDGE = 10 / 14;
  function frame(svg, bg, W, H, D, narrow, px, inPic) {
    /* inPic: a rich picture has the whole column, and its names stand on its own dark edges, not in a margin that shrinks it.
       A band holds two lines of names (2.74 fonts from where their lines end to the top of their words) and the edge's room;
       on a phone, a numbered pin (1.44 fonts) and the same room */
    var f = px * (W + 4) / D, band = inPic ? 0 : narrow ? f * (1.44 + EDGE) + 3 : f * (2.74 + EDGE) + 3;
    var vb = { x: -2, y: -band, w: W + 4, h: H + 2 * band, bw: W, bh: H };
    svg.setAttribute('viewBox', K.n1(vb.x) + ' ' + K.n1(vb.y) + ' ' + K.n1(vb.w) + ' ' + K.n1(vb.h));
    bg.setAttribute('x', vb.x); bg.setAttribute('y', vb.y); bg.setAttribute('width', vb.w); bg.setAttribute('height', vb.h);
    return { f: f, vb: vb, narrow: narrow, inPic: !!inPic, to: function (x, y) { return [x, y]; } };
  }
  /* a long name in a band breaks at its meaning ("partially permeable" over "membrane"), never in the middle of either part.
     Only the drawing is tied: the scene's words stay plain, so the reading time still counts every word */
  var FIRST_LINES = ['outside the cell:', 'inside the cell:', 'partially permeable', 'water fills', 'cytoplasm of a', 'cytoplasm', 'mitochondrion'];
  /* a name's real width in its own font, measured once at 100 px (a letter counted as .58 of the font is a third too wide for
     most words, and .52 too narrow for some): read from a name drawn for a moment off the page; a width is kept only once the
     page's own font has loaded, and the pictures place their names again when it has (the Variation Lab's measure) */
  var MC = null, MW = {}, MF = null, AGAIN = [];
  function whenFonts(fn) { AGAIN.push(fn); }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () {
    MW = {}; MF = null;
    AGAIN = AGAIN.filter(function (fn) { return fn() !== false; });
  });
  function fontOf() {
    if (MF) return MF;
    var sv = document.createElementNS(K.NS, 'svg'), g = document.createElementNS(K.NS, 'g'), t = document.createElementNS(K.NS, 'text');
    sv.setAttribute('aria-hidden', 'true'); sv.style.cssText = 'position:absolute;left:-9999px;width:10px;height:10px';
    g.setAttribute('class', 'lb'); t.setAttribute('class', 'lb__txt'); t.textContent = 'x';
    g.appendChild(t); sv.appendChild(g); document.body.appendChild(sv);
    var cs = global.getComputedStyle(t), fnt = (cs.fontWeight || 500) + ' 100px ' + (cs.fontFamily || 'sans-serif');
    document.body.removeChild(sv);
    return (MF = fnt);
  }
  function measure(t, font) {
    var k = String(t), v = MW[k];
    if (v == null) {
      if (!MC) MC = document.createElement('canvas').getContext('2d');
      var fnt = fontOf(); MC.font = fnt;
      v = MC.measureText(k).width / 100;
      if (!document.fonts || !document.fonts.check || document.fonts.check(fnt.replace('100px', '16px'))) MW[k] = v;
    }
    return v * font;
  }
  function tied(text) {
    var t = String(text), keep = function (x) { return x.replace(/ /g, '\u00A0'); };
    for (var i = 0; i < FIRST_LINES.length; i++) {
      var a = FIRST_LINES[i];
      if (t.indexOf(a + ' ') === 0) return keep(a) + ' ' + keep(t.slice(a.length + 1));
    }
    return t;
  }
  function putNames(lay, items, narrow, key) {
    var vb = lay.vb, f0 = lay.f, E = f0 * EDGE;
    /* every name at least E inside the picture: a side name's words reach .13 of a font above its row and to its row's foot;
       a band's two lines end 2.74 fonts above where their lines end (2.51 below, under the picture) */
    var o = { items: items, left: -2, right: vb.bw + 2, font: f0, top: vb.y + E + f0 * .13, bottom: vb.y + vb.h - E, bandT: -3, bandB: vb.bh + 3, bandL: 2 + E, bandR: vb.bw - 2 - E };
    if (lay.inPic) { o.top = E + f0 * .13; o.bottom = vb.bh - E; o.bandT = Math.max(f0 * 2.75 + 7, E + f0 * 2.74); o.bandB = Math.min(vb.bh - f0 * 2.75 - 7, vb.bh - E - f0 * 2.51); o.left = 2; o.right = vb.bw - 2; }
    /* a film may keep its picture's dark sides for names beside their parts ('L', 'R'), joined by short level lines (audit 2, 4 Dec 2026:
       names along a ureter, in a band, ran their whole line down the ureter itself) */
    var mg = lay.margFn ? lay.margFn() : null;   /* measured now: a drawing may load after the frame was made */
    if (mg && !narrow) { o.left = mg[0]; o.right = vb.bw - mg[1]; o.width = mg[2] || Math.max(40, Math.min(150, Math.max(mg[0], mg[1]) - 18)); }   /* a picture names on the side it gives room; mg[2]: the words' width, where a window stands beyond them */
    if (narrow) {
      /* on a phone a side name is a numbered pin INSIDE the picture's edge, joined to its part by its level line (they had stood
         outside the picture, cut off, with only a line running off its edge: the look of 5 Dec 2026) */
      var pr = lay.f * .72;
      /* where the picture gives its own room beside a part (its margins), the pin stands there, short of a window beyond it */
      o.left = Math.max(mg ? mg[0] : o.left, 2 * pr + 10 + E); o.right = Math.min(mg ? vb.bw - mg[1] : o.right, vb.bw - 2 * pr - 10 - E);   /* E inside the edge, as every name */
      var P = L.pinLabels(Object.assign({}, o, { gap: 4 }));
      if (key) { key.hidden = !P.order.length; key.innerHTML = P.order.map(function (q) { return '<li><b>' + q.n + '</b> ' + L.esc(q.text) + '</li>'; }).join(''); }
      return P.svg;
    }
    if (key) key.hidden = true;
    o.items = items.map(function (q) { return Object.assign({}, q, { text: tied(q.text) }); });
    /* a side name's words stand 13 units out from their margin's edge: never wider than reaches E inside the picture */
    var wSide = o.width || 150;
    if (o.items.some(function (q) { return q.side === 'L'; })) wSide = Math.min(wSide, o.left - 13 + 2 - E);
    if (o.items.some(function (q) { return q.side === 'R'; })) wSide = Math.min(wSide, vb.bw + 2 - E - o.right - 13);
    /* a band whose names cannot all stand clear of each other in two lines has them a little smaller, down to .7 of their size
       (9.8 px or more on the screen, never under the floor of 9.6; the Variation Lab stops at .875), before any is wrapped into a third line past the picture's edge:
       station 4's Nephrons at 1280 px holds five names over a narrow picture */
    var f = f0, nl = 2;
    function fits(ff, n) {
      return ['T', 'B'].every(function (sd) {
        var it = o.items.filter(function (q) { return q.side === sd && !q.hidden; });
        return !it.length || L.labelBand(it, { font: ff, bandL: o.bandL, bandR: o.bandR, left: o.left, right: o.right, lines: n, measure: measure }).fits;
      });
    }
    if (!fits(f0, 2)) {
      var found = false;
      for (var k = 1; k <= 12 && !found; k++) if (fits(f0 * (1 - .025 * k), 2)) { f = f0 * (1 - .025 * k); found = true; }
      /* names anchored too close together to stand side by side in two lines at any size (station 4's three names on its cortex
         micrograph, 1280 px) take three lines, and on a picture that carries its own names the band's lines end a line lower,
         so the third line still stands E inside the edge (it had been cut by the picture's top) */
      if (!found && lay.inPic) { f = f0; nl = 3; o.bandT = Math.max(o.bandT, E + f0 * 3.92); }
    }
    return L.labels(Object.assign({}, o, { font: f, gap: 6, width: Math.max(40, wSide), lines: nl, measure: measure }));
  }

  /* a key on the picture never covers a name: lifted just above any name of the bottom band it would cover (audit 2, 4 Dec 2026:
     "kidneys: urea, excess water and ions" ran under the key) */
  function clearKey(keyEl, gLab) {
    if (!keyEl || !gLab) return;
    keyEl.style.bottom = '';
    if (keyEl.offsetParent === null || getComputedStyle(keyEl).position !== 'absolute') return;
    var kr = keyEl.getBoundingClientRect(), lift = 0; if (!kr.width || !kr.height) return;
    Array.prototype.forEach.call(gLab.querySelectorAll('.lb--band text'), function (tx) {
      var r = tx.getBoundingClientRect();
      if (r.width && r.right > kr.left - 4 && r.left < kr.right + 4 && r.bottom > kr.top - 4 && r.top < kr.bottom + 4) lift = Math.max(lift, kr.bottom - r.top + 6);
    });
    if (lift > 0) keyEl.style.bottom = (parseFloat(getComputedStyle(keyEl).bottom) + lift) + 'px';
  }

  /* a name that comes in fades in over 0.35 s, never in one frame (docs/PICTURE-STANDARD.md, H; 5 Dec 2026); on a still, or with
     Reduce motion, every name shows at once. `now` is the picture's own clock in seconds; a name that left and comes back fades in
     again, and a clock that goes back (a step pressed again) starts the fade again. Returns true while a name is still fading. */
  function fadeNames(memo, items, now, instant) {
    var born = memo.born || {}, next = {}, fading = false;
    items.forEach(function (q) {
      var k = q.id + '|' + q.text, b = born[k];
      if (instant) b = -1e9; else if (b == null || now < b - .05) b = now;
      next[k] = b;
      var f = Math.min(1, Math.max(0, (now - b) / .35));
      if (f < 1) { q.op = (q.op == null ? 1 : q.op) * f * f * (3 - 2 * f); fading = true; }
    });
    memo.born = next;
    return fading;
  }

  /* the names a picture leaves fade out in 0.3 s instead of vanishing (the animator's review, 5 Dec 2026): a copy of them on a
     layer under the new names, faded by the browser itself, so it fades even while nothing else is drawn */
  function fadeOut(gOld, html) {
    if (L.still() || !html) return;
    gOld.style.transition = 'none'; gOld.style.opacity = '1'; gOld.innerHTML = html;
    void gOld.getBoundingClientRect();
    gOld.style.transition = 'opacity .3s ease-out'; gOld.style.opacity = '0';
    clearTimeout(gOld.__t); gOld.__t = setTimeout(function () { gOld.innerHTML = ''; }, 380);
  }

  /* the canvas under an svg: both show the same model units */
  function attach(svg) {
    var screen = h('div', 'mm__screen');
    svg.parentNode.insertBefore(screen, svg);
    var cv = document.createElement('canvas'); cv.className = 'mm__cv'; cv.setAttribute('aria-hidden', 'true');
    screen.appendChild(cv); screen.appendChild(svg);
    var g = cv.getContext('2d');
    function begin() {
      var m = svg.getScreenCTM(); if (!m) return null;
      var r = cv.getBoundingClientRect(); if (!r.width || !r.height) return null;
      var dpr = Math.min(2, global.devicePixelRatio || 1), w = Math.round(r.width * dpr), hh = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, hh);
      g.setTransform(m.a * dpr, 0, 0, m.d * dpr, (m.e - r.left) * dpr, (m.f - r.top) * dpr);
      return g;
    }
    return { screen: screen, canvas: cv, begin: begin };
  }

  /* ---------- a step animation in a card ---------- */
  function ExFilm(cfg) {
    return function (spec) {
      var title = spec.title || cfg.title;
      var S = K.shell(spec, 'mf', title, cfg.aria, cfg.pills || []);
      var svg = S.svg, NSV = K.NS;
      var bg = document.createElementNS(NSV, 'rect'); bg.setAttribute('class', 'mf__bg'); svg.appendChild(bg);
      var model = document.createElementNS(NSV, 'g'); svg.appendChild(model);
      var gOld = document.createElementNS(NSV, 'g'); gOld.setAttribute('aria-hidden', 'true'); svg.appendChild(gOld);
      var gLab = document.createElementNS(NSV, 'g'); svg.appendChild(gLab);
      var lay = null, narrow = false, key = K.pinKey(S), nameMemo = {}, lastKeys = null;
      var stage = attach(svg), scene = cfg.make();
      /* the film runs in real seconds: the step bar's bands are the seconds each step lasts, then its names' reading time */
      /* a sentence card that only repeated a step is merged into it (Daniel, 27 Nov 2026: "you're not removing information
         necessarily, you're just kind of merging everything within the animation button"; app.js `inFilm`). spec.cards[i] =
         { html: [its sentences, marked], head? }: they stand where the step's own line marked 'card' (the words the card
         said) stood, or first; the step's other lines stay, because they add to the card; with `head` the step takes the
         card's heading. Without cards the film keeps every line of its own */
      var steps = !(spec && spec.cards) ? cfg.steps : cfg.steps.map(function (st, i) {
        var c = spec.cards[i]; if (!c) return st;
        var o = {}, k, mine = c.html.map(function (x) { return ['ig', x, 'html']; }), out = [], put = false;
        for (k in st) o[k] = st[k];
        (st.p || []).forEach(function (q) { if (q[2] === 'card') { if (!put) { out = out.concat(mine); put = true; } } else out.push(q); });
        o.p = put ? out : mine.concat(out);
        if (c.head) o.h = c.head;
        return o;
      });
      var TL = K.timeline(cfg.M, 1, null, title, function (m) { return scene.labels(m).map(function (q) { return q.text; }); }, K.readAt(steps)), clock = TL.clock;
      var itemsAt = K.itemsOf(function () { return lay; }, function (tt) { return scene.labels(clock(tt)); }, true), memo = {};
      var exact = false, raf = null, tsLast = null, sp, clockWas = -1, drawnAt = null;

      /* the key shows what is on the picture at this moment: a product is keyed when it has formed (the audit, 23 Nov 2026) */
      function keyAt(t) {
        var now = scene.keyNow(t), ul = S.fig.querySelector('.anikey'); if (!ul) return;
        Array.prototype.forEach.call(ul.children, function (li) { var on = now.indexOf(li.getAttribute('data-k')) >= 0; if (li.hidden === on) li.hidden = !on; });
      }
      function canvasOnly(t) { var c = stage.begin(); if (c && lay) scene.draw(c, t, lay); }
      function draw(tt, still) {
        var t = clock(tt), jump = exact && (drawnAt == null || Math.abs(t - drawnAt) > .25);
        if (still || exact) { scene.seek(t); exact = false; } else scene.to(t);
        drawnAt = t;
        canvasOnly(t);
        var items = L.stillItems(still, itemsAt, itemsAt(tt), tt, memo, narrow + '|' + lay.f);
        /* a jump to a moment (a tool's seek: the hand-over stills, the picture sheets) shows that moment's names whole; a seek frame by
           frame (a film made frame by frame) fades them in as playing does (the educator's review, 5 Dec 2026: the stills had lost
           every name new to a step) */
        fadeNames(nameMemo, items, t, !!still || L.still() || jump);
        var keys = items.map(function (q) { return q.id + '|' + q.text; }).sort().join('/');
        if (jump) gOld.innerHTML = '';   /* and no ghost of the names before the jump */
        else if (!still && lastKeys != null && keys !== lastKeys && lastKeys.split('/').some(function (k) { return k && keys.split('/').indexOf(k) < 0; })) fadeOut(gOld, gLab.innerHTML);
        lastKeys = keys;
        gLab.innerHTML = putNames(lay, items, narrow, key);
        if (scene.read) scene.read(t, S.pill);
        if (scene.keyNow) keyAt(t);
        clearKey(S.fig.querySelector('.anikey'), gLab);
        if (!raf && !still && !L.still() && !global.__rsFreeze) raf = requestAnimationFrame(amble);
      }
      /* the particles go on moving while the step waits for the reader */
      function amble(ts) {
        raf = null;
        if (!S.box.isConnected || global.__rsFreeze || L.still()) { tsLast = null; return; }
        var card = S.box.closest ? S.box.closest('.xcard') : null;
        if ((card && !card.classList.contains('is-open')) || S.box.hidden) { tsLast = null; return; }
        /* a step that waits for the reader, or Play all's reading time at the end of a step: the story stands still */
        var now = sp ? clock(sp.time()) : 0, waiting = sp && sp.time() > 0 && (!sp.playing() || Math.abs(now - clockWas) < 1e-6);
        clockWas = now;
        if (waiting) {
          var dt = tsLast == null ? 0 : Math.min(.05, (ts - tsLast) / 1000);
          if (dt > 0) { scene.idle(dt); canvasOnly(now); if (scene.read) scene.read(now, S.pill); if (scene.keyNow) { keyAt(now); clearKey(S.fig.querySelector('.anikey'), gLab); } }      /* what leaves the picture while the step waits leaves the key too */
        }
        tsLast = ts;
        raf = requestAnimationFrame(amble);
      }
      sp = L.stepper({ steps: K.readerSteps(steps, TL.R), end: TL.end, render: draw, flow: TL.flow, stills: K.stillsOf(steps, TL) });
      var box = K.mount(S, sp, 'mf', cfg.key ? [{ key: cfg.key }].concat(cfg.notes || []) : (cfg.notes || []), function (Dw, nar) {
        narrow = nar;
        /* a film with a body: in the picture's column of a laptop it takes all the room, with its names and its key on it */
        var colEl = scene.fit && S.fig.closest ? S.fig.closest('.platecol') : null, room = 0;
        if (colEl && !nar && !(global.matchMedia && global.matchMedia('(max-width: 1000px)').matches)) room = colEl.getBoundingClientRect().bottom - S.fig.getBoundingClientRect().top - 8;
        var fill = room >= 300;
        S.fig.classList.toggle('mf__fig--fill', fill);
        /* a film whose lower left is empty keeps its key there, clear of the names below its right side (the nephron) */
        S.fig.classList.toggle('mf__fig--keyleft', !!cfg.keyLeft);
        S.fig.classList.toggle('mf__fig--keywide', !!cfg.keyWide);   /* a long key in two columns, low enough for a short band (the dialyser) */
        if (scene.fit) scene.fit(fill ? Dw / room : 0, Dw);   /* Dw: a graph with words takes more height on a phone */
        lay = frame(svg, bg, scene.W, scene.H, Dw, nar, 14.5, fill);
        lay.margFn = scene.margins || null;   /* a tablet and a phone too: side names and pins stand in the picture's own room */
        if (scene.keyNow && sp) requestAnimationFrame(function () { keyAt(clock(sp.time())); });
      });
      if (cfg.credit) {
        var about = document.createElement('details'); about.className = 'pinfo';
        about.innerHTML = '<summary aria-label="About this picture and where it comes from"><span aria-hidden="true"></span></summary><p class="pinfo__t"><span class="pinfo__credit">' + cfg.credit + '</span></p>';
        stage.screen.appendChild(about);
      }
      if (global.ExArt) global.ExArt.onBody(function () { if (lay && S.box.isConnected) canvasOnly(clock(sp.time())); });
      /* the shared step list shows a step's whole key: this film's key then follows the moment again */
      if (scene.keyNow) { var onStep0 = sp.onStep; sp.onStep = function (k) { if (onStep0) onStep0(k); keyAt(clock(sp.time())); }; requestAnimationFrame(function () { keyAt(clock(sp.time())); }); }
      var seek0 = box.__seek;
      box.__seek = function (t) { exact = true; return seek0(t); };
      return box;
    };
  }

  /* ---------- a station's left picture ----------
     o = { scene, cls?, buttons?: [[id, label]], say(state)?, read?: [[key, label, icon?, words behind the icon?]], cL, cR,
         key?: { all: [[kind, name], …], sets: [[name, …], …] (what each state shows), now() (the names shown now) } }
     returns { el, setButtons(id), repaint(), labels(), stage: ... } for a view to wrap in Views.add */
  function ExView(o) {
    var root = h('div', 'memv ' + (o.fill ? 'memv--fill ' : '') + (o.cls || ''));
    var bar = h('div', 'vbar memv__bar');
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', o.barLabel || 'What to show');
    var btn = {};
    (o.buttons || []).forEach(function (b) {
      var x = h('button', 'memv__btn' + (b[2] ? ' ' + b[2] : ''), b[1]); x.type = 'button'; x.setAttribute('data-b', b[0]);
      x.addEventListener('click', function () { keepSnap(); if (o.onButton) o.onButton(b[0]); });
      btn[b[0]] = x; bar.appendChild(x);
    });
    /* motion that starts by itself and runs on can be paused (WCAG 2.2.2; docs/PICTURE-STANDARD.md, H): one button at the end of the row */
    var pz = h('button', 'memv__btn memv__btn--act memv__pause', '<span aria-hidden="true">❚❚</span> Pause'); pz.type = 'button';
    pz.setAttribute('aria-pressed', 'false'); pz.setAttribute('aria-label', 'Pause the movement in the picture');
    pz.addEventListener('click', function () {
      paused = !paused; pz.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pz.innerHTML = paused ? '<span aria-hidden="true">▶</span> Play' : '<span aria-hidden="true">❚❚</span> Pause';
      pz.setAttribute('aria-label', paused ? 'Play the movement in the picture' : 'Pause the movement in the picture');
      tsLast = null;
    });
    if ((o.buttons || []).length && !o.noPause) bar.appendChild(pz);
    if (!(o.buttons || []).length) bar.hidden = true;
    /* the picture's buttons, clearly buttons, the same in every lab (labs-shared/picbuttons; Daniel, 28 Nov 2026, his choice B) */
    else if (global.PicButtons) global.PicButtons.mark(bar);
    var fig = h('figure', 'memv__fig');
    var svg = document.createElementNS(K.NS, 'svg');
    svg.setAttribute('class', 'memv__svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', o.aria || '');
    var bg = document.createElementNS(K.NS, 'rect'); bg.setAttribute('class', 'mf__bg'); svg.appendChild(bg);
    var model = document.createElementNS(K.NS, 'g'); svg.appendChild(model);
    var gOld = document.createElementNS(K.NS, 'g'); gOld.setAttribute('aria-hidden', 'true'); svg.appendChild(gOld);
    var gLab = document.createElementNS(K.NS, 'g'); svg.appendChild(gLab);
    fig.appendChild(svg);
    var read = h('div', 'memv__read' + ((o.read || []).length < 3 ? ' memv__read--short' : ''));   /* two counters need one row on a laptop: the picture keeps that height */
    /* the key: a drawn sample of each thing in the picture beside its name, only what the picture shows now
       (Daniel, 22 Nov 2026: "add a key, okay, with the icons. It's more clear, and avoid repetition") */
    var keyEl = o.key ? K.keyOf(o.key.all) : null, keyWas = null, keyW = 0;
    if (keyEl) keyEl.classList.add('memv__key');
    root.appendChild(bar); root.appendChild(fig);
    if (keyEl) root.appendChild(keyEl);
    if (o.read) root.appendChild(read);
    var pillEl = {};
    (o.read || []).forEach(function (p) {
      var el = h('span', 'memv__pill', '<b>' + p[1] + '</b> ' + (p[2] ? K.swatch(p[2]) + ' ' : '') + '<i></i>' + (p[3] ? '<span class="memv__vh"> ' + p[3] + '</span>' : '')); el.setAttribute('data-k', p[0]); pillEl[p[0]] = el; read.appendChild(el);
    });
    function pill(k, text, tone, label) {
      var el = pillEl[k]; if (!el) return;
      el.hidden = !text;   /* a read-out with nothing to say takes no room (the words are on the right) */
      if (!text) return;
      var i = el.querySelector('i'); if (i.textContent !== text) i.textContent = text;
      if (label) { var bb = el.querySelector('b'); if (bb.textContent !== label) bb.textContent = label; }
      el.className = 'memv__pill' + (tone ? ' is-' + tone : '');
    }
    var pk = h('ol', 'pinkey'); pk.hidden = true; root.appendChild(pk);
    var stage = attach(svg), lay = null, narrow = false, lastKey = '', running = false, raf = null, tsLast = null, scene = o.scene;
    var namesT = 0, pinW = 0, pinMax = 0, nameMemo = {}, namesFading = false, snap = null, snapT = 0, snapK = 0, paused = false;
    /* a press dissolves the picture it leaves into the one it opens, in 0.3 s (docs/PICTURE-STANDARD.md, H; 5 Dec 2026): what was
       on the canvas is kept and drawn over the new picture, fading; with Reduce motion the picture simply changes */
    /* the mean brightness of a canvas (0-255), from a 12 x 12 copy */
    var lumC = null;
    function lum(cv) {
      if (!lumC) { lumC = document.createElement('canvas'); lumC.width = lumC.height = 12; }
      var g = lumC.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 12, 12); g.drawImage(cv, 0, 0, 12, 12);
      var d = g.getImageData(0, 0, 12, 12).data, t = 0; for (var i = 0; i < d.length; i += 4) t += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
      return t / (d.length / 4);
    }
    var snapLum = 0, newLum = null;
    function keepSnap() {
      fadeOut(gOld, gLab.innerHTML);
      if (L.still() || !stage.canvas.width) { snap = null; return; }
      var cv = stage.canvas, k = snap && snap.width === cv.width && snap.height === cv.height ? snap : document.createElement('canvas');
      k.width = cv.width; k.height = cv.height; var g = k.getContext('2d'); g.clearRect(0, 0, k.width, k.height); g.drawImage(cv, 0, 0);
      snap = k; snapT = null; snapK = global.performance ? global.performance.now() : Date.now(); snapLum = lum(cv); newLum = null;
      /* the clock starts at the first frame the loop shows after the press, not at the press: a press can work for a tenth of a second
         before the picture is shown again, and its first frame was then already a third of the way into the dip (a jump) */
    }
    /* a dissolve, or, between a light picture and a dark one, a dip through the dark ground (a straight dissolve passed through grey,
       a double exposure: the animator's review, 5 Dec 2026) */
    function overSnap() {
      if (!snap) return;
      var cv = stage.canvas, g = cv.getContext('2d');
      if (newLum == null) newLum = lum(cv);
      var now = global.performance ? global.performance.now() : Date.now(); if (snapT == null && now - snapK > 400) snapT = now;   /* no loop running: start anyway */
      var dip = Math.abs(newLum - snapLum) > 60, e = snapT == null ? 0 : (now - snapT) / (dip ? 360 : 300);
      if (e >= 1) { snap = null; return; }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      if (!dip) { g.globalAlpha = 1 - e * e * (3 - 2 * e); g.drawImage(snap, 0, 0); }
      else { var u = e < .5 ? e * 2 : (1 - e) * 2; if (e < .5) g.drawImage(snap, 0, 0); g.globalAlpha = u * u * (3 - 2 * u); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#0E1D2E'; g.fillRect(0, 0, cv.width, cv.height); }   /* eased in and out of the dark */
      g.restore();
    }

    function showKey(names) {
      if (!keyEl) return;
      var id = names.join('|'); if (id === keyWas) return; keyWas = id;
      Array.prototype.forEach.call(keyEl.children, function (li) { li.hidden = names.indexOf(li.textContent) < 0; });
    }
    /* the key keeps the height of its fullest state, so the picture never jumps when an arrow appears */
    function sizeKey() {
      keyEl.style.minHeight = '';
      var mx = 0;
      o.key.sets.forEach(function (s) { showKey(s); mx = Math.max(mx, keyEl.offsetHeight); });
      keyEl.style.minHeight = mx + 'px';
      showKey(o.key.now());
    }
    function layout() {
      var rw = fig.getBoundingClientRect().width, H0 = root.clientHeight; if (!rw || !H0) return false;
      /* a picture with the whole column (a laptop) carries its key and its names on it; on a phone the key stands under the picture */
      var whole = !!o.fill && rw >= 440 && !(global.matchMedia && global.matchMedia('(max-width: 1000px)').matches);
      root.classList.toggle('is-inpic', whole);
      if (keyEl && o.fill && keyEl.parentNode !== (whole ? fig : root)) { if (whole) fig.appendChild(keyEl); else root.insertBefore(keyEl, o.read ? read : pk); keyW = 0; }
      if (keyEl && Math.round(rw) !== keyW) { keyW = Math.round(rw); sizeKey(); }
      /* the counters and the key can take another row when the words change: the picture then makes room for them */
      /* the button row too: a button that shows in one state only can take a row of its own (27 Nov 2026, "See them in 3D") */
      var key = Math.round(rw) + 'x' + Math.round(H0) + 'x' + (bar.hidden ? 0 : bar.offsetHeight) + 'x' + (o.read ? read.offsetHeight : 0) + 'x' + (pk.hidden ? 0 : pk.offsetHeight) + 'x' + (keyEl ? keyEl.offsetHeight : 0);
      if (key === lastKey && lay) return true;
      lastKey = key; narrow = rw < 440;
      var cs = global.getComputedStyle(root), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), gap = parseFloat(cs.rowGap) || 6;
      var keyH = keyEl && !whole ? keyEl.offsetHeight + gap : 0;
      var room = H0 - pad - (bar.hidden ? 0 : bar.offsetHeight + gap) - keyH - (o.read ? read.offsetHeight + gap : 0) - (pk.hidden ? 0 : pk.offsetHeight + gap);
      /* the whole column on a laptop: the picture takes its shape from the room there is */
      if (whole && scene.fit && room >= 240) {
        scene.fit(rw / room);
        lay = frame(svg, bg, scene.W, scene.H, rw, false, 14, true);
        lay.margFn = scene.margins || null;
        fig.style.height = Math.round(room) + 'px';
        return true;
      }
      if (o.fill && scene.fit) scene.fit(0);
      lay = frame(svg, bg, scene.W, scene.H, rw, narrow, 14);
      lay.margFn = scene.margins || null;   /* a tablet and a phone: side names and pins in the picture's own room, as on a laptop */
      var want = rw * lay.vb.h / lay.vb.w;
      /* on a phone the picture scrolls with the page, whatever its height; in a column it fits the room there is */
      var fits = (global.matchMedia && global.matchMedia('(max-width: 1000px)').matches) || room < 120 ? want : Math.min(room, want);
      fig.style.height = Math.round(fits) + 'px';
      /* a picture limited by the height of its column: the names keep their size on the screen all the same */
      if (fits < want - 1) lay = frame(svg, bg, scene.W, scene.H, fits * lay.vb.w / lay.vb.h, narrow, 14);
      return true;
    }
    /* the names of the picture as it has just been drawn */
    function place() {
      if (!lay) return;
      var items = scene.labels().map(function (q) {
        var p = lay.to(q.x, q.y), it = { id: q.id, text: q.text, x: p[0], y: p[1], side: q.side, pri: q.pri, cls: q.cls };
        if (q.alts) it.alts = q.alts.map(function (a) { return lay.to(a[0], a[1]); });
        return it;
      });
      namesFading = fadeNames(nameMemo, items, (global.performance ? global.performance.now() : Date.now()) / 1000, L.still());
      gLab.innerHTML = putNames(lay, items, narrow, pk);
      /* the numbered names keep the height of their fullest state at this width, so the picture does not jump between buttons */
      if (!pk.hidden) {
        var w = Math.round(fig.getBoundingClientRect().width);
        if (w !== pinW) { pinW = w; pinMax = 0; pk.style.minHeight = ''; }
        pinMax = Math.max(pinMax, pk.offsetHeight); pk.style.minHeight = pinMax + 'px';
      }
      clearKey(keyEl, gLab);
    }
    /* the names of the picture as it is now. A name can take its place from the drawing (a mitochondrion of a cell), so the picture is drawn first: at the first press of a card
       there had been no drawing, and "mitochondria" of "Where it happens" ended on a nucleus, and stayed there (1 Dec 2026) */
    function names() { var c = lay && stage.begin(); if (c) { scene.draw(c, lay); overSnap(); } place(); }
    function paint() {
      var was = lastKey;
      if (keyEl) showKey(o.key.now());
      if (!layout()) return;
      var c = stage.begin(); if (c) { scene.draw(c, lay); overSnap(); }
      if (scene.read) scene.read(pill);
      if (was && lastKey !== was) place();   /* the picture changed size: its names follow it */
    }
    function full() { lastKey = ''; if (layout()) { paint(); place(); } }
    function loop(ts) {
      raf = null;
      if (!running) return;
      if (!root.isConnected || root.closest('[hidden]')) { tsLast = null; raf = requestAnimationFrame(loop); return; }
      var dt = tsLast == null ? 1 / 60 : Math.min(.05, (ts - tsLast) / 1000); tsLast = ts;
      if (!L.still() && !global.__rsFreeze) {
        if (!paused) scene.tick(dt);
        if (snap && snapT == null) snapT = global.performance ? global.performance.now() : Date.now();
        paint();
        if ((o.liveNames && !paused && (namesT += dt) > .22) || namesFading) { namesT = 0; place(); }   /* a name on a moving part moves with it; a new name fades in */
      }
      raf = requestAnimationFrame(loop);
    }
    if (global.ExArt) global.ExArt.onBody(function () { if (root.isConnected && lay) paint(); });
    var ro = global.ResizeObserver ? new ResizeObserver(function () { if (root.isConnected) full(); }) : null;
    /* the button row too: it settles to one row after the first drawing (labs-shared/picbuttons fits its words), and the
       picture must then take the room it gives back (29 Nov 2026: the anaerobic picture stayed 35 px short) */
    if (ro) { ro.observe(root); ro.observe(bar); }
    whenFonts(function () { if (root.isConnected && lay) place(); });   /* the names, measured again in the page's own font */
    return {
      el: root, fig: fig, pill: pill, names: names, paint: paint, full: full,
      press: function (id) { Object.keys(btn).forEach(function (k) { if (!/--act\b/.test(btn[k].className)) btn[k].setAttribute('aria-pressed', k === id ? 'true' : 'false'); }); },
      button: function (id) { return btn[id]; },
      start: function () { running = true; tsLast = null; if (!raf) raf = requestAnimationFrame(loop); full(); },
      stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = null; },
      isStill: function () { return L.still(); }
    };
  }

  global.ExFilm = ExFilm;
  global.ExView = ExView;
})(window);
