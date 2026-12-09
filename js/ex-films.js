/* ============================================================
   ex-films.js — the Excretion Lab's eight step animations (ExFilm, js/ex-stage.js).

   Each step's words are in parts with their level (the Inheritance Lab's rule): IGCSE lines first; 'old' lines are the 0610
   syllabus until 2022 (dialysis); an IB line names its statement of the IB Biology guide (2025); Beyond lines are in neither.
   True at every frame (docs/prompts/excretion-lab.md, Lab: decisions):
   - urea is formed in the liver, never in the kidneys; it is transported dissolved in the plasma (the exam's answer: some urea also
     enters the red blood cells, which the films do not draw);
   - on the body, everything moves inside the model's own vessels and tubes (routes traced by tools/trace-routes.py);
   - undigested food stays inside the gut: it never enters a cell, and it is egested, not excreted;
   - deamination: the amino group leaves as ammonia; two ammonia and one carbon dioxide make one urea and one water;
   - filtration: the pressure forces water and small molecules into the capsule; blood cells and proteins stay in the blood;
   - reabsorption: all of the glucose, most of the water, some of the ions; about two fifths of the urea diffuses back;
   - the renal vein carries about a tenth less urea than the renal artery (the kidney clears that share in one pass);
   - a particle turns only where it meets something drawn (memory particles-turn-only-at-hits): in a flowing liquid it is
     carried with the liquid, and in the dialyser it moves straight and bounces off the walls and the membrane.
   The counts are the film's own and are written on the picture: of a few of each particle, the drawn shares are true.
   ============================================================ */
(function (global) {
  'use strict';
  var L = global.CircLearn, K = global.WKit, D = global.ExDraw, A = global.ExArt, Film = global.ExFilm, P = global.ExParts;
  if (!L || !K || !D || !A || !Film || !P || !global.ExKidney) return;
  var seg = D.seg, ease = D.ease, lerp = D.lerp, clamp = D.clamp, TAU = D.TAU;
  var BODY = 'Body: BodyParts3D, The Database Center for Life Science, CC BY-SA 2.1 JP, rendered for this lab. The hepatic portal vein and the hepatic vein are drawn for this lab. Molecules are drawn far larger than they are.';

  function screen(c, W, H, top, bottom, f) { OCC = []; D.frame(c, 0, 0, W, H, 16, function () { D.ground(c, 0, 0, W, H, top || '#11283C', bottom || '#0A1826'); f(); }); }
  /* particles on routes keep apart: where routes cross or a route passes one place twice (the heart: in from the body, out to the
     lungs, in from the lungs, out to the body), a particle near one already drawn in this frame drops back along its own route by as
     much as it is too near: it never leaves its vessel, never lies on another, and slows then catches up smoothly, since the drop is a
     continuous function of the distance (audit 5; the motion probe of 5 Dec 2026 found that a search for a free place snapped) */
  var OCC = [], APART = 13;
  function clear(B, rt, k) {
    var p = B.to(rt.at(k)), d = 1e9;
    for (var j = 0; j < OCC.length; j++) d = Math.min(d, Math.hypot(p[0] - OCC[j][0], p[1] - OCC[j][1]));
    if (d < APART) { k = Math.max(0, k - (APART - d) * 1.2 / (B.k * rt.len)); p = B.to(rt.at(k)); }
    OCC.push(p); return p;
  }
  /* fades (docs/PICTURE-STANDARD.md, H; 5 Dec 2026): what comes in fades in and what goes out fades out, in about half a second,
     never in one frame; a step's content fades in at the step's start and out AFTER its end, so each step's still shows it whole */
  function fin(t, t0, d) { return ease(seg(t, t0, t0 + (d || .5))); }
  function span(t, t0, t1, d) { return fin(t, t0, d) * (1 - ease(seg(t, t1, t1 + (d || .5)))); }
  /* a story clock (seek/to) and an ambient clock that runs on while a step waits: the blood never stops */
  function clocks(o) { o.st = 0; o.amb = 0; if (!o.seek) o.seek = function (t) { o.st = t; o.amb = t; }; if (!o.to) o.to = function (t) { o.amb += Math.max(0, t - o.st); o.st = t; }; if (!o.idle) o.idle = function (dt) { o.amb += dt; }; return o; }
  /* since: the moment a flow starts. It then comes out of its source: a front runs along the whole route in 2.5 s (far faster than
     the particles, so the step's still shows the whole flow) and each particle fades in as the front reaches it (the animator's review,
     5 Dec 2026: flows had faded in along their whole route at once, so urea seemed to appear in the heart, or to come from the carbon
     dioxide beside it) */
  /* The front runs on the STORY clock (st, the film's own time), the particles on the ambient one (amb, which runs on while a step
     waits): a pupil who reads for a while before pressing Next had seen the whole flow appear at once, the ambient clock having run
     on past `since` (the educator's review, 5 Dec 2026) */
  /* slow: [from, factor]: from that fraction of the route on, the blood moves `factor` times slower (it slows as it enters a kidney's
     smaller vessels), so more of the particles are seen arriving there (the educator's review, 5 Dec 2026: at the end of film 1's
     step 3 most urea had been in the heart and lungs, none in a kidney) */
  function along(c, B, rt, amb, n, speed, draw, a0, a1, since, st, slow) {
    var front = since == null ? 2 : ((st == null ? amb : st) - since) / 2.5, T = slow ? slow[0] + (1 - slow[0]) * slow[1] : 1;
    for (var i = 0; i < n; i++) {
      var u = ((amb * speed / (rt.len * T) + i / n) % 1); if (u > front) continue;
      var tau = u * T, f = !slow || tau < slow[0] ? tau : slow[0] + (tau - slow[0]) / slow[1];
      var k = lerp(a0 || 0, a1 == null ? 1 : a1, f), p = clear(B, rt, k), al = Math.min(1, Math.min(u, 1 - u) * 10, (front - u) * 8);
      draw(c, p[0], p[1], al, i, k);
    }
  }
  function nm(B, id, text, q, side) { var p = B.to(q); return { id: id, text: text, x: p[0], y: p[1], side: side }; }
  var nm0 = nm;
  var TISSUE = A.TISSUE;   /* an empty tube's wall, a pale pink: never urine's straw (js/ex-art.js) */
  function drop(c, x, y, s, a) { if (a <= .01) return; c.save(); c.globalAlpha *= a; c.fillStyle = '#E9D46A'; c.strokeStyle = '#8A6A12'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, s * .8, s, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }

  /* =============================================================== 1. Excreted or egested? (station `excreted`) */
  /* One waste product at a time, each from where it forms to where it leaves (Daniel, 5 Dec 2026, the lab live that day: "the first
     time they're going to see this term, urea. And you don't even introduce what urea is ... where is urea being produced?"; "You
     don't even see the lungs breathing"). Before, step 1 started both wastes at once, in two places, and the lungs stood still.
     Since 9 Dec 2026 (Daniel, of the live film: "you still highlight too much the other organs ... Urea forms in the liver, then only
     the liver should be visible"; "the green veins at the top of the liver ... Remove them"; "you immediately see all of the urea
     appearing in the body. It should be little by little ... via the vena cava"; "to the right of the human being ... see the
     pathway of the urea"; "when the lungs ... are compressing, that's when the air should leave"; "put below the respiring cell the
     equation for respiration"; "when I click egestion is not excretion, the large intestine is not highlighted"):
       0  carbon dioxide forms in a respiring cell (the window, with the symbol equation of aerobic respiration under the cell) and
          enters the blood of the arm's vein
       1  the blood carries it to the lungs, each vessel lit as it passes; the lungs fill and empty, and carbon dioxide leaves only
          as they empty (A.puff), "breathing in" and "breathing out" said beside the trachea
       2  the liver alone is lit; in its window amino acids enter a liver cell, lose their amino groups, two amino groups form one
          urea, and the urea diffuses through the capillary wall into the plasma
       3  the urea leaves the liver little by little: the hepatic vein, the vena cava, the right side of the heart, the pulmonary
          artery, the lungs, the pulmonary vein, the left side of the heart, the aorta, the renal arteries, the kidneys; each lit as
          the urea reaches it and kept a little lit after, so the whole way is seen; then urine runs down both ureters to the bladder
       4  undigested food passes along the large intestine, lit, to the rectum and the anus: egestion; the lungs and the kidneys are
          named, to compare
     Beside the body (on a phone, under it) the way each waste takes, as a list of the structures it passes, the one it is in now
     lit (Daniel: "a good opportunity to recap on structures that the students should know"). Every organ is faint unless its step
     names it. One substance, one story: each is drawn only in its own steps. */
  L.add('exfilm', Film({
    title: 'Excreted or egested?',
    aria: 'A real body, every organ faint but the one each step is about, and beside it the way each waste product takes. First, carbon dioxide: it forms in a respiring cell (the equation of aerobic respiration is shown under the cell); the blood carries it through a vein, the vena cava, the right side of the heart and the pulmonary artery to the lungs; the lungs fill and empty, and it leaves in expired air as they empty. Then urea: in a liver cell, amino acids lose their amino groups, which form urea, and the urea enters the blood; the blood carries it little by little through the hepatic vein, the vena cava, the heart, the lungs, the heart again, the aorta and the renal arteries to the kidneys, and it leaves in urine down the ureters to the bladder. Last, undigested food passes along the large intestine to the rectum and leaves through the anus: egestion, not excretion.',
    credit: BODY,
    keyLeft: true,
    key: [['mito', 'mitochondrion', [0]], ['co2d', 'carbon dioxide', [0, 1]], ['amino', 'amino acid', [2]], ['ammonia', 'amino group, removed', [2]], ['deam', 'the rest of an amino acid', [2]], ['ureaD', 'urea', [2, 3]], ['urineL', 'urine', [3]], ['foodF', 'undigested food', [4]]],
    M: [0, 8, 19, 27, 41, 49],
    steps: [
      { t: 0, h: 'Carbon dioxide forms in cells', p: [['ig', 'Cells release energy by **aerobic respiration**. Aerobic respiration forms **carbon dioxide**, a waste product of metabolism. The carbon dioxide diffuses out of the cell and into the blood.', 'card']] },
      { t: 8, h: 'Carbon dioxide leaves through the lungs', p: [['ig', 'The blood carries the **carbon dioxide** to the **lungs**. The carbon dioxide diffuses from the blood into the air in the alveoli, and leaves the body in **expired air**: carbon dioxide is **excreted** through the lungs.', 'card']] },
      { t: 19, h: 'Urea forms in the liver', p: [['ig', '**Urea** is a waste product that contains nitrogen. Urea is formed in the **liver** from excess amino acids. Urea is **toxic**: at a high concentration it harms cells. So the body must excrete urea.', 'card']] },
      { t: 27, h: 'Urea leaves through the kidneys', p: [['ig', 'The urea diffuses out of the liver cells into the blood, and the blood carries the **urea** to the **kidneys**. The kidneys **excrete** urea and excess water and ions, in **urine**.', 'card']] },
      { t: 41, h: 'Egestion is not excretion', p: [['ig', 'Undigested food is removed from the body as **faeces**, through the **anus**: **egestion**. It was never inside a body cell, so it is not a waste product of metabolism.', 'card'], ['bey', 'Faeces also carry excretory products, such as **bile pigments**, which the liver excretes in bile.']] }
    ],
    make: function () {
      /* the body stands in its own part of the picture (WB wide, 600 high); beside it on a wide screen, under it on a phone, the way */
      var W = 760, H = 600, WB = 560, ph = false, WIN = { x0: 190, y0: 130, w: 460, h: 1010 }, B = A.Body(WIN, WB, 600);
      var PC = { x: 10, y: 52, w: 214, h: 214 }, PL = { x: 10, y: 52, w: 214, h: 156 };   /* the two windows: the respiring cell, the liver cell */
      var LUNG = A.R.co2.marks.lung, BOFF = 10.5;   /* the breath's clock: inspiration starts at 10.5 s, as the carbon dioxide reaches the lungs; the step's still (19 s) is half-way through breathing out */
      /* the way each waste takes, the structures named as the syllabus names them; `at`: the structure for each part of its route */
      var WAY = {
        co2: { title: 'Carbon dioxide: its way out', items: ['a body cell', 'a vein', 'vena cava'].concat(A.HEART_R, ['pulmonary artery', 'lungs: alveoli', 'bronchus, trachea', 'expired air']),
          at: { vein: 1, 'vena cava': 2, heart: [4, 7], 'pulmonary artery': 8, alveolus: 9, bronchi: 10, trachea: 10, out: 11 } },
        urea: { title: 'Urea: its way to the kidneys', items: ['a liver cell', 'hepatic vein', 'vena cava'].concat(A.HEART_R, ['pulmonary artery', 'lungs', 'pulmonary vein'], A.HEART_L, ['aorta', 'renal artery', 'kidney', 'ureter', 'bladder']),
          at: { 'hepatic vein': 1, 'vena cava': 2, heart: [4, 7], 'pulmonary artery': 8, lungs: 9, 'pulmonary vein': 10, heart2: [12, 15], aorta: 16, 'renal artery': 17, kidney: 18 } },
        food: { title: 'Undigested food: its way out', items: ['small intestine', 'large intestine', 'rectum', 'anus'] }
      };
      /* the layer of the body lit for each part of a route, and the stretch of a long vessel the route takes (body pixels, top and bottom) */
      var LIT = { co2: { vein: 'tube:veinL', 'vena cava': 'vc', heart: 'heart', 'pulmonary artery': 'pulmA', alveolus: 'lungs' },
                  urea: { 'hepatic vein': 'tube:hepV', 'vena cava': 'vc', heart: 'heart', 'pulmonary artery': 'pulmA', lungs: 'lungs', 'pulmonary vein': 'pulmV', heart2: 'heart', aorta: 'bigart', 'renal artery': 'renal', kidney: 'kidneys' } };
      var CLIPS = { co2: { vc: [380, 525] }, urea: { vc: [470, 612], bigart: [300, 735] } };
      var partsAt = A.partsAt;
      function perUnit(c) { return (c.getTransform ? Math.abs(c.getTransform().a) : 1) / (global.devicePixelRatio || 1); }
      /* a chemical formula, its subscripts smaller and lower ('_' before them): the font's own subscript digits read as specks. Returns
         where the next words start */
      function formula(c, str, x, y, fs, col) {
        c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'middle';
        str.split(/(_\d+)/).forEach(function (q) {
          if (!q) return;
          var sub = q.charAt(0) === '_', tx = sub ? q.slice(1) : q, f = sub ? fs * .68 : fs;
          c.font = '600 ' + f.toFixed(1) + 'px Inter, sans-serif'; c.fillText(tx, x, y + (sub ? fs * .32 : 0)); x += c.measureText(tx).width + (sub ? 1 : 0);
        });
        return x;
      }
      /* a word beside the trachea, faded in and out with the breath */
      function breathWord(c, bt, a) {
        if (a <= .01) return;
        var b = A.breath(bt), out = b.out > 0, k = out ? b.out : b.into, al = a * D.clamp(Math.min(k * 6, (1 - k) * 6)), p = B.to([446, 262]);
        if (al <= .01) return;
        var fs = Math.max(11, 9.6 / (perUnit(c) || 1));
        c.save(); c.globalAlpha *= al; c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; var txt = out ? 'breathing out ↑' : 'breathing in ↓', w = c.measureText(txt).width;
        c.fillStyle = 'rgba(8,16,26,.82)'; D.rr(c, p[0], p[1] - fs * .8, w + fs * .8, fs * 1.6, fs * .3); c.fill();
        c.fillStyle = out ? '#BFE3FF' : '#E2E8F0'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, p[0] + fs * .4, p[1] + .5); c.restore();
      }
      var o = clocks({
        W: W, H: H,
        /* the body keeps its column's height; on a laptop the way stands at its right, 210 wide; on a phone it is a band under it */
        fit: function (a, Dw) {
          ph = !a;
          if (!ph) { W = Math.max(660, Math.round(600 * a)); WB = W - 210; H = 600; }
          else { W = 560; WB = 560; H = 600 + A.wayH(WAY.urea, Math.max(11, 9.6 * 560 / (Dw || 343)), 536); }
          this.W = W; this.H = H; B = A.Body(WIN, WB, 600);
        },
        draw: function (c, t) {
          var amb = this.amb, s = t < 8 ? 0 : t < 19 ? 1 : t < 27 ? 2 : t < 41 ? 3 : 4;
          screen(c, W, H, null, null, function () {
            /* ---- where each waste is, now */
            var kC = t < 3 ? 0 : t < 8 ? .42 * ease((t - 3) / 5) : t < 11 ? .42 + .58 * (t - 8) / 3 : 1;   /* carbon dioxide along its route to the alveolus (parts of LUNG) */
            var kU = D.clamp((t - 27.4) / 9);                                                       /* the urea, liver to kidney */
            var kF = D.clamp((t - 41.4) / 6.5);                                                     /* undigested food along the large intestine */
            var bt = amb - BOFF, br = span(t, 10.2, 19, .6), B0 = A.breath(bt);
            /* ---- how strongly each organ shows: faint unless its step names it; a step's change of light takes 0.6 s */
            var FA = .15;
            function lv(st, tt) {
              var L = { lungs: .22, heart: FA, liver: FA, kidneys: FA, bladder: FA, urethra: FA, ureters: FA, stomach: .1, gut: .1, colon: .1, bigart: .1, vc: .1, pulmA: .06, pulmV: .06, renal: .05 };
              if (st === 0) { L.heart = .35; }
              if (st === 1) { L.heart = .4; L.lungs = .4 + .45 * seg(tt, 10.4, 11.2); L.vc = .2; L.pulmA = .2; }
              if (st === 2) { L.liver = .95; }
              if (st === 3) { L.liver = lerp(.95, .4, seg(tt, 27.4, 29)); L.heart = .25; L.lungs = .25; L.ureters = lerp(FA, .9, seg(tt, 36.5, 37.4)); L.bladder = lerp(FA, .95, seg(tt, 38.2, 39)); L.urethra = .15; }
              if (st === 4) { L.colon = .95; L.gut = .3; L.lungs = .32; L.kidneys = .32; }
              return L;
            }
            var L1 = lv(s, t), L0 = s ? lv(s - 1, [0, 8, 19, 27, 41][s] - .01) : L1, kx = fin(t, [0, 8, 19, 27, 41][s], .6), L = {};
            Object.keys(L1).forEach(function (n) { L[n] = lerp(L0[n], L1[n], kx); });
            /* the parts of the route the waste is on, lit as it passes (steps 2 and 4) */
            var on = [], key = s === 1 ? 'co2' : s === 3 ? 'urea' : null;
            if (key === 'co2') on = partsAt(A.R.co2, kC * LUNG);
            if (key === 'urea') on = partsAt(A.R.urea2, kU * .9999);
            var tubeA = { veinL: s === 0 ? .8 * fin(t, 2.4, .6) : 0, hepV: 0 }, stretch = {};
            on.forEach(function (q) {
              var ly = LIT[key][q.nm]; if (!ly) return;
              var a = Math.max(q.now, .45 * q.done);
              if (/^tube:/.test(ly)) { var tn = ly.slice(5); tubeA[tn] = Math.max(tubeA[tn] || 0, .9 * a); return; }
              if (CLIPS[key][ly]) { stretch[ly] = Math.max(stretch[ly] || 0, a); return; }
              L[ly] = Math.max(L[ly], a * (ly === 'lungs' ? .85 : .95));
            });
            if (s === 1) tubeA.veinL = Math.max(tubeA.veinL, .8 * (1 - fin(t, 9, .6)));
            /* ---- the body */
            B.draw(c, [['base', 1]]);
            A.lungs(c, B, B0.v * br, L.lungs, Math.max(.12, .8 * span(t, 10.4, 19, .6)));
            B.draw(c, [['stomach', L.stomach], ['gut', L.gut], ['colon', L.colon], ['liver', L.liver], ['heart', L.heart], ['bigart', L.bigart], ['vc', L.vc], ['pulmA', L.pulmA], ['pulmV', L.pulmV], ['renal', L.renal], ['ureters', L.ureters]]);
            B.paint(c, 'ureters', TISSUE, .92 * L.ureters);
            B.draw(c, [['kidneys', L.kidneys], ['bladder', L.bladder], ['urethra', L.urethra]]); B.paint(c, 'urethra', TISSUE, .9 * L.urethra);
            Object.keys(stretch).forEach(function (ly) {
              var cl = CLIPS[key][ly], y0 = B.to([0, cl[0]])[1], y1 = B.to([0, cl[1]])[1];
              c.save(); c.beginPath(); c.rect(0, y0, WB, y1 - y0); c.clip(); B.draw(c, [[ly, .95 * stretch[ly]]]); c.restore();
            });
            /* the glow of what the step is about */
            on.forEach(function (q) { var ly = LIT[key][q.nm]; if (ly && !/^tube:/.test(ly) && q.now > .01) B.glow(c, ly, '255,236,200', .3 * q.now); });
            B.glow(c, 'lungs', '170,220,255', .16 * span(t, 10.4, 19, .6));
            B.glow(c, 'liver', '255,196,150', .24 * span(t, 19, 27.6, .6));
            B.glow(c, 'kidneys', '255,190,150', .2 * span(t, 36, 41, .6)); B.glow(c, 'ureters', '255,200,170', .22 * span(t, 36.5, 41, .6));
            B.glow(c, 'colon', '255,214,170', .26 * span(t, 41, 99, .6));
            B.tubes(c, tubeA.veinL, ['veinL']); B.tubes(c, tubeA.hepV, ['hepV']);
            /* ---- carbon dioxide on its way: the arm's vein, the heart, the lungs, then out with each breath out */
            var front = kC;
            if (span(t, 0, 19, .6) > .01 && front > 0) along(c, B, A.R.co2, amb, 9, 50, function (cc, x, y, al) { P.co2(cc, x, y, 6, al * (1 - fin(t, 19, .6))); }, 0, LUNG, t - 2.5 * front, t);
            if (t >= BOFF && t < 19.6) A.puff(c, B, P, bt, 6, 1 - fin(t, 19, .6), OCC);
            breathWord(c, bt, span(t, 10.6, 19, .6));
            /* ---- urea on its way, little by little: in the hepatic vein, the vena cava, the heart, the lungs, the heart, the aorta, both
               renal arteries, both kidneys; then urine down both ureters to the bladder, each drop with its urea */
            var fU = 1 - fin(t, 41, .6);
            function urine(cc, x, y, al) { drop(cc, x, y, 5.2, al * fU); P.urea(cc, x, y, 2.7, al * fU); }
            if (t >= 27.4 && fU > .01) {
              [A.R.urea, A.R.urea2].forEach(function (rt) { along(c, B, rt, amb, 9, 40, function (cc, x, y, al) { P.urea(cc, x, y, 7, al * fU); }, 0, 1, t - 2.5 * kU, t); });
              if (t >= 36.5) { var kR = D.clamp((t - 36.5) / 3); [A.R.urineOut, A.R.urineOut2].forEach(function (rt) { along(c, B, rt, amb, 4, 16, urine, 0, 1, t - 2.5 * kR, t); }); }
            }
            /* ---- undigested food along the large intestine to the anus */
            if (t >= 41.2) along(c, B, A.R.faeces, amb, 9, 20, function (cc, x, y, al, i) { P.food(cc, x, y, 6, al, i * .9); }, 0, 1, t - 2.5 * kF, t);
            if (L.colon > .5) B.draw(c, [['colon', .3 * (L.colon - .5) / .45]]);   /* its wall again, so the food is seen inside it */
            /* ---- the windows, over the particles on the body */
            /* ---- step 1: a window into a respiring cell of the arm, the symbol equation of aerobic respiration under it */
            if (t < 8.6) {
              var a0 = 1 - fin(t, 8); c.save(); c.globalAlpha = a0;
              A.callout(c, B.to([228, 520]), PC);
              A.panel(c, PC, function () {
                var hc = PC.h * .58, fs = Math.max(11, 9.6 / (perUnit(c) || 1));
                /* a body cell, beige with its nucleus, and its mitochondria, where aerobic respiration takes place: each carbon dioxide
                   appears at one and leaves the cell */
                A.bodyCell(c, PC.x, PC.y, PC.w, hc, [.21, .55], [[.31, .38, -.3], [.41, .63, .22], [.52, .5, -.12]]);
                for (var i = 0; i < 6; i++) { var k = ((amb * .35 + i / 6) % 1), x = PC.x + PC.w * (.3 + .1 * (i % 3)) + k * PC.w * .5, y = PC.y + hc * (.38 + .12 * ((i * 2) % 3)); P.co2(c, Math.min(x, PC.x + PC.w - 8), y, 4.6, Math.min(1, k * 6, (1 - k) * 4)); }
                /* the equation (Topic 12), its carbon dioxide in the carbon dioxide's own blue */
                var ey = PC.y + hc, eh = PC.h - hc; c.fillStyle = 'rgba(8,16,26,.9)'; c.fillRect(PC.x, ey, PC.w, eh);
                c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '600 ' + (fs * .92).toFixed(1) + 'px Inter, sans-serif'; c.fillStyle = '#CBD5E1';
                c.fillText('aerobic respiration:', PC.x + 8, ey + eh * .2);
                formula(c, 'C_6H_12O_6 + 6O_2', PC.x + 8, ey + eh * .52, fs, '#F2F6FA');
                var x3 = formula(c, '→ ', PC.x + 8, ey + eh * .82, fs, '#F2F6FA');
                x3 = formula(c, '6CO_2', x3, ey + eh * .82, fs, '#8FC8FF');
                formula(c, ' + 6H_2O', x3, ey + eh * .82, fs, '#F2F6FA');
              });
              c.restore();
            }
            /* ---- steps 3 and 4: a window into a liver cell. Two amino acids come in from the blood; each loses its amino group (the
               rest of it stays in the cell); the two amino groups join into one urea; the urea diffuses through a gap in the capillary
               wall into the plasma and is carried away. It stays open a moment into step 4, as the urea leaves */
            if (t >= 19 && t < 29) {
              var aw = span(t, 19, 28.4); c.save(); c.globalAlpha = aw;
              A.callout(c, B.to([330, 598]), PL);
              A.panel(c, PL, function () {
                A.liverCell(c, PL.x, PL.y, PL.w, PL.h, .34, [.84, .76]);
                var yb = PL.y + PL.h * .34, yPl = PL.y + PL.h * .17, gx = PL.x + PL.w * .55, sz = Math.max(5, PL.w * .026);
                var A1 = [PL.x + PL.w * .36, PL.y + PL.h * .66], A2 = [PL.x + PL.w * .7, PL.y + PL.h * .7];
                [[A1, PL.x + PL.w * .3, 19.4], [A2, PL.x + PL.w * .76, 19.9]].forEach(function (q, j) {
                  var dst = q[0], x0 = q[1], tin = q[2], come = ease(seg(t, tin, tin + 1.6)), cut = seg(t, 21.6 + j * .3, 22.4 + j * .3);
                  var px = lerp(x0, dst[0], come), py = lerp(yPl, dst[1], come), al = fin(t, tin - .2, .4);
                  /* the amino acid comes down through the wall; then its amino group leaves it, and the rest stays, grey */
                  P.amino(c, px, py, sz, al, cut > 0 ? null : -1.2, cut > .5);
                  var kx = dst[0] + Math.cos(-1.2) * sz * 1.05, ky = dst[1] + Math.sin(-1.2) * sz * 1.05, mid = [(A1[0] + A2[0]) / 2, (A1[1] + A2[1]) / 2 - sz * 2.4];
                  var go = ease(seg(t, 22.8, 23.9)), ka = cut > 0 ? 1 - seg(t, 23.9, 24.2) : 0;
                  if (ka > .01) P.knob(c, lerp(kx, mid[0], go) + (go > 0 ? 0 : (cut * sz * .8)), lerp(ky, mid[1], go), sz * .5, ka);
                });
                /* the two amino groups become one urea, which crosses the wall at a gap and flows on in the plasma: on the ambient clock,
                   again and again (out at the window's edge, in again where it crossed), so it goes on flowing while the step waits for
                   Next; on the story clock it had stood still in the plasma (tools/motion-quality.mjs, the hold), and the step's still
                   still shows it (tools/film-truth.mjs) */
                var mid2 = [(A1[0] + A2[0]) / 2, (A1[1] + A2[1]) / 2 - sz * 2.4], ua = seg(t, 23.9, 24.2), up = ease(seg(t, 24.4, 25.6));
                var fr = t < 25.6 ? 0 : Math.max(0, amb - 25.6) * .42, fl = fr % 1, fin2 = fr < 1 ? 1 : Math.min(1, fl * 8);
                var ux = lerp(lerp(mid2[0], gx, up), PL.x + PL.w - 10, fl), uy = lerp(mid2[1], yPl, up);
                if (ua > .01) P.urea(c, ux, uy, sz * 1.15, ua * fin2 * (1 - seg(fl, .8, 1)));
              });
              c.restore();
            }
            /* ---- the way, beside the body */
            var wa = span(t, 0, 19, .6), wb = span(t, 19, 41, .6), wc = span(t, 41, 99, .6);
            var cC = t < 3 ? 0 : s === 0 ? 1 : t < 11 ? A.wayCur(WAY.co2.at, partsAt(A.R.co2, kC * LUNG), 1) : B0.out > 0 ? (B0.out < .45 ? 10 : 11) : 9;
            var cU = s === 2 || t < 27.4 ? 0 : t >= 38.6 ? 20 : t >= 36.5 ? 19 : Math.max(1, A.wayCur(WAY.urea.at, partsAt(A.R.urea2, kU * .9999), 1));
            var cF = t < 41.6 ? 0 : kF < .82 ? 1 : kF < .95 ? 2 : 3;
            var box = ph ? { x0: 12, x1: W - 12, y0: 604, y1: H - 6 } : { x0: WB + 4, x1: W - 10, y0: 30, y1: H - 14 };
            [[WAY.co2, cC, wa], [WAY.urea, cU, wb], [WAY.food, cF, wc]].forEach(function (q) { A.way(c, { title: q[0].title, items: q[0].items, cur: q[1], a: q[2], box: box, rows: ph }); });
          });
        },
        labels: function (t) {
          /* on a phone the way stands under the body: a name from below would run its line through it, so it comes from the side */
          var out = [], nm = function (B, id, text, q, side) { return nm0(B, id, text, q, ph && side === 'B' ? (q[0] < 421 ? 'L' : 'R') : side); };
          if (t < 8) out.push({ id: 'cell', text: 'a respiring cell: carbon dioxide forms', x: PC.x + PC.w * .5, y: PC.y + 6, side: 'T' });
          if (t >= 8 && t < 19) { out.push(nm(B, 'lu', 'lungs', [296, 440], 'T')); out.push(nm(B, 'ea', 'expired air', [426, 176], 'T')); }
          if (t >= 19 && t < 28.4) out.push({ id: 'lcell', text: 'a liver cell: urea forms', x: PL.x + PL.w * .5, y: PL.y + 6, side: 'T' });
          if (t >= 19 && t < 27) out.push(nm(B, 'li', 'liver', [352, 632], 'B'));   /* from below: from the top its line ran over the liver cell's window */
          if (t >= 27 && t < 41) { out.push(nm(B, 'ki', 'kidneys', [496, 705], 'B')); out.push(nm(B, 'bl', 'bladder', [440, 985], 'B')); }
          /* the last still names the large intestine and every way out, to compare excretion with egestion */
          if (t >= 41) { out.push(nm(B, 'lu4', 'lungs: excretion', [296, 440], 'T')); out.push(nm(B, 'li4', 'large intestine', [445, 718], 'T')); out.push(nm(B, 'ki4', 'kidneys: excretion', [496, 705], 'B')); out.push(nm(B, 'an', 'anus: egestion', [405, 1046], 'B')); }
          return out;
        },
        keyNow: function (t) { return t < 8 ? ['mito', 'co2d'] : t < 19 ? ['co2d'] : t < 27 ? ['amino', 'ammonia', 'deam', 'ureaD'] : t < 41 ? ['ureaD', 'urineL'] : ['foodF']; }
      });
      return o;
    }
  }));

  /* =============================================================== 2. Amino acids in the liver (station `liver`) */
  /* The film DRAWS ONE DIAGRAM (Daniel, 6 Dec 2026, of a figure made for his summary: "in the lab, you could generate this diagram ...
     as the animation ... what ends up appearing on the left is this summary ... it's way more clear than just having each of the
     steps shown to the student one by one ... You can still have the text on the right, but then end up with this nice diagram").
     Until then the film counted 13 amino acids in a liver-cell window beside the body (13 → 5 + 8 → 4 urea); its stills, used as a
     figure of the summary, could not be read ("I do get the images and I don't ... understand what is going on").
       The picture: a band of BLOOD above ONE LIVER CELL. Each step adds its part and its numbered title, and nothing drawn leaves:
         0  amino acids arrive in the blood; seven enter the cell
         1  ASSIMILATION: five are joined into a protein, which enters the blood plasma
         2  DEAMINATION: the other two are excess: the amino group of each is removed; the rest of each stays in the cell
         3  UREA FORMS: the two amino groups become one urea (two nitrogen atoms in each urea molecule)
         4  UREA ENTERS THE BLOOD
       What has moved on leaves a PALE copy where it stood, so the picture always shows every stage and yet no particle is drawn twice
       at full strength (the pale copies are drawn on a canvas of their own: tools/film-truth.mjs counts only what is there now). At
       the end the pale copies come to full strength: the whole diagram, the same picture as the summary's figure.
       Its words on the picture are the six titles only (kept at least 7 pt tall on any screen) and, where the screen has room, a few
       words on the arrows; every particle is named in the key. */
  var LIVER_N = 7, LIVER_JOIN = 5;
  L.add('liverfilm', Film({
    title: 'Amino acids in the liver',
    aria: 'One diagram is drawn step by step: a band of blood above one liver cell. Amino acids arrive in the blood and enter the liver cell. Assimilation: five amino acids are joined to make a protein, which enters the blood plasma. Deamination: the other two are excess, and the nitrogen-containing part of each, its amino group, is removed. The two amino groups form one urea. The urea enters the blood, which carries it to the kidneys. At the end the whole diagram stays. With IB and beyond the syllabus shown, a window shows one amino acid as its atoms: its amine group leaves as ammonia, and two ammonia molecules and one carbon dioxide molecule make one urea molecule and one water molecule.',
    credit: 'Drawn for this lab. Only a few amino acids are drawn; a liver cell is far larger than they are.',
    key: [['amino', 'amino acid (pink: the amino group)', [0, 1, 2, 3, 4]], ['protein', 'protein', [1, 2, 3, 4]], ['ammonia', 'amino group, removed (ammonia)', [2, 3]], ['deam', 'the rest of an amino acid', [2, 3, 4]], ['ureaD', 'urea', [3, 4]]],
    M: [0, 7, 14, 21, 27, 33],
    steps: [
      { t: 0, h: 'Amino acids reach the liver', p: [['ig', 'The **amino acids** from digested protein are **absorbed** in the **small intestine**, and the **hepatic portal vein** carries them to the **liver**.', 'card']] },
      { t: 7, h: 'Assimilation', p: [['ig', 'In a liver cell, some amino acids are joined to make a **protein**, such as **fibrinogen**, which enters the **blood plasma**: this is **assimilation**.']] },
      { t: 14, h: 'Deamination', p: [['ig', 'The other amino acids are **excess**. From each one the **nitrogen-containing part**, the **amino group**, is removed: **deamination**.'], ['ib', 'The picture shows one amino acid as its atoms: an **alpha carbon** atom with an **amine group** (–NH₂), a **carboxyl group** (–COOH), an **R-group** and a **hydrogen** atom attached (IB B1.2.1). IB names this group the amine group; the 0610 mark schemes name it the amino group. It is the same group.'], ['bey', 'Deamination in outline: two hydrogen atoms are removed (a coenzyme, NAD, accepts them), then a **water** molecule reacts. The oxygen atom of the water stays on the rest of the molecule, a **keto acid**. The two hydrogen atoms of the water leave with the nitrogen as **ammonia**, NH₃, which is toxic. The cell **respires** the keto acid, releasing energy and carbon dioxide, or converts it to **glucose** or **fat**.']] },
      { t: 21, h: 'The amino groups become urea', p: [['ig', 'The liver cell converts the **nitrogen-containing parts** to **urea**.'], ['bey', 'Overall, two **ammonia** molecules and one **carbon dioxide** molecule make one **urea** molecule, CO(NH₂)₂, and one **water** molecule. This happens in a cycle of reactions, the **urea cycle**, and each reaction has its own enzyme.']] },
      { t: 27, h: 'Urea enters the blood', p: [['ig', '**Urea** diffuses out of the liver cell into the **blood plasma**. The plasma carries the urea to the **kidneys**.']] }
    ],
    make: function () {
      var W = 600, H = 470, SB = 8.6, SP = 21;                                   /* a bead's size; the protein's */
      var COLD = { blood: '#F7D3CE', bloodE: '#C4473D', cell: '#FCEEDC', cellE: '#A9743A', ink: '#1F2A36', acc: '#93381F', nuc: '#C9B3D9', nucE: '#6B4C82' };
      /* the stations of the diagram, in its own box (600 x 470): where the amino acids wait in the blood, stand in the cell, join, and so on */
      var WP = [[204, 30], [228, 54], [252, 36], [276, 60], [300, 40], [216, 70], [264, 72]], BS = [[326, 34], [356, 62], [384, 38]];
      var CL = [[60, 170], [98, 190], [134, 166], [72, 218], [114, 230], [152, 208], [170, 176]];
      var CHC = [352, 200], FOLD = P.fold(LIVER_JOIN, 5), CH = FOLD.map(function (f) { return [CHC[0] + f[0] * SP * .5, CHC[1] + f[1] * SP * .5]; });
      var PBL = [482, 46], EX = [[62, 332], [98, 342]], MID = [[240, 332], [258, 344]], KN = [[254, 326], [274, 340]], RS = [[256, 390], [288, 396]], UR = [416, 336], UBL = [578, 40];
      var AR0 = [[258, 92], [258, 140]], AR1 = [[192, 200], [298, 200]], AR2 = [[398, 180], [482, 176], [482, 96]], AR3 = [[124, 337], [226, 337]], AR4 = [[296, 337], [396, 337]], AR5 = [[432, 330], [582, 310], [578, 96]];
      function qpt(Q, k) { if (Q.length === 2) return [lerp(Q[0][0], Q[1][0], k), lerp(Q[0][1], Q[1][1], k)]; var u = 1 - k; return [u * u * Q[0][0] + 2 * u * k * Q[1][0] + k * k * Q[2][0], u * u * Q[0][1] + 2 * u * k * Q[1][1] + k * k * Q[2][1]]; }
      function mix2(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
      /* where excess amino acid j (0, 1) stands at time t: in the cell's group, then at its own station, then at the arrow's end */
      function excessAt(j, t) { var kd = ease(seg(t, 14.8 + j * .3, 16.4 + j * .3)), ka = ease(seg(t, 17.2 + j * .2, 18.9 + j * .2)); return ka > 0 ? mix2(EX[j], MID[j], ka) : mix2(CL[LIVER_JOIN + j], EX[j], kd); }
      /* THE MOLECULES (Daniel, 5 Dec 2026, night: "show actually the molecule ... the amino group, the radical ... the carboxyl ... and
         then you show actually carbon dioxide appearing, binding to the amino group, and then forming urea and water ... showing 2
         dots, 1 dot green, and then the pink dot ... doesn't really help understand that is part of the molecule. It feels like
         something attached"). In steps 3 and 4, while the IB-and-beyond switch is on (js/extras.js: html.no-extras when it is off), a
         window stands at the right of the cell, joined by a line to one of the excess amino acids:
           step 3  that amino acid as its atoms, drawn as the IB guide asks (B1.2.1): the alpha carbon with the amine group (pink:
                   the bead's pink knob), the carboxyl group, the R-group (green: the bead) and a hydrogen atom. Then deamination in
                   outline, as glutamate dehydrogenase does it: two hydrogen atoms leave (the alpha carbon's and one of the amine
                   group's), a water molecule arrives, its oxygen stays on the alpha carbon (a keto acid) and its two hydrogens leave
                   with the nitrogen as ammonia, NH3
           step 4  that ammonia, a second one and one carbon dioxide: each nitrogen bonds to the carbon, and one oxygen leaves with a
                   hydrogen from each ammonia as water. What is left is urea, CO(NH2)2
         Every atom drawn is kept from the start of a stage to its end: none appears and none is lost. The cell's own counts (8 amino
         groups, 4 urea) stay in the liver-cell window; nothing here is drawn with a particle of js/ex-parts.js, so no count changes.
         The times fit the film's: stage A is whole by 20 s and stage B by 24.6 s, so each step's still shows its end. */
      var EXT = '#B388FF', NPINK = '#F472B6', NEDGE = '#8A1E58';
      var ATOM = { C: ['#3A4757', '#0F1720', '#F1F5F9'], N: [NPINK, NEDGE, '#3A0A24'], O: ['#FF7468', '#8A1F1A', '#3A0A08'], H: ['#FFFFFF', '#64748B', '#1E293B'], R: ['#6FD08C', '#185C2C', '#0B2A14'] };
      function extrasOn() { return !document.documentElement.classList.contains('no-extras'); }
      /* the window stands at the right of the cell, over the part of the diagram that steps 3 and 4 do not use */
      function PMof() { var DX = (W - 600) / 2, w = 166; return { x: DX + 422, y: 102, w: w, h: w * 1.16 }; }
      function mix(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
      function molecules(c, t) {
        var al = span(t, 14.3, 27, .5); if (al <= .01 || !extrasOn()) return;
        var PM = PMof(), u = PM.w / 200, X = PM.x, Y = PM.y;
        function P2(q) { return [X + q[0] * u, Y + q[1] * u]; }
        /* every ink of this window is given as a gradient of one colour: the print capture of the Topic 13 decks turns every light PLAIN
           ink dark, for words that stand on white, and these stand on the window's own dark ground (as the liver cell's "capillary wall") */
        function ink(col) { var g = c.createLinearGradient(0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col); return g; }
        function atom(el, q, a) { a = clamp(a); if (a <= .01) return; var p = P2(q), r = (el === 'H' ? 7.2 : 9.6) * u, k = ATOM[el]; c.save(); c.globalAlpha *= a;
          c.beginPath(); if (el === 'R') D.rr(c, p[0] - r, p[1] - r, 2 * r, 2 * r, 3 * u); else c.arc(p[0], p[1], r, 0, TAU);
          c.fillStyle = k[0]; c.fill(); c.strokeStyle = k[1]; c.lineWidth = 1.1; c.stroke();
          c.fillStyle = ink(k[2]); c.font = '700 ' + Math.max(9.5, r * 1.18).toFixed(1) + 'px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(el, p[0], p[1] + .5); c.restore(); }
        function bond(q0, q1, order, a) { a = clamp(a); if (a <= .01) return; var p = P2(q0), q = P2(q1), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, o2 = lerp(0, 2.3 * u, clamp(order - 1));
          c.save(); c.globalAlpha *= a; c.strokeStyle = '#DCE6F0'; c.lineWidth = 1.7 * u; c.lineCap = 'round';
          [-1, 1].forEach(function (sg) { c.beginPath(); c.moveTo(p[0] + nx * o2 * sg, p[1] + ny * o2 * sg); c.lineTo(q[0] + nx * o2 * sg, q[1] + ny * o2 * sg); c.stroke(); }); c.restore(); }
        function word(txt, q, col, a, bold) { a = clamp(a); if (a <= .01) return; var p = P2(q); c.save(); c.globalAlpha *= a; c.fillStyle = ink(col); c.font = (bold ? '700 ' : '600 ') + Math.max(9.5, 10.4 * u).toFixed(1) + 'px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, p[0], p[1]); c.restore(); }
        function tint(x0, y0, x1, y1, rgb, a) { a = clamp(a); if (a <= .01) return; var p = P2([x0, y0]), q = P2([x1, y1]); c.save(); c.globalAlpha *= a; D.rr(c, p[0], p[1], q[0] - p[0], q[1] - p[1], 9 * u); c.fillStyle = 'rgba(' + rgb + ',.2)'; c.fill(); c.strokeStyle = 'rgba(' + rgb + ',.75)'; c.lineWidth = 1; c.stroke(); c.restore(); }
        c.save(); c.globalAlpha *= al;
        /* joined to the first of the two excess amino acids, where it stands in the cell at that moment */
        var bead = excessAt(0, t), DXm = (W - 600) / 2;
        c.save(); c.strokeStyle = EXT; c.globalAlpha *= .9 * (1 - fin(t, 20.2, .5)); c.lineWidth = 1.3; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(DXm + bead[0] + 8, bead[1] - 4); c.lineTo(PM.x, PM.y + PM.h * .86); c.stroke(); c.restore();
        c.save(); D.rr(c, PM.x, PM.y, PM.w, PM.h, 12); c.fillStyle = '#0C1A28'; c.fill(); c.clip();
        var sA = 1 - fin(t, 21, .6), sB = fin(t, 21.2, .6);
        /* ---------- stage A: one amino acid, then its deamination */
        var a1 = ease(seg(t, 15, 16.6)), a2 = ease(seg(t, 17, 18.6)), a3 = ease(seg(t, 18.6, 20)), wa = seg(t, 16.6, 17);   /* wa: the water molecule comes into the window */
        /* the R-group above the alpha carbon and its hydrogen below, so the water molecule comes in from below and crosses nothing */
        var N0 = [54, 96], Ca = [86, 96], Cc = [118, 96], Od = [118, 66], Oh = [150, 96], Hh = [178, 96], Rg = [86, 62];
        var NH3 = [[50, 191], [28, 191], [72, 191], [50, 169]];                      /* where the ammonia rests: N, then its three H */
        /* the bonds change first, in place (to a3 = 0.3); then the ammonia moves away whole, so no bond is ever drawn stretched */
        var a3m = ease(seg(a3, .3, 1)), a3b = seg(a3, 0, .3);
        var Npos = mix(N0, NH3[0], a3m), HNa = mix([24, 96], NH3[1], a3m);
        var Ha = mix([86, 128], [144, 188], a1), HNb = mix([54, 66], [174, 188], a1);  /* apart: they are two atoms, never a molecule of hydrogen */  /* the two hydrogen atoms that are removed */
        var Ow = mix([86, 252], [86, 128], a2), Hw1 = mix(mix(mix([102, 264], [102, 140], a2), [70, 118], a3b), NH3[2], a3m), Hw2 = mix(mix(mix([70, 264], [70, 140], a2), [42, 70], a3b), NH3[3], a3m);
        if (sA > .01) { c.save(); c.globalAlpha *= sA;
          tint(10, 52, 68, 110, '244,114,182', 1 - a3); tint(104, 52, 192, 110, '148,163,184', 1);
          word('amine group', [39, 122], '#FBB6D6', 1 - a1 * 2); word('carboxyl group', [148, 122], '#CBD5E1', 1); word('R-group', [86, 40], '#A7E3B8', 1);
          word('keto acid', [142, 142], '#A7E3B8', a3 * 2 - 1);
          bond(Npos, Ca, 1 + a1 * (1 - seg(a3, .05, .2)), 1 - seg(a3, .15, .3)); bond(Ca, Cc, 1, 1); bond(Cc, Od, 2, 1); bond(Cc, Oh, 1, 1); bond(Oh, Hh, 1, 1); bond(Ca, Rg, 1, 1);
          bond(Ca, Ha, 1, 1 - a1 * 3); bond(Npos, HNb, 1, 1 - a1 * 3); bond(Npos, HNa, 1, 1);
          bond(Ow, Hw1, 1, wa * (1 - seg(a3, 0, .15))); bond(Ow, Hw2, 1, wa * (1 - seg(a3, 0, .15))); bond(Ca, Ow, 1 + seg(a3, .15, .3), seg(a3, 0, .15));
          bond(Npos, Hw1, 1, seg(a3, .15, .3)); bond(Npos, Hw2, 1, seg(a3, .15, .3));
          atom('C', Cc, 1); atom('O', Od, 1); atom('O', Oh, 1); atom('H', Hh, 1); atom('R', Rg, 1); atom('C', Ca, 1);
          /* the alpha carbon's mark */
          c.save(); c.fillStyle = ink('#CBD5E1'); c.font = '600 ' + Math.max(9.5, 10 * u).toFixed(1) + 'px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; var pa = P2([97, 109]); c.fillText('α', pa[0], pa[1]); c.restore();
          if (a1 < .99) { c.save(); c.globalAlpha *= 1 - a1; c.strokeStyle = 'rgba(203,213,225,.8)'; c.lineWidth = 1; var l0 = P2([92, 106]), l1 = P2([110, 138]); c.beginPath(); c.moveTo(l0[0], l0[1]); c.lineTo(l1[0], l1[1]); c.stroke(); c.restore(); word('alpha carbon', [128, 146], '#CBD5E1', 1 - a1); }
          atom('H', Ha, 1); atom('H', HNb, 1); word('2 H, to a coenzyme', [146, 212], '#E2E8F0', a1);
          atom('O', Ow, wa); word('water', [Ow[0] + 46, Ow[1] + 4], '#E2E8F0', wa * (1 - seg(a3, 0, .3)));
          c.restore(); }
        /* the ammonia goes on into stage B: its nitrogen is the amine group's own */
        var b1 = ease(seg(t, 21.2, 22.6)), b2 = ease(seg(t, 22.9, 24.6));
        var N1 = mix(mix(Npos, [48, 104], b1), [70, 116], b2), N2 = mix(mix([236, 104], [152, 104], b1), [130, 116], b2);
        var H1 = [mix(mix(HNa, [26, 104], b1), [48, 110], b2), mix(mix(Hw2, [44, 82], b1), [66, 140], b2), mix(mix(Hw1, [44, 126], b1), [80, 202], b2)];
        var H2 = [mix(mix([258, 104], [174, 104], b1), [152, 110], b2), mix(mix([240, 82], [156, 82], b1), [134, 140], b2), mix(mix([240, 126], [156, 126], b1), [120, 202], b2)];
        var Cb = mix(mix([100, 262], [100, 104], b1), [100, 100], b2), Ot = mix(mix([100, 232], [100, 74], b1), [100, 70], b2), Ob = mix(mix([100, 292], [100, 134], b1), [100, 186], b2);
        tint(12, 155, 88, 207, '244,114,182', a3 * (1 - b1 * 2));
        word('ammonia', [NH3[0][0], 219], '#FBB6D6', a3 * (1 - fin(t, 21, .4)));
        bond(N1, H1[0], 1, a3); bond(N1, H1[1], 1, a3); bond(N1, H1[2], 1, a3 * (1 - b2 * 2));
        if (sB > .01) {
          bond(N2, H2[0], 1, sB); bond(N2, H2[1], 1, sB); bond(N2, H2[2], 1, sB * (1 - b2 * 2));
          bond(Cb, Ot, 2, sB); bond(Cb, Ob, 2 - b2, sB * (1 - b2 * 2)); bond(N1, Cb, 1, b2 * 2 - 1); bond(N2, Cb, 1, b2 * 2 - 1); bond(Ob, H1[2], 1, b2 * 2 - 1); bond(Ob, H2[2], 1, b2 * 2 - 1);
          word('ammonia', [48, 150], '#FBB6D6', sB * b1 * (1 - b2 * 2)); word('ammonia', [152, 150], '#FBB6D6', sB * b1 * (1 - b2 * 2)); word('carbon dioxide', [100, 174], '#BFDBFE', sB * b1 * (1 - b2 * 2));
          word('urea', [100, 46], '#FBB6D6', b2 * 2 - 1, true); word('water', [100, 221], '#E2E8F0', b2 * 2 - 1);
          atom('C', Cb, sB); atom('O', Ot, sB); atom('O', Ob, sB); atom('N', N2, sB); H2.forEach(function (h) { atom('H', h, sB); });
        }
        /* the ammonia's own atoms, through both stages: the nitrogen and one hydrogen of the amine group, and the water's two hydrogens */
        atom('N', N1, 1); atom('H', H1[0], 1); atom('H', H1[1], wa); atom('H', H1[2], wa);
        /* the window's own name */
        word('one amino acid, as its atoms', [100, 17], '#E9DDFF', sA * (1 - a3 * 2), true); word('a keto acid + ammonia', [100, 17], '#E9DDFF', sA * (a3 * 2 - 1), true); word('two ammonia + one carbon dioxide', [100, 17], '#E9DDFF', sB * (1 - b2 * 2), true); word('one urea + one water', [100, 17], '#E9DDFF', b2 * 2 - 1, true);
        c.restore();
        D.rr(c, PM.x, PM.y, PM.w, PM.h, 12); c.strokeStyle = EXT; c.lineWidth = 1.6; c.stroke();
        c.restore();
      }
      /* the pale copies: drawn on a canvas of their own, then laid on the picture */
      var ghostCv = null;
      function ghosts(c, alpha, paint) {
        if (alpha <= .01 || !c.getTransform) return; var cv = c.canvas; if (!ghostCv) ghostCv = document.createElement('canvas');
        if (ghostCv.width !== cv.width || ghostCv.height !== cv.height) { ghostCv.width = cv.width; ghostCv.height = cv.height; }
        var g = ghostCv.getContext('2d'), m = c.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
        paint(g); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha *= alpha; c.drawImage(ghostCv, 0, 0); c.restore();
      }
      var o = clocks({
        W: W, H: H,
        fit: function (a) { W = a ? Math.max(600, Math.round(H * a)) : 600; this.W = W; },
        draw: function (c, t) {
          var amb = this.amb, DX = (W - 600) / 2;
          screen(c, W, H, null, null, function () {
            c.save(); c.translate(DX, 0); c.lineJoin = 'round'; c.lineCap = 'round';
            var perUnit = (c.getTransform ? Math.abs(c.getTransform().a) : 1) / (window.devicePixelRatio || 1), fT = Math.max(12, Math.min(16, 9.6 / (perUnit || 1))), roomy = perUnit >= .9;
            function ink(col) { var g = c.createLinearGradient(0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col); return g; }
            function words(txt, x, y, o2) { o2 = o2 || {}; var a = o2.a == null ? 1 : o2.a; if (a <= .01) return; c.save(); c.globalAlpha *= a; c.font = (o2.b ? '700 ' : '500 ') + (o2.s || 10) + 'px Inter, sans-serif'; c.fillStyle = ink(o2.col || COLD.ink); c.textAlign = o2.al || 'left'; c.textBaseline = 'middle';
              String(txt).split('|').forEach(function (ln, i) { c.fillText(ln, x, y + i * (o2.s || 10) * 1.2); }); c.restore(); }
            function arrow(Q, k, a) { if (k <= .02) return; var pts = [], n = 24, i; for (i = 0; i <= n; i++) pts.push(qpt(Q, k * i / n)); c.save(); c.globalAlpha *= (a == null ? 1 : a);
              [['rgba(255,255,255,.7)', 4.6], ['#33414F', 2.6]].forEach(function (st) { c.strokeStyle = st[0]; c.lineWidth = st[1]; D.trace(c, pts); c.stroke(); });
              var e = pts[n], b = pts[n - 1], an = Math.atan2(e[1] - b[1], e[0] - b[0]), L = 8.5; c.fillStyle = '#33414F'; c.beginPath(); c.moveTo(e[0] + Math.cos(an) * 3, e[1] + Math.sin(an) * 3); c.lineTo(e[0] - Math.cos(an - .45) * L, e[1] - Math.sin(an - .45) * L); c.lineTo(e[0] - Math.cos(an + .45) * L, e[1] - Math.sin(an + .45) * L); c.closePath(); c.fill(); c.restore(); }
            function title(n, txt, x, y, a) { if (a <= .01) return; c.save(); c.globalAlpha *= a; c.beginPath(); c.arc(x, y, fT * .78, 0, TAU); c.fillStyle = COLD.acc; c.fill(); c.restore();
              words(String(n), x, y + .5, { b: true, s: fT * .95, col: '#FFFFFF', al: 'center', a: a }); words(txt, x + fT * 1.15, y + .5, { b: true, s: fT, col: COLD.acc, a: a }); }
            /* ---- the two grounds: the blood above, the liver cell below */
            D.rr(c, 8, 8, 584, 80, 14); c.fillStyle = COLD.blood; c.fill(); c.strokeStyle = COLD.bloodE; c.lineWidth = 1.6; c.stroke();
            D.rr(c, 8, 96, 584, 366, 18); c.fillStyle = COLD.cell; c.fill(); c.strokeStyle = COLD.cellE; c.lineWidth = 2; c.stroke();
            c.beginPath(); c.ellipse(44, 432, 24, 18, 0, 0, TAU); c.fillStyle = COLD.nuc; c.fill(); c.strokeStyle = COLD.nucE; c.lineWidth = 1.3; c.stroke();
            words('BLOOD', 20, 24, { b: true, s: fT, col: '#9A2F27' }); words('A LIVER CELL', 20, 114, { b: true, s: fT, col: '#7A4E1C' });
            if (roomy) { words('from the small intestine|(hepatic portal vein)', 20, 50, { s: 9.6, col: '#7A2B25' }); words('nucleus', 74, 440, { s: 9.6, col: '#5F6B78' }); }
            /* how far each move has gone */
            var gA = .42 + .58 * fin(t, 31.2, 1), i, j;
            /* no move is faster than a frame can follow: an amino acid's small amino group must stay within reach of where it was (tools/motion-quality.mjs) */
            var kIn = function (i2) { return ease(seg(t, .2 + i2 * .1, 3 + i2 * .1)); }, kEn = function (i2) { return ease(seg(t, 4.1 + i2 * .06, 6.6 + i2 * .06)); };
            var kJoin = function (i2) { return ease(seg(t, 8.4 + i2 * .2, 10.9 + i2 * .2)); }, fProt = fin(t, 11.8, .4), kProt = ease(seg(t, 12.4, 13.8));
            var kSplit = ease(seg(t, 19.2, 20.5)), kUrea = ease(seg(t, 22.6, 24.4)), fUrea = fin(t, 24.4, .5), kOut = ease(seg(t, 28.6, 30.6));
            /* ---- the arrows, the titles and the dividing line, each from its own step on */
            arrow(AR0, seg(t, 3.3, 4.1)); if (roomy) words('enter the|liver cell', 268, 110, { s: 9.6, a: fin(t, 3.9) });
            title(1, 'ASSIMILATION', 204, 150, fin(t, 7.2)); arrow(AR1, seg(t, 7.6, 8.6)); if (roomy) words('joined', 245, 190, { s: 9.6, al: 'center', a: fin(t, 8.6) });
            arrow(AR2, seg(t, 11.7, 12.5)); if (roomy) words('into the|blood plasma', 492, 124, { s: 9.6, a: fin(t, 12.5) });
            var dv = fin(t, 14.1); if (dv > .01) { c.save(); c.globalAlpha *= dv; c.strokeStyle = 'rgba(169,116,58,.5)'; c.lineWidth = 1.2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(40, 264); c.lineTo(560, 264); c.stroke(); c.restore(); }
            title(2, 'DEAMINATION', 150, 290, fin(t, 14.3)); arrow(AR3, seg(t, 16.2, 17.2)); if (roomy) words('amino group|removed', 175, 316, { s: 9.6, al: 'center', a: fin(t, 19.2) });
            if (fin(t, 19.7) > .01) { c.save(); c.globalAlpha *= fin(t, 19.7); c.strokeStyle = '#6B7785'; c.fillStyle = '#6B7785'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(238, 350); c.lineTo(246, 370); c.stroke(); c.beginPath(); c.moveTo(248.5, 376); c.lineTo(241, 369); c.lineTo(250.5, 366.5); c.closePath(); c.fill(); c.restore(); }
            title(3, 'UREA FORMS', 316, 290, fin(t, 21.2)); arrow(AR4, seg(t, 21.6, 22.6));
            title(4, 'UREA ENTERS|THE BLOOD', 446 - (fT - 12) * 9, 216, fin(t, 27.2));   /* larger words on a small screen: further from the arrow */ arrow(AR5, seg(t, 27.5, 28.6)); if (roomy) words('to the kidneys', 562, 70, { s: 9.6, al: 'right', col: '#7A2B25', a: fin(t, 30.6) });
            /* ---- the pale copies of what has moved on */
            ghosts(c, gA, function (g) {
              for (i = 0; i < LIVER_N; i++) { if (kEn(i) > .02) P.amino(g, WP[i][0], WP[i][1], SB, kEn(i), -1 + i); }
              for (i = 0; i < LIVER_JOIN; i++) { if (kJoin(i) > .02) P.amino(g, CL[i][0], CL[i][1], SB, kJoin(i), -1.4 + i * .9); }
              if (kProt > .02) P.protein(g, CHC[0], CHC[1], SP, kProt, LIVER_JOIN, 5, 0);
              for (j = 0; j < 2; j++) { var kd = ease(seg(t, 14.8 + j * .3, 16.4 + j * .3)), ka = ease(seg(t, 17.2 + j * .2, 18.9 + j * .2));
                if (kd > .02) P.amino(g, CL[LIVER_JOIN + j][0], CL[LIVER_JOIN + j][1], SB, kd, -1.2); if (ka > .02) P.amino(g, EX[j][0], EX[j][1], SB * 1.12, ka, -1.2);
                if (kUrea > .02) P.knob(g, KN[j][0], KN[j][1], SB * .52, kUrea); }
              if (kOut > .02) P.urea(g, UR[0], UR[1], SB * 1.2, kOut);
            });
            /* ---- what is there now */
            var LB = null;
            for (i = 0; i < LIVER_N + 3; i++) {
              var lane = [30 + (i * 13) % 40, 0][0], home = i < LIVER_N ? WP[i] : BS[i - LIVER_N], p = mix2([home[0] - 190, lane], home, kIn(i)), al = Math.min(1, kIn(i) * 6);
              if (i < LIVER_N) { var ke = kEn(i); if (ke > 0) { var l1 = Math.hypot(258 - WP[i][0], 88 - WP[i][1]), l2 = Math.hypot(CL[i][0] - 258, CL[i][1] - 88), d = ke * (l1 + l2); p = d < l1 ? mix2(WP[i], [258, 88], d / l1) : mix2([258, 88], CL[i], (d - l1) / l2); }   /* at one speed along its two stretches */
                if (i < LIVER_JOIN) { var kj = kJoin(i); if (kj > 0) { p = mix2(CL[i], CH[i], kj); p[1] -= Math.sin(Math.PI * kj) * 9; } al *= 1 - fProt; }
                else { var je = i - LIVER_JOIN; p = t >= 14.8 ? excessAt(je, t) : p; if (kSplit > 0) continue; } }
              else if (t > 3) p = [p[0] + Math.sin(amb * .5 + i) * 2.5, p[1] + Math.cos(amb * .4 + i * 2) * 1.6];
              if (al > .02) P.amino(c, p[0], p[1], i >= LIVER_JOIN && i < LIVER_N && t >= 16.4 ? SB * 1.12 : SB, al, i < LIVER_JOIN ? -1.4 + i * .9 : -1.2);
              if (i === LIVER_N) LB = p;
            }
            /* step 1, for a moment: one amino acid named, and its pink amino group, where the eye already is (Daniel, 9 Dec 2026: "label for
               a moment the amino acid and say the pink is the amino group ... They're going to look at whatever is moving") */
            var la = span(t, 1.4, 5.6, .4);
            if (la > .01 && LB) {
              var kx = LB[0] + Math.cos(-1.2) * SB * 1.05, ky = LB[1] + Math.sin(-1.2) * SB * 1.05;
              A.callTag(c, 'amino acid', LB[0] - SB * 1.5, LB[1] + SB * 4.2, LB[0], LB[1] + SB * .8, la);
              A.callTag(c, 'pink: the amino group', kx + SB * 5.5, ky - SB * 1.2, kx + SB * .5, ky, la, '#FFC2DC');
            }
            if (fProt > .02) { var pc = kProt < .4 ? mix2(CHC, [482, 162], kProt / .4) : mix2([482, 162], PBL, (kProt - .4) / .6); P.protein(c, pc[0], pc[1], SP, fProt, LIVER_JOIN, 5, 0); }
            if (kSplit > 0) for (j = 0; j < 2; j++) {
              var body = mix2(MID[j], RS[j], kSplit), k0 = [MID[j][0] + Math.cos(-1.2) * SB * 1.18, MID[j][1] + Math.sin(-1.2) * SB * 1.18], kn = mix2(k0, KN[j], kSplit);
              P.amino(c, body[0], body[1], SB * 1.12, 1, null, kSplit > .5);
              if (fUrea < .98) { var ku = mix2(kn, [UR[0] + (j ? 5 : -5), UR[1]], kUrea); P.knob(c, ku[0], ku[1], SB * .52, 1 - fUrea); }
            }
            if (fUrea > .02) { var up = kOut <= 0 ? UR : (kOut < .78 ? qpt(AR5, kOut / .78) : mix2(AR5[2], UBL, (kOut - .78) / .22)); P.urea(c, up[0], up[1], SB * 1.2, fUrea); }
            c.restore();
            molecules(c, t);
          });
        },
        /* every particle is named in the key; the picture's own words are its six titles */
        labels: function () { return []; },
        keyNow: function (t) { return t < 11.8 ? ['amino'] : t < 19.2 ? ['amino', 'protein'] : t < 24.4 ? ['amino', 'protein', 'ammonia', 'deam'] : t < 27 ? ['amino', 'protein', 'ammonia', 'deam', 'ureaD'] : ['amino', 'protein', 'deam', 'ureaD']; }
      });
      return o;
    }
  }));

  /* =============================================================== 3. Follow the urine (station `system`) */
  L.add('urinepath', Film({
    title: 'Follow the urine',
    aria: 'The kidneys make urine. It flows down the two ureters into the bladder, which stretches as it fills. The bladder then empties through the urethra.',
    credit: BODY + ' The film shortens hours to seconds: the bladder fills for hours before it empties.',
    key: [['urineL', 'urine']],
    M: [0, 5, 12, 19, 26],
    steps: [
      { t: 0, h: 'The kidneys make urine', p: [['ig', 'The two **kidneys** make **urine** all the time.']] },
      { t: 5, h: 'The ureters', p: [['ig', 'Each **ureter** carries urine from one kidney to the **bladder**.', 'card']] },
      { t: 12, h: 'The bladder', p: [['ig', 'The **bladder** stores the urine, and its muscular wall stretches as it fills.', 'card']] },
      { t: 19, h: 'The urethra', p: [['ig', 'The bladder empties through the **urethra**, which carries the urine out of the body.', 'card'], ['bey', 'A ring of muscle at its exit, a **sphincter**, relaxes, and the wall of the bladder **contracts**.'], ['bey', '★ In a male, the urethra is about 20 cm long, because it passes through the penis. In a female, the urethra is only about 4 cm long. So bacteria reach the bladder more easily in a female, and infections of the bladder are more common in females.']] }
    ],
    make: function () {
      var W = 520, H = 600, WIN = { x0: 290, y0: 600, w: 260, h: 540 }, B = A.Body(WIN, W, H);
      return clocks({
        W: W, H: H,
        fit: function (a) { W = a ? Math.max(420, Math.round(H * a)) : 520; this.W = W; B = A.Body(WIN, W, H); },
        /* the ureters and the urethra are named beside them, in the picture's dark sides: a level line, never one along the tube */
        margins: function () { var e = B.to([300, 900]), f = B.to([540, 900]); return [Math.max(60, e[0] - 4), Math.max(60, W - f[0] - 4)]; },
        draw: function (c, t) {
          /* the bladder fills in step 3 and is emptying in step 4: the film ends while urine still leaves through the urethra (it had ended
             on an empty bladder and an empty urethra: the educator's review, 5 Dec 2026) */
          var amb = this.amb, fill = t < 12 ? .15 : t < 19 ? .15 + .85 * ease(seg(t, 12, 18.5)) : 1 - .62 * ease(seg(t, 19.5, 26)), sc = 1 + .22 * fill;
          screen(c, W, H, null, null, function () {
            /* the big vessels end where the common iliac veins end (the model has those, not the veins below them), so no artery runs on
               without its vein; the renal veins are blue and lie in front of the arteries */
            /* each step lights its own organ; the one before stays half lit, the ones after are faint (Daniel, 9 Dec 2026: "make sure that the
               right organs are highlighted in the right steps"; tools/lit-audit.mjs). Each change takes 0.6 s */
            function lv(t0, t1) { return .25 + .75 * span(t, t0, t1, .6) + .3 * fin(t, t1, .6); }
            var aK = lv(-1, 5), aU = lv(5, 12), aB = lv(12, 99), aE = lv(19, 99);
            B.draw(c, [['base', .9]]);
            c.save(); c.beginPath(); c.rect(-10, -10, W + 20, B.to([0, 872])[1] + 10); c.clip(); B.draw(c, [['vc', .25], ['bigart', .25]]); c.restore();
            /* the ureters and the urethra are empty tubes, in a tissue colour, so the urine shows where it is (the model draws them yellow,
               which had read as urine in them from the start: the educator's review) */
            B.draw(c, [['renal', .3], ['renalV', .3], ['ureters', aU]]); B.paint(c, 'ureters', TISSUE, .92 * aU); B.draw(c, [['kidneys', aK]]);
            B.scaled(c, 'bladder', sc, sc, 418, 1000, aB);
            /* the urine in the bladder, seen through its wall: a straw level that rises as it fills and falls as it empties */
            var bc = B.to([418, 1000]), ec = B.to([419.5, 985.5]), rx = 38 * B.k * sc, ry = 26 * B.k * sc, cy = bc[1] + (ec[1] - bc[1]) * sc, lv = cy + ry - 2 * ry * fill;
            c.save(); c.beginPath(); c.ellipse(bc[0] + (ec[0] - bc[0]) * sc, cy, rx, ry, 0, 0, TAU); c.clip(); c.globalAlpha = .8;
            var gU = c.createLinearGradient(bc[0] - rx, 0, bc[0] + rx, 0); gU.addColorStop(0, '#C2A63A'); gU.addColorStop(.35, '#EDD35E'); gU.addColorStop(.7, '#E9CD55'); gU.addColorStop(1, '#B89C34');
            c.fillStyle = gU; c.fillRect(bc[0] - rx - 4, lv, 2 * rx + 8, 2 * ry + 4);
            c.strokeStyle = 'rgba(250,238,170,.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bc[0] - rx - 4, lv); c.lineTo(bc[0] + rx + 4, lv); c.stroke(); c.restore();
            B.draw(c, [['urethra', aE]]); B.paint(c, 'urethra', TISSUE, .92 * aE);
            B.glow(c, 'kidneys', '255,190,150', .18 * (1 - fin(t, 5))); B.glow(c, 'ureters', '255,200,170', .2 * span(t, 5, 12, .6));
            B.glow(c, 'bladder', '255,214,170', .14 * span(t, 12, 19, .6)); B.glow(c, 'urethra', '255,214,170', .2 * span(t, 19, 99, .6));
            /* the way the urine takes, at the upper left, the structure it is in now lit */
            var cu = t < 5 ? 0 : t < 12 ? 1 : t < 19 ? 2 : t < 23 ? 3 : 4, bw = Math.max(110, B.to([290, 0])[0] - 6);
            A.way(c, { title: 'Urine: its way out', items: ['kidney', 'ureter', 'bladder', 'urethra', 'out of the body'], cur: cu, box: { x0: 8, x1: bw, y0: 8, y1: Math.min(H * .42, 230) } });
            /* the urine: made in each kidney (step 1, at its pelvis), then down each ureter into the bladder, all the time, and held there
               while the bladder fills (the urethra empty); out through the urethra only as the bladder empties (step 4). The routes enter
               the bladder at 0.64 of their length and leave it at 0.76 (measured on js/ex-art.js, 4 Dec 2026) */
            [A.R.urineOut, A.R.urineOut2].forEach(function (rt) {
              if (t < 5.5) along(c, B, rt, amb, 2, 6, function (cc, x, y, al) { drop(cc, x, y, 6.5, al * (1 - fin(t, 5))); }, 0, .1);
              if (t >= 5) along(c, B, rt, amb, 4, 16, function (cc, x, y, al) { drop(cc, x, y, 6.5, al); }, 0, .64, 5, t);
            });
            if (t >= 19) along(c, B, A.R.urineOut, amb, 5, 26, function (cc, x, y, al) { drop(cc, x, y, 6.5, al); }, .76, 1, 19, t);
          });
        },
        labels: function (t) {
          var out = [];
          if (t < 5) out.push(nm(B, 'k', 'kidneys', [496, 705], 'T'));
          if (t >= 5 && t < 12) { out.push(nm(B, 'u1', 'ureter', [380, 820], 'L')); out.push(nm(B, 'u2', 'ureter', [454, 820], 'R')); }
          if (t >= 12 && t < 19) out.push(nm(B, 'b', 'bladder: fills and stretches', [440, 985], 'B'));
          if (t >= 19) out.push(nm(B, 'ur', 'urethra', [418, 1060], 'R'));
          return out;
        },
        keyNow: function () { return ['urineL']; }
      });
    }
  }));

  /* =============================================================== 4. From a kidney to a nephron (station `kidney`) */
  /* Since 6 Dec 2026 on the lab's own kidney (js/ex-kidney.js, the drawing Daniel approved for station 5's picture): one move, no
     cut, from the whole kidney into ONE lobe of it, where the nephrons are drawn in their places; then one nephron is followed. The
     dots that stood for glomeruli on the whole kidney are gone (Daniel: "you see a lot of dots, but you don't know what those dots
     are"): the glomeruli are drawn as glomeruli, in the cortex of the lobe. */
  L.add('zoomfilm', Film({
    title: 'From a kidney to a nephron',
    pills: [['n', 'Nephrons:']],
    aria: 'A kidney cut lengthways: the cortex, the medulla and the pelvis, with the ureter. One part of it, from the surface to the pelvis, is magnified: in the cortex, glomeruli beside small arteries; in the medulla, the loops of the tubules and the collecting ducts, which join and open into the pelvis. One nephron is followed: its glomerulus in the cortex, its loop into the medulla and back, then its collecting duct to the pelvis.',
    credit: 'Drawn for this lab: a human kidney in the outline of the lamb’s kidney photographed in this station, after OpenStax Anatomy and Physiology 2e, Fig. 25.8 (CC BY 4.0). A kidney has about a million nephrons: the few hundred of one thin slice are drawn, every part at its real size.',
    M: [0, 5, 10, 16, 22],
    steps: [
      { t: 0, h: 'A kidney cut lengthways', p: [['ig', 'The outer region is the **cortex**; the inner region is the **medulla**. Urine leaves the kidney through the **ureter**.'], ['bey', 'In the middle of the kidney, urine collects in a space, the **pelvis**, before it enters the ureter.']] },
      { t: 5, h: 'One part, magnified', p: [['ig', 'One part of the kidney, from its surface to the pelvis, is magnified.']] },
      { t: 10, h: 'Where the nephrons are', p: [['ig', 'Each **nephron** starts in the **cortex**, with its **glomerulus**, and runs into the **medulla** and back to the cortex; its urine then flows through the medulla and leaves the kidney in the **ureter**.', 'card']] },
      { t: 16, h: 'About a million', p: [['ig', 'Each kidney has about a **million nephrons**. Here, a few hundred are drawn, every part at its real size: each glomerulus is the start of one nephron.']] }
    ],
    make: function () {
      var W = 520, H = 560, X = global.ExKidney, F = X.FRAME, Lb = X.lobe, n = Lb.neph[Lb.trace];
      function cardR() { return { x: 10, y: 54, w: W - 20, h: H - 108 }; }
      function camAt(t) { var R = cardR(), s0 = Math.min((R.w - 20) / F[0], (R.h - 20) / F[1]);
        /* the lobe stops short of the card's sides: its side names stand there */
        return X.cam({ x: R.x + (R.w - F[0] * s0) / 2, y: R.y + (R.h - F[1] * s0) / 2, s: s0 }, { x: R.x + 86, y: R.y, w: R.w - 172, h: R.h }, seg(t, 5.2, 9)); }
      return clocks({
        W: W, H: H,
        /* the picture keeps its height in a wide column: it widens, so the drawing, centred, is never cut (the look of 4 Dec 2026) */
        fit: function (a) { W = a ? Math.max(440, Math.round(H * a)) : 520; this.W = W; },
        /* the room beside the lobe, where its side names stand */
        margins: function () { return [96, 96]; },
        draw: function (c, t) {
          screen(c, W, H, '#16283A', '#0E1D2E', function () {
            var R = cardR(); c.save(); D.rr(c, R.x, R.y, R.w, R.h, 12); c.clip(); c.fillStyle = '#FFFFFF'; c.fillRect(R.x, R.y, R.w, R.h);
            /* step 3 follows one nephron (the others fade), in the order of its words; step 4 shows them all again */
            X.scene(c, camAt(t), { hi: Lb.trace, dim: .85 * fin(t, 10) * (1 - fin(t, 16)) });
            /* from the lobe on, every part has its real size: the scale bar says so */
            X.scaleBar(c, camAt(t), fin(t, 9), A.wayFs(c));
            c.restore();
          });
        },
        labels: function (t) {
          var k = camAt(t), lp = k.lobePt;
          if (t < 5) return [{ id: 'c', text: 'cortex', x: k.pt(X.spot.cortex)[0], y: k.pt(X.spot.cortex)[1], side: 'T' }, { id: 'm', text: 'medulla', x: k.pt(X.pyr[1].glob(0, X.pyr[1].depth * .42))[0], y: k.pt(X.pyr[1].glob(0, X.pyr[1].depth * .42))[1], side: 'B' },
                             { id: 'p', text: 'pelvis', x: k.pt(X.spot.pelvisSide)[0], y: k.pt(X.spot.pelvisSide)[1], side: 'R' }, { id: 'u', text: 'ureter', x: k.pt(X.spot.ureter)[0], y: k.pt(X.spot.ureter)[1], side: 'B' }];
          if (t < 9) return [];
          function at(id, text, p, side) { return { id: id, text: text, x: p[0], y: p[1], side: side }; }
          var out = [at('bc', 'cortex', lp(Lb.H0 + 6, -30), 'L'), at('bm', 'medulla', lp(Lb.H0 * .42, Lb.DP * .55), 'L')];
          if (t >= 10 && t < 16) {
            out.push(at('gl', 'glomerulus', lp(n.gx, n.gy - Lb.WID.corp / 2), 'T'));
            if (t >= 11.4) out.push(at('lo', 'loop of the tubule', lp(Lb.cx(n.loopX, n.depth + .4), n.depth + .4), 'R'));
            if (t >= 13.2) { var dq = Lb.ductPt(n.ray, Lb.DP * .4); out.push(at('du', 'collecting duct', lp(dq[0], dq[1]), 'R')); }
          }
          if (t >= 16.4) { var g = Lb.neph.reduce(function (b, m) { return !b || m.gy < b.gy || (m.gy === b.gy && m.gx > b.gx) ? m : b; }, null);
            out.push(at('g4', 'glomeruli: one for each nephron', lp(g.gx, g.gy - Lb.WID.corp / 2), 'T')); }
          return out;
        },
        read: function (t, pill) { pill('n', t < 10 ? 'in the cortex and the medulla' : t < 16 ? 'each starts in the cortex' : 'about 1 000 000 in each kidney', t >= 16 ? 'warm' : 'cool'); }
      });
    }
  }));

  /* =============================================================== 5. The nephron at work (station `nephron`) */
  /* Daniel, 6 Dec 2026: "the questions that our department uses makes the students differentiate between the proximal and the distal
     convoluted tubules, and they need to know what each one does and clearly be able to differentiate what the loop of Henle is ...
     Even if it's not IB ... or even if it's not IGCSE, just don't put it as not being." And 9 Dec 2026, of the film that drew the
     nephron opened out straight (removed that day): "I don't want to teach the simplification version. They need to know everything
     ... the descending loop of Henle, the ascending loop of Henle ... one section is impermeable and water cannot leave, and then
     that there is a higher concentration of salt in the medulla ... when something you're saying it's exiting the tubule, it should
     be very clear that it's exiting the tubule and is going into the capillaries. When something is maybe entering from the
     capillaries, it should be very clear."
     So ONE film, on ONE nephron in its true shape (js/ex-art.js `nephron`, the drawing of station 6's picture), part by part, in the
     words of his own summary's table (T13 Summary, section 4); its lines are IGCSE lines: his department tests them.
       The picture, the same in every step: the cortex above, the medulla below; the glomerulus in its Bowman's capsule; the proximal
       convoluted tubule, long and coiled (its cells with microvilli); the loop of Henle, a thin descending limb and a thick
       ascending limb, down into the medulla and back; the distal convoluted tubule, short; the collecting duct, down through the
       medulla, with the cut end of another nephron's tubule joining it. One capillary runs from the glomerulus beside the whole
       tubule, passes behind it at the collecting duct, runs down beside the duct and leaves as a vein.
       In every step after the first, a WINDOW magnifies the part the step is about: in steps 1 and 2 the glomerulus (the wide
       vessel in, the narrow vessel out, the high pressure, the filtration); from step 3 the wall of the tubule, in four layers from
       the top: the filtrate in the tubule, the cells of the wall, the tissue between (in the medulla, its ions), the blood in a
       capillary. Each substance that is reabsorbed crosses all four, down its own column along an arrow (amber: active transport;
       blue: osmosis; white: the syllabus names no process), then flows on in the blood. Water that meets the ascending limb's wall
       goes back, at a cross. Urea stays, flowing on along the tubule.
       Each step lights its own part and moves only what its words name:
         0  the parts, named in order along the tubule
         1  high pressure: the wide vessel in, the narrow vessel out
         2  ultrafiltration (the syllabus: filtration): small particles are forced into the capsule; red cells and proteins stay in the blood
         3  proximal convoluted tubule: ALL the glucose and amino acids cross to the capillary; most water; some ions; urea stays
         4  descending limb: the medulla's ions appear (a high concentration, more of them deeper down); water leaves by osmosis,
            into the medulla and the capillary
         5  ascending limb: ions are moved out into the medulla; no water leaves (its wall is not permeable to water)
         6  distal convoluted tubule: a few more ions and a little more water
         7  collecting duct: water leaves by osmosis into the medulla; what is left is urine
     The steps follow the filtrate, in the order it meets each part: the descending limb, then the ascending limb (Daniel, 9 Dec
     2026: "It should be first the descending and then the ascending"; the ascending limb had come first, as the cause before its
     result). The descending limb's step says that the medulla's high concentration of ions is what draws its water, and that the
     ascending limb, the next step, keeps it high.
     True at every frame: glucose and amino acids are drawn nowhere beyond the proximal tubule; no water leaves the ascending limb; no
     red cell and no protein is ever in the tubule, and none in a wall window. Water, glucose and amino acids cross a wall only
     towards the capillary; the ions of the ascending limb go into the medulla's tissue, between the two limbs. The two vessels of
     the glomerulus are named by what they do, never by the names the department's private tests ask for (the master's KEPT PRIVATE
     list), and nothing here is a question on their widths. */
  L.add('nephparts', Film({
    title: 'The nephron at work',
    aria: 'One nephron in its true shape. In the cortex: the glomerulus inside the Bowman’s capsule, the long, coiled proximal convoluted tubule and the shorter distal convoluted tubule. The loop of Henle passes down into the medulla and back: a thin descending limb and a thick ascending limb. The collecting duct passes down through the medulla, and the tubule of another nephron joins it. Blood capillaries surround the tubule; they join one vein. Step by step, with a magnified window of each part: the wide vessel that brings blood to the glomerulus and the narrow vessel that carries it away, so the pressure is high; filtration into the capsule, with red blood cells and proteins staying in the blood; in the proximal convoluted tubule ALL of the glucose and amino acids, MOST of the water and SOME ions pass through the wall into the blood capillary, and urea stays; water leaves the descending limb by osmosis, into the medulla, which has a high concentration of ions; the ascending limb moves ions out into the medulla, and water cannot pass its wall; the distal convoluted tubule reabsorbs SOME more ions and SOME more water; in the collecting duct water leaves by osmosis and the rest flows on as urine.',
    credit: 'Drawn for this lab, after the nephron of Servier Medical Art (CC BY 4.0) and Dr Mompel’s Topic 13 summary. One nephron of about a million; its parts are drawn far shorter and wider than they are.',
    keyLeft: true,
    key: [['rbcD', 'red blood cell', [1, 2]], ['protein', 'protein', [1, 2]], ['gluH', 'glucose', [2, 3]], ['amino', 'amino acid', [2, 3]], ['ureaD', 'urea', [2, 3, 4, 5, 6, 7]], ['ionS', 'ions (only a few drawn)', [2, 3, 4, 5, 6, 7]], ['h2o', 'water molecule', [2, 3, 4, 5, 6, 7]]],
    M: [0, 8, 16, 24, 34, 43, 52, 59, 68],
    steps: [
      { t: 0, h: 'The parts of a nephron', p: [['ig', '**For the exam**: the glomerulus filters water, glucose, urea and ions out of the blood; the nephron reabsorbs ALL of the glucose, SOME of the ions and MOST of the water; what remains is urine: urea, excess water and excess ions. A nephron starts in the cortex, at the glomerulus inside the Bowman’s capsule. Its tubule: the proximal convoluted tubule, the loop of Henle and the distal convoluted tubule (proximal: near the glomerulus; distal: far from the glomerulus; convoluted: coiled).', 'card']] },
      { t: 8, h: 'High pressure', p: [['ig', 'The vessel that carries blood from the glomerulus is narrower than the vessel that brings blood to the glomerulus. So the blood in the glomerulus is at a high pressure.', 'card']] },
      { t: 16, h: 'Glomerulus and Bowman’s capsule: ultrafiltration', p: [['ig', '**Filtered** out of the blood, into the Bowman’s capsule: water, glucose, amino acids, urea and ions. **Stay in the blood**: blood cells and proteins, which are too large. **How**: the high pressure forces small molecules and ions through small pores in the walls of the capillaries. This is ultrafiltration (the syllabus calls it filtration). The liquid in the capsule is the _filtrate_.', 'card'], ['bey', '★ The filter is the basement membrane round the capillaries of the glomerulus: only small molecules pass through it.'], ['ibhl', 'Ultrafiltration removes solutes from the blood plasma (IB HL D3.3.8).']] },
      { t: 24, h: 'Proximal convoluted tubule: most of the reabsorption', p: [['ig', '**Reabsorbed** into the blood: ALL of the glucose, ALL of the amino acids, MOST of the water and SOME of the ions. **Stays** in the filtrate: urea. **How**: glucose and amino acids by active transport, against their concentration gradient; water by osmosis. They pass from the filtrate, through the cells of the wall, into the blood in the capillaries. Its cells have microvilli (a large surface area) and many mitochondria (respiration releases the energy for active transport).', 'card'], ['ib', 'Microvilli are one adaptation that gives a cell more surface area for its volume (IB B2.3.7). **Sodium-dependent glucose cotransporters** reabsorb the glucose (IB HL B2.1.16).']] },
      { t: 34, h: 'Loop of Henle: the descending limb', p: [['ig', 'The filtrate flows down the descending limb, into the medulla, then up the ascending limb. **Reabsorbed**: water, by osmosis, into the medulla and then into the blood in the capillaries. **Stays** in the filtrate: urea and ions, so the filtrate becomes more concentrated as it flows down. **Why**: the wall of the descending limb is permeable to water, and the medulla has a high concentration of ions (the next step shows how).', 'card']] },
      { t: 43, h: 'Loop of Henle: the ascending limb', p: [['ig', '**Out of the filtrate**: ions, by active transport, into the medulla. **Stays** in the filtrate: water (the wall is not permeable to water) and urea. So the medulla keeps a high concentration of ions, highest deep in the medulla. This is why water leaves the descending limb and the collecting duct by osmosis.', 'card'], ['ibhl', 'Active transport of sodium ions in the ascending limb maintains a high osmotic concentration in the medulla (IB HL D3.3.9).']] },
      { t: 52, h: 'Distal convoluted tubule: the last adjustments', p: [['ig', '**Reabsorbed** into the blood: SOME more ions and SOME more water. **Stays** in the filtrate: urea, and the rest of the water and ions. The body controls how many ions are reabsorbed here, so the concentrations of ions in the blood remain constant. This tubule also helps to keep the pH of the blood constant.', 'card'], ['bey', '★ To keep the pH constant, the cells of this tubule move hydrogen ions from the blood into the filtrate. The hormone aldosterone makes this tubule reabsorb more sodium ions.']] },
      { t: 59, h: 'Collecting duct: urine', p: [['ig', '**Reabsorbed** into the blood: water, by osmosis, because the medulla around the duct has a high concentration of ions. The volume of water reabsorbed depends on how much water the body needs. **Urine** is what remains: urea, excess water and excess ions. Most of the urea stays, so its concentration rises. Urine flows to the pelvis of the kidney.', 'card'], ['bey', '★ The hormone ADH controls the volume of water that is reabsorbed here. More ADH: the wall of the collecting duct is more permeable to water, more water is reabsorbed, and the urine is more concentrated. Less ADH: the urine is dilute.'], ['ibhl', 'The hormone **ADH** makes the cells of the collecting duct put more **aquaporins** into their membranes, so more water is reabsorbed (IB HL D3.3.10).']] }
    ],
    make: function () {
      var NOW = 0, W = 600, H = 470, BY = 236;                                     /* BY: where the cortex ends and the medulla begins */
      /* the nephron itself (its shape, its vessels, its walls) is js/ex-art.js `nephron`: ONE drawing, the same in this film, in station
         5's Nephrons picture and in station 6's picture */
      var NP = A.nephron(), G = NP.G, TUBE = NP.TUBE, U = NP.U, hw = NP.hw, th = NP.th, coff = NP.coff, at = NP.at, KNOT = NP.KNOT, WALLC = NP.WALLC, VESC = NP.VESC, LUM = NP.LUM, VRX = NP.VRX;
      /* the ions of the medulla's tissue (step 4 on): more of them lower down; none where a name stands */
      var NOX = [[0, 236, 110, 270], [0, 372, 236, 470], [150, 284, 300, 318], [398, 274, 532, 308], [380, 304, 518, 338], [350, 394, 518, 426]];
      var DOTS = (function () {
        function fr(v) { return v - Math.floor(v); }
        var out = [], n = 0, gx, gy;
        for (gy = 252; gy <= 418; gy += 21) for (gx = 12; gx <= 592; gx += 22) {
          n++; var x = gx + (fr(Math.sin(n * 12.9898) * 43758.5453) - .5) * 17, y = gy + (fr(Math.sin(n * 78.233) * 12543.123) - .5) * 16, deep = (y - BY) / (H - BY);
          if (fr(Math.sin(n * 39.425) * 9631.77) > .22 + .7 * deep) continue;
          if (NOX.some(function (b) { return x > b[0] && x < b[2] && y > b[1] && y < b[3]; })) continue;
          out.push([x, y, Math.min(1, Math.abs(x - 360) / 250)]);
        }
        return out;
      })();
      /* a stream: n particles, one after another, from u0 to u1 of the tubule; each may leave the tubule sideways at its own place
         (leave: [first, last] as parts of the way; null: it stays in the tubule) and then rides the capillary on, fading.
         gate (0 to 1): how far the leaving has begun */
      function stream(c, amb, n, speed, u0, u1, leave, share, draw, seed, gate) {
        var g = gate == null ? 1 : gate;
        for (var i = 0; i < n; i++) {
          var k = ((amb * speed + i / n + (seed || 0)) % 1), u = lerp(u0, u1, k), lane = ((i * 7 + 3) % 5 - 2) / 2 * Math.max(0, hw(u) - 3), goes = leave && (i % share.of) < share.n;
          var x0 = goes ? lerp(leave[0], leave[1], ((i * 5 + 2) % 7) / 6) : 2, out = goes ? ease(seg(k, x0, x0 + .16)) * g : 0;
          var p = at(u, lerp(lane, coff(u), out)), al = Math.min(1, k * 9, (1 - k) * 9) * (goes ? 1 - g * seg(k, x0 + .3, x0 + .44) : 1);
          if (al > .02) draw(c, p[0], p[1], al, i);
        }
      }
      /* ---------------------------------------------------------------- the windows */
      /* where a window stands: clear of the part it magnifies and of the key (bottom left on a wide screen). On a phone the picture is
         small: a window is then wider, so its words stay at least 9.6 px on the screen, as the films' other words do (`big`) */
      function look(c) {
        var perUnit = (c.getTransform ? Math.abs(c.getTransform().a) : 1) / (window.devicePixelRatio || 1), need = 9.6 / (perUnit || 1), big = need > 10.5;
        return { big: big, fs: big ? Math.min(20, need) : 9.5, s: big ? 1.3 : 1, pu: perUnit };
      }
      /* FILL: the film fills the picture's column, its key over the picture's lower left (css .mf__fig--fill); else the key stands under it */
      var FILL = false;
      function winRect(kind, big, pu) {
        var low = kind === 'glom' || kind === 'pct' || (big && kind === 'dct');
        /* a low window starts right of the key when the key is on the picture: about 215 px of the screen (the deck session, 9 Dec
           2026: in a narrower window "narrow: blood out", "tissue fluid" and "blood capillary" lay under the key) */
        var kx = big && FILL ? Math.min(290, 215 / (pu || 1) + 6) : 6;
        if (big) return low ? { x: kx, y: 248, w: 510 - kx + (kx > 6 ? 84 : 0), h: 214 } : { x: 6, y: 6, w: 504, h: 206 };
        return low ? { x: 296, y: 254, w: 290, h: 196 } : { x: 6, y: 6, w: 288, h: 204 };   /* above the word 'cortex' */
      }
      /* a name in a window, on a dark ground; fs is its size in the drawing's units */
      function gTag(c, x, y, text, align, col, fs) {
        fs = fs || 13; c.save(); c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; var w = c.measureText(text).width, pd = fs * .31, x0 = align === 'right' ? x - w - 2 * pd : align === 'center' ? x - w / 2 - pd : x;
        c.fillStyle = 'rgba(8,16,26,.8)'; D.rr(c, x0, y - fs * .77, w + 2 * pd, fs * 1.54, fs * .3); c.fill();
        c.fillStyle = col || '#F2F6FA'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, x0 + pd, y + .5); c.restore();
      }
      function winFrame(c, R, title, fs, from, paint) {
        var hT = Math.round(fs + 9);
        A.callout(c, from, R);
        A.panel(c, R, function () {
          var g = c.createLinearGradient(0, R.y + hT, 0, R.y + R.h); g.addColorStop(0, '#174766'); g.addColorStop(1, '#0F3049'); c.fillStyle = g; c.fillRect(R.x, R.y + hT, R.w, R.h - hT);
          paint(R.x, R.y + hT, R.w, R.h - hT);
          c.fillStyle = 'rgba(8,16,26,.9)'; c.fillRect(R.x, R.y, R.w, hT);
          c.fillStyle = '#F2F6FA'; c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(title, R.x + 8, R.y + hT / 2 + .5);
        });
      }
      /* steps 1 and 2: WHY the pressure is high, and what it does (Daniel, 9 Dec 2026: make clear where the blood pressure is high,
         "because the efferent vessel is narrower than the afferent", and that this high pressure causes the filtration, in the
         animation and not only in the words). The glomerulus magnified: the vessel that brings the blood in is wide and the vessel that
         takes it out is narrow, each with a bar across it; so the blood in the knot is at a high pressure (marks pressing outwards);
         then (step 2) the pressure forces water, glucose, urea and ions out through the capillary wall into the capsule, while the red
         cells and the protein stay in the blood. Each part comes in its turn */
      function glomWindow(c, t, amb) {
        var a0 = span(t, 8, 24, .45); if (a0 <= .01) return;
        var L = look(c), fs = L.fs, s = L.s, R = winRect('glom', L.big, L.pu);
        c.save(); c.globalAlpha *= a0;
        winFrame(c, R, 'The glomerulus, magnified', fs, [G.cx + G.R * .45, G.cy + G.R * .6], function (X, Y, Wd, Hd) {
          /* the knot: one loop of capillary in the capsule's space; the wide vessel joins it at the top left, the narrow one leaves at
             the bottom left */
          var cx = X + Wd * .6, cy = Y + Hd * .53, rx = Wd * (L.big ? .25 : .22), ry = Hd * .3, tw = 20 * s, yIn = cy - ry * .72, yOut = cy + ry * .72, xJ = cx - rx * .72;
          var LOOP = []; for (var i = 0; i <= 60; i++) { var an = -2.35 + i / 60 * (TAU - 1.4); LOOP.push([cx + rx * Math.cos(an), cy + ry * Math.sin(an)]); }
          var IN = [[X - 8, yIn], [xJ - 4, yIn], LOOP[0]], OUT = [LOOP[LOOP.length - 1], [xJ - 4, yOut], [X - 8, yOut]];
          var wIn = 30 * s, wOut = 12 * s;
          /* every wall first, then every lumen, so the three join as one vessel with no seam; the loop's round ends fill the corner
             where a straight vessel meets it */
          var TUBES = [[IN, wIn, 'butt'], [OUT, wOut, 'butt'], [LOOP, tw, 'round']];
          c.lineJoin = 'round';
          TUBES.forEach(function (q) { D.trace(c, q[0]); c.lineCap = q[2]; c.strokeStyle = '#F2B9AC'; c.lineWidth = q[1] + 5 * s; c.stroke(); });
          TUBES.forEach(function (q) { D.trace(c, q[0]); c.lineCap = q[2]; c.strokeStyle = '#C93E36'; c.lineWidth = q[1]; c.stroke(); });
          /* the blood: red cells in from the left in the wide vessel, round the loop, and out in single file in the narrow one; the
             protein stays in the loop */
          var all = IN.concat(LOOP.slice(1)).concat(OUT.slice(1)), Lall = 0, LS = [0];
          for (i = 1; i < all.length; i++) { Lall += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]); LS.push(Lall); }
          function atL(d) { for (var j = 1; j < all.length; j++) if (d <= LS[j]) { var q = (d - LS[j - 1]) / (LS[j] - LS[j - 1] || 1); return [lerp(all[j - 1][0], all[j][0], q), lerp(all[j - 1][1], all[j][1], q), Math.atan2(all[j][1] - all[j - 1][1], all[j][0] - all[j - 1][0])]; } return all[all.length - 1].concat([0]); }
          for (i = 0; i < 9; i++) { var d = ((amb * 34 * s + i * Lall / 9) % Lall), q = atL(d); P.rbc(c, q[0], q[1], 6.4 * s, Math.min(1, d / 30, (Lall - d) / 30), q[2], true); }
          P.protein(c, cx + rx * .98, cy + 4 * s, 4.6 * s, 1, 5, 3, amb * .3 + 1.57);
          /* 1, 2: a bar across each vessel, with its width in words */
          function bar(x, y, w, al) { if (al <= .01) return; c.save(); c.globalAlpha *= al; c.strokeStyle = '#FFF3C4'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x, y - w / 2 - 3 * s); c.lineTo(x, y + w / 2 + 3 * s); c.moveTo(x - 4 * s, y - w / 2 - 3 * s); c.lineTo(x + 4 * s, y - w / 2 - 3 * s); c.moveTo(x - 4 * s, y + w / 2 + 3 * s); c.lineTo(x + 4 * s, y + w / 2 + 3 * s); c.stroke(); c.restore(); }
          var aW = fin(t, 8.8, .4), aN = fin(t, 9.8, .4), aP = fin(t, 10.8, .4), aF = fin(t, 16.4, .5), lift = fs * .77 + 4 * s;
          bar(X + 26 * s, yIn, wIn, aW); bar(X + 26 * s, yOut, wOut, aN);
          if (aW > .01) { c.save(); c.globalAlpha *= aW; gTag(c, X + 18 * s, yIn - wIn / 2 - lift, 'wide: blood in', 0, 0, fs); c.restore(); }
          if (aN > .01) { c.save(); c.globalAlpha *= aN; gTag(c, X + 18 * s, yOut + wOut / 2 + lift, 'narrow: blood out', 0, 0, fs); c.restore(); }
          /* 3: so the blood in the knot is at a high pressure: the same marks as on the glomerulus, pressing outwards */
          if (aP > .01) {
            var pu = 1 + .06 * Math.sin(amb * 5);
            c.save(); c.globalAlpha *= aP; c.strokeStyle = '#FFF3C4'; c.lineCap = 'round';
            [-.9, -.3, .3, .9].forEach(function (an) { c.lineWidth = 2.6 * s; c.beginPath(); c.ellipse(cx, cy, (rx + tw / 2 + 6 * s) * pu, (ry + tw / 2 + 6 * s) * pu, 0, an - .16, an + .16); c.stroke(); });
            c.restore();
            c.save(); c.globalAlpha *= aP; gTag(c, cx - 22 * s, cy, 'high pressure', 'center', '#FFF3C4', fs); c.restore();
          }
          /* 4 (step 2): the pressure forces small particles out through the capillary wall into the capsule, each along a short arrow;
             the red cells and the protein are too large and stay */
          if (aF > .01) {
            var KIND = [function (x, y, al) { P.water(c, x, y, 4 * s, al, .4); }, function (x, y, al) { P.glucose(c, x, y, 5.6 * s, al, .3); }, function (x, y, al) { P.urea(c, x, y, 5.4 * s, al); }, function (x, y, al) { P.ion(c, x, y, 3.4 * s, al); }];
            for (i = 0; i < 8; i++) {
              var an2 = -.72 + (i % 4) * .44 + (i > 3 ? .2 : 0), u = (amb * .45 + i / 8) % 1, reach = 40 * s;
              var sx = cx + (rx + tw / 2) * Math.cos(an2), sy = cy + (ry + tw / 2) * Math.sin(an2), ex = Math.min(cx + (rx + reach + 6 * s) * Math.cos(an2), X + Wd - 9 * s), ey = Math.max(Y + 9 * s, Math.min(Y + Hd - 9 * s, cy + (ry + reach) * Math.sin(an2)));
              KIND[i % 4](lerp(cx + (rx - 4 * s) * Math.cos(an2), ex, ease(u)), lerp(cy + (ry - 4 * s) * Math.sin(an2), ey, ease(u)), aF * Math.min(1, u * 8, (1 - u) * 6));
              if (i < 4) arrow(c, [lerp(sx, ex, .35), lerp(sy, ey, .35)], [lerp(sx, ex, .85), lerp(sy, ey, .85)], '#9FD0EE', s, aF * .9);
            }
            c.save(); c.globalAlpha *= aF; gTag(c, X + Wd - 6, Y + Hd - fs * .77 - 4, 'filtrate', 'right', '#CFE8F7', fs); c.restore();
          }
        });
        c.restore();
      }
      function arrow(c, A0, B0, col, s, al) {
        if (al <= .01) return; var ah = Math.atan2(B0[1] - A0[1], B0[0] - A0[0]);
        c.save(); c.globalAlpha *= al; c.strokeStyle = col; c.lineWidth = 2.8 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(A0[0], A0[1]); c.lineTo(B0[0], B0[1]);
        c.moveTo(B0[0], B0[1]); c.lineTo(B0[0] - 6 * s * Math.cos(ah - .45), B0[1] - 6 * s * Math.sin(ah - .45));
        c.moveTo(B0[0], B0[1]); c.lineTo(B0[0] - 6 * s * Math.cos(ah + .45), B0[1] - 6 * s * Math.sin(ah + .45)); c.stroke(); c.restore();
      }
      /* steps 3 to 7: the wall of the part, magnified, in four layers from the top: the filtrate in the tubule, the cells of the wall,
         the tissue between (in the medulla: its ions), the blood in a capillary. cols: one column for each particle that the step
         moves, each [kind, process, end]: 'at' active transport (amber), 'osm' osmosis (blue), '' no process named (white), 'no' it
         cannot cross (water at the ascending limb: it meets the wall and goes back, at a red cross); end 'medulla': it stays in the
         medulla's tissue (the ions of the ascending limb), else it goes on into the blood. stays: a substance that flows on along the
         tubule */
      var WALL = {
        pct: { t0: 24, t1: 34, title: 'Proximal convoluted tubule: its wall', from: function () { var u = TUBE.near([240, 152]); return at(u, coff(u) - 4); },
          cols: [['glucose', 'at'], ['amino', 'at'], ['water', 'osm'], ['ion', '']], stays: 'urea', micro: true, mito: true },
        asc: { t0: 43, t1: 52, title: 'Ascending limb: its wall', from: function () { return at(TUBE.near([372, 300]), 0); },
          cols: [['ion', 'at', 'medulla'], ['ion', 'at', 'medulla'], ['water', 'no'], ['water', 'no']], medulla: 1, mito: true },
        desc: { t0: 34, t1: 43, title: 'Descending limb: its wall', from: function () { return at(TUBE.near([322, 300]), 0); },
          cols: [['water', 'osm'], ['water', 'osm'], ['water', 'osm']], medulla: 1, thin: true },
        dct: { t0: 52, t1: 59, title: 'Distal convoluted tubule: its wall', from: function () { return at(TUBE.near([455, 154]), 0); },
          cols: [['ion', ''], ['water', 'osm']], stays: 'urea' },
        duct: { t0: 59, t1: 68, title: 'Collecting duct: its wall', from: function () { return [536, 320]; },
          cols: [['water', 'osm'], ['water', 'osm']], stays: 'urea', medulla: 1 }
      };
      var PCOL = { at: '#F5A623', osm: '#9FD0EE', '': '#E8EEF4', no: '#9FD0EE' }, PWORD = { at: 'active transport', osm: 'osmosis' };
      function part(c, kind, x, y, s, al, rot) {
        if (kind === 'glucose') P.glucose(c, x, y, 7 * s, al, .3); else if (kind === 'amino') P.amino(c, x, y, 5.6 * s, al, -1.2);
        else if (kind === 'water') P.water(c, x, y, 5.4 * s, al, rot || 0); else if (kind === 'ion') P.ion(c, x, y, 4.4 * s, al); else P.urea(c, x, y, 6.6 * s, al);
      }
      function wallWindow(c, t, amb, id) {
        var Wk = WALL[id], a0 = span(t, Wk.t0, Wk.t1, .45); if (a0 <= .01) return;
        var L = look(c), fs = L.fs, s = L.s, R = winRect(id, L.big, L.pu);
        c.save(); c.globalAlpha *= a0;
        winFrame(c, R, Wk.title, fs, Wk.from(), function (X, Y, Wd, Hd) {
          /* the four layers */
          var y1 = Y + Hd * .3, y2 = Y + Hd * .55, y3 = Y + Hd * .74, yE = Y + Hd, TW = fs * .56 * 15 + 14, x0 = X + TW, x1 = X + Wd - 8 * s, i, k;
          c.fillStyle = LUM; c.fillRect(X, Y, Wd, y1 - Y);
          /* the cells of the wall: their outer edges, each with its nucleus; microvilli on the proximal tubule's cells, many
             mitochondria where ions are moved by active transport; a thin wall (the descending limb) is drawn thinner */
          var wy1 = Wk.thin ? y1 + (y2 - y1) * .3 : y1, cwid = 30 * s;
          c.fillStyle = WALLC.fill; c.fillRect(X, wy1, Wd, y2 - wy1); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(X, wy1, Wd, 4 * s);
          c.strokeStyle = WALLC.line; c.lineWidth = 1.1; c.beginPath(); for (k = X + cwid; k < X + Wd; k += cwid) { c.moveTo(k, wy1); c.lineTo(k, y2); } c.stroke();
          for (k = X + cwid / 2; k < X + Wd; k += cwid) { c.beginPath(); c.ellipse(k, (wy1 + y2) / 2, 5.5 * s, (y2 - wy1) * .2, 0, 0, TAU); c.fillStyle = WALLC.nucleus; c.fill();
            if (Wk.mito) { D.mito(c, k - 9 * s, y2 - (y2 - wy1) * .22, 9 * s, 4 * s, .3); D.mito(c, k + 8 * s, wy1 + (y2 - wy1) * .24, 9 * s, 4 * s, -.4); } }
          if (Wk.micro) for (k = X + 1; k < X + Wd - 2; k += 4.4 * s) { D.rr(c, k, wy1 - 8 * s, 2.6 * s, 9 * s, 1.2 * s); c.fillStyle = '#EDBB73'; c.fill(); }
          c.strokeStyle = WALLC.edge; c.lineWidth = 1.3; c.beginPath(); c.moveTo(X, wy1); c.lineTo(X + Wd, wy1); c.moveTo(X, y2); c.lineTo(X + Wd, y2); c.stroke();
          /* the tissue between: in the medulla, its ions; more of them in the steps of the loop and the duct */
          c.fillStyle = Wk.medulla ? '#10283C' : '#163C56'; c.fillRect(X, y2, Wd, y3 - y2);
          if (Wk.medulla) for (k = 0; k < 26; k++) { var dx = X + (k + .5) / 26 * Wd + Math.sin(k * 7.1) * 4, dy = y2 + (y3 - y2) * (.2 + .6 * ((k * 37 % 10) / 10)); P.ion(c, dx, dy, 2.6 * s, .75); }
          /* the blood in a capillary */
          c.fillStyle = VESC.fill; c.fillRect(X, y3, Wd, yE - y3); c.strokeStyle = VESC.wall; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(X, y3); c.lineTo(X + Wd, y3); c.stroke();
          /* the layers' names, at the left */
          var tx = X + 5 * s;
          gTag(c, tx, (Y + y1) / 2, 'filtrate', 0, '#CFE8F7', fs);
          /* the proximal tubule's cells name what the words name: their microvilli (the fringe) and their mitochondria */
          if (Wk.micro) { gTag(c, tx, wy1 - 2 * s, 'microvilli', 0, '#FFE3B0', fs); gTag(c, tx, (wy1 + y2) / 2 + 6 * s, 'mitochondria', 0, 0, fs); }
          else gTag(c, tx, (wy1 + y2) / 2, 'wall', 0, 0, fs);
          gTag(c, tx, (y2 + y3) / 2, Wk.medulla ? 'medulla' : 'tissue fluid', 0, 0, fs);
          gTag(c, tx, (y3 + yE) / 2, 'blood capillary', 0, '#FFE1DC', fs);
          /* the columns: each particle crosses every layer along its arrow, then flows on in the blood. Their clock is the ambient one,
             which runs with the film and on while the step waits for Next, as the urea's does: on the step's own clock they stopped
             part of the way across while the urea flowed on (Daniel, 9 Dec 2026: "the urea keeps moving, but the glucose, amino acids,
             and water kind of stop"). In a still (Reduce motion) the two clocks are one: every one is part of the way across */
          var n = Wk.cols.length, cw = (x1 - x0) / n, groups = [];
          /* a process word under columns that end in the medulla stands at the foot of the tissue, and their arrows end above it:
             the word had stood on the arrowheads themselves, so the ions' way into the medulla could not be seen (Daniel, 9 Dec
             2026: "be careful with labels that also might be hiding something critical, like ... the arrowheads") */
          var tagY = y3 - fs * .92 * .77 - 3 * s, yMed = Math.max(y2 + 6 * s, Math.min((y2 + y3) / 2, tagY - fs * .92 * .77 - 6 * s));
          Wk.cols.forEach(function (col, j) {
            var cx = x0 + cw * (j + .5), kind = col[0], pr = col[1], kk = (((amb - Wk.t1) * .3 + .3 + j / n * .3) % 1 + 1) % 1, al = Math.min(1, kk * 8, (1 - kk) * 6);
            var yA = Y + (y1 - Y) * .62, inMed = col[2] === 'medulla', yB = inMed ? yMed : (y3 + yE) / 2;
            if (pr === 'no') {
              /* it meets the wall and goes back: the wall is not permeable to water */
              var hit = wy1 - 6 * s, yy = kk < .5 ? lerp(yA, hit, ease(seg(kk, .08, .5))) : lerp(hit, yA, ease(seg(kk, .5, .9)));
              part(c, kind, cx, yy, s, al, j);
              c.save(); c.strokeStyle = '#FF6B5E'; c.lineWidth = 2.6 * s; c.lineCap = 'round'; var xs = 5 * s, ys = wy1 + 6 * s;
              c.beginPath(); c.moveTo(cx - xs, ys - xs); c.lineTo(cx + xs, ys + xs); c.moveTo(cx + xs, ys - xs); c.lineTo(cx - xs, ys + xs); c.stroke(); c.restore();
            } else {
              arrow(c, [cx + 9 * s, yA + 2 * s], [cx + 9 * s, inMed ? yB - 2 * s : y3 - 3 * s], PCOL[pr], s, .9);
              var yy2 = lerp(yA, yB, ease(seg(kk, .08, .62))), xx2 = cx + (inMed ? 0 : Math.max(0, kk - .62) * cw * 1.6);
              part(c, kind, xx2, yy2, s, al, j);
            }
            var gl = groups[groups.length - 1];
            if (gl && gl.pr === pr) gl.b = j; else groups.push({ pr: pr, a: j, b: j, med: inMed });
          });
          /* the process under each group of columns, in the tissue between; the cross's words in the filtrate */
          groups.forEach(function (g) {
            var gx = x0 + cw * (g.a + g.b + 1) / 2;
            if (PWORD[g.pr]) gTag(c, gx + 4 * s, g.med ? tagY : (y2 + y3) / 2, PWORD[g.pr], 'center', PCOL[g.pr], fs * .92);
            if (g.pr === 'no') gTag(c, gx, Y + fs * .77 + 3, 'water cannot pass', 'center', '#FFD2CC', fs * .92);
          });
          /* what stays: it flows on along the tubule, in the filtrate */
          if (Wk.stays) for (k = 0; k < 2; k++) { var ku = (amb * .12 + k / 2) % 1; part(c, Wk.stays, lerp(x0 - 6 * s, X + Wd + 8 * s, ku), Y + (y1 - Y) * .78, s, Math.min(1, ku * 6, (1 - ku) * 6)); }
        });
        c.restore();
      }
      var o = clocks({
        W: W, H: H,
        fit: function (a) { W = a ? Math.max(600, Math.round(H * a)) : 600; this.W = W; FILL = !!a; },
        /* room at each side for names: beside the two limbs; else left of the collecting duct */
        margins: function () { var DX = (W - 600) / 2; return NOW >= 34 && NOW < 52 ? [DX + 296, W - (DX + 398)] : [DX + 514, 20]; },
        draw: function (c, t) {
          var amb = this.amb, DX = (W - 600) / 2; NOW = t;
          function lit(a, b) { return span(t, a, b, .6); }
          screen(c, W, H, '#11283C', '#0A1826', function () {
            c.save(); c.translate(DX, 0);
            /* the two regions (at the start of the loop's first step, the descending limb's, the medulla's tone deepens and its ions are
               drawn in its tissue, more of them deeper down: the high concentration that draws the water), then the nephron */
            NP.ground(c, -DX, W - DX, .35 + .65 * fin(t, 34.2, 2.4));
            if (t > 34.2) DOTS.forEach(function (q) { var ad = fin(t, 34.4 + 2.2 * q[2], .9) * .62; if (ad > .02) P.ion(c, q[0], q[1], 1.9, ad); });
            NP.body(c, { urine: fin(t, 61, 4) });
            /* the part this step is about is lit: a soft light along its stretch of the tubule */
            /* (layers of a wide, faint line, never the canvas's blur filter: an iPad's browser has none) */
            function glow(u0, u1, a) { if (a <= .01 || u1 - u0 < .004) return; var pts = TUBE.part(u0, u1).pts; c.save(); c.strokeStyle = '#FFE9A8'; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
              [[40, .045], [32, .06], [25, .07]].forEach(function (g) { c.globalAlpha = a * g[1]; c.lineWidth = g[0]; D.trace(c, pts); c.stroke(); }); c.restore(); }
            var sweep = t < 8 ? ease(seg(t, .6, 6.4)) : 0;
            if (t < 8.6) glow(Math.max(0, sweep - .14), sweep, (1 - fin(t, 7.4, .6)) * seg(t, .6, 1.2));
            glow(0, U.pct1, lit(24, 34)); glow(U.pct1, U.bend + .012, lit(34, 43)); glow(U.bend - .012, U.lh1, lit(43, 52)); glow(U.lh1, U.dct1, lit(52, 59)); glow(U.cd0 - .02, 1, lit(59, 68));
            var aG = lit(8, 24);
            if (aG > .01) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#FFE9A8'; [[10, .05], [6, .06], [2, .07]].forEach(function (g) { c.globalAlpha = aG * g[1]; c.beginPath(); c.arc(G.cx, G.cy, G.R + g[0], 0, TAU); c.fill(); }); c.restore(); }
            /* ---- steps 2 and 3: the blood in the knot (red cells and proteins go round it and stay in it); in step 3 small particles
               cross to the capsule */
            if (aG > .01) {
              for (var r = 0; r < 4; r++) { var ln = KNOT[r % 3], kr = (amb * .16 + r / 4) % 1, q = ln.at(kr); P.rbc(c, q[0], q[1], 5.2, aG * Math.min(1, kr * 8, (1 - kr) * 8), ln.dir(kr), true); }
              for (var pr = 0; pr < 2; pr++) { var lp = KNOT[(pr + 1) % 3], kp = (amb * .12 + pr / 2 + .2) % 1, qp = lp.at(kp); P.protein(c, qp[0], qp[1], 3.4, aG * Math.min(1, kp * 8, (1 - kp) * 8), 5, pr + 3, kp * 4); }
            }
            var a1 = lit(16, 24);
            if (a1 > .01) {
              var KIND = [P.glucose, P.urea, P.ion, P.amino, P.water, P.urea, P.ion, P.glucose, P.water, P.ion, P.amino, P.urea], SIZE = [4.6, 3.6, 2.4, 3.6, 3, 3.6, 2.4, 4.6, 3, 2.4, 3.6, 3.6];
              for (var s1i = 0; s1i < 12; s1i++) {
                var kf = (amb * .11 + s1i / 12) % 1, ang = (s1i * 137.5) * Math.PI / 180, ro = lerp(10, G.R - 9, ease(seg(kf, 0, .5))), mv = ease(seg(kf, .55, 1));
                var px = lerp(G.cx + Math.cos(ang) * ro, 136, mv), py = lerp(G.cy + Math.sin(ang) * ro, 112, mv);
                KIND[s1i](c, px, py, SIZE[s1i], a1 * Math.min(1, kf * 7, (1 - kf) * 7), KIND[s1i] === P.amino ? -1.2 : (KIND[s1i] === P.glucose ? .3 : undefined));
              }
            }
            /* ---- step 4: the proximal convoluted tubule. All of the glucose and amino acids leave; most water; some ions; urea stays */
            var a2 = lit(24, 34);
            if (a2 > .01) {
              stream(c, amb, 4, .07, .01, U.pct1, [.12, .5], { of: 1, n: 1 }, function (cc, x, y, al) { P.glucose(cc, x, y, 4.6, al * a2, .3); }, 0);
              stream(c, amb, 3, .07, .01, U.pct1, [.2, .55], { of: 1, n: 1 }, function (cc, x, y, al) { P.amino(cc, x, y, 3.6, al * a2, -1.2); }, .13);
              stream(c, amb, 6, .07, .01, U.pct1, [.25, .62], { of: 3, n: 2 }, function (cc, x, y, al, i) { P.water(cc, x, y, 3, al * a2, i); }, .31);
              stream(c, amb, 6, .07, .01, U.pct1, [.3, .6], { of: 3, n: 1 }, function (cc, x, y, al) { P.ion(cc, x, y, 2.4, al * a2); }, .47);
              stream(c, amb, 4, .07, .01, U.pct1, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a2); }, .61);
            }
            /* ---- step 6: the ascending limb. Ions are moved out into the medulla's tissue; the water in it stays (its wall is not
               permeable to water) */
            var a3 = lit(43, 52);
            if (a3 > .01) {
              for (var j = 0; j < 6; j++) {
                var kj = (amb * .06 + j / 6) % 1, uj = lerp(U.bend + .035, U.medA - .012, ((j * 5) % 6) / 5), go = ease(seg(kj, 0, .42)), cross = ease(seg(kj, .42, .64));
                var pj = at(lerp(U.bend - .012, uj, go), lerp(((j * 7 + 3) % 5 - 2) * .8, -(hw(uj) + th(uj) + 5 + (j % 3) * 4.5), cross));
                P.ion(c, pj[0], pj[1], 2.4, a3 * Math.min(1, kj * 10) * (1 - seg(kj, .86, 1)));
              }
              stream(c, amb, 3, .05, U.bend, U.lh1, null, null, function (cc, x, y, al, i) { P.water(cc, x, y, 3, al * a3, i); }, .1);
              stream(c, amb, 3, .05, U.bend, U.lh1, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a3); }, .43);
            }
            /* ---- step 5: the descending limb. Water leaves, by osmosis, into the medulla and the capillary; urea and ions flow on */
            var a3d = lit(34, 43);
            if (a3d > .01) {
              stream(c, amb, 6, .055, U.pct1, U.bend, [.2, .6], { of: 3, n: 2 }, function (cc, x, y, al, i) { P.water(cc, x, y, 3, al * a3d, i); }, 0);
              stream(c, amb, 3, .05, U.pct1, U.bend, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a3d); }, .23);
              stream(c, amb, 2, .05, U.pct1, U.bend, null, null, function (cc, x, y, al) { P.ion(cc, x, y, 2.4, al * a3d); }, .37);
            }
            /* ---- step 7: the distal convoluted tubule. A few more ions and a little more water */
            var a4 = lit(52, 59);
            if (a4 > .01) {
              stream(c, amb, 4, .07, U.lh1, U.dct1, [.2, .6], { of: 2, n: 1 }, function (cc, x, y, al) { P.ion(cc, x, y, 2.4, al * a4); }, 0);
              stream(c, amb, 4, .07, U.lh1, U.dct1, [.25, .6], { of: 2, n: 1 }, function (cc, x, y, al, i) { P.water(cc, x, y, 3, al * a4, i); }, .2);
              stream(c, amb, 4, .07, U.lh1, U.dct1, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a4); }, .4);
            }
            /* ---- step 8: the collecting duct. Water leaves by osmosis, across the medulla's tissue into the capillary beside the duct
               (two molecules in three: the volume varies with the body's need); urea, the other water and the ions are the urine */
            var a5 = lit(59, 68);
            if (a5 > .01) {
              for (var w5 = 0; w5 < 6; w5++) {
                var kw = (amb * .08 + w5 / 6) % 1, uw = lerp(U.cd0 + .01, .97, kw), g5 = w5 % 3 < 2, x5 = .2 + ((w5 * 5 + 1) % 6) / 6 * .3, ow = g5 ? ease(seg(kw, x5, x5 + .16)) : 0;
                var pw = at(uw, lerp((w5 % 3 - 1) * 2.4, -(VRX - 536), ow)); P.water(c, pw[0], pw[1], 3, a5 * Math.min(1, kw * 9, (1 - kw) * 9) * (g5 ? 1 - seg(kw, x5 + .34, x5 + .5) : 1), w5);
              }
              stream(c, amb, 5, .06, U.cd0, 1, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a5); }, .15);
              /* an ion has a dark ring here, so it is seen on the yellow of the urine */
              stream(c, amb, 4, .06, U.cd0, 1, null, null, function (cc, x, y, al) { P.ion(cc, x, y, 2.4, al * a5); cc.save(); cc.globalAlpha *= al * a5; cc.beginPath(); cc.arc(x, y, 3, 0, TAU); cc.strokeStyle = 'rgba(15,30,45,.85)'; cc.lineWidth = .9; cc.stroke(); cc.restore(); }, .4);
            }
            /* the windows, over everything */
            glomWindow(c, t, amb);
            ['pct', 'asc', 'desc', 'dct', 'duct'].forEach(function (id) { wallWindow(c, t, amb, id); });
            c.restore();
          });
        },
        labels: function (t) {
          var DX = (W - 600) / 2, out = []; NOW = t;
          function nm2(id, text, q, side) { out.push({ id: id, text: text, x: q[0] + DX, y: q[1], side: side }); }
          var pGl = [71, 96], pBc = [124, 85], pPct = at(TUBE.near([296, 66]), 0), pDct = at(TUBE.near([455, 154]), 0), pLoop = at(U.bend, 0), pCd = [536, 320];
          if (t < 8) {
            /* named one after another, in the order the filtrate meets them */
            if (t >= .8) nm2('gl', 'glomerulus', pGl, 'T'); if (t >= 1.4) nm2('bc', 'Bowman’s capsule', pBc, 'T');
            if (t >= 2.4) nm2('pct', 'proximal convoluted tubule', pPct, 'T'); if (t >= 3.8) nm2('lh', 'loop of Henle', pLoop, 'B');
            if (t >= 5) nm2('dct', 'distal convoluted tubule', pDct, 'T'); if (t >= 6) nm2('cd', 'collecting duct', pCd, 'L');
          } else if (t < 24) { nm2('gl', 'glomerulus', pGl, 'T'); nm2('bc', 'Bowman’s capsule', pBc, 'T'); }
          else if (t < 34) { nm2('pct', 'proximal convoluted tubule', pPct, 'T'); }
          else if (t < 43) { nm2('dl', 'descending limb', [322, 300], 'L'); if (t >= 35) nm2('hi', 'high concentration of ions', [444, 384], 'B'); }
          else if (t < 52) { nm2('al', 'ascending limb', [372, 290], 'R'); nm2('hi', 'high concentration of ions', [444, 384], 'B'); }
          else if (t < 59) { nm2('dct', 'distal convoluted tubule', pDct, 'T'); }
          else { nm2('cd', 'collecting duct', pCd, 'L'); nm2('ur', 'urine, to the pelvis', [536, 410], 'L'); nm2('cap', 'blood capillary', [VRX, 222], 'T'); }
          return out;
        },
        keyNow: function (t) { return t < 8 ? [] : t < 16 ? ['rbcD', 'protein'] : t < 24 ? ['rbcD', 'protein', 'gluH', 'amino', 'ureaD', 'ionS', 'h2o'] : t < 34 ? ['gluH', 'amino', 'ureaD', 'ionS', 'h2o'] : ['ureaD', 'ionS', 'h2o']; }
      });
      return o;
    }
  }));

  /* =============================================================== 6. More water, less water (station `urine`) */
  var DAYS = [{ name: 'a usual day', vol: 1500, tone: [233, 205, 85] }, { name: 'after drinking more water', vol: 2500, tone: [246, 236, 170] }, { name: 'a hot day, or exercise', vol: 750, tone: [191, 156, 34] }];   /* 750 since 5 Dec 2026 (it was 800): the same 12 urea in half the usual volume is twice the usual concentration, station 7's picture's 120 for the usual 60; 2500 gives its 36 */   /* a deeper straw, never glucose's amber (the main session, 5 Dec 2026) */
  L.add('waterfilm', Film({
    title: 'More water, less water',
    aria: 'A collecting duct reabsorbs water. On a usual day the kidneys make about 1.5 litres of urine. After drinking a large volume of water, they reabsorb less water and make a larger volume of paler, more dilute urine. On a hot day, or during exercise, they reabsorb more water and make a smaller volume of darker, more concentrated urine. The urea is the same each day.',
    credit: 'Drawn for this lab. The volumes are typical for an adult in a day.',
    pills: [['v', 'Urine in a day:']],
    key: [['h2o', 'water molecule, reabsorbed'], ['capB', 'blood capillary'], ['ureaD', 'urea'], ['urineL', 'urine']],
    M: [0, 7, 14, 21],
    steps: [
      { t: 0, h: 'A usual day', p: [['ig', 'The kidneys reabsorb the water the body needs and excrete the **excess**. On a usual day they make about **1.5 litres** of urine.']] },
      { t: 7, h: 'More water than the body needs', p: [['ig', 'After you drink a large volume of water, the kidneys **reabsorb less water**, so they make a **larger volume** of **more dilute** urine, pale in colour.', 'card']] },
      { t: 14, h: 'Less water than the body needs', p: [['ig', 'On a hot day, or during exercise, more water is lost by **sweating**. The kidneys **reabsorb more water**, so they make a **smaller volume** of **more concentrated** urine, darker yellow.', 'card'], ['ibhl', 'More **antidiuretic hormone** (ADH) puts more **aquaporins** into the collecting ducts (D3.3.10).']] }
    ],
    make: function () {
      var W = 560, H = 460, DX = 0;
      function day(t) { return t < 7 ? 0 : t < 14 ? 1 : 2; }
      var VDC = [0, .5, .25, .75, .125, .625, .375, .875, .0625, .5625, .3125];
      /* the duct's two walls (their faces on its liquid), and the colours of the nephron film's wall */
      var DUCTL = D.line([[40, 10], [40, H - 20]]), DUCTR = D.line([[110, 10], [110, H - 20]]), BCAPL = D.line([[19, 10], [19, H - 20]]), BCAPR = D.line([[131, 10], [131, H - 20]]);
      var DWALL = { fill: '#E3A552', line: 'rgba(118,66,12,.8)', nucleus: 'rgba(112,58,12,.85)', edge: '#8A5416', inner: '#F4CB8C' };
      return clocks({
        W: W, H: H,
        /* the whole column, the drawing centred: its key stands at the lower right, beside the cylinders, never under them */
        fit: function (a) { W = a ? Math.max(560, Math.round(H * a)) : 560; this.W = W; DX = (W - 560) / 2; },
        draw: function (c, t) {
          var amb = this.amb;
          screen(c, W, H, '#16283A', '#0E1D2E', function () {
            c.save(); c.translate(DX, 0);
            /* the collecting duct in the medulla, water leaving it (more or fewer molecules a second): each molecule crosses the wall
               whole and fades only once it is out of the duct */
            var X = 40, Y = 40, Wd = 70, Hd = H - 90;
            /* a stretch of the duct, cut lengthways, in the tissue of the medulla: its wall one cell thick (the nephron film's own
               wall), its liquid deeper in colour towards the walls */
            c.save(); D.rr(c, X - 30, Y - 10, Wd + 60, Hd + 20, 10); c.clip();
            var gT = c.createLinearGradient(X - 30, 0, X + Wd + 30, 0); gT.addColorStop(0, '#33303E'); gT.addColorStop(.5, '#3E3443'); gT.addColorStop(1, '#33303E'); c.fillStyle = gT; c.fillRect(X - 30, Y - 10, Wd + 60, Hd + 20);
            var gD = c.createLinearGradient(X, 0, X + Wd, 0); gD.addColorStop(0, '#1F587E'); gD.addColorStop(.3, '#2E76A4'); gD.addColorStop(.7, '#2E76A4'); gD.addColorStop(1, '#1F587E'); c.fillStyle = gD; c.fillRect(X, Y - 10, Wd, Hd + 20);
            D.cellWall(c, DUCTL, 9, 15, DWALL); D.cellWall(c, DUCTR, -9, 15, DWALL);
            /* a blood capillary at each side: the water that is reabsorbed enters the blood (it had faded in a dark band: the independent
               review, 5 Dec 2026) */
            D.vessels(c, [{ ln: BCAPL, w: 13 }, { ln: BCAPR, w: 13 }], { wall: '#F2B9AC', fill: '#C8403F', wallW: 1.4, shine: .16 });
            c.restore();
            /* the rate changes with the day: each molecule keeps its own place in the cycle (spread for any count: the van der Corput
               order), so a change of rate fades molecules in or out over 1.5 s and none jumps (the motion probe, 5 Dec 2026) */
            var RATE = [6, 3, 11], dn = day(t), rNow = dn === 0 ? RATE[0] : lerp(RATE[dn - 1], RATE[dn], ease(seg(t, dn * 7, dn * 7 + 1.5)));
            for (var i = 0; i < 11; i++) { var vis = clamp(rNow - i, 0, 1); if (vis <= .01) continue; var k = ((amb * .7 + VDC[i]) % 1), side = i % 2 ? 1 : -1, x = X + Wd / 2 + side * k * (Wd / 2 + 21), y = Y + 30 + i * (Hd - 60) / 10;   /* each ends in a capillary; a row each, so none lies on another */ P.water(c, x, y, 6.5, vis * Math.min(1, k / .08) * (1 - seg(k, .78, 1))); }
            /* each day's urine in its own measuring cylinder, side by side: each fills in its own step and the earlier ones stay, so the
               last still compares all three (one cylinder that rose and fell had looked like stored urine losing water: the educator's
               review, 5 Dec 2026); the same 12 urea in each. They stand left of the key, in the picture's lower right */
            var CY = 36, CH = H - 80, CW = 50, GAP = 12, CX0 = 168, now = day(t);
            c.fillStyle = '#EAF2FA'; c.font = '500 12px Inter, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
            /* the scale: numbers only, its unit written once above it (a lone "l" read as "I": audit 4); faint lines across all three */
            for (var v = 0; v <= 3000; v += 500) { var yy = CY + CH * (1 - v / 3000); c.fillRect(CX0 - 8, yy, 8, 1.4); c.fillText(v === 0 ? '0' : (v / 1000).toFixed(1).replace('.0', ''), CX0 - 12, yy);
              if (v > 0) { c.save(); c.strokeStyle = 'rgba(214,236,250,.22)'; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(CX0, yy); c.lineTo(CX0 + 3 * CW + 2 * GAP, yy); c.stroke(); c.restore(); } }
            c.textAlign = 'center'; c.fillText('litres', CX0 - 24, CY - 18);
            DAYS.forEach(function (dy, n) {
              var ap = n === 0 ? 1 : fin(t, n * 7, .4); if (ap <= .01) return;
              var CX = CX0 + n * (CW + GAP), fl = ease(seg(t, n * 7 + .3, n * 7 + 3.3)), lev = CY + CH * (1 - dy.vol / 3000 * fl);
              c.save(); c.globalAlpha *= ap;
              /* a measuring cylinder: glass with a lip and a foot, its marks every half litre, the urine's surface curved (a meniscus) */
              var gl = n === now ? .95 : .6, bot = CY + CH;
              c.fillStyle = 'rgba(214,236,250,.10)'; c.fillRect(CX, CY, CW, CH);
              if (fl > .001) {
                var tn = dy.tone, gU = c.createLinearGradient(CX, 0, CX + CW, 0);
                gU.addColorStop(0, 'rgb(' + tn.map(function (v) { return Math.round(v * .86); }).join(',') + ')'); gU.addColorStop(.3, 'rgb(' + tn.join(',') + ')'); gU.addColorStop(.75, 'rgb(' + tn.join(',') + ')'); gU.addColorStop(1, 'rgb(' + tn.map(function (v) { return Math.round(v * .86); }).join(',') + ')');
                c.fillStyle = gU; c.beginPath(); c.moveTo(CX + 2, lev); c.quadraticCurveTo(CX + CW / 2, lev + 5, CX + CW - 2, lev); c.lineTo(CX + CW - 2, bot - 2); c.lineTo(CX + 2, bot - 2); c.closePath(); c.fill();
                c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(CX + 2, lev); c.quadraticCurveTo(CX + CW / 2, lev + 5, CX + CW - 2, lev); c.stroke();
              }
              c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(CX + 5, CY + 6, 4, CH - 12);                                       /* the light on the glass */
              c.strokeStyle = 'rgba(214,236,250,' + gl * .6 + ')'; c.lineWidth = 1; c.beginPath();
              for (var mk = 500; mk < 3000; mk += 500) { var my = CY + CH * (1 - mk / 3000); c.moveTo(CX + CW - (mk % 1000 ? 9 : 14), my); c.lineTo(CX + CW - 1, my); }
              c.stroke();
              c.strokeStyle = 'rgba(214,236,250,' + gl + ')'; c.lineWidth = n === now ? 2.2 : 1.6; c.lineJoin = 'round'; c.lineCap = 'round';
              c.beginPath(); c.moveTo(CX - 3, CY - 2); c.lineTo(CX, CY + 2); c.lineTo(CX, bot); c.lineTo(CX + CW, bot); c.lineTo(CX + CW, CY + 2); c.lineTo(CX + CW + 3, CY - 2); c.stroke();
              c.fillStyle = 'rgba(214,236,250,' + gl * .85 + ')'; D.rr(c, CX - 4, bot, CW + 8, 5, 2.5); c.fill();
              for (var u = 0; u < 12; u++) { var ux = CX + 10 + (u % 4) * (CW - 20) / 3, uy = lev + 12 + Math.floor(u / 4) * Math.max(10, (CY + CH - lev - 24) / 3); P.urea(c, ux, Math.min(uy, CY + CH - 10), 4.6, fl); }
              /* its day, written under it */
              c.fillStyle = n === now ? '#FFF3C4' : 'rgba(234,242,250,.8)'; c.font = (n === now ? '600' : '500') + ' 11px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
              c.fillText(['usual day', 'more water', 'less water'][n], CX + CW / 2, CY + CH + 11);
              c.restore();
            });
            c.restore();
          });
        },
        labels: function (t) {
          /* each cylinder's day is written under it, on the picture */
          /* the duct named short: the key names the water reabsorbed (the longer name had covered the scale's unit) */
          return [{ id: 'cd', text: 'collecting duct', x: 75 + DX, y: 60, side: 'T' }];
        },
        /* the volume as it is drawn, 1.5, 2.5 and 0.75: rounded to one place, the hot day's 0.75 litres had read "0.8 litres" under a
           cylinder that stands at 0.75 (the main session, 5 Dec 2026, on the live lab) */
        read: function (t, pill) { var d = DAYS[day(t)]; pill('v', String(d.vol / 1000) + ' litres, ' + (day(t) === 1 ? 'pale and more dilute' : day(t) === 2 ? 'dark and more concentrated' : 'yellow'), 'cool'); },
        keyNow: function () { return ['h2o', 'capB', 'ureaD', 'urineL']; }
      });
    }
  }));

  /* =============================================================== 7. Dialysis (station `failure`): the 0610 syllabus until 2022 */
  /* The dialyser: blood flows along the top channel to the right, dialysis fluid along the bottom channel to the left. Each particle
     moves straight with the random speed it was given, carried by its liquid's flow, and turns only where it meets a wall, the
     membrane or another particle; a small particle that meets a pore crosses. Two particles that meet bounce apart, as molecules do
     (their speeds along the line between them are exchanged, the heavier moving less), so none ever lies on another (the main
     session, 5 Dec 2026: protein chains and red cells had lain on one another in the stills). Each enters and leaves under its
     channel's end, never appearing or vanishing inside it. Fresh fluid enters with no urea and with glucose and ions at the blood's
     normal concentrations; the blood enters with much urea and a little excess of ions. Counted as they leave. */
  var DW = 600, DH = 440, CH = { y0: 70, y1: 200, y2: 214, y3: 344 }, PORE = 14, PORES = [];
  for (var pi = 0; pi < 18; pi++) PORES.push(30 + pi * 31);
  /* each particle's reach (its drawing's, a protein's chain and knobs included) and its mass, for the walls and for meeting another */
  var DRAD = { urea: 5, glu: 5.6, ion: 3, rbc: 9.5, protein: 13.6 }, DMASS = { urea: 1, glu: 1, ion: 1, rbc: 5, protein: 5 };
  function drad(q) { return DRAD[q.k] || 4; }
  function dialSim() {
    var r = (function (s) { return function () { s = (s * 16807) % 2147483647; return (s % 100000) / 100000; }; })(7);
    var parts = [], st = { t: 0, outBloodUrea: 0, inBloodUrea: 0, outFluidUrea: 0 }, api = { parts: function () { return parts; }, step: step, st: st, story: null };
    function spawn(kind, top, x) {
      var big = kind === 'rbc' || kind === 'protein', ang = r() * TAU, sp = big ? 18 : 40, rd = DRAD[kind] || 4, y = 0;
      /* born in free room: a few tries for a place on no other particle near the channel's end */
      for (var tr = 0; tr < 6; tr++) {
        y = top ? lerp(CH.y0 + rd, CH.y1 - rd, r()) : lerp(CH.y2 + rd, CH.y3 - rd, r());
        if (!parts.some(function (o) { return o.top === top && o.k !== 'none' && Math.hypot(o.x - x, o.y - y) < (DRAD[o.k] || 4) + rd; })) break;
      }
      parts.push({ k: kind, top: top, x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, big: big });
    }
    /* what each flow brings, in exact shares, in a shuffled order that repeats every 25: the blood 8 urea, 4 glucose, 8 ions, 3 red cells
       and 2 proteins; the fluid 4 glucose (the blood's own share: the same concentration), 3 ions (clearly fewer: healthy plasma's, the
       blood holding an excess) and no urea. Measured over each step (5 Dec 2026): drawn at random, the shares had swung the glucose of
       a channel by about 4 either way, and the fluid, with ions at 28 % of its inflow against the blood's 34 %, had held more ions than
       the blood, as if the gradient ran into the blood */
    function deal(spec) { var a = []; Object.keys(spec).forEach(function (k) { for (var i = 0; i < spec[k]; i++) a.push(k); }); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    var SEQ_T = deal({ urea: 8, glu: 4, ion: 8, rbc: 3, protein: 2 }), SEQ_B = deal({ glu: 4, ion: 3, none: 18 }), nT = 0, nB = 0;
    function inlet(top, n) {
      for (var i = 0; i < n; i++) {
        var x = top ? -16 : DW + 16;
        if (top) spawn(SEQ_T[nT++ % SEQ_T.length], true, x);
        else spawn(SEQ_B[nB++ % SEQ_B.length], false, x);
      }
    }
    /* both channels start as full as their flows keep them (a channel's particles had grown by half through the film) */
    for (var k = 0; k < 150; k++) { inlet(true, 1); parts[parts.length - 1].x = r() * DW; inlet(false, 1); if (parts[parts.length - 1]) parts[parts.length - 1].x = r() * DW; }
    parts = parts.filter(function (q) { return q.k !== 'none'; });
    /* the first picture: no particle on another (they are moved apart before anything is drawn) */
    for (var it = 0; it < 80; it++) meet(1e9, false);
    var acc = 0;
    /* two particles of one channel that touch: pushed apart gently (a pixel a step at most: never a jump), and, if they were meeting,
       bounced apart (equal and opposite pushes along the line between them: an elastic collision) */
    function meet(most, bounce) {
      for (var i = 0; i < parts.length; i++) {
        var a = parts[i]; if (a.k === 'none') continue;
        for (var j = i + 1; j < parts.length; j++) {
          var b = parts[j]; if (b.k === 'none' || (a.pore != null && b.pore != null)) continue;
          /* one in a pore is held by the pore: one in a channel bounces off it as off a wall */
          if (a.pore != null || b.pore != null) { offPore(a.pore != null ? a : b, a.pore != null ? b : a, most); continue; }
          if (b.top !== a.top) continue;
          var dx = b.x - a.x, dy = b.y - a.y, m = drad(a) + drad(b);
          if (dx > m || dx < -m || dy > m || dy < -m) continue;
          var d = Math.hypot(dx, dy); if (d >= m) continue;
          if (d < 1e-6) { dx = 1; dy = 0; d = 1; }
          var nx = dx / d, ny = dy / d, ma = DMASS[a.k] || 1, mb = DMASS[b.k] || 1, rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (bounce && rv < 0) { var J = 2 * rv / (ma + mb); a.vx += J * mb * nx; a.vy += J * mb * ny; b.vx -= J * ma * nx; b.vy -= J * ma * ny; }
          /* beyond a channel's end nobody sees a particle: there it is moved at once, and it takes the whole push from one in sight */
          var ha = a.x < -drad(a) || a.x > DW + drad(a), hb = b.x < -drad(b) || b.x > DW + drad(b), wa = ha && !hb ? 1 : hb && !ha ? 0 : mb / (ma + mb);
          var pa = Math.min((m - d) * wa, ha ? Math.max(most, 4) : most), pb = Math.min((m - d) * (1 - wa), hb ? Math.max(most, 4) : most);
          a.x -= nx * pa; a.y -= ny * pa; b.x += nx * pb; b.y += ny * pb;
        }
      }
      /* a push never takes a particle into a wall or the membrane */
      parts.forEach(function (q) { if (q.pore != null) return; var rd = drad(q), lo = q.top ? CH.y0 + rd : CH.y2 + rd, hi = q.top ? CH.y1 - rd : CH.y3 - rd; q.y = Math.max(lo, Math.min(hi, q.y)); });
    }
    function offPore(o, q, most) {
      var dx = q.x - o.x, dy = q.y - o.y, m = drad(o) + drad(q);
      if (dx > m || dx < -m || dy > m || dy < -m) return;
      var d = Math.hypot(dx, dy); if (d >= m || d < 1e-6) return;
      var nx = dx / d, ny = dy / d, rv = q.vx * nx + q.vy * ny, pq = Math.min(m - d, most);
      if (rv < 0) { q.vx -= 2 * rv * nx; q.vy -= 2 * rv * ny; }
      q.x += nx * pq; q.y += ny * pq;
    }
    /* a pore takes one particle at a time; one in the channel it comes out into is bounced aside (offPore). Its far mouth is not asked
       to be clear: that made crossing into the crowded blood rarer than out of it, so glucose gathered in the fluid (the review) */
    function poreAt(q) {
      for (var i = 0; i < PORES.length; i++) if (Math.abs(q.x - PORES[i]) < PORE / 2) {
        if (parts.some(function (o) { return o !== q && o.pore === i; })) return null;
        return i;
      }
      return null;
    }
    function step(dt) {
      st.t += dt; acc += dt;
      while (acc > .12) { acc -= .12; inlet(true, 1); inlet(false, 1); parts = parts.filter(function (q) { return q.k !== 'none'; }); }
      /* the pores open when the film's second step begins (the fresh fluid holds no urea until then); then a small particle crosses
         either way, from the blood into the fluid and from the fluid into the blood: the membrane is tested before any wall (audit 2,
         4 Dec 2026: the fluid's own side of the membrane had been read as a wall first, so nothing ever crossed back, and glucose and
         ions piled up in the fluid) */
      /* and only once the film's STORY has reached step 2 (api.story, set by the film): the simulation runs on the ambient clock while
         a step waits, and urea had entered the fresh fluid in step 1 when a pupil read before pressing Next (the educator's review) */
      var open = st.t >= 6.4 && !(api.story != null && api.story < 6.4);
      parts.forEach(function (q) {
        var rad = drad(q);
        /* in a pore it goes straight through, at its own speed, out of the flow: it had crossed the membrane in one frame (the motion
           probe of 5 Dec 2026); it keeps its sideways speed for when it leaves, so it never turns off nothing */
        if (q.pore != null) {
          q.y += q.vy * dt;
          if (q.y < CH.y1 - rad - 1) { q.top = true; q.pore = null; } else if (q.y > CH.y2 + rad + 1) { q.top = false; q.pore = null; }
          return;
        }
        var flow = q.top ? 34 : -34;
        q.x += (q.vx + flow) * dt; q.y += q.vy * dt;
        var atMem = q.top ? q.y > CH.y1 - rad : q.y < CH.y2 + rad;
        if (atMem) {
          var pore = open && !q.big ? poreAt(q) : null;
          if (pore != null) q.pore = pore;
          else if (q.top) { q.y = CH.y1 - rad; q.vy = -Math.abs(q.vy); } else { q.y = CH.y2 + rad; q.vy = Math.abs(q.vy); }
        }
        /* the channels' outer walls */
        if (q.top && q.y < CH.y0 + rad) { q.y = CH.y0 + rad; q.vy = Math.abs(q.vy); }
        if (!q.top && q.y > CH.y3 - rad) { q.y = CH.y3 - rad; q.vy = -Math.abs(q.vy); }
      });
      meet(1, true);
      /* each leaves under its channel's end, once it is wholly past it; one pushed back past its inlet waits there, out of sight (it
         had been deleted: the crowded blood lost a third of its ions that way, and held fewer than the fluid; the educator's review) */
      parts = parts.filter(function (q) {
        if (q.top && q.x > DW + drad(q) + 1) { if (q.k === 'urea') st.outBloodUrea++; return false; }
        if (!q.top && q.x < -drad(q) - 1) { if (q.k === 'urea') st.outFluidUrea++; return false; }
        if (q.top && q.x < -30) q.x = -30; else if (!q.top && q.x > DW + 30) q.x = DW + 30;
        return true;
      });
    }
    return api;
  }
  /* for tools/motion-truth.mjs: the same simulation, to run and measure (rad: each particle's reach) */
  global.ExDial = { sim: dialSim, CH: CH, PORES: PORES, PORE: PORE, W: DW, rad: drad };
  L.add('dialfilm', Film({
    title: 'Dialysis',
    aria: 'Inside a dialysis machine. The patient’s blood flows along one side of a partially permeable membrane, and dialysis fluid flows the other way. Urea diffuses from the blood into the fluid. Glucose crosses both ways equally, because the fluid has the blood’s normal concentration of glucose. Blood cells and proteins are too large to cross.',
    credit: 'Drawn for this lab. The membrane’s pores are drawn far larger than they are; only a few particles are drawn.',
    pills: [['u', 'Urea in the blood:'], ['f', 'Urea in the fluid:']],
    /* its key in the empty lower left, in two columns: at the lower right it covered "fresh dialysis fluid" (5 Dec 2026) */
    keyLeft: true, keyWide: true,
    key: [['ureaD', 'urea'], ['gluH', 'glucose'], ['ionS', 'ions'], ['rbcD', 'red blood cell'], ['protein', 'protein']],
    M: [0, 6, 13, 20, 26],
    steps: [
      { t: 0, h: 'Blood and dialysis fluid', p: [['old', 'A **dialysis machine** removes urea from the blood of a patient whose kidneys have stopped working. In the machine, the blood flows along one side of a **partially permeable membrane**. **Dialysis fluid** flows in the opposite direction along the other side of the membrane.']] },
      { t: 6, h: 'Urea diffuses out', p: [['old', 'The fluid contains **no urea**, so **urea diffuses** from the blood into the fluid, down its **concentration gradient**.']] },
      { t: 13, h: 'Glucose and ions stay balanced', p: [['old', 'The fluid contains **glucose** and **ions** at the concentrations of healthy blood plasma. Glucose diffuses in both directions equally, so the blood **loses no glucose**. Only the **excess ions** diffuse out.'], ['bey', '★ In a real machine, not every ion is at the concentration of plasma. The fluid contains less potassium and no phosphate, so more of these ions leave the blood. The fluid contains more hydrogencarbonate, which diffuses into the blood.']] },
      { t: 20, h: 'Cells and proteins stay', p: [['old', '**Blood cells** and **proteins** are too large for the pores of the membrane: they remain in the blood.']] }
    ],
    make: function () {
      var sim = dialSim(), simT = 0, W = DW, H = DH, DX = 0;
      function hiAt(t) { return t < 6 ? null : t < 13 ? ['urea'] : t < 20 ? ['glu', 'ion'] : ['rbc', 'protein']; }
      function aOf(k, t) {
        var b = [6, 13, 20].filter(function (x) { return t >= x; }).pop(), now = hiAt(t), was = hiAt(b == null ? 0 : b - .01);
        var a1 = !now || now.indexOf(k) >= 0 ? 1 : .28, a0 = !was || was.indexOf(k) >= 0 ? 1 : .28;
        return b == null ? a1 : lerp(a0, a1, seg(t, b, b + .6));
      }
      function runTo(t) { var dt = 1 / 30; sim.story = o.st; while (simT < t) { sim.step(dt); simT += dt; } }
      /* a particle wholly beyond a channel's end is not in the picture: not drawn, not counted */
      function seen(q) { var rd = drad(q); return q.x > -rd && q.x < DW + rd; }
      var o = clocks({
        W: W, H: H,
        /* the whole column, the dialyser centred in it (it had run 3 px past a narrow column) */
        fit: function (a) { W = a ? Math.max(DW, Math.round(H * a)) : DW; this.W = W; DX = (W - DW) / 2; },
        /* a seek forward runs on from where the simulation stands (the same steps as from the start); only a seek back starts it again */
        seek: function (t) { o.st = t; o.amb = t; if (t < simT) { sim = dialSim(); simT = 0; } runTo(t); },
        to: function (t) { o.amb += Math.max(0, t - o.st); o.st = t; runTo(o.amb); },
        idle: function (dt) { o.amb += dt; runTo(o.amb); },
        draw: function (c, t) {
          screen(c, W, H, '#16283A', '#0E1D2E', function () {
            c.save(); c.translate(DX, 0); var W = DW;
            /* the two channels, each deeper in colour towards its walls, between the dialyser's own walls; and the membrane: pieces
               of membrane with pores between them, where the two liquids meet (it had been a white bar with black gaps) */
            c.save(); c.beginPath(); c.rect(0, CH.y0 - 7, W, CH.y3 - CH.y0 + 14); c.clip();
            A.channel(c, 0, W, CH.y0, CH.y1, '#6A2638', '#4C1A2A');
            A.channel(c, 0, W, CH.y2, CH.y3, '#22587A', '#184058');
            [[CH.y0 - 7, CH.y0], [CH.y3, CH.y3 + 7]].forEach(function (yy) { var gw = c.createLinearGradient(0, yy[0], 0, yy[1]); gw.addColorStop(0, '#C9D6E2'); gw.addColorStop(1, '#8496A8'); c.fillStyle = gw; c.fillRect(0, yy[0], W, 7); });
            A.poreMembrane(c, 0, W, CH.y1, CH.y2, PORES, PORE, '#5A2030', '#1E4E6A');
            c.restore();
            /* the flows */
            c.fillStyle = 'rgba(255,243,196,.85)'; c.font = '600 13px Inter, sans-serif'; c.textBaseline = 'middle';
            c.textAlign = 'left'; c.fillText('blood from the patient →', 12, CH.y0 - 18); c.textAlign = 'right'; c.fillText('← fresh dialysis fluid', W - 12, CH.y3 + 20);
            /* each step brings its own substance forward (urea; then glucose and ions; then cells and proteins), the rest fades back.
               Drawn inside the two channels and the pores only, so each enters and leaves under a channel's end */
            c.save(); c.beginPath(); c.rect(0, CH.y0, W, CH.y1 - CH.y0); c.rect(0, CH.y2, W, CH.y3 - CH.y2); PORES.forEach(function (px) { c.rect(px - PORE / 2, CH.y1, PORE, CH.y2 - CH.y1); }); c.clip();
            sim.parts().forEach(function (q) {
              if (!seen(q)) return;
              var a = aOf(q.k, t);
              if (q.k === 'urea') P.urea(c, q.x, q.y, 5, a);
              else if (q.k === 'glu') P.glucose(c, q.x, q.y, 5.4, a, .3);
              else if (q.k === 'ion') P.ion(c, q.x, q.y, 2.8, a);
              /* a red cell face on and a protein folded close, each plainly wider than a pore (side on, a cell and a long chain had looked
                 thin enough to pass: the independent review, 5 Dec 2026) */
              else if (q.k === 'rbc') P.rbc(c, q.x, q.y, 9, a, q.x * .02);
              else if (q.k === 'protein') P.protein(c, q.x, q.y, 5, a, 6, 15, q.x * .01);
            });
            c.restore(); c.restore();
          });
        },
        /* the membrane is the whole band: named right of the middle, so the key keeps the lower left corner (5 Dec 2026) */
        labels: function () { return [{ id: 'm', text: 'partially permeable membrane', x: DX + DW * .62, y: (CH.y1 + CH.y2) / 2, side: 'B' }]; },
        read: function (t, pill) {
          var P0 = sim.parts(), ub = 0, uf = 0;
          P0.forEach(function (q) { if (q.k === 'urea' && seen(q)) { if (q.top) ub++; else uf++; } });
          pill('u', ub + ' urea in the blood channel', 'warm'); pill('f', uf + ' urea in the fluid channel', 'cool');
        },
        keyNow: function () { return ['ureaD', 'gluH', 'ionS', 'rbcD', 'protein']; }
      });
      return o;
    }
  }));
})(window);
