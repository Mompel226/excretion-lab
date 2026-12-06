/* ============================================================
   views/ex-views.js — each station's own left picture (Daniel, 7 Oct 2026: "a thing the pupil learns FROM").

   bodyex      What is excreted, and where: one real body; carbon dioxide leaves through the lungs, urea and the excess water and
               ions through the kidneys, undigested food through the anus (egested)
   liverbody   In the liver: amino acids arrive in the hepatic portal vein; in a liver cell some are joined into a protein, the
               excess lose their amino group, which becomes urea
   ureabody    Urea in the blood: dissolved in the plasma, from the liver round the double circulation to the kidneys
   uri3d       The urinary system: the real parts in 3D (js/uri3d.js, loaded only when this station opens)
   kidcut      Inside a kidney: a real lamb's kidney cut lengthways, beside Servier's section; the nephrons in a block of it
   nephron     The nephron and its blood vessels (Servier): each part lights with its own outline
   liquids     Plasma, filtrate and urine: three EQUAL volumes, the particles in their true proportions
   dialysis    Dialysis (Servier's machine) and the membrane in it

   Every picture runs while it is on the screen, keeps its state when a card opens or shuts, and with Reduce motion shows the
   same state as a still (memory animations-wait-for-the-reader). Particles move only along routes traced on the model's own
   vessels and tubes (tools/trace-routes.py), never through a part with no vessel.
   ============================================================ */
(function (global) {
  'use strict';
  var Views = global.Views, D = global.ExDraw, A = global.ExArt, RV = global.ExView, P = global.ExParts, SA = global.SvgArt;
  if (!Views || !D || !A || !RV || !P || !SA) return;
  var seg = D.seg, lerp = D.lerp, clamp = D.clamp, ease = D.ease, TAU = D.TAU;

  function sc(c, W, H, top, bottom, f) { OCC = []; D.frame(c, 0, 0, W, H, 16, function () { D.ground(c, 0, 0, W, H, top || '#142A40', bottom || '#0E1D2E'); f(); }); }
  /* particles on routes keep apart: where routes cross or a route passes one place twice (the heart: in from the body, out to the
     lungs, in from the lungs, out to the body), a particle that would lie on one already drawn in this frame drops back on its own
     route by as much as it would overlap, so none lies on another, none vanishes and none leaves its vessel (audit 5, 5 Dec 2026: three
     urea lay on one another at the heart). It drops back smoothly: one that waited in steps jumped forward when the way cleared (the
     loop measure of tools/motion-quality.mjs, 5 Dec 2026), the same rule as the films' */
  var OCC = [], APART = 13;
  function clear(B, rt, k) {
    var p = B.to(rt.at(k)), d = 1e9;
    for (var j = 0; j < OCC.length; j++) d = Math.min(d, Math.hypot(p[0] - OCC[j][0], p[1] - OCC[j][1]));
    if (d < APART) { k = Math.max(0, k - (APART - d) * 1.2 / (B.k * rt.len)); p = B.to(rt.at(k)); }
    OCC.push(p); return p;
  }
  function pressAll(V, ids, on) { ids.forEach(function (k) { var b = V.button(k); if (b) b.setAttribute('aria-pressed', k === on ? 'true' : 'false'); }); }
  var BODY_CREDIT = 'Body: BodyParts3D, The Database Center for Life Science, CC BY-SA 2.1 JP, rendered for this lab. The hepatic portal vein and the hepatic vein are drawn for this lab (the model has none).';
  var SERVIER = 'Drawing: Servier Medical Art, CC BY 4.0, adapted.';
  /* particles along a route, at one speed for every substance: n of them, spaced evenly, entering and leaving softly */
  /* front: how far the flow has come from its source, as a part of the route (a flow that has just been chosen comes out of its
     source, never along its whole route at once: the films' rule); left out, the whole route flows */
  function along(c, B, rt, t, n, draw, speed, from, to, front) {
    var a = from || 0, b = to == null ? 1 : to, fr = front == null ? 2 : front;
    for (var i = 0; i < n; i++) {
      var u = ((t * (speed || 26) / rt.len + i / n) % 1); if (u > fr) continue;
      var k = lerp(a, b, u), p = clear(B, rt, k), al = Math.min(1, Math.min(u, 1 - u) * 10, (fr - u) * 8);
      draw(c, p[0], p[1], al, i, k);
    }
  }
  function stillNow() { return !!(global.__rsFreeze || (global.CircLearn && global.CircLearn.still && global.CircLearn.still())); }
  function name(B, id, text, q, side) { var p = B.to(q); return { id: id, text: text, x: p[0], y: p[1], side: side }; }

  /* ======================================================================= 1. What is excreted, and where */
  /* One substance at a time, each from where it forms to where it leaves (Daniel, 5 Dec 2026: "the first thing I see is a very bad
     animation of urea, urine, carbon dioxide ... hard to understand where these little circles ... are moving around the body"). The
     picture opens still, with four organs named. Its first button had shown every flow at once; now:
       Carbon dioxide   the arm's vein, the carbon dioxide from the cells of the arm to the lungs; the lungs fill and empty, and
                        carbon dioxide leaves only as they empty (A.breath, A.puff: js/ex-art.js)
       Urea             the liver lit and named as the place where urea forms, its vein drawn; urea to both kidneys; then urine
       Egestion         undigested food along the large intestine
     A flow that has just been chosen comes out of its source (front); a still shows it whole. */
  Views.add('bodyex', function (spec, ctx) {
    var W = 520, H = 640, t = 0, cur = null, since = 0;
    var WIN = { x0: 120, y0: 130, w: 600, h: 1010 }, B = A.Body(WIN, W, H);
    var GLOW = { lungs: [['lungs', '170,220,255']], kidneys: [['liver', '255,196,150'], ['kidneys', '255,190,150'], ['ureters', '255,200,170'], ['bladder', '255,200,215'], ['urethra', '255,200,170']], egest: [['colon', '255,214,170']] };
    var LUNG = A.R.co2.marks.lung;
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { W = a ? Math.max(420, Math.round(H * a)) : 520; scene.W = W; B = A.Body(WIN, W, H); },
      margins: function () { return [60, Math.max(60, W - B.to([528, 700])[0])]; },
      draw: function (c) {
        var showK = cur === 'kidneys', showL = cur === 'lungs', showE = cur === 'egest', still = stillNow(), age = still ? 99 : t - since;
        sc(c, W, H, '#11283C', '#0A1826', function () {
          B.draw(c, [['base', 1]]);
          /* the lungs fill and empty only while the carbon dioxide is followed: no motion that the words do not explain */
          if (showL) A.lungs(c, B, A.breath(still ? 3.5 : age).v, .95, .8 * Math.min(1, age / .5)); else B.draw(c, [['lungs', .7]]);
          /* the vessels the urea travels in are lit while it is followed: the vena cava, the aorta and the renal arteries */
          B.draw(c, [['heart', .5], ['bigart', showK ? .95 : .45], ['vc', showK ? .95 : .45], ['renal', showK ? 1 : 0], ['liver', showK ? .95 : .8], ['stomach', .45], ['gut', showE ? .6 : .26], ['colon', showE ? 1 : cur ? .32 : .6]]);
          /* the urinary system lies behind the gut: the gut is drawn see-through, so the kidneys, ureters and bladder show through it */
          /* the ureters and the urethra are empty tubes in a tissue colour (js/ex-art.js TISSUE): the urine is drawn where it flows */
          if (!showE) { B.draw(c, [['ureters', 1]]); B.paint(c, 'ureters', A.TISSUE, .92); B.draw(c, [['kidneys', 1], ['bladder', .95], ['urethra', .95]]); B.paint(c, 'urethra', A.TISSUE, .9); }
          (GLOW[cur] || []).forEach(function (g) { B.glow(c, g[0], g[1], .2); });
          if (showL) {
            /* the vein of the arm, which the model does not have: the carbon dioxide travels inside it */
            B.tubes(c, .85 * Math.min(1, age / .5), ['veinL']);
            along(c, B, A.R.co2, t, 8, function (cc, x, y, al) { P.co2(cc, x, y, 5.4, al); }, 50, 0, LUNG, age / 2);
            /* in the air of the lungs once the blood has brought it there (2 s), and out with each expiration */
            if (age > 2) A.puff(c, B, P, still ? 3.5 : age, 5.4, seg(age, 2, 2.5), OCC);
          }
          /* urea from the liver into BOTH kidneys and urine down BOTH ureters (the educator's review, 5 Dec 2026: urea had entered one
             kidney while urine left the other); the urine starts once the urea has reached the kidneys */
          if (showK) {
            B.tubes(c, .85 * Math.min(1, age / .5), ['hepV']);
            [A.R.urea, A.R.urea2].forEach(function (rt) { along(c, B, rt, t, 7, function (cc, x, y, al) { P.urea(cc, x, y, 6.2, al); }, 40, 0, 1, age / 4); });
            if (age > 4) [A.R.urineOut, A.R.urineOut2].forEach(function (rt) { along(c, B, rt, t, 3, function (cc, x, y, al) { cc.save(); cc.globalAlpha = al; cc.fillStyle = '#E9D46A'; cc.strokeStyle = '#8A6A12'; cc.lineWidth = 1; cc.beginPath(); cc.ellipse(x, y, 4.2, 5.4, 0, 0, TAU); cc.fill(); cc.stroke(); cc.restore(); P.urea(cc, x, y, 2.6, al); }, 16, 0, 1, (age - 4) / 3); });   /* each drop of urine holds urea */
          }
          if (showE) along(c, B, A.R.faeces, t, 8, function (cc, x, y, al, i) { P.food(cc, x, y, 6, al, i * .9); }, 18, 0, 1, age / 4);
        });
      },
      labels: function () {
        var L = [];
        if (!cur || cur === 'lungs') L.push(name(B, 'lu', cur ? 'lungs: carbon dioxide leaves the blood' : 'lungs', [296, 440], 'T'));
        if (!cur || cur === 'kidneys') L.push(name(B, 'li', cur ? 'liver: urea forms' : 'liver', [340, 620], 'T'));
        if (cur === 'lungs') L.push(name(B, 'ce', 'cells: carbon dioxide forms', [194, 620], 'B'));
        /* with the bladder named too, the kidneys are named from the kidney further from it, so both names keep two lines on a small laptop */
        /* at rest the kidneys are named level from the right, from the upper part of the left kidney (from below, its line ran over
           the large intestine, named too: audit 5) */
        if (!cur || cur === 'kidneys') L.push(cur ? name(B, 'ki', 'kidneys: excrete urea, excess water and ions', [330, 700], 'B') : name(B, 'ki', 'kidneys', [460, 655], 'R'));
        if (cur === 'kidneys') L.push(name(B, 'bl', 'bladder: stores urine', [440, 985], 'B'));
        if (!cur || cur === 'egest') L.push(name(B, 'co', cur ? 'large intestine: undigested food' : 'large intestine', [318, 870], 'B'));
        if (cur === 'egest') L.push(name(B, 'an', 'anus: faeces are egested', [416, 1048], 'B'));
        if (cur === 'lungs') L.push(name(B, 'no', 'expired air', [426, 176], 'T'));
        return L;
      },
      read: function () {}
    };
    var V = RV({ scene: scene, fill: true, aria: 'A real body: the lungs, the liver, the kidneys and the bladder, and the large intestine.', barLabel: 'Choose what to follow', liveNames: true,
      key: { all: [['co2d', 'carbon dioxide'], ['ureaD', 'urea'], ['urineL', 'urine'], ['foodF', 'undigested food']], sets: [['carbon dioxide', 'urea', 'urine']],
             now: function () { return cur === 'lungs' ? ['carbon dioxide'] : cur === 'kidneys' ? ['urea', 'urine'] : cur === 'egest' ? ['undigested food'] : []; } },
      buttons: [['lungs', 'Carbon dioxide'], ['kidneys', 'Urea'], ['egest', 'Egestion']],
      onButton: function (id) { set(id); ctx.pick(id, { stay: true }); } });
    function set(id) { if (id !== cur) since = t; cur = id; sync(); }
    function sync() { pressAll(V, ['lungs', 'kidneys', 'egest'], cur); V.names(); V.paint(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'One real body. Press a button to follow one substance out of the body',
      credit: BODY_CREDIT + ' Molecules are drawn far larger than they are.',
      focus: function (part) { set(part || null); } };
  });

  /* ======================================================================= 2. In the liver */
  /* a liver cell, drawn as the cells of the liver are: a many-sided cell with its nucleus, joined to its neighbours, beside a
     blood space (a sinusoid) where the blood from the hepatic portal vein flows */
  function liverCell(c, X, Y, Wd, Ht) {
    /* the blood plasma of a blood space (a sinusoid) along the top, and one liver cell below it, with its nucleus at one side */
    A.liverCell(c, X, Y, Wd, Ht, .22, [.87, .8]);   /* the film's own drawing (js/ex-art.js); its plasma deep enough for a protein whose beads are the amino acids' size */
    return { cx: X + Wd * .45, cy: Y + Ht * .58, rx: Wd * .4, ry: Ht * .34, blood: Y + Ht * .11 };
  }
  Views.add('liverbody', function (spec, ctx) {
    var W = 560, H = 560, t = 0, cur = null;
    var WIN = { x0: 236, y0: 500, w: 360, h: 500 }, B = A.Body(WIN, W * .5, H), PN = { x: W * .5, y: 40, w: W * .47, h: H * .56 };   /* the key stands below the window */
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { W = a ? Math.max(460, Math.round(H * a)) : 560; scene.W = W; B = A.Body(WIN, W * .5, H); PN = { x: W * .5, y: 40, w: W * .47, h: H * .56 }; },
      /* the vein's name stands just right of it, its words short of the window */
      margins: function () { var x0 = B.to([403, 689])[0] + 10; return [60, W - x0, Math.max(50, PN.x - 8 - (x0 + 13))]; },
      draw: function (c) {
        sc(c, W, H, '#11283C', '#0A1826', function () {
          B.draw(c, [['base', .9], ['bigart', .5], ['vc', .6], ['liver', cur === 'portal' || !cur ? 1 : .8], ['stomach', .45], ['gut', 1], ['colon', .5], ['kidneys', .35]]);
          B.tubes(c, 1);
          if (cur === 'portal' || !cur) { B.glow(c, 'liver', '255,190,150', .15); }
          along(c, B, A.R.portal, t, 6, function (cc, x, y, al, i) { P.amino(cc, x, y, 5, al, -.8 + i); }, 22);
          /* the window into one liver cell */
          var a = B.to([352, 628]); A.callout(c, a, PN);
          A.panel(c, PN, function () {
            var L = liverCell(c, PN.x, PN.y, PN.w, PN.h), s = Math.min(PN.w, PN.h) * .07, ph = (t % 8) / 8;
            /* the cell's own name, written on it: the key stands over the picture's lower right (the look of 4 Dec 2026) */
            c.save(); c.fillStyle = '#6B3A2A'; c.font = '600 ' + Math.round(PN.h * .042) + 'px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
            c.fillText('a liver cell (magnified)', PN.x + PN.w * .05, PN.y + PN.h * .95); c.restore();
            /* to the liver: amino acids leave the blood plasma and enter the cell */
            if (cur === 'portal') {
              for (var a0 = 0; a0 < 6; a0++) {
                /* their paths keep left of the nucleus (at 0.87 of the window: one had crossed it, 5 Dec 2026) */
                var ka = (t * .22 + a0 / 6) % 1, xa = PN.x + PN.w * (.14 + (a0 % 3) * .22 + (a0 > 2 ? .08 : 0)), ya = lerp(L.blood, L.cy + L.ry * .5, ease(ka));
                P.amino(c, xa, ya, s * .8, Math.min(1, ka * 8, (1 - ka) * 8), -1.2);
              }
            }
            /* assimilation: five amino acids join into a chain, which folds and leaves as a protein, lying flat in the plasma. Each keeps its
               pink knob (only deamination removes it: the main session, 5 Dec 2026); the five fade in as the loop starts, become the
               protein where they joined (a dissolve, in place) and the protein fades in the plasma before the loop starts again (the loop
               measure, 5 Dec 2026: they had appeared and vanished in one frame) */
            if (cur === 'assim') {
              var k = ease(seg(ph, .05, .55)), out = ease(seg(ph, .7, .95)), xm = L.cx - L.rx * .6 + s * 3.2, ym = L.cy - L.ry * .12;
              for (var i = 0; i < 5; i++) {
                var x0 = L.cx - L.rx * .75 + i * L.rx * .14, y0 = L.cy - L.ry * .5 + (i % 2) * s, x1 = L.cx - L.rx * .6 + i * s * 1.6, y1 = ym;
                if (ph < .63) P.amino(c, lerp(x0, x1, k), lerp(y0, y1, k), s * .8, seg(ph, 0, .05) * (1 - seg(ph, .55, .63)), -1.2);
              }
              if (ph >= .55) P.protein(c, lerp(xm, PN.x + PN.w * .36, out), lerp(ym, L.blood, out), s * 1.9, seg(ph, .55, .63) * (1 - seg(ph, .95, 1)), 5, 5, 0);
            }
            /* excess: the cell has made the proteins it needs (one is in the plasma); the amino acids left over wait, ringed: they
               cannot be stored */
            if (cur === 'excess') {
              P.protein(c, PN.x + PN.w * .34, L.blood, s * 1.9, 1, 5, 5, 0);
              for (var e0 = 0; e0 < 4; e0++) {
                var xe = L.cx - L.rx * .75 + e0 * L.rx * .5, ye = L.cy + L.ry * .2 + Math.sin(t * 2 + e0) * s * .15;
                c.save(); c.strokeStyle = 'rgba(201,112,26,.92)'; c.lineWidth = 2.8; c.beginPath(); c.arc(xe, ye, s * 1.35, 0, TAU); c.stroke(); c.restore();
                P.amino(c, xe, ye, s * .8, 1, -1.2 + e0 * .4);
              }
            }
            /* deamination: two excess amino acids each lose their amino group (ammonia); the two ammonia and one carbon dioxide make
               one urea and one water; the urea leaves into the plasma, the rest of each amino acid is respired */
            if (cur === 'deam') {
              var q = (t % 7) / 7, by = L.cy + L.ry * .15, mx = L.cx + L.rx * .25, my = L.cy - L.ry * .3;
              var off = ease(seg(q, .12, .3)), go = ease(seg(q, .3, .48)), up = ease(seg(q, .62, .92));
              [L.cx - L.rx * .62, L.cx - L.rx * .2].forEach(function (bx, j) {
                P.amino(c, bx, by, s * .8, seg(q, 0, .05) * (1 - seg(q, .55, .7)), q < .12 ? -1.1 : null, q >= .12);   /* fades in as the loop starts */
                if (q >= .12 && q < .58) {
                  var k0 = [bx + Math.cos(-1.1) * s * .84, by + Math.sin(-1.1) * s * .84], kp = [k0[0] + s * .6 * off, k0[1] - s * .6 * off], k1 = [mx + (j ? 1 : -1) * s * .9, my];
                  P.knob(c, lerp(kp[0], k1[0], go), lerp(kp[1], k1[1], go), s * .37, 1 - seg(q, .54, .58));
                }
              });
              if (q >= .3 && q < .58) P.co2(c, lerp(mx + L.rx * .45, mx, go), lerp(my + s * 2.6, my + s * 1.3, go), s * .34, seg(q, .3, .36) * (1 - seg(q, .54, .58)));
              if (q >= .5 && q < .62) A.spark(c, mx, my, s * .9, Math.sin(seg(q, .5, .62) * Math.PI));
              if (q >= .54) {
                P.urea(c, lerp(mx, mx + L.rx * .25, up), lerp(my, L.blood, up), s * .7, seg(q, .54, .6) * (1 - seg(q, .96, 1)));
                P.water(c, mx + s * 1.6, my + s * 1.3, s * .3, seg(q, .54, .6) * (1 - seg(q, .8, .9)));
              }
            }
          });
        });
      },
      labels: function () {
        /* the vein named level from its stretch between the liver and the intestine, the one place where a line to it crosses neither
           (audit 5: from above, its line ran over the liver) */
        var L = [name(B, 'li', 'liver', [330, 600], 'T'), name(B, 'gut', 'small intestine', [450, 880], 'B'), name(B, 'pv', 'hepatic portal vein', [403, 689], 'R')];
        L.push({ id: 'bp', text: 'blood plasma', x: PN.x + PN.w * .84, y: PN.y + PN.h * .06, side: 'T' });   /* at the right end: clear of the protein, whose beads are the amino acids' size */
        return L;
      }
    };
    var V = RV({ scene: scene, fill: true, aria: 'The small intestine, the hepatic portal vein and the liver, with a window into one liver cell.', barLabel: 'Choose what to show', liveNames: true,
      key: { all: [['amino', 'amino acid (pink: its amino group)'], ['protein', 'protein'], ['deam', 'the rest of an amino acid'], ['ammonia', 'amino group, removed (ammonia)'], ['co2d', 'carbon dioxide'], ['ureaD', 'urea'], ['h2o', 'water']], sets: [['amino acid (pink: its amino group)', 'the rest of an amino acid', 'amino group, removed (ammonia)', 'carbon dioxide', 'urea', 'water']],
             now: function () { return cur === 'assim' || cur === 'excess' ? ['amino acid (pink: its amino group)', 'protein'] : cur === 'deam' ? ['amino acid (pink: its amino group)', 'the rest of an amino acid', 'amino group, removed (ammonia)', 'carbon dioxide', 'urea', 'water'] : ['amino acid (pink: its amino group)']; } },
      buttons: [['portal', 'To the liver'], ['assim', 'Assimilation'], ['excess', 'Excess'], ['deam', 'Deamination']],
      onButton: function (id) { cur = id; ctx.pick(id, { stay: true }); sync(); } });
    function sync() { pressAll(V, ['portal', 'assim', 'excess', 'deam'], cur); V.names(); V.paint(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'The liver, and a window into one liver cell',
      credit: BODY_CREDIT + ' The liver cell and the molecules are drawn for this lab, far larger than they are.',
      focus: function (part) { cur = part || null; sync(); } };
  });

  /* ======================================================================= 3. Urea in the blood */
  /* a route drawn as a soft path with small chevrons along it, so its way can be followed and its direction read */
  /* f: how much of the route is drawn yet (0 to 1): it is drawn on in the order the urea flows, along a smoothed line (the
     animator's review, 5 Dec 2026: it had appeared whole, in straight segments with sharp bends, showing no direction) */
  function pathOf(c, B, rt, rgb, a, f) {
    var F = f == null ? 1 : f, pts = [], N = 180;
    for (var j = 0; j <= N * F; j++) pts.push(B.to(rt.at(j / N)));
    var sm = pts.map(function (p, j) { var x = 0, y = 0, n = 0; for (var d = -3; d <= 3; d++) { var q = pts[Math.max(0, Math.min(pts.length - 1, j + d))]; x += q[0]; y += q[1]; n++; } return j === 0 || j === pts.length - 1 ? p : [x / n, y / n]; });
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (sm.length > 1) [[10, .16], [4, .5]].forEach(function (w) { c.beginPath(); sm.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.strokeStyle = 'rgba(' + rgb + ',' + (w[1] * a) + ')'; c.lineWidth = w[0]; c.stroke(); });
    c.strokeStyle = 'rgba(' + rgb + ',' + (.9 * a) + ')'; c.lineWidth = 1.8;
    for (var k = .04; k < Math.min(.98, F); k += .075) {
      var p = B.to(rt.at(k)), q = B.to(rt.at(Math.min(1, k + .006))), ang = Math.atan2(q[1] - p[1], q[0] - p[0]), e = 5;
      c.beginPath(); c.moveTo(p[0] - Math.cos(ang - .6) * e, p[1] - Math.sin(ang - .6) * e); c.lineTo(p[0], p[1]); c.lineTo(p[0] - Math.cos(ang + .6) * e, p[1] - Math.sin(ang + .6) * e); c.stroke();
    }
    c.restore();
  }
  Views.add('ureabody', function (spec, ctx) {
    var W = 540, H = 600, t = 0, cur = null, since = 0;
    var WIN = { x0: 230, y0: 400, w: 420, h: 360 }, B = A.Body(WIN, W, H), PN = { x: W * .54, y: H * .4, w: W * .42, h: H * .24 };
    /* the plasma window: its red cells and its urea placed once, the urea between the cells and clear of the window's name */
    var WL = null;
    function winLayout() {
      var key = Math.round(PN.w) + 'x' + Math.round(PN.h); if (WL && WL.key === key) return WL;
      var cap = Math.max(11, PN.h * .12) + 12, r = PN.h * .15, rbc = [], n = Math.max(4, Math.round(PN.w / (r * 3.4)));
      for (var i = 0; i < n; i++) rbc.push({ x: (i + .5) * PN.w / n, y: i % 2 ? PN.h - r - 5 : cap + r + 3, r: r, rot: i * 1.7 });
      var urea = A.scatter(12, PN.w, PN.h, rbc, PN.h * .07, 11, cap + PN.h * .07, PN.h - PN.h * .07 - 3);
      if (urea.length < 12) console.error('urea station: only ' + urea.length + ' of 12 urea found room in the plasma window');
      return (WL = { key: key, rbc: rbc, urea: urea });
    }
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { W = a ? Math.max(440, Math.round(H * a)) : 540; scene.W = W; B = A.Body(WIN, W, H); PN = { x: W * .54, y: H * .4, w: W * .42, h: H * .24 }; },
      margins: function () { return [60, Math.max(60, W - B.to([528, 700])[0])]; },
      draw: function (c) {
        sc(c, W, H, '#11283C', '#0A1826', function () {
          /* the heart is drawn whole, over the aorta and the vena cava that pass behind it; the hepatic vein (the only drawn vessel here,
             from the liver to the vena cava) lies behind the liver */
          B.draw(c, [['base', .9], ['lungs', .45], ['pulmA', .7], ['pulmV', .7], ['bigart', 1], ['vc', 1], ['heart', 1]]);
          B.tubes(c, .9, ['hepV']);
          B.draw(c, [['liver', .75], ['kidneys', .95], ['renal', 1], ['renalV', 1]]);
          if (cur === 'renal' || cur === 'toxic') B.glow(c, 'kidneys', '255,190,150', .3);
          if (cur === 'toxic') B.glow(c, 'liver', '255,190,150', .26);
          /* the route: drawn as a path with its direction, and the urea larger, so its way through the heart and the lungs can be followed */
          if (cur === 'route') pathOf(c, B, A.R.urea, '244,114,182', 1, global.CircLearn && global.CircLearn.still && global.CircLearn.still() ? 1 : ease(seg(t, since, since + 1.6)));
          var us = cur === 'route' ? 6.4 : 4.4;
          along(c, B, A.R.urea, t, 14, function (cc, x, y, al) { P.urea(cc, x, y, us, al); }, 30);
          /* the renal vein: the same blood, a little less urea (about a tenth is removed in each pass) */
          along(c, B, A.R.renalOut, t, 2, function (cc, x, y, al) { P.urea(cc, x, y, 4.4, al); }, 14);
          /* the plasma, magnified: red blood cells, and urea dissolved in the liquid between them */
          if (cur === 'plasma') A.panel(c, PN, function () {
            D.plasma(c, PN.x, PN.y, PN.w, PN.h);
            var Lw = winLayout(), flow = (t * 30) % PN.w;
            Lw.rbc.forEach(function (q, i) { P.rbc(c, PN.x + ((q.x + flow) % PN.w), PN.y + q.y, q.r, 1, q.rot, i % 2 === 0); });
            Lw.urea.forEach(function (u) { P.urea(c, PN.x + ((u[0] + flow) % PN.w), PN.y + u[1], PN.h * .07, 1); });
            /* its name, on the window itself */
            c.save(); c.font = '600 ' + Math.round(Math.max(11, PN.h * .12)) + 'px Inter, sans-serif'; c.textBaseline = 'top'; var cap = 'blood, magnified', tw = c.measureText(cap).width;
            c.fillStyle = 'rgba(12,20,30,.78)'; c.fillRect(PN.x + 6, PN.y + 5, tw + 10, Math.max(11, PN.h * .12) + 6); c.fillStyle = '#F2F6FA'; c.fillText(cap, PN.x + 11, PN.y + 8); c.restore();
          });
        });
      },
      labels: function () {
        var L = [];
        if (cur !== 'renal') L.push(name(B, 'li', 'liver', [292, 650], 'B'));
        if (!cur || cur === 'plasma') L.push(name(B, 'he', 'heart', [470, 505], 'T'));
        if (cur === 'route') L.push(name(B, 'he', 'heart', [402, 480], 'T'));
        /* the route: the renal artery named level from the right, from its hilum (from above its line crossed the heart and the liver,
           from below the renal vein: audits 4 and 5), the vena cava above the kidneys, where the urea's blood flows in it; the aorta
           is in the read-out, its picture behind the heart here */
        if (cur === 'route') { L.push(name(B, 'lu', 'lungs', [296, 440], 'T')); L.push(name(B, 'vc', 'vena cava', [404, 680], 'B')); L.push(name(B, 'ra', 'renal artery', [470, 686], 'R')); }
        if (cur === 'renal') { L.push(name(B, 'ra2', 'renal artery', [470, 686], 'R')); L.push(name(B, 'rv', 'renal vein', [448, 712], 'B')); }
        if (cur !== 'route' && cur !== 'renal') L.push(name(B, 'ki', cur === 'toxic' ? 'kidneys' : 'kidney', [340, 720], 'B'));
        return L;
      }
    };
    var V = RV({ scene: scene, fill: true, aria: 'Urea in the blood, from the liver to the kidneys, and the plasma magnified.', barLabel: 'Choose what to show', liveNames: true,
      key: { all: [['ureaD', 'urea'], ['rbcD', 'red blood cell']], sets: [['urea', 'red blood cell']], now: function () { return cur === 'plasma' ? ['urea', 'red blood cell'] : ['urea']; } },
      buttons: [['plasma', 'In the plasma'], ['route', 'The route'], ['renal', 'Renal vein'], ['toxic', 'Toxic']],
      read: [['r', 'Urea:']],
      onButton: function (id) { since = t; cur = id; ctx.pick(id, { stay: true }); sync(); } });
    scene.read = function (pill) { pill('r', cur === 'toxic' ? 'excreted by the kidneys as fast as the liver forms it, so its concentration stays low' : cur === 'renal' ? 'less in the renal vein than in the renal artery' : cur === 'route' ? 'liver, hepatic vein, vena cava, heart, lungs, heart, aorta, renal artery, kidney' : 'dissolved in the plasma'); };
    function sync() { pressAll(V, ['plasma', 'route', 'renal', 'toxic'], cur); V.names(); V.paint(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'Urea in the blood, from the liver to the kidneys',
      credit: BODY_CREDIT + ' The cells and molecules of the window are drawn for this lab, far larger than they are.',
      focus: function (part) { cur = part || null; sync(); } };
  });

  /* ======================================================================= 4. The urinary system, in 3D */
  Views.add('uri3d', function (spec, ctx) {
    var root = document.createElement('div'); root.className = 'u3v';
    var bar = document.createElement('div'); bar.className = 'vbar u3v__bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Choose a part');
    var BTN = [['kidneys', 'Kidneys'], ['ureters', 'Ureters'], ['bladder', 'Bladder'], ['urethra', 'Urethra'], ['vessels', 'Renal vessels']], btn = {};
    BTN.forEach(function (b) { var x = document.createElement('button'); x.type = 'button'; x.className = 'memv__btn'; x.textContent = b[1]; x.setAttribute('data-b', b[0]); x.addEventListener('click', function () { set(b[0]); ctx.pick(b[0], { stay: true }); }); btn[b[0]] = x; bar.appendChild(x); });
    if (global.PicButtons) global.PicButtons.mark(bar);
    var fig = document.createElement('figure'); fig.className = 'u3v__fig';
    var note = document.createElement('p'); note.className = 'u3v__wait'; note.textContent = 'The 3D model is loading…'; fig.appendChild(note);
    root.appendChild(bar); root.appendChild(fig);
    var view = null, cur = null, want = false;
    function set(id) { cur = id; Object.keys(btn).forEach(function (k) { btn[k].setAttribute('aria-pressed', k === id ? 'true' : 'false'); }); if (view) view.light(id); }
    function boot() {
      if (view || !want) return;
      import('../uri3d.js?v=1').then(function (m) { view = m.mount(fig, { onPick: function (g) { set(g); ctx.pick(g, { stay: true }); } }); note.remove(); view.light(cur); if (want) view.start(); })
        .catch(function () { note.textContent = 'This computer could not draw the 3D model.'; });
    }
    return { el: root, tight: fig, start: function () { want = true; boot(); if (view) view.start(); }, stop: function () { want = false; if (view) view.stop(); },
      say: 'The urinary system of one real body, in 3D. Drag to turn it',
      credit: 'Model: BodyParts3D, The Database Center for Life Science, CC BY-SA 2.1 JP: the real parts of one measured body, whole (assets/3d/CREDITS.md).',
      focus: function (part) { set(part || null); } };
  });

  /* ======================================================================= 5. Inside a kidney */
  var KIDNEY = {
    /* the cortex is ONE flat shape since 6 Dec 2026: Servier's shine and shadow on it (the kidney's outside, seen in 3D) were taken
       out of the drawing, because the Cortex button left them unlit and a pupil read them as another layer (Daniel) */
    cortex: { fills: ['#dda198'] },
    /* its pyramids are pale: lit more strongly, so it reads in the same amber as the cortex and the pelvis (audit 2) */
    medulla: { fills: ['#f0d5cd'], boxIn: [20, 20, 190, 300], fillA: .9 },
    /* the pelvis is one shape with the ureter in the drawing: it is cut at the hilum, where the ureter leaves the kidney (x 176) */
    pelvis: { fills: ['#fdc270', '#d79641', '#b97625'], cut: [0, 0, 176, 322] }
  };
  var PHOTO = { src: 'assets/photos/kidney-cut-900.jpg' };
  Views.add('kidcut', function (spec, ctx) {
    var W = 600, H = 560, t = 0, cur = null, art = SA.load('kidney-section'), NP = A.nephron();
    /* the part of the section that the Nephrons picture magnifies (the same window as the station's animation) */
    var ZW = { x: 109, y: 4, w: 72, h: 56.4 };
    /* Nephrons zooms: the drawing grows from its place into its window, and the window opens on the lab's ONE nephron (the
       animation's own way, the same window); any other button zooms back out (Daniel, 6 Dec 2026: "an animation [that] actually goes
       into the diagram ..., zooms in, and shows you exactly where the nephrons are"). On the way in the cortex fills with dots, one
       for the glomerulus of each of a few of its nephrons (ExArt.glomeruli, as in the animation's step 4): many nephrons, not one.
       zk: 0 the kidney, 1 the nephron; ZT: where it is going. With reduced motion, or in a still capture, it is there at once */
    var zk = 0, ZT = 0, ZDUR = 3.6;
    var img = new Image(); img.onload = function () { img.ok = true; if (V) V.paint(); }; img.src = PHOTO.src;
    /* the photograph's own points, measured on it (tools/kidney-points.py): the dark outer band, the striped inner band, the pale middle */
    var PH = { cortex: [.06, .52], medulla: [.28, .52], pelvis: [.50, .52] };
    var LAY = {};
    function layout() {
      var gap = 14, top = 54, pw = (W - 3 * gap) * .5, ph = H - 2 * top;
      LAY.photo = { x: gap, y: top, w: pw, h: ph };
      var dw = pw, s = art.ok ? Math.min(dw / art.w, ph / art.h) : 1;
      LAY.art = { x: gap * 2 + pw + (dw - (art.ok ? art.w * s : 0)) / 2, y: top + (ph - (art.ok ? art.h * s : 0)) / 2, s: s };
      /* Nephrons: the lab's ONE nephron (js/ex-art.js), the whole picture wide, with a small kidney that marks where it lies */
      var sn = Math.min((W - 16) / NP.W, (H - 2 * top) / NP.H);
      LAY.neph = { x: (W - NP.W * sn) / 2, y: (H - NP.H * sn) / 2, s: sn };
      var si = 112 / 322;
      LAY.inset = { x: 22, y: 276, s: si, w: 208 * si + 14, h: 322 * si + 14 };   /* in the nephron's own units */
    }
    var scene = {
      W: W, H: H,
      tick: function (dt) {
        t += dt;
        if (zk !== ZT) { zk = ZT > zk ? Math.min(ZT, zk + dt / ZDUR) : Math.max(ZT, zk - dt / ZDUR); if (zk === ZT && V) V.names(); }
      },
      fit: function (a) { W = a ? Math.max(480, Math.round(H * a)) : 600; scene.W = W; },
      draw: function (c) {
        layout();
        var e = ease(zk);
        sc(c, W, H, '#16283A', '#0E1D2E', function () {
          var Q = LAY.photo, R = LAY.art, N = LAY.neph, I = LAY.inset;
          /* first the photograph fades and the white card fills the frame (a fade, never a sweep: tools/motion-quality.mjs); then the
             drawing grows into its window: its scale evenly (geometric), its middle to the frame's middle; at 1 the window IS the frame */
          var pa = 1 - seg(e, 0, .22), z = seg(e, .14, 1);
          if (pa > .01) {
            c.save(); c.globalAlpha *= pa; D.rr(c, Q.x, Q.y, Q.w, Q.h, 10); c.clip(); c.fillStyle = '#FFFFFF'; c.fillRect(Q.x, Q.y, Q.w, Q.h);
            if (img.ok) { var s = Math.min(Q.w / img.naturalWidth, Q.h / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s; Q.ix = Q.x + (Q.w - iw) / 2; Q.iy = Q.y + (Q.h - ih) / 2; Q.iw = iw; Q.ih = ih; c.drawImage(img, Q.ix, Q.iy, iw, ih); }
            c.restore();
          }
          var nw = NP.W * N.s, nh = NP.H * N.s;
          if (e <= 0 || z < 1) { c.save(); D.rr(c, R.x - 6, Q.y, W - R.x - 8, Q.h, 10); c.fillStyle = '#FFFFFF'; c.fill(); c.restore(); }
          if (e <= 0) {
            art.draw(c, R.x, R.y, R.s, 1);
            if (cur && KIDNEY[cur]) { art.dim(c, R.x, R.y, R.s, KIDNEY[cur], .62, '255,255,255'); art.part(c, R.x, R.y, R.s, KIDNEY[cur], '245,166,35', .7); }
            return;
          }
          var sE = nw / ZW.w, sz = R.s * Math.pow(sE / R.s, z);
          var cx = lerp(R.x + (ZW.x + ZW.w / 2) * R.s, N.x + nw / 2, z), cy = lerp(R.y + (ZW.y + ZW.h / 2) * R.s, N.y + nh / 2, z);
          var ox = cx - (ZW.x + ZW.w / 2) * sz, oy = cy - (ZW.y + ZW.h / 2) * sz;
          var ka = seg(e, 0, .22) * (1 - seg(z, .86, 1));   /* the card goes as the nephron covers it: no white edge round it */
          c.save(); D.rr(c, N.x, N.y, nw, nh, 12); c.clip();
          if (ka > .01) { c.fillStyle = 'rgba(255,255,255,' + ka.toFixed(3) + ')'; c.fillRect(N.x, N.y, nw, nh); }
          if (art.ok) {
            art.draw(c, ox, oy, sz, 1);
            var G = A.glomeruli(art), ga = seg(e, .03, .16) * (1 - seg(z, .5, .72));
            if (G && ga > .01) { c.save(); c.globalAlpha *= ga; c.fillStyle = '#C8455A'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .8;
              G.forEach(function (q) { c.beginPath(); c.arc(ox + q[0] * sz, oy + q[1] * sz, 2.2, 0, TAU); c.fill(); c.stroke(); }); c.restore(); }
          }
          /* the window opens on the nephron */
          var wx = ox + ZW.x * sz, wy = oy + ZW.y * sz, ww = ZW.w * sz, wh = ZW.h * sz, ba = seg(z, .42, .78);
          if (ba > .01) {
            c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); c.globalAlpha *= ba; D.ground(c, wx, wy, ww, wh, '#16283A', '#0E1D2E');
            c.translate(wx, wy); c.scale(ww / NP.W, ww / NP.W); NP.ground(c, 0, NP.W, .35, z >= 1); NP.body(c, {}); c.restore();
          }
          var wa = 1 - seg(z, .8, .96);
          if (wa > .01) { c.save(); c.globalAlpha *= wa; c.strokeStyle = 'rgba(14,29,46,.9)'; c.lineWidth = 3; c.strokeRect(wx, wy, ww, wh); c.strokeStyle = '#F2B544'; c.lineWidth = 1.6; c.strokeRect(wx, wy, ww, wh); c.restore(); }
          /* then the small kidney in the corner keeps the window's place, its cortex dotted: one dot for each of a few nephrons */
          var ia = seg(z, .84, 1);
          if (ia > .01 && art.ok) {
            c.save(); c.globalAlpha *= ia; c.translate(N.x, N.y); c.scale(N.s, N.s);
            D.rr(c, I.x, I.y, I.w, I.h, 8); c.fillStyle = '#FFFFFF'; c.fill();
            art.draw(c, I.x + 7, I.y + 7, I.s, 1);
            var Gi = A.glomeruli(art);
            if (Gi) { c.fillStyle = '#C8455A'; Gi.forEach(function (q) { c.beginPath(); c.arc(I.x + 7 + q[0] * I.s, I.y + 7 + q[1] * I.s, 1.5, 0, TAU); c.fill(); }); }
            c.strokeStyle = 'rgba(14,29,46,.9)'; c.lineWidth = 3; c.strokeRect(I.x + 7 + ZW.x * I.s, I.y + 7 + ZW.y * I.s, ZW.w * I.s, ZW.h * I.s);
            c.strokeStyle = '#F2B544'; c.lineWidth = 1.6; c.strokeRect(I.x + 7 + ZW.x * I.s, I.y + 7 + ZW.y * I.s, ZW.w * I.s, ZW.h * I.s);
            c.restore();
          }
          c.restore();
        });
      },
      labels: function () {
        var L = [], Q = LAY.photo, R = LAY.art;
        if (zk !== ZT) return L;   /* no names while it zooms: they come when it stops */
        if (zk >= 1) {
          var N = LAY.neph, I = LAY.inset; if (!N) return L;
          var at = function (id, text, x, y, side) { L.push({ id: id, text: text, x: N.x + x * N.s, y: N.y + y * N.s, side: side }); };
          at('ng', 'glomerulus', 71, 96, 'T'); at('nt', 'tubule', 296, 66, 'T');
          at('nk', 'each dot is one nephron', I.x + I.w / 2, I.y + I.h, 'B'); at('nl', 'loop of the tubule', NP.at(NP.U.bend, 0)[0], NP.at(NP.U.bend, 0)[1], 'B'); at('nd', 'collecting duct', 536, 446, 'B');
          return L;
        }
        if (!Q || Q.iw == null) return L;
        function onPhoto(id, text, k, side) { var p = PH[k]; L.push({ id: id, text: text, x: Q.ix + p[0] * Q.iw, y: Q.iy + p[1] * Q.ih, side: side }); }
        {
          if (!cur || cur === 'cortex') onPhoto('pc', 'cortex', 'cortex', 'T');
          if (!cur || cur === 'medulla') onPhoto('pm', 'medulla', 'medulla', 'B');
          if (!cur || cur === 'pelvis') onPhoto('pp', 'pelvis', 'pelvis', 'T');
          if (art.ok) {
            var lab = function (id, text, part, side, fx, fy) { var b = art.box(KIDNEY[part]); L.push({ id: id, text: text, x: R.x + (b[0] + (b[2] - b[0]) * fx) * R.s, y: R.y + (b[1] + (b[3] - b[1]) * fy) * R.s, side: side }); };
            if (!cur || cur === 'cortex') lab('dc', 'cortex', 'cortex', 'T', .14, .3);
            /* inside the lowest pyramid of the drawing (116, 255), not on the pelvis's edge at a papilla (audit 4) */
            if (!cur || cur === 'medulla') L.push({ id: 'dm', text: 'medulla', x: R.x + 116 * R.s, y: R.y + 255 * R.s, side: 'B' });
            /* from the middle of the pelvis up between the two upper pyramids (x 110-120 crosses none): a line down from it ran
               beside the medulla's, and on a phone their two pins stood on each other (look, 4 Dec 2026) */
            if (!cur || cur === 'pelvis') L.push({ id: 'dp', text: 'pelvis', x: R.x + 116 * R.s, y: R.y + 140 * R.s, side: 'T' });
          }
        }
        return L;
      }
    };
    var V = RV({ scene: scene, fill: true, noPause: true, aria: 'A lamb’s kidney cut lengthways, beside a drawing of a kidney cut the same way.', barLabel: 'Choose a part', liveNames: false,
      buttons: [['cortex', 'Cortex'], ['medulla', 'Medulla'], ['pelvis', 'Pelvis'], ['nephrons', 'Nephrons']],
      onButton: function (id) { cur = id; ctx.pick(id, { stay: true }); sync(); } });
    SA.on(function () { if (V) { V.names(); V.paint(); } });
    function sync() {
      ZT = cur === 'nephrons' ? 1 : 0; if (V.isStill() || global.__rsFreeze) zk = ZT;
      pressAll(V, ['cortex', 'medulla', 'pelvis', 'nephrons'], cur); V.names(); V.paint();
    }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'A real lamb’s kidney cut lengthways, and a drawing of a kidney cut the same way',
      credit: 'Photograph: Jurfeld, Kidney of lamb 6, Wikimedia Commons, CC BY 4.0, cropped. ' + SERVIER,
      focus: function (part) { cur = part || null; sync(); } };
  });

  /* ======================================================================= 6. The nephron */
  /* Since 6 Dec 2026 the picture is the lab's ONE nephron (js/ex-art.js `nephron`), the same drawing as the station's first animation,
     not Servier's (Daniel: "invest more time to make sure that the nephron drawing is good"; its vessels were red in places and pale
     pink in others). A button lights its own part and names it */
  Views.add('nephron', function (spec, ctx) {
    var NP = A.nephron(), U = NP.U, W = 600, H = 560, t = 0, cur = null, L0 = { x: 0, y: 0, s: 1 };
    var TUBE_PART = { pct: [0, U.pct1], loop: [U.pct1, U.lh1], dct: [U.lh1, U.dct1], duct: [U.cd0 - .02, 1] };
    function lay() { var s = Math.min((W - 16) / NP.W, (H - 104) / NP.H); L0 = { s: s, x: (W - NP.W * s) / 2, y: (H - NP.H * s) / 2 }; }
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { W = a ? Math.max(520, Math.round(H * a)) : 600; scene.W = W; },
      draw: function (c) {
        sc(c, W, H, '#16283A', '#0E1D2E', function () {
          lay();
          c.save(); D.rr(c, L0.x, L0.y, NP.W * L0.s, NP.H * L0.s, 12); c.clip(); c.translate(L0.x, L0.y); c.scale(L0.s, L0.s);
          NP.ground(c, 0, NP.W, .35); NP.body(c, {});
          /* the part pressed stays clear and the rest is veiled */
          if (cur === 'glom') NP.spot(c, [{ circle: [NP.G.cx - 3, NP.G.cy, 31] }]);
          else if (cur === 'capsule') NP.spot(c, [{ pts: NP.CAPS.pts, w: 7 }]);
          else if (cur === 'vessels') NP.spot(c, [{ pts: NP.AFF.pts, w: 11 }, { pts: NP.VEIN.pts, w: 8 }].concat(NP.NETL.map(function (ln) { return { pts: ln.pts, w: 5 }; })).concat(NP.KNOT.map(function (ln) { return { pts: ln.pts, w: 5.5 }; })));
          else if (TUBE_PART[cur]) NP.spot(c, [{ pts: NP.TUBE.part(TUBE_PART[cur][0], TUBE_PART[cur][1]).pts, w: cur === 'loop' ? 12.5 : 16 }]);
          c.restore();
        });
      },
      labels: function () {
        var L = [];
        function lab(id, text, x, y, side) { L.push({ id: id, text: text, x: L0.x + x * L0.s, y: L0.y + y * L0.s, side: side }); }
        var bend = NP.at(U.bend, 0);
        if (!cur || cur === 'glom') lab('g', 'glomerulus', 71, 96, 'T');
        if (!cur || cur === 'capsule') lab('c', 'Bowman’s capsule', 124, 85, 'T');
        if (!cur || cur === 'pct') lab('p', 'proximal convoluted tubule', 296, 66, 'T');
        if (!cur || cur === 'loop') lab('l', 'loop of Henle', bend[0], bend[1], 'B');
        if (!cur || cur === 'dct') lab('dc', 'distal convoluted tubule', 455, 154, 'T');
        if (!cur || cur === 'duct') lab('d', 'collecting duct', 536, 446, 'B');
        /* each vessel named where a line reaches it and crosses nothing: the arteriole from above, the capillaries under the first
           bend of the tubule from below, the vein on the side away from the picture's i: it runs up the picture's right edge, and the i
           stands at the foot of a picture whose names lie on it (a laptop) but at its top corner when the names stand in bands (a phone;
           css/excretion.css .pinfo). Named from below on a laptop the i covered the name; from above on a phone it covered the pin */
        if (cur === 'vessels') { lab('a', 'from the renal artery', 30, 60, 'T'); lab('k', 'blood capillaries', 240, 172, 'B'); var up = V && V.el.classList.contains('is-inpic'), vq = NP.VEIN.at(NP.VEIN.near([NP.NET.VX, up ? 62 : 226])); lab('v', 'to the renal vein', vq[0], vq[1], up ? 'T' : 'B'); }
        return L;
      }
    };
    var V = RV({ scene: scene, fill: true, noPause: true, aria: 'One nephron with its blood vessels: the glomerulus in the Bowman’s capsule, the proximal convoluted tubule, the loop of Henle, the distal convoluted tubule, the collecting duct, and the capillaries round them.', barLabel: 'Choose a part', liveNames: false,
      buttons: [['glom', 'Glomerulus'], ['capsule', 'Capsule'], ['pct', 'Proximal tubule'], ['loop', 'Loop of Henle'], ['dct', 'Distal tubule'], ['duct', 'Collecting duct'], ['vessels', 'Blood vessels']],
      onButton: function (id) { cur = id; ctx.pick(id, { stay: true }); sync(); } });
    function sync() { pressAll(V, ['glom', 'capsule', 'pct', 'loop', 'dct', 'duct', 'vessels'], cur); V.names(); V.paint(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'One nephron and its blood vessels',
      credit: 'Drawn for this lab, after the nephron of Servier Medical Art (CC BY 4.0). A real nephron is about 3 cm long, and a kidney has about a million.',
      focus: function (part) { cur = part || null; sync(); } };
  });

  /* ======================================================================= 7. Plasma, filtrate and urine: equal volumes */
  /* In equal volumes, in their true proportions (a typical sample): plasma and filtrate the same but for protein; urine with no
     glucose and about 60 times the urea (plasma about 5 mmol per litre, urine about 300). Ions: about the same concentration in
     all three, and far more numerous than glucose or urea: only a few are drawn, the same few in each.
     Each liquid stands in its own glass vessel (A.vessel, js/ex-art.js: they had been three flat coloured cards, Daniel, 5 Dec 2026):
     three vessels of one size on one bench, filled to one level, so "equal volumes" is seen and not only said; a faint line at that
     level runs across all three. The particles are drawn in the liquid only, none on another (places, below). */
  var LQ = [
    { id: 'plasma', name: 'blood plasma', ground: ['#5A2C32', '#47222A'], glu: 1, urea: 1, ions: 10, protein: 3 },
    { id: 'filtrate', name: 'filtrate', ground: ['#1E5272', '#163E58'], glu: 1, urea: 1, ions: 10, protein: 0 },
    /* urine in one scale everywhere in the lab: a usual day straw, more water pale, less water a deeper straw (audit 2: it had been
       olive; the main session, 5 Dec 2026: it had then been amber, glucose's own hue, as if the urine held glucose) */
    { id: 'urine', name: 'urine', ground: ['#E9CD55', '#D4B641'], glu: 0, urea: 60, ions: 10, protein: 0 }
  ];
  /* Where one liquid's particles stand, none on another (the main session's look at the new picture, 5 Dec 2026: four ions lay on a
     urea and two on the end of a protein; each kind had been placed without regard to the others). Every length here is a part of f,
     the vessel's width, in which the particles' sizes are given (SIZE); bx, by: the liquid's width and height. Each new particle takes
     the best of 60 tries: the place with the widest gap to everything placed before it (taken: [x, y, size] of each). A protein is
     placed bead by bead (its fold: P.fold, js/ex-parts.js; a bead with its knob reaches 0.68 of the protein's size) */
  var SIZE = { protein: .05, ion: .016, glu: .045, urea: .026 }, EDGE = .02;
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s % 10000) / 10000; }; }
  function gapTo(taken, x, y, r) { var d = 1e9; for (var i = 0; i < taken.length; i++) { var o = taken[i]; d = Math.min(d, Math.hypot(o[0] - x, o[1] - y) - o[2] - r); } return d; }
  function apart(n, seed, r, bx, by, taken) {
    var R = rnd(seed), out = [];
    for (var i = 0; i < n; i++) {
      var best = null, bd = -1e9;
      for (var k = 0; k < 60; k++) { var x = r + EDGE + R() * (bx - 2 * (r + EDGE)), y = r + EDGE + R() * (by - 2 * (r + EDGE)), d = gapTo(taken, x, y, r); if (d > bd) { bd = d; best = [x, y]; } }
      out.push(best); taken.push([best[0], best[1], r]);
    }
    return out;
  }
  function chains(n, seed, bx, by, taken) {
    var R = rnd(seed), out = [], br = SIZE.protein * .68;
    for (var i = 0; i < n; i++) {
      var cs = Math.cos(i), sn = Math.sin(i), B = P.fold(7, i + 2).map(function (p) { return [(p[0] * cs - p[1] * sn) * SIZE.protein * .5, (p[0] * sn + p[1] * cs) * SIZE.protein * .5]; });
      var x0 = 0, x1 = 0, y0 = 0, y1 = 0; B.forEach(function (b) { x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[0]); y0 = Math.min(y0, b[1]); y1 = Math.max(y1, b[1]); });
      var best = null, bd = -1e9;
      for (var k = 0; k < 60; k++) {
        var x = br + EDGE - x0 + R() * (bx - 2 * (br + EDGE) - (x1 - x0)), y = br + EDGE - y0 + R() * (by - 2 * (br + EDGE) - (y1 - y0)), d = 1e9;
        for (var m = 0; m < B.length; m++) d = Math.min(d, gapTo(taken, x + B[m][0], y + B[m][1], br));
        if (d > bd) { bd = d; best = [x, y]; }
      }
      out.push(best); for (var m2 = 0; m2 < B.length; m2++) taken.push([best[0] + B[m2][0], best[1] + B[m2][1], br]);
    }
    return out;
  }
  Views.add('liquids', function (spec, ctx) {
    var W = 600, H = 420, t = 0, cur = null;
    /* each liquid's places, worked out for the liquid's own width and height (they change with the window) and kept. The plasma's three
       proteins are placed first and the ions next, clear of them, in EVERY liquid: so the same few ions stand in the same places in all
       three; then the glucose and the urea, clear of everything in their own liquid */
    var LAY = {};
    function places(i, alt, bx, by) {
      var key = (alt ? cur : i) + '|' + bx.toFixed(3) + '|' + by.toFixed(3); if (LAY[key]) return LAY[key];
      var q = LQ[i], tk = [], S;
      if (alt) { S = { protein: [], glu: [] }; S.ions = apart(alt.ions, alt.seed + 1, SIZE.ion, bx, by, tk); S.urea = apart(alt.urea, alt.seed, SIZE.urea, bx, by, tk); }
      else {
        var prot = chains(3, 41, bx, by, tk), ions = apart(q.ions, 31, SIZE.ion, bx, by, tk);
        if (!q.protein) tk = ions.map(function (p) { return [p[0], p[1], SIZE.ion]; });
        S = { protein: q.protein ? prot : [], ions: ions, glu: apart(q.glu, 11 + i, SIZE.glu * 1.15, bx, by, tk), urea: apart(q.urea, 21 + i, SIZE.urea, bx, by, tk) };
      }
      return (LAY[key] = S);
    }
    /* More water, less water: the same volume of urine holds less urea or more (about 100 and 600 mmol per litre against the
       usual 300: 20 and 120 for the plasma's 1), and it is paler or darker; the ions follow the water the same way. Since 5 Dec 2026
       the dilute urine holds 36, not 20: the station's film makes 2.5 litres on that day for the usual 1.5 (and 0.75 on the hot day),
       and the same urea in 2.5 litres is 36 for the usual 60 (the cold reader: the picture said three times more dilute, the film 1.7) */
    /* "more dilute" and "more concentrated" than a usual day's urine (60): urine with 20 is still far more concentrated than plasma (audit 4) */
    var URINE = { more: { name: 'urine: more dilute', ground: ['#E6DB98', '#CFC27A'], urea: 36, ions: 6, seed: 61, say: 'urine 36 for the plasma’s 1 (a usual day: 60), in the same volume: more dilute' },
                  less: { name: 'urine: more concentrated', ground: ['#BF9C22', '#9C7E14'], urea: 120, ions: 20, seed: 63, say: 'urine 120 for the plasma’s 1 (a usual day: 60), in the same volume: more concentrated' } };
    var CMP = ['protein', 'glu', 'urea'], CMPSAY = ['protein: only in the blood plasma', 'glucose: none in the urine', 'urea: most concentrated in the urine'];
    function cmp(tt) { return Math.floor(tt / 2.6) % 3; }
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { W = a ? Math.max(480, Math.round(H * a)) : 600; scene.W = W; },
      draw: function (c) {
        sc(c, W, H, '#16283A', '#0E1D2E', function () {
          var gap = 16, bw = (W - 4 * gap) / 3, bh = H - 130, y = 44, LEV = .1;
          /* the bench the vessels stand on, and the one level of the three liquids */
          var bg = c.createLinearGradient(0, y + bh, 0, y + bh + 22); bg.addColorStop(0, 'rgba(214,236,250,.10)'); bg.addColorStop(1, 'rgba(214,236,250,0)'); c.fillStyle = bg; c.fillRect(0, y + bh, W, 22);
          c.save(); c.strokeStyle = 'rgba(214,236,250,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y + bh + .5); c.lineTo(W, y + bh + .5); c.stroke();
          /* the level line: in the spaces beside and between the vessels only, never across a liquid */
          c.setLineDash([3, 4]); c.beginPath(); for (var k = 0; k < 4; k++) { c.moveTo(k * (bw + gap) + 3, y + bh * LEV); c.lineTo(k * (bw + gap) + gap - 3, y + bh * LEV); } c.stroke(); c.restore();
          if (cur === 'compare') { c.save(); c.fillStyle = '#FFF4C4'; c.font = '600 14px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(CMPSAY[cmp(t)], gap, y + bh + 24); c.restore(); }
          LQ.forEach(function (q, i) {
            var alt = q.id === 'urine' && URINE[cur], x = gap + i * (bw + gap), lit = !cur || cur === 'compare' || cur === q.id || !!alt;
            var ground = alt ? alt.ground : q.ground;
            c.save(); c.globalAlpha = lit ? 1 : .35;
            var q2 = A.vessel(c, x, y, bw, bh, ground, LEV);
            c.fillStyle = '#EAF2FA'; c.font = '600 14px Inter, sans-serif'; c.textAlign = 'center'; c.fillText(alt ? alt.name : q.name, x + bw / 2, y - 12);
            var f = Math.min(bw, bh), S = places(i, alt, q2.w / f, q2.h / f), px = function (p) { return q2.x + p[0] * f; }, py = function (p) { return q2.y + p[1] * f; };
            /* "Compare all three" follows one kind at a time across the three (protein, glucose, urea): the others fade back */
            var fa = function (kind) { return cur === 'compare' && kind !== CMP[cmp(t)] ? .22 : 1; };
            S.protein.forEach(function (p, k) { P.protein(c, px(p), py(p), f * SIZE.protein, fa('protein'), 7, k + 2, k); });
            S.ions.forEach(function (p) { P.ion(c, px(p), py(p), f * SIZE.ion, fa('ions')); });
            S.glu.forEach(function (p) { P.glucose(c, px(p), py(p), f * SIZE.glu, fa('glu'), .3); });
            S.urea.forEach(function (p) { P.urea(c, px(p), py(p), f * SIZE.urea, fa('urea')); });
            c.restore();
          });
        });
      },
      labels: function () { return []; }
    };
    var V = RV({ scene: scene, fill: true, aria: 'Equal volumes of blood plasma, filtrate and urine, with their particles drawn in their true proportions.', barLabel: 'Choose what to compare', liveNames: false,
      key: { all: [['protein', 'protein'], ['gluH', 'glucose'], ['ureaD', 'urea'], ['ionS', 'ions (only a few are drawn)']], sets: [['protein', 'glucose', 'urea', 'ions (only a few are drawn)']], now: function () { return ['protein', 'glucose', 'urea', 'ions (only a few are drawn)']; } },
      buttons: [['urine', 'Urine'], ['compare', 'Compare all three'], ['more', 'More water'], ['less', 'Less water']],
      read: [['r', 'Urea:']],
      onButton: function (id) { cur = id; ctx.pick(id, { stay: true }); sync(); } });
    scene.read = function (pill) { pill('r', URINE[cur] ? URINE[cur].say : 'plasma 1 · filtrate 1 · urine 60, in the same volume'); };
    function sync() { pressAll(V, ['urine', 'compare', 'more', 'less'], cur); V.names(); V.paint(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'Equal volumes of blood plasma, filtrate and urine',
      credit: 'Drawn for this lab, in the true proportions of a typical sample: urea about 5 mmol per litre in plasma and about 300 in urine; glucose about 5 in plasma and filtrate, none in urine.',
      focus: function (part) { cur = part || null; sync(); } };
  });

  /* ======================================================================= 8. Dialysis */
  /* Each part shows its own thing (the look of 4 Dec 2026: before, the same drawing for all four):
       why         the patient's blood, magnified: with no working kidneys, urea builds up in it
       machine     the blood's way: out of the arm, through the dialyser in the machine, and back (the red tubes lit)
       membrane    the dialyser lit, and beside it Servier's dialyser magnified: inside it, many thin tubes of membrane
       transplant  the real body: the patient's own kidneys, failed and usually left in place, and a donor kidney placed low in the
                   abdomen, its ureter joined to the bladder (drawn: the model has one pair of kidneys) */
  /* the dialyser is the upright cylinder at the top of the machine (its own shapes, by number: tools' measure of 4 Dec 2026) */
  var DIAL = { blood: { fills: ['#e31d19'], lines: false }, dialyser: { idx: [79, 81, 82, 83, 85, 86, 89, 274, 275, 276, 277, 278, 279, 280] } };
  Views.add('dialysis', function (spec, ctx) {
    var W = 560, H = 560, t = 0, cur = null, art = SA.load('dialysis'), filt = SA.load('filter'), L0 = {};
    var WINT = { x0: 250, y0: 600, w: 390, h: 470 }, BT = A.Body(WINT, W, H);
    /* the donor kidney: the picture-left kidney of the model, moved down into the iliac fossa, beside the iliac artery (its own pixels:
       from, to); audit 5: placed over the iliac vessels, its own vessels had looked like stubs ending on it */
    var KID = { src: [298, 626, 380, 774], d: [-35, 190] };
    /* the patient's blood window: its red cells and its 34 urea placed once, the urea between the cells, at random, and clear of the
       window's name (audit 2: diagonal rows of urea had lain on the cells) */
    var WB = null;
    function bloodLayout(Q) {
      var key = Math.round(Q.w) + 'x' + Math.round(Q.h); if (WB && WB.key === key) return WB;
      var cap = 50, r = Q.h * .13, rbc = [], n = Math.max(4, Math.round(Q.w / (r * 3.4)));   /* cap: the two lines of the window's name */
      for (var i = 0; i < n; i++) rbc.push({ x: (i + .5) * Q.w / n, y: i % 2 ? Q.h - r - 5 : cap + r + 3, r: r, rot: i * 1.3 });
      var urea = A.scatter(34, Q.w, Q.h, rbc, Q.h * .045, 17, cap + Q.h * .045, Q.h - Q.h * .045 - 3);
      if (urea.length < 34) console.error('dialysis: only ' + urea.length + ' of 34 urea found room in the blood window');
      return (WB = { key: key, rbc: rbc, urea: urea });
    }
    /* one tube of membrane, cut open: blood inside, dialysis fluid outside, urea crossing the membrane through its pores */
    function fibre(c, Q, tt) {
      var y0 = Q.y + Q.h * .34, y1 = Q.y + Q.h * .74, PX = [];
      for (var px0 = Q.x + 10; px0 < Q.x + Q.w; px0 += 22) PX.push(px0 + 2.5);
      /* the film's own membrane and channels (js/ex-art.js): the fluid outside, the blood inside, the two meeting in each pore */
      A.channel(c, Q.x, Q.x + Q.w, Q.y, y0, '#22587A', '#184058'); A.channel(c, Q.x, Q.x + Q.w, y1, Q.y + Q.h, '#22587A', '#184058');
      A.channel(c, Q.x, Q.x + Q.w, y0, y1, '#6A2638', '#4C1A2A');
      A.poreMembrane(c, Q.x, Q.x + Q.w, y0 - 3.5, y0 + 3.5, PX, 5, '#1E4E6A', '#5A2030'); A.poreMembrane(c, Q.x, Q.x + Q.w, y1 - 3.5, y1 + 3.5, PX, 5, '#5A2030', '#1E4E6A');
      var r = (y1 - y0) * .24;
      [.16, .5, .84].forEach(function (fx, i) { P.rbc(c, Q.x + Q.w * fx, (y0 + y1) / 2 + (i % 2 ? r * .5 : -r * .5), r, 1, i, i % 2 === 0); });
      [[.3, .38], [.66, .62], [.42, .68], [.9, .4]].forEach(function (u) { P.urea(c, Q.x + Q.w * u[0], y0 + (y1 - y0) * u[1], 5, 1); });
      /* two urea leave through pores, out into the fluid, again and again */
      [[.27, 0], [.72, .5]].forEach(function (u, i) { var k = ((tt * .3 + u[1]) % 1), px = Q.x + 10 + 2.5 + 22 * Math.round((Q.w * u[0] - 12.5) / 22); P.urea(c, px, lerp(y1 - 10, y1 + Q.h * .18, ease(k)), 5, Math.min(1, k * 8, (1 - k) * 5)); });
      [[.12, .14], [.55, .12], [.8, .88], [.35, .9]].forEach(function (u) { P.urea(c, Q.x + Q.w * u[0], Q.y + Q.h * u[1], 5, .9); });
      c.save(); c.font = '600 12px Inter, sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#F2F6FA'; c.textAlign = 'left';
      c.fillText('dialysis fluid', Q.x + 8, Q.y + Q.h * .2); c.fillText('blood', Q.x + 8, (y0 + y1) / 2); c.restore();
    }
    function card(c) { c.save(); D.rr(c, 10, 54, W - 20, H - 108, 12); c.fillStyle = '#FFFFFF'; c.fill(); c.restore(); }
    function FIB() { return { x: W * .4, y: H * .47, w: W * .56, h: H * .26 }; }
    function caption(c, x, y, text, size) {
      c.save(); c.font = '600 ' + size + 'px Inter, sans-serif'; c.textBaseline = 'top'; var tw = c.measureText(text).width;
      c.fillStyle = 'rgba(12,20,30,.76)'; c.fillRect(x, y, tw + 12, size + 8); c.fillStyle = '#F2F6FA'; c.fillText(text, x + 6, y + 4); c.restore();
    }
    function transplant(c) {
      /* the patient's own, failed kidneys and their ureters: faint flat shapes, the ureters (each with its pelvis) in the tissue colour
         (drawn see-through, the ureters' layer had shown each yellow pelvis inside its kidney) */
      BT.draw(c, [['base', .9]]); BT.paint(c, 'kidneys', '150,92,70', .34); BT.paint(c, 'ureters', A.TISSUE, .34);
      BT.draw(c, [['renal', .3], ['renalV', .3], ['bladder', .95], ['urethra', .9]]); BT.paint(c, 'urethra', A.TISSUE, .85);
      var tube = function (pts, col, w) {
        c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(function (p, i) { var q = BT.to(p); c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); });
        c.strokeStyle = 'rgba(10,18,28,.55)'; c.lineWidth = w * BT.k + 1.6; c.stroke(); c.strokeStyle = col; c.lineWidth = w * BT.k; c.stroke(); c.restore();
      };
      /* its blood supply (audits 4 and 5): its renal vein joins the external iliac vein (drawn: the model's veins end at the common
         iliac vein), medial to the artery, passing behind the artery as in the operation; its renal artery joins the iliac artery */
      tube([[395, 862], [388, 890], [382, 925], [377, 965]], '#4F74C8', 6.2);
      tube([[322, 897], [352, 911], [382, 921]], '#4F74C8', 5.2);
      BT.draw(c, [['bigart', .8], ['vc', .8]]);
      var a = BT.to([KID.src[0] + KID.d[0], KID.src[1] + KID.d[1]]), b = BT.to([KID.src[2] + KID.d[0], KID.src[3] + KID.d[1]]);
      c.save(); c.beginPath(); c.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); c.clip();
      c.translate(KID.d[0] * BT.k, KID.d[1] * BT.k); BT.draw(c, [['kidneys', 1]]); c.restore();
      tube([[322, 886], [344, 891], [361, 898]], '#D8473E', 5.2);
      /* its ureter, from its hilum to the bladder, in front of the iliac vessels */
      var h = BT.to([352 + KID.d[0], 700 + KID.d[1]]), m = BT.to([372, 950]), e = BT.to([428, 962]);
      c.save(); c.lineCap = 'round'; c.beginPath(); c.moveTo(h[0], h[1]); c.quadraticCurveTo(m[0], m[1], e[0], e[1]);
      c.strokeStyle = 'rgba(10,18,28,.55)'; c.lineWidth = 6.4 * BT.k + 1.6; c.stroke(); c.strokeStyle = 'rgb(' + A.TISSUE + ')'; c.lineWidth = 6.4 * BT.k; c.stroke(); c.restore();
      c.save(); c.strokeStyle = 'rgba(255,214,120,.82)'; c.lineWidth = 2.4; c.beginPath();
      c.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) * .62, (b[1] - a[1]) * .6, 0, 0, TAU); c.stroke(); c.restore();
    }
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { W = a ? Math.max(460, Math.round(H * a)) : 560; scene.W = W; BT = A.Body(WINT, W, H); },
      draw: function (c) {
        sc(c, W, H, '#16283A', '#0E1D2E', function () {
          if (cur === 'transplant') { transplant(c); return; }
          card(c);
          if (!art.ok) return;
          var s = Math.min((W - 40) / art.w, (H - 120) / art.h); L0 = { x: (W - art.w * s) / 2, y: (H - art.h * s) / 2, s: s };
          art.draw(c, L0.x, L0.y, s, 1);
          /* a lit part is lit steadily: a highlight that pulses for ever draws the eye from what moves (docs/PICTURE-STANDARD.md, H) */
          var pulse = .68;
          if (cur === 'machine') { art.dim(c, L0.x, L0.y, s, DIAL.blood, .45, '255,255,255'); art.part(c, L0.x, L0.y, s, DIAL.blood, '230,40,30', pulse); }
          if (cur === 'membrane' || cur === 'why') {
            art.dim(c, L0.x, L0.y, s, DIAL.dialyser, .5, '255,255,255');
            if (cur === 'membrane') art.part(c, L0.x, L0.y, s, DIAL.dialyser, '245,166,35', pulse);
          }
          var pin = [L0.x + 202 * s, L0.y + 60 * s];
          if (cur === 'membrane' && filt.ok) {
            /* the dialyser, magnified, on the left of the picture */
            var F = { x: 22, y: 66, w: W * .3, h: H - 132 }, fs = Math.min((F.w - 20) / filt.w, (F.h - 44) / filt.h);
            A.callout(c, pin, F);
            A.panel(c, F, function () {
              c.fillStyle = '#FFFFFF'; c.fillRect(F.x, F.y, F.w, F.h);
              filt.draw(c, F.x + (F.w - filt.w * fs) / 2, F.y + 36 + (F.h - 44 - filt.h * fs) / 2, fs, 1);
              caption(c, F.x + 6, F.y + 6, 'the dialyser, magnified', 13);
            });
            /* and inside it: one of its tubes of membrane, cut open, joined to the dialyser by a dashed line */
            var Q2 = FIB();
            A.callout(c, [F.x + F.w * .62, F.y + F.h * .5], Q2);
            A.panel(c, Q2, function () { fibre(c, Q2, t); });
          }
          if (cur === 'why') {
            /* the patient's blood, magnified: the kidneys no longer excrete urea, so it builds up */
            var Q = { x: 22, y: H * .52, w: W * .42, h: H * .3 };
            A.panel(c, Q, function () {
              D.plasma(c, Q.x, Q.y, Q.w, Q.h);
              var Lb = bloodLayout(Q), flow = (t * 22) % Q.w;
              Lb.rbc.forEach(function (q, i) { P.rbc(c, Q.x + ((q.x + flow) % Q.w), Q.y + q.y, q.r, 1, q.rot, i % 2 === 0); });
              Lb.urea.forEach(function (u) { P.urea(c, Q.x + ((u[0] + flow) % Q.w), Q.y + u[1], Q.h * .045, 1); });
              /* its name in two lines: in one it ran past the window's edge (5 Dec 2026) */
              caption(c, Q.x + 6, Q.y + 6, 'the patient’s blood:', 12); caption(c, Q.x + 6, Q.y + 28, 'its urea concentration rises', 12);
            });
          }
        });
      },
      labels: function () {
        if (cur === 'transplant') {
          /* the last name ends where the drawn ureter meets the bladder */
          var k0 = BT.to([338, 700]), k1 = BT.to([338 + KID.d[0], 712 + KID.d[1]]), jn = BT.to([428, 962]);
          return [{ id: 'ok', text: 'own kidneys: failed, left in place', x: k0[0], y: k0[1], side: 'T' },
                  { id: 'dk', text: 'a donor kidney, low in the abdomen', x: k1[0], y: k1[1], side: 'B' },
                  { id: 'bl', text: 'its ureter joins the bladder', x: jn[0], y: jn[1], side: 'B' }];
        }
        if (L0.s == null) return [];
        function lab(id, text, x, y, side) { return { id: id, text: text, x: L0.x + x * L0.s, y: L0.y + y * L0.s, side: side }; }
        /* "blood from the arm" ends on the arm's tube (200, 214), not on the thigh below it (audit 4) */
        if (cur === 'machine') return [lab('m', 'dialysis machine', 60, 200, 'B'), lab('b', 'the blood: out of the arm and back', 200, 214, 'B'), lab('f', 'dialyser', 202, 60, 'T')];
        if (cur === 'membrane') { var Q2 = FIB(); return [lab('f', 'dialyser: the membrane is inside', 202, 60, 'T'), { id: 'pm', text: 'partially permeable membrane', x: Q2.x + Q2.w * .45, y: Q2.y + Q2.h * .74 + 3, side: 'B' }]; }
        if (cur === 'why') return [lab('f', 'dialyser', 202, 60, 'T'), lab('a', 'blood from the arm', 200, 214, 'B')];
        return [lab('m', 'dialysis machine', 60, 200, 'B'), lab('f', 'dialyser (the membrane is inside)', 202, 60, 'T'), lab('a', 'blood from the arm', 200, 214, 'B')];
      }
    };
    var V = RV({ scene: scene, fill: true, aria: 'A patient attached to a dialysis machine; the blood’s way through the dialyser; the dialyser magnified; and a kidney transplant on a real body.', barLabel: 'Choose what to show', liveNames: false,
      key: { all: [['ureaD', 'urea'], ['rbcD', 'red blood cell']], sets: [['urea', 'red blood cell']], now: function () { return cur === 'why' || cur === 'membrane' ? ['urea', 'red blood cell'] : []; } },
      buttons: [['why', 'Why'], ['machine', 'The machine'], ['membrane', 'The membrane'], ['transplant', 'A transplant']],
      onButton: function (id) { cur = id; ctx.pick(id, { stay: true }); sync(); } });
    SA.on(function () { if (V) { V.names(); V.paint(); } });
    if (A.onBody) A.onBody(function () { if (V && cur === 'transplant') { V.names(); V.paint(); } });
    function sync() { pressAll(V, ['why', 'machine', 'membrane', 'transplant'], cur); V.names(); V.paint(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'A patient attached to a dialysis machine',
      credit: SERVIER + ' ' + BODY_CREDIT.replace('The hepatic portal vein and the hepatic vein are drawn for this lab (the model has none).', 'The donor kidney is the model’s own kidney, moved; its ureter and vessels, and the external iliac vein, are drawn for this lab.'),
      focus: function (part) { cur = part || null; sync(); } };
  });
})(window);
