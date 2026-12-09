/* ============================================================
   views/ex-views.js — each station's own left picture (Daniel, 7 Oct 2026: "a thing the pupil learns FROM").

   bodyex      What is excreted, and where: one real body; carbon dioxide leaves through the lungs, urea and the excess water and
               ions through the kidneys, undigested food through the anus (egested)
   liverbody   In the liver: amino acids arrive in the hepatic portal vein; in a liver cell some are joined into a protein, the
               excess lose their amino group, which becomes urea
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
  /* speed: the body's units a second, on the part of the route shown (from, to). Until 9 Dec 2026 it was divided by the whole
     route's length, so a flow shown on part of its route crawled: the urea leaving the liver (0 to .12 of its route) moved at an
     twelfth of the amino acids' speed ("it's moving so slow ... same speed as the amino acids come in", Daniel) */
  function along(c, B, rt, t, n, draw, speed, from, to, front) {
    var a = from || 0, b = to == null ? 1 : to, fr = front == null ? 2 : front, len = rt.len * Math.max(.01, b - a);
    for (var i = 0; i < n; i++) {
      var u = ((t * (speed || 26) / len + i / n) % 1); if (u > fr) continue;
      var k = lerp(a, b, u), p = clear(B, rt, k), al = Math.min(1, Math.min(u, 1 - u) * 10, (fr - u) * 8);
      draw(c, p[0], p[1], al, i, k);
    }
  }
  function stillNow() { return !!(global.__rsFreeze || (global.CircLearn && global.CircLearn.still && global.CircLearn.still())); }
  function name(B, id, text, q, side) { var p = B.to(q); return { id: id, text: text, x: p[0], y: p[1], side: side }; }

  /* ======================================================================= 1. What is excreted, and where */
  /* One substance at a time, each from where it forms to where it leaves (Daniel, 5 Dec 2026: "the first thing I see is a very bad
     animation of urea, urine, carbon dioxide ... hard to understand where these little circles ... are moving around the body"). The
     picture opens still, with four organs named.
     9 Dec 2026, Daniel, of the next version (a stream of dots up the arm into the lungs; the liver, the kidneys and every vessel of the
     urea's way lit at once): carbon dioxide "a very kind of poor animation ... Very bad ... it can be much better done so that it
     actually is a bit more informative"; urea "you highlight the kidneys, you highlight the liver, but I still see some veins there
     overlap ... I don't think it adds a lot". So each substance is FOLLOWED: one molecule, ringed, from where it forms to where it
     leaves; on the body only the vessel it is in is lit and named, the others stay faint; where it crosses a membrane a window shows
     the cells (drawn after OpenStax Anatomy and Physiology 2e, Figs. 22.22 and 22.23, internal and external respiration, CC BY 4.0:
     the tissue cell and the alveolus each beside a capillary). The windows are numbered as the steps of the read-out under the
     picture, and once the molecule has gone the whole way the picture keeps every window: the summary diagram (his rule of 6 Dec
     2026: an animation builds the diagram it ends on).
       Carbon dioxide   1 respiration in a body cell forms it, and it diffuses into a capillary; 2 the blood plasma carries it in a
                        vein, the vena cava, the right side of the heart and a pulmonary artery to the lungs; 3 it diffuses from the
                        blood into the air in an alveolus; 4 it leaves in expired air, only while the lungs empty
       Urea             1 it forms in a liver cell and diffuses into the blood; 2 dissolved in the plasma (a window that follows it),
                        through the hepatic vein, the vena cava, the heart, a capillary of the lungs (where it stays in the blood), the
                        heart, the aorta and a renal artery; 3 a kidney (the lab's own drawing, js/ex-kidney.js) removes some of it:
                        the renal vein's blood has less; 4 it leaves in urine, down the ureter to the bladder
       Egestion         undigested food along the large intestine (as before: "that's basically pretty okay")
     The vessels of each route and where each begins: ExArt.R.<route>.marks.parts, written by tools/trace-routes.py. A part named
     twice on one route (the heart: in from the body, then in from the lungs) is the same name with a 2: 'heart2'. */
  var STRETCH = {
    co2: { vein: ['tube', 'veinL'], 'vena cava': ['vc'], heart: ['heart'], 'pulmonary artery': ['pulmA'], alveolus: ['lungs'], bronchi: ['airways'], trachea: ['airways'], out: ['airways'] },
    urea: { 'hepatic vein': ['tube', 'hepV'], 'vena cava': ['vc'], heart: ['heart'], 'pulmonary artery': ['pulmA'], lungs: ['lungs'], 'pulmonary vein': ['pulmV'], heart2: ['heart'], aorta: ['bigart'], 'renal artery': ['renal'], kidney: ['kidneys'] }
  };
  /* the read-out for each stretch of the way, in the words of the syllabus (9.4, 11.1, 12.2, 13.1) */
  var SAY = {
    co2: { cell: '1 · respiration in a body cell forms carbon dioxide, which diffuses into the blood',
      vein: '2 · the blood plasma carries the carbon dioxide in a vein of the arm', 'vena cava': '2 · in the vena cava, to the heart',
      heart: '2 · through the right side of the heart', 'pulmonary artery': '2 · in a pulmonary artery, to the lungs',
      alv: '3 · carbon dioxide diffuses from the blood into the air in an alveolus', out: '4 · carbon dioxide leaves the body in expired air',
      still: '1 forms in respiration · 2 carried in the plasma · 3 diffuses into an alveolus · 4 leaves in expired air' },
    urea: { cell: '1 · urea forms in a liver cell and diffuses into the blood',
      'hepatic vein': '2 · dissolved in the plasma, in the hepatic vein', 'vena cava': '2 · in the vena cava, to the heart',
      heart: '2 · through the right side of the heart', 'pulmonary artery': '2 · in a pulmonary artery, to the lungs',
      lungs: '2 · through a capillary of the lungs: the urea stays in the blood', 'pulmonary vein': '2 · in a pulmonary vein, back to the heart',
      heart2: '2 · through the left side of the heart', aorta: '2 · in the aorta', 'renal artery': '2 · in a renal artery, to a kidney',
      kid: '3 · the kidney removes some of the urea: the renal vein carries less urea than the renal artery',
      out: '4 · urea leaves the kidney in urine, down a ureter to the bladder',
      still: '1 forms in the liver · 2 dissolved in the plasma · 3 removed by the kidneys · 4 leaves in urine' }
  };
  /* the names on the body: what each stretch is called, where its name points (body pixels) and from which side */
  var NAMEAT = {
    co2: { vein: ['vein', [222, 480], 'L'], 'vena cava': ['vena cava', [402, 418], 'T'], heart: ['right side of the heart', [418, 512], 'B'],
      'pulmonary artery': ['pulmonary artery', [372, 452], 'T'], bronchi: ['bronchus', [398, 432], 'T'], trachea: ['trachea', [419, 360], 'T'] },
    urea: { 'hepatic vein': ['hepatic vein', [388, 590], 'L'], 'vena cava': ['vena cava', [402, 556], 'L'], heart: ['right side of the heart', [418, 512], 'T'],   /* from the top: from the left its words ran off the picture */
      'pulmonary artery': ['pulmonary artery', [372, 452], 'T'], lungs: ['lungs', [314, 470], 'T'], 'pulmonary vein': ['pulmonary vein', [368, 495], 'T'],
      heart2: ['left side of the heart', [470, 520], 'T'], aorta: ['aorta', [432, 352], 'T'], 'renal artery': ['renal artery', [384, 698], 'L'], kidney: ['kidney', [318, 712], 'L'] }
  };
  /* the body pixels (top, bottom) of the stretch of a long vessel that a route takes: the superior vena cava from the arm, the inferior
     from the liver, the aorta from the heart down to the renal arteries */
  var CLIP = { co2: { vc: [380, 525] }, urea: { vc: [470, 612], bigart: [300, 735] } };
  /* the stretch of a route at a point u along it ('heart2': the second time a route passes a part) */
  function stretchAt(rt, u) {
    var P = rt.marks.parts, i = 0, seen = {};
    while (i + 1 < P.length && u >= P[i + 1][1]) i++;
    for (var j = 0; j < i; j++) seen[P[j][0]] = 1;
    return seen[P[i][0]] ? P[i][0] + '2' : P[i][0];
  }
  /* how strongly the followed molecule shows in a window: it fades at the ends of its stage, as on the body (set by the view's draw) */
  var FOLLOW_A = 1;
  /* the followed molecule's way in a window, slower in its last fifth: it leaves the window as it fades, never in a dash */
  function slowEnd(k) { return k < .8 ? k : .8 + (k - .8) * .45; }
  /* every stretch lit at a point u, each with its strength: where the route passes from one stretch to the next, the old one fades
     out as the new one fades in, over 3 % of the route (about 0.3 s), so no vessel switches on or off in one frame
     (tools/motion-quality.mjs, 9 Dec 2026) */
  function stretchesAt(rt, u) {
    var P = rt.marks.parts, out = [], seen = {}, du = .03;
    P.forEach(function (q, i) {
      var s0 = q[1], s1 = i + 1 < P.length ? P[i + 1][1] : 1.5, a = clamp((u - s0) / du + .5) * clamp((s1 - u) / du + .5), nm = seen[q[0]] ? q[0] + '2' : q[0];
      seen[q[0]] = 1; if (a > .01) out.push([nm, a]);
    });
    return out;
  }
  /* the followed molecule: drawn larger, with an amber ring, so the eye keeps it */
  function ring(c, x, y, r, a) {
    if (a <= .01) return;
    c.save(); c.globalAlpha = a; c.strokeStyle = 'rgba(245,166,35,.95)'; c.lineWidth = 2.2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(245,166,35,.28)'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r + 3, 0, TAU); c.stroke(); c.restore();
  }
  /* a window's title: its number in an amber disc, then its words (smaller if they would not fit), on a dark strip across its top */
  function winTitle(c, P, n, text, f) {
    var hT = f * 1.9, fs = f;
    c.save(); c.font = '600 ' + Math.round(fs) + 'px Inter, sans-serif';
    var room = P.w - f * 2.6, w = c.measureText(text).width; if (w > room) fs = Math.max(f * .78, fs * room / w);
    c.fillStyle = 'rgba(8,16,26,.86)'; c.fillRect(P.x, P.y, P.w, hT);
    c.fillStyle = '#F5A623'; c.beginPath(); c.arc(P.x + f * 1.05, P.y + hT / 2, f * .66, 0, TAU); c.fill();
    c.fillStyle = '#10202E'; c.font = '700 ' + Math.round(f * .9) + 'px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), P.x + f * 1.05, P.y + hT / 2 + .5);
    c.fillStyle = '#F2F6FA'; c.font = '600 ' + Math.round(fs) + 'px Inter, sans-serif'; c.textAlign = 'left'; c.fillText(text, P.x + f * 2.1, P.y + hT / 2 + .5);
    c.restore();
    return hT;
  }
  /* small words drawn ON a window, on a plain dark ground so they keep their contrast */
  function tag(c, x, y, text, f, align) {
    c.save(); c.font = '600 ' + Math.round(f) + 'px Inter, sans-serif'; var w = c.measureText(text).width, x0 = align === 'right' ? x - w - 8 : align === 'center' ? x - w / 2 - 4 : x;
    c.fillStyle = 'rgba(10,18,28,.74)'; D.rr(c, x0, y - f * .72, w + 8, f * 1.44, 4); c.fill();
    c.fillStyle = '#F2F6FA'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, x0 + 4, y + .5); c.restore();
  }
  function lerp2(a, b, u) { return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }
  /* a point along a list of points, at u (0 to 1) of its length */
  function along2(P, u) {
    var L = [0]; for (var i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    var w = clamp(u) * L[L.length - 1];
    for (var j = 1; j < P.length; j++) if (w <= L[j]) { var q = (w - L[j - 1]) / (L[j] - L[j - 1] || 1); return lerp2(P[j - 1], P[j], q); }
    return P[P.length - 1];
  }
  /* a capillary seen from the side, upright: its two thin walls of flat cells, each with its nucleus, its plasma, and its red cells
     flowing up (dir -1) or down (dir 1) */
  function capillary(c, x0, x1, y0, y1, t, dir, seed) {
    var w = x1 - x0, wall = Math.max(3, w * .07), k;
    D.plasma(c, x0, y0, w, y1 - y0, ['#7A2E36', '#5A2029']);
    c.save(); c.fillStyle = '#C77B78'; c.fillRect(x0, y0, wall, y1 - y0); c.fillRect(x1 - wall, y0, wall, y1 - y0);
    c.strokeStyle = '#7A3238'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + wall, y0); c.lineTo(x0 + wall, y1); c.moveTo(x1 - wall, y0); c.lineTo(x1 - wall, y1); c.stroke();
    c.fillStyle = '#74365A';
    for (k = 0; k < 3; k++) {
      var yy = y0 + (y1 - y0) * (.2 + k * .3 + (seed || 0) * .05);
      c.beginPath(); c.ellipse(x0 + wall * .5, yy, wall * .32, wall * 1.4, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(x1 - wall * .5, yy + (y1 - y0) * .12, wall * .32, wall * 1.4, 0, 0, TAU); c.fill();
    }
    c.restore();
    var r = Math.min(w * .26, 11), L = y1 - y0 + 4 * r, n = Math.max(2, Math.round((y1 - y0) / (r * 3.4)));
    c.save(); c.beginPath(); c.rect(x0 + wall, y0, w - 2 * wall, y1 - y0); c.clip();
    for (var i = 0; i < n; i++) {
      var q = ((i / n) + t * .09 + 10) % 1, yr = dir > 0 ? y0 - 2 * r + q * L : y1 + 2 * r - q * L;
      P.rbc(c, x0 + w * (i % 2 ? .62 : .4), yr, r, Math.min(1, q * 8, (1 - q) * 8), Math.PI / 2 + i, i % 2 === 0);
    }
    c.restore();
    return { x0: x0 + wall, x1: x1 - wall, mid: (x0 + x1) / 2 };
  }
  /* the other molecules of a window: n of them, each on its own way, coming and going softly */
  function others(n, bg, speed, way, draw) {
    for (var i = 0; i < n; i++) { var u = (bg * speed + i / n) % 1, p = way(i, u); draw(p, Math.min(1, u * 12, (1 - u) * 14)); }
  }

  /* window 1 of carbon dioxide: a respiring body cell in its tissue fluid, a capillary at its right. k: how far the followed molecule
     has gone in this window (null: it is not here); bg: the other molecules' clock */
  function co2Cell(c, R, f, k, bg) {
    var cw = R.w * .72, s = Math.max(4.4, f * .42);
    A.bodyCell(c, R.x, R.y, cw, R.h, [.34, .5], [[.66, .36, .5], [.7, .68, -.4], [.42, .8, .15], [.22, .3, -.2]]);
    var cap = capillary(c, R.x + R.w * .74, R.x + R.w * .97, R.y, R.y + R.h, bg, -1, 0);
    var MS = [[.66, .36], [.7, .68], [.42, .8]];
    /* from a mitochondrion, out through the membrane, across the tissue fluid and the capillary's wall, then up in the plasma */
    function way(m, u) {
      var M = [R.x + cw * m[0], R.y + R.h * m[1]], E = [R.x + R.w * .66, R.y + R.h * (m[1] * .6 + .2)], Wl = [cap.x0 + 4, E[1] - R.h * .04], Q = [cap.mid, Wl[1] - R.h * .1];
      if (u < .45) return lerp2(M, E, ease(u / .45));
      if (u < .7) return lerp2(E, Wl, (u - .45) / .25);
      if (u < .8) return lerp2(Wl, Q, (u - .7) / .1);
      return [Q[0], lerp(Q[1], Q[1] - R.h * .22, (u - .8) / .2)];   /* a short way up in the plasma as it fades: never a dash */
    }
    others(5, bg, .3, function (i, u) { return way(MS[i % 3], u); }, function (p, al) { P.co2(c, p[0], p[1], s, al); });
    if (k != null) { var pf = way([.66, .36], slowEnd(k)); P.co2(c, pf[0], pf[1], s * 1.25, FOLLOW_A); ring(c, pf[0], pf[1], s * 2.4, FOLLOW_A); }
    tag(c, R.x + 6, R.y + R.h - f * .95, 'body cell', f * .82);
    tag(c, cap.mid, R.y + R.h - f * .95, 'capillary', f * .82, 'center');
  }
  /* window 3 of carbon dioxide: the air in an alveolus at the left, its wall one cell thick, a capillary at the right */
  function co2Alv(c, R, f, k, bg) {
    var xw = R.x + R.w * .5, ww = Math.max(5, R.w * .045), s = Math.max(4.4, f * .42), y;
    var g = c.createLinearGradient(R.x, 0, xw, 0); g.addColorStop(0, '#CFE3EF'); g.addColorStop(1, '#E6F0F6'); c.fillStyle = g; c.fillRect(R.x, R.y, xw - R.x, R.h);
    /* the wall of the alveolus: flat cells, each with its nucleus, a little wavy */
    c.save(); c.fillStyle = '#E2B1AA'; c.beginPath(); c.moveTo(xw, R.y);
    for (y = 0; y <= 1.001; y += .05) c.lineTo(xw + Math.sin(y * 7) * 1.6, R.y + R.h * y);
    for (y = 1; y >= -.001; y -= .05) c.lineTo(xw + ww + Math.sin(y * 7) * 1.6, R.y + R.h * y);
    c.closePath(); c.fill(); c.strokeStyle = '#9A5B55'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#7E3C56'; [.22, .64].forEach(function (q) { c.beginPath(); c.ellipse(xw + ww * .5, R.y + R.h * q, ww * .36, ww * 1.5, 0, 0, TAU); c.fill(); });
    c.restore();
    c.fillStyle = '#EED7CC'; c.fillRect(xw + ww, R.y, R.w * .03, R.h);   /* the very thin tissue between the two walls */
    var cap = capillary(c, xw + ww + R.w * .03, R.x + R.w * .97, R.y, R.y + R.h, bg, 1, 1);
    /* down the capillary in the plasma, across both walls, into the air, and up and out with the air */
    function way(y0, u) {
      var S = [cap.mid + R.w * .04, R.y + R.h * y0], Wl = [xw - 4, S[1] + R.h * .05], A0 = [R.x + R.w * .28, Wl[1] - R.h * .02];
      if (u < .3) return [S[0], lerp(S[1] - R.h * .18, S[1], u / .3)];
      if (u < .6) return lerp2(S, Wl, (u - .3) / .3);
      if (u < .8) return lerp2(Wl, A0, (u - .6) / .2);
      return [A0[0] - R.w * .1 * (u - .8) / .2, lerp(A0[1], A0[1] - R.h * .28, (u - .8) / .2)];
    }
    var Y0 = [.3, .55, .78, .42, .66];
    others(5, bg, .3, function (i, u) { return way(Y0[i], u); }, function (p, al) { P.co2(c, p[0], p[1], s, al); });
    if (k != null) { var pf = way(.5, slowEnd(k)); P.co2(c, pf[0], pf[1], s * 1.25, FOLLOW_A); ring(c, pf[0], pf[1], s * 2.4, FOLLOW_A); }
    tag(c, R.x + 6, R.y + R.h - f * .95, 'air in the alveolus', f * .82);
    tag(c, cap.mid, R.y + R.h - f * .95, 'capillary', f * .82, 'center');
  }
  /* window 1 of urea: the lab's liver cell under its blood space (js/ex-art.js); urea forms in the cell and passes into the plasma */
  function ureaCell(c, R, f, k, bg) {
    A.liverCell(c, R.x, R.y, R.w, R.h, .3, [.8, .7]);
    var yb = R.y + R.h * .3, s = Math.max(4.6, f * .46), X0 = [.2, .45, .32, .58];
    /* in the plasma each molecule flows right, and fades before the words "capillary wall" (js/ex-art.js liverCell): on a phone the
       window is low, and the molecule and its ring had passed over them (the main session's check of 9 Dec 2026) */
    c.save(); c.font = '600 ' + Math.round(Math.max(10, R.h * .03)) + 'px Inter, sans-serif'; var xEnd = R.x + R.w * .975 - c.measureText('capillary wall').width - s * 3.2; c.restore();
    function way(x0, u) {
      var S = [R.x + R.w * x0, R.y + R.h * .7], G = [R.x + R.w * (x0 + .05), yb + 4], Q = [G[0] + R.w * .06, yb - R.h * .12];
      if (u < .5) return lerp2(S, G, ease(u / .5));
      if (u < .62) return lerp2(G, Q, (u - .5) / .12);
      return [lerp(Q[0], Math.max(Q[0] + 10, xEnd), (u - .62) / .38), Q[1]];
    }
    function fadeEnd(u) { return clamp((1 - u) / .12); }
    others(4, bg, .25, function (i, u) { return way(X0[i], u); }, function (p, al) { P.urea(c, p[0], p[1], s, al); });
    if (k != null) { var pf = way(.36, k), a = Math.min(1, k * 10) * fadeEnd(k) * FOLLOW_A; P.urea(c, pf[0], pf[1], s * 1.25, a); ring(c, pf[0], pf[1], s * 2.3, a); }
    tag(c, R.x + 6, R.y + R.h - f * .95, 'liver cell', f * .82);
    tag(c, R.x + 6, R.y + f * .95, 'blood plasma', f * .82);
  }
  /* window 2 of urea: the blood magnified, red cells and urea dissolved in the plasma between them (station 3's window, now here) */
  function ureaPlasma(c, R, f, follow, bg, LW) {
    D.plasma(c, R.x, R.y, R.w, R.h);
    var flow = (bg * 30) % R.w;
    LW.rbc.forEach(function (q, i) { P.rbc(c, R.x + ((q.x + flow) % R.w), R.y + q.y, q.r, 1, q.rot, i % 2 === 0); });
    LW.urea.forEach(function (u) { P.urea(c, R.x + ((u[0] + flow) % R.w), R.y + u[1], LW.s, 1); });
    if (follow) { var x = R.x + R.w * .5, y = R.y + R.h * .5; P.urea(c, x, y, LW.s * 1.25, FOLLOW_A); ring(c, x, y, LW.s * 2.3, FOLLOW_A); }
    tag(c, R.x + 6, R.y + R.h - f * .95, 'plasma', f * .82);
    tag(c, R.x + R.w - 6, R.y + R.h - f * .95, 'red blood cell', f * .82, 'right');
  }
  /* window 3 of urea: the lab's kidney (js/ex-kidney.js), its renal artery and vein and its ureter. The artery's blood carries more urea
     than the vein's: the kidney removes some, and it leaves in the urine. k: where the followed molecule is (in by the artery, across
     the kidney to its pelvis, down the ureter), null when it is not here */
  function urineDrop(c, x, y, s, a) {
    c.save(); c.globalAlpha = a; c.fillStyle = '#E9D46A'; c.strokeStyle = '#8A6A12'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, s * 1.15, s * 1.45, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
    P.urea(c, x, y, s * .62, a);
  }
  function ureaKidney(c, R, f, k, bg) {
    var K = global.ExKidney; if (!K) return;
    var F = K.FRAME, sc0 = Math.min(R.h / F[1], (R.w * .62) / F[0]), ox = R.x + R.w * .03, oy = R.y + (R.h - F[1] * sc0) / 2;
    function to(q) { return [ox + q[0] * sc0, oy + q[1] * sc0]; }
    c.save(); c.fillStyle = '#E9E2D6'; c.fillRect(R.x, R.y, R.w, R.h);
    /* outside the hilum the artery turns up and the vein down, each out of the window at its right, so the two never lie on one
       another (at the hilum they are a few pixels apart) */
    var ex = (R.x + R.w + 10 - ox) / sc0, a0 = K.ways.artIn[0], v0 = K.ways.veinIn[0];
    var art = D.smooth([[ex, a0[1] - 170], [900, a0[1] - 165], [810, a0[1] - 110], [770, a0[1] - 30]].concat(K.ways.artIn), 6);
    var vein = D.smooth(K.ways.veinIn.slice().reverse().concat([[790, v0[1] + 20], [860, v0[1] + 90], [920, v0[1] + 170], [990, v0[1] + 192], [ex, v0[1] + 195]]), 6);   /* clear of the ureter */
    c.save(); c.translate(ox, oy); c.scale(sc0, sc0); c.lineCap = 'round'; c.lineJoin = 'round';
    [[vein, 34, '#4F74C8', '#263E7C'], [art, 26, '#D8473E', '#7A1F1A']].forEach(function (v) {
      [[v[1] + 5, v[3]], [v[1], v[2]]].forEach(function (q) { c.strokeStyle = q[1]; c.lineWidth = q[0]; D.trace(c, v[0]); c.stroke(); });
    });
    K.draw(c, {});
    c.restore();
    /* urea into the kidney in the artery (10 drawn), out in the vein (6: less), urine down the ureter with its urea */
    var s = Math.max(4, f * .38);
    others(10, bg, .22, function (i, u) { return to(along2(art, u)); }, function (p, al) { P.urea(c, p[0], p[1], s, al); });
    others(6, bg, .22, function (i, u) { return to(along2(vein, u)); }, function (p, al) { P.urea(c, p[0], p[1], s, al); });
    others(3, bg, .12, function (i, u) { return to(along2(K.ways.ureter, u)); }, function (p, al) { urineDrop(c, p[0], p[1], s, al); });
    if (k != null) {
      var pelv = to(K.ways.ureter[0]), p;
      p = k < .45 ? to(along2(art, k / .45)) : k < .6 ? lerp2(to(art[art.length - 1]), pelv, (k - .45) / .15) : to(along2(K.ways.ureter, (k - .6) / .4 * .85));
      if (k < .6) P.urea(c, p[0], p[1], s * 1.25, FOLLOW_A); else urineDrop(c, p[0], p[1], s * 1.25, FOLLOW_A);
      ring(c, p[0], p[1], s * 2.4, FOLLOW_A);
    }
    c.restore();
    var ay = to([0, a0[1] - 170])[1], vy = to([0, v0[1] + 195])[1], ue = to([742, 900]);
    tag(c, R.x + R.w - 4, ay + f * 1.4, 'renal artery: more urea', f * .78, 'right');
    tag(c, R.x + R.w - 4, vy - f * 1.4, 'renal vein: less urea', f * .78, 'right');
    tag(c, ue[0] + 8, ue[1], 'ureter: urine', f * .78);
  }

  Views.add('bodyex', function (spec, ctx) {
    var W = 520, H = 640, t = 0, cur = null, since = 0, fitA = 0, wide = false;
    var REST = { x0: 120, y0: 130, w: 600, h: 1010 }, B = A.Body(REST, W, H), LY = null, PL = null;
    var GLOW = { kidneys: [['kidneys', '255,190,150'], ['ureters', '255,200,170'], ['bladder', '255,200,215']], egest: [['colon', '255,214,170']] };
    /* the two stories: their length (s), when each of the four stages begins, their route, their windows' shares of the height (the
       kidney, tall, the largest), and the part of the body each shows (win beside the windows, winN above them) */
    var STORY = {
      lungs: { T: 15, key: 'co2', rt: 'co2', st: [0, 3, 9, 12, 15], n: 2, wt: [.5, .5], win: { x0: 120, y0: 120, w: 520, h: 860 }, winN: { x0: 150, y0: 140, w: 500, h: 600 } },
      kidneys: { T: 20, key: 'urea', rt: 'urea2', st: [0, 3, 13, 16.5, 20], n: 3, wt: [.31, .25, .44], win: { x0: 230, y0: 330, w: 330, h: 690 }, winN: { x0: 230, y0: 330, w: 330, h: 690 } }
    };
    /* the size of the picture and the place of its windows: on a laptop the body at the left and the windows in a column at the
       right; in a narrow column and on a phone the windows under the body */
    /* the way each story's molecule takes, beside its windows (on a phone, under them): js/ex-art.js `way` (Daniel, 9 Dec 2026: "for
       everything that has a pathway ... state the pathway"; the heart with its atria, ventricles and valves) */
    var WAYP = {
      lungs: { title: 'Carbon dioxide: its way out', items: ['a body cell', 'a vein', 'vena cava'].concat(A.HEART_R, ['pulmonary artery', 'lungs: alveoli', 'bronchus, trachea', 'expired air']),
        at: { vein: 1, 'vena cava': 2, heart: [4, 7], 'pulmonary artery': 8, alveolus: 9, bronchi: 10, trachea: 10, out: 11 } },
      kidneys: { title: 'Urea: its way to the kidneys', items: ['a liver cell', 'hepatic vein', 'vena cava'].concat(A.HEART_R, ['pulmonary artery', 'lungs', 'pulmonary vein'], A.HEART_L, ['aorta', 'renal artery', 'kidney', 'ureter', 'bladder']),
        at: { 'hepatic vein': 1, 'vena cava': 2, heart: [4, 7], 'pulmonary artery': 8, lungs: 9, 'pulmonary vein': 10, heart2: [12, 15], aorta: 16, 'renal artery': 17, kidney: 18 } }
    };
    function wayNow(N, fb) {
      var Wp = WAYP[cur], c0 = function (d) { return fb && fb.rt && fb.rt.marks && fb.rt.marks.parts ? A.wayCur(Wp.at, A.partsAt(fb.rt, fb.u), d) : d; };
      if (cur === 'lungs') return N.st === 0 ? 0 : N.st === 1 ? c0(1) : N.st === 2 ? 9 : c0(10);
      return N.st === 0 ? 0 : N.st === 1 ? (fb && fb.hk > .5 ? 9 : c0(1)) : N.st === 2 ? 18 : N.k < .5 ? 19 : 20;
    }
    function size() {
      var S = STORY[cur], gap = 8, i, WP = WAYP[cur], wfs, wh;
      PL = null; wide = false; LY = null;
      if (!S) { H = 640; W = fitA ? Math.max(420, Math.round(H * fitA)) : 520; B = A.Body(REST, W, H); }
      else if (fitA >= .8) {
        wide = true; H = 640; W = Math.round(H * fitA);
        var x0 = Math.round(W * .5), ww = W - x0 - 8, top = 8;
        wfs = 11; wh = A.wayH(WP, wfs, ww);
        var avail = H - 2 * top - gap * S.n - wh, y = top, f = Math.max(11, Math.min(13, ww / 24));
        B = A.Body(S.win, x0 - 6, H);
        LY = { f: f, x0: x0, P: [] }; for (i = 0; i < S.n; i++) { LY.P.push({ x: x0, y: y, w: ww, h: avail * S.wt[i] }); y += avail * S.wt[i] + gap; }
        LY.way = { x0: x0, x1: W - 8, y0: H - top - wh, y1: H - top }; LY.wfs = wfs;
      } else {
        W = fitA ? 520 : 440;
        var fN = 13, whN = (fitA ? 170 : 150) * S.n, bh = Math.min(fitA ? 520 : 470, W * S.winN.h / S.winN.w), yN = bh + 4;
        wfs = Math.max(11, 9.6 * W / 343); wh = A.wayH(WP, wfs, W - 16);
        H = Math.round(bh + whN + S.n * gap + 4 + wh + gap);
        if (fitA) H = Math.max(H, Math.round(W / fitA));
        B = A.Body(S.winN, W, bh);
        LY = { f: fN, x0: W, P: [] }; for (i = 0; i < S.n; i++) { LY.P.push({ x: 8, y: yN, w: W - 16, h: whN * S.wt[i] }); yN += whN * S.wt[i] + gap; }
        LY.way = { x0: 8, x1: W - 8, y0: yN + 2, y1: yN + 2 + wh }; LY.wfs = wfs;
      }
      if (LY) { if (cur === 'lungs') { LY.alv = LY.P[0]; LY.cell = LY.P[1]; } else { LY.cell = LY.P[0]; LY.plasma = LY.P[1]; LY.kid = LY.P[2]; } }
      scene.W = W; scene.H = H;
    }
    /* the plasma window's red cells and urea, placed once for its size: the urea between the cells, never on one */
    function plasmaLayout(R, f) {
      var key = Math.round(R.w) + 'x' + Math.round(R.h); if (PL && PL.key === key) return PL;
      var r = Math.min(R.h * .2, 22), rbc = [], n = Math.max(4, Math.round(R.w / (r * 3.4))), s = Math.max(4.4, f * .44);
      for (var i = 0; i < n; i++) rbc.push({ x: (i + .5) * R.w / n, y: i % 2 ? R.h - r - 6 : r + 6, r: r, rot: i * 1.7 });
      var urea = A.scatter(10, R.w, R.h, rbc.concat([{ x: R.w * .5, y: R.h * .5, r: s * 2.6 }]), s, 11, s + 4, R.h - s - 4);
      return (PL = { key: key, rbc: rbc, urea: urea, s: s });
    }
    /* where the story is now: its stage (0 to 3), how far through it (0 to 1), and whether the whole diagram has been built (after
       one pass, and always in a still, which holds the molecule in its vessels) */
    function now() {
      var S = STORY[cur], still = stillNow(), age = still ? S.T * 1.5 : t - since, tau = still ? S.st[1] + (S.st[2] - S.st[1]) * .25 : age % S.T, st = 0;
      while (st < 3 && tau >= S.st[st + 1]) st++;
      return { S: S, tau: tau, st: st, k: seg(tau, S.st[st], S.st[st + 1]), built: still || age >= S.T, age: age, still: still };
    }
    /* the followed molecule on the body: its route, its point along it and the stretch it is in. Urea waits a moment in a capillary
       of the lungs, so the reader sees that it stays in the blood there */
    function onBody(N) {
      var rt = A.R[N.S.rt], Lg = rt.marks.lung, u;
      if (cur === 'lungs') {
        if (N.st === 1) u = N.k * Lg; else if (N.st === 3) u = Lg + N.k * (1 - Lg); else return null;
        return { rt: rt, u: u, str: stretchAt(rt, u) };
      }
      if (N.st === 3) return { rt: A.R.urineOut, u: N.k * .72, urine: true };
      if (N.st !== 1) return null;
      /* hk: how far the lungs are lit for the hold; it rises and falls over 0.3 s, as the vessels before and after it fade */
      var k = N.k, hk = seg(k, .36, .39) * (1 - seg(k, .47, .5));
      if (k < .38) u = k / .38 * Lg; else if (k < .48) return { rt: rt, u: Lg, str: 'lungs', hk: hk }; else u = Lg + (k - .48) / .52 * (1 - Lg);
      return { rt: rt, u: u, str: stretchAt(rt, u), hk: hk };
    }
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { fitA = a || 0; size(); },
      /* on a wide screen the names on the left ("hepatic vein", "renal artery") stand in 120 units, at most 104 wide (a longer one
         takes two lines): with 40, and words up to 150 wide, at 1280 and 1440 px they ran past the picture's left edge ("iver", "cava":
         the main session's check of 9 Dec 2026; tools/space-check.mjs) */
      margins: function () { return wide ? [120, W - LY.x0 + 10, 104] : LY ? [30, 30] : [60, Math.max(60, W - B.to([528, 700])[0])]; },
      draw: function (c) {
        sc(c, W, H, '#11283C', '#0A1826', function () {
          if (!STORY[cur] || !LY) { drawRest(c); return; }
          var N = now(), fb = onBody(N), showL = cur === 'lungs', S0 = N.S.st;
          /* sf: how strongly this stage's own moving parts show; each fades in and out over 0.3 s at its stage's ends (a stage change
             had switched a vessel's light, a window and the molecule in one frame: tools/motion-quality.mjs, 9 Dec 2026) */
          var sf = N.still ? 1 : clamp(Math.min((N.tau - S0[N.st]) / .3, (S0[N.st + 1] - N.tau) / .3));
          FOLLOW_A = sf;
          var base = fb && fb.str ? stretchesAt(fb.rt, fb.u) : [];
          if (fb && fb.hk) { base = base.map(function (q) { return [q[0], q[1] * (1 - fb.hk)]; }); base.push(['lungs', fb.hk]); }
          var LITS = base.map(function (q) { return [STRETCH[N.S.key][q[0]], q[1] * sf]; }).filter(function (q) { return q[0]; });
          function litA(n) { var a = 0; LITS.forEach(function (q) { if (q[0][0] === n) a = Math.max(a, q[1]); }); return a; }
          var on = function (n, base) { return lerp(base, 1, litA(n)); };
          /* the body, faint: only the vessel the molecule is in is lit, and of the vena cava and the aorta only the stretch it takes
             (the whole vena cava runs from the legs to the heart: lit whole, it had read as part of the carbon dioxide's way) */
          B.draw(c, [['base', 1]]);
          if (showL) { A.lungs(c, B, A.breath(N.tau - 10).v, on('lungs', .55), lerp(.3, 1, Math.max(litA('airways'), N.st === 3 ? sf : 0))); B.draw(c, [['pulmA', .2]]); }
          else B.draw(c, [['lungs', on('lungs', .36)], ['pulmA', .2], ['pulmV', .2]]);
          var g0 = N.still ? (N.st === 0 ? 1 : 0) : 1 - seg(N.tau, S0[1] - .3, S0[1]) + seg(N.tau, N.S.T - .3, N.S.T), g2 = N.still ? (N.st >= 2 ? 1 : 0) : seg(N.tau, S0[2], S0[2] + .3) * (1 - seg(N.tau, N.S.T - .3, N.S.T));
          /* every organ faint but the one the story is at (Daniel, 9 Dec 2026, and tools/lit-audit.mjs): the liver while urea forms, the urinary
             organs from when the urea reaches the kidneys */
          B.draw(c, [['bigart', .16], ['vc', .26], ['heart', .38], ['liver', showL ? .2 : lerp(.2, .9, g0)], ['stomach', .15], ['gut', .1], ['colon', .1]]);
          if (!showL) { var gk = lerp(.18, 1, g2); B.draw(c, [['renal', .3]]); B.draw(c, [['ureters', gk]]); B.paint(c, 'ureters', A.TISSUE, .92 * gk); B.draw(c, [['kidneys', lerp(.2, .95, g2)], ['bladder', lerp(.18, .95, g2)], ['urethra', lerp(.15, .9, g2)]]); B.paint(c, 'urethra', A.TISSUE, .9 * lerp(.15, .9, g2)); }
          else B.draw(c, [['kidneys', .25]]);
          B.tubes(c, lerp(.35, 1, litA('tube')), [showL ? 'veinL' : 'hepV']);
          LITS.forEach(function (q) {
            var lit = q[0], la = q[1]; if (lit[0] === 'tube' || la <= .01) return;
            var cl = (CLIP[N.S.key] || {})[lit[0]];
            /* the body's layers set their own strength (ExArt.Body's put), so the fade is passed to them, never through globalAlpha */
            c.save();
            if (cl) { var y0 = B.to([0, cl[0]])[1], y1 = B.to([0, cl[1]])[1]; c.beginPath(); c.rect(0, y0, W, y1 - y0); c.clip(); }
            if (lit[0] !== 'lungs' && lit[0] !== 'airways') B.draw(c, [[lit[0], la]]);
            B.glow(c, lit[0], '255,236,200', .3 * la);
            c.restore();
          });
          if (!showL && g0 > .01) B.glow(c, 'liver', '255,196,150', .22 * g0);
          if (!showL && g2 > .01) GLOW.kidneys.forEach(function (g) { B.glow(c, g[0], g[1], .14 * g2); });
          /* the other molecules, smaller and fainter, on the whole way, once the followed one has gone the whole way: it happens all
             the time. On the first pass only the followed one moves, so the eye has one thing to follow (and the expired air, which
             carries others with it) */
          var rt = A.R[N.S.rt], ob = N.still ? 1 : seg(N.age, N.S.T, N.S.T + .6);   /* the others come in softly when the first pass ends */
          if (showL) {
            if (N.built) along(c, B, rt, t, 6, function (cc, x, y, al) { P.co2(cc, x, y, 4, al * .55 * ob); }, 50 * rt.marks.lung, 0, rt.marks.lung);   /* as it was before along() took the part shown */
            if (N.built || N.st === 3) A.puff(c, B, P, N.tau - 10, 4.6, N.built ? ob : sf, OCC);
          } else if (N.built) {
            [A.R.urea, A.R.urea2].forEach(function (r) { along(c, B, r, t, 5, function (cc, x, y, al) { P.urea(cc, x, y, 4.4, al * .55 * ob); }, 40); });
            [A.R.urineOut, A.R.urineOut2].forEach(function (r) { along(c, B, r, t, 3, function (cc, x, y, al) { urineDrop(cc, x, y, 3.6, al * .75 * ob); }, 16); });
          }
          /* the followed molecule on the body */
          var fp = null;
          if (fb) {
            fp = B.to(fb.rt.at(fb.u));
            if (showL) P.co2(c, fp[0], fp[1], 6.2, sf); else if (fb.urine) urineDrop(c, fp[0], fp[1], 5.2, sf); else P.urea(c, fp[0], fp[1], 6.6, sf);
            ring(c, fp[0], fp[1], 12, sf);
          }
          /* the windows, each joined to its place; they come in the order of the story, then all stay */
          /* every pointer first, then every window: a pointer to a lower window never runs over the window above it (on a phone) */
          var f = LY.f, act = function (s) { return N.st === s ? N.k : null; }, WS = [];
          function win(R, n, title, at, paint, s) { if (N.built || N.st >= s) WS.push([R, n, title, at, paint, s]); }
          function wins() {
            function wa(w) { return N.built ? 1 : seg(N.tau, S0[w[5]], S0[w[5]] + .4); }
            WS.forEach(function (w) { c.save(); c.globalAlpha *= wa(w); A.callout(c, w[3], w[0]); c.restore(); });
            WS.forEach(function (w) {
              var R = w[0];
              c.save(); c.globalAlpha *= wa(w);
              A.panel(c, R, function () { var hT = winTitle(c, R, w[1], w[2], f); w[4]({ x: R.x, y: R.y + hT, w: R.w, h: R.h - hT }); });
              c.restore();
              if (N.st === w[5] && !N.still && sf > .01) { c.save(); c.globalAlpha *= sf; D.rr(c, R.x - 1.5, R.y - 1.5, R.w + 3, R.h + 3, 13); c.strokeStyle = 'rgba(245,166,35,.9)'; c.lineWidth = 2.4; c.stroke(); c.restore(); }
            });
          }
          if (showL) {
            win(LY.cell, 1, 'Respiration in a cell forms carbon dioxide', B.to([200, 606]), function (Rr) { co2Cell(c, Rr, f, act(0), t); }, 0);
            win(LY.alv, 3, 'Carbon dioxide diffuses into an alveolus', B.to([309, 474]), function (Rr) { co2Alv(c, Rr, f, act(2), t); }, 2);
          } else {
            win(LY.cell, 1, 'Urea forms in a liver cell', B.to([346, 622]), function (Rr) { ureaCell(c, Rr, f, act(0), t); }, 0);
            win(LY.plasma, 2, 'Urea is dissolved in the plasma', fp && N.st === 1 ? fp : B.to([402, 540]), function (Rr) { ureaPlasma(c, Rr, f, N.st === 1, t, plasmaLayout(Rr, f)); }, 1);
            win(LY.kid, 3, 'A kidney removes some of the urea', B.to([352, 706]), function (Rr) { ureaKidney(c, Rr, f, act(2), t); }, 2);
          }
          wins();
          /* the way, the structure the molecule is in now lit */
          A.way(c, { title: WAYP[cur].title, items: WAYP[cur].items, cur: wayNow(N, fb), box: LY.way, rows: true, fs: LY.wfs });
        });
      },
      labels: function () {
        var L = [];
        if (!STORY[cur] || !LY) return restNames(L);
        var N = now(), fb = onBody(N), str = fb && fb.str, at = str && NAMEAT[N.S.key][str];
        /* under the body stand the windows (a phone, a narrow column): a name from below would cross them, so it comes from the side */
        var side = function (q, sd) { return wide || sd !== 'B' ? sd : q[0] < 421 ? 'L' : 'R'; };
        if (at) L.push(name(B, 'now', at[0], at[1], side(at[1], at[2])));
        if (cur === 'lungs') { if (N.st === 3) L.push(name(B, 'no', 'expired air', [426, 176], 'T')); }
        else { L.push(name(B, 'li', 'liver', [300, 640], 'L')); if (N.st === 3 || N.built) L.push(name(B, 'bl', 'bladder', [432, 985], side([432, 985], 'B'))); }
        return L;
      },
      read: function () {}
    };
    /* the opening picture and Egestion: the whole body, as before */
    function drawRest(c) {
      var showE = cur === 'egest', age = stillNow() ? 99 : t - since;
      B.draw(c, [['base', 1]]); B.draw(c, [['lungs', showE ? .25 : .7]]);
      /* Egestion: the large intestine lit and the small intestine before it; every other organ faint (Daniel, 9 Dec 2026) */
      B.draw(c, [['heart', showE ? .2 : .5], ['bigart', showE ? .15 : .45], ['vc', showE ? .15 : .45], ['liver', showE ? .2 : .8], ['stomach', showE ? .2 : .45], ['gut', showE ? .45 : .26], ['colon', showE ? 1 : cur ? .32 : .6]]);
      /* the urinary system lies behind the gut: the gut is drawn see-through, so the kidneys, ureters and bladder show through it;
         the ureters and the urethra are empty tubes in a tissue colour (js/ex-art.js TISSUE): urine is drawn only where it flows */
      if (!showE) { B.draw(c, [['ureters', 1]]); B.paint(c, 'ureters', A.TISSUE, .92); B.draw(c, [['kidneys', 1], ['bladder', .95], ['urethra', .95]]); B.paint(c, 'urethra', A.TISSUE, .9); }
      (GLOW[cur] || []).forEach(function (g) { B.glow(c, g[0], g[1], .2); });
      if (showE) along(c, B, A.R.faeces, t, 8, function (cc, x, y, al, i) { P.food(cc, x, y, 6, al, i * .9); }, 18, 0, 1, age / 4);
    }
    /* at rest the kidneys are named level from the right, from the upper part of the left kidney (from below, its line ran over the
       large intestine, named too: audit 5) */
    function restNames(L) {
      if (!cur) { L.push(name(B, 'lu', 'lungs', [296, 440], 'T')); L.push(name(B, 'li', 'liver', [340, 620], 'T')); L.push(name(B, 'ki', 'kidneys', [460, 655], 'R')); }
      if (!cur || cur === 'egest') L.push(name(B, 'co', cur ? 'large intestine: undigested food' : 'large intestine', [318, 870], 'B'));
      if (cur === 'egest') L.push(name(B, 'an', 'anus: faeces are egested', [416, 1048], 'B'));
      return L;
    }
    var V = RV({ scene: scene, fill: true, cls: 'memv--keyleft', aria: 'A real body: the lungs, the liver, the kidneys and the bladder, and the large intestine.', barLabel: 'Choose what to follow', liveNames: true,
      key: { all: [['co2d', 'carbon dioxide'], ['mito', 'mitochondrion'], ['ureaD', 'urea'], ['rbcD', 'red blood cell'], ['urineL', 'urine'], ['foodF', 'undigested food']],
             sets: [['carbon dioxide', 'mitochondrion', 'red blood cell'], ['urea', 'red blood cell', 'urine']],
             now: function () { return cur === 'lungs' ? ['carbon dioxide', 'mitochondrion', 'red blood cell'] : cur === 'kidneys' ? ['urea', 'red blood cell', 'urine'] : cur === 'egest' ? ['undigested food'] : []; } },
      buttons: [['lungs', 'Carbon dioxide'], ['kidneys', 'Urea'], ['egest', 'Egestion']],
      read: [['r', 'Carbon dioxide:']],
      onButton: function (id) { set(id); ctx.pick(id, { stay: true }); } });
    scene.read = function (pill) {
      if (!STORY[cur]) { pill('r', ''); return; }
      var N = now(), S = SAY[N.S.key], fb = onBody(N), lab = cur === 'lungs' ? 'Carbon dioxide:' : 'Urea:';
      if (N.still) { pill('r', S.still, null, lab); return; }
      pill('r', N.st === 0 ? S.cell : N.st === 2 ? (cur === 'lungs' ? S.alv : S.kid) : N.st === 3 ? S.out : S[fb && fb.str] || '', null, lab);
    };
    function set(id) { if (id !== cur) since = t; cur = id; size(); sync(); }
    function sync() { pressAll(V, ['lungs', 'kidneys', 'egest'], cur); V.full(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'One real body. Press a button to follow one substance out of the body',
      credit: BODY_CREDIT + ' The cells, the kidney and the molecules in the windows are drawn for this lab, far larger than they are; the windows after OpenStax Anatomy and Physiology 2e, Figs. 22.22 and 22.23, CC BY 4.0.',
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
    var W = 560, H = 560, t = 0, cur = null, pressT = -99;   /* pressT: when a button was last pressed (the amino acid's name shows for a moment) */
    var WIN = { x0: 236, y0: 500, w: 360, h: 500 }, B = A.Body(WIN, W * .5, H), PN = { x: W * .5, y: 40, w: W * .47, h: H * .5 };   /* the key stands below the window */
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { W = a ? Math.max(460, Math.round(H * a)) : 560; scene.W = W; B = A.Body(WIN, W * .5, H); PN = { x: W * .5, y: 40, w: W * .47, h: H * .5 }; },
      /* the vein's name stands just right of it, its words short of the window */
      margins: function () { var x0 = B.to([403, 689])[0] + 10; return [60, W - x0, Math.max(50, PN.x - 8 - (x0 + 13))]; },
      draw: function (c) {
        sc(c, W, H, '#11283C', '#0A1826', function () {
          /* the liver is lit in every state: each button's story happens in it. Until 10 Dec 2026 it was lit only at rest and in To the liver,
             so in Assimilation, Excess and Deamination the eye went to the intestine (Daniel: "the liver is not highlighted anymore, only
             the mesentery"). In those three the small intestine (faint, under tools/lit-audit.mjs's 0.45) and the hepatic portal vein step back; the amino acids in the
             vein, and in Deamination the hepatic vein, stay as they are */
          var inCell = cur === 'assim' || cur === 'excess' || cur === 'deam';
          B.draw(c, [['base', .9], ['bigart', .5], ['vc', .6], ['liver', 1], ['stomach', .45], ['gut', inCell ? .4 : 1], ['colon', .5], ['kidneys', .35]]);
          /* the two veins of its story, and the vena cava above the liver: amino acids in, urea out (the hepatic artery is not drawn: js/ex-art.js TREE) */
          B.tubes(c, inCell ? .75 : 1, ['portal']); B.tubes(c, 1, ['hepV'], true);
          B.glow(c, 'liver', '255,190,150', .15);
          along(c, B, A.R.portal, t, 6, function (cc, x, y, al, i) { P.amino(cc, x, y, 5, al, -.8 + i); }, 22);
          /* deamination: the urea it forms leaves the liver in the hepatic vein, towards the vena cava and the heart (Daniel, 9 Dec 2026:
             "you're getting amino acids and then urea is basically leaving"); it leaves across the picture's top edge */
          if (cur === 'deam') along(c, B, A.R.urea, t, 4, function (cc, x, y, al) { P.urea(cc, x, y, 5.4, al); }, 22, 0, .12);   /* the amino acids' speed: amino acids in, urea out */
          /* the way the amino acids take, under the window, and in Deamination the urea's way out (Daniel, 9 Dec 2026: "for everything that has
             a pathway ... state the pathway") */
          /* one list, short, so the key under it never covers it (tools/space-check.mjs at 1280 px): in Deamination it goes on with the urea */
          var wb = { x0: PN.x, x1: PN.x + PN.w, y0: PN.y + PN.h + 12, y1: H - 8 };
          if (cur === 'deam') A.way(c, { title: 'Amino acids in, urea out', items: ['small intestine', 'hepatic portal vein', 'a liver cell', 'hepatic vein', 'vena cava'], cur: 3, rows: true, box: wb });
          else A.way(c, { title: 'Amino acids: their way to the liver', items: ['small intestine', 'hepatic portal vein', 'liver', 'a liver cell'], cur: cur && cur !== 'portal' ? 3 : 1, rows: true, box: wb });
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
              /* for a moment after the press, one amino acid held still and named, and its pink amino group (Daniel, 9 Dec 2026) */
              var la = stillNow() ? 1 : Math.min(seg(t - pressT, .2, .6), 1 - seg(t - pressT, 4.6, 5.2));
              if (la > .01) {
                var hx = PN.x + PN.w * .62, hy = L.cy - L.ry * .15, kx = hx + Math.cos(-1.2) * s * .84, ky = hy + Math.sin(-1.2) * s * .84;
                P.amino(c, hx, hy, s * .8, la, -1.2);
                A.callTag(c, 'amino acid', hx - s * 3.4, hy + s * 2.6, hx - s * .5, hy + s * .5, la);
                A.callTag(c, 'pink: the amino group', hx + s * .4, hy - s * 3.2, kx, ky - s * .3, la, '#FFC2DC');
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
        if (cur === 'deam') L.push(name(B, 'hv', 'hepatic vein', [402, 548], 'R'));   /* where the urea leaves the liver */
        L.push({ id: 'bp', text: 'blood plasma', x: PN.x + PN.w * .84, y: PN.y + PN.h * .06, side: 'T' });   /* at the right end: clear of the protein, whose beads are the amino acids' size */
        return L;
      }
    };
    var V = RV({ scene: scene, fill: true, aria: 'The small intestine, the hepatic portal vein and the liver, with a window into one liver cell.', barLabel: 'Choose what to show', liveNames: true,
      key: { all: [['amino', 'amino acid (pink: its amino group)'], ['protein', 'protein'], ['deam', 'the rest of an amino acid'], ['ammonia', 'amino group, removed (ammonia)'], ['co2d', 'carbon dioxide'], ['ureaD', 'urea'], ['h2o', 'water']], sets: [['amino acid (pink: its amino group)', 'the rest of an amino acid', 'amino group, removed (ammonia)', 'carbon dioxide', 'urea', 'water']],
             now: function () { return cur === 'assim' || cur === 'excess' ? ['amino acid (pink: its amino group)', 'protein'] : cur === 'deam' ? ['amino acid (pink: its amino group)', 'the rest of an amino acid', 'amino group, removed (ammonia)', 'carbon dioxide', 'urea', 'water'] : ['amino acid (pink: its amino group)']; } },
      buttons: [['portal', 'To the liver'], ['assim', 'Assimilation'], ['excess', 'Excess'], ['deam', 'Deamination']],
      onButton: function (id) { cur = id; pressT = t; ctx.pick(id, { stay: true }); sync(); } });
    function sync() { pressAll(V, ['portal', 'assim', 'excess', 'deam'], cur); V.names(); V.paint(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'The liver, and a window into one liver cell',
      credit: BODY_CREDIT + ' The liver cell and the molecules are drawn for this lab, far larger than they are.',
      focus: function (part) { cur = part || null; sync(); } };
  });

  /* ======================================================================= 3. The urinary system, in 3D */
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

  /* ======================================================================= 4. Inside a kidney */
  /* Since 6 Dec 2026 (Daniel's "Yes, build it" to the sixth draft): the photograph of the lamb's kidney beside the lab's own
     drawing of a kidney (js/ex-kidney.js), drawn in the photograph's own outline and at its size, so each region of the drawing
     stands where the photograph has it. Cortex, Medulla, Pelvis light that part of the drawing and name it on both. Nephrons moves,
     with no cut and no inset, from the whole drawing into ONE lobe of it: the photograph fades, the other lobes go under a veil,
     the lobe turns upright and grows, and its pyramid's stripes give way to the loops and the collecting ducts they stand for, its
     glomeruli in the cortex (Daniel, of the version before: "you see a lot of dots, but you don't know what those dots are ...
     make the transition much more professional, showing actually that most of the glomerulus are in the cortex, while the medulla
     is mostly made out of the tubules and the collecting ducts"). Any other button moves back out.
     Since 9 Dec 2026 the move goes on (Daniel: "much better ... I like it", but the nephrons and capillaries at the top of the lobe
     are not drawn well enough to stop on; show the few nephrons briefly, then zoom into ONE well-drawn nephron, with a micrograph
     of a kidney slide beside it so pupils can find nephrons in a real one: "you decide"). The lobe holds for a moment with one of
     its nephrons lit; the move carries on into that nephron while the lobe fades, and the lab's own nephron (js/ex-art.js, the
     drawing of station 6) takes its place, the cortex above its dashed line and the medulla below. Beside it, at the same height,
     a micrograph of each region (Jpogi, public domain; the pair Dr Mompel agreed on 6 Dec 2026): the glomeruli ringed in the
     cortex, the tubules and ducts, cut across, ringed in the medulla, where there are no glomeruli. The dashed line runs on
     between the two micrographs */
  var PHOTO = { src: 'assets/photos/kidney-cut-900.jpg' };
  /* each micrograph: its file, the middle and width of the part shown (the file's own pixels, 900 x 1209), its rings [x, y, r] and
     the ring each name points at (measured on the files, 9 Dec 2026). Each ring stands well outside what it rings (Daniel, 9 Dec
     2026: "the circle just lands on literally the Bowman capsule, so you can actually not see the Bowman capsule"): round a
     glomerulus, outside its capsule; round a tubule, outside its wall. glom: the first glomerulus's middle and its capsule's outer
     edge (r); caps, space: a point on its capsule's wall (its right side) and one in the space inside it (the white crescent, its
     left side), apart, so their names' lines never meet (Daniel: the tag of one covered the other's); tube: the first
     tubule's middle and its wall's outer edge (ro) */
  var MIC = {
    /* both shown at ONE magnification, 360 of the file's pixels across, about 1.7 times the first view's (Daniel, 9 Dec 2026, of the
       names of the space, the glomerulus and the capsule: "It's impossible to tell the different structures apart. They seem to be
       all of the labels pointing to the glomerulus"): one glomerulus, one tubule, each large enough for its parts to be told apart */
    cortex: { src: 'assets/photos/mic-cortex-900.jpg', title: 'Cortex: micrograph', c: [450, 250], w: 360, ring: [[443, 245, 88]],
      glom: { c: [443, 244], r: 58 }, caps: [507, 232], space: [392, 262] },
    medulla: { src: 'assets/photos/mic-medulla-900.jpg', title: 'Medulla: micrograph', c: [338, 636], w: 360, ring: [[240, 632, 62]],
      tube: { c: [240, 632], ro: 46 } } };
  Views.add('kidcut', function (spec, ctx) {
    var W = 600, H = 560, cur = null, X = global.ExKidney, F = X.FRAME, NP = A.nephron(), Lb = X.lobe;
    /* zk: 0 the whole kidney, 1 the lobe, 2 the one nephron with the micrographs; ZT: where it is going. At the lobe it holds for
       HOLD seconds (hold counts them), slowly (Daniel, 9 Dec 2026: "make it slow when you first show the up close ... you don't have
       the time to really see everything"): first the lobe as it is, every nephron to scale, the cortex, the medulla, the glomeruli and
       how many nephrons a kidney has named (PH1); then one nephron lit, its parts named (PH2); then the move on into it. With reduced
       motion, or in a still capture, it is there at once */
    var zk = 0, ZT = 0, ZDUR = 3.6, ZDUR2 = 4.2, HOLD = 10.4, hold = 0, PH1 = [.5, 5], LIT = [5, 5.8], PH2 = [5.8, HOLD - .4];
    var t2 = 0, CYC = 22, endHold = 0;   /* t2: seconds since the micrographs stood (or since Show again); CYC: the round of their
                                            explanation (micAnim), played ONCE; endHold: the end's dashed lines fading as it starts again */
    var img = new Image(); img.onload = function () { img.ok = true; if (V) V.paint(); }; img.src = PHOTO.src;
    Object.keys(MIC).forEach(function (id) { var m = MIC[id]; m.img = new Image(); m.img.onload = function () { m.img.ok = true; if (V) V.paint(); }; m.img.src = m.src; });
    /* the photograph's own points, measured on it (tools/kidney-points.py): the dark outer band, the striped inner band, the pale middle */
    var PH = { cortex: [.06, .52], medulla: [.28, .52], pelvis: [.50, .52] };
    var LAY = {};
    function layout() {
      var gap = 14, top = 54, cw = (W - 3 * gap) / 2, ch = H - 2 * top, s = Math.min(cw / F[0], ch / F[1]);
      /* both cards show the kidney's frame at ONE scale: the photograph (700 x 980 of the frame's units) and the drawing */
      LAY.photo = { x: gap, y: top, w: cw, h: ch, ox: gap + (cw - F[0] * s) / 2, oy: top + (ch - F[1] * s) / 2, s: s };
      LAY.art = { x: gap * 2 + cw, y: top, w: cw, h: ch, ox: gap * 2 + cw + (cw - F[0] * s) / 2, oy: top + (ch - F[1] * s) / 2, s: s };
      LAY.full = { x: gap, y: top, w: W - 2 * gap, h: ch };
      /* the lobe stops short of the picture's sides: its side names stand there */
      LAY.lobe = { x: gap + 112, y: top, w: W - 2 * gap - 224, h: ch };
      /* the one nephron on the left, the two micrographs in a column on the right, split at the height of the nephron's line between
         the cortex and the medulla (BY), so each micrograph stands beside its own region */
      var colW = Math.round(W * .36), nw = W - 3 * gap - colW, ns = Math.min(nw / NP.W, ch / NP.H);
      LAY.neph = { x: gap + (nw - NP.W * ns) / 2, y: top + (ch - NP.H * ns) / 2, s: ns };
      var by = LAY.neph.y + NP.BY * ns, mx = W - gap - colW;
      LAY.by = by; LAY.micC = { x: mx, y: top, w: colW, h: by - 5 - top }; LAY.micM = { x: mx, y: by + 5, w: colW, h: top + ch - by - 5 };
      [['cortex', LAY.micC], ['medulla', LAY.micM]].forEach(function (q) {
        var m = MIC[q[0]], R = q[1], k = R.w / m.w, sh = R.h / k;
        m.R = R; m.k = k; m.sx = Math.max(0, Math.min(900 - m.w, m.c[0] - m.w / 2)); m.sy = Math.max(0, Math.min(1209 - sh, m.c[1] - sh / 2)); m.sh = sh;
      });
    }
    function micPt(id, p) { var m = MIC[id]; return [m.R.x + (p[0] - m.sx) * m.k, m.R.y + (p[1] - m.sy) * m.k]; }
    function nephPt(p) { var N = LAY.neph; return [N.x + p[0] * N.s, N.y + p[1] * N.s]; }
    function camNow() { return X.cam({ x: LAY.art.ox, y: LAY.art.oy, s: LAY.art.s }, LAY.lobe, Math.min(1, zk)); }
    /* a micrograph in its card: the part shown, its rings (amber over a dark edge, so they read on the pale stain), its title on the
       edge beside the dashed line (the cortex's at its foot, the medulla's at its head), so the names come in from the other edge
       and their lines cross no words */
    function mic(c, id) {
      var m = MIC[id], R = m.R;
      c.save(); D.rr(c, R.x, R.y, R.w, R.h, 10); c.clip(); c.fillStyle = '#E9DDF0'; c.fillRect(R.x, R.y, R.w, R.h);
      if (m.img.ok) {
        c.drawImage(m.img, m.sx, m.sy, m.w, m.sh, R.x, R.y, R.w, R.h);
        m.ring.forEach(function (r) { var p = micPt(id, r), rr = r[2] * m.k;
          c.beginPath(); c.arc(p[0], p[1], rr, 0, TAU); c.strokeStyle = 'rgba(20,24,40,.75)'; c.lineWidth = 4.6; c.stroke();
          c.beginPath(); c.arc(p[0], p[1], rr, 0, TAU); c.strokeStyle = '#F5A623'; c.lineWidth = 2.4; c.stroke(); });
      }
      var perUnit = (c.getTransform ? Math.abs(c.getTransform().a) : 1) / (global.devicePixelRatio || 1), fs = Math.max(12, Math.min(16, 9.6 / (perUnit || 1))), hT = Math.round(fs + 10);
      var ty = id === 'cortex' ? R.y + R.h - hT : R.y;
      c.fillStyle = 'rgba(10,20,32,.84)'; c.fillRect(R.x, ty, R.w, hT);
      c.fillStyle = '#F2F6FA'; c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(m.title, R.x + 9, ty + hT / 2 + .5);
      c.restore();
      c.save(); D.rr(c, R.x, R.y, R.w, R.h, 10); c.strokeStyle = 'rgba(226,232,240,.5)'; c.lineWidth = 1.2; c.stroke(); c.restore();
    }
    /* the one nephron, growing a little into its place as the lobe fades, then the micrographs and the line between the regions */
    /* a line resampled to n points evenly along its length */
    function even(P, nn) {
      var L = [0], i; for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      var T = L[L.length - 1] || 1, out = [], j = 1;
      for (i = 0; i < nn; i++) { var d = T * i / (nn - 1); while (j < L.length - 1 && L[j] < d) j++; var q = (d - L[j - 1]) / ((L[j] - L[j - 1]) || 1); out.push([lerp(P[j - 1][0], P[j][0], q), lerp(P[j - 1][1], P[j][1], q)]); }
      return out;
    }
    /* the lit nephron of the lobe becoming the lab's nephron: m 0 its shape in the lobe (zoomed), m 1 the drawing's; a: strength */
    function morph(c, k, n, zoom, m, a) {
      if (a <= .01) return;
      var N = LAY.neph, ls = Math.hypot(k.lobePt(10, 0)[0] - k.lobePt(0, 0)[0], k.lobePt(10, 0)[1] - k.lobePt(0, 0)[1]) / 10, zf = Math.hypot(zoom([1, 0])[0] - zoom([0, 0])[0], zoom([1, 0])[1] - zoom([0, 0])[1]);
      var dq = Lb.ducts[Lb.rays.indexOf(n.ray)] || [], end = n.path[n.path.length - 1], M = n.mark, U = NP.U, Wd = Lb.WID;
      /* part onto part, so each part of the lobe's nephron becomes the same part of the drawing: the coil the proximal convoluted
         tubule, the way down the descending limb, the way up the ascending limb, the rest the distal convoluted tubule */
      var cuts = [[0, M.coil, 0, U.pct1, 36], [M.coil, M.bend, U.pct1, U.bend, 30], [M.bend, M.asc, U.bend, U.dct0, 30], [M.asc, n.path.length - 1, U.dct0, U.cd0, 24]];
      var tubA = [], tubF = [];
      cuts.forEach(function (q) {
        tubA = tubA.concat(even(n.path.slice(q[0], q[1] + 1).map(function (p) { return zoom(k.lobePt(p[0], p[1])); }), q[4]));
        tubF = tubF.concat(even(NP.TUBE.part(q[2], q[3]).pts.map(nephPt), q[4])); });
      var dA = even(dq.filter(function (q) { return q[1] >= end[1] - 2; }).map(function (q) { return zoom(k.lobePt(q[0], q[1])); }), 40);
      var dF = even(NP.TUBE.part(NP.U.cd0, 1).pts.map(nephPt), 40);
      function line(A, F, w0, w1) {
        var P = A.map(function (p, i) { return [lerp(p[0], F[i][0], m), lerp(p[1], F[i][1], m)]; }), w = lerp(w0, w1, m);
        c.beginPath(); P.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
        c.strokeStyle = '#8A5416'; c.lineWidth = w + 1.6; c.stroke(); c.strokeStyle = '#E3A552'; c.lineWidth = w; c.stroke();
        c.strokeStyle = 'rgba(46,112,150,' + (.9 * m).toFixed(3) + ')'; c.lineWidth = w * .5; c.stroke();
      }
      c.save(); c.globalAlpha *= a; c.lineCap = 'round'; c.lineJoin = 'round';
      if (dA.length > 1) line(dA, dF, Wd.cd[0] * ls * zf, 15 * N.s);
      line(tubA, tubF, Wd.pct * ls * zf, 12 * N.s);
      var gA = zoom(k.lobePt(n.gx, n.gy)), gF = nephPt([NP.G.cx, NP.G.cy]), gp = [lerp(gA[0], gF[0], m), lerp(gA[1], gF[1], m)], r = lerp(Wd.corp / 2 * ls * zf, NP.G.R * N.s, m);
      c.beginPath(); c.arc(gp[0], gp[1], r, 0, TAU); c.fillStyle = '#F3DDB6'; c.fill(); c.strokeStyle = '#8A5416'; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.arc(gp[0], gp[1], r * .62, 0, TAU); c.fillStyle = '#C8372E'; c.fill();
      c.restore();
    }
    /* a tag under the cortex's first ring, at the micrograph's left edge (dy: how far below the first), its line to p */
    function leftTag(c, text, p, dy, a) {
      var m = MIC.cortex, fs = A.wayFs(c), y0 = micPt('cortex', [0, m.ring[0][1] + m.ring[0][2]])[1] + fs * 1.5 + dy;
      c.save(); c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; var tw = c.measureText(text).width + fs * .8; c.restore();
      A.callTag(c, text, Math.min(m.R.x + 6 + tw / 2, W - 8 - tw / 2), y0, p[0], p[1], a);   /* on a narrow screen it reaches left, over the drawing, never past the picture's edge */
    }
    /* a dashed line between a part of the drawing and the same part in a micrograph: amber over a dark edge */
    function dashLink(c, p, q, a) {
      if (a <= .01) return;
      c.save(); c.globalAlpha *= a; c.setLineDash([6, 5]); c.lineCap = 'round';
      [['rgba(14,29,46,.8)', 4], ['#F5A623', 2]].forEach(function (s2) { c.strokeStyle = s2[0]; c.lineWidth = s2[1]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); });
      c.restore();
    }
    /* what each micrograph shows, explained by the drawing (Daniel, 9 Dec 2026: "overlap ... a bundle of capillaries that you have
       also yourself done, so that the students understand, and then you redirect that glomerulus back to the left slide so they
       understand what they're looking at"), ONE round of CYC seconds once the micrographs stand (his, the same day: "Just show it
       once ... I have the button to pause it, and then you should have the button to reshow, but not be showing over and over
       again"); the Pause button stops it, Show again plays it again; at its end the two dashed lines stay:
         1.5 s  the drawing's glomerulus (its knot of capillaries in its capsule) fades in over the real one, at its size;
         4.5 s  it moves, along a dashed line, onto the drawing's glomerulus, and fades into it; the line stays a moment;
         11.5 s the drawing's collecting duct is cut across: its cut face turns to face you, a ring of cells round the liquid;
         14 s   the ring moves, along a dashed line, onto a tubule cut across in the medulla's micrograph, and fades into it.
       With reduced motion, or in a still: the two dashed lines only (the end of the round) */
    function micAnim(c) {
      var N = LAY.neph, mc = MIC.cortex, mm = MIC.medulla, still = V.isStill() || global.__rsFreeze;
      var g0 = micPt('cortex', mc.glom.c), r0 = mc.glom.r * mc.k, g1 = nephPt([NP.G.cx, NP.G.cy]), r1 = NP.G.R * N.s;
      var uc = .9, d0 = nephPt(NP.at(uc, 0)), dn = NP.TUBE.at(uc), ang = Math.atan2(dn[3], dn[2]), dr = 8.5 * N.s;
      var t1 = micPt('medulla', mm.tube.c), tr = mm.tube.ro * mm.k;
      if (still) { dashLink(c, g0, g1, .9); dashLink(c, d0, t1, .9); return; }
      var u = Math.min(t2, CYC), fs = A.wayFs(c), endA = Math.max(seg(t2, CYC - 1.6, CYC - .4), endHold);
      dashLink(c, g0, g1, .9 * endA); dashLink(c, d0, t1, .9 * endA);
      /* the glomerulus */
      var mv = ease(seg(u, 4.5, 6.7)), ga = seg(u, 1.5, 2.7) * (1 - seg(u, 6.6, 7.8)), gp = [lerp(g0[0], g1[0], mv), lerp(g0[1], g1[1], mv)];
      dashLink(c, g0, gp, seg(u, 4.5, 5) * (1 - seg(u, 9.2, 10)));
      if (ga > .01) { var gs = lerp(r0, r1, mv) / NP.G.R; c.save(); c.globalAlpha *= .92 * ga; c.translate(gp[0], gp[1]); c.scale(gs, gs); c.translate(-NP.G.cx, -NP.G.cy); NP.glom(c); c.restore(); }
      leftTag(c, 'drawn over it: its knot of capillaries', [g0[0] - r0 * .3, g0[1] + r0 * .2], 0, seg(u, 1.7, 2.1) * (1 - seg(u, 4.3, 4.7)));
      /* the collecting duct, cut across */
      var ca = seg(u, 11.5, 12.1) * (1 - seg(u, 13.6, 14)), turn = ease(seg(u, 12.3, 13.8)), mt = ease(seg(u, 14, 16.2)), ra = seg(u, 12.2, 12.6) * (1 - seg(u, 16.3, 17.5));
      if (ca > .01) { var e0 = nephPt(NP.at(uc, -17)), e1 = nephPt(NP.at(uc, 17)); c.save(); c.globalAlpha *= ca; c.lineCap = 'round';
        [['rgba(14,29,46,.85)', 5.5], ['#FFE3A8', 3]].forEach(function (s2) { c.strokeStyle = s2[0]; c.lineWidth = s2[1]; c.beginPath(); c.moveTo(e0[0], e0[1]); c.lineTo(e1[0], e1[1]); c.stroke(); }); c.restore();
        c.save(); c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; var cw2 = c.measureText('cut across here').width + fs * .8; c.restore();
        A.callTag(c, 'cut across here', Math.min(e0[0], e1[0]) - cw2 / 2 - 10, d0[1] - fs * 2.2, Math.min(e0[0], e1[0]), d0[1], ca); }
      var tp = [lerp(d0[0], t1[0], mt), lerp(d0[1], t1[1], mt)], rx = lerp(dr, tr, mt);
      dashLink(c, d0, tp, seg(u, 14, 14.5) * (1 - seg(u, 19.6, 20.4)));
      A.crossRing(c, tp[0], tp[1], rx, rx * lerp(.12, 1, turn), lerp(ang, 0, turn), .95 * ra);
    }
    function nephStage(c, e2) {
      var N = LAY.neph, a = seg(e2, .72, .95), am = seg(e2, .85, 1), wN = NP.W * N.s, hN = NP.H * N.s;
      if (a > .01) {
        var g = 1, gp = nephPt([NP.G.cx, NP.G.cy]), cxm = gp[0], cym = gp[1];   /* it stands where the bent tube has come to */
        c.save(); c.globalAlpha *= a; c.translate(cxm, cym); c.scale(g, g); c.translate(-cxm, -cym);
        D.rr(c, N.x, N.y, wN, hN, 12); c.clip(); c.translate(N.x, N.y); c.scale(N.s, N.s);
        NP.ground(c, 0, NP.W, .35, false); NP.body(c, {});
        /* the two words by the dashed line, 9.6 px on any screen (the drawing is small here: the ground's own words, capped for station
           6's larger picture, would be too small on a phone) */
        var pu = (c.getTransform ? Math.abs(c.getTransform().a) : 1) / (global.devicePixelRatio || 1), fw = Math.max(12, 9.6 / (pu || 1));
        c.fillStyle = '#CBD5E1'; c.font = '600 ' + fw.toFixed(1) + 'px Inter, sans-serif'; c.textAlign = 'left';
        c.textBaseline = 'alphabetic'; c.fillText('cortex', 14, NP.BY - 8); c.textBaseline = 'top'; c.fillText('medulla', 14, NP.BY + 8);
        c.restore();
      }
      /* "the nephron is everything" (Daniel): the whole drawing outlined, from the glomerulus to the collecting duct, and named */
      var ao = seg(e2, .9, 1);
      if (ao > .01) {
        c.save(); c.globalAlpha *= ao; c.strokeStyle = 'rgba(245,166,35,.95)'; c.lineWidth = 2; c.setLineDash([7, 5]); D.rr(c, N.x - 3, N.y - 3, wN + 6, hN + 6, 14); c.stroke(); c.setLineDash([]); c.restore();
        /* its name in the medulla's empty lower left, its words starting at the outline, clear of the names' lines */
        c.save(); c.font = '600 ' + A.wayFs(c).toFixed(1) + 'px Inter, sans-serif'; var tw = c.measureText('one nephron: all inside the line').width + A.wayFs(c) * .8; c.restore();
        A.callTag(c, 'one nephron: all inside the line', N.x + 8 + tw / 2, N.y + hN - 16, N.x + 2, N.y + hN - 2, ao, '#FFE3A8');
      }
      if (am > .01) {
        c.save(); c.globalAlpha *= am; mic(c, 'cortex'); mic(c, 'medulla');
        c.strokeStyle = 'rgba(226,232,240,.4)'; c.lineWidth = 1; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(N.x + wN, LAY.by); c.lineTo(LAY.micC.x + LAY.micC.w, LAY.by); c.stroke(); c.setLineDash([]);
        c.restore();
      }
    }
    var scene = {
      W: W, H: H,
      /* how long its own motion runs after a press: the move (3.6 s), the hold (10.4 s), the move into the nephron (4.2 s), then one
         round of the micrographs (CYC); tools/motion-quality.mjs watches all of it */
      motionSecs: 3.6 + 10.4 + 4.2 + 22 + 1,
      tick: function (dt) {
        t2 = zk >= 2 && ZT === 2 ? t2 + dt : 0; endHold = Math.max(0, endHold - dt / .4); buttonsNow();
        if (zk === ZT) return;
        if (ZT > zk) {
          if (zk < 1) zk = Math.min(1, zk + dt / ZDUR);
          else if (hold < HOLD) { var h0 = hold; hold += dt; if (V && [PH1[0], PH1[1], PH2[0], PH2[1]].some(function (b) { return (h0 < b) !== (hold < b); })) V.names(); }   /* at the lobe: its names, then one nephron lit and its parts named */
          else zk = Math.min(ZT, zk + dt / ZDUR2);
        } else { zk = zk > 1 ? Math.max(1, zk - dt / 1.2) : Math.max(ZT, zk - dt / ZDUR); if (zk <= 1) hold = 0; }
        if (zk === ZT && V) V.names();
      },
      fit: function (a) { W = a ? Math.max(480, Math.round(H * a)) : 600; scene.W = W; },
      /* at rest, room on the right for the pelvis's name, beside the renal vessels; at the lobe, room for its names on both sides */
      margins: function () { return zk >= 2 ? [24, 24] : zk >= 1 ? [124, 124] : [46, 72]; },
      draw: function (c) {
        layout();
        var k = camNow(), e = k.e, Q = LAY.photo, R = LAY.art, U = LAY.full, g = ease(seg(e, 0, .3)), e2 = Math.max(0, zk - 1);   /* e2 on a steady clock: each fade below takes its own share of it, so nothing goes in one frame (tools/motion-quality.mjs) */
        sc(c, W, H, '#16283A', '#0E1D2E', function () {
          /* the photograph fades as the move begins (a fade, never a sweep: tools/motion-quality.mjs) */
          var pa = 1 - seg(e, 0, .2);
          if (pa > .01) {
            c.save(); c.globalAlpha *= pa; D.rr(c, Q.x, Q.y, Q.w, Q.h, 10); c.clip(); c.fillStyle = '#FFFFFF'; c.fillRect(Q.x, Q.y, Q.w, Q.h);
            if (img.ok) c.drawImage(img, Q.ox, Q.oy, 700 * Q.s, 980 * Q.s);
            c.restore();
          }
          /* the drawing's card widens to the whole picture as the drawing moves into its lobe */
          /* past the lobe (Daniel, 9 Dec 2026: "it's showing yellow tubes, and then suddenly you show the nephron ... it should be very
             clear that the nephron is everything"): the camera goes on into the lit nephron (3 times larger) while the others fade; then
             that nephron's own tube BENDS, point by point, into the tube of the lab's nephron, its glomerulus into the glomerulus, its
             collecting duct into the duct; only then does the drawing's detail come in over it, and the micrographs */
          var ez = ease(seg(e2, 0, .42)), cx0 = lerp(R.x, U.x, g), cw = lerp(R.w, U.w, g), ca = 1 - seg(e2, .28, .55);
          var zf = Math.pow(3, ez), n = Lb.neph[Lb.trace], pc = k.lobePt(n.gx, n.gy), dc = nephPt([NP.G.cx, NP.G.cy]), mv = [lerp(pc[0], dc[0], ez), lerp(pc[1], dc[1], ez)];
          function zoom(p) { return [(p[0] - pc[0]) * zf + mv[0], (p[1] - pc[1]) * zf + mv[1]]; }
          if (ca > .01) {
            c.save(); c.globalAlpha *= ca; D.rr(c, cx0, R.y, cw, R.h, 10); c.clip(); c.fillStyle = '#FFFFFF'; c.fillRect(cx0, R.y, cw, R.h);
            if (e2 > 0) { c.translate(mv[0], mv[1]); c.scale(zf, zf); c.translate(-pc[0], -pc[1]); }
            X.scene(c, k, zk >= 1 ? { hi: Lb.trace, dim: zk > 1 ? 1 : .85 * seg(hold, LIT[0], LIT[1]) } : { light: zk === 0 ? cur : null });
            c.restore();
          }
          /* while the lobe holds: a scale bar, 5 mm, for a drawing in which every part has its real size */
          X.scaleBar(c, k, zk >= 1 ? seg(hold, .3, .9) * (1 - seg(e2, 0, .08)) : 0, A.wayFs(c));
          if (e2 > .28 && e2 < .97) morph(c, k, n, zoom, ease(seg(e2, .38, .8)), (1 - seg(e2, .82, .96)) * seg(e2, .28, .4));
          if (e2 > 0) nephStage(c, e2);
          if (zk >= 2) micAnim(c);
        });
      },
      labels: function () {
        var L = [];
        layout();
        var k = camNow();
        function at(id, text, p, side) { L.push({ id: id, text: text, x: p[0], y: p[1], side: side }); }
        /* while the lobe holds, its parts are named, on the nephron that is lit (Daniel, 9 Dec 2026: "There are no labels") */
        var ph1 = hold >= PH1[0] && hold < PH1[1], ph2 = hold >= PH2[0] && hold < PH2[1];
        if (zk === 1 && ZT === 2 && (ph1 || ph2)) {
          var nl = Lb.neph[Lb.trace], lp = k.lobePt;
          at('lc', 'cortex', lp(Lb.H0 + 6, -30), 'L'); at('lm', 'medulla', lp(Lb.H0 * .42, Lb.DP * .55), 'L');
          if (ph1) {
            /* the lobe as it is: the glomeruli, one for each nephron, and how many a kidney has (Daniel: "state that there are millions
               of those and not just the few") */
            var gt = Lb.neph.reduce(function (b, m) { return Math.abs(m.gx + Lb.H0 * .3) < 12 && (!b || m.gy < b.gy) ? m : b; }, null);
            at('l1', 'glomeruli: one for each nephron', lp(gt.gx, gt.gy - Lb.WID.corp / 2), 'T');
            var rm = Lb.rays.reduce(function (b, r) { return Math.abs(r + Lb.H0 * .5) < Math.abs(b + Lb.H0 * .5) ? r : b; }, Lb.rays[0]);
            at('l2', 'nephrons: about a million in each kidney', lp(Lb.cx(rm, Lb.DP * .3), Lb.DP * .3), 'R');
          } else {
            var dp = Lb.ductPt(nl.ray, Lb.DP * .62);
            at('lg', 'glomerulus', lp(nl.gx, nl.gy - Lb.WID.corp / 2), 'T');
            at('ll', 'loop of Henle', lp(Lb.cx(nl.loopX, nl.depth + .4), nl.depth + .4), 'R');
            at('ld', 'collecting duct', lp(dp[0], dp[1]), 'R');
          }
          return L;
        }
        if (zk !== ZT) return L;   /* no other names while it moves: they come when it stops */
        if (zk >= 2) {
          /* the same part named in the drawing and in the micrograph: the glomerulus in the cortex; in the medulla, the loop and
             the collecting duct in the drawing, the tubules and ducts cut across in the micrograph */
          at('ng', 'glomerulus', nephPt([NP.G.cx, NP.G.cy - NP.G.R * .25]), 'T');
          /* the convoluted tubules too: the department's questions ask for them (Daniel, 6 and 9 Dec 2026) */
          at('np', 'proximal convoluted tubule', nephPt(NP.at(NP.TUBE.near([296, 66]), 0)), 'T');
          at('nt', 'distal convoluted tubule', nephPt(NP.at(NP.TUBE.near([455, 154]), 0)), 'T');
          at('mg', 'glomerulus', micPt('cortex', MIC.cortex.ring[0]), 'T');
          /* the real glomerulus's capsule and the space inside it (Daniel, 9 Dec 2026: "label the space and the Bowman capsule that
             surrounds the glomerulus"), named like every other part, so no name covers another: the space on its left, the
             capsule's wall on its right, the glomerulus between */
          at('ms', 'space in the\u00A0capsule', micPt('cortex', MIC.cortex.space), 'T');   /* "the capsule" kept together: two lines, as "Bowman’s capsule"; three reached the panel's edge */
          at('mc', 'Bowman’s capsule', micPt('cortex', MIC.cortex.caps), 'T');
          var lb = NP.TUBE.at(NP.U.bend), du = NP.TUBE.at(.96);
          at('nl', 'loop of Henle', nephPt([lb[0], lb[1]]), 'B');
          at('nd', 'collecting duct', nephPt([du[0], du[1]]), 'B');
          at('mt', 'tubules, cut across', micPt('medulla', MIC.medulla.ring[0]), 'B');
          return L;
        }
        var Q = LAY.photo;
        function onPhoto(id, text, part, side) { var p = PH[part]; at(id, text, [Q.ox + p[0] * 700 * Q.s, Q.oy + p[1] * 980 * Q.s], side); }
        function onArt(id, text, q, side) { at(id, text, k.pt(q), side); }
        var P1 = X.pyr[1];
        if (!cur || cur === 'cortex') { onPhoto('pc', 'cortex', 'cortex', 'T'); onArt('dc', 'cortex', X.spot.cortex, 'T'); }
        if (!cur || cur === 'medulla') { onPhoto('pm', 'medulla', 'medulla', 'B'); onArt('dm', 'medulla', P1.glob(0, P1.depth * .42), 'B'); }
        if (!cur || cur === 'pelvis') { onPhoto('pp', 'pelvis', 'pelvis', 'T'); onArt('dp', 'pelvis', X.spot.pelvisSide, 'R'); }
        return L;
      }
    };
    var V = RV({ scene: scene, fill: true, aria: 'A lamb’s kidney cut lengthways, beside a drawing of a kidney cut the same way and at the same size: the cortex, the medulla in eight pyramids, the pelvis and the ureter. Nephrons: the drawing moves into one part of it, from the surface to the pelvis, and shows its nephrons, every part at its real size, with a scale bar of 5 mm: a few hundred glomeruli, tiny dots in the cortex, and the thin loops of the tubules and the collecting ducts in the medulla. A kidney has about a million nephrons. One nephron is lit, and the drawing moves into it: one nephron, its glomerulus in the cortex and its loop of Henle and collecting duct in the medulla, beside a micrograph of each region: round glomeruli among the tubules in the cortex, the first one’s Bowman’s capsule and the space in it named; in the medulla, no glomeruli, only tubules and ducts cut across. Then, once (Show again plays it again): the drawn glomerulus, a knot of capillaries in its capsule, is laid over the real one and moves along a dashed line onto the drawing’s glomerulus; the drawing’s collecting duct is cut across, and the ring of its wall moves along a dashed line onto a tubule cut across in the medulla’s micrograph.', barLabel: 'Choose a part', liveNames: false,
      buttons: [['cortex', 'Cortex'], ['medulla', 'Medulla'], ['pelvis', 'Pelvis'], ['nephrons', 'Nephrons']],
      onButton: function (id) { cur = id; ctx.pick(id, { stay: true }); sync(); } });
    /* Pause and Show again, together at the row's end, one look (Daniel, 9 Dec 2026: "have the show again next to the pause, so
       similar size and similar to the pause, not to the nephron and pelvis and medulla ones"; "what can I pause? ... That button
       doesn't make any sense now"): Pause stands only while something moves (the move, the hold, the micrographs' round) or while
       it is pressed; Show again stands beside the micrographs, after Pause, and takes Pause's place when the round is over. It
       plays the round from its start */
    var BAR = V.el.querySelector('.memv__bar'), PZ = BAR && BAR.querySelector('.memv__pause'), AG = document.createElement('button');
    AG.type = 'button'; AG.className = (PZ ? PZ.className : 'memv__btn memv__btn--act').replace('memv__pause', 'memv__again');
    AG.innerHTML = '<span aria-hidden="true">↺</span> Show again'; AG.setAttribute('aria-label', 'Show again how the micrographs match the drawing'); AG.hidden = true;
    AG.addEventListener('click', function () { if (zk >= 2) { endHold = 1; t2 = 0; } });
    if (BAR) BAR.insertBefore(AG, PZ ? PZ.nextSibling : null);
    var btnNow = '';
    function moving() { return zk !== ZT || (zk >= 2 && t2 < CYC); }
    function buttonsNow() {
      if (!AG) return;
      var still = V.isStill() || global.__rsFreeze, pzOn = PZ && PZ.getAttribute('aria-pressed') === 'true';
      var k = (!still && (moving() || pzOn) ? 'p' : '') + (!still && cur === 'nephrons' && zk >= 2 ? 'a' : '');
      if (k === btnNow) return; btnNow = k;
      if (PZ) PZ.hidden = k.indexOf('p') < 0; AG.hidden = k.indexOf('a') < 0;
    }
    function sync() {
      ZT = cur === 'nephrons' ? 2 : 0; if (ZT && X.prepare) X.prepare();   /* the lobe's many nephrons drawn once, at the press, before anything moves */
      if (V.isStill() || global.__rsFreeze) { zk = ZT; hold = ZT ? HOLD : 0; }
      pressAll(V, ['cortex', 'medulla', 'pelvis', 'nephrons'], cur); V.names(); V.paint(); buttonsNow();
    }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'A real lamb’s kidney cut lengthways, and a drawing of a kidney cut the same way',
      credit: 'Photograph: Jurfeld, Kidney of lamb 6, Wikimedia Commons, CC BY 4.0, cropped. Drawing: drawn for this lab, a human kidney (eight pyramids) in the outline of the photograph, after OpenStax Anatomy and Physiology 2e, Fig. 25.8 (CC BY 4.0). A kidney has about a million nephrons: the few hundred of one thin slice are drawn, every part at its real size. Micrographs: Jpogi, Kidney-Cortex and Kidney-medulla, Wikimedia Commons, public domain, cropped.',
      focus: function (part) { cur = part || null; sync(); } };
  });

  /* ======================================================================= 5. The nephron */
  /* Since 6 Dec 2026 the picture is the lab's ONE nephron (js/ex-art.js `nephron`), the same drawing as the station's first animation,
     not Servier's (Daniel: "invest more time to make sure that the nephron drawing is good"; its vessels were red in places and pale
     pink in others). A button lights its own part and names it */
  Views.add('nephron', function (spec, ctx) {
    var NP = A.nephron(), U = NP.U, W = 600, H = 560, t = 0, cur = null, L0 = { x: 0, y: 0, s: 1 };
    var TUBE_PART = { pct: [0, U.pct1], loop: [U.pct1, U.lh1], dct: [U.lh1, U.dct1], duct: [U.cd0 - .02, 1] };
    function lay() { var s = Math.min((W - 16) / NP.W, (H - 104) / NP.H); L0 = { s: s, x: (W - NP.W * s) / 2, y: (H - NP.H * s) / 2 }; }
    /* an arrow in the drawing's units, amber over a dark edge: what crosses, and which way */
    function arrow(c, a, b, w) {
      var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, hl = Math.min(7, l * .45), hw2 = hl * .62;
      var tip = b, base = [b[0] - ux * hl, b[1] - uy * hl];
      [['rgba(14,29,46,.9)', w + 2.6], ['#FFC94D', w]].forEach(function (s2, k) {
        c.strokeStyle = s2[0]; c.lineWidth = s2[1]; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(base[0], base[1]); c.stroke();
        c.beginPath(); c.moveTo(tip[0] + ux * (k ? 0 : 1.6), tip[1] + uy * (k ? 0 : 1.6)); c.lineTo(base[0] - uy * (hw2 + (k ? 0 : 1.4)), base[1] + ux * (hw2 + (k ? 0 : 1.4))); c.lineTo(base[0] + uy * (hw2 + (k ? 0 : 1.4)), base[1] - ux * (hw2 + (k ? 0 : 1.4))); c.closePath(); c.fillStyle = s2[0]; c.fill(); });
    }
    /* ultrafiltration: out of the glomerulus's capillaries, into the space inside the Bowman's capsule (never towards its opening) */
    function ultraArrows(c) { var G = NP.G; [100, 150, 200, 250, 300].forEach(function (d) { var r = d * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
      arrow(c, [G.cx + co * 17, G.cy + si * 17], [G.cx + co * (G.R - 4), G.cy + si * (G.R - 4)], 2.4); }); }
    /* selective reabsorption: from the filtrate, across the wall, into the blood in the capillary beside the tubule; in the proximal
       convoluted tubule most of all (three arrows), then a little in the loop and the distal convoluted tubule, and water from the
       collecting duct into the vessel beside it. some: only the proximal tubule's, for the two stages */
    function reabArrows(c, some) {
      var us = some ? [.05, .1, .15] : [.05, .1, .15, U.medA + .03, (U.dct0 + U.dct1) / 2];
      us.forEach(function (u) { arrow(c, NP.at(u, 0), NP.at(u, NP.coff(u) + 1), 2.2); });
      if (!some) { var d0 = NP.at(.9, 0), vr = NP.VR.at(NP.VR.near(d0)); arrow(c, d0, [vr[0], vr[1]], 2.2); }
    }
    var scene = {
      W: W, H: H, tick: function (dt) { t += dt; },
      fit: function (a) { W = a ? Math.max(520, Math.round(H * a)) : 600; scene.W = W; },
      draw: function (c) {
        sc(c, W, H, '#16283A', '#0E1D2E', function () {
          lay();
          c.save(); D.rr(c, L0.x, L0.y, NP.W * L0.s, NP.H * L0.s, 12); c.clip(); c.translate(L0.x, L0.y); c.scale(L0.s, L0.s);
          NP.ground(c, 0, NP.W, .35); NP.body(c, {});
          /* the part pressed stays clear and the rest is veiled; a card that names several parts lights them all (Daniel, 9 Dec 2026:
             "whatever is mentioned on the right should be labeled on the left. It should match"), with arrows where something crosses */
          var G = NP.G, WHOLE = [{ pts: NP.TUBE.pts, w: 16 }, { circle: [G.cx, G.cy, G.R + 8] }, { pts: NP.AFF.pts, w: 11 }, { pts: NP.VEIN.pts, w: 8 }].concat(NP.NETL.map(function (ln) { return { pts: ln.pts, w: 5 }; }));
          if (cur === 'whole') {}   /* the whole nephron and its vessels: nothing veiled, every part named */
          else if (cur === 'stages') NP.spot(c, [{ circle: [G.cx, G.cy, G.R + 8] }, { pts: NP.TUBE.pts, w: 16 }].concat(NP.NETL.map(function (ln) { return { pts: ln.pts, w: 5 }; })));
          else if (cur === 'ultra') NP.spot(c, [{ circle: [G.cx, G.cy, G.R + 8] }, { pts: NP.AFF.pts, w: 11 }]);
          else if (cur === 'reab') NP.spot(c, [{ pts: NP.TUBE.pts, w: 16 }, { pts: NP.VEIN.pts, w: 8 }].concat(NP.NETL.map(function (ln) { return { pts: ln.pts, w: 5 }; })));
          else if (cur === 'urine') NP.spot(c, [{ pts: NP.TUBE.part(U.cd0 - .02, 1).pts, w: 16 }]);
          else if (cur === 'glom') NP.spot(c, [{ circle: [NP.G.cx - 3, NP.G.cy, 31] }]);
          else if (cur === 'capsule') NP.spot(c, [{ pts: NP.CAPS.pts, w: 7 }]);
          else if (cur === 'vessels') NP.spot(c, [{ pts: NP.AFF.pts, w: 11 }, { pts: NP.VEIN.pts, w: 8 }].concat(NP.NETL.map(function (ln) { return { pts: ln.pts, w: 5 }; })).concat(NP.KNOT.map(function (ln) { return { pts: ln.pts, w: 5.5 }; })));
          else if (TUBE_PART[cur]) NP.spot(c, [{ pts: NP.TUBE.part(TUBE_PART[cur][0], TUBE_PART[cur][1]).pts, w: cur === 'loop' ? 12.5 : 16 }]);
          if (cur === 'stages' || cur === 'ultra') ultraArrows(c);
          if (cur === 'stages' || cur === 'reab') reabArrows(c, cur === 'stages');
          c.restore();
        });
      },
      labels: function () {
        var L = [];
        function lab(id, text, x, y, side) { L.push({ id: id, text: text, x: L0.x + x * L0.s, y: L0.y + y * L0.s, side: side }); }
        var bend = NP.at(U.bend, 0), G = NP.G, both = cur === 'whole' || cur === 'stages' || cur === 'ultra';
        if (!cur || cur === 'glom' || both) lab('g', 'glomerulus', 71, 96, 'T');
        if (!cur || cur === 'capsule' || both) lab('c', 'Bowman’s capsule', 124, 85, 'T');
        if (!cur || cur === 'pct' || cur === 'reab') lab('p', cur === 'reab' ? 'proximal convoluted tubule: most of it' : 'proximal convoluted tubule', 296, 66, 'T');
        if (cur === 'whole') lab('t', 'tubule', 296, 66, 'T');
        if (!cur || cur === 'loop' || cur === 'reab') lab('l', 'loop of Henle', bend[0], bend[1], 'B');
        if (!cur || cur === 'dct' || cur === 'reab') lab('dc', 'distal convoluted tubule', 455, 154, 'T');
        if (!cur || cur === 'duct' || cur === 'reab') lab('d', 'collecting duct', 536, 446, 'B');
        /* the two processes, named on their arrows; and what is left */
        if (cur === 'stages' || cur === 'ultra') lab('u', 'ultrafiltration', G.cx + 8, G.cy + G.R - 6, 'B');
        if (cur === 'stages') { var rq = NP.at(.1, NP.coff(.1) * .55); lab('sr', 'selective reabsorption', rq[0], rq[1], 'B'); lab('f', 'filtrate', 296, 66, 'T'); }
        if (cur === 'stages') lab('ur', 'urine', 536, 470, 'B');
        if (cur === 'urine') lab('ur', 'urine: to the ureter', 536, 470, 'B');
        if (cur === 'urine') lab('d', 'collecting duct', 536, 300, 'T');
        if (cur === 'reab') lab('k', 'blood capillaries', 240, 172, 'B');
        /* each vessel named where a line reaches it and crosses nothing: the arteriole from above, the capillaries under the first
           bend of the tubule from below, the vein on the side away from the picture's i: it runs up the picture's right edge, and the i
           stands at the foot of a picture whose names lie on it (a laptop) but at its top corner when the names stand in bands (a phone;
           css/excretion.css .pinfo). Named from below on a laptop the i covered the name; from above on a phone it covered the pin */
        if (cur === 'vessels' || cur === 'whole') { lab('a', 'from the renal artery', 30, 60, 'T'); lab('k', 'blood capillaries', 240, 172, 'B'); var up = V && V.el.classList.contains('is-inpic'), vq = NP.VEIN.at(NP.VEIN.near([NP.NET.VX, up ? 62 : 226])); lab('v', 'to the renal vein', vq[0], vq[1], up ? 'T' : 'B'); }
        return L;
      }
    };
    var V = RV({ scene: scene, fill: true, noPause: true, aria: 'One nephron with its blood vessels; each card lights and names the parts it names, with arrows where something crosses: ultrafiltration out of the glomerulus into the Bowman’s capsule, selective reabsorption from the tubule into the blood. The glomerulus in the Bowman’s capsule, the proximal convoluted tubule, the loop of Henle, the distal convoluted tubule, the collecting duct, and the capillaries round them.', barLabel: 'Choose a part', liveNames: false,
      buttons: [['glom', 'Glomerulus'], ['capsule', 'Capsule'], ['pct', 'Proximal tubule'], ['loop', 'Loop of Henle'], ['dct', 'Distal tubule'], ['duct', 'Collecting duct'], ['vessels', 'Blood vessels']],
      onButton: function (id) { cur = id; ctx.pick(id, { stay: true }); sync(); } });
    function sync() { pressAll(V, ['glom', 'capsule', 'pct', 'loop', 'dct', 'duct', 'vessels'], cur); V.names(); V.paint(); }
    return { el: V.el, tight: V.fig, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'One nephron and its blood vessels',
      credit: 'Drawn for this lab, after the nephron of Servier Medical Art (CC BY 4.0). A real nephron is about 3 cm long, and a kidney has about a million.',
      focus: function (part) { cur = part || null; sync(); } };
  });

  /* ======================================================================= 6. Plasma, filtrate and urine: equal volumes */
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

  /* ======================================================================= 7. Dialysis */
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
