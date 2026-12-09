/* ============================================================
   Excretion Lab — the kidney, drawn for this lab (6 Dec 2026)

   A kidney cut lengthways, in the OUTLINE of the lamb's kidney photographed in station 5 (assets/photos/kidney-cut-*.jpg; the
   outline traced on it, in the photo's half-size units, 700 x 980), and inside it a perfect kidney: the cortex, eight pyramids
   of one shape close together with a narrow renal column of cortex between two, each ending in a broad rounded papilla, the
   pelvis ONE wide space that every papilla stands into, the ureter, and the renal artery and vein with their branches.
   Approved by Daniel at the sixth draft (6 Dec 2026, "Yes, build it"), drawn after his L2 slides 9, 11 and 13, OpenStax Anatomy
   and Physiology 2e Figs. 25.8–25.10, Gray's 1127 and Davidson's kidney lobe (the drafts and his words on each:
   excretion-lab-source/station5-redesign/README.txt). What he asked of each draft, kept here:
     - the medulla thick and the pyramids close together, only a narrow column between them ("bring those medullas closer");
     - the cortex as thick as the photo's dark band;
     - the pelvis one wide space, never branches ending in hooks, and nothing reddish inside it;
     - a pyramid's stripes end across its broad papilla, "not ... all ending in the same point".

   ExKidney.draw(c, o)      the kidney in its own units (use .FRAME for its box: the ureter and the renal vessels pass the outline)
                            o.light 'cortex' | 'medulla' | 'pelvis': that part lit, the rest veiled, its edge in amber
   ExKidney.lobe            the top pyramid's lobe (cortex cap, pyramid, papilla) with its nephrons, collecting ducts and vessels,
                            in the pyramid's own frame (x across, y down from the cortex's inner edge)
   ExKidney.cam(from, to, z) the Nephrons move: from the whole kidney (from: {x, y, s}) into the lobe filling `to` ({x, y, w, h}),
                            z 0..1 (eased inside); .apply(c), .pt(kidney point), .lobePt(lobe point), .e (eased z)
   ExKidney.scene(c, cam, o) draws the kidney through the camera: the other lobes veiled, the lobe's stripes dissolving into its
                            loops and ducts as it grows; o.hi (a nephron lit), o.dim (how far the others fade)
   ============================================================ */
(function (global) {
  'use strict';
  var OUT = [[411,21],[434,21],[458,24],[481,28],[504,32],[527,38],[548,47],[569,59],[589,72],[606,88],[623,104],[638,122],[651,142],[663,162],[672,184],[679,206],[684,230],[686,253],[686,277],[683,300],[678,323],[672,346],[662,367],[649,387],[631,403],[611,414],[588,420],[564,422],[541,419],[520,427],[506,445],[491,464],[487,482],[504,499],[517,518],[529,539],[544,557],[558,576],[574,593],[588,611],[606,627],[621,645],[634,664],[644,686],[654,708],[662,730],[667,753],[670,776],[670,800],[666,823],[659,846],[650,867],[638,887],[623,906],[606,922],[585,933],[564,942],[541,950],[519,957],[496,963],[473,966],[449,967],[426,965],[402,962],[379,959],[356,954],[333,948],[310,941],[289,931],[268,921],[247,909],[227,897],[208,883],[189,869],[170,855],[153,839],[136,822],[121,805],[106,786],[92,767],[80,747],[69,726],[60,704],[52,682],[46,659],[39,636],[34,613],[29,590],[24,567],[19,544],[16,521],[13,497],[12,474],[13,450],[14,427],[17,403],[23,380],[29,358],[35,335],[42,312],[51,291],[60,269],[71,248],[82,227],[96,208],[111,190],[128,173],[143,155],[160,139],[178,124],[196,108],[214,93],[234,80],[254,68],[275,57],[296,47],[318,38],[341,31],[364,26],[387,23]];
  var FRAME = [760, 1010];
  /* one colour, one meaning: the cortex dark as in the photo, the medulla paler with its stripes, the pelvis and the ureter pale,
     arteries red, veins blue; a nephron's tubule and a collecting duct the colour of the lab's nephron (js/ex-art.js) */
  var COL = { cortex: '#B8584A', cortexEdge: '#5E2219', medulla: '#E9A595', stripe: 'rgba(150,52,44,.45)', pyrEdge: 'rgba(110,34,28,.8)',
    pelvis: '#F4E3B5', pelvisEdge: '#A9864A', art: '#D8473E', artE: '#7A1F1A', vein: '#4F74C8', veinE: '#263E7C',
    tub: '#E3A552', tubE: '#8A5416', knot: '#C8372E', capsule: '#F3DDB6', urine: '#7A5A18', light: '245,166,35' };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerp2(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
  function dist(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function norm(v) { var l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
  function seg(x, a, b) { return Math.max(0, Math.min(1, (x - a) / (b - a))); }
  function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  /* a smooth line through points (Catmull-Rom), n points a span */
  function cr(P, closed, n) { var out = [], N = P.length;
    function g(i) { return closed ? P[(i + N) % N] : P[Math.max(0, Math.min(N - 1, i))]; }
    for (var i = 0; i < (closed ? N : N - 1); i++) { var p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      for (var k = 0; k < n; k++) { var t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(function (j) {
        return .5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3); })); } }
    if (!closed) out.push(P[N - 1]); return out; }
  function poly(c, P, close) { c.beginPath(); P.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); if (close !== false) c.closePath(); }
  /* a tube of changing width along a smooth line, as a polygon */
  function taper(P, w0, w1) { var Q = cr(P, false, 10), l = [], r = [], n = Q.length;
    for (var i = 0; i < n; i++) { var a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1]]), w = lerp(w0, w1, i / (n - 1)) / 2;
      l.push([Q[i][0] - t[1] * w, Q[i][1] + t[0] * w]); r.push([Q[i][0] + t[1] * w, Q[i][1] - t[0] * w]); }
    return l.concat(r.reverse()); }

  /* ---------------------------------------------------------------- the outline, evenly measured */
  var O = (function () {
    var Q = cr(OUT, true, 10), cum = [0];
    for (var i = 1; i <= Q.length; i++) cum.push(cum[i - 1] + dist(Q[i - 1], Q[i % Q.length]));
    var len = cum[Q.length];
    function point(s) { s = ((s % len) + len) % len; var lo = 0, hi = Q.length; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
      var a = Q[lo], b = Q[(lo + 1) % Q.length]; return lerp2(a, b, (s - cum[lo]) / (cum[lo + 1] - cum[lo])); }
    /* a point, the tangent and the inward normal at arc length s */
    function at(s) { var a = point(s - 6), b = point(s + 6), tg = norm([b[0] - a[0], b[1] - a[1]]); return { p: point(s), t: tg, n: [-tg[1], tg[0]] }; }
    function near(q) { var best = 0, bd = 1e12; for (var s = 0; s < len; s += 2) { var d = dist(point(s), q); if (d < bd) { bd = d; best = s; } } return best; }
    return { pts: Q, len: len, at: at, point: point, near: near };
  })();

  /* ---------------------------------------------------------------- the pyramids */
  var TC = 68;                               /* the cortex: its thickness, the photo's dark band */
  var CW = 5;                                /* half the width of a renal column at the top */
  /* each papilla's place: round a wide pelvis, spaced so that no two touch, the pale middle of the photo */
  var TIPS = [[488, 668], [418, 708], [350, 668], [326, 572], [326, 414], [346, 318], [410, 280], [476, 318]];
  var N = TIPS.length, sA = O.near([590, 604]), sB = O.near([672, 345]); if (sB < sA) sB += O.len;
  var step = (sB - sA) / N, pyr = [];
  TIPS.forEach(function (tip, i) {
    var sc = sA + step * (i + .5), m = O.at(sc), b = [m.p[0] + m.n[0] * TC, m.p[1] + m.n[1] * TC];
    var dir = norm([tip[0] - b[0], tip[1] - b[1]]), px = [-dir[1], dir[0]];
    pyr.push({ s: sc, b: b, dir: dir, px: px, tip0: tip, depth: dist(b, tip),
      loc: function (q) { var v = [q[0] - b[0], q[1] - b[1]]; return [v[0] * px[0] + v[1] * px[1], v[0] * dir[0] + v[1] * dir[1]]; },
      glob: function (x, y) { return [b[0] + px[0] * x + dir[0] * y, b[1] + px[1] * x + dir[1] * y]; } });
  });
  /* a renal column between two neighbours: from the cortex's inner edge (T) towards the space between their papillae (Q) */
  function column(i, j) { var a = pyr[i], c = pyr[j], st = O.at((a.s + c.s) / 2), T = [st.p[0] + st.n[0] * TC, st.p[1] + st.n[1] * TC];
    return { T: T, Q: lerp2(T, lerp2(a.tip0, c.tip0, .5), .9) }; }
  pyr.forEach(function (p, i) {
    var glob = p.glob, loc = p.loc, RP = 32, yQ = p.depth - RP * .5 - 34;
    /* the base: along the cortex's inner edge between the columns either side (a bell's width at the two ends), bowed a little */
    var sL = i > 0 ? (pyr[i - 1].s + p.s) / 2 + CW : p.s - step * .42, sR = i < N - 1 ? (p.s + pyr[i + 1].s) / 2 - CW : p.s + step * .42;
    var base = []; for (var k = 0; k <= 16; k++) { var a = O.at(lerp(sL, sR, k / 16)), bow = 5 * Math.sin(Math.PI * k / 16); base.push([a.p[0] + a.n[0] * (TC - bow), a.p[1] + a.n[1] * (TC - bow)]); }
    /* a side: down beside its renal column to yQ; the two end pyramids' outer sides, beside the hilum, are bells */
    function side(e, j) {
      var l = loc(e), sgn = l[0] < 0 ? -1 : 1;
      if (j == null) { var out = []; for (var k = 0; k <= 24; k++) { var u = k / 24; out.push(glob(lerp(l[0], sgn * (RP + 14), Math.pow(u, 1.8)), lerp(l[1], yQ, u))); }
        p.outerAt = out[24]; return out; }
      var col = column(Math.min(i, j), Math.max(i, j)), A = loc(col.T), B = loc(col.Q), t = Math.max(0, Math.min(1.2, (yQ - A[1]) / ((B[1] - A[1]) || 1))), xc = lerp(A[0], B[0], t);
      var Qs = glob(xc + (xc > 0 ? -1 : 1) * (CW + 3), yQ);
      p.turnAt = p.turnAt || {}; p.turnAt[j] = Qs;
      return cr([e, lerp2(e, Qs, .5), Qs], false, 10);
    }
    var right = side(base[16], i < N - 1 ? i + 1 : null), left = side(base[0], i > 0 ? i - 1 : null);
    /* the papilla: ONE smooth broad dome from side to side, standing into the pelvis */
    var ER = loc(right[right.length - 1]), EL = loc(left[left.length - 1]), dc = (ER[0] + EL[0]) / 2, hw = Math.abs(ER[0] - EL[0]) / 2, bulge = Math.max(26, hw * .55);
    var sR = ER[0] > EL[0] ? 1 : -1, cap = [];
    for (var k = 1; k < 24; k++) { var an = Math.PI * k / 24; cap.push(glob(dc + sR * hw * Math.cos(an), yQ + bulge * Math.sin(an))); }
    p.dEnd = yQ; p.RP = hw; p.DOME = bulge / hw; p.dc = dc; p.base = base; p.tip = glob(dc, yQ + bulge);
    p.poly = base.concat(right, cap, left.slice().reverse()); p.sideR = right.map(loc); p.sideL = left.map(loc);
    /* the stripes: each from the base to its own place across the papilla (where the ducts open), never to one point */
    var s0 = loc(base[0])[0] < 0 ? -1 : 1;
    p.stripes = base.map(function (e, k) { var xr = lerp(s0, -s0, k / 16) * .86, x = dc + xr * hw, le = loc(e);
      return [glob(le[0] * 1.05, le[1] - 4), glob(le[0] * .35 + x * .65, lerp(le[1], yQ, .7)), glob(x, yQ + bulge * Math.sqrt(Math.max(0, 1 - xr * xr)) - 3)]; });
  });

  /* ---------------------------------------------------------------- the pelvis and the ureter */
  /* ONE wide space inside the ring of pyramids (Gray 1127, his slide 9, the photo): its edge runs from the hilum along the inner
     end of every renal column, so each papilla stands INTO the pelvis and the columns stop at its edge; at the hilum it narrows
     into the ureter, which runs down outside the lower pole. The pyramids, drawn over it, hide its edge where it passes behind them */
  var PELVIS = (function () {
    var pts = [[506, 468], pyr[N - 1].outerAt];
    for (var i = N - 1; i > 0; i--) pts.push(lerp2(pyr[i].turnAt[i - 1], pyr[i - 1].turnAt[i], .5));
    pts.push(pyr[0].outerAt, [506, 516], [516, 492]);
    return { body: cr(pts, true, 14), ure: taper([[500, 492], [536, 496], [592, 518], [650, 580], [696, 660], [722, 760], [736, 880], [742, 1010]], 25, 22) };
  })();

  /* ---------------------------------------------------------------- the blood vessels */
  /* his slide 9, OpenStax 25.8: the renal artery and vein at the hilum; in the sinus a branch to each renal column, up the column to
     the pyramids' bases (interlobar); along the bases an arch (arcuate); from the arch small vessels up into the cortex, an artery
     with its vein beside it (the lobe's own, magnified, carry its glomeruli) */
  var SP = [[398, 300], [382, 400], [378, 492], [386, 590], [420, 690]];   /* the middle line of the pelvis, top to bottom */
  function spineNear(q) { var best = null, bd = 1e9; for (var i = 0; i < SP.length - 1; i++) { var a = SP[i], b = SP[i + 1], ab = [b[0] - a[0], b[1] - a[1]],
      t = Math.max(0, Math.min(1, ((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / (ab[0] * ab[0] + ab[1] * ab[1]))), r = [a[0] + ab[0] * t, a[1] + ab[1] * t];
      if (dist(r, q) < bd) { bd = dist(r, q); best = r; } } return best; }
  var VES = (function () {
    var V = { inter: [], arc: [], tick: [] }, H = [468, 458];
    for (var i = 0; i < N - 1; i++) {
      var top = O.at((pyr[i].s + pyr[i + 1].s) / 2), T = [top.p[0] + top.n[0] * (TC + 6), top.p[1] + top.n[1] * (TC + 6)];
      var m = lerp2(pyr[i].tip, pyr[i + 1].tip, .5), cIn = spineNear(m), low = lerp2(m, T, .25);
      V.inter.push(cr([H, lerp2(H, cIn, .6), lerp2(cIn, m, .5), low, lerp2(low, T, .55), T], false, 10));
    }
    var s;
    for (s = pyr[0].s - 50; s <= pyr[N - 1].s + 50; s += 6) V.arc.push(O.at(s));
    for (s = pyr[0].s - 30; s <= pyr[N - 1].s + 30; s += 44) V.tick.push(O.at(s));
    V.artIn = cr([[740, 440], [640, 446], [560, 450], [500, 454], [470, 458]], false, 10);
    V.veinIn = cr([[740, 468], [640, 470], [560, 470], [505, 468], [472, 464]], false, 10);
    return V;
  })();

  /* SW: line widths are divided as the drawing is magnified, so its lines do not grow thick */
  var SW = 1;
  function vessel(c, Q, w, col, edge) { c.lineCap = 'round'; c.lineJoin = 'round'; poly(c, Q, false); c.strokeStyle = edge; c.lineWidth = (w + 2) * SW; c.stroke(); c.strokeStyle = col; c.lineWidth = w * SW; c.stroke(); }
  function onNormal(q, d, x) { return [q.p[0] + q.n[0] * d + q.t[0] * x, q.p[1] + q.n[1] * d + q.t[1] * x]; }
  function cortexVessels(c, ticks) {
    /* a small tree up into the cortex: a stem, then two twigs; its vein beside it */
    if (ticks > 0) { c.save(); c.globalAlpha *= ticks;
      VES.tick.forEach(function (q) {
        [[TC - 8, 5, 1.8, COL.vein, COL.veinE], [TC - 2, -4, 1.6, COL.art, COL.artE]].forEach(function (v) {
          var P = function (d, x) { return onNormal(q, d, x + v[1]); };
          vessel(c, cr([P(v[0], 0), P(30, 1), P(22, 0)], false, 6), v[2], v[3], v[4]);
          vessel(c, cr([P(22, 0), P(16, -5), P(10, -9)], false, 6), v[2] * .8, v[3], v[4]); vessel(c, cr([P(22, 0), P(15, 5), P(9, 8)], false, 6), v[2] * .8, v[3], v[4]);
        });
      });
      c.restore(); }
    vessel(c, VES.arc.map(function (q) { return onNormal(q, TC - 8, 0); }), 3.8, COL.vein, COL.veinE);
    vessel(c, VES.arc.map(function (q) { return onNormal(q, TC - 2, 0); }), 3.2, COL.art, COL.artE);
  }

  /* ---------------------------------------------------------------- the whole kidney */
  /* o.light: a part lit (its edge amber, the rest under a white veil); o.stripes(i): how much of pyramid i's stripes shows (the
     lobe's turn into its tubules); o.ticks: how much of the cortex's small trees shows (the lobe's own vessels replace them) */
  function draw(c, o) {
    o = o || {};
    var light = o.light, VEIL = 'rgba(255,255,255,.62)';
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    poly(c, O.pts); c.fillStyle = COL.cortex; c.fill();
    c.save(); poly(c, O.pts); c.clip(); VES.inter.forEach(function (Q) { vessel(c, Q.map(function (q) { return [q[0] + 3, q[1] + 3]; }), 4.6, COL.vein, COL.veinE); vessel(c, Q, 4, COL.art, COL.artE); }); c.restore();
    poly(c, O.pts); c.strokeStyle = COL.cortexEdge; c.lineWidth = 2.4 * SW; c.stroke();
    vessel(c, VES.artIn, 13, COL.art, COL.artE); vessel(c, VES.veinIn, 16, COL.vein, COL.veinE);
    /* the pelvis and the ureter as one: both edges, then both insides */
    [PELVIS.body, PELVIS.ure].forEach(function (P) { poly(c, P); c.strokeStyle = COL.pelvisEdge; c.lineWidth = 3.6 * SW; c.stroke(); });
    [PELVIS.body, PELVIS.ure].forEach(function (P) { poly(c, P); c.fillStyle = COL.pelvis; c.fill(); });
    if (light === 'pelvis') [PELVIS.body, PELVIS.ure].forEach(function (P) { poly(c, P); c.strokeStyle = 'rgb(' + COL.light + ')'; c.lineWidth = 4 * SW; c.stroke(); });
    pyr.forEach(function (p, i) {
      poly(c, p.poly); c.fillStyle = COL.medulla; c.fill();
      var sa = o.stripes ? o.stripes(i) : 1;
      if (sa > 0) { c.save(); c.globalAlpha *= sa; poly(c, p.poly); c.clip(); c.strokeStyle = COL.stripe; c.lineWidth = 1.1 * SW;
        p.stripes.forEach(function (q) { c.beginPath(); c.moveTo(q[0][0], q[0][1]); c.quadraticCurveTo(q[1][0], q[1][1], q[2][0], q[2][1]); c.stroke(); }); c.restore(); }
      poly(c, p.poly); c.strokeStyle = COL.pyrEdge; c.lineWidth = 1.5 * SW; c.stroke();
    });
    c.save(); poly(c, O.pts); c.clip(); cortexVessels(c, o.ticks == null ? 1 : o.ticks); c.restore();
    if (light) {
      c.fillStyle = VEIL;
      if (light === 'cortex') { pyr.forEach(function (p) { poly(c, p.poly); c.fill(); }); poly(c, PELVIS.body); c.fill(); poly(c, PELVIS.ure); c.fill(); poly(c, O.pts); c.strokeStyle = 'rgb(' + COL.light + ')'; c.lineWidth = 4 * SW; c.stroke(); }
      if (light === 'medulla') { c.beginPath(); addPath(c, O.pts); pyr.forEach(function (p) { addPath(c, p.poly); }); c.fill('evenodd'); poly(c, PELVIS.ure); c.fill();
        pyr.forEach(function (p) { poly(c, p.poly); c.strokeStyle = 'rgb(' + COL.light + ')'; c.lineWidth = 3 * SW; c.stroke(); }); }
      if (light === 'pelvis') { c.beginPath(); addPath(c, O.pts); addPath(c, PELVIS.body); c.fill('evenodd');
        c.save(); poly(c, PELVIS.body); c.clip(); pyr.forEach(function (p) { poly(c, p.poly); c.fill(); }); c.restore(); }
      /* the renal vessels outside the kidney go under the veil with the rest */
      vesselVeil(c);
    }
    c.restore();
  }
  function addPath(c, P) { P.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); }
  function vesselVeil(c) { c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.62)';
    [[VES.artIn, 15], [VES.veinIn, 18]].forEach(function (v) { poly(c, v[0], false); c.lineWidth = v[1] * SW; c.stroke(); }); c.restore(); }

  /* ---------------------------------------------------------------- one lobe, magnified */
  /* the top pyramid with its cortex. Everything sits in the pyramid's own frame, so the move is ONE drawing, and the pyramid's
     stripes ARE the loops and the collecting ducts (never tubules drawn over stripes: Daniel, of an earlier draft, "very hard to
     understand"). His slide 11 (the wedge), slide 13 (Holly Fischer), Davidson's kidney lobe */
  var LOBE = (function () {
    var P = pyr[6], G = P.glob, DP = P.dEnd + P.RP * P.DOME;               /* DP: the papilla's end */
    function hw(y) {
      function at(S) { var k; for (k = 1; k < S.length; k++) if (S[k][1] >= y) break; k = Math.min(k, S.length - 1);
        var a = S[k - 1], b = S[k], t = Math.max(0, Math.min(1, (y - a[1]) / ((b[1] - a[1]) || 1))); return Math.abs(lerp(a[0], b[0], t)); }
      return (at(P.sideR) + at(P.sideL)) / 2; }
    var H0 = hw(2);
    /* a line inside the pyramid keeps its place across it: at depth y its x goes with the pyramid's width (as the stripes do) */
    function cx(x, y) { return y <= 0 ? x : x * hw(y) / H0; }
    function surf(x) { var best = -TC, bd = 1e9; for (var s = P.s - 200; s < P.s + 200; s += 2) { var q = P.loc(O.point(s)); if (Math.abs(q[0] - x) < bd) { bd = Math.abs(q[0] - x); best = q[1]; } } return best; }
    /* each small artery exactly where the whole kidney drew it (its tree: 4 back along the surface), its vein beside it (5 on) */
    var stems = [];
    VES.tick.forEach(function (q) { var a = P.loc(onNormal(q, 0, -4)), v = P.loc(onNormal(q, 0, 5));
      if (Math.abs(a[0]) < H0 - 8 && a[1] < 4 && a[1] > -TC - 30) stems.push({ x: a[0], vx: v[0], top: 0 }); });
    stems.sort(function (a, b) { return a.x - b.x; });
    stems.forEach(function (s) { s.top = surf(s.x) + 4; });
    /* the collecting ducts rise between the stems (the medullary rays) */
    var rays = []; for (var i = 0; i < stems.length - 1; i++) rays.push((stems[i].x + stems[i + 1].x) / 2);
    /* three glomeruli along each stem, at three heights in the cortex, on alternate sides; the deeper the glomerulus, the deeper its
       loop (Holly Fischer, OpenStax 25.9) */
    var neph = [];
    stems.forEach(function (st, si) {
      [[-42, .3], [-28, .5], [-13, .72]].forEach(function (h, k) {
        var sd = (k + si) % 2 ? 1 : -1, ray = null, bd = 1e9;
        rays.forEach(function (r) { if ((r - st.x) * sd > 0 && Math.abs(r - st.x) < bd) { bd = Math.abs(r - st.x); ray = r; } });
        if (ray === null || h[0] < surf(st.x) + 9) return;
        neph.push({ stem: st, gx: st.x + sd * 6.5, gy: h[0], side: sd, depth: h[1] * DP, ray: ray, long: k === 2 });
      });
    });
    neph.forEach(function (n) {
      var s = n.side, gx = n.gx, gy = n.gy, lx = gx + s * 9, ax = lx - s * 2.8, bot = n.depth, y, desc = [], asc = [];
      /* the proximal convoluted tubule: from the capsule, two bends away from the stem, in the cortex */
      var pct = [[gx + s * 3.6, gy + 1], [gx + s * 6, gy - 3.5], [gx + s * 9, gy - 2], [gx + s * 8.5, gy + 2.5], [gx + s * 11.5, gy + 4], [gx + s * 12.5, gy + .5], [lx + s * 1.5, gy + 6]];
      for (y = gy + 10; y < bot - 3; y += 6) desc.push([cx(lx, y), y]);
      var turn = [[cx(lx, bot - 1.5), bot - .5], [cx((lx + ax) / 2, bot + 1), bot + 1.3], [cx(ax, bot - 1.5), bot - .5]];
      for (y = bot - 4; y > gy + 6; y -= 6) asc.push([cx(ax, y), y]);
      /* the distal convoluted tubule: back beside its own glomerulus, one bend, then across to the collecting duct */
      var dct = [[ax, gy + 5], [gx + s * 2, gy + 6], [gx - s, gy + 8.5], [gx + s * 3, gy + 11], [lerp(gx, n.ray, .5), gy + 11.5], [n.ray - s * 2.2, gy + 13]];
      n.path = cr(pct.concat(desc, turn, asc, dct), false, 6);
    });
    /* the ducts, as a tree: each ray's duct runs down, two meet at 58 % of the depth and run on as one, and each pair opens at its
       own place across the broad papilla (Daniel: "not as all ending in the same point") */
    var yA = DP * .58, yB = DP * .84, ducts = [], ends = [];
    rays.forEach(function (r, i) {
      var pr = Math.floor(i / 2), m = (rays[pr * 2] + rays[Math.min(rays.length - 1, pr * 2 + 1)]) / 2, pts = [], y;
      for (y = surf(r) + 6; y < yA - 10; y += 5) pts.push([cx(r, y), y]);
      pts.push([cx(r, yA - 10), yA - 10], [cx(lerp(r, m, .5), yA), yA], [cx(m, yA + 10), yA + 10]);
      for (y = yA + 16; y < yB - 8; y += 5) pts.push([cx(m, y), y]);
      var xe = cx(m, yB) * .9, xr = (xe - P.dc) / P.RP, ye = P.dEnd + P.RP * P.DOME * Math.sqrt(Math.max(0, 1 - xr * xr)) - 2;
      pts.push([cx(m, yB), yB], [lerp(cx(m, yB), xe, .6), lerp(yB, ye, .6)], [xe, ye]);
      if (!ends.some(function (e) { return Math.abs(e[0] - xe) < .5; })) ends.push([xe, ye]);
      ducts.push(cr(pts, false, 6));
    });
    /* the nephron that is followed: a long-looped one near the middle, its coils to the right on the screen */
    var trace = neph.reduce(function (b, n, k) { return n.long && n.side < 0 && (b < 0 || Math.abs(n.gx) < Math.abs(neph[b].gx)) ? k : b; }, -1);
    /* the frame the move fills: the lobe with half a column each side, from the surface to below the papilla */
    var box = { x0: -H0 - 34, x1: H0 + 34, y0: -TC - 8, y1: DP + 48 };
    return { P: P, G: G, DP: DP, H0: H0, hw: hw, cx: cx, stems: stems, rays: rays, neph: neph, ducts: ducts, ends: ends, yA: yA, yB: yB, trace: trace, box: box };
  })();

  function lpoly(c, pts) { c.beginPath(); pts.forEach(function (q, i) { var g = LOBE.G(q[0], q[1]); if (i) c.lineTo(g[0], g[1]); else c.moveTo(g[0], g[1]); }); }
  function ltube(c, Q, w, fill, edge) { c.lineCap = 'round'; c.lineJoin = 'round'; lpoly(c, Q); c.strokeStyle = edge; c.lineWidth = w + (w < 1.2 ? .7 : .9); c.stroke(); lpoly(c, Q); c.strokeStyle = fill; c.lineWidth = w; c.stroke(); }
  /* the lobe's own drawing over the kidney: a (its strength), o.hi (a nephron lit), o.dim (how far the others fade) */
  function drawLobe(c, a, o) {
    if (a <= 0) return; o = o || {};
    var L = LOBE, hi = o.hi == null ? -1 : o.hi, dim = o.dim || 0;
    c.save(); c.globalAlpha *= a;
    /* each small artery (red) and its vein (blue) up into the cortex, from the arches along the base */
    L.stems.forEach(function (st) { ltube(c, cr([[st.vx, -8], [st.vx, (st.top - 8) / 2], [st.vx, st.top]], false, 4), 1.5, COL.vein, COL.veinE);
      ltube(c, cr([[st.x, -2], [st.x, (st.top - 2) / 2], [st.x, st.top + 2]], false, 4), 1.2, COL.art, COL.artE); });
    /* the collecting ducts: every edge, then every inside, wider below each join (so every join is one shape) */
    function dw(y) { return y < L.yA ? 2 : y < L.yB ? 2.6 : 3.2; }
    [0, 1].forEach(function (pass) { L.ducts.forEach(function (Q) {
      for (var i = 1; i < Q.length; i++) { lpoly(c, [Q[i - 1], Q[i]]); c.lineCap = 'round'; c.strokeStyle = pass ? COL.tub : COL.tubE; c.lineWidth = dw(Q[i][1]) + (pass ? 0 : .8); c.stroke(); } }); });
    L.neph.forEach(function (n, i) { if (i === hi) return; c.save(); c.globalAlpha *= 1 - .7 * dim; ltube(c, n.path, 1.05, COL.tub, COL.tubE); c.restore(); });
    /* the nephron followed glows, and so does its collecting duct, down to the pelvis: the way its urine goes */
    if (hi >= 0) { var nh = L.neph[hi], dq = L.ducts[L.rays.indexOf(nh.ray)];
      c.save(); c.shadowColor = 'rgba(255,214,120,' + (.9 * dim) + ')'; c.shadowBlur = 14 * dim;
      if (dq) ltube(c, dq, 2.4 + .4 * dim, COL.tub, COL.tubE);
      ltube(c, nh.path, 1.05 + .5 * dim, COL.tub, COL.tubE); c.restore(); }
    /* each glomerulus in its capsule, and its afferent arteriole from the stem */
    L.neph.forEach(function (n, i) { var g = L.G(n.gx, n.gy); c.save(); if (i !== hi) c.globalAlpha *= 1 - .7 * dim;
      ltube(c, cr([[n.stem.x, n.gy + 2], [(n.stem.x + n.gx) / 2, n.gy + 2.4], [n.gx - n.side * 2.4, n.gy + 1.6]], false, 4), .9, COL.art, COL.artE);
      c.beginPath(); c.arc(g[0], g[1], 4.6, 0, 7); c.fillStyle = COL.capsule; c.fill(); c.strokeStyle = COL.tubE; c.lineWidth = .7; c.stroke();
      c.beginPath(); c.arc(g[0], g[1], 3.3, 0, 7); c.fillStyle = COL.knot; c.fill(); c.strokeStyle = COL.artE; c.lineWidth = .45; c.stroke(); c.restore(); });
    /* urine: out of each duct's opening on the papilla, into the pelvis */
    L.ends.forEach(function (e) {
      var t0 = L.G(e[0], e[1] + 3), t1 = L.G(e[0] * 1.15, e[1] + 19), u = norm([t1[0] - t0[0], t1[1] - t0[1]]), nn = [-u[1], u[0]];
      c.beginPath(); c.moveTo(t0[0], t0[1]); c.lineTo(t1[0] - u[0] * 4, t1[1] - u[1] * 4); c.strokeStyle = COL.urine; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.moveTo(t1[0], t1[1]); c.lineTo(t1[0] - u[0] * 5 + nn[0] * 2.8, t1[1] - u[1] * 5 + nn[1] * 2.8); c.lineTo(t1[0] - u[0] * 5 - nn[0] * 2.8, t1[1] - u[1] * 5 - nn[1] * 2.8); c.closePath(); c.fillStyle = COL.urine; c.fill(); });
    c.restore();
  }
  /* a veil over everything but the lobe (the pyramid with half a column each side, the cortex above it, the pelvis under it) */
  var VEIL_PTS = (function () { var L = LOBE, pts = [], y, R = L.hw(L.DP - 30) + 16;
    for (y = -TC - 40; y <= 0; y += 4) pts.push([-(L.H0 + 16), y]);
    for (y = 0; y <= L.DP - 30; y += 4) pts.push([-(L.hw(y) + 16), y]);
    for (var an = 180; an >= 0; an -= 10) pts.push([R * Math.cos(an * Math.PI / 180), L.DP - 30 + 76 * Math.sin(an * Math.PI / 180)]);
    for (y = L.DP - 30; y >= 0; y -= 4) pts.push([L.hw(y) + 16, y]);
    for (y = 0; y >= -TC - 40; y -= 4) pts.push([L.H0 + 16, y]);
    return cr(pts, true, 3).map(function (q) { return L.G(q[0], q[1]); }); })();
  function veil(c, a) { if (a <= 0) return; c.save(); c.beginPath(); c.rect(-5000, -5000, 10000, 10000); addPath(c, VEIL_PTS);
    c.fillStyle = 'rgba(255,255,255,' + (.62 * a).toFixed(3) + ')'; c.fill('evenodd'); c.restore(); }

  /* ---------------------------------------------------------------- the Nephrons move */
  /* from: where the whole kidney stands ({x, y, s}: its origin and scale); to: the frame the lobe fills ({x, y, w, h}). The scale
     changes evenly (geometric), the lobe turns upright, its middle travels to the frame's middle: one move, no cut */
  function cam(from, to, z) {
    var e = ease(Math.max(0, Math.min(1, z))), B = LOBE.box, P = LOBE.P;
    var Z1 = Math.min(to.w / (B.x1 - B.x0), to.h / (B.y1 - B.y0)) * .96, ang = Math.atan2(P.dir[1], P.dir[0]) - Math.PI / 2;
    var F = LOBE.G(0, (B.y0 + B.y1) / 2), s = from.s * Math.pow(Z1 / from.s, e), r = -ang * e;
    var p0 = [from.x + F[0] * from.s, from.y + F[1] * from.s], scr = lerp2(p0, [to.x + to.w / 2, to.y + to.h / 2], e);
    var co = Math.cos(r), si = Math.sin(r);
    function pt(q) { var x = (q[0] - F[0]) * s, y = (q[1] - F[1]) * s; return [scr[0] + x * co - y * si, scr[1] + x * si + y * co]; }
    return { e: e, s: s, s0: from.s, pt: pt, lobePt: function (x, y) { return pt(LOBE.G(x, y)); },
      apply: function (c) { c.translate(scr[0], scr[1]); c.rotate(r); c.scale(s, s); c.translate(-F[0], -F[1]); } };
  }
  /* the kidney through the camera: the other lobes veiled from the start of the move, the lobe's stripes giving way to its tubules
     and its small arteries growing their glomeruli as it grows */
  function scene(c, k, o) {
    o = o || {}; var la = seg(k.e, .42, .82);
    c.save(); k.apply(c);
    SW = Math.pow(k.s0 / k.s, .85);
    draw(c, { ticks: 1 - la, stripes: function (i) { return i === 6 ? 1 - la : 1; }, light: o.light });
    SW = 1;
    drawLobe(c, la, o);
    veil(c, seg(k.e, .04, .45));
    c.restore();
  }

  global.ExKidney = { FRAME: FRAME, draw: draw, lobe: LOBE, cam: cam, scene: scene, pyr: pyr,
    /* the renal artery and vein from outside the hilum inwards, and the ureter's middle line from the pelvis down: the ways a
       particle takes in station 1's kidney window (9 Dec 2026) */
    ways: { artIn: VES.artIn, veinIn: VES.veinIn, ureter: [[500, 492], [536, 496], [592, 518], [650, 580], [696, 660], [722, 760], [736, 880], [742, 1010]] },
    /* places to name, in the kidney's own units: a point in each part, chosen so that a name's line reaches it crossing nothing
       it should not */
    spot: { cortex: onNormal(O.at(O.near([20, 520])), TC / 2, 0), ureter: [736, 900],
      /* named level from the side: the line leaves through the upper lip's cortex, above the renal vessels, crossing no pyramid */
      pelvisSide: [430, 402] } };
})(window);
