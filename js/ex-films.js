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
  var L = global.CircLearn, K = global.WKit, D = global.ExDraw, A = global.ExArt, Film = global.ExFilm, P = global.ExParts, SA = global.SvgArt;
  if (!L || !K || !D || !A || !Film || !P || !SA) return;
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
  var TISSUE = A.TISSUE;   /* an empty tube's wall, a pale pink: never urine's straw (js/ex-art.js) */
  function drop(c, x, y, s, a) { if (a <= .01) return; c.save(); c.globalAlpha *= a; c.fillStyle = '#E9D46A'; c.strokeStyle = '#8A6A12'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, s * .8, s, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }

  /* =============================================================== 1. Excreted or egested? (station `excreted`) */
  /* One waste product at a time, each from where it forms to where it leaves (Daniel, 5 Dec 2026, the lab live that day: "the first
     time they're going to see this term, urea. And you don't even introduce what urea is ... where is urea being produced?"; "You
     don't even see the lungs breathing"). Before, step 1 started both wastes at once, in two places, and the lungs stood still.
       0  carbon dioxide forms in a respiring cell (the window) and enters the blood of the arm's vein
       1  the blood carries it to the lungs; the lungs fill and empty, and carbon dioxide leaves only as they empty (A.breath, A.puff)
       2  urea forms in a liver cell (the window: the liver film's own cell) and enters the blood
       3  the blood carries it to both kidneys; then urine runs down both ureters
       4  undigested food is egested; the lungs and the kidneys are lit and all three ways out are named, to compare them
     One substance, one story: each is drawn only in its own steps (the cold reader, 5 Dec 2026: with all of them back in the last
     step, urea stood under "lungs: excretion"). The urea travels in the model's own vessels, lit while it does (it passes the heart
     and the lungs on its way, station 3's story: unlit, it read as urea going to the lungs), and each drop of urine holds urea. The breath's clock is set so that each
     still of a step with carbon dioxide shows the lungs half emptied and the carbon dioxide on its way out. */
  L.add('exfilm', Film({
    title: 'Excreted or egested?',
    aria: 'A real body. First, carbon dioxide: it forms in respiring cells, the blood carries it to the lungs, the lungs fill and empty, and it leaves in expired air. Then urea: it forms in the cells of the liver, the blood carries it to the kidneys, and it leaves in urine, with excess water and ions. Last, undigested food moves through the alimentary canal and leaves the body through the anus: it is egested, not excreted.',
    credit: BODY,
    key: [['mito', 'mitochondrion', [0]], ['co2d', 'carbon dioxide', [0, 1]], ['ureaD', 'urea', [2, 3]], ['urineL', 'urine', [3]], ['foodF', 'undigested food', [4]]],
    M: [0, 7, 17, 24, 33, 41],
    steps: [
      { t: 0, h: 'Carbon dioxide forms in cells', p: [['ig', 'Cells release energy by **aerobic respiration**. Aerobic respiration forms **carbon dioxide**, a waste product of metabolism. The carbon dioxide diffuses out of the cell and into the blood.', 'card']] },
      { t: 7, h: 'Carbon dioxide leaves through the lungs', p: [['ig', 'The blood carries the **carbon dioxide** to the **lungs**. The carbon dioxide diffuses from the blood into the air in the alveoli, and leaves the body in **expired air**: carbon dioxide is **excreted** through the lungs.', 'card']] },
      { t: 17, h: 'Urea forms in the liver', p: [['ig', '**Urea** is a waste product that contains nitrogen. Urea is formed in the **liver** from excess amino acids. Urea is **toxic**: at a high concentration it harms cells. So the body must excrete urea.', 'card']] },
      { t: 24, h: 'Urea leaves through the kidneys', p: [['ig', 'The urea diffuses out of the liver cells into the blood, and the blood carries the **urea** to the **kidneys**. The kidneys **excrete** urea and excess water and ions, in **urine**.', 'card']] },
      { t: 33, h: 'Egestion is not excretion', p: [['ig', 'Undigested food is removed from the body as **faeces**, through the **anus**: **egestion**. It was never inside a cell, so it is not a waste product of metabolism.', 'card'], ['bey', 'Faeces also carry excretory products, such as **bile pigments**, which the liver excretes in bile: they give faeces their colour.']] }
    ],
    make: function () {
      var W = 560, H = 600, WIN = { x0: 190, y0: 130, w: 460, h: 1010 }, B = A.Body(WIN, W, H), PN = { x: 22, y: 74, w: 170, h: 130 };
      var LUNG = A.R.co2.marks.lung, BOFF = 8.5;   /* the breath's clock: inspiration starts at 8.5 s, as the carbon dioxide reaches the lungs */
      return clocks({
        W: W, H: H,
        fit: function (a) { W = a ? Math.max(460, Math.round(H * a)) : 560; this.W = W; B = A.Body(WIN, W, H); },
        draw: function (c, t) {
          var amb = this.amb;
          screen(c, W, H, null, null, function () {
            /* the gut stays quiet until egestion (step 5), so it never outshines the kidneys and the urea */
            var g3 = fin(t, 33, .6);
            /* what is shown of each waste product: the carbon dioxide whole in its two steps, gone in the urea's two, faint in the last;
               the urea whole in its step, faint in the last */
            var fC = 1 - fin(t, 17, .6), fU = 1 - fin(t, 33, .6);
            /* the lungs fill and empty while the carbon dioxide is followed: no motion that a step's words do not explain */
            var br = span(t, 7, 17, 1), bt = amb - BOFF;
            /* the large intestine stays see-through in the last step, so the kidneys and the bladder are still seen beside it, and the
               faeces are drawn under a second veil of its wall, inside it (the animator's review, 5 Dec 2026) */
            /* the ureters and the urethra are empty tubes in a tissue colour, the urine shown only where it flows (the main session, 5 Dec
               2026: the model's yellow had read as tubes already full of urine, the fault fixed in the urine film) */
            B.draw(c, [['base', 1]]);
            A.lungs(c, B, A.breath(bt).v * br, .75, .8 * Math.min(1, fC) * fin(t, 7, .6));
            /* the vessels the urea travels in are lit while it travels: the vena cava, the aorta and the renal arteries */
            var gv = span(t, 24, 33);
            B.draw(c, [['heart', .5], ['bigart', lerp(.5, .95, gv)], ['vc', lerp(.5, .95, gv)], ['renal', gv], ['liver', .85], ['ureters', 1]]); B.paint(c, 'ureters', TISSUE, .92);
            B.draw(c, [['kidneys', 1], ['bladder', .95], ['urethra', .95]]); B.paint(c, 'urethra', TISSUE, .9);
            B.draw(c, [['stomach', .3], ['gut', lerp(.18, .42, g3)], ['colon', .22]]);
            B.glow(c, 'lungs', '170,220,255', .16 * Math.max(span(t, 7, 17), fin(t, 33, .6)));
            B.glow(c, 'liver', '255,196,150', .2 * span(t, 17, 24));
            var gk = span(t, 24, 33); B.glow(c, 'kidneys', '255,190,150', .16 * Math.max(gk, fin(t, 33, .6))); B.glow(c, 'ureters', '255,200,170', .2 * gk);
            B.glow(c, 'colon', '255,214,170', .14 * g3);
            /* step 1: a window into a cell of the arm, where respiration forms carbon dioxide */
            if (t < 7.5) {
              var a0 = 1 - fin(t, 7); c.save(); c.globalAlpha = a0;
              A.callout(c, B.to([228, 520]), PN);
              A.panel(c, PN, function () {
                /* a body cell, beige with its nucleus (never the red of a red blood cell) */
                /* its nucleus at one side, clear of where the carbon dioxide appears: it had looked made by the nucleus (5 Dec 2026) */
                /* and its mitochondria, where aerobic respiration takes place: each carbon dioxide appears at one (the independent review) */
                A.bodyCell(c, PN.x, PN.y, PN.w, PN.h, [.21, .55], [[.31, .38, -.3], [.41, .63, .22], [.52, .5, -.12]]);
                for (var i = 0; i < 6; i++) { var k = ((amb * .35 + i / 6) % 1), x = PN.x + PN.w * (.3 + .1 * (i % 3)) + k * PN.w * .5, y = PN.y + PN.h * (.38 + .12 * ((i * 2) % 3)); P.co2(c, Math.min(x, PN.x + PN.w - 8), y, 4.6, Math.min(1, k * 6, (1 - k) * 4)); }
              });
              c.restore();
            }
            /* steps 3 and 4: a window into a cell of the liver, the liver film's own cell, with the blood above its wall. In step 3
               four urea form in the cell, one after another, and stay there (the step's words: urea forms). At the start of step 4
               each crosses to the blood through a gap of the capillary wall and is carried on with the plasma (its words: the urea
               diffuses out of the liver cells into the blood); then the window closes and the urea is followed on the body */
            if (t >= 17 && t < 28.6) {
              var aw = span(t, 17, 28); c.save(); c.globalAlpha = aw;
              A.callout(c, B.to([330, 598]), PN);
              A.panel(c, PN, function () {
                A.liverCell(c, PN.x, PN.y, PN.w, PN.h, .34, [.84, .76]);
                var gap = Math.max(6, PN.w * .028), L0 = (PN.w + 24 - gap * 3) / 4, yPl = PN.y + 13;
                for (var i = 0; i < 4; i++) {
                  var j = i % 2, xg = PN.x - 12 + (j + 1) * L0 + j * gap + gap / 2, x0 = xg + (i < 2 ? -13 : 12), y0 = PN.y + PN.h * (i < 2 ? .64 : .82);
                  var up = ease(seg(t, 24.2 + i * .45, 25.5 + i * .45)), on = seg(t, 25.5 + i * .45, 27.6 + i * .2);
                  var x = lerp(x0, xg, Math.min(1, up * 2)) + on * (PN.x + PN.w - 9 - xg), y = lerp(y0, yPl, up);
                  P.urea(c, x, y, 6.2, Math.min(fin(t, 18 + i * 1.2, .6), (1 - on) * 6));
                }
              });
              c.restore();
            }
            /* carbon dioxide, on its route from the arm through the heart to the lungs: the arm's vein is drawn while the carbon dioxide
               travels in it (the model has no arm vessels: the independent review, 5 Dec 2026). It enters the vein in step 1 and has
               come as far as the shoulder when the step ends; in step 2 it goes on to the lungs, into their air, and out as they empty */
            B.tubes(c, .8 * Math.min(1, fC) * fin(t, 2.4, .6), ['veinL']);
            var front = t < 3 ? 0 : t < 7 ? .42 * ease((t - 3) / 4) : t < 9 ? .42 + .58 * (t - 7) / 2 : Math.min(2, 1 + (t - 9));
            if (fC > .01 && front > 0) along(c, B, A.R.co2, amb, 9, 50, function (cc, x, y, al) { P.co2(cc, x, y, 6, al * fC); }, 0, LUNG, t - 2.5 * front, t);
            if (fC > .01 && t >= BOFF) A.puff(c, B, P, bt, 6, fC, OCC);
            /* each drop of urine holds urea: the urea is seen leaving in the urine (the cold reader: the pink urea had vanished at the
               kidneys and plain yellow drops had left them, as if urea became something else) */
            function urine(cc, x, y, al) { drop(cc, x, y, 5.2, al * fU); P.urea(cc, x, y, 2.7, al * fU); }
            /* urea from the liver, in the liver's own vein (drawn: the model has none), into BOTH kidneys, and urine down BOTH ureters
               once the urea has reached the kidneys (the educator's review, 5 Dec 2026: urea had entered one kidney while urine left the
               other, and most of it sat in the heart and lungs, none in a kidney) */
            B.tubes(c, .8 * fin(t, 17, .6), ['hepV']);
            if (t >= 26 && fU > .01) {
              [A.R.urea, A.R.urea2].forEach(function (rt) { along(c, B, rt, amb, 7, 40, function (cc, x, y, al) { P.urea(cc, x, y, 7, al * fU); }, 0, 1, 26, t, [.86, 4]); });
              if (t >= 29) [A.R.urineOut, A.R.urineOut2].forEach(function (rt) { along(c, B, rt, amb, 3, 16, urine, 0, 1, 29, t); });
            }
            if (t >= 33) along(c, B, A.R.faeces, amb, 9, 20, function (cc, x, y, al, i) { P.food(cc, x, y, 6, al, i * .9); }, 0, 1, 33, t);
            if (g3 > .01) B.draw(c, [['colon', .3 * g3]]);
          });
        },
        labels: function (t) {
          var out = [];
          if (t < 7) { out.push({ id: 'cell', text: 'a respiring cell: carbon dioxide forms', x: PN.x + PN.w * .5, y: PN.y + 6, side: 'T' }); if (t >= 3) out.push(nm(B, 've', 'a vein: blood', [388, 392], 'T')); }
          if (t >= 7 && t < 17) { out.push(nm(B, 'lu', 'lungs', [296, 440], 'T')); out.push(nm(B, 'ea', 'expired air', [426, 176], 'T')); }
          if (t >= 17 && t < 28) out.push({ id: 'lcell', text: t < 24 ? 'a liver cell: urea forms' : 'a liver cell: urea enters the blood', x: PN.x + PN.w * .5, y: PN.y + 6, side: 'T' });
          if (t >= 17 && t < 24) out.push(nm(B, 'li', 'liver', [352, 632], 'T'));
          if (t >= 24 && t < 33) { out.push(nm(B, 'li', 'liver', [352, 632], 'T')); out.push(nm(B, 'ki', 'kidneys', [496, 705], 'B')); out.push(nm(B, 'bl', 'bladder', [440, 985], 'B')); }
          /* the last still names every way out, to compare excretion with egestion (the educator's review: it named only the gut): */
          /* three names, one for each way out; the large intestine is shown by the faeces along it (named too, the kidneys' line had
             crossed it) */
          if (t >= 33) { out.push(nm(B, 'lu4', 'lungs: excretion', [296, 440], 'T')); out.push(nm(B, 'ki4', 'kidneys: excretion', [496, 705], 'B')); out.push(nm(B, 'an', 'anus: egestion', [405, 1046], 'B')); }   /* a little to the left: its line had run along the urethra's */
          return out;
        },
        keyNow: function (t) { return t < 7 ? ['mito', 'co2d'] : t < 17 ? ['co2d'] : t < 24 ? ['ureaD'] : t < 33 ? ['ureaD', 'urineL'] : ['foodF']; }
      });
    }
  }));

  /* =============================================================== 2. Amino acids in the liver (station `liver`) */
  var N_AA = 13, N_ASSIM = 5, N_DEAM = 8;
  function REST(j) { return 18.9 + j * .12; }   /* when the rest of excess amino acid j is respired (its spark), in step 3 */
  L.add('liverfilm', Film({
    title: 'Amino acids in the liver',
    aria: 'Thirteen amino acids reach the liver in the hepatic portal vein. In a liver cell, five are joined into a protein, which enters the blood. The other eight are excess: each loses its amino group (deamination), and the liver cell converts the amino groups to urea: four urea form and enter the blood. With IB and beyond the syllabus shown, a second window shows one amino acid as its atoms: its amine group leaves as ammonia, and two ammonia molecules and one carbon dioxide molecule make one urea molecule and one water molecule.',
    credit: BODY + ' The liver cell is drawn for this lab.',
    pills: [['a', 'Amino acids:'], ['u', 'Urea:']],
    key: [['amino', 'amino acid (pink: the amino group)', [0, 1, 2]], ['protein', 'protein', [1, 2, 3, 4]], ['deam', 'the rest of an amino acid', [2]], ['ammonia', 'amino group, removed (ammonia)', [2, 3]], ['co2d', 'carbon dioxide', [3]], ['ureaD', 'urea', [3, 4]], ['h2o', 'water', [3, 4]]],
    M: [0, 7, 14, 21, 27, 33],
    steps: [
      { t: 0, h: 'Amino acids reach the liver', p: [['ig', 'The **amino acids** from digested protein are **absorbed** in the **small intestine**, and the **hepatic portal vein** carries them to the **liver**.', 'card']] },
      { t: 7, h: 'Assimilation', p: [['ig', 'In a liver cell, some amino acids are joined to make a **protein**, such as **fibrinogen**, which enters the **blood plasma**: this is **assimilation**.']] },
      { t: 14, h: 'Deamination', p: [['ig', 'The other amino acids are **excess**. From each one the **nitrogen-containing part**, the **amino group**, is removed: **deamination**.'], ['ib', 'The picture shows one amino acid as its atoms: an **alpha carbon** atom with an **amine group** (–NH₂), a **carboxyl group** (–COOH), an **R-group** and a **hydrogen** atom attached (IB B1.2.1). IB names this group the amine group; the 0610 mark schemes name it the amino group. It is the same group.'], ['bey', 'Deamination in outline: two hydrogen atoms are removed (a coenzyme, NAD, accepts them), then a **water** molecule reacts. The oxygen atom of the water stays on the rest of the molecule, a **keto acid**. The two hydrogen atoms of the water leave with the nitrogen as **ammonia**, NH₃, which is toxic. The cell **respires** the keto acid, releasing energy and carbon dioxide, or converts it to **glucose** or **fat**.']] },
      { t: 21, h: 'The amino groups become urea', p: [['ig', 'The liver cell converts the **nitrogen-containing parts** to **urea**.'], ['bey', 'Overall, two **ammonia** molecules and one **carbon dioxide** molecule make one **urea** molecule, CO(NH₂)₂, and one **water** molecule. This happens in a cycle of reactions, the **urea cycle**, and each reaction has its own enzyme.']] },
      { t: 27, h: 'Urea enters the blood', p: [['ig', '**Urea** diffuses out of the liver cell into the **blood plasma**. The plasma carries the urea to the **kidneys**.']] }
    ],
    make: function () {
      var W = 600, H = 470, WIN = { x0: 260, y0: 500, w: 300, h: 470 }, B = A.Body(WIN, W * .36, H), PN = { x: W * .38, y: 16, w: W * .6, h: H - 32 };
      /* where each of the 13 sits in the cell: the first five join into a chain, the last eight are deaminated */
      /* the window: the blood plasma of a sinusoid along the top third (BAND), one liver cell below; all that happens stands above
         the lower fifth of the cell, where the key stands */
      var BAND = .26;
      function slot(i) { return [.12 + (i % 7) * .12, .34 + Math.floor(i / 7) * .1]; }
      /* the five join where they stand, in the upper row: the protein then rises into the plasma past no other amino acid (from below
         the second row it had crossed it; 5 Dec 2026) */
      function chainAt(i) { return [.16 + i * .085, .335 + (i % 2) * .035]; }
      function deamAt(j) { return [.14 + (j % 4) * .18, .52 + Math.floor(j / 4) * .12]; }
      function meetAt(u) { return [.18 + u * .18, .7]; }
      /* where the protein is at time t (its name follows it): it folds in the cell, then leaves into the plasma, lying flat, and sways there */
      function protAt(t, amb) { var lk = ease(seg(t, 11.4, 13.4)), c0 = [PN.x + PN.w * .33, PN.y + PN.h * .352], c1 = [PN.x + PN.w * (.34 + (t > 13.4 ? .1 * Math.sin((amb - 13.4) * .35) : 0)), PN.y + PN.h * .09]; return [lerp(c0[0], c1[0], lk), lerp(c0[1], c1[1], lk)]; }
      /* THE MOLECULES (Daniel, 5 Dec 2026, night: "show actually the molecule ... the amino group, the radical ... the carboxyl ... and
         then you show actually carbon dioxide appearing, binding to the amino group, and then forming urea and water ... showing 2
         dots, 1 dot green, and then the pink dot ... doesn't really help understand that is part of the molecule. It feels like
         something attached"). In steps 3 and 4, while the IB-and-beyond switch is on (js/extras.js: html.no-extras when it is off), a
         second window stands over the lower part of the body picture, joined by a line to one of the excess amino acids in the cell:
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
      function PMof() { var w = Math.min(PN.x - 20, 250); return { x: 10, y: H - 10 - w * 1.16, w: w, h: w * 1.16 }; }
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
        /* joined to the first of the eight excess amino acids, where it stands in the cell at that moment */
        var dkL = ease(seg(t, 16.3, 18.3)), sl = slot(N_ASSIM), dh = deamAt(0), bead = [PN.x + lerp(sl[0], dh[0], dkL) * PN.w, PN.y + lerp(sl[1], dh[1], dkL) * PN.h];
        c.save(); c.strokeStyle = EXT; c.globalAlpha *= .9 * (1 - fin(t, 18.4, .5));   /* until that amino acid's rest is respired (REST) */ c.lineWidth = 1.3; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(bead[0], bead[1]); c.lineTo(PM.x + PM.w, PM.y + PM.h * .3); c.stroke(); c.restore();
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
      var o = clocks({
        W: W, H: H,
        fit: function (a) { W = a ? Math.max(500, Math.round(H * a)) : 600; this.W = W; B = A.Body(WIN, W * .36, H); PN = { x: W * .38, y: 16, w: W * .6, h: H - 32 }; },
        /* the vein's name stands just right of it, its words short of the window */
        margins: function () { var x0 = B.to([403, 689])[0] + 10; return [60, W - x0, Math.max(50, PN.x - 8 - (x0 + 13))]; },
        draw: function (c, t) {
          var amb = this.amb;
          screen(c, W, H, null, null, function () {
            B.draw(c, [['base', .9], ['vc', .6], ['bigart', .5], ['liver', 1], ['stomach', .4], ['gut', 1], ['colon', .45]]);
            B.tubes(c, 1);
            /* the stream in the hepatic portal vein fades as the 13 come into the cell (from 5.6 s): the still counts 13, never 13 + 5 */
            if (t < 5.6) along(c, B, A.R.portal, amb, 5, 24, function (cc, x, y, al, i) { P.amino(cc, x, y, 5, al * (1 - seg(t, 4.8, 5.6)), -1 + i); });
            A.callout(c, B.to([352, 628]), PN);
            A.panel(c, PN, function () {
              var X = PN.x, Y = PN.y, Wp = PN.w, Hp = PN.h, s = Math.min(Wp, Hp) * .032;
              /* the blood space (a sinusoid) at the top, the liver cell below it */
              A.liverCell(c, X, Y, Wp, Hp, BAND, [.88, .56]);
              /* the cell's own name, on it (the key stands over the picture's lower right) */
              c.save(); c.fillStyle = '#6B3A2A'; c.font = '600 ' + Math.round(Hp * .036) + 'px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('a liver cell (magnified)', X + Wp * .04, Y + Hp * .82); c.restore();
              function at(f) { return [X + f[0] * Wp, Y + f[1] * Hp]; }
              var inK = ease(seg(t, 5.6, 7)), inA = seg(t, 5, 5.6);
              for (var i = 0; i < N_AA; i++) {
                var from = [X + Wp * (.1 + (i % 7) * .12), Y + Hp * .13], home = at(slot(i)), p = [lerp(from[0], home[0], inK), lerp(from[1], home[1], inK)];
                if (t < 5) continue;
                if (i < N_ASSIM) {
                  /* assimilation: the five move into a row and join; the chain folds into a protein and leaves into the blood. Each keeps its
                     pink knob: joining never removes the amino group (only deamination does; the main session, 5 Dec 2026) */
                  var jk = ease(seg(t, 7.1, 9.3)), ch = at(chainAt(i));
                  if (t < 11.5) P.amino(c, lerp(p[0], ch[0], jk), lerp(p[1], ch[1], jk), s, inA * (1 - fin(t, 11)), -1.4);
                } else {
                  /* step 3 (the educator's review, 5 Dec 2026: the words come first, so the motion does too): each of the eight loses its
                     amino group where it is, from 14.3 s; then they regroup, each with its ammonia (16.3 to 18.3 s: slowly enough that no
                     knob moves more than its own width in a frame); then, before the step ends, the rest of each is respired (a spark;
                     18.9 to 20.7 s), the energy the step's own line names, so making urea in step 4 never seems to release it */
                  var j = i - N_ASSIM, dk = ease(seg(t, 16.3, 18.3)), dh = at(deamAt(j)), q = [lerp(p[0], dh[0], dk), lerp(p[1], dh[1], dk)];
                  /* without its amino group it turns to the rest's grey-green in 0.4 s (a dissolve, never in one frame) */
                  var t0j = 14.3 + j * .2, gr = seg(t, t0j + .1, t0j + .5), sp = REST(j), fa = inA * (1 - seg(t, sp + .3, sp + .9));
                  if (t < sp + .9) {
                    if (t < t0j) P.amino(c, q[0], q[1], s, fa, -1.2);
                    else { if (gr < 1) P.amino(c, q[0], q[1], s, fa * (1 - gr), null); if (gr > 0) P.amino(c, q[0], q[1], s, fa * gr, null, true); }
                  }
                  if (t >= sp && t < sp + 1) A.spark(c, q[0], q[1] - s, s * .9, Math.sin(seg(t, sp, sp + 1) * Math.PI));
                }
              }
              /* the chain: bonds once the five meet, then a folded protein that leaves into the blood */
              if (t >= 9.6 && t < 11.5) { var bk = fin(t, 9.6, .4) * (1 - fin(t, 11)); c.save(); c.globalAlpha *= bk; c.strokeStyle = '#185C2C'; c.lineWidth = 2; c.beginPath(); for (var b = 0; b < N_ASSIM; b++) { var cp = at(chainAt(b)); c[b ? 'lineTo' : 'moveTo'](cp[0], cp[1]); } c.stroke(); c.restore(); for (b = 0; b < N_ASSIM; b++) { var cq = at(chainAt(b)); P.amino(c, cq[0], cq[1], s, 1 - fin(t, 11), -1.4); } }
              /* its beads are the five amino acids, at their own size (s * 2.38: a bead of a protein is 0.42 of its size): they had halved as they joined */
              if (t >= 11) { var pp = protAt(t, amb); P.protein(c, pp[0], pp[1], s * 2.38, fin(t, 11), N_ASSIM, 5, 0); }
              /* ammonia: each amino group slides off its amino acid (from where it was joined, P.amino's knob at -1.2 rad), in 0.6 s, and
                 waits beside it; in step 4 it moves to a pair: two ammonia and one carbon dioxide make one urea and one water */
              for (var jj = 0; jj < N_DEAM; jj++) {
                var t0 = 14.3 + jj * .2, pair = Math.floor(jj / 2), meet = at(meetAt(pair)), dq = ease(seg(t, 16.3, 18.3));
                if (t < t0 || t >= 23.2) continue;
                var sl = at(slot(jj + N_ASSIM)), dh2 = at(deamAt(jj)), start = [lerp(sl[0], dh2[0], dq), lerp(sl[1], dh2[1], dq)];
                var ko = ease(seg(t, t0, t0 + .6)), kj = [start[0] + Math.cos(-1.2) * s * 1.05, start[1] + Math.sin(-1.2) * s * 1.05];
                var mv = ease(seg(t, 21.1, 22.6)), k0 = [lerp(kj[0], start[0] + s * 1.9, ko), lerp(kj[1], start[1] - s * 1.9, ko)], side = jj % 2 ? 1 : -1;
                P.knob(c, lerp(k0[0], meet[0] + side * s * .9, mv), lerp(k0[1], meet[1], mv), s * .46, 1 - seg(t, 22.8, 23.2));
              }
              for (var u = 0; u < 4; u++) {
                /* the carbon dioxide comes from a respired rest (one of each pair) as it is respired, and in step 4 goes to the pair's ammonia */
                var m = at(meetAt(u)), cin = ease(seg(t, 21.1, 22.6)), c2 = [m[0], m[1] + s * 2.4], r0 = at(deamAt(2 * u)), cs = REST(2 * u) + .4;
                if (t >= cs && t < 23.2) P.co2(c, lerp(r0[0], c2[0], cin), lerp(r0[1], c2[1], cin), s * .4, seg(t, cs, cs + .4) * (1 - seg(t, 22.8, 23.2)));
                if (t >= 22.8) {
                  var out = ease(seg(t, 27.1, 30.7)), dest = [X + Wp * (.2 + u * .18 + (t > 31 ? .03 * Math.sin((amb - 31) * .5 + u) : 0)), Y + Hp * .19];
                  var up = [lerp(m[0], dest[0], out), lerp(m[1], dest[1], out)], ap = seg(t, 22.8, 23.4);
                  P.urea(c, up[0], up[1], s * .72, ap);
                  P.water(c, m[0] + s * 1.6, m[1] + s * 1.4, s * .32, ap * (1 - seg(t, 27, 28)));
                }
              }
            });
            molecules(c, t);
          });
        },
        labels: function (t) {
          var out = [nm(B, 'li', 'liver', [330, 600], 'T')];
          /* the vein named level from its stretch between the liver and the intestine, the one place where a line to it crosses
             neither (audit 5: from above, its line ran over the liver) */
          if (t < 7) { out.push(nm(B, 'gut', 'small intestine', [450, 880], 'B')); out.push(nm(B, 'pv', 'hepatic portal vein', [403, 689], 'R')); }
          var X = PN.x, Y = PN.y, Wp = PN.w, Hp = PN.h;
          out.push({ id: 'bs', text: 'blood plasma', x: X + Wp * .06, y: Y + Hp * .04, side: 'T' });
          if (t >= 11) { var pq = protAt(t, o.amb || 0); out.push({ id: 'pr', text: 'protein (fibrinogen)', x: pq[0], y: pq[1], side: 'T' }); }
          return out;
        },
        read: function (t, pill) {
          pill('a', t < 7 ? '13 arriving' : t < 14 ? '13 · 5 joined into a protein' : '13 · 5 in a protein · 8 deaminated', 'warm');
          pill('u', t < 23.1 ? 'none yet' : '4 (from 8 amino groups)', t < 23.1 ? 'cool' : 'warm');
        },
        /* the key names only what is drawn at that moment */
        keyNow: function (t) { return t < 11 ? ['amino'].concat(t >= 9.6 ? ['protein'] : []) : t < 14.3 ? ['amino', 'protein'] : t < 16.3 ? ['amino', 'protein', 'deam', 'ammonia'] : t < REST(0) + .4 ? ['protein', 'deam', 'ammonia'] : t < REST(7) + .9 ? ['protein', 'deam', 'ammonia', 'co2d'] : t < 22.8 ? ['protein', 'ammonia', 'co2d'] : t < 23.2 ? ['protein', 'ammonia', 'co2d', 'ureaD', 'h2o'] : t < 28 ? ['protein', 'ureaD', 'h2o'] : ['protein', 'ureaD']; }
      });
      return o;
    }
  }));

  /* =============================================================== 3. From the liver to the kidneys (station `urea`) */
  L.add('ureafilm', Film({
    title: 'From the liver to the kidneys',
    aria: 'Urea, dissolved in the plasma, travels from the liver through the vena cava, the heart, the lungs, the heart and the aorta to the renal arteries and the kidneys. The renal vein carries a little less urea. The liver forms urea and the kidneys excrete it, all the time, so its concentration stays low.',
    credit: BODY + ' The red blood cells and urea of the windows are drawn far larger than they are.',
    pills: [['c', 'Urea in the blood:']],
    key: [['ureaD', 'urea'], ['rbcD', 'red blood cell', [0, 2]]],
    M: [0, 6, 15, 22, 30],
    steps: [
      { t: 0, h: 'Carried in the plasma', p: [['ig', '**Urea** is soluble: it is transported **dissolved in the blood plasma**.', 'card']] },
      { t: 6, h: 'From the liver to the kidneys', p: [['ig', 'From the **liver** the blood flows in the **hepatic vein** to the **vena cava**, the **heart**, the **lungs** and the heart again; the **aorta** and the **renal arteries** bring it to the **kidneys**.', 'card']] },
      { t: 15, h: 'Less urea in the renal vein', p: [['ig', 'The kidneys remove urea, so **renal vein** blood contains **less urea** than **renal artery** blood.', 'card'], ['bey', 'Each time the blood flows through a kidney, about a tenth of its urea is removed: in two equal volumes, 20 urea are drawn for the renal artery and 18 for the renal vein. This small fall is enough, because all of the blood passes through the kidneys about every five minutes. The real concentration of urea in plasma is low: about the same as the concentration of glucose.']] },
      { t: 22, h: 'Made and excreted all the time', p: [['ig', 'The **liver** forms urea all the time, and the **kidneys** excrete urea all the time: the urea **concentration** in the blood stays low.', 'card']] }
    ],
    make: function () {
      var W = 560, H = 560, WIN = { x0: 236, y0: 380, w: 400, h: 400 }, B = A.Body(WIN, W, H * .8);
      /* a magnified window of plasma, its name written on it (no line across the body to a name far away) */
      function caption(c, P0, cap) {
        c.save(); c.font = '600 ' + Math.round(Math.max(11, P0.h * .14)) + 'px Inter, sans-serif'; c.textBaseline = 'top'; var tw = c.measureText(cap).width;
        c.fillStyle = 'rgba(12,20,30,.78)'; c.fillRect(P0.x + 6, P0.y + 5, tw + 10, Math.max(11, P0.h * .14) + 6); c.fillStyle = '#F2F6FA'; c.fillText(cap, P0.x + 11, P0.y + 8); c.restore();
      }
      /* its red cells and its urea, placed once: every urea between the cells, none under the window's name and none cut by its edge */
      var LAY = {};
      function layoutOf(P0, n, seed) {
        var key = Math.round(P0.w) + 'x' + Math.round(P0.h) + 'x' + n + 'x' + seed; if (LAY[key]) return LAY[key];
        var cap = Math.max(11, P0.h * .14) + 12, r = P0.h * .14, u = P0.h * .055, rbc = [], k = Math.max(3, Math.round(P0.w / (r * 3.6)));
        for (var i = 0; i < k; i++) rbc.push({ x: (i + .5) * P0.w / k, y: i % 2 ? P0.h - r - 4 : cap + r + 2, r: r, rot: i * 1.3 });
        var urea = A.scatter(n, P0.w, P0.h, rbc, u, seed, cap + u, P0.h - u - 3, u + 3, P0.w - u - 3);
        if (urea.length < n) console.error('urea film: only ' + urea.length + ' of ' + n + ' urea found room in a window');   /* a count on the window must be the count drawn */
        return (LAY[key] = { rbc: rbc, urea: urea, u: u });
      }
      /* a window that flows with the blood, or (still) one whose urea is counted: it stays in place, each particle only trembling */
      function win(c, P0, n, amb, cap, still, seed) {
        A.panel(c, P0, function () {
          D.plasma(c, P0.x, P0.y, P0.w, P0.h);
          var Lw = layoutOf(P0, n, seed || 5), flow = still ? 0 : (amb * 26) % P0.w;
          Lw.rbc.forEach(function (q, i) { P.rbc(c, P0.x + ((q.x + flow) % P0.w), P0.y + q.y, q.r, 1, q.rot, i % 2 === 0); });
          Lw.urea.forEach(function (q, i) { var jx = still ? Math.sin(amb * 2.2 + i) * 1.1 : 0, jy = still ? Math.cos(amb * 1.8 + i * 1.3) * 1.1 : 0; P.urea(c, P0.x + ((q[0] + flow) % P0.w) + jx, P0.y + q[1] + jy, Lw.u, 1); });
          if (cap) caption(c, P0, cap);
        });
      }
      var KEYW = 136;   /* the picture's lower right is the key's: the window of step 1 stops short of it */
      return clocks({
        W: W, H: H,
        fit: function (a) { W = a ? Math.max(460, Math.round(H * a)) : 560; this.W = W; B = A.Body(WIN, W, H * .8); },
        /* the renal artery's name stands right of the left kidney (the picture's right) */
        margins: function () { return [60, Math.max(60, W - B.to([528, 700])[0])]; },
        draw: function (c, t) {
          var amb = this.amb;
          screen(c, W, H, null, null, function () {
            /* the heart is drawn whole, over the aorta and the vena cava that pass behind it; the hepatic vein lies behind the liver */
            B.draw(c, [['base', .9], ['lungs', .45], ['pulmA', .7], ['pulmV', .7], ['bigart', 1], ['vc', 1], ['heart', 1]]);
            B.tubes(c, .9, ['hepV']);
            B.draw(c, [['liver', .8], ['kidneys', .95], ['renal', 1], ['renalV', 1]]);
            B.glow(c, 'kidneys', '255,190,150', .2 * span(t, 15, 22));
            if (t >= 6) along(c, B, A.R.urea, amb, 14, 32, function (cc, x, y, al) { P.urea(cc, x, y, 6.5, al); }, 0, 1, 6, t);
            if (t >= 15) along(c, B, A.R.renalOut, amb, 2, 12, function (cc, x, y, al) { P.urea(cc, x, y, 6.5, al); }, 0, 1, 15, t);
            var Hw = H * .17, yLow = H * .81, yTop = H * .035, aw = 1 - fin(t, 6), a2 = fin(t, 15) * (1 - ease(seg(t, 22, 22.15))), a3 = ease(seg(t, 22.15, 22.45));
            /* each window fades in and out in half a second, never cut in one frame; the two still windows and the last panel cross-fade */
            /* each window is tied by a dashed callout to the vessel it magnifies (the educator's review, 5 Dec 2026): step 1's to the vena
               cava, where the liver's urea enters the blood */
            if (aw > .01) { var PW = { x: 18, y: yLow, w: W - 36 - KEYW, h: Hw }; c.save(); c.globalAlpha *= aw; A.callout(c, B.to([404, 640]), PW); win(c, PW, 12, amb, 'blood (magnified)', false, 5); c.restore(); }
            /* the two equal volumes, still, at the top: their urea can be counted (their names are below, on the kidney) */
            /* step 3's two windows: the renal vein's on the left, the renal artery's on the right, so their callouts, from the two vessels
               at the kidney's hilum on the picture's right, never cross */
            if (a2 > .01) { var w2 = (W - 54) / 2, PV = { x: 18, y: yTop, w: w2, h: Hw }, PA = { x: 36 + w2, y: yTop, w: w2, h: Hw }; c.save(); c.globalAlpha *= a2; A.callout(c, B.to([448, 712]), PV); A.callout(c, B.to([470, 686]), PA); win(c, PV, 18, amb, 'renal vein: 18 urea drawn', true, 9); win(c, PA, 20, amb, 'renal artery: 20 urea drawn', true, 3); c.restore(); }
            if (a3 > .01) { c.save(); c.globalAlpha *= a3;
              /* in = out: a urea enters the blood from the liver each time one leaves in the urine, so the blood always holds the same few */
              var P0 = { x: 18, y: yTop, w: W - 36, h: Hw * 1.1 }, ph = (amb * .5) % 1, mid = { x: P0.x + P0.w * .34, y: P0.y + P0.h * .26, w: P0.w * .32, h: P0.h * .64 };
              A.panel(c, P0, function () {
                c.fillStyle = '#18303F'; c.fillRect(P0.x, P0.y, P0.w, P0.h);
                c.save(); D.rr(c, mid.x, mid.y, mid.w, mid.h, 10); c.clip(); D.plasma(c, mid.x, mid.y, mid.w, mid.h); c.restore();
                c.fillStyle = '#EAF2FA'; c.font = '600 13px Inter, sans-serif'; c.textBaseline = 'middle';
                c.textAlign = 'center'; c.fillText('urea in the blood stays low', mid.x + mid.w / 2, P0.y + P0.h * .13);
                c.textAlign = 'left'; c.fillText('formed by the liver', P0.x + 10, P0.y + P0.h * .32); c.textAlign = 'right'; c.fillText('excreted by the kidneys', P0.x + P0.w - 10, P0.y + P0.h * .32);
                for (var b = 0; b < 6; b++) P.urea(c, mid.x + mid.w * (.14 + (b % 3) * .36) + Math.sin(amb * 2 + b) * 2, mid.y + mid.h * (.3 + Math.floor(b / 3) * .42) + Math.cos(amb * 1.7 + b) * 2, 6, 1);
                var ein = ease(ph), eout = ease(ph);
                P.urea(c, lerp(P0.x + 26, mid.x - 6, ein), P0.y + P0.h * .66, 6, Math.min(1, ph * 6, (1 - ph) * 6));
                P.urea(c, lerp(mid.x + mid.w + 6, P0.x + P0.w - 26, eout), P0.y + P0.h * .66, 6, Math.min(1, ph * 6, (1 - ph) * 6));
              });
              c.restore();
            }
          });
        },
        labels: function (t) {
          var out = [];
          if (t >= 6 && t < 15) {
            /* the aorta named where it shows above the heart; the renal artery level from the right, from its hilum (from above its line
               crossed the heart and the liver, from below the renal vein: audit 5); the vena cava where the urea's blood flows in it */
            out.push(nm(B, 'lu', 'lungs', [296, 440], 'T')); out.push(nm(B, 'he', 'heart', [402, 480], 'T')); out.push(nm(B, 'ao', 'aorta', [438, 432], 'T')); out.push(nm(B, 'ra', 'renal artery', [470, 686], 'R'));
            out.push(nm(B, 'li', 'liver', [292, 650], 'B')); out.push(nm(B, 'vc', 'vena cava', [404, 680], 'B'));
            out.push(nm(B, 'hv', 'hepatic vein', [373, 603], 'T'));   /* the step's words name it first */
          }
          if (t >= 15 && t < 22) { out.push(nm(B, 'ra2', 'renal artery', [470, 686], 'R')); out.push(nm(B, 'rv', 'renal vein', [448, 712], 'B')); }
          if (t >= 22) { out.push(nm(B, 'li2', 'liver', [292, 650], 'B')); out.push(nm(B, 'ki2', 'kidneys', [496, 705], 'B')); }
          return out;
        },
        read: function (t, pill) { pill('c', t < 22 ? 'dissolved in the plasma' : 'steady: formed = excreted', 'cool'); },
        keyNow: function (t) { return t < 6 || (t >= 15 && t < 22) ? ['ureaD', 'rbcD'] : ['ureaD']; }
      });
    }
  }));

  /* =============================================================== 4. Follow the urine (station `system`) */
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
      { t: 19, h: 'The urethra', p: [['ig', 'The bladder empties through the **urethra**, which carries the urine out of the body.', 'card'], ['bey', 'A ring of muscle at its exit, a **sphincter**, relaxes, and the wall of the bladder **contracts**.']] }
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
            B.draw(c, [['base', .9]]);
            c.save(); c.beginPath(); c.rect(-10, -10, W + 20, B.to([0, 872])[1] + 10); c.clip(); B.draw(c, [['vc', .7], ['bigart', .7]]); c.restore();
            /* the ureters and the urethra are empty tubes, in a tissue colour, so the urine shows where it is (the model draws them yellow,
               which had read as urine in them from the start: the educator's review) */
            B.draw(c, [['renal', 1], ['renalV', 1], ['ureters', 1]]); B.paint(c, 'ureters', TISSUE, .92); B.draw(c, [['kidneys', 1]]);
            B.scaled(c, 'bladder', sc, sc, 418, 1000, 1);
            /* the urine in the bladder, seen through its wall: a straw level that rises as it fills and falls as it empties */
            var bc = B.to([418, 1000]), ec = B.to([419.5, 985.5]), rx = 38 * B.k * sc, ry = 26 * B.k * sc, cy = bc[1] + (ec[1] - bc[1]) * sc, lv = cy + ry - 2 * ry * fill;
            c.save(); c.beginPath(); c.ellipse(bc[0] + (ec[0] - bc[0]) * sc, cy, rx, ry, 0, 0, TAU); c.clip(); c.globalAlpha = .8;
            var gU = c.createLinearGradient(bc[0] - rx, 0, bc[0] + rx, 0); gU.addColorStop(0, '#C2A63A'); gU.addColorStop(.35, '#EDD35E'); gU.addColorStop(.7, '#E9CD55'); gU.addColorStop(1, '#B89C34');
            c.fillStyle = gU; c.fillRect(bc[0] - rx - 4, lv, 2 * rx + 8, 2 * ry + 4);
            c.strokeStyle = 'rgba(250,238,170,.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bc[0] - rx - 4, lv); c.lineTo(bc[0] + rx + 4, lv); c.stroke(); c.restore();
            B.draw(c, [['urethra', 1]]); B.paint(c, 'urethra', TISSUE, .92);
            B.glow(c, 'kidneys', '255,190,150', .18 * (1 - fin(t, 5)));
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

  /* =============================================================== 5. From a kidney to a nephron (station `kidney`) */
  L.add('zoomfilm', Film({
    title: 'From a kidney to a nephron',
    pills: [['n', 'Nephrons:']],
    aria: 'A kidney cut lengthways: the cortex, the medulla and the pelvis. A small window of the cortex and medulla grows to show the nephrons: each starts with its glomerulus in the cortex, runs into the medulla and back to the cortex, and its urine leaves the kidney in the ureter.',
    credit: 'Drawings: Servier Medical Art, CC BY 4.0, adapted. A kidney has about a million nephrons: only a few are drawn.',
    M: [0, 5, 10, 16, 22],
    steps: [
      { t: 0, h: 'A kidney cut lengthways', p: [['ig', 'The outer region is the **cortex**; the inner region is the **medulla**. Urine leaves the kidney through the **ureter**.'], ['bey', 'In the middle of the kidney, urine collects in a space, the **pelvis**, before it enters the ureter.']] },
      { t: 5, h: 'One part, magnified', p: [['ig', 'One part of the kidney, from its surface to the medulla, is magnified.']] },
      { t: 10, h: 'Where the nephrons are', p: [['ig', 'Each **nephron** starts in the **cortex**, with its **glomerulus**, and runs into the **medulla** and back to the cortex; its urine then flows through the medulla and leaves the kidney in the **ureter**.', 'card']] },
      { t: 16, h: 'About a million', p: [['ig', 'Each kidney has about a **million nephrons**. Only a few are drawn here: each dot is the glomerulus of one nephron.']] }
    ],
    make: function () {
      var W = 520, H = 560, ks = SA.load('kidney-section'), nb = SA.load('nephron-block');
      /* the window of the section that the block magnifies: at the upper pole, from the surface through the cortex into a pyramid that
         points down, so the block (cortex on top, medulla below) opens the same way up (the educator's review, 5 Dec 2026: on the side
         of the kidney the cortex had been on the left, then on top in the block) */
      var ZW = { x: 112, y: 14, w: 54, h: 76 };
      /* the nephron block's parts (assets/photos/sv-nephron-block.svg): its glomeruli (#e6bab3), its tubules (shapes 51 and 54) and
         its collecting duct (shape 48), lit in the order step 3 names them */
      var BLOCK = { glom: { fills: ['#e6bab3'] }, loop: { idx: [51, 54] }, duct: { idx: [48] } };
      /* step 4: many glomeruli in the cortex of the whole kidney (only a few of a million), each a point inside the section's own
         cortex shapes and outside its pyramids and pelvis (station 5's parts), placed once */
      var GLOM = null;
      function gloms() {
        if (GLOM || !ks.ok) return GLOM;
        var hc = document.createElement('canvas').getContext('2d'), inside = function (fills, x, y) {
          return ks.shapes.some(function (sh) { return fills.indexOf(sh.fill) >= 0 && hc.isPointInPath(sh.path, x, y); });
        };
        var COR = ['#cc7570', '#dda198', '#e5b8af'], MED = ['#f0d5cd', '#edcec7', '#ffffff', '#333333'], PEL = ['#fdc270', '#d79641', '#b97625'];
        var r = (function (q) { return function () { q = (q * 16807) % 2147483647; return (q % 100000) / 100000; }; })(13), out = [];
        for (var gx = 4; gx < ks.w; gx += 7) for (var gy = 4; gy < ks.h; gy += 7) {
          var x = gx + (r() - .5) * 5, y = gy + (r() - .5) * 5;
          if (inside(COR, x, y) && !inside(MED, x, y) && !inside(PEL, x, y) && inside(COR, x + 4, y) && inside(COR, x - 4, y) && inside(COR, x, y + 4) && inside(COR, x, y - 4)) out.push([x, y]);
        }
        return (GLOM = out);
      }
      return clocks({
        W: W, H: H,
        /* the picture keeps its height in a wide column: it widens, so the drawings, centred, are never cut (the look of 4 Dec 2026) */
        fit: function (a) { W = a ? Math.max(440, Math.round(H * a)) : 520; this.W = W; },
        draw: function (c, t) {
          screen(c, W, H, '#16283A', '#0E1D2E', function () {
            c.save(); D.rr(c, 10, 54, W - 20, H - 108, 12); c.fillStyle = '#FFFFFF'; c.fill(); c.restore();
            if (!ks.ok || !nb.ok) return;
            /* in at the window (5.2 to 9 s), and, in step 4, back out to the whole kidney (16 to 18.6 s) */
            var s0 = Math.min((W - 60) / ks.w, (H - 128) / ks.h), x0 = (W - ks.w * s0) / 2, y0 = (H - ks.h * s0) / 2;
            var z = ease(seg(t, 5.2, 9)) * (1 - ease(seg(t, 16, 18.6))), sZ = Math.min((W - 60) / ZW.w, (H - 128) / ZW.h), s = lerp(s0, sZ, z);
            var cx = lerp(x0 + (ZW.x + ZW.w / 2) * s0, W / 2, z), cy = lerp(y0 + (ZW.y + ZW.h / 2) * s0, H / 2, z);
            var ox = cx - (ZW.x + ZW.w / 2) * s, oy = cy - (ZW.y + ZW.h / 2) * s;
            c.save(); D.rr(c, 10, 54, W - 20, H - 108, 12); c.clip();
            ks.draw(c, ox, oy, s, (1 - seg(t, 7.6, 9)) + seg(t, 16.2, 17.4));
            /* the block grows out of its own window, and goes back into it */
            var wx = ox + ZW.x * s, wy = oy + ZW.y * s, ww = ZW.w * s, wh = ZW.h * s, bs = Math.min(ww / nb.w, wh / nb.h), bA = seg(t, 6.4, 8.2) * (1 - seg(t, 16.2, 17.4));
            if (bA > .01) {
              var bx0 = wx + (ww - nb.w * bs) / 2, by0 = wy + (wh - nb.h * bs) / 2;
              c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); nb.draw(c, bx0, by0, bs, bA);
              /* step 3 traces the nephron in the order of its words: the glomerulus in the cortex, the loop into the medulla and back,
                 then the collecting duct towards the pelvis (the educator's review: the loop had lit only in step 4) */
              [[BLOCK.glom, 10], [BLOCK.loop, 11.4], [BLOCK.duct, 13.2]].forEach(function (q) { var a = fin(t, q[1]) * bA; if (a > .01) nb.part(c, bx0, by0, bs, q[0], '245,166,35', .75 * a); });
              c.restore();
            }
            var zr = span(t, 3, 9) + .8 * fin(t, 17.6); if (zr > .01) { c.save(); c.globalAlpha *= Math.min(1, zr); c.strokeStyle = 'rgba(14,29,46,.9)'; c.lineWidth = 3; c.strokeRect(wx, wy, ww, wh); c.strokeStyle = '#F2B544'; c.lineWidth = 1.6; c.strokeRect(wx, wy, ww, wh); c.restore(); }
            /* step 4: about a million nephrons: many glomeruli appear through the cortex, from the window outwards */
            var G = t >= 18 ? gloms() : null;
            if (G) { var gc = [ZW.x + ZW.w / 2, ZW.y + ZW.h / 2]; c.save(); c.fillStyle = '#C8455A'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .8;
              G.forEach(function (q) { var d = Math.min(1, Math.hypot(q[0] - gc[0], q[1] - gc[1]) / 260), a = fin(t, 18.4 + d * 1.6, .4); if (a < .01) return; c.globalAlpha = a; c.beginPath(); c.arc(ox + q[0] * s, oy + q[1] * s, 1.9, 0, TAU); c.fill(); c.stroke(); });
              c.restore(); }
            /* while the block fills the picture, a small kidney in the corner keeps the window's place (the educator's review) */
            var th = span(t, 8.6, 16, .5);
            if (th > .01) { var tw = Math.max(34, Math.min(70, (W - ZW.w * sZ) / 2 - 22)), ts = tw / ks.w, tx = 18, ty = 64;
              c.save(); c.globalAlpha *= th; ks.draw(c, tx, ty, ts, 1); c.strokeStyle = '#F2B544'; c.lineWidth = 1.6; c.strokeRect(tx + ZW.x * ts, ty + ZW.y * ts, ZW.w * ts, ZW.h * ts); c.restore(); }
            c.restore();
          });
        },
        labels: function (t) {
          if (!ks.ok || !nb.ok) return [];
          var s0 = Math.min((W - 60) / ks.w, (H - 128) / ks.h), x0 = (W - ks.w * s0) / 2, y0 = (H - ks.h * s0) / 2;
          if (t < 5) return [{ id: 'c', text: 'cortex', x: x0 + 178 * s0, y: y0 + 60 * s0, side: 'T' }, { id: 'm', text: 'medulla', x: x0 + 88 * s0, y: y0 + 88 * s0, side: 'T' },
                             /* the pelvis from its lower right (x 150): a line down from x 110 crossed the lowest pyramid, the medulla (audit 5) */
                             { id: 'p', text: 'pelvis', x: x0 + 150 * s0, y: y0 + 172 * s0, side: 'B' }, { id: 'u', text: 'ureter', x: x0 + 183 * s0, y: y0 + 300 * s0, side: 'B' }];
          if (t >= 9 && t < 16.2) {
            var sZ = Math.min((W - 60) / ZW.w, (H - 128) / ZW.h), ox = W / 2 - (ZW.x + ZW.w / 2) * sZ, oy = H / 2 - (ZW.y + ZW.h / 2) * sZ, ww = ZW.w * sZ, wh = ZW.h * sZ, bs = Math.min(ww / nb.w, wh / nb.h);
            var bx = ox + ZW.x * sZ + (ww - nb.w * bs) / 2, by = oy + ZW.y * sZ + (wh - nb.h * bs) / 2;
            var out = [{ id: 'bc', text: 'cortex', x: bx + 20 * bs, y: by + 60 * bs, side: 'T' }, { id: 'bm', text: 'medulla', x: bx + 30 * bs, y: by + 240 * bs, side: 'B' }];
            if (t >= 10) out.push({ id: 'gl', text: 'glomerulus', x: bx + 187 * bs, y: by + 68 * bs, side: 'T' });
            if (t >= 13.2) out.push({ id: 'du', text: 'collecting duct', x: bx + 115 * bs, y: by + 300 * bs, side: 'B' });
            return out;
          }
          /* step 4: the whole kidney again, its cortex full of glomeruli */
          if (t >= 17.6) {
            /* the glomeruli named from one on the cortex's left side, by a line straight down that crosses no other named part */
            var G = (gloms() || []).filter(function (q) { return q[1] > 150 && q[1] < 250; }), g0 = G.reduce(function (b, q) { return !b || q[0] < b[0] ? q : b; }, null);
            var L4 = [{ id: 'c4', text: 'cortex', x: x0 + 178 * s0, y: y0 + 60 * s0, side: 'T' }, { id: 'm4', text: 'medulla', x: x0 + 88 * s0, y: y0 + 88 * s0, side: 'T' }];
            if (g0 && t >= 18.4) L4.push({ id: 'g4', text: 'glomeruli: one for each nephron', x: x0 + g0[0] * s0, y: y0 + g0[1] * s0, side: 'B' });
            return L4; }
          return [];
        },
        read: function (t, pill) { pill('n', t < 10 ? 'in the cortex and the medulla' : t < 16 ? 'each starts in the cortex' : 'about 1 000 000 in each kidney', t >= 16 ? 'warm' : 'cool'); }
      });
    }
  }));

  /* =============================================================== 6a. The parts of a nephron (station `nephron`) */
  /* Daniel, 6 Dec 2026: "the questions that our department uses makes the students differentiate between the proximal and the distal
     convoluted tubules, and they need to know what each one does and clearly be able to differentiate what the loop of Henle is ...
     right now you just have tubule in general ... Explain the distal and the proximal and the loop of Henle, and make sure that the
     animations clearly show that ... Even if it's not IB ... or even if it's not IGCSE, just don't put it as not being."
     So this film draws ONE nephron in its true shape, part by part, in the words of his own summary's table (T13 Summary, section 4),
     and its lines are IGCSE lines: his department tests them. The film beside it, "The nephron at work", keeps the nephron opened
     out straight and counts one small volume of filtrate.
       The picture, the same in every step: the cortex above, the medulla below; the glomerulus in its Bowman's capsule; the proximal
       convoluted tubule, long and coiled (its cells with microvilli); the loop of Henle, a thin descending limb and a thick
       ascending limb, down into the medulla and back; the distal convoluted tubule, short; the collecting duct, down through the
       medulla, with the cut end of another nephron's tubule joining it. One capillary runs from the glomerulus beside the whole
       tubule, passes behind it at the collecting duct, runs down beside the duct and leaves as a vein.
       Each step lights its own part and moves only what its words name:
         0  the parts, named in order along the tubule
         1  glomerulus and capsule: small particles are forced into the capsule; red cells and proteins stay in the blood
         2  proximal convoluted tubule: ALL the glucose and amino acids cross to the capillary; most water; some ions; urea stays
         3  loop of Henle: ions leave the ascending limb into the medulla's tissue, no water; then water leaves the descending limb
         4  distal convoluted tubule: a few more ions and a little more water
         5  collecting duct: water leaves into the medulla; what is left is urine
     True at every frame: glucose and amino acids are drawn nowhere beyond the proximal tubule; no water leaves the ascending limb; no
     red cell and no protein is ever in the tubule. Water, glucose and amino acids cross a wall only towards the capillary beside it;
     the ions of the ascending limb go into the medulla's tissue, between the two limbs. */
  L.add('nephparts', Film({
    title: 'The parts of a nephron',
    aria: 'One nephron in its true shape. In the cortex: the glomerulus inside the Bowman’s capsule, the long, coiled proximal convoluted tubule and the shorter distal convoluted tubule. The loop of Henle passes down into the medulla and back: a thin descending limb and a thick ascending limb. The collecting duct passes down through the medulla, and the tubule of another nephron joins it. A blood capillary runs beside the whole tubule and beside the collecting duct, then leaves as a vein. Step by step: filtration at the glomerulus; in the proximal convoluted tubule all of the glucose and amino acids, most of the water and some of the ions are reabsorbed, and a window shows the microvilli and mitochondria of its cells; in the loop of Henle ions are moved out of the ascending limb into the medulla, then water leaves the descending limb; in the distal convoluted tubule a few more ions and a little more water are reabsorbed; in the collecting duct water leaves by osmosis into the blood, and urine remains.',
    credit: 'Drawn for this lab, after the nephron of Servier Medical Art (CC BY 4.0) and Dr Mompel’s Topic 13 summary. One nephron of about a million; its parts are drawn far shorter and wider than they are.',
    keyLeft: true,
    key: [['rbcD', 'red blood cell', [1]], ['protein', 'protein', [1]], ['gluH', 'glucose', [1, 2]], ['amino', 'amino acid', [1, 2]], ['ureaD', 'urea', [1, 2, 3, 4, 5]], ['ionS', 'ions (only a few drawn)', [1, 2, 3, 4, 5]], ['h2o', 'water molecule', [1, 2, 3, 4, 5]]],
    M: [0, 8, 16, 26, 36, 43, 52],
    steps: [
      { t: 0, h: 'The parts of a nephron', p: [['ig', 'A nephron starts in the **cortex**, with the **glomerulus** inside the **Bowman’s capsule**. The tubule has three parts: the **proximal convoluted tubule**, the **loop of Henle** and the **distal convoluted tubule**. Proximal means near the glomerulus, distal means far from the glomerulus, and convoluted means coiled. The tubule then joins a **collecting duct**. Many nephrons join one collecting duct.', 'card']] },
      { t: 8, h: 'Glomerulus and Bowman’s capsule: filtration', p: [['ig', 'The blood in the glomerulus is at a **high pressure**. The pressure forces water, glucose, amino acids, urea and ions out of the blood into the **Bowman’s capsule**. Blood cells and proteins are too large: they stay in the blood. This is **filtration**, also named ultrafiltration. The liquid in the capsule is the **filtrate**.', 'card'], ['bey', '★ The filter is the basement membrane round the capillaries of the glomerulus: only small molecules pass through it.'], ['ibhl', 'Ultrafiltration removes solutes from the blood plasma (IB HL D3.3.8).']] },
      { t: 16, h: 'Proximal convoluted tubule: most of the reabsorption', p: [['ig', '**All of the glucose** and **all of the amino acids** are reabsorbed here, by **active transport**. **Most of the water** is reabsorbed by **osmosis**, and **some of the ions** are reabsorbed. The cells of this tubule have **microvilli**: a large surface area for reabsorption. These cells also have many **mitochondria**, which release the energy for active transport.', 'card'], ['ib', 'Microvilli are one adaptation that gives a cell more surface area for its volume (IB B2.3.7). **Sodium-dependent glucose cotransporters** reabsorb the glucose (IB HL B2.1.16).']] },
      { t: 26, h: 'Loop of Henle: ions in the medulla', p: [['ig', 'The **loop of Henle** passes down into the **medulla** and back. The filtrate flows down the **descending limb** and up the **ascending limb**. In the ascending limb, ions are moved out of the filtrate by active transport, and the wall is not permeable to water. So the medulla has a **high concentration of ions**. Because of this, water leaves the descending limb by osmosis.', 'card'], ['ibhl', 'Active transport of sodium ions in the ascending limb maintains a high osmotic concentration in the medulla (IB HL D3.3.9).']] },
      { t: 36, h: 'Distal convoluted tubule: the last adjustments', p: [['ig', '**Some more ions** and **some more water** are reabsorbed here. The body controls how many ions are reabsorbed here, so the concentrations of ions in the blood remain constant. This tubule also helps to keep the pH of the blood constant.', 'card'], ['bey', '★ To keep the pH constant, the cells of this tubule move hydrogen ions from the blood into the filtrate. The hormone aldosterone makes this tubule reabsorb more sodium ions.']] },
      { t: 43, h: 'Collecting duct: urine', p: [['ig', 'The **collecting duct** passes down through the medulla. The medulla has a high concentration of ions, so **water leaves** the filtrate by **osmosis** and returns to the blood. The volume of water that leaves depends on how much water the body needs. The liquid that remains is **urine**: urea, excess water and excess ions. The urine flows to the pelvis of the kidney.', 'card'], ['bey', '★ The hormone ADH controls the volume of water that is reabsorbed here. More ADH: the wall of the collecting duct is more permeable to water, more water is reabsorbed, and the urine is more concentrated. Less ADH: the urine is dilute.'], ['ibhl', 'The hormone **ADH** makes the cells of the collecting duct put more **aquaporins** into their membranes, so more water is reabsorbed (IB HL D3.3.10).']] }
    ],
    make: function () {
      var NOW = 0, W = 600, H = 470, BY = 236;                                     /* BY: where the cortex ends and the medulla begins */
      var G = { cx: 92, cy: 112, R: 42 };
      /* the tubule's middle line, from the capsule to the foot of the collecting duct, in the film's own units (600 x 470). The proximal
         convoluted tubule is long and coiled (two tall bends); the distal one is short, with one low bend (the science review, 6 Dec 2026:
         the two had been drawn alike, and a pupil would confuse them) */
      var TUBE = D.line(D.smooth([[132, 112], [146, 105], [156, 90], [165, 74], [184, 66], [203, 74], [211, 92], [216, 114], [223, 138], [240, 152], [257, 140], [263, 116], [268, 94], [277, 76], [296, 66], [314, 72], [321, 90], [322, 116],
        [322, 150], [322, 200], [322, 260], [322, 320], [322, 350], [322, 367], [329, 385], [347, 392], [365, 385], [372, 367], [372, 350], [372, 320], [372, 260], [372, 200], [373, 174], [380, 152], [394, 140],
        [412, 136], [430, 143], [446, 154], [464, 154], [480, 141], [494, 126], [510, 117], [524, 122], [533, 138], [536, 160], [536, 220], [536, 300], [536, 400], [536, 486]], 8), 2);
      var U = { pct1: TUBE.near([321, 90]), desc0: TUBE.near([322, 150]), bend: TUBE.near([347, 392]), medA: TUBE.near([372, 252]), asc1: TUBE.near([372, 200]), lh1: TUBE.near([373, 174]), dct0: TUBE.near([394, 140]), dct1: TUBE.near([524, 122]), cd0: TUBE.near([536, 170]) };
      /* half the width of the space inside, and the thickness of the wall, along the tubule: the proximal tubule is the widest, with the
         thickest wall; the descending limb is thin, its wall of flat cells; the ascending limb is thick */
      function hw(f) { return f < U.pct1 ? 7 : f < U.bend - .012 ? lerp(7, 3.4, D.sstep(U.pct1, U.desc0, f)) : f < U.asc1 ? lerp(3.4, 5, D.sstep(U.bend - .012, U.bend + .03, f)) : f < U.dct1 ? lerp(5, 5.6, D.sstep(U.asc1, U.dct0, f)) : lerp(5.6, 8.5, D.sstep(U.dct1, U.cd0, f)); }
      function th(f) { return f < U.pct1 ? 6.5 : f < U.bend - .012 ? lerp(6.5, 1.9, D.sstep(U.pct1, U.desc0, f)) : f < U.asc1 ? lerp(1.9, 6.5, D.sstep(U.bend - .012, U.bend + .03, f)) : f < U.dct1 ? lerp(6.5, 4.4, D.sstep(U.asc1, U.dct0, f)) : lerp(4.4, 5, D.sstep(U.dct1, U.cd0, f)); }
      function coff(f) { return hw(f) + th(f) + 6.5; }                             /* the capillary's middle line: close beside the wall */
      var F1 = D.line(TUBE.aside(function (f) { return hw(f); }), 2), F2 = D.line(TUBE.aside(function (f) { return -hw(f); }), 2);
      var WALLC = { fill: '#E3A552', line: 'rgba(118,66,12,.8)', nucleus: 'rgba(112,58,12,.85)', edge: '#8A5416', inner: '#F4CB8C' };
      var LUM = '#2E7096';
      /* the capsule: a thin wall round the glomerulus, open towards the tubule */
      var CAPS = D.line(D.arcPts(G.cx, G.cy, G.R, 14, 346), 2);
      /* the blood: the afferent arteriole in, a knot of three loops, the efferent arteriole out, then ONE capillary beside the tubule
         (to the right of its line: below the two convoluted tubules, outside the loop). At the collecting duct the capillary passes
         behind the tubule and runs down beside the duct, through the medulla, then turns up as a vein that leaves at the edge of the
         cortex (the review: no vessel stood beside the duct, so the water had nowhere to go; and the vein, which crossed the duct, read
         as a side pipe of filtrate) */
      function K(a) { return a.map(function (q) { return [G.cx + q[0] * .74, G.cy + q[1] * .74]; }); }
      var AFF = D.line(D.smooth([[-14, 40], [14, 48], [36, 64], [52, 80], [65, 93]], 8), 2);
      var KNOT = [
        K([[-36, -26], [-27, -16], [-20, -2], [-6, 10], [6, 30], [-10, 38], [-25, 28], [-27, 12], [-31, 2], [-44, -3]]),
        K([[-36, -26], [-26, -22], [-14, -35], [6, -39], [22, -25], [16, -8], [-2, -9], [-16, -3], [-30, 0], [-44, -3]]),
        K([[-36, -26], [-26, -19], [-8, -24], [14, -14], [26, 4], [16, 22], [0, 18], [-14, 8], [-30, 1], [-44, -3]])
      ].map(function (q) { return D.line(D.smooth(q, 8), 2); });
      function at(u, off) { var a = TUBE.at(u); return [a[0] + a[2] * (off || 0), a[1] + a[3] * (off || 0)]; }
      var C0 = .012, C1 = TUBE.near([500, 121]), CAP0 = at(C0, coff(C0));
      var CAPL = D.line(TUBE.part(C0, C1).aside(function (f) { return coff(lerp(C0, C1, f)); }), 2);
      /* the efferent arteriole: out at the same side as the blood came in, then under the capsule to the capillary */
      var EFF = D.line(D.smooth([[59, 110], [45, 122], [44, 144], [60, 163], [88, 169], [114, 161], [130, 145], [CAP0[0], CAP0[1]]], 8), 2);
      var ce = CAPL.at(1), VRX = 558;
      var VR = D.line(D.smooth([[ce[0], ce[1]], [511, 152], [520, 166], [536, 174], [550, 178], [557, 192], [VRX, 214], [VRX, 300], [VRX, 398], [560, 420], [567, 432]], 8), 2);
      var VEIN = D.line(D.smooth([[567, 432], [574, 422], [576, 400], [576, 300], [576, 264], [580, 248], [592, 238], [624, 233]], 8), 2);
      var VESC = { wall: '#F2B9AC', fill: '#D8473E', wallW: 1.5, shine: .17 }, VEINC = { wall: '#263E7C', fill: '#4F74C8', wallW: 1.5, shine: .2 };
      /* the end of ANOTHER nephron's tubule, cut short: many nephrons join one collecting duct */
      var STUB = D.line(D.smooth([[452, 200], [476, 198], [498, 202], [516, 212], [528, 224], [536, 236]], 8), 2), SH = 5.2, ST = 4.4;
      var S1 = D.line(STUB.aside(SH), 2), S2 = D.line(STUB.aside(-SH), 2);
      function lumen(c, u0, u1) { var A0 = F1.part(u0, u1).pts, B0 = F2.part(u0, u1).pts; D.trace(c, A0, B0); }
      /* the window of step 3: three cells of the proximal tubule's wall, magnified */
      var PW = { x: 152, y: 247, w: 138, h: 90 };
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
         gate (0 to 1): how far the leaving has begun (the water of the loop waits for the medulla's ions) */
      function stream(c, amb, n, speed, u0, u1, leave, share, draw, seed, gate) {
        var g = gate == null ? 1 : gate;
        for (var i = 0; i < n; i++) {
          var k = ((amb * speed + i / n + (seed || 0)) % 1), u = lerp(u0, u1, k), lane = ((i * 7 + 3) % 5 - 2) / 2 * Math.max(0, hw(u) - 3), goes = leave && (i % share.of) < share.n;
          var x0 = goes ? lerp(leave[0], leave[1], ((i * 5 + 2) % 7) / 6) : 2, out = goes ? ease(seg(k, x0, x0 + .16)) * g : 0;
          var p = at(u, lerp(lane, coff(u), out)), al = Math.min(1, k * 9, (1 - k) * 9) * (goes ? 1 - g * seg(k, x0 + .3, x0 + .44) : 1);
          if (al > .02) draw(c, p[0], p[1], al, i);
        }
      }
      var o = clocks({
        W: W, H: H,
        fit: function (a) { W = a ? Math.max(600, Math.round(H * a)) : 600; this.W = W; },
        /* room at each side for names: beside the window of step 3, beside the two limbs, and left of the collecting duct */
        margins: function () { var DX = (W - 600) / 2; return NOW >= 16 && NOW < 26 ? [DX + PW.x - 4, 20] : NOW >= 26 && NOW < 36 ? [DX + 296, W - (DX + 398)] : [DX + 514, 20]; },
        draw: function (c, t) {
          var amb = this.amb, DX = (W - 600) / 2; NOW = t;
          function lit(a, b) { return span(t, a, b, .6); }
          screen(c, W, H, '#11283C', '#0A1826', function () {
            c.save(); c.translate(DX, 0);
            /* the two regions: the cortex above, the medulla below; the medulla's concentration of ions is drawn as a deeper tone lower
               down, and from step 4 as the ions themselves in its tissue */
            var gm = c.createLinearGradient(0, BY, 0, H), salt = .35 + .65 * fin(t, 28, 5);
            gm.addColorStop(0, 'rgba(148,163,184,' + (.05 * salt).toFixed(3) + ')'); gm.addColorStop(1, 'rgba(148,163,184,' + (.3 * salt).toFixed(3) + ')');
            c.fillStyle = 'rgba(232,150,120,.07)'; c.fillRect(-DX, 0, W, BY); c.fillStyle = gm; c.fillRect(-DX, BY, W, H - BY);
            c.strokeStyle = 'rgba(226,232,240,.4)'; c.lineWidth = 1; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(-DX, BY); c.lineTo(W - DX, BY); c.stroke(); c.setLineDash([]);
            var ink = c.createLinearGradient(0, 0, 0, 1); ink.addColorStop(0, '#CBD5E1'); ink.addColorStop(1, '#CBD5E1');
            /* the two words stay at least 7 pt tall on the screen, a phone's too */
            var perUnit = (c.getTransform ? Math.abs(c.getTransform().a) : 1) / (window.devicePixelRatio || 1), fs = Math.max(12, Math.min(18, 9.6 / (perUnit || 1)));
            c.fillStyle = ink; c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('cortex', 14 - DX * .5, BY - 8); c.textBaseline = 'top'; c.fillText('medulla', 14 - DX * .5, BY + 8);
            if (t > 27.4) DOTS.forEach(function (q) { var ad = fin(t, 27.6 + 4.4 * q[2], .9) * .62; if (ad > .02) P.ion(c, q[0], q[1], 1.9, ad); });
            /* the blood's vessels: the vein first, then the capillary that becomes it */
            D.vessels(c, [{ ln: VEIN, w: 7 }], VEINC);
            var gv = c.createLinearGradient(0, 380, 0, 434); gv.addColorStop(0, VESC.fill); gv.addColorStop(1, VEINC.fill);
            D.vessels(c, [{ ln: AFF, w: function (f) { return lerp(15, 10, f); } }, { ln: EFF, w: 6.4 }, { ln: CAPL, w: 6 }, { ln: VR, w: 6, fill: gv }].concat(KNOT.map(function (ln) { return { ln: ln, w: 6.4, rim: false }; })), VESC);
            /* the other nephron's tubule: its wall, then its liquid */
            D.cellWall(c, S1, ST, 12, WALLC); D.cellWall(c, S2, -ST, 12, WALLC);
            D.trace(c, S1.pts, S2.pts); c.fillStyle = LUM; c.fill();
            /* the capsule's space and the tubule's, filled with filtrate; lower in the collecting duct it is urine */
            c.save(); c.beginPath(); c.arc(G.cx, G.cy, G.R, 0, TAU); c.fillStyle = 'rgba(46,112,150,.5)'; c.fill(); c.restore();
            lumen(c, 0, 1); c.fillStyle = LUM; c.fill();
            var ur = fin(t, 45, 4); if (ur > .01) { c.save(); lumen(c, U.cd0, 1); c.clip(); var gu = c.createLinearGradient(0, 262, 0, H); gu.addColorStop(0, 'rgba(233,205,85,0)'); gu.addColorStop(.6, 'rgba(233,205,85,' + (.95 * ur).toFixed(3) + ')'); gu.addColorStop(1, 'rgba(233,205,85,' + (.95 * ur).toFixed(3) + ')'); c.fillStyle = gu; c.fillRect(500, 250, 80, 250); c.restore(); }
            /* the glomerulus's knot again over the capsule's liquid, so the blood stays red inside it */
            D.vessels(c, KNOT.map(function (ln) { return { ln: ln, w: 6.4, rim: false }; }), VESC);
            /* the walls: one cell thick, each cell with its nucleus */
            D.cellWall(c, CAPS, -3.4, 15, WALLC);   /* outwards: the arc runs clockwise, so its right is its inside */
            D.cellWall(c, F1, function (f) { return th(f); }, 12, WALLC); D.cellWall(c, F2, function (f) { return -th(f); }, 12, WALLC);
            /* where the other nephron's tubule opens into the duct: its liquid again, over the duct's wall */
            D.trace(c, S1.part(.62, 1).pts, S2.part(.62, 1).pts); c.fillStyle = LUM; c.fill();
            var s0 = S1.at(0), s1 = S2.at(0); c.strokeStyle = WALLC.edge; c.lineWidth = 1.3; c.beginPath(); c.moveTo(s0[0], s0[1]); c.lineTo(s1[0], s1[1]); c.stroke();
            /* the microvilli of the proximal convoluted tubule's cells: a fringe on the inside of its wall */
            c.save(); c.strokeStyle = '#F7D9A6'; c.lineWidth = 1.1; c.beginPath();
            for (var m = .016, dm = 2.7 / TUBE.len; m < U.pct1 - .008; m += dm) { [1, -1].forEach(function (sd) { var a = TUBE.at(m), h = hw(m); c.moveTo(a[0] + a[2] * sd * h, a[1] + a[3] * sd * h); c.lineTo(a[0] + a[2] * sd * (h - 3.8), a[1] + a[3] * sd * (h - 3.8)); }); }
            c.stroke(); c.restore();
            /* the part this step is about is lit: a soft light along its stretch of the tubule */
            /* (layers of a wide, faint line, never the canvas's blur filter: an iPad's browser has none) */
            function glow(u0, u1, a) { if (a <= .01 || u1 - u0 < .004) return; var pts = TUBE.part(u0, u1).pts; c.save(); c.strokeStyle = '#FFE9A8'; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
              [[40, .045], [32, .06], [25, .07]].forEach(function (g) { c.globalAlpha = a * g[1]; c.lineWidth = g[0]; D.trace(c, pts); c.stroke(); }); c.restore(); }
            var sweep = t < 8 ? ease(seg(t, .6, 6.4)) : 0;
            if (t < 8.6) glow(Math.max(0, sweep - .14), sweep, (1 - fin(t, 7.4, .6)) * seg(t, .6, 1.2));
            glow(0, U.pct1, lit(16, 26)); glow(U.pct1, U.lh1, lit(26, 36)); glow(U.lh1, U.dct1, lit(36, 43)); glow(U.cd0 - .02, 1, lit(43, 52));
            if (lit(8, 16) > .01) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#FFE9A8'; [[10, .05], [6, .06], [2, .07]].forEach(function (g) { c.globalAlpha = lit(8, 16) * g[1]; c.beginPath(); c.arc(G.cx, G.cy, G.R + g[0], 0, TAU); c.fill(); }); c.restore(); }
            /* ---- step 2: filtration. Red cells and proteins go round the knot and stay in it; small particles cross to the capsule */
            var a1 = lit(8, 16);
            if (a1 > .01) {
              for (var r = 0; r < 4; r++) { var ln = KNOT[r % 3], kr = (amb * .16 + r / 4) % 1, q = ln.at(kr); P.rbc(c, q[0], q[1], 5.2, a1 * Math.min(1, kr * 8, (1 - kr) * 8), ln.dir(kr), true); }
              for (var pr = 0; pr < 2; pr++) { var lp = KNOT[(pr + 1) % 3], kp = (amb * .12 + pr / 2 + .2) % 1, qp = lp.at(kp); P.protein(c, qp[0], qp[1], 3.4, a1 * Math.min(1, kp * 8, (1 - kp) * 8), 5, pr + 3, kp * 4); }
              var KIND = [P.glucose, P.urea, P.ion, P.amino, P.water, P.urea, P.ion, P.glucose, P.water, P.ion, P.amino, P.urea], SIZE = [4.6, 3.6, 2.4, 3.6, 3, 3.6, 2.4, 4.6, 3, 2.4, 3.6, 3.6];
              for (var s1i = 0; s1i < 12; s1i++) {
                var kf = (amb * .11 + s1i / 12) % 1, ang = (s1i * 137.5) * Math.PI / 180, ro = lerp(10, G.R - 9, ease(seg(kf, 0, .5))), mv = ease(seg(kf, .55, 1));
                var px = lerp(G.cx + Math.cos(ang) * ro, 136, mv), py = lerp(G.cy + Math.sin(ang) * ro, 112, mv);
                KIND[s1i](c, px, py, SIZE[s1i], a1 * Math.min(1, kf * 7, (1 - kf) * 7), KIND[s1i] === P.amino ? -1.2 : (KIND[s1i] === P.glucose ? .3 : undefined));
              }
            }
            /* ---- step 3: the proximal convoluted tubule. All of the glucose and amino acids leave; most water; some ions; urea stays */
            var a2 = lit(16, 26);
            if (a2 > .01) {
              stream(c, amb, 4, .07, .01, U.pct1, [.12, .5], { of: 1, n: 1 }, function (cc, x, y, al) { P.glucose(cc, x, y, 4.6, al * a2, .3); }, 0);
              stream(c, amb, 3, .07, .01, U.pct1, [.2, .55], { of: 1, n: 1 }, function (cc, x, y, al) { P.amino(cc, x, y, 3.6, al * a2, -1.2); }, .13);
              stream(c, amb, 6, .07, .01, U.pct1, [.25, .62], { of: 3, n: 2 }, function (cc, x, y, al, i) { P.water(cc, x, y, 3, al * a2, i); }, .31);
              stream(c, amb, 6, .07, .01, U.pct1, [.3, .6], { of: 3, n: 1 }, function (cc, x, y, al) { P.ion(cc, x, y, 2.4, al * a2); }, .47);
              stream(c, amb, 4, .07, .01, U.pct1, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a2); }, .61);
              /* the window: three cells of this tubule's wall, magnified. Above them the filtrate, their microvilli in it; in each cell
                 its nucleus and its mitochondria; below them the blood capillary. Glucose and amino acids cross from the filtrate,
                 through a cell, into the blood */
              c.save(); c.globalAlpha *= a2;
              A.callout(c, at(TUBE.near([240, 152]), coff(TUBE.near([240, 152])) - 4), PW);
              A.panel(c, PW, function () {
                var x = PW.x, y = PW.y, w = PW.w, cw = w / 3, yT = y + 24, yB = y + 66, yC = y + 71, k;
                c.fillStyle = LUM; c.fillRect(x, y, w, 26);
                c.fillStyle = WALLC.fill; c.fillRect(x, yT, w, yB - yT); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, yT, w, 9);
                for (var mx = x + 1.2; mx < x + w - 2; mx += 4.6) { D.rr(c, mx, yT - 11, 2.9, 13, 1.4); c.fillStyle = '#EDBB73'; c.fill(); c.strokeStyle = WALLC.edge; c.lineWidth = .7; c.stroke(); }
                c.strokeStyle = WALLC.line; c.lineWidth = 1.1; c.beginPath(); for (k = 1; k < 3; k++) { c.moveTo(x + cw * k, yT); c.lineTo(x + cw * k, yB); } c.stroke();
                c.strokeStyle = WALLC.edge; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, yB); c.lineTo(x + w, yB); c.stroke();
                for (k = 0; k < 3; k++) {
                  var cx = x + cw * (k + .5);
                  c.beginPath(); c.ellipse(cx + 2, yT + 17, 8, 6.4, 0, 0, TAU); c.fillStyle = WALLC.nucleus; c.fill();
                  D.mito(c, cx - 12, yB - 9, 14, 6, .25); D.mito(c, cx + 11, yB - 8, 13, 6, -.35); D.mito(c, cx - 14, yT + 12, 12, 5.6, 1.25);
                }
                c.fillStyle = VESC.fill; c.fillRect(x, yC, w, PW.h - (yC - y)); c.fillStyle = 'rgba(24,4,14,.16)'; c.fillRect(x, yC, w, 3); c.strokeStyle = VESC.wall; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, yC); c.lineTo(x + w, yC); c.stroke();
                for (k = 0; k < 5; k++) {
                  var kk = (amb * .085 + k / 5) % 1, gx = x + 15 + k * 25 + Math.max(0, kk - .74) * 70, gy = lerp(y + 9, y + 81, ease(seg(kk, .08, .74))), ga = Math.min(1, kk * 9, (1 - kk) * 7);
                  if (k % 2) P.amino(c, gx, gy, 3.4, ga, -1.2); else P.glucose(c, gx, gy, 4.3, ga, .3);
                }
              });
              c.restore();
            }
            /* ---- step 4: the loop of Henle. First the cause: ions are moved out of the thick ascending limb into the medulla's tissue,
               and no water follows them. Then the result: water leaves the thin descending limb (two molecules in three; the rest goes
               on up the ascending limb, where none leaves) */
            var a3 = lit(26, 36);
            if (a3 > .01) {
              stream(c, amb, 6, .055, U.pct1, U.lh1, [.14, .4], { of: 3, n: 2 }, function (cc, x, y, al, i) { P.water(cc, x, y, 3, al * a3, i); }, 0, fin(t, 30.4, 1.6));
              for (var j = 0; j < 6; j++) {
                var kj = (amb * .06 + j / 6) % 1, uj = lerp(U.bend + .035, U.medA - .012, ((j * 5) % 6) / 5), go = ease(seg(kj, 0, .42)), cross = ease(seg(kj, .42, .64));
                var pj = at(lerp(U.bend - .012, uj, go), lerp(((j * 7 + 3) % 5 - 2) * .8, -(hw(uj) + th(uj) + 5 + (j % 3) * 4.5), cross));
                P.ion(c, pj[0], pj[1], 2.4, a3 * Math.min(1, kj * 10) * (1 - seg(kj, .86, 1)));
              }
              stream(c, amb, 4, .05, U.pct1, U.lh1, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a3); }, .23);
              stream(c, amb, 2, .05, U.pct1, U.lh1, null, null, function (cc, x, y, al) { P.ion(cc, x, y, 2.4, al * a3); }, .37);
            }
            /* ---- step 5: the distal convoluted tubule. A few more ions and a little more water */
            var a4 = lit(36, 43);
            if (a4 > .01) {
              stream(c, amb, 4, .07, U.lh1, U.dct1, [.2, .6], { of: 2, n: 1 }, function (cc, x, y, al) { P.ion(cc, x, y, 2.4, al * a4); }, 0);
              stream(c, amb, 4, .07, U.lh1, U.dct1, [.25, .6], { of: 2, n: 1 }, function (cc, x, y, al, i) { P.water(cc, x, y, 3, al * a4, i); }, .2);
              stream(c, amb, 4, .07, U.lh1, U.dct1, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a4); }, .4);
            }
            /* ---- step 6: the collecting duct. Water leaves by osmosis, across the medulla's tissue into the capillary beside the duct
               (two molecules in three: the volume varies with the body's need); urea, the other water and the ions are the urine */
            var a5 = lit(43, 52);
            if (a5 > .01) {
              for (var w5 = 0; w5 < 6; w5++) {
                var kw = (amb * .08 + w5 / 6) % 1, uw = lerp(U.cd0 + .01, .97, kw), g5 = w5 % 3 < 2, x5 = .2 + ((w5 * 5 + 1) % 6) / 6 * .3, ow = g5 ? ease(seg(kw, x5, x5 + .16)) : 0;
                var pw = at(uw, lerp((w5 % 3 - 1) * 2.4, -(VRX - 536), ow)); P.water(c, pw[0], pw[1], 3, a5 * Math.min(1, kw * 9, (1 - kw) * 9) * (g5 ? 1 - seg(kw, x5 + .34, x5 + .5) : 1), w5);
              }
              stream(c, amb, 5, .06, U.cd0, 1, null, null, function (cc, x, y, al) { P.urea(cc, x, y, 3.6, al * a5); }, .15);
              /* an ion has a dark ring here, so it is seen on the yellow of the urine */
              stream(c, amb, 4, .06, U.cd0, 1, null, null, function (cc, x, y, al) { P.ion(cc, x, y, 2.4, al * a5); cc.save(); cc.globalAlpha *= al * a5; cc.beginPath(); cc.arc(x, y, 3, 0, TAU); cc.strokeStyle = 'rgba(15,30,45,.85)'; cc.lineWidth = .9; cc.stroke(); cc.restore(); }, .4);
            }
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
          } else if (t < 16) { nm2('gl', 'glomerulus', pGl, 'T'); nm2('bc', 'Bowman’s capsule', pBc, 'T'); }
          else if (t < 26) { nm2('pct', 'proximal convoluted tubule', pPct, 'T'); nm2('mv', 'microvilli', [PW.x + 12, PW.y + 19], 'L'); nm2('mt', 'mitochondria', [PW.x + PW.w / 6 - 12, PW.y + 57], 'L'); nm2('cap', 'blood capillary', [PW.x + 12, PW.y + 82], 'L'); }
          else if (t < 36) { nm2('dl', 'descending limb', [322, 300], 'L'); nm2('al', 'ascending limb', [372, 290], 'R'); if (t >= 29) nm2('hi', 'high concentration of ions', [444, 384], 'B'); }
          else if (t < 43) { nm2('dct', 'distal convoluted tubule', pDct, 'T'); }
          else { nm2('cd', 'collecting duct', pCd, 'L'); nm2('ur', 'urine, to the pelvis', [536, 410], 'L'); nm2('cap', 'blood capillary', [VRX, 222], 'T'); }
          return out;
        },
        keyNow: function (t) { return t < 8 ? [] : t < 16 ? ['rbcD', 'protein', 'gluH', 'amino', 'ureaD', 'ionS', 'h2o'] : t < 26 ? ['gluH', 'amino', 'ureaD', 'ionS', 'h2o'] : ['ureaD', 'ionS', 'h2o']; }
      });
      return o;
    }
  }));

  /* =============================================================== 6. The nephron at work (station `nephron`) */
  /* The nephron opened out: the glomerulus in its capsule on the left, the tubule along the top, the collecting duct down the right,
     the capillaries along the bottom (the same parts as Servier's drawing beside the station). We follow ONE parcel of filtrate:
     6 glucose, 10 urea and 10 ions are drawn in it (only a few of each: there are far more ions than glucose or urea). */
  /* Geometry (the film's own units, 600 x 470): the capsule round the glomerulus on the left; the tubule along the top; the capillary
     close under it (only the two thin walls between, where reabsorbed substances cross); at the right the capillary turns down to the
     renal vein, and the tubule turns down beyond it as the collecting duct, to the pelvis. */
  var NEPH = { cx: 92, cy: 150, R: 58, tubeY: 150, tubeH: 58, tubeX0: 150, tubeX1: 470, ductX: 540, ductY1: 450, capY: 232, capH: 40, veinX: 482 };
  var NG = 6, NU = 10, NI = 10, UBACK = 4, IBACK = 5;   /* some of the ions: half (8 of 10 had read as most: audit 4) */
  L.add('nephfilm', Film({
    title: 'The nephron at work',
    aria: 'Blood reaches the glomerulus at a high pressure. Water, glucose, urea and ions are filtered into the Bowman’s capsule; red blood cells and proteins stay in the blood. Along the tubule, all of the glucose, most of the water and some of the ions are reabsorbed into the blood in the capillary; about two fifths of the urea diffuses back, the rest stays. What remains flows through the collecting duct, where water can still be reabsorbed, and becomes urine.',
    credit: 'Drawn for this lab: the parts of Servier Medical Art’s nephron, drawn straight. One small volume of filtrate is followed; only a few of its particles are drawn.',
    pills: [['g', 'Glucose:'], ['u', 'Urea:'], ['w', 'Water:']],
    keyLeft: true,
    key: [['rbcD', 'red blood cell'], ['protein', 'protein'], ['gluH', 'glucose'], ['ureaD', 'urea'], ['ionS', 'ions (only a few drawn)'], ['carrier', 'carrier protein', [3, 4]], ['vol0', 'the volume it had at first', [4, 5]], ['h2o', 'water molecule', [4]], ['liquid', 'filtrate', [1, 2, 3, 4, 5, 6]], ['urineL', 'urine', [6]]],
    M: [0, 5, 11, 16, 22, 29, 35, 42],
    steps: [
      { t: 0, h: 'A nephron and its blood', p: [['ig', 'Blood from a branch of the **renal artery** flows into a knot of capillaries, the **glomerulus**, inside the **Bowman’s capsule**. Then the blood flows through a capillary along the **tubule**, and then to the **renal vein**.']] },
      { t: 5, h: 'High pressure', p: [['ig', 'The blood in the glomerulus is at a **high pressure**. The pressure forces water and small molecules through the walls of the capillaries into the capsule. Blood cells and proteins are too large: they remain in the blood.', 'card'], ['ibhl', '**Ultrafiltration** (IB HL D3.3.8): the capillary wall keeps blood cells in the blood; the **basement membrane** and the **podocytes** of the capsule stop proteins.']] },
      { t: 11, h: 'The filtrate', p: [['ig', 'The liquid in the capsule is the **filtrate**: water, glucose, urea and ions, with no blood cells and no protein.', 'card']] },
      { t: 16, h: 'All of the glucose', p: [['ig', 'In the **proximal convoluted tubule**, **all of the glucose** is **reabsorbed** into the blood.', 'card'], ['ibhl', 'In the **proximal convoluted tubule**, **sodium-dependent glucose cotransporters** move glucose into the tubule cells (IB HL B2.1.16).'], ['bey', 'It is reabsorbed by **active transport** (Topic 3).']] },
      { t: 22, h: 'Most of the water, some of the ions', p: [['ig', '**Most of the water** is reabsorbed, and **some of the ions** are reabsorbed too.', 'card'], ['bey', 'Water is reabsorbed by **osmosis** (Topic 3). In a real nephron about 99 % of the water is reabsorbed: only a hundredth of this volume of filtrate would remain.']] },
      { t: 29, h: 'Urea becomes more concentrated', p: [['ig', '**Most of the urea is not reabsorbed**, so, as the water is reabsorbed, the **concentration of urea** rises.', 'card'], ['bey', 'About two fifths of the urea filtered **diffuses** back into the blood: here, 4 of the 10.']] },
      { t: 35, h: 'Urine', p: [['ig', 'What remains flows through the **collecting duct**, a tube that many nephrons join, where water can still be reabsorbed. It becomes **urine**: urea, excess water and excess ions.']] }
    ],
    make: function () {
      /* LEN2: most of the water reabsorbed leaves about two fifths (it had left half, the same share as the ions' "some": the educator's
         review, 5 Dec 2026); its first size stays drawn, dashed, beside it. LEN3: with 4 of the 10 urea gone the concentration of urea
         still RISES in step 6, as its words say: 6 in 37 is more than 10 in 62 (it was 6 in 40 after 10 in 56: a fall; the independent
         review, 5 Dec 2026) */
      /* SH: the drawing stands a little to the right, so the efferent arteriole has room to leave the capsule on its left */
      var SH = 10, W = 600, H = 470, N = NEPH, wallY = N.tubeY + N.tubeH / 2 + 1, capTop = N.capY - N.capH / 2, DX = SH, LEN1 = 150, LEN2 = 62, LEN3 = 37;
      /* The drawing's lines (5 Dec 2026, Daniel: "the vessels, the junctions ... look simple ... not accurately biologically speaking").
         Every vessel and tubule is a smooth line with a wall (js/ex-draw.js). TOP and BOT: the two faces of ONE space, the Bowman's
         capsule, the tubule and the collecting duct, its wall one cell thick (thin round the capsule, thicker along the tubule), its
         corners curves. The blood enters and leaves the capsule at ONE place, on its left, as in a real nephron: the afferent
         arteriole (AFF, wider), the knot of capillaries that join and divide (KNOT), and the efferent arteriole (narrower), which
         runs on under the capsule as the capillary beside the tubule and turns down, round a curve, to the renal vein (EFF). */
      var RC = N.R - 1, yT = N.tubeY - N.tubeH / 2 + 4, yB = N.tubeY + N.tubeH / 2 - 4, xR = N.ductX + N.tubeH / 2 - 4, xL = N.ductX - N.tubeH / 2 + 4;
      var TOP = D.line(D.smooth(D.arcPts(N.cx, N.cy, RC, 236, 318).concat([[N.cx + 52, yT - 4.5], [N.cx + 64, yT - .7], [N.cx + 80, yT]]), 8).concat(D.rounded([[N.cx + 98, yT], [xR, yT], [xR, H + 16]], 20)));
      var BOT = D.line(D.smooth(D.arcPts(N.cx, N.cy, RC, 173, 42).concat([[N.cx + 52, yB + 4.5], [N.cx + 64, yB + .7], [N.cx + 80, yB]]), 8).concat(D.rounded([[N.cx + 98, yB], [xL, yB], [xL, H + 16]], 14)));
      var POLE = D.arcPts(N.cx, N.cy, RC, 173, 236);
      function lumen(c) { c.beginPath(); TOP.pts.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); for (var i = BOT.pts.length - 1; i >= 0; i--) c.lineTo(BOT.pts[i][0], BOT.pts[i][1]); POLE.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.closePath(); }
      function thW(q) { return lerp(5, 10, D.sstep(N.cx + 34, N.cx + 74, q[0])); }
      var WALLC = { fill: '#E3A552', line: 'rgba(118,66,12,.8)', nucleus: 'rgba(112,58,12,.85)', edge: '#8A5416', inner: '#F4CB8C' };
      var VESC = { wall: '#F2B9AC', fill: '#D8473E', wallW: 1.7, shine: .17 };
      function K(a) { return a.map(function (q) { return [N.cx + q[0], N.cy + q[1]]; }); }
      var AFF = D.line(D.smooth([[-22, 40], [4, 66], [26, 92], [42, 112], [55, 124], [64, 130]], 8));
      var EFF = D.line(D.smooth([[62, 150], [36, 144], [17, 152], [10, 176], [14, 204], [30, 228], [60, N.capY + 3], [100, N.capY + 4], [135, N.capY + 1], [160, N.capY], [190, N.capY]], 8).concat(D.rounded([[200, N.capY], [N.veinX, N.capY], [N.veinX, H + 16]], 30)));
      /* the knot: three loops of capillary, each from the end of the afferent arteriole round to the start of the efferent one, lying
         over and under one another. STUB: the first and last stretch of each loop, drawn again as one piece with the two arterioles,
         so the blood's way in and its way out are open and joined */
      var KNOT = [
        K([[-36, -26], [-27, -16], [-20, -2], [-6, 10], [6, 30], [-10, 38], [-25, 28], [-27, 12], [-31, 2], [-44, -3]]),
        K([[-36, -26], [-26, -22], [-14, -35], [6, -39], [22, -25], [16, -8], [-2, -9], [-16, -3], [-30, 0], [-44, -3]]),
        K([[-36, -26], [-26, -19], [-8, -24], [14, -14], [26, 4], [16, 22], [0, 18], [-14, 8], [-30, 1], [-44, -3]])
      ].map(function (q) { return D.line(D.smooth(q, 8), 2); });
      var STUB = []; KNOT.forEach(function (ln) { STUB.push(ln.part(0, 20 / ln.len), ln.part(1 - 22 / ln.len, 1)); });
      function affW(f) { return lerp(30, 14, D.sstep(.84, 1, f)); }
      /* the efferent arteriole is narrow; it widens into the capillary under the tubule, which narrows a little as it turns down */
      var FE = EFF.near([104, N.capY + 4]), FCAP0 = .012, FCAP1 = 1;
      function effW(f, q) { return f < FE ? lerp(12, 17, D.sstep(0, .03, f)) : lerp(17, N.capH, D.sstep(FE, FE + 64 / EFF.len, f)) * lerp(1, (N.capH - 4) / N.capH, D.sstep(N.capY + 6, N.capY + 64, q[1])); }
      /* in the duct the parcel keeps its area (it had grown a fifth as it turned) */
      var DUCT_W = N.tubeH - 12, DUCT_H = LEN3 * (N.tubeH - 10) / (N.tubeH - 12);
      /* the parcel: its centre moves along the tubule; its length shrinks as water is reabsorbed (to LEN2), and again while urea diffuses
         back (to LEN3: water is still reabsorbed, so the urea that stays becomes MORE concentrated, never less: audit 4, 4 Dec 2026);
         then, at the start of the last step, it turns down the duct */
      function parcel(t) {
        var x = t < 13 ? N.tubeX0 + 80 : t < 34 ? lerp(N.tubeX0 + 80, N.tubeX1 - 30, ease(seg(t, 13, 33))) : N.tubeX1 - 30;
        var len = t < 22.4 ? LEN1 : t < 29.6 ? lerp(LEN1, LEN2, ease(seg(t, 22.4, 28.4))) : lerp(LEN2, LEN3, ease(seg(t, 29.6, 33)));
        /* shr: in the collecting duct a little more water is reabsorbed (step 7's own words), so the volume falls a little more */
        return { x: x, len: len, k: t < 29.6 ? clamp((LEN1 - len) / (LEN1 - LEN2), 0, 1) : 1, k2: t < 29.6 ? 0 : ease(seg(t, 29.6, 33)), turn: ease(seg(t, 35.2, 37)), down: ease(seg(t, 37, 39.4)) * (N.ductY1 - N.tubeY - 120), shr: 1 - .14 * ease(seg(t, 39.6, 41.3)) };
      }
      /* every particle has its own place in the parcel, so none lies on another: 9 x 3 places while the parcel is full, then 5 x 3 for
         the 15 that stay once the water and half the ions are reabsorbed, then 4 x 3 for the 11 left as urine (6 urea, 5 ions), the urea
         on a chequerboard so no two touch */
      var GL = [], UR = [], IO = [], ALL = [], STAY = [];
      /* each kind leaves front first (the parcel's right end), so each later one joins the capillary behind the others, with room */
      for (var i = 0; i < NG; i++) GL.push({ out: 16.4 + (NG - 1 - i) * .8, key: (i + .5) / NG, kind: 0 });
      for (i = 0; i < NU; i++) UR.push({ out: i < UBACK ? 29.6 + (UBACK - 1 - i) * 1.1 : null, key: (i + .5) / NU + .01, kind: 1 });
      for (i = 0; i < NI; i++) IO.push({ out: i < IBACK ? 22.8 + (IBACK - 1 - i) * .62 : null, key: (i + .5) / NI + .02, kind: 2 });
      ALL = GL.concat(UR, IO).sort(function (a, b) { return a.key - b.key; });
      var ROW = [.17, .5, .83];
      ALL.forEach(function (q, c) { q.seq = c; q.fx1 = (Math.floor(c / 3) + .5) / 9 + .012 * Math.sin(c * 2.3); q.fy1 = ROW[c % 3] + .03 * Math.cos(c * 1.7); });
      STAY = UR.concat(IO.slice(IBACK)).sort(function (a, b) { return a.key - b.key; });
      STAY.forEach(function (q, c) { q.fx2 = (Math.floor(c / 3) + .5) / 5; q.fy2 = ROW[c % 3]; });
      var LASTU = UR.filter(function (q) { return q.out == null; }), LASTI = IO.slice(IBACK), CELL = [];
      for (var cc = 0; cc < 12; cc++) CELL.push({ col: cc % 4, row: Math.floor(cc / 4) });
      CELL.filter(function (q) { return (q.col + q.row) % 2 === 0; }).forEach(function (q, n) { if (LASTU[n]) { LASTU[n].fx3 = (q.col + .5) / 4; LASTU[n].fy3 = ROW[q.row]; } });
      CELL.filter(function (q) { return (q.col + q.row) % 2 === 1; }).forEach(function (q, n) { if (LASTI[n]) { LASTI[n].fx3 = (q.col + .5) / 4; LASTI[n].fy3 = ROW[q.row]; } });
      function placeOf(q, p) {
        if (q.fx2 == null) return [q.fx1, q.fy1];
        var k = clamp(p.k, 0, 1), f = [lerp(q.fx1, q.fx2, k), lerp(q.fy1, q.fy2, k)];
        if (q.fx3 == null || !(p.k2 > 0)) return f;
        return [lerp(f[0], q.fx3, p.k2), lerp(f[1], q.fy3, p.k2)];
      }
      function inParcel(q, p) {
        var f = placeOf(q, p), tx = p.x - p.len / 2 + f[0] * p.len, ty = N.tubeY - N.tubeH / 2 + 10 + f[1] * (N.tubeH - 20);
        if (!(p.turn > 0)) return [tx, ty];
        var hx = N.ductX + (f[0] - .5) * (N.tubeH - 14), hy = N.tubeY + p.down + (f[1] - .5) * (DUCT_H * p.shr - 2);
        return [lerp(tx, hx, p.turn), lerp(ty, hy, p.turn)];
      }
      /* reabsorbed: down through the wall of the tubule and the wall of the capillary, then carried along by the blood at the blood's
         own speed (VB), in the capillary's lane next to the tubule, while the red cells and the protein keep its middle (audit 5,
         5 Dec 2026: reabsorbed glucose lay on one another and on red cells). Each enters the lane where it lies on no other rider:
         while one passes, it takes a moment longer between the two walls */
      /* RIDE (5 Dec 2026): that lane, followed round the curve and down the vein to the picture's edge, at the blood's speed all the
         the way, so the red cells and the protein can flow on to the renal vein too, in the vessel's middle, as step 1 says (before,
         they faded out before the corner). XT: where the curve starts; XEXIT: the lane's whole length, measured as an x */
      var VB = 78, LANE = N.capY - 11, GAP = 19, BACK = [], PROT = .2 + Math.PI / 2;   /* PROT: the protein lies along the capillary */
      var RIDE = D.line(EFF.part(EFF.near([N.tubeX0 + 44, N.capY]), 1).aside(function (f, q) { return -lerp(11, 10, D.sstep(N.capY + 6, N.capY + 64, q[1])); }), 2), RX0 = RIDE.pts[0][0];
      var XT = N.veinX - 30, XEXIT = RX0 + RIDE.len;
      /* the steps' stills: no particle hands over from the vein to the panel across one, so each still counts it once, whole, in
         the vein or in the panel (film-truth, 5 Dec 2026: at the end of step 4 the sixth glucose had just left and was not yet in the
         panel) */
      var STILLS = (this && this.M ? this.M : []).slice(1);
      ALL.filter(function (q) { return q.out != null; }).sort(function (a, b) { return a.out - b.out; }).forEach(function (q) {
        q.a0 = inParcel(q, parcel(q.out))[0];
        if (q.a0 > XT - 2 || q.a0 < RX0) console.error('nephron film: a particle joins the capillary at x = ' + Math.round(q.a0) + ', off its straight stretch');
        var tin = q.out + 1.4, run = (XT - q.a0) / VB;
        /* a rider ahead must be GAP clear of it; one behind it must also have passed its place half a second before it arrives,
           while it is still coming down between the walls */
        for (var guard = 0; guard < 400; guard++) {
          var ph = q.a0 - VB * tin;
          var te = tin + (XEXIT - q.a0) / VB;
          if (BACK.every(function (o) { if (o.arr < tin || tin + run < o.tin) return true; var later = tin >= o.tin, d = later ? ph - o.ph : o.ph - ph; return d >= 0 ? d >= GAP : -d >= GAP + VB * .3; })
            && !STILLS.some(function (b) { return b > te - .3 && b < te + .45; })) break;
          tin += .05;
        }
        q.tin = tin; q.ph = q.a0 - VB * tin; q.arr = tin + run; BACK.push(q);
      });
      /* what is reabsorbed is not lost: it flows down the vein to the renal vein and out of the picture with the blood, and as it leaves it is
         counted, in its own row, in the panel "back in the blood" beside the vein, so every glucose, the 4 urea and the 5 ions taken
         back can still be counted (the animator's review, 5 Dec 2026: a stack at the foot of the vein read as blocked blood) */
      var TAL = { x: 290, y: 318, w: 156, h: 108 }, nk = [0, 0, 0];
      BACK.sort(function (a, b) { return a.arr - b.arr; }).forEach(function (q, r) {
        q.te = q.tin + (XEXIT - q.a0) / VB;
        q.tal = [TAL.x + 16 + nk[q.kind] * 23, TAL.y + 38 + q.kind * 25]; nk[q.kind]++;
      });
      /* the panel comes in as the first particle reaches it, never empty beside a still (a still of an empty panel "back in the blood"
         read as "none back" while all six glucose were in the capillary) */
      var TAL0 = Math.min.apply(null, BACK.map(function (q) { return q.te; }));
      /* the carriers: one at each glucose's crossing (from 16 s), and one at each reabsorbed ion's (from 22.4 s) unless one stands there */
      var CARR = [];
      BACK.filter(function (q) { return q.kind !== 1; }).sort(function (a, b) { return a.kind - b.kind; }).forEach(function (q) {
        if (!CARR.some(function (o) { return Math.abs(o.x - q.a0) < 16; })) CARR.push({ x: q.a0, t0: q.kind === 0 ? 16 : 22.4 });
      });
      function backAt(q, t) {
        /* through the two walls to the tissue between them, where it waits if it must, then into the lane in its last 0.35 s */
        if (t < q.tin - .35) { var a = inParcel(q, parcel(q.out)); return [q.a0, lerp(a[1], LANE - 17, ease(seg(t, q.out, Math.min(q.out + 1.05, q.tin - .35))))]; }
        if (t < q.tin) return [q.a0, lerp(LANE - 17, LANE, ease(seg(t, q.tin - .35, q.tin)))];
        if (t >= q.te) return null;   /* out of the picture: it is in the panel now */
        var rp = RIDE.at((q.a0 - RX0 + (t - q.tin) * VB) / RIDE.len);
        return [rp[0], rp[1]];
      }
      /* the liquid of the parcel: filtrate along the whole tubule, urine (the usual day's straw of station 7) only as it turns into the
         collecting duct in the last step, as the words say (the main session, 5 Dec 2026: it had turned straw, and its key "urine", in
         step 6, while still in the tubule) */
      function liquid(t) { var u = seg(t, 35.4, 37.4), A0 = [46, 120, 168], B0 = [233, 205, 85]; return 'rgb(' + A0.map(function (v, i) { return Math.round(lerp(v, B0[i], u)); }).join(',') + ')'; }
      var o = clocks({
        W: W, H: H,
        /* the picture takes the whole column, the drawing centred in it, so its key stands in its empty lower left */
        fit: function (a) { W = a ? Math.max(600, Math.round(H * a)) : 600; this.W = W; DX = (W - 600) / 2 + SH; },
        /* the vein to the renal vein is named from the dark space left of it, by a short level line (audit 5: its name lay over the
           collecting duct) */
        margins: function () { return [DX + N.veinX - 34, 20]; },
        draw: function (c, t) {
          var amb = this.amb, p = parcel(t);
          screen(c, W, H, '#16283A', '#0E1D2E', function () {
            c.save(); c.translate(DX, 0);
            /* the capsule, the tubule and the collecting duct: one space, darker towards its walls */
            lumen(c); c.fillStyle = '#123B56'; c.fill();
            c.save(); lumen(c); c.clip(); c.strokeStyle = 'rgba(4,14,24,.3)'; c.lineWidth = 10; D.trace(c, TOP.pts); c.stroke(); D.trace(c, BOT.pts); c.stroke(); c.restore();
            /* the filtrate: it fills the capsule and the start of the tubule BEHIND the glomerulus, which stays in sight; strong while
               it forms, then faint, never gone: filtration goes on all the time, behind the small volume followed too (the educator's
               review, 5 Dec 2026: an empty capsule made filtration look one-off; until 5 Dec it was drawn only to 12.5 s) */
            if (t >= 6) {
              var behind = t < 11 ? 260 : Math.max(260, parcel(Math.min(t, 35.2)).x - parcel(Math.min(t, 35.2)).len / 2 - 4);
              c.save(); lumen(c); c.clip(); c.globalAlpha = .85 * seg(t, 6, 10.5) * (1 - .6 * seg(t, 11, 12.5));
              var lg = c.createLinearGradient(behind - 34, 0, behind, 0); lg.addColorStop(0, 'rgb(46,120,168)'); lg.addColorStop(1, 'rgba(46,120,168,0)');
              c.fillStyle = lg; c.fillRect(-20, 0, behind + 20, H); c.restore();
            }
            /* its wall, one cell thick: each cell with its nucleus */
            D.cellWall(c, TOP, function (f, q) { return -thW(q); }, 15, WALLC);
            D.cellWall(c, BOT, function (f, q) { return thW(q); }, 15, WALLC);
            /* the blood vessels, drawn as one network: the efferent arteriole and the capillary (red where it leaves the glomerulus,
               darker by the end, then down to the renal vein), the afferent arteriole, and the knot of the glomerulus */
            var gB = c.createLinearGradient(N.tubeX0 + 10, 0, N.veinX - 24, 0); gB.addColorStop(0, '#CC4440'); gB.addColorStop(1, '#4A63B0');
            KNOT.forEach(function (ln) { D.vessels(c, [{ ln: ln, w: 10 }], VESC); });
            D.vessels(c, [{ ln: EFF, w: effW, fill: gB }, { ln: AFF, w: affW }].concat(STUB.map(function (ln) { return { ln: ln, w: 10, rim: false }; })), VESC);
            /* the blood. In the afferent arteriole: red cells along one side and, in step 1, a few of the glucose, urea and ions the
               blood carries along the other, all at one speed (26 particles had lain on one another in it: audit 5); from step 2 the
               small volume followed is the one in the glomerulus. Every red cell lies along its vessel */
            var aAt = function (u, off) { var q = AFF.at(lerp(.2, 1, u)); return [q[0] + q[2] * off, q[1] + q[3] * off]; };
            for (var b = 0; b < 3; b++) { var u = ((amb * .4 + b / 3) % 1), pa = aAt(u, 6); P.rbc(c, pa[0], pa[1], 7.5, Math.min(1, u * 10, (1 - u) * 10), AFF.dir(lerp(.2, 1, u)), true); }
            var fa = 1 - seg(t, 5, 5.6);
            if (fa > 0) [function (x, y, a) { P.glucose(c, x, y, 7, a, .3); }, function (x, y, a) { P.urea(c, x, y, 6.4, a); }, function (x, y, a) { P.ion(c, x, y, 3.6, a); }].forEach(function (f, j) {
              var u = ((amb * .4 + (j + .5) / 3) % 1), pa = aAt(u, -7); f(pa[0], pa[1], fa * Math.min(1, u * 10, (1 - u) * 10));
            });
            /* round the knot, inside its outer capillary: the red cells never leave the blood */
            for (b = 0; b < 3; b++) { var uk = ((amb * .22 + b / 3) % 1), fk = lerp(.14, .86, uk), ka = KNOT[2].at(fk); P.rbc(c, ka[0], ka[1], 7.5, Math.min(1, uk * 8, (1 - uk) * 8), KNOT[2].dir(fk), true); }
            P.protein(c, N.cx - 4, N.cy + 2, 5.6, 1, 5, 2, amb * .3);
            /* out by the efferent arteriole, along the capillary beside the tubule, round the curve and on to the renal vein, at the
               blood's speed: red cells in the vessel's middle and a protein between two of them (drawn only where the vessel is wide
               enough to hold its drawing). They leave across the picture's edge; what is reabsorbed rides in the lane beside them */
            var CLEN = EFF.len * (FCAP1 - FCAP0), NB = Math.round(CLEN / 56), XW = N.tubeX0 + 6;
            for (b = 0; b < NB; b++) { var v = ((amb * VB / CLEN + b / NB) % 1), fv = lerp(FCAP0, FCAP1, v), ea = EFF.at(fv), eo = 6 * D.sstep(XW - 30, XW + 20, ea[0] + (ea[1] - N.capY) * 4); P.rbc(c, ea[0] + ea[2] * eo, ea[1] + ea[3] * eo, 7.5, Math.min(1, v * 22), EFF.dir(fv), true); }
            var vpr = (amb * VB / CLEN + .5 / NB + Math.floor(NB * .5) / NB) % 1, fp = lerp(FCAP0, FCAP1, vpr), pe = EFF.at(fp);
            P.protein(c, pe[0] + pe[2] * 6, pe[1] + pe[3] * 6, 5.6, D.sstep(XW, XW + 36, pe[0] + (pe[1] - N.capY) * 4), 5, 4, PROT + EFF.dir(fp));
            /* the pressure: flat-ended bars pushing out from the knot, never an arrow of movement, and its name beside the capsule */
            if (t >= 5 && t < 11.5) {
              /* two short curved marks in each of four directions, pressing outwards from the knot (until 5 Dec 2026 a bar with a flat end:
                 in biology diagrams that sign means "blocked"; never an arrow, which here means a substance moving) */
              var pk = seg(t, 5, 6) * (1 - seg(t, 11, 11.5)); c.save(); c.globalAlpha = pk; c.strokeStyle = '#FFF3C4'; c.lineCap = 'round';
              [[1, -.5], [.7, .8], [-.2, 1], [.9, .1]].forEach(function (d) { var an = Math.atan2(d[1], d[0]); c.lineWidth = 3; c.beginPath(); c.arc(N.cx - 4, N.cy, 37, an - .2, an + .2); c.stroke(); c.lineWidth = 2.2; c.beginPath(); c.arc(N.cx - 4, N.cy, 44, an - .15, an + .15); c.stroke(); });
              c.fillStyle = '#FFF3C4'; c.font = '700 13px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('high pressure', N.cx + 66, N.cy - 58);
              c.restore();
            }
            /* the parcel of filtrate along the tubule, and, as it turns, in the duct */
            if (t >= 11) {
              var base = .85 * seg(t, 11, 12.5);
              c.save(); c.fillStyle = liquid(t);
              /* one parcel, carried round the bend on one eased path, its shape turning from the tubule's to the duct's */
              var T = p.turn; c.globalAlpha = base;
              D.rr(c, lerp(p.x - p.len / 2, N.ductX - DUCT_W / 2, T), lerp(N.tubeY - N.tubeH / 2 + 5, N.tubeY + p.down - DUCT_H * p.shr / 2, T), lerp(p.len, DUCT_W, T), lerp(N.tubeH - 10, DUCT_H * p.shr, T), 12); c.fill();
              c.restore();
              /* its first size, dashed, while it shrinks along the tubule: most of the water has gone */
              var d0 = span(t, 22.4, 35, .4);
              if (d0 > .01) { c.save(); c.globalAlpha *= d0 * .9; c.setLineDash([5, 4]); c.strokeStyle = '#9FD0EE'; c.lineWidth = 1.6; D.rr(c, p.x - LEN1 / 2, N.tubeY - N.tubeH / 2 + 5, LEN1, N.tubeH - 10, 12); c.stroke(); c.restore(); }
            }
            /* water leaves the parcel by osmosis while it shrinks: molecules crossing the two walls into the blood */
            var wv = span(t, 22.4, 28.6, .4) + span(t, 29.6, 33.2, .4);
            if (wv > .01) for (var w = 0; w < 8; w++) { var wk = ((amb * .8 + w / 8) % 1), wx = p.x - p.len * .42 + w * p.len * .12; P.water(c, wx, lerp(wallY - 6, N.capY - 6, wk), 3.6, wv * Math.sin(wk * Math.PI)); }
            /* and in the collecting duct water can still be reabsorbed (step 7's words: until 5 Dec 2026 nothing showed it): four
               molecules leave the liquid one after another, cross the duct's wall and the vein's, and go on with the blood */
            if (t >= 39.6 && t < 42) for (var wd = 0; wd < 4; wd++) {
              /* once the liquid has come to rest in the duct, so each molecule is seen to leave IT (while it still moved down, a
                 molecule was left behind above it) */
              var w0 = 39.6 + wd * .3; if (t < w0 || t > w0 + 1.4) continue;
              var wy = N.tubeY + p.down + [-9, 9, -2, 12][wd], wk2 = ease(seg(t, w0, w0 + .9));
              P.water(c, lerp(N.ductX - DUCT_W / 2 + 6, N.veinX + 9, wk2), wy + Math.max(0, t - w0 - .9) * VB, 3.6, Math.min(1, (t - w0) * 5) * (1 - seg(t, w0 + .95, w0 + 1.4)));
            }
            /* the carrier proteins in the tubule wall, for glucose (keyed while they show) */
            var tp = fin(t, TAL0 - .1, .35);
            if (tp > .01) { c.save(); c.globalAlpha *= tp; D.rr(c, TAL.x, TAL.y, TAL.w, TAL.h, 10); c.fillStyle = 'rgba(12,26,40,.72)'; c.fill(); c.strokeStyle = 'rgba(160,200,230,.55)'; c.lineWidth = 1.2; c.stroke();
              c.fillStyle = '#EAF2FA'; c.font = '600 12px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('back in the blood', TAL.x + 10, TAL.y + 15); c.restore(); }
            /* each carrier stands where a glucose, then an ion, crosses the wall, so each passes through one (the educator's review, 5 Dec
               2026: they had stood 9 to 23 units off), and they stay for the ions in step 5 */
            CARR.forEach(function (q) { var cf = span(t, q.t0, 29, .4); if (cf > .01) { c.save(); c.globalAlpha *= cf; c.fillStyle = '#37D3B0'; c.strokeStyle = '#0D7A65'; c.lineWidth = 1.1; [-6, 1].forEach(function (dx) { D.rr(c, q.x + dx, wallY - 7, 5, 14, 2.5); c.fill(); c.stroke(); }); c.restore(); } });
            var kinds = [[GL, function (x, y, a) { P.glucose(c, x, y, 7, a, .3); }], [UR, function (x, y, a) { P.urea(c, x, y, 6.4, a); }], [IO, function (x, y, a) { P.ion(c, x, y, 3.6, a); }]];
            /* two passes: what is leaving the parcel first, so it passes BEHIND what stays */
            for (var pass = 0; pass < 2; pass++) kinds.forEach(function (kk) {
              kk[0].forEach(function (q, n) {
                if ((q.out != null && t >= q.out && t < q.tin) !== (pass === 0)) return;
                /* the small volume followed, in the blood of the glomerulus from step 2: each is forced out in its turn (so the knot never
                   holds all 26 at once) into the capsule and the start of the tubule, spread as they will lie in the parcel */
                var ta = 5 + q.seq * .09;
                if (t < ta) return;
                var dst = inParcel(q, parcel(13)); dst = [dst[0] - 30, dst[1]];
                if (t < 10.5) { var sp = [N.cx + (q.fx1 - .5) * 36, N.cy + (q.fy1 - .5) * 30], k = ease(seg(t, ta + .25, ta + 3.1)); kk[1](lerp(sp[0], dst[0], k), lerp(sp[1], dst[1], k), Math.min(1, (t - ta) * 5)); return; }
                if (q.out != null && t >= q.out) { var bp = backAt(q, t); if (bp) kk[1](bp[0], bp[1], 1); var ta = ease(seg(t, q.te, q.te + .35)); if (ta > 0) kk[1](q.tal[0], q.tal[1], ta); return; }
                var ip = inParcel(q, p);
                if (t < 13) { var m = ease(seg(t, 10.5, 13)); kk[1](lerp(dst[0], ip[0], m), lerp(dst[1], ip[1], m), 1); }
                else kk[1](ip[0], ip[1], 1);
              });
            });
            c.restore();
          });
        },
        labels: function (t) {
          var out = [{ id: 'g', text: 'glomerulus', x: N.cx + 6, y: N.cy - 34, side: 'T' }, { id: 't', text: 'tubule', x: N.tubeX0 + 200, y: N.tubeY - N.tubeH / 2, side: 'T' }];
          out.push({ id: 'bc', text: 'Bowman’s capsule', x: N.cx - 24, y: N.cy - 55, side: 'T' });
          out.push({ id: 'cp', text: 'capillary', x: N.tubeX0 + 120, y: N.capY + N.capH / 2, side: 'B' });
          /* at a nephron's scale the blood drains into a vein that leads to the renal vein: named as station 6's picture names it (the
             main session, 5 Dec 2026) */
          out.push({ id: 'rv', text: 'to the renal vein', x: N.veinX - 17, y: 300, side: 'L' });
          out.push({ id: 'cd', text: 'collecting duct', x: N.ductX - 8, y: N.tubeY + 90, side: 'T' });   /* left of the duct's middle: its name keeps one line */
          out.forEach(function (q) { q.x += DX; });
          return out;
        },
        read: function (t, pill) {
          var nOut = 0; GL.forEach(function (q) { if (t >= q.tin) nOut++; });
          pill('g', t < 10.5 ? 'in the blood' : nOut === 0 ? NG + ' filtered' : nOut < NG ? NG + ' filtered · ' + nOut + ' reabsorbed' : 'all ' + NG + ' reabsorbed', nOut === NG ? 'warm' : 'cool');
          var uBack = 0; UR.forEach(function (q) { if (q.out != null && t >= q.tin) uBack++; });
          pill('u', t < 10.5 ? 'in the blood' : uBack === 0 ? NU + ' filtered' : NU + ' filtered · ' + uBack + ' back · ' + (NU - uBack) + ' stay', t >= 33 ? 'warm' : 'cool');
          pill('w', t < 10.5 ? 'in the blood' : t < 22.4 ? 'in the filtrate' : t < 28.4 ? 'being reabsorbed' : 'most reabsorbed', t >= 28.4 ? 'warm' : 'cool');
        },
        keyNow: function (t) {
          var k = ['rbcD', 'protein', 'gluH', 'ureaD', 'ionS'];
          if (t >= 16 && t < 29.4) k.push('carrier');
          if (t >= 22.4 && t < 35.4) k.push('vol0');
          if (t >= 6) k.push('liquid');   /* the filtrate behind the small volume followed is still drawn in the last step */
          if ((t >= 22.4 && t < 28.6) || (t >= 29.6 && t < 33.2) || (t >= 39.6 && t < 41.9)) k.push('h2o');
          if (t >= 36.4) k.push('urineL');
          return k;
        }
      });
      return o;
    }
  }));

  /* =============================================================== 7. More water, less water (station `urine`) */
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

  /* =============================================================== 8. Dialysis (station `failure`): the 0610 syllabus until 2022 */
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
