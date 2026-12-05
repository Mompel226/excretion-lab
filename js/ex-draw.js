/* ============================================================
   ex-draw.js — the Excretion Lab's small drawing helpers, from the Membrane Lab's kit (memory: one drawing vocabulary in a lab):
   the easing and timing helpers every picture and film uses, a rounded window with its ground and edge, and (5 Dec 2026) the lines,
   vessels, walls of cells, nucleus, membrane and plasma every drawn picture is built from. The particles are
   js/ex-parts.js, the body js/ex-art.js. (The Membrane Lab's molecule sprites and mitochondrion stay in that lab: nothing
   here draws them.)
   ============================================================ */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2;
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp(k) { return k < 0 ? 0 : k > 1 ? 1 : k; }
  function ease(k) { k = clamp(k); return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function seg(t, a, b) { return t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); }
  var C = { edge: 'rgba(176,212,240,.28)' };

  /* ---------- a window: its rounded edge, its ground ---------- */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  }
  function ground(c, x, y, w, h, top, bottom) {
    var lg = c.createLinearGradient(0, y, 0, y + h);
    lg.addColorStop(0, top); lg.addColorStop(1, bottom);
    c.fillStyle = lg; c.fillRect(x, y, w, h);
  }
  function frame(c, x, y, w, h, r, paint) {
    c.save(); rr(c, x, y, w, h, r); c.clip(); paint(); c.restore();
    c.save(); rr(c, x, y, w, h, r); c.strokeStyle = C.edge; c.lineWidth = 1.2; c.stroke(); c.restore();
  }


  /* ======================================================================= lines, vessels and walls of cells
     (5 Dec 2026, Daniel: "the vessels, the junctions ... look simple ... not done with detail and care"). Every vessel and tubule
     drawn for this lab is built from a smooth line: a vessel has a wall, a lumen with depth and corners that are curves; the wall
     of a tubule is a row of cells, each with its boundary and its nucleus; a cell has a membrane and a nucleus with its envelope.
     One vocabulary for every film and picture. */
  var LIGHT = [.34, -.94];   /* the light comes from the upper right, in every picture */
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }
  /* a dense line through the points P (Catmull-Rom), n samples a span */
  function smooth(P, n) {
    n = n || 10; var out = [], m = P.length;
    function ext(a, b) { return [2 * a[0] - b[0], 2 * a[1] - b[1]]; }
    for (var i = 0; i < m - 1; i++) {
      var p0 = i ? P[i - 1] : ext(P[0], P[1]), p1 = P[i], p2 = P[i + 1], p3 = i + 2 < m ? P[i + 2] : ext(P[m - 1], P[m - 2]);
      for (var k = 0; k < n; k++) {
        var t = k / n, t2 = t * t, t3 = t2 * t, q = [0, 0];
        for (var d = 0; d < 2; d++) q[d] = .5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3);
        out.push(q);
      }
    }
    out.push([P[m - 1][0], P[m - 1][1]]);
    return out;
  }
  /* the corners of the line P turned into arcs of radius r (a number, or one for each corner) */
  function rounded(P, r) {
    var out = [[P[0][0], P[0][1]]];
    for (var i = 1; i < P.length - 1; i++) {
      var A = P[i - 1], B = P[i], Cc = P[i + 1], ux = A[0] - B[0], uy = A[1] - B[1], vx = Cc[0] - B[0], vy = Cc[1] - B[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
      ux /= lu; uy /= lu; vx /= lv; vy /= lv;
      var phi = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy))), r0 = typeof r === 'number' ? r : r[i - 1];
      if (phi > Math.PI - .02 || !(r0 > 0)) { out.push([B[0], B[1]]); continue; }
      var d = Math.min(r0 / Math.tan(phi / 2), lu / 2, lv / 2), rad = d * Math.tan(phi / 2), bx = ux + vx, by = uy + vy, bl = Math.hypot(bx, by), hh = rad / Math.sin(phi / 2);
      var ox = B[0] + bx / bl * hh, oy = B[1] + by / bl * hh, a0 = Math.atan2(B[1] + uy * d - oy, B[0] + ux * d - ox), a1 = Math.atan2(B[1] + vy * d - oy, B[0] + vx * d - ox), da = a1 - a0;
      while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
      var n = Math.max(4, Math.ceil(Math.abs(da) * rad / 2));
      for (var k = 0; k <= n; k++) out.push([ox + rad * Math.cos(a0 + da * k / n), oy + rad * Math.sin(a0 + da * k / n)]);
    }
    out.push([P[P.length - 1][0], P[P.length - 1][1]]);
    return out;
  }
  /* points on a circle, from a0 to a1 degrees (0 is to the right, 90 is down) */
  function arcPts(cx, cy, r, a0, a1, stepDeg) {
    var o = [], n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (stepDeg || 8)));
    for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return o;
  }
  /* the line P sampled every `step` along itself: its length, the point a fraction along it and the normal there (the normal points
     to the right of the line's direction: down, for a line drawn to the right), and the same line moved sideways */
  function line(P, step) {
    step = step || 3; var L = [0], i;
    for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    var T = L[L.length - 1], n = Math.max(2, Math.round(T / step)), pts = [], j = 1;
    for (i = 0; i <= n; i++) { var w = T * i / n; while (j < P.length - 1 && L[j] < w) j++; var q = (w - L[j - 1]) / (L[j] - L[j - 1] || 1); pts.push([lerp(P[j - 1][0], P[j][0], q), lerp(P[j - 1][1], P[j][1], q)]); }
    var N = pts.map(function (p, k) { var a = pts[Math.max(0, k - 1)], b = pts[Math.min(n, k + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [-ty / l, tx / l]; });
    return { pts: pts, nrm: N, len: T, n: n,
      /* [x, y, normal x, normal y] a fraction u along the line */
      at: function (u) { var f = clamp(u) * n, k = Math.min(n - 1, Math.floor(f)), q = f - k; return [lerp(pts[k][0], pts[k + 1][0], q), lerp(pts[k][1], pts[k + 1][1], q), lerp(N[k][0], N[k + 1][0], q), lerp(N[k][1], N[k + 1][1], q)]; },
      /* the direction of the line there, as an angle */
      dir: function (u) { var a = this.at(u); return Math.atan2(-a[2], a[3]); },
      /* the fraction of the line nearest to a point */
      near: function (q) { var best = 0, bd = 1e12; pts.forEach(function (p, k) { var d = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]); if (d < bd) { bd = d; best = k; } }); return best / n; },
      /* the line moved sideways by d (a number, or a function of the fraction along it and the point there) */
      /* the part of the line between two fractions, as a line of its own */
      part: function (u0, u1) { return line(pts.slice(Math.round(clamp(u0) * n), Math.round(clamp(u1) * n) + 1), step); },
      aside: function (d) { return pts.map(function (p, k) { var v = typeof d === 'function' ? d(k / n, p) : d; return [p[0] + N[k][0] * v, p[1] + N[k][1] * v]; }); } };
  }
  /* a path along the points A and, if given, back along B (the space between two lines) */
  function trace(c, A, B) {
    c.beginPath(); A.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
    if (B) { for (var i = B.length - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); }
  }
  /* blood vessels: each {ln: a line, w: its width (a number, or a function as in aside), fill: its own lumen colour or gradient,
     rim: false for none}. Drawn layer by layer (every wall, then every lumen, then the light), so vessels that meet or cross join as
     one network: the knot of the glomerulus, a branch. A lumen is darker towards its two sides and lighter where the light falls */
  function vessels(c, list, col) {
    var wall = col.wallW == null ? 1.6 : col.wallW;
    function half(v) { return typeof v.w === 'function' ? function (f, p) { return v.w(f, p) / 2; } : function () { return v.w / 2; }; }
    list.forEach(function (v) { var h = half(v); trace(c, v.ln.aside(function (f, p) { return -h(f, p) - wall; }), v.ln.aside(function (f, p) { return h(f, p) + wall; })); c.fillStyle = col.wall; c.fill(); });
    list.forEach(function (v) { var h = half(v); trace(c, v.ln.aside(function (f, p) { return -h(f, p); }), v.ln.aside(h)); c.fillStyle = v.fill || col.fill; c.fill(); });
    list.forEach(function (v) {
      if (v.rim === false) return; var h = half(v);
      [[1, .9, .09], [1, .78, .07], [1, .64, .055], [1, .48, .04]].forEach(function (b) { c.fillStyle = 'rgba(24,4,14,' + b[2] + ')'; [-1, 1].forEach(function (sd) { trace(c, v.ln.aside(function (f, p) { return sd * h(f, p) * b[0]; }), v.ln.aside(function (f, p) { return sd * h(f, p) * b[1]; })); c.fill(); }); });
    });
    list.forEach(function (v) {
      var h = half(v), Nn = v.ln.nrm, n = v.ln.n;
      function mid(f) { var k = Math.round(f * n); return (Nn[k][0] * LIGHT[0] + Nn[k][1] * LIGHT[1]) * .44; }
      c.fillStyle = 'rgba(255,255,255,' + (col.shine == null ? .15 : col.shine) / 3 + ')';
      [.24, .16, .08].forEach(function (hw) { trace(c, v.ln.aside(function (f, p) { return h(f, p) * (mid(f) - hw); }), v.ln.aside(function (f, p) { return h(f, p) * (mid(f) + hw); })); c.fill(); });
    });
  }
  /* a wall one cell thick. face: the line of its face on the lumen; th: its thickness, grown to the right of the line (+) or to its
     left (-), a number or a function (as in aside); size: the length of one cell. Each cell has its boundary and its nucleus */
  function cellWall(c, face, th, size, col) {
    var T = typeof th === 'function' ? th : function () { return th; }, out = face.aside(T), n = Math.max(1, Math.round(face.len / size)), k, a, t;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    trace(c, face.pts, out); c.fillStyle = col.fill; c.fill();
    trace(c, face.aside(function (f, p) { return T(f, p) * .1; }), face.aside(function (f, p) { return T(f, p) * .48; })); c.fillStyle = col.light || 'rgba(255,255,255,.17)'; c.fill();
    c.strokeStyle = col.line; c.lineWidth = col.lineW || .9; c.beginPath();
    for (k = 1; k < n; k++) { a = face.at(k / n); t = T(k / n, a); c.moveTo(a[0], a[1]); c.lineTo(a[0] + a[2] * t, a[1] + a[3] * t); }
    c.stroke();
    c.fillStyle = col.nucleus;
    for (k = 0; k < n; k++) { a = face.at((k + .5) / n); t = T((k + .5) / n, a); var m = Math.abs(t); c.beginPath(); c.ellipse(a[0] + a[2] * t * .54, a[1] + a[3] * t * .54, Math.min(size * .2, m * .62), m * .23, Math.atan2(-a[2], a[3]), 0, TAU); c.fill(); }
    trace(c, out); c.strokeStyle = col.edge; c.lineWidth = col.edgeW || 1.3; c.stroke();
    trace(c, face.pts); c.strokeStyle = col.inner || col.edge; c.lineWidth = 1; c.stroke();
    /* its two ends, closed */
    [0, 1].forEach(function (e) { a = face.at(e); t = T(e, a); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + a[2] * t, a[1] + a[3] * t); c.strokeStyle = col.edge; c.lineWidth = col.edgeW || 1.3; c.stroke(); });
    c.restore();
  }
  /* a nucleus: its envelope (two lines), a lighter side where the light falls, and its nucleolus */
  function nucleus(c, x, y, rx, ry, rot, col) {
    col = col || {};
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    var g = c.createRadialGradient(rx * .3, -ry * .35, rx * .1, 0, 0, Math.max(rx, ry));
    g.addColorStop(0, col.light || '#B79BC4'); g.addColorStop(1, col.fill || '#8E6CA0');
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fillStyle = g; c.fill();
    c.strokeStyle = col.edge || '#4E2F5E'; c.lineWidth = Math.max(1.2, rx * .13); c.stroke();
    c.beginPath(); c.ellipse(0, 0, rx * .86, ry * .86, 0, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = Math.max(.6, rx * .04); c.stroke();
    c.beginPath(); c.ellipse(-rx * .22, ry * .18, rx * .26, ry * .26, 0, 0, TAU); c.fillStyle = col.nucleolus || '#5B3A70'; c.fill();
    c.restore();
  }
  /* a mitochondrion: longer than it is wide, two membranes, the inner one folded into cristae that reach in from each side in turn */
  function mito(c, x, y, len, wid, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.lineJoin = 'round'; c.lineCap = 'round';
    var r = wid / 2, hl = len / 2, i0 = wid * .17, n = Math.max(3, Math.round(len / (wid * .55))), k;
    rr(c, -hl, -r, len, wid, r); c.fillStyle = '#E39A6A'; c.fill(); c.strokeStyle = '#8A4A22'; c.lineWidth = Math.max(1, wid * .1); c.stroke();
    rr(c, -hl + i0, -r + i0, len - 2 * i0, wid - 2 * i0, r - i0); c.fillStyle = '#F7CFAA'; c.fill(); c.strokeStyle = '#A85C2C'; c.lineWidth = Math.max(.7, wid * .075); c.stroke();
    c.beginPath();
    for (k = 1; k < n; k++) { var cx = -hl + len * k / n, up = k % 2 ? -1 : 1; c.moveTo(cx, up * (r - i0)); c.lineTo(cx, -up * (r - i0) * .3); }
    c.stroke(); c.restore();
  }
  /* a cell membrane along the points P (closed): a dark line with a pale middle, so it reads as a layer with thickness */
  function membrane(c, P, w, col, open) {
    col = col || {};
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    trace(c, P); if (!open) c.closePath(); c.strokeStyle = col.edge || '#8A4E3A'; c.lineWidth = w; c.stroke();
    trace(c, P); if (!open) c.closePath(); c.strokeStyle = col.mid || '#F4D2BE'; c.lineWidth = w * .36; c.stroke();
    c.restore();
  }
  /* blood plasma in a window: deeper towards its edges, so the window reads as a depth of liquid, never a flat card */
  function plasma(c, x, y, w, h, col) {
    col = col || ['#7A2F31', '#571F26'];
    var g = c.createRadialGradient(x + w * .55, y + h * .38, Math.min(w, h) * .1, x + w * .5, y + h * .5, Math.max(w, h) * .75);
    g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); c.fillStyle = g; c.fillRect(x, y, w, h);
  }

  global.ExDraw = { C: C, rr: rr, ground: ground, frame: frame, lerp: lerp, clamp: clamp, ease: ease, seg: seg, TAU: TAU,
    LIGHT: LIGHT, sstep: sstep, smooth: smooth, rounded: rounded, arcPts: arcPts, line: line, trace: trace, vessels: vessels, cellWall: cellWall, nucleus: nucleus, mito: mito, membrane: membrane, plasma: plasma };
})(window);
