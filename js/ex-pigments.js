/* ============================================================
   ex-pigments.js — the pop-up "Why is urine yellow, and why are faeces brown?" (Daniel, 9 Dec 2026: "a link that basically
   makes a pop-up window appear, and you tell the story about actually how hemoglobin breaks ... the colors of the poo and the
   pee ... out of curiosity"; his draft approved the same day). Beyond 0610 and the IB guide, so it wears the extension's violet.

   ExPigments.open(step)   opens it (a sentence's `pop: 'pigments'` in the master: js/app.js draws the link)
   Six steps, each played once and then held (Pause while it moves, Show again after; Next waits, pulsing): an old red blood cell
   engulfed in the spleen; haem opened atom by atom (iron kept, carbon monoxide out), green biliverdin, yellow bilirubin; the liver
   joins glucuronic acid and puts it into bile; bacteria make urobilinogen and brown stercobilin; some urobilinogen reaches the
   urine as yellow urobilin; what other colours can mean. One picture: the lab's real body (js/ex-art.js; its spleen, gall bladder
   and duodenum rendered by tools/body_layers.mjs), a close-up, and a map of the colours that fills in step by step.
   A wide window puts the three side by side; a narrow one (a phone) stacks them, each at its full size.
   Sources (on the pop-up): StatPearls, Physiology, Bilirubin; Hall and others, Nature Microbiology (2024), the bacterial
   bilirubin reductase; MedlinePlus, black or tarry and pale or clay-coloured stools; MedlinePlus, 2 million red cells a second.
   ============================================================ */
(function (global) {
  'use strict';
  var D = global.ExDraw, A = global.ExArt, P = global.ExParts, TAU = Math.PI * 2;
  var lerp = D.lerp, clamp = D.clamp, ease = D.ease, seg = D.seg;
  var CW = 700, CH = 560, WIDE = true;
  var WIN = { x0: 262, y0: 425, w: 350, h: 650 };
  var B = A.Body(WIN, 340, CH);
  var PAN = { x: 356, y: 12, w: 332, h: 300 }, FLOW = { x: 356, y: 324, w: 332, h: 224 };
  /* wide: the body, and beside it the close-up over the map; narrow: the three stacked, so nothing is drawn smaller than it is here */
  function layout(wide) {
    WIDE = wide; CW = wide ? 700 : 344; CH = wide ? 560 : 1118;
    PAN = wide ? { x: 356, y: 12, w: 332, h: 300 } : { x: 6, y: 572, w: 332, h: 300 };
    FLOW = wide ? { x: 356, y: 324, w: 332, h: 224 } : { x: 6, y: 884, w: 332, h: 224 };
  }
  /* one colour for each pigment, its true colour */
  var COL = { haem: '#D23B33', bv: '#3FA45B', br: '#F5B82E', ubg: null, sb: '#8A5526', ub: '#F5D63C' };
  var GA = '#5FC7B4', GAE = '#0F5E52';           /* glucuronic acid: a teal ring, never glucose's amber */
  var DUR = [10.4, 11.6, 12, 11, 11, 7.6];

  /* ------------------------------------------------------------------ small helpers */
  function pathOf(pts) { return pts.map(function (p) { return B.to(p); }); }
  function poly(pts) {
    var L = [0]; for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var T = L[L.length - 1];
    return { at: function (u) { var w = clamp(u) * T; for (var j = 1; j < pts.length; j++) if (w <= L[j]) { var q = (w - L[j - 1]) / (L[j] - L[j - 1] || 1); return [lerp(pts[j - 1][0], pts[j][0], q), lerp(pts[j - 1][1], pts[j][1], q)]; } return pts[pts.length - 1]; }, len: T };
  }
  function routeOf(R, uEnd) { var n = 60, pts = []; for (var i = 0; i <= n; i++) pts.push(R.at(i / n * (uEnd == null ? 1 : uEnd))); return pts; }
  function font(c, px, w) { c.font = (w || 600) + ' ' + px + 'px Inter, system-ui, sans-serif'; }
  /* a name in a dark chip, joined to its part by ONE level line that ends on the part (no dot) */
  function tag(c, text, x, y, px, a, align, ink) {
    if (a <= .01) return;
    c.save(); c.globalAlpha *= a; font(c, 12.5);
    var w = c.measureText(text).width + 12, h = 20, bx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, by = y - h / 2;
    if (px != null) {
      var ex = px < bx ? bx : bx + w;
      c.strokeStyle = 'rgba(255,243,196,.92)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(ex, y); c.lineTo(px, y); c.stroke();
    }
    c.fillStyle = 'rgba(8,16,26,.9)'; D.rr(c, bx, by, w, h, 5); c.fill();
    if (global.__pigBoxes && a > .5) global.__pigBoxes.push({ text: text, box: [bx, by, w, h], reg: REG });   /* for tools/pigments-check.mjs */
    c.fillStyle = ink || '#F2F6FA'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, bx + 6, y + .5);
    c.restore();
    return [bx, by, w, h];
  }
  /* an upright line from a name in a band above or below, ending on the part */
  function tagUp(c, text, x, y, py, a, ink) {
    if (a <= .01) return;
    c.save(); c.globalAlpha *= a; c.strokeStyle = 'rgba(255,243,196,.92)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y + (py > y ? 10 : -10)); c.lineTo(x, py); c.stroke(); c.restore();
    tag(c, text, x, y, null, a, 'center', ink);
  }

  /* ------------------------------------------------------------------ the pigment molecule (side groups and double bonds not drawn)
     st: { open 0..1, co 0..1 (the carbon leaving as carbon monoxide), fe 0..1 (the iron leaving), o 0..1 (an oxygen on each new end),
           h 0..1 (two hydrogens on the middle bridge), col: fill, glu 0..1 (two glucuronic acids), letters: bool, mark 0..1 (the carbon that leaves) } */
  function ringPts(cx, cy, th, d, rp) {
    var rc = [cx + Math.cos(th) * d, cy + Math.sin(th) * d], p = [];
    for (var k = 0; k < 5; k++) { var a = th + Math.PI + k * TAU / 5; p.push([rc[0] + Math.cos(a) * rp, rc[1] + Math.sin(a) * rp]); }
    return { c: rc, p: p };
  }
  function rot(p, o, an) { var cs = Math.cos(an), sn = Math.sin(an), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * cs - y * sn, o[1] + x * sn + y * cs]; }
  function bridgeAt(cx, cy, p, q, push) { var m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], dx = m[0] - cx, dy = m[1] - cy, L = Math.hypot(dx, dy) || 1; return [m[0] + dx / L * push, m[1] + dy / L * push]; }
  function hexAt(c, x, y, r, a) {
    c.save(); c.globalAlpha *= a; c.beginPath();
    for (var i = 0; i < 6; i++) { var t = i * TAU / 6 + Math.PI / 6; c[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(t), y + r * Math.sin(t)); }
    c.closePath(); c.fillStyle = 'rgba(95,199,180,.35)'; c.fill(); c.lineWidth = Math.max(1, r * .28); c.strokeStyle = GAE; c.stroke(); c.lineWidth = Math.max(.7, r * .16); c.strokeStyle = GA; c.stroke();
    c.restore();
  }
  function atom(c, x, y, r, fill, edge, letter, ink) {
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); c.lineWidth = Math.max(.8, r * .14); c.strokeStyle = edge; c.stroke();
    if (letter && r > 5) { font(c, Math.round(r * 1.15), 700); c.fillStyle = ink || '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(letter, x, y + .5); }
  }
  function mol(c, cx, cy, R, st, a) {
    if (a <= .01) return null;
    var d = R * .6, rp = R * .25, phi = (st.open || 0) * .5;
    var rA = ringPts(cx, cy, Math.PI, d, rp), rB = ringPts(cx, cy, -Math.PI / 2, d, rp), rC = ringPts(cx, cy, 0, d, rp), rD = ringPts(cx, cy, Math.PI / 2, d, rp);
    var bAlpha = bridgeAt(cx, cy, rA.p[4], rB.p[1], R * .08), bBeta = bridgeAt(cx, cy, rB.p[4], rC.p[1], R * .08),
      bGam = bridgeAt(cx, cy, rC.p[4], rD.p[1], R * .08), bDel = bridgeAt(cx, cy, rD.p[4], rA.p[1], R * .08);
    /* the ring opens at the alpha bridge: ring A turns about the delta bridge, ring B about the beta bridge */
    if (phi) {
      rA = { c: rot(rA.c, bDel, -phi), p: rA.p.map(function (q) { return rot(q, bDel, -phi); }) };
      rB = { c: rot(rB.c, bBeta, phi), p: rB.p.map(function (q) { return rot(q, bBeta, phi); }) };
    }
    var rings = [rA, rB, rC, rD], col = st.col, lw = Math.max(1, R * .035), ink = st.ink || ink;
    c.save(); c.globalAlpha *= a;
    /* its colour, as a soft glow behind it */
    if (col && st.glow !== false) {
      var g = c.createRadialGradient(cx, cy, R * .1, cx, cy, R * 1.15); g.addColorStop(0, col + '66'); g.addColorStop(1, col + '00');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 1.15, 0, TAU); c.fill();
    }
    rings.forEach(function (r) {
      c.beginPath(); r.p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath();
      c.fillStyle = col ? col + 'EE' : 'rgba(255,255,255,.04)'; c.fill(); c.lineWidth = lw; c.strokeStyle = ink;
      if (!col) c.setLineDash([R * .05, R * .04]); c.stroke(); c.setLineDash([]);
    });
    /* the bridges: one carbon each */
    c.strokeStyle = ink; c.lineWidth = lw; c.beginPath();
    [[bBeta, rB.p[4], rC.p[1]], [bGam, rC.p[4], rD.p[1]], [bDel, rD.p[4], rA.p[1]]].forEach(function (b) { c.moveTo(b[1][0], b[1][1]); c.lineTo(b[0][0], b[0][1]); c.lineTo(b[2][0], b[2][1]); });
    c.stroke();
    var co = st.co != null ? st.co : (st.open ? 1 : 0);
    if (co < 1 || st.coTo) {
      var pa = st.coTo ? (co < .5 ? [lerp(bAlpha[0], st.coTo[0], ease(co * 2)), bAlpha[1]] : [st.coTo[0], lerp(bAlpha[1], st.coTo[1], ease(co * 2 - 1))]) : [lerp(bAlpha[0], cx - R * 1.6, ease(co)), lerp(bAlpha[1], cy - R * 1.25, ease(co))];
      if (co === 0) { c.beginPath(); c.moveTo(rA.p[4][0], rA.p[4][1]); c.lineTo(pa[0], pa[1]); c.lineTo(rB.p[1][0], rB.p[1][1]); c.stroke(); }
      if (st.letters) {
        var ca = st.coTo ? 1 : 1 - seg(co, .7, 1);
        c.save(); c.globalAlpha *= ca;
        if (st.mark) { c.beginPath(); c.arc(pa[0], pa[1], R * .16, 0, TAU); c.strokeStyle = 'rgba(255,214,102,' + (.95 * st.mark) + ')'; c.lineWidth = 2.2; c.stroke(); }
        atom(c, pa[0], pa[1], R * .085, '#3C4654', '#C8D0DA', 'C');
        if (co > 0) { c.save(); c.globalAlpha *= seg(co, 0, .15); atom(c, pa[0] - R * .19, pa[1], R * .085, '#E5534B', '#7A1E21', 'O'); c.restore(); }
        c.restore();
      }
    }
    for (var i = 0; i < 4; i++) {
      var bb = [bAlpha, bBeta, bGam, bDel][i];
      if (i === 0) continue;
      c.beginPath(); c.arc(bb[0], bb[1], Math.max(1.2, R * .035), 0, TAU); c.fillStyle = ink; c.fill();
    }
    /* the oxygen on each new end */
    var oa = st.o || 0;
    if (oa > .01 && st.letters !== false) {
      [[rA, 4, rA.c], [rB, 1, rB.c]].forEach(function (e) {
        var q = e[0].p[e[1]], dx = q[0] - e[2][0], dy = q[1] - e[2][1], L = Math.hypot(dx, dy), ox = q[0] + dx / L * R * .2, oy = q[1] + dy / L * R * .2;
        c.save(); c.globalAlpha *= oa; c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(ox, oy); c.stroke();
        if (st.letters) atom(c, ox, oy, R * .085, '#E5534B', '#7A1E21', 'O'); c.restore();
      });
    }
    /* two hydrogens on the middle (gamma) bridge */
    var ha = st.h || 0;
    if (ha > .01 && st.letters) {
      var dx = bGam[0] - cx, dy = bGam[1] - cy, L = Math.hypot(dx, dy);
      [[-.5], [.5]].forEach(function (s) {
        var an = Math.atan2(dy, dx) + s[0] * 1.1, hx = bGam[0] + Math.cos(an) * R * .19 + (1 - ha) * dx / L * R * .5, hy = bGam[1] + Math.sin(an) * R * .19 + (1 - ha) * dy / L * R * .5;
        c.save(); c.globalAlpha *= Math.min(1, ha * 2); c.strokeStyle = ink; c.lineWidth = lw * .8; c.beginPath(); c.moveTo(bGam[0], bGam[1]); c.lineTo(hx, hy); c.stroke();
        atom(c, hx, hy, R * .078, '#FFFFFF', '#94A6B6', 'H', '#1E2A36'); c.restore();
      });
    }
    /* nitrogen of each ring, and the iron joined to all four */
    var fe = st.fe == null ? 0 : st.fe;
    var fTo = st.feTo || [cx - R * 1.35, cy + R * 1.3], fx, fy;
    if (st.feTo) { var fp = poly([[cx, cy], [cx - R * .95, cy - R * .95], [fTo[0], cy - R * .95], fTo]).at(ease(fe)); fx = fp[0]; fy = fp[1]; }
    else { fx = lerp(cx, fTo[0], ease(fe)); fy = lerp(cy, fTo[1], ease(fe)); }
    if (fe < 1) {
      if (fe === 0) { c.save(); c.setLineDash([R * .04, R * .035]); c.strokeStyle = 'rgba(244,246,248,.75)'; c.lineWidth = lw * .8; c.beginPath(); rings.forEach(function (r) { c.moveTo(cx, cy); c.lineTo(r.p[0][0], r.p[0][1]); }); c.stroke(); c.restore(); }
    }
    rings.forEach(function (r) { var q = r.p[0]; if (st.letters) atom(c, q[0], q[1], R * .075, '#3B6FD8', '#16326F', 'N'); else { c.beginPath(); c.arc(q[0], q[1], Math.max(1.4, R * .06), 0, TAU); c.fillStyle = '#6E9BFF'; c.fill(); } });
    if (fe < 1 || st.feTo) {
      var fa = st.feTo ? 1 : 1 - seg(fe, .75, 1);
      c.save(); c.globalAlpha *= fa;
      if (st.letters) atom(c, fx, fy, R * .12, '#B0662A', '#5A2E0C', 'Fe'); else { c.beginPath(); c.arc(fx, fy, Math.max(2, R * .11), 0, TAU); c.fillStyle = '#C98A4A'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#5A2E0C'; c.stroke(); }
      c.restore();
    }
    /* two glucuronic acids, joined at the two middle rings' side chains */
    var ga = st.glu || 0;
    if (ga > .01) {
      [[rC, .9], [rD, -.9]].forEach(function (e, k) {
        var q = e[0].c, dx = q[0] - cx, dy = q[1] - cy, L = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx) + .62 * (k ? -1 : 1);
        var hx = q[0] + Math.cos(an) * R * .62, hy = q[1] + Math.sin(an) * R * .62;
        c.save(); c.globalAlpha *= ga; c.strokeStyle = ink; c.lineWidth = lw * .8; c.beginPath(); c.moveTo(q[0] + Math.cos(an) * rp * .9, q[1] + Math.sin(an) * rp * .9); c.lineTo(hx, hy); c.stroke(); c.restore();
        hexAt(c, hx, hy, R * .2, ga);
      });
    }
    c.restore();
    return { fe: [fx, fy], alpha: bAlpha, gam: bGam, rA: rA, rB: rB };
  }
  /* each pigment as its shape, wherever it is small: haem a closed ring round its iron, the others an open chain (the ring opened where
     the carbon left), in its own colour; urobilinogen, which has no colour, only its outline. glu: its two glucuronic acids */
  var OPEN = -3 * Math.PI / 4;
  function icon(c, x, y, r, kind, a, glu, ink) {
    if (a <= .01) return;
    c.save(); c.globalAlpha *= a; c.lineCap = 'round';
    var rr = r * .7, w = r * .44, a0 = kind === 'haem' ? 0 : OPEN + .62, a1 = kind === 'haem' ? TAU : OPEN - .62 + TAU;
    if (kind === 'ubg') {
      c.beginPath(); c.arc(x, y, rr, a0, a1); c.lineWidth = w; c.strokeStyle = 'rgba(255,255,255,.10)'; c.stroke();
      c.setLineDash([r * .2, r * .16]); c.lineWidth = Math.max(1, r * .1); c.strokeStyle = ink || '#FFFFFF';
      c.beginPath(); c.arc(x, y, rr + w / 2, a0, a1); c.stroke(); c.beginPath(); c.arc(x, y, rr - w / 2, a0, a1); c.stroke(); c.setLineDash([]);
    } else {
      c.beginPath(); c.arc(x, y, rr, a0, a1); c.lineWidth = w + Math.max(1.6, r * .14); c.strokeStyle = ink || 'rgba(16,10,4,.9)'; c.stroke();
      c.lineWidth = w; c.strokeStyle = COL[kind]; c.stroke();
      c.beginPath(); c.arc(x, y, rr + w * .18, a0 + .2, a0 + (a1 - a0) * .4); c.lineWidth = w * .22; c.strokeStyle = 'rgba(255,255,255,.4)'; c.stroke();
    }
    if (kind === 'haem') { c.beginPath(); c.arc(x, y, r * .27, 0, TAU); c.fillStyle = '#C98A4A'; c.fill(); c.lineWidth = Math.max(.8, r * .08); c.strokeStyle = '#5A2E0C'; c.stroke(); }
    if (glu > .01) [Math.PI * .3, Math.PI * .7].forEach(function (an) { hexAt(c, x + Math.cos(an) * r * 1.3, y + Math.sin(an) * r * 1.3, r * .36, glu); });
    c.restore();
  }
  /* the pigment at the size of a dot on the body */
  function dot(c, p, kind, a, r) {
    if (a <= .01) return; r = r || 4.4;
    c.save(); c.globalAlpha *= a; c.beginPath(); c.arc(p[0], p[1], r, 0, TAU);
    if (kind === 'ubg') { c.fillStyle = 'rgba(255,255,255,.12)'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#FFFFFF'; c.setLineDash([2.2, 1.8]); c.stroke(); c.setLineDash([]); }
    else { c.fillStyle = COL[kind]; c.fill(); c.lineWidth = 1.3; c.strokeStyle = 'rgba(20,12,4,.85)'; c.stroke(); c.beginPath(); c.arc(p[0] - r * .3, p[1] - r * .35, r * .3, 0, TAU); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); }
    c.restore();
  }

  /* ------------------------------------------------------------------ the body, and its tubes the model does not have */
  var SPLV = [[482, 650], [474, 676], [460, 700], [442, 716], [424, 727]];
  var BILE = [[358, 626], [366, 640], [370, 656], [374, 670], [374, 690], [369, 708], [363, 716]];
  var CYST = [[370, 656], [362, 662], [356, 672]];
  var LN = null;
  function tubesOnce() {
    if (LN) return LN;
    function ln(pts) { return D.line(D.smooth(pathOf(pts), 8), 2); }
    LN = { splv: [{ ln: ln(SPLV), w: function (f) { return lerp(4.2, 5.4, f) * B.k; } }],
      bile: [{ ln: ln(BILE), w: 3.4 * B.k }, { ln: ln(CYST), w: 3 * B.k }] };
    return LN;
  }
  var GUT_COL = { wall: '#3F5F2A', fill: '#8DB25E', wallW: Math.max(.7, 1.1 * B.k), shine: .3 };
  var VEIN_COL = { wall: '#263E7C', fill: '#4F74C8', wallW: Math.max(.7, 1.1 * B.k), shine: .3 };
  var PORTAL = [[424, 727], [404, 690], [386, 660], [372, 632]];
  function body(c, s, t) {
    var g = c.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, '#16304A'); g.addColorStop(1, '#0A1624');
    c.fillStyle = g; c.fillRect(0, 0, CW, CH);
    c.save(); c.beginPath(); c.rect(0, 0, 344, 560); c.clip();
    var quiet = s === 4;   /* step 5: the kidneys, behind the intestines */
    B.draw(c, [['base', 1], ['lungs', .3], ['heart', .45], ['kidneys', 1], ['ureters', .9], ['bladder', .9], ['vc', .45], ['bigart', .45], ['stomach', .55], ['spleen', 1],
      ['gut', quiet ? .22 : .85], ['colon', quiet ? .3 : .9], ['duo', quiet ? .3 : .95], ['liver', .95], ['gallbladder', 1]]);
    var L = tubesOnce();
    if (s === 4) B.tubes(c, .9, ['portal']);                    /* the veins from the intestines to the liver */
    if (s === 2) { D.vessels(c, L.splv.concat([{ ln: D.line(D.smooth(pathOf(PORTAL), 8), 2), w: 5.4 * B.k }]), VEIN_COL); }
    if (s >= 2) D.vessels(c, L.bile, GUT_COL);
    c.restore();
  }
  function glow(c, n, rgb, a, big) { if (a > .01) B.glow(c, n, rgb, a * (big ? .17 : .45)); }

  /* ------------------------------------------------------------------ the close-ups */
  /* the region a name must keep inside (the close-up, or the body's part of the picture) */
  var REG = null;
  function inPanel(c, f) { REG = [PAN.x, PAN.y, PAN.w, PAN.h]; A.panel(c, PAN, f); REG = null; }
  /* 1. a phagocyte engulfs an old red blood cell, and splits its haemoglobin */
  function cellPath(c, cx, cy, r) {
    c.beginPath();
    for (var i = 0; i <= 72; i++) { var th = i / 72 * TAU, rr = r * (1 + .07 * Math.sin(3 * th + .6) + .045 * Math.sin(5 * th + 1.9) + .03 * Math.sin(8 * th)); c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(th) * rr, cy + Math.sin(th) * rr * .92); }
    c.closePath();
  }
  function scene1(c, t) {
    var CELL = { x: PAN.x + 196, y: PAN.y + 168, r: 96 };
    inPanel(c, function () {
      D.plasma(c, PAN.x, PAN.y, PAN.w, PAN.h, ['#6E2A33', '#4A1A24']);
      var th0 = -2.45, zoom = ease(seg(t, 6.0, 7.2)), touch = CELL.r + 30;
      var dIn = lerp(lerp(190, touch, ease(seg(t, .4, 2.6))), 46, ease(seg(t, 4.7, 6.0)));
      var rx = CELL.x + Math.cos(th0) * dIn, ry = CELL.y + Math.sin(th0) * dIn * .92;
      var cover = ease(seg(t, 2.6, 4.7)), vr = 31;
      /* the camera: from the whole cell to the vacuole */
      var Z = lerp(1, 2.7, zoom), cxp = PAN.x + PAN.w * .5, cyp = PAN.y + PAN.h * .5;
      var tx = lerp(0, cxp, zoom), ty = lerp(0, cyp, zoom), zx = lerp(0, rx, zoom), zy = lerp(0, ry, zoom);
      function scr(p) { return zoom > 0 ? [tx + Z * (p[0] - zx), ty + Z * (p[1] - zy)] : p; }
      c.save();
      if (zoom > 0) { c.translate(tx, ty); c.scale(Z, Z); c.translate(-zx, -zy); }
      /* the cell: its membrane is the outline of the cell and of its arms round the red blood cell (stroke both, then fill both) */
      var ang = Math.atan2(CELL.y - ry, CELL.x - rx), half = cover * Math.PI;
      function arm() { c.beginPath(); c.arc(rx, ry, vr + 12, ang - half, ang + half); c.arc(rx, ry, vr, ang + half, ang - half, true); c.closePath(); }
      c.lineJoin = 'round';
      cellPath(c, CELL.x, CELL.y, CELL.r); c.lineWidth = 7; c.strokeStyle = '#8A94A3'; c.stroke();
      if (cover > 0) { arm(); c.stroke(); }
      cellPath(c, CELL.x, CELL.y, CELL.r); c.fillStyle = '#F4F1EA'; c.fill();
      if (cover > 0) { arm(); c.fill(); }
      /* its nucleus (one, kidney-shaped) and lysosomes */
      c.save(); c.translate(CELL.x + 36, CELL.y + 20); c.rotate(.5);
      c.beginPath(); c.ellipse(0, 0, 30, 20, 0, 0, TAU); c.fillStyle = '#7C8BA1'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#46556B'; c.stroke();
      c.beginPath(); c.ellipse(-4, -18, 11, 8, 0, 0, TAU); c.fillStyle = '#F4F1EA'; c.fill(); c.restore();
      [[-40, 46], [-58, 10], [10, -58], [52, -36], [-14, 62], [70, 52]].forEach(function (q) { c.beginPath(); c.arc(CELL.x + q[0], CELL.y + q[1], 4.2, 0, TAU); c.fillStyle = '#C9C2D6'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#7D7393'; c.stroke(); });
      /* the vacuole's membrane, once the arms have met */
      if (cover > .02) {
        var shut = seg(t, 4.5, 4.9), hv = Math.max(half, shut * Math.PI);
        if (t > 6.2) { c.beginPath(); c.arc(rx, ry, vr, 0, TAU); c.fillStyle = 'rgba(231,226,214,' + seg(t, 6.2, 6.8) + ')'; c.fill(); }
        c.beginPath(); c.arc(rx, ry, vr, ang - hv, ang + hv); c.lineWidth = 2.2; c.strokeStyle = '#8A94A3'; c.stroke();
      }
      P.rbc(c, rx, ry, 24, 1 - seg(t, 6.2, 6.9), .4);
      c.restore();
      /* inside, drawn at the screen's size: one haemoglobin molecule, four protein chains, each holding a haem group */
      var hb = seg(t, 6.6, 7.3), split = ease(seg(t, 7.8, 9.6)), q = scr([rx, ry]), k0 = Z / 2.7;
      if (hb > .01) {
        for (var k = 0; k < 4; k++) {
          var an = k * TAU / 4 + TAU / 8, ex = Math.cos(an), ey = Math.sin(an);
          var ox = q[0] + ex * lerp(28, 56, split) * k0, oy = q[1] + ey * lerp(28, 56, split) * k0;
          P.protein(c, ox, oy, 10.5 * k0, hb * (1 - seg(split, .4, .75)), 9, k + 3, an);
          for (var j = 0; j < 4; j++) {
            var aj = an + (j - 1.5) * .3, dj = lerp(34, 60 + (j % 2) * 10, split) * k0;
            P.amino(c, q[0] + Math.cos(aj) * dj, q[1] + Math.sin(aj) * dj, 5.4 * k0, hb * seg(split, .4, .75), aj, null);
          }
          var hx = q[0] + ex * lerp(28, 17, split) * k0, hy = q[1] + ey * lerp(28, 17, split) * k0;
          icon(c, hx, hy, 11 * k0, 'haem', hb);
        }
      }
      /* names (outside the camera, so they stay their size) */
      tag(c, 'phagocyte', PAN.x + PAN.w - 10, PAN.y + 270, CELL.x + 66, (1 - zoom) * seg(t, .3, 1), 'right');
      tag(c, 'old red blood cell', PAN.x + 10, PAN.y + 24, null, seg(t, .3, 1) * (1 - seg(t, 2.4, 2.9)), null, '#FFD6D2');
      tag(c, 'engulfed: phagocytosis', PAN.x + 10, PAN.y + 24, null, seg(t, 3, 3.5) * (1 - seg(t, 5.8, 6.2)));
      tag(c, 'one haemoglobin molecule', PAN.x + 10, PAN.y + 24, null, seg(t, 6.9, 7.3) * (1 - seg(t, 8.4, 8.8)), null, '#FFD6D2');
      var aa = [q[0] + Math.cos(TAU / 8 - 1.5 * .34) * 52 * k0, q[1] + Math.sin(TAU / 8 - 1.5 * .34) * 52 * k0];
      tag(c, 'amino acids: used again', PAN.x + PAN.w - 10, PAN.y + 24, null, seg(t, 9.2, 9.7), 'right', '#BFF0CC');
      tag(c, 'haem groups', PAN.x + 10, PAN.y + PAN.h - 22, null, seg(t, 9.2, 9.7), null, '#FFD6D2');
    });
  }
  /* 2. the haem group: its ring opens (iron kept, carbon monoxide out): green biliverdin, then yellow bilirubin */
  function scene2(c, t) {
    inPanel(c, function () {
      var cx = PAN.x + PAN.w * .6, cy = PAN.y + 124, R = 70;
      var open = ease(seg(t, 2.8, 4.6)), co = seg(t, 2.6, 4.6), fe = seg(t, 4.6, 6.2), oA = seg(t, 4.4, 5.2), hA = ease(seg(t, 7.4, 8.6));
      var colK = seg(t, 4.6, 6.2), colK2 = seg(t, 7.8, 9.0);
      var col = colK2 > 0 ? mix(COL.bv, COL.br, colK2) : mix(COL.haem, COL.bv, colK);
      var FE = [PAN.x + 30, PAN.y + 230], CO = [PAN.x + 36, PAN.y + 258];
      var M = mol(c, cx, cy, R, { col: col, open: open, co: co, fe: fe, o: oA, h: hA, letters: true, coTo: CO, feTo: FE, mark: seg(t, 1.4, 2) * (1 - seg(t, 2.6, 3)) }, seg(t, 0, .8));
      tag(c, 'haem group', PAN.x + PAN.w - 10, PAN.y + 22, null, seg(t, .3, .9) * (1 - seg(t, 4.6, 5.0)), 'right', '#FFD6D2');
      tag(c, 'biliverdin: green', PAN.x + PAN.w - 10, PAN.y + 22, null, seg(t, 6.0, 6.5) * (1 - seg(t, 7.8, 8.2)), 'right', '#BFF0CC');
      tag(c, 'bilirubin: yellow', PAN.x + PAN.w - 10, PAN.y + 22, null, seg(t, 9.0, 9.5), 'right', '#FFE2A8');
      if (M) tagUp(c, 'this carbon atom leaves', M.alpha[0], PAN.y + 46, M.alpha[1] - R * .17, seg(t, 1.4, 2) * (1 - seg(t, 2.6, 3)));
      tag(c, 'iron: kept, for new red blood cells', FE[0] + 22, FE[1], FE[0] + 10, seg(t, 5.8, 6.3));
      tag(c, 'carbon monoxide: breathed out', CO[0] + 16, CO[1], CO[0] + 7, seg(t, 4.4, 4.9));
      /* a bruise: the same colours, under the skin */
      var br = seg(t, 9.8, 10.6);
      if (br > .01) {
        c.save(); c.globalAlpha *= br; font(c, 12, 600); c.fillStyle = '#E6EDF5'; c.textAlign = 'left'; c.textBaseline = 'middle';
        var y = PAN.y + 286; c.fillText('a bruise:', PAN.x + 10, y);
        [['#6B2E5C', 'purple'], [COL.bv, 'green'], [COL.br, 'yellow']].forEach(function (q, i) {
          var x = PAN.x + 82 + i * 82; c.beginPath(); c.ellipse(x, y, 11, 8, 0, 0, TAU); c.fillStyle = '#E8C4A8'; c.fill();
          var g = c.createRadialGradient(x, y, 1, x, y, 10); g.addColorStop(0, q[0]); g.addColorStop(1, q[0] + '00'); c.fillStyle = g; c.fill();
          c.fillStyle = '#E6EDF5'; c.fillText(q[1], x + 15, y);
          if (i < 2) { c.fillText('\u2192', x + 15 + c.measureText(q[1]).width + 6, y); }
        });
        c.restore();
      }
      return M;
    });
  }
  function mix(a, b, k) {
    var A1 = parseInt(a.slice(1), 16), B1 = parseInt(b.slice(1), 16);
    var r = Math.round(lerp(A1 >> 16 & 255, B1 >> 16 & 255, k)), g = Math.round(lerp(A1 >> 8 & 255, B1 >> 8 & 255, k)), bl = Math.round(lerp(A1 & 255, B1 & 255, k));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1).toUpperCase();
  }
  /* 3. a liver cell joins glucuronic acid to bilirubin and puts it into the bile */
  function scene3(c, t, amb) {
    inPanel(c, function () {
      var X = PAN.x, Y = PAN.y, Wd = PAN.w, Ht = PAN.h - 34, band = .3;
      A.liverCell(c, X, Y, Wd, Ht, band, [.78, .6]);
      /* the bile canaliculus, between this cell and the next */
      var by0 = Y + Ht + 4, by1 = Y + PAN.h - 6;
      c.fillStyle = '#C9A28F'; c.fillRect(X, Y + Ht - 2, Wd, PAN.h - Ht + 2);
      c.beginPath(); D.rr(c, X - 4, by0, Wd + 8, by1 - by0, 9); c.fillStyle = '#9DB56A'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#4E6A2A'; c.stroke();
      var yb = Y + Ht * band;
      /* in the plasma: bilirubin held by a plasma protein, flowing */
      var u = seg(t, .2, 3.4), px = lerp(X + 30, X + 120, ease(u)), py = Y + 44;
      var free = ease(seg(t, 3.6, 5.0)), inCell = ease(seg(t, 5.0, 6.2));
      P.protein(c, px + 30 + free * 50, py - 4, 7, 1 - seg(t, 5, 6), 8, 4, .2);
      var mx = lerp(px, X + 150, free), my = lerp(py + 4, yb + 10, free);
      mx = lerp(mx, X + 140, inCell); my = lerp(my, Y + 150, inCell);
      var glu = ease(seg(t, 6.6, 8.0)), down = ease(seg(t, 8.4, 10.0));
      my = lerp(my, by0 + 13, down); mx = lerp(mx, X + 150, down);
      var flow = Math.max(0, t - 10) * 26;
      mx += flow;
      icon(c, mx, my, 13, 'br', 1, glu);
      /* two glucuronic acids come from the cytoplasm */
      [[X + 70, Y + 230], [X + 230, Y + 214]].forEach(function (q, k) {
        var a = 1 - seg(glu, .85, 1); if (a < .01) return;
        hexAt(c, lerp(q[0], mx + (k ? -9 : 9), glu), lerp(q[1], my + 12, glu), 5.2, a * seg(t, 5.6, 6.4));
      });
      tag(c, 'blood plasma', X + 10, Y + 18, null, seg(t, .2, .7));
      tag(c, 'plasma protein', X + Wd - 10, py - 4, px + 30 + free * 50 + 16, seg(t, .6, 1.1) * (1 - seg(t, 3.4, 3.8)), 'right');
      tag(c, 'bilirubin', X + 10, my, mx - 16, seg(t, 1, 1.5) * (1 - seg(t, 3.4, 3.8)), null, '#FFE2A8');
      tag(c, 'liver cell', X + 10, Y + 196, null, seg(t, 4.6, 5.1) * (1 - seg(t, 8, 8.4)));
      tag(c, 'glucuronic acid, made from glucose', X + 10, Y + 262, null, seg(t, 6.0, 6.5) * (1 - seg(t, 8.6, 9)), null, '#BFF0E6');
      tag(c, 'bile: to the gall bladder', X + Wd - 10, by0 - 14, null, seg(t, 9.6, 10.1), 'right', '#E3F2C0');
    });
  }
  /* 4. in the large intestine, bacteria change bilirubin into urobilinogen (no colour), and most of it into brown stercobilin */
  var BACT = [[.2, .34, .3], [.42, .22, -.5], [.58, .5, .9], [.3, .62, -.2], [.72, .28, .2], [.48, .72, 1.3], [.66, .8, .6]];
  function bacterium(c, x, y, an, a) {
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(an);
    D.rr(c, -15, -6, 30, 12, 6); var g = c.createLinearGradient(0, -6, 0, 6); g.addColorStop(0, '#9FC7B0'); g.addColorStop(1, '#5D8F78'); c.fillStyle = g; c.fill();
    c.lineWidth = 1.4; c.strokeStyle = '#1F4D3A'; c.stroke();
    c.beginPath(); c.moveTo(-8, 0); c.bezierCurveTo(-3, -3, 3, 3, 8, 0); c.lineWidth = 1; c.strokeStyle = 'rgba(31,77,58,.7)'; c.stroke();
    c.restore();
  }
  var M4 = [{ b: 0, t0: .4, end: 'sb' }, { b: 1, t0: 1.2, end: 'sb' }, { b: 3, t0: 2.0, end: 'sb' }, { b: 2, t0: 2.8, end: 'ubg' }, { b: 4, t0: 3.6, end: 'sb' }];
  function scene4(c, t, amb) {
    inPanel(c, function () {
      var X = PAN.x, Y = PAN.y, Wd = PAN.w, wallY = Y + 224;
      var g = c.createLinearGradient(0, Y, 0, wallY); g.addColorStop(0, '#3A2A1A'); g.addColorStop(1, '#2A1E12'); c.fillStyle = g; c.fillRect(X, Y, Wd, wallY - Y);
      /* the faeces, where the brown pigment collects */
      var heap = seg(t, 5, 9.5);
      c.save(); c.beginPath(); c.ellipse(X + Wd - 26, Y + 112, 70, 92, 0, 0, TAU); c.fillStyle = mix('#3A2A1A', COL.sb, .25 + heap * .65); c.fill(); c.restore();
      /* the wall: one layer of cells, and a capillary under it */
      var face = D.line([[X - 4, wallY], [X + Wd + 4, wallY]], 2);
      D.cellWall(c, face, 26, 30, { fill: '#E7B9A2', line: '#A9705A', nucleus: '#8E6CA0', edge: '#7E4B38' });
      D.plasma(c, X, wallY + 32, Wd, Y + PAN.h - wallY - 32);
      BACT.forEach(function (q, i) {
        var jx = Math.sin(amb * .9 + i * 1.7) * 3, jy = Math.cos(amb * .7 + i) * 2.5;
        bacterium(c, X + Wd * q[0] + jx, Y + 210 * q[1] + jy, q[2] + Math.sin(amb * .5 + i) * .08, 1);
      });
      M4.forEach(function (m, i) {
        var b = BACT[m.b], bx = X + Wd * b[0], by = Y + 210 * b[1] - 14;
        var u1 = ease(seg(t, m.t0, m.t0 + 1.4)), u2 = seg(t, m.t0 + 1.6, m.t0 + 2.2), u3 = ease(seg(t, m.t0 + 2.6, m.t0 + 4.2));
        var sx = X - 14, sy = Y + 40 + i * 30;
        var x = lerp(sx, bx, u1), y = lerp(sy, by, u1), kind = u2 < .5 ? 'br' : 'ubg';
        if (m.end === 'sb') {
          var ux = X + Wd - 40 + (i % 2) * 18, uy = Y + 70 + i * 18;
          x = lerp(x, ux, u3); y = lerp(y, uy, u3);
          if (seg(t, m.t0 + 3.2, m.t0 + 4.0) > .5) kind = 'sb';
        } else {
          /* the one that is absorbed: through the wall into the blood */
          x = lerp(x, X + Wd * .52, u3); y = lerp(y, wallY + 50, u3);
        }
        var glu = 1 - u2;
        icon(c, x, y, 10, kind, seg(t, m.t0, m.t0 + .3), glu);
      });
      tag(c, 'bacteria', X + 10, Y + 210 * BACT[3][1], X + Wd * BACT[3][0] - 16, seg(t, .2, .7));
      tag(c, 'urobilinogen: no colour', X + 10, Y + 196, null, seg(t, 2.4, 2.9) * (1 - seg(t, 6.6, 7)));
      tag(c, 'stercobilin: brown', X + 10, Y + 196, null, seg(t, 7, 7.5), null, '#F1C9A0');
      tag(c, 'faeces', X + Wd - 10, Y + 24, null, seg(t, 6, 6.5), 'right');
      tag(c, 'wall of the large intestine', X + 10, wallY + 13, null, seg(t, .2, .7) * .95);
      tag(c, 'blood', X + Wd - 10, wallY + 52, null, seg(t, .2, .7), 'right');
    });
  }
  /* 5. some urobilinogen reaches the urine, and changes into yellow urobilin; less water, a darker yellow (equal volumes) */
  var DOTS5 = (function () { var s = 11, r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }, out = []; for (var i = 0; i < 16; i++) out.push([r(), r()]); return out; })();
  function scene5(c, t, amb) {
    inPanel(c, function () {
      var X = PAN.x, Y = PAN.y;
      font(c, 13, 700); c.fillStyle = '#E6EDF5'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.globalAlpha = seg(t, 5.4, 6); c.fillText('the same volume of urine in each', X + PAN.w / 2, Y + PAN.h - 20); c.globalAlpha = 1;
      [[X + 92, 4, '#F8EFB8', 'more water: pale'], [X + 240, 12, '#E9B43A', 'less water: darker']].forEach(function (q, k) {
        var tx = q[0], ty = Y + 52, tw = 76, th = 170, lev = ty + 40;
        var vis = seg(t, 5.4 + k * .4, 6 + k * .4);
        if (vis < .01) return;
        c.save(); c.globalAlpha *= vis;
        /* the tube */
        c.beginPath(); c.moveTo(tx - tw / 2, ty); c.lineTo(tx - tw / 2, ty + th - tw / 2); c.arc(tx, ty + th - tw / 2, tw / 2, Math.PI, 0, true); c.lineTo(tx + tw / 2, ty); c.closePath();
        c.save(); c.clip();
        var tint = seg(t, 7.2, 8.8);
        c.fillStyle = mix('#E8EEF2', q[2], tint); c.fillRect(tx - tw / 2, lev, tw, th);
        DOTS5.slice(0, q[1]).forEach(function (d, i) {
          var x = tx - tw / 2 + 10 + d[0] * (tw - 20), y = lev + 10 + d[1] * (th - 40 - 20);
          var turn = seg(t, 7.2 + i * .05, 8.2 + i * .05);
          icon(c, x + Math.sin(amb + i) * 1.5, y + Math.cos(amb * .8 + i) * 1.5, 8, turn > .5 ? 'ub' : 'ubg', 1, 0, '#4A3A10');
        });
        c.restore();
        c.lineWidth = 2; c.strokeStyle = 'rgba(230,237,245,.85)'; c.stroke();
        c.restore();
        tag(c, q[3], tx, ty + th + 18, null, vis, 'center');
      });
      tag(c, 'urobilinogen: no colour', X + 10, Y + 24, null, seg(t, 6.4, 6.8) * (1 - seg(t, 7.6, 8)), null);
      tag(c, 'urobilin: yellow', X + 10, Y + 24, null, seg(t, 8.4, 8.9), null, '#FFF0A8');
      /* first: the wall of the large intestine, some urobilinogen crossing into the blood */
      var w1 = 1 - seg(t, 4.8, 5.4);
      if (w1 > .01) {
        c.save(); c.globalAlpha *= w1;
        var Wd = PAN.w, wallY = Y + 150;
        c.fillStyle = '#2A1E12'; c.fillRect(X, Y, Wd, wallY - Y);
        D.cellWall(c, D.line([[X - 4, wallY], [X + Wd + 4, wallY]], 2), 26, 30, { fill: '#E7B9A2', line: '#A9705A', nucleus: '#8E6CA0', edge: '#7E4B38' });
        D.plasma(c, X, wallY + 32, Wd, Y + PAN.h - wallY - 32);
        for (var i = 0; i < 4; i++) {
          var u = seg(t, .2 + i * .45, 2.6 + i * .45), sx = X + 60 + i * 64, sy = Y + 70 + (i % 2) * 30;
          var x = sx + Math.max(0, t - (2.6 + i * .45)) * 30, y = lerp(sy, wallY + 60 + (i % 2) * 22, ease(u));
          if (x < X + Wd - 14) icon(c, x, y, 9, 'ubg', 1);
        }
        c.restore();
        tag(c, 'large intestine', X + 10, Y + 22, null, seg(t, .2, .7) * w1);
        tag(c, 'urobilinogen: absorbed into the blood', X + 10, Y + PAN.h - 22, null, seg(t, 1.2, 1.7) * w1);
      }
    });
  }
  /* 6. the colours that tell a doctor something */
  var ROWS = [
    ['#7A4A22', 'brown faeces: normal', 'colon'],
    ['#16110D', 'black, sticky faeces: blood from the stomach', 'stomach'],
    ['#3A3D3A', 'black faeces: iron tablets', null],
    ['#5F7A2E', 'green faeces: food moved too fast', 'colon'],
    ['#D9CBAE', 'pale faeces, dark urine: bile duct blocked', 'gallbladder'],
    ['#E2C24A', 'yellow skin and eyes: jaundice', 'liver']];
  function scene6(c, t) {
    inPanel(c, function () {
      var X = PAN.x, Y = PAN.y;
      ROWS.forEach(function (r, i) {
        var a = seg(t, .3 + i * .9, .8 + i * .9), y = Y + 30 + i * 46;
        if (a < .01) return;
        c.save(); c.globalAlpha *= a;
        D.rr(c, X + 14, y - 14, 40, 28, 8); c.fillStyle = r[0]; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(230,237,245,.7)'; c.stroke();
        font(c, 13, 600); c.fillStyle = '#E6EDF5'; c.textAlign = 'left'; c.textBaseline = 'middle';
        var w = r[1].split(': ');
        c.fillText(w[0] + ':', X + 66, y - 8); font(c, 13, 400); c.fillStyle = '#C9D4E0'; c.fillText(w[1], X + 66, y + 9);
        c.restore();
      });
    });
  }

  /* ------------------------------------------------------------------ the map of the colours (grows step by step) */
  function nodes() { return {
    haem: { x: FLOW.x + 42, y: FLOW.y + 56, k: 'haem', n: 'haem', w: 'red', s: 0, at: 'up' },
    bv: { x: FLOW.x + 166, y: FLOW.y + 56, k: 'bv', n: 'biliverdin', w: 'green', s: 1, at: 'up' },
    br: { x: FLOW.x + 290, y: FLOW.y + 56, k: 'br', n: 'bilirubin', w: 'yellow', s: 1, at: 'up' },
    ubg: { x: FLOW.x + 290, y: FLOW.y + 128, k: 'ubg', n: 'urobilinogen', w: 'no colour', s: 3, at: 'left' },
    sb: { x: FLOW.x + 120, y: FLOW.y + 190, k: 'sb', n: 'stercobilin', w: 'brown: faeces', s: 3, at: 'left' },
    ub: { x: FLOW.x + 290, y: FLOW.y + 190, k: 'ub', n: 'urobilin', w: 'yellow: urine', s: 4, at: 'left' } }; }
  var EDGES = [['haem', 'bv'], ['bv', 'br'], ['br', 'ubg'], ['ubg', 'sb'], ['ubg', 'ub']];
  function flow(c, s, t) {
    var NODES = nodes();
    c.save();
    D.rr(c, FLOW.x, FLOW.y, FLOW.w, FLOW.h, 12); c.fillStyle = 'rgba(8,16,26,.62)'; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(200,214,230,.35)'; c.stroke();
    function on(nd) { return nd.s <= s; }
    EDGES.forEach(function (e) {
      var a = NODES[e[0]], b = NODES[e[1]], vis = on(b) ? 1 : .16;
      var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      var sx = a.x + ux * 22, sy = a.y + uy * 22, ex = b.x - ux * 24, ey = b.y - uy * 24;
      c.globalAlpha = vis; c.strokeStyle = '#C9D4E0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
      c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - ux * 7 - uy * 4.5, ey - uy * 7 + ux * 4.5); c.lineTo(ex - ux * 7 + uy * 4.5, ey - uy * 7 - ux * 4.5); c.closePath(); c.fillStyle = '#C9D4E0'; c.fill();
    });
    /* what the ring loses, under the first arrow */
    c.globalAlpha = s >= 1 ? 1 : .16; font(c, 11, 600); c.fillStyle = '#C9D4E0'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var mx = (NODES.haem.x + NODES.bv.x) / 2;
    c.fillText('iron kept,', mx, NODES.haem.y + 22); c.fillText('carbon', mx, NODES.haem.y + 36); c.fillText('monoxide out', mx, NODES.haem.y + 50);
    c.globalAlpha = 1;
    Object.keys(NODES).forEach(function (key) {
      var nd = NODES[key], vis = on(nd) ? 1 : .16;
      c.save(); c.globalAlpha = vis;
      if (nd.s === s && t >= 0) { c.beginPath(); c.arc(nd.x, nd.y, 21, 0, TAU); c.strokeStyle = 'rgba(255,214,102,.95)'; c.lineWidth = 2; c.stroke(); }
      icon(c, nd.x, nd.y, 13, nd.k, 1);
      font(c, 12, 700); c.fillStyle = '#F2F6FA'; c.textBaseline = 'middle';
      if (nd.at === 'up') { c.textAlign = 'center'; c.fillText(nd.n, nd.x, nd.y - 40); font(c, 11, 500); c.fillStyle = '#AFC0D2'; c.fillText(nd.w, nd.x, nd.y - 26); }
      else { var up = key === 'ubg' ? 6 : 0; c.textAlign = 'right'; c.fillText(nd.n, nd.x - 27, nd.y - 7 - up); font(c, 11, 500); c.fillStyle = '#AFC0D2'; c.fillText(nd.w, nd.x - 27, nd.y + 8 - up); }
      c.restore();
    });
    c.restore();
  }

  /* ------------------------------------------------------------------ the routes on the body */
  var RT = null;
  function routes() {
    if (RT) return RT;
    var R = A.R, uB = R.urineOut.near([419, 985]), uB2 = R.urineOut2.near([419, 985]);
    RT = {
      toLiver: poly(pathOf(SPLV.concat([[404, 690], [386, 660], [372, 632], [360, 622], [352, 614]]))),
      toGB: poly(pathOf([[352, 614], [358, 626], [366, 640], [370, 656], [362, 662], [356, 674]])),
      toDuo: poly(pathOf([[356, 674], [362, 662], [370, 656], [374, 670], [374, 690], [369, 708], [362, 718], [360, 738], [370, 750], [388, 754], [408, 752], [432, 743], [456, 729], [476, 714]])),
      si: poly(pathOf([[476, 714], [498, 746], [488, 790], [455, 814], [416, 830], [378, 850], [345, 866], [320, 872]])),
      colon: poly(pathOf(routeOf(R.faeces, 1))),
      back: poly(pathOf(routeOf(R.portal).concat([[360, 622], [352, 614]]))),
      bile2: poly(pathOf([[352, 614], [358, 626], [366, 640], [370, 656], [374, 670], [374, 690], [369, 708], [362, 718]])),
      kid1: poly(pathOf([[352, 614], [362, 614]].concat(routeOf(R.urea)))), kid2: poly(pathOf([[352, 614], [362, 614]].concat(routeOf(R.urea2)))),
      ur1: poly(pathOf(routeOf(R.urineOut, uB))), ur2: poly(pathOf(routeOf(R.urineOut2, uB2)))
    };
    return RT;
  }
  function bodyStep(c, s, t, amb) {
    REG = [0, 0, 344, 560];
    var R = routes();
    var SP = B.to([512, 637]), LV = B.to([318, 600]), GB = B.to([352, 684]), CO = B.to([320, 800]), KI = B.to([480, 700]), BL = B.to([419, 985]), ST = B.to([470, 520]);
    if (s === 0) {
      glow(c, 'spleen', '255,200,120', seg(t, .2, 1));
      glow(c, 'liver', '255,220,170', seg(t, .2, 1) * .6, true);
      tag(c, 'spleen', 330, SP[1], SP[0] + 14, seg(t, .2, .8), 'right');
      tag(c, 'liver', 10, LV[1] - 40, LV[0] + 10, seg(t, .2, .8));
      A.callout(c, B.to([500, 632]), PAN);
    } else if (s === 1) {
      glow(c, 'spleen', '255,200,120', 1);
      glow(c, 'lungs', '190,225,255', seg(t, 3.8, 4.6) * (1 - seg(t, 6.6, 7.4)), true);
      tag(c, 'spleen', 330, SP[1], SP[0] + 14, 1, 'right');
      tag(c, 'lungs', 10, B.to([330, 520])[1], B.to([322, 520])[0] + 2, seg(t, 3.8, 4.4) * (1 - seg(t, 6.6, 7.2)));
      A.callout(c, B.to([500, 632]), PAN);
    } else if (s === 2) {
      var u1 = seg(t, .2, 4.2), u2 = seg(t, 9.4, 10.4), u3 = seg(t, 10.4, 11.8);
      glow(c, 'liver', '255,220,170', seg(t, 3.6, 4.4) * (1 - seg(t, 9.6, 10.4)), true);
      glow(c, 'gallbladder', '230,255,160', seg(t, 9.8, 10.4));
      for (var i = 0; i < 4; i++) {
        var d = i * .07;
        if (u1 > 0 && u2 <= 0) dot(c, R.toLiver.at(clamp(u1 * 1.28 - d)), 'br', 1);
        if (u2 > 0 && u3 <= 0) dot(c, R.toGB.at(clamp(u2 * 1.2 - d * .6)), 'br', 1);
        if (u3 > 0) dot(c, R.toDuo.at(clamp(u3 * (1 - i * .09))), 'br', 1);
      }
      tag(c, 'liver', 10, LV[1] - 40, LV[0] + 10, seg(t, .2, .8));
      tag(c, 'spleen', 330, SP[1], SP[0] + 14, seg(t, .2, .8) * (1 - seg(t, 4.4, 5)), 'right');
      tag(c, 'gall bladder', 10, GB[1] + 6, GB[0] - 2, seg(t, 9.6, 10.2));
      tag(c, 'duodenum', 10, B.to([360, 742])[1] + 8, B.to([360, 742])[0] - 6, seg(t, 10.6, 11.2));
      A.callout(c, B.to([334, 606]), PAN);
    } else if (s === 3) {
      var a1 = seg(t, .1, 3.2), a2 = seg(t, 3.2, 9.6);
      glow(c, 'gut', '255,236,200', seg(t, .2, .8) * (1 - seg(t, 3.2, 4)), true);
      glow(c, 'colon', '255,236,200', seg(t, 3, 3.8), true);
      for (var j = 0; j < 4; j++) {
        var dd = j * .08;
        if (a1 > 0 && a2 <= 0) dot(c, R.si.at(clamp(a1 * 1.3 - dd)), 'br', 1);
        if (a2 > 0) { var uu = clamp(a2 * (.93 - j * .07)); dot(c, R.colon.at(uu), uu < .18 ? 'br' : uu < .32 ? 'ubg' : 'sb', 1); }
      }
      tag(c, 'small intestine', 330, B.to([470, 800])[1], B.to([470, 800])[0], seg(t, .2, .8) * (1 - seg(t, 3.2, 3.8)), 'right');
      tag(c, 'large intestine', 10, CO[1], CO[0] - 8, seg(t, 3, 3.6));
      A.callout(c, B.to([316, 820]), PAN);
    } else if (s === 4) {
      var b1 = seg(t, .2, 2.4), b2 = seg(t, 2.4, 5.2), b3 = seg(t, 5.2, 7.4);
      glow(c, 'kidneys', '255,236,200', seg(t, 4.6, 5.4), true);
      glow(c, 'bladder', '255,230,140', seg(t, 6.8, 7.6) * .8);
      for (var k = 0; k < 5; k++) {
        var dk = k * .06, toBile = k < 3;
        if (b1 > 0 && b2 <= 0) dot(c, R.back.at(clamp(b1 * 1.3 - dk)), 'ubg', 1);
        if (b2 > 0 && b3 <= 0) {
          if (toBile) dot(c, R.bile2.at(clamp(b2 * 1.4 - dk)), 'ubg', 1 - seg(b2, .8, 1));
          else dot(c, (k === 3 ? R.kid1 : R.kid2).at(clamp(b2 * 1.1 - dk)), 'ubg', 1);
        }
        if (b3 > 0 && !toBile) { var uk = clamp(b3 * 1.2 - dk); dot(c, (k === 3 ? R.ur1 : R.ur2).at(uk), uk > .9 ? 'ub' : 'ubg', 1); }
      }
      tag(c, 'most: back to the bile', 10, B.to([368, 700])[1], B.to([368, 700])[0] - 6, seg(t, 3.4, 4) * (1 - seg(t, 6.4, 7)));
      tag(c, 'kidneys', 330, KI[1], KI[0] + 8, seg(t, 4.6, 5.2), 'right');
      tag(c, 'bladder', 330, BL[1], BL[0] + 30, seg(t, 6.8, 7.4), 'right');
      tag(c, 'blood', 330, B.to([452, 846])[1], B.to([452, 846])[0] + 6, seg(t, .2, .7) * (1 - seg(t, 2.4, 3)), 'right');
      A.callout(c, t < 5.1 ? B.to([440, 846]) : B.to([419, 980]), PAN);
    } else if (s === 5) {
      ROWS.forEach(function (r, i) {
        var a = seg(t, .3 + i * .9, .8 + i * .9) * (1 - seg(t, 1.2 + i * .9, 1.6 + i * .9));
        if (r[2]) glow(c, r[2], '255,220,150', a);
      });
    }
    REG = null;
  }

  /* ------------------------------------------------------------------ the window */
  var STEPS = [
    { h: 'Old red blood cells are removed',
      p: ['A red blood cell lasts about 120 days. Then a <b>phagocyte</b> in the <b>spleen</b> or in the <b>liver</b> engulfs it. The spleen is an organ beside the stomach that filters the blood.',
          'Inside the phagocyte, each <b>haemoglobin</b> molecule is split. Its four protein chains become <b>amino acids</b>, which the body uses again. Its four <b>haem groups</b> hold the iron, and they start this story.'],
      x: 'Every second, your body removes about 2 million old red blood cells and makes about 2 million new ones.' },
    { h: 'Red, then green, then yellow',
      p: ['An enzyme opens the ring of each haem group. The <b>iron</b> is kept: the blood carries it to the bone marrow, where it is used to make new haemoglobin. One carbon atom leaves as <b>carbon monoxide</b>, which you breathe out.',
          'The open chain is green: <b>biliverdin</b>. A second enzyme changes it into <b>bilirubin</b>, which is yellow.'],
      x: 'You have seen these colours: a bruise turns purple, then green, then yellow, as the same changes happen under your skin.' },
    { h: 'The liver excretes bilirubin in bile',
      p: ['Bilirubin does not dissolve in water, so a protein in the plasma carries it to the liver. A liver cell joins two molecules of <b>glucuronic acid</b>, made from glucose, to each bilirubin. Now it dissolves in water.',
          'The liver cell puts it into the <b>bile</b>. The <b>gall bladder</b> stores the bile, and the bile flows into the <b>duodenum</b>. So bile has two jobs: it emulsifies fats, and it excretes bilirubin.'],
      x: '' },
    { h: 'Bacteria make faeces brown',
      p: ['In the large intestine, <b>bacteria</b> remove the glucuronic acid and change bilirubin into <b>urobilinogen</b>, which has no colour.',
          'Most of the urobilinogen changes into <b>stercobilin</b>, which is brown. Stercobilin gives faeces their brown colour.'],
      x: 'Scientists found the bacterial enzyme that starts this change only in 2024.' },
    { h: 'Some reaches the urine: yellow',
      p: ['Some urobilinogen is absorbed from the large intestine into the blood. The liver puts most of it into the bile again, but the kidneys excrete the rest in the urine.',
          'In the urine, urobilinogen changes into <b>urobilin</b>, which is yellow. Urobilin gives urine its yellow colour.'],
      x: 'Urine with less water is more concentrated: the same pigment, a darker yellow.' },
    { h: 'When the colours change',
      p: ['<b>Black, sticky faeces:</b> blood from the stomach or the duodenum, changed by digestion. See a doctor at once.',
          '<b>Black faeces that are not sticky:</b> often iron tablets.',
          '<b>Green faeces:</b> food moved through the large intestine too quickly for the bacteria to change all of the pigment.',
          '<b>Pale faeces and dark urine:</b> bile cannot reach the duodenum, for example when a gallstone blocks the bile duct. Bilirubin builds up in the blood, and the skin and the whites of the eyes become yellow: <b>jaundice</b>.'],
      x: 'Many newborn babies have mild jaundice, because their liver is still slow. Blue light changes the shape of bilirubin, so that it can leave the body.' }];

  var S = { step: 0, t: 0, amb: 0, paused: false, last: 0, el: null, cv: null };
  var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = global.matchMedia ? global.matchMedia('(max-width: 760px)') : null;
  function render() {
    var cv = S.cv, c = cv.getContext('2d'), dpr = cv.width / CW;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, CW, CH);
    var s = S.step, t = S.t;
    body(c, s, t); bodyStep(c, s, t, S.amb);
    [scene1, scene2, scene3, scene4, scene5, scene6][s](c, t, S.amb);
    flow(c, s, t);
  }
  /* the canvas for this window: side by side, or stacked on a narrow screen */
  function fit() {
    var wide = !(narrow && narrow.matches);
    if (S.sized && wide === WIDE) return;
    layout(wide); S.sized = true;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    S.cv.width = Math.round(CW * dpr * (wide ? 1 : 1.5)); S.cv.height = Math.round(CH * dpr * (wide ? 1 : 1.5));
    S.cv.style.aspectRatio = CW + ' / ' + CH;
    S.el.classList.toggle('pig--tall', !wide);
  }
  function ui() {
    var el = S.el, moving = S.t < DUR[S.step] && !reduce;
    var pz = el.querySelector('.pig__pause');
    pz.hidden = !moving; pz.setAttribute('aria-pressed', S.paused ? 'true' : 'false');
    pz.innerHTML = S.paused ? '<span aria-hidden="true">▶</span> Play' : '<span aria-hidden="true">❚❚</span> Pause';
    el.querySelector('.pig__again').hidden = moving;
    var nx = el.querySelector('.pig__next');
    nx.disabled = S.step === STEPS.length - 1; nx.classList.toggle('pig__next--ready', !moving && S.step < STEPS.length - 1);
    el.querySelector('.pig__back').disabled = S.step === 0;
  }
  /* the step's words, with the lab's tappable definitions (as js/app.js gives its asides: Terms.mark on each text node) */
  function words() {
    var st = STEPS[S.step], el = S.el, box = el.querySelector('.pig__p');
    el.querySelector('.pig__h').textContent = (S.step + 1) + '. ' + st.h;
    box.innerHTML = (S.step === 5 ? '<ul class="pig__list">' + st.p.map(function (q) { return '<li>' + q + '</li>'; }).join('') + '</ul>' : st.p.map(function (q) { return '<p>' + q + '</p>'; }).join('')) +
      (st.x ? '<p class="pig__x">' + st.x + '</p>' : '');
    if (global.Terms && global.Terms.mark) {
      var tn = [], tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null, false), nd;
      while ((nd = tw.nextNode())) tn.push(nd);
      tn.forEach(function (node) {
        if (!node.data.trim() || !node.parentNode || node.parentNode.closest('b.t')) return;
        var html = global.Terms.mark(node.data);
        if (html.indexOf('<b class="t') < 0) return;
        var sp = document.createElement('span'); sp.innerHTML = html; node.parentNode.replaceChild(sp, node);
      });
    }
    [].forEach.call(el.querySelectorAll('.pig__key'), function (b, i) { b.classList.toggle('is-on', i === S.step); b.classList.toggle('is-done', i < S.step); if (i === S.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  }
  function go(i) { S.step = Math.max(0, Math.min(STEPS.length - 1, i)); S.t = reduce ? DUR[S.step] : 0; S.paused = false; words(); ui(); render(); }
  function tick(now) {
    if (!S.el || S.el.hidden) { S.raf = 0; S.last = 0; return; }
    var dt = S.last ? Math.min(.05, (now - S.last) / 1000) : 0; S.last = now;
    if (!S.paused && !S.hold) { S.amb += dt; if (S.t < DUR[S.step]) { S.t = Math.min(DUR[S.step], S.t + dt); if (S.t >= DUR[S.step]) ui(); } }
    render();
    S.raf = requestAnimationFrame(tick);
  }
  var CSS =
    '.pig .pig__box{max-width:1240px;width:100%;max-height:94vh;overflow:auto;padding:16px 20px 14px;border-top:5px solid var(--ext);position:relative}' +
    '.pig .pig__close{position:absolute;top:12px;right:14px;float:none}' +
    '.pig__head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;margin:0 44px 2px 0}' +
    '.pig__pill{font-size:11px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--ext);background:var(--ext-tint);border:1px dashed var(--ext-rule);border-radius:999px;padding:2px 9px}' +
    '.pig__fence{font-size:12px;color:var(--muted)}' +
    '.pig .pig__box .pig__title{margin:4px 44px 10px 0;font-size:21px;line-height:1.25;color:var(--ink)}' +
    /* the picture's column is as wide as the window's height lets it be, so it is never drawn smaller inside an empty frame */
    '.pig__grid{display:grid;grid-template-columns:minmax(0,min(700px,calc((94vh - 150px) * 1.25))) minmax(300px,1fr);gap:20px;align-items:start}' +
    '.pig__fig{margin:0;min-width:0}' +
    '.pig__cv{display:block;width:100%;height:auto;border-radius:12px;background:#0A1624}' +
    '.pig__bar{display:flex;align-items:center;gap:8px;margin-top:8px}' +
    '.pig__btn{font:600 13px/1 var(--font);padding:6px 12px;border-radius:999px;border:1px solid var(--edge);background:var(--card-2);color:var(--ink);cursor:pointer}' +
    '.pig__btn span{font-size:.8em;margin-right:3px}' +
    '.pig__i{margin-left:auto;font-size:12.5px;color:var(--muted);max-width:420px;text-align:right}' +
    '.pig__i summary{list-style:none;cursor:pointer;width:24px;height:24px;border-radius:50%;border:1px solid var(--edge);display:inline-grid;place-items:center;font:700 13px/1 Georgia,serif}' +
    '.pig__i summary::-webkit-details-marker{display:none}' +
    '.pig__i p{margin:6px 0 0;text-align:left}' +
    '.pig__keys{display:flex;gap:8px;margin-bottom:10px}' +
    '.pig__key{width:34px;height:34px;border-radius:50%;border:2px solid var(--ext);background:var(--card);color:var(--ext);font:700 14px/1 var(--font);cursor:pointer}' +
    '.pig__key.is-done{background:var(--ext-tint)}' +
    '.pig__key.is-on{background:var(--ext);color:var(--ext-on)}' +
    '.pig .pig__box .pig__h{margin:0 0 8px;font-size:18px;line-height:1.3;color:var(--ink);text-transform:none;letter-spacing:0}' +
    '.pig .pig__box .pig__p p,.pig .pig__box .pig__list li{font-size:15.5px;line-height:1.55;margin:0 0 9px}' +
    '.pig .pig__box .pig__list{padding-left:18px;margin:0 0 6px}' +
    '.pig .pig__box .pig__x{background:var(--ext-wash);border-left:3px solid var(--ext-rule);padding:7px 10px;border-radius:6px;font-size:14.5px}' +
    '.pig__nav{display:flex;gap:10px;margin:12px 0 10px}' +
    '.pig__nb{font:600 14px/1 var(--font);padding:9px 16px;border-radius:999px;border:1px solid var(--edge);background:var(--card-2);color:var(--ink);cursor:pointer}' +
    '.pig__nb:disabled{opacity:.4;cursor:default}' +
    '.pig__next{margin-left:auto}' +
    '.pig__next--ready{background:var(--ext);color:var(--ext-on);border-color:var(--ext);animation:pigPulse 1.8s ease-in-out infinite}' +
    '@keyframes pigPulse{50%{box-shadow:0 0 0 6px rgba(114,67,192,.18)}}' +
    '@media (prefers-reduced-motion:reduce){.pig__next--ready{animation:none}}' +
    '.pig .pig__box .pig__src{font-size:11.5px;color:var(--muted);margin:4px 0 0}' +
    '@media (max-width:980px){.pig__grid{grid-template-columns:minmax(0,1fr)}}' +
    '@media (max-width:760px){.pig{padding:8px}.pig .pig__box{max-height:96vh;padding:12px 12px 10px}.pig .pig__box .pig__title{font-size:18px}.pig__grid{gap:12px}' +
      '.pig--tall .pig__cv{max-width:420px;margin:0 auto}}' +
    /* the link in a sentence: the extension's violet */
    '.piglink{display:inline-flex;align-items:center;gap:6px;margin-left:4px;padding:1px 10px 2px;border-radius:999px;border:1px dashed var(--ext-rule);background:var(--ext-tint);color:var(--ext);font:600 .95em/1.5 var(--font);cursor:pointer;text-align:left}' +
    '.piglink:hover,.piglink:focus-visible{background:var(--ext);color:var(--ext-on);border-style:solid}';
  /* the styles go in at once: the link in the sentence wears them before the pop-up is ever opened */
  if (!document.getElementById('pigCss')) { var pst = document.createElement('style'); pst.id = 'pigCss'; pst.textContent = CSS; document.head.appendChild(pst); }
  function build() {
    var el = document.createElement('div');
    el.className = 'modal pig'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pigTitle');
    el.innerHTML = '<div class="modal__box pig__box">' +
      '<button class="modal__close pig__close" type="button" aria-label="Close">×</button>' +
      '<div class="pig__head"><span class="pig__pill">Did you know?</span><span class="pig__fence">Beyond 0610 and the IB guide — an exam question can still use it.</span></div>' +
      '<h2 class="pig__title" id="pigTitle">Why is urine yellow, and why are faeces brown?</h2>' +
      '<div class="pig__grid">' +
        '<figure class="pig__fig"><canvas class="pig__cv" role="img" aria-label="A real body with the spleen, the liver, the gall bladder, the intestines, the kidneys and the bladder; a close-up of each step; and a map of the pigments, from haem to stercobilin and urobilin."></canvas>' +
          '<div class="pig__bar"><button class="pig__btn pig__pause" type="button" aria-pressed="false"></button><button class="pig__btn pig__again" type="button" hidden><span aria-hidden="true">↺</span> Show again</button>' +
          '<details class="pig__i"><summary aria-label="About this picture">i</summary><p>Body: BodyParts3D, The Database Center for Life Science, CC BY-SA 2.1 JP, rendered for this lab; the bile duct, the splenic vein and the hepatic portal vein are drawn on it. In the close-up of step 2 the molecule is drawn atom by atom, without its side groups and double bonds; everywhere else each pigment is drawn as its shape, a closed ring (haem) or an open chain, in its own colour. Everything in the close-ups is far larger than it is (a haemoglobin molecule is about 5 nanometres across), and only a few of the many molecules are drawn.</p></details></div></figure>' +
        '<div class="pig__words"><div class="pig__keys" role="group" aria-label="Steps">' + STEPS.map(function (s, i) { return '<button class="pig__key" type="button" aria-label="Step ' + (i + 1) + ': ' + s.h + '">' + (i + 1) + '</button>'; }).join('') + '</div>' +
          '<h3 class="pig__h" aria-live="polite"></h3><div class="pig__p"></div>' +
          '<div class="pig__nav"><button class="pig__nb pig__back" type="button">← Back</button><button class="pig__nb pig__next" type="button">Next →</button></div>' +
          '<p class="pig__src">Sources: StatPearls, <i>Physiology, Bilirubin</i>; Hall and others, <i>Nature Microbiology</i> (2024); MedlinePlus, <i>Stools: black or tarry</i> and <i>pale or clay-coloured</i>; MedlinePlus, <i>Red blood cell production</i>.</p></div>' +
      '</div></div>';
    document.body.appendChild(el);
    S.el = el; S.cv = el.querySelector('.pig__cv');
    el.querySelector('.pig__close').addEventListener('click', close);
    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    document.addEventListener('keydown', function (e) { if (!el.hidden && e.key === 'Escape') close(); });
    el.querySelector('.pig__pause').addEventListener('click', function () { S.paused = !S.paused; ui(); });
    el.querySelector('.pig__again').addEventListener('click', function () { go(S.step); });
    el.querySelector('.pig__next').addEventListener('click', function () { go(S.step + 1); });
    el.querySelector('.pig__back').addEventListener('click', function () { go(S.step - 1); });
    [].forEach.call(el.querySelectorAll('.pig__key'), function (b, i) { b.addEventListener('click', function () { go(i); }); });
    if (narrow && narrow.addEventListener) narrow.addEventListener('change', function () { if (!el.hidden) { fit(); render(); } });
    if (A.onBody) A.onBody(function () { if (!el.hidden) render(); });
  }
  function open(step) {
    if (!S.el) build();
    S.opener = document.activeElement;
    S.el.hidden = false; fit(); go(step || 0); S.last = 0;
    S.el.querySelector('.pig__close').focus();
    if (!S.raf) S.raf = requestAnimationFrame(tick);
  }
  function close() { S.el.hidden = true; S.hold = false; if (S.opener && S.opener.focus) S.opener.focus(); }
  /* for the lab's own checks: hold the clock, and draw one moment */
  global.ExPigments = { open: open, close: close, DUR: DUR, STEPS: STEPS,
    __seek: function (s, t, amb) { if (!S.el || S.el.hidden) open(s); S.hold = true; S.step = s; S.t = t; S.amb = amb == null ? t : amb; words(); ui(); render(); } };
})(window);
