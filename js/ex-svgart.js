/* ============================================================
   ex-svgart.js — Servier Medical Art's drawings (CC BY 4.0, adapted), drawn from their own vector shapes.

   Each drawing (assets/photos/sv-*.svg, cut from the Urinary system kit by labs/excretion-lab-source/servier-build/tosvg.py)
   is read once, and every shape becomes a Path2D with its own fill, stroke and opacity, so the canvas draws exactly what the
   SVG draws, at any size. A PART is a set of the drawing's own shapes (chosen by colour, by number, and cut by a straight
   line where a tube changes its name): lighting a part fills exactly those shapes, all of them, never a round spot near them
   (memory highlight-the-exact-part). A cut is a straight line across the tube (a branching part "ends where it divides").

     SvgArt.load(name)        the drawing assets/photos/sv-<name>.svg; .ok once it has arrived; SvgArt.on(f) is told
     art.draw(c, x, y, s, a)  the whole drawing, its top left at x, y, s pixels for each of its units
     art.part(c, x, y, s, part, rgb, a)   one part, filled with light (rgb), over the drawing
     art.dim(c, x, y, s, part, a, rgb)    everything but the part veiled (a wash, dark unless rgb is given: on a white card a white one,
                                          so the rest fades into the card instead of greying a box)
     art.box(part)            the part's box in the drawing's units, for its name's line
   ============================================================ */
(function (global) {
  'use strict';
  var ARTS = {}, listeners = [];
  function on(f) { listeners.push(f); }
  function load(name) {
    if (ARTS[name]) return ARTS[name];
    var art = { name: name, ok: false, w: 0, h: 0, shapes: [] };
    ARTS[name] = art;
    fetch('assets/photos/sv-' + name + '.svg').then(function (r) { return r.text(); }).then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, 'image/svg+xml'), svg = doc.documentElement, vb = (svg.getAttribute('viewBox') || '0 0 1 1').split(/\s+/).map(Number);
      art.w = vb[2]; art.h = vb[3];
      Array.prototype.forEach.call(svg.querySelectorAll('path'), function (p, i) {
        var d = p.getAttribute('d'); if (!d) return;
        var nums = d.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || [], xs = [], ys = [];
        for (var k = 0; k + 1 < nums.length; k += 2) { xs.push(+nums[k]); ys.push(+nums[k + 1]); }
        art.shapes.push({ i: i, path: new Path2D(d), fill: p.getAttribute('fill') || 'none', stroke: p.getAttribute('stroke') || 'none',
          sw: +(p.getAttribute('stroke-width') || 0), op: +(p.getAttribute('opacity') || p.getAttribute('fill-opacity') || 1), so: +(p.getAttribute('stroke-opacity') || 1),
          rule: p.getAttribute('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero', lj: p.getAttribute('stroke-linejoin') || 'miter', lc: p.getAttribute('stroke-linecap') || 'butt',
          box: xs.length ? [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)] : [0, 0, 0, 0] });
      });
      art.ok = true;
      listeners.slice().forEach(function (f) { f(name); });
    }).catch(function () {});
    return art;
  }
  function paint(c, sh, g) {
    var m = g == null ? 1 : g;
    if (sh.fill !== 'none') { c.globalAlpha = sh.op * m; c.fillStyle = sh.fill; c.fill(sh.path, sh.rule); }
    if (sh.stroke !== 'none' && sh.sw > 0) { c.globalAlpha = sh.so * m; c.strokeStyle = sh.stroke; c.lineWidth = sh.sw; c.lineJoin = sh.lj; c.lineCap = sh.lc; c.stroke(sh.path); }
  }
  /* which shapes a part takes: { fills: [...], idx: [...], not: [...], cut: [x0, y0, x1, y1] (keep this box), boxIn: [..] (the shape's box must lie in it) } */
  function pick(art, part) {
    if (!part) return [];
    return art.shapes.filter(function (sh) {
      if (part.not && part.not.indexOf(sh.i) >= 0) return false;
      if (part.idx && part.idx.indexOf(sh.i) >= 0) return true;
      if (!part.fills || part.fills.indexOf(sh.fill) < 0) return false;
      if (part.boxIn) { var b = sh.box, q = part.boxIn; if (b[0] < q[0] || b[1] < q[1] || b[2] > q[2] || b[3] > q[3]) return false; }
      return true;
    });
  }
  /* cut: one rectangle [x0, y0, x1, y1], or several (a part that no single rectangle holds: the nephron's distal tubule) */
  function clipCut(c, part) { if (part && part.cut) { var Q = Array.isArray(part.cut[0]) ? part.cut : [part.cut]; c.beginPath(); Q.forEach(function (q) { c.rect(q[0], q[1], q[2] - q[0], q[3] - q[1]); }); c.clip(); } }
  function proto(art) {
    art.draw = function (c, x, y, s, a) {
      if (!art.ok) return;
      c.save(); c.translate(x, y); c.scale(s, s); var g = a == null ? 1 : a;
      art.shapes.forEach(function (sh) { paint(c, sh, g); });
      c.restore();
    };
    art.part = function (c, x, y, s, part, rgb, a) {
      if (!art.ok || !(a > .01)) return;
      var list = pick(art, part);
      c.save(); c.translate(x, y); c.scale(s, s); clipCut(c, part);
      c.globalAlpha = a; c.fillStyle = 'rgba(' + rgb + ',' + (part.fillA || .62) + ')'; c.strokeStyle = 'rgba(' + rgb + ',1)'; c.lineWidth = 1.6 / s; c.lineJoin = 'round';
      /* the light tints the part (multiply), so its own lines and stripes stay seen: a flat fill had wiped out the pyramids'
         striations (the animator's review, 5 Dec 2026); `lines: false` keeps the flat fill (a red tube lit red) */
      if (part.lines !== false) c.globalCompositeOperation = 'multiply';
      if (!part.keep) list.forEach(function (sh) { if (sh.fill !== 'none') c.fill(sh.path, sh.rule); });
      c.globalCompositeOperation = 'source-over';
      list.forEach(function (sh) { if (sh.fill !== 'none') c.stroke(sh.path); });
      c.restore();
    };
    /* a veil over the whole drawing, with the part's own shapes cut out of it, so the part stays bright and the rest darkens */
    art.dim = function (c, x, y, s, part, a, rgb) {
      if (!art.ok || !(a > .01)) return;
      var list = pick(art, part);
      c.save(); c.translate(x, y); c.scale(s, s);
      var veil = new Path2D(); veil.rect(0, 0, art.w, art.h);
      c.fillStyle = 'rgba(' + (rgb || '8,16,24') + ',' + a + ')';
      /* the part, cut by its line, is left clear: draw the veil everywhere, then repaint the part's shapes on top */
      c.fill(veil);
      c.save(); clipCut(c, part); list.forEach(function (sh) { c.save(); paint(c, sh); c.restore(); }); c.restore();
      c.restore();
    };
    art.box = function (part) {
      var list = pick(art, part), b = [1e9, 1e9, -1e9, -1e9];
      list.forEach(function (sh) { b[0] = Math.min(b[0], sh.box[0]); b[1] = Math.min(b[1], sh.box[1]); b[2] = Math.max(b[2], sh.box[2]); b[3] = Math.max(b[3], sh.box[3]); });
      if (part && part.cut) { var Q = Array.isArray(part.cut[0]) ? part.cut : [part.cut], q = [Math.min.apply(null, Q.map(function (r) { return r[0]; })), Math.min.apply(null, Q.map(function (r) { return r[1]; })), Math.max.apply(null, Q.map(function (r) { return r[2]; })), Math.max.apply(null, Q.map(function (r) { return r[3]; }))]; b = [Math.max(b[0], q[0]), Math.max(b[1], q[1]), Math.min(b[2], q[2]), Math.min(b[3], q[3])]; }
      return b;
    };
    return art;
  }
  global.SvgArt = { load: function (n) { return proto(load(n)); }, on: on };
})(window);
