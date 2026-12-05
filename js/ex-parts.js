/* ============================================================
   ex-parts.js — the Excretion Lab's particles: ONE shape and ONE colour for each substance, at every scale, in every
   film and picture (the shared colours of Topic 13: docs/prompts/excretion-lab.md, "One set of colours").

     urea          a pink diamond                       #F472B6, edge #8A1E58
     amino acid    a green bead with a small pink knob: the knob is its amino group, the nitrogen-containing part,
                   so its pink is urea's pink           bead #6FD08C, edge #185C2C
     protein       a folded chain of the same green beads, each KEEPING its pink knob: a protein IS a chain of amino acids, and
                   their nitrogen stays in the chain; only deamination takes a knob off (the plan's One set of colours; the
                   main session, 5 Dec 2026: a chain without knobs made assimilation look like deamination)
     ammonia       the pink knob on its own, as it leaves the amino acid
     glucose       an amber hexagon, its ring           #FFC95C, edge #8A5A00 (the sugars of the Membrane and Molecules Labs)
     ions          a small silver dot                   #E2E8F0, edge #475569
     water         the liquid itself (a blue space); in a close-up, a few water molecules: one red oxygen, two white
                   hydrogens (the Membrane Lab's)
     red blood cell  a red disc with a paler middle    #E8453F, edge #7A1E21
     white blood cell  off-white, with its grey-blue nucleus
     carbon dioxide  a blue dot                        #58A6FF, edge #1E4E8C (the Gas Exchange Lab's)
     undigested food  a brown fleck                    #8B5A2B
   No formula and no charge is drawn on a particle: formulas go in the key and the text (Daniel, Enzymes Lab, 29 Nov 2026).
   The same shapes are the films' key swatches (WKit.sw), so the key shows exactly what the picture draws.
   ============================================================ */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2;
  var C = {
    urea: '#F472B6', ureaE: '#8A1E58', aa: '#6FD08C', aaE: '#185C2C', glu: '#FFC95C', gluE: '#8A5A00', gluF: 'rgba(255,201,92,.30)',
    ion: '#E2E8F0', ionE: '#475569', rbc: '#E8453F', rbcE: '#7A1E21', rbcIn: '#F27467', wbc: '#F4F1EA', wbcE: '#8A94A3', wbcN: '#7C8BA1',
    co2: '#58A6FF', co2E: '#1E4E8C', food: '#8B5A2B', foodE: '#4A2E14', o: '#FF7468', h: '#FFFFFF'
  };
  function put(c, a, f) { if (a != null && a < 1) { if (a <= .01) return; c.save(); c.globalAlpha *= a; f(); c.restore(); } else f(); }
  function ln(c, w) { c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; }

  /* urea: a diamond, s its half-height */
  function urea(c, x, y, s, a) {
    put(c, a, function () {
      c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * .78, y); c.lineTo(x, y + s); c.lineTo(x - s * .78, y); c.closePath();
      c.fillStyle = C.urea; c.fill(); ln(c, Math.max(.8, s * .2)); c.strokeStyle = C.ureaE; c.stroke();
    });
  }
  /* the amino group (or ammonia, once it has left): a small pink ball */
  function knob(c, x, y, s, a) {
    put(c, a, function () { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = C.urea; c.fill(); ln(c, Math.max(.7, s * .28)); c.strokeStyle = C.ureaE; c.stroke(); });
  }
  /* an amino acid: the bead, and its knob at angle `ka` (null: no knob). `rest`: the rest of an amino acid once its amino group has
     gone (deaminated), a muted grey-green, so it never looks like a bead of a protein (audit 4, 4 Dec 2026) */
  function amino(c, x, y, s, a, ka, rest) {
    put(c, a, function () {
      if (ka != null) { var kx = x + Math.cos(ka) * s * 1.05, ky = y + Math.sin(ka) * s * 1.05; c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); ln(c, Math.max(.8, s * .22)); c.strokeStyle = C.aaE; c.stroke(); knob(c, kx, ky, s * .46, 1); }
      c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = rest ? '#A7B8A2' : C.aa; c.fill(); ln(c, Math.max(.8, s * .2)); c.strokeStyle = rest ? '#5C6B58' : C.aaE; c.stroke();
      c.beginPath(); c.arc(x - s * .3, y - s * .34, s * .3, 0, TAU); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
    });
  }
  /* a protein: n beads joined in a folded chain (`seed` fixes its fold); the chain's links show it is made of amino acids, and each bead
     keeps its amino group's pink knob, turned away from the fold (drawn first, so a bead never hides behind a knob) */
  var FOLD = {};
  function foldOf(n, seed) {
    var key = n + '|' + seed; if (FOLD[key]) return FOLD[key];
    var s = seed * 9301 + 49297, r = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    var P = [[0, 0]], ang = r() * TAU;
    for (var i = 1; i < n; i++) {
      var ok = false;
      for (var tries = 0; tries < 24 && !ok; tries++) {
        var aa = ang + (r() - .5) * 2.2, q = [P[i - 1][0] + Math.cos(aa) * 1.9, P[i - 1][1] + Math.sin(aa) * 1.9];
        ok = P.every(function (p, j) { return j === i - 1 || (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) > 3.2; });
        if (ok) { P.push(q); ang = aa; }
      }
      if (!ok) { ang += 1.3; P.push([P[i - 1][0] + Math.cos(ang) * 1.9, P[i - 1][1] + Math.sin(ang) * 1.9]); }
    }
    var cx = 0, cy = 0; P.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= n; cy /= n;
    return (FOLD[key] = P.map(function (p) { return [p[0] - cx, p[1] - cy]; }));
  }
  function protein(c, x, y, s, a, n, seed, rot) {
    var P = foldOf(n || 9, seed || 1), cs = Math.cos(rot || 0), sn = Math.sin(rot || 0);
    put(c, a, function () {
      var Q = P.map(function (p) { return [x + (p[0] * cs - p[1] * sn) * s * .5, y + (p[0] * sn + p[1] * cs) * s * .5]; });
      c.beginPath(); Q.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); ln(c, Math.max(1, s * .22)); c.strokeStyle = C.aaE; c.stroke();
      var r = s * .42, m = Q.length;
      Q.forEach(function (q, i) {
        var q0 = Q[Math.max(0, i - 1)], q1 = Q[Math.min(m - 1, i + 1)], tx = q1[0] - q0[0], ty = q1[1] - q0[1], L = Math.hypot(tx, ty) || 1, nx = -ty / L, ny = tx / L, d = nx * (q[0] - x) + ny * (q[1] - y);
        if (d < 0 || (Math.abs(d) < r * .2 && i % 2)) { nx = -nx; ny = -ny; }
        var kr = Math.max(r * .5, 1.3), kd = r * 1.1 + (kr - r * .5) * .8, kx = q[0] + nx * kd, ky = q[1] + ny * kd;   /* never smaller than can be seen */
        c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(kx, ky); ln(c, Math.max(.6, r * .22)); c.strokeStyle = C.aaE; c.stroke(); knob(c, kx, ky, kr, 1);
      });
      Q.forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fillStyle = C.aa; c.fill(); ln(c, Math.max(.6, s * .1)); c.strokeStyle = C.aaE; c.stroke(); });
    });
  }
  /* glucose: its ring, a hexagon, s its radius */
  function glucose(c, x, y, s, a, rot) {
    put(c, a, function () {
      c.beginPath();
      for (var i = 0; i < 6; i++) { var t = (rot || 0) + i * TAU / 6; c[i ? 'lineTo' : 'moveTo'](x + s * Math.cos(t), y + s * Math.sin(t)); }
      c.closePath(); c.fillStyle = C.gluF; c.fill(); ln(c, Math.max(1.2, s * .32)); c.strokeStyle = C.gluE; c.stroke(); ln(c, Math.max(.8, s * .2)); c.strokeStyle = C.glu; c.stroke();
    });
  }
  function ion(c, x, y, s, a) {
    put(c, a, function () { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = C.ion; c.fill(); ln(c, Math.max(.6, s * .3)); c.strokeStyle = C.ionE; c.stroke(); });
  }
  function co2(c, x, y, s, a) {
    put(c, a, function () { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = C.co2; c.fill(); ln(c, Math.max(.6, s * .28)); c.strokeStyle = C.co2E; c.stroke(); });
  }
  /* a water molecule (close-ups only): one red oxygen, two white hydrogens at their true angle */
  function water(c, x, y, s, a, rot) {
    put(c, a, function () {
      var r0 = rot || 0;
      [[-0.91, .66], [0.91, .66]].forEach(function (d) {
        var hx = x + (d[0] * Math.cos(r0) - d[1] * Math.sin(r0)) * s, hy = y + (d[0] * Math.sin(r0) + d[1] * Math.cos(r0)) * s;
        c.beginPath(); c.arc(hx, hy, s * .58, 0, TAU); c.fillStyle = C.h; c.fill(); ln(c, Math.max(.5, s * .12)); c.strokeStyle = '#94A6B6'; c.stroke();
      });
      c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = C.o; c.fill(); ln(c, Math.max(.5, s * .12)); c.strokeStyle = '#B83A34'; c.stroke();
    });
  }
  /* a red blood cell seen from above (a disc with a paler, thinner middle) or from the side (a bar with round ends), s its radius */
  function rbc(c, x, y, s, a, rot, side) {
    put(c, a, function () {
      c.save(); c.translate(x, y); c.rotate(rot || 0);
      var g;
      if (side) {
        /* from the side, whole: its thick rim is all that shows (the thin middle is seen only when a cell is cut), so its outline
           is a bar with round ends, a third as thick as the cell is wide, a little flatter along its two faces */
        var h = s * .34, p = s * .29;
        c.beginPath(); c.moveTo(-s, 0); c.bezierCurveTo(-s, -h * 1.34, -s * .5, -h * 1.02, 0, -p); c.bezierCurveTo(s * .5, -h * 1.02, s, -h * 1.34, s, 0);
        c.bezierCurveTo(s, h * 1.34, s * .5, h * 1.02, 0, p); c.bezierCurveTo(-s * .5, h * 1.02, -s, h * 1.34, -s, 0); c.closePath();
        g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, '#F2655A'); g.addColorStop(1, '#CF3631');
      } else {
        /* from above: its thin middle is paler, shading out to its thick rim */
        c.beginPath(); c.ellipse(0, 0, s, s * .92, 0, 0, TAU);
        g = c.createRadialGradient(0, 0, s * .08, 0, 0, s); g.addColorStop(0, C.rbcIn); g.addColorStop(.3, '#EE665B'); g.addColorStop(.58, C.rbc); g.addColorStop(1, '#CF3631');
      }
      c.fillStyle = g; c.fill(); ln(c, Math.max(.7, s * .12)); c.strokeStyle = C.rbcE; c.stroke();
      c.restore();
    });
  }
  /* a piece of undigested food (fibre), never inside a cell */
  function food(c, x, y, s, a, rot) {
    put(c, a, function () {
      c.save(); c.translate(x, y); c.rotate(rot || 0);
      c.beginPath(); c.moveTo(-s, -s * .3); c.lineTo(-s * .2, -s * .55); c.lineTo(s * .9, -s * .25); c.lineTo(s, s * .3); c.lineTo(0, s * .5); c.lineTo(-s * .8, s * .3); c.closePath();
      c.fillStyle = C.food; c.fill(); ln(c, Math.max(.6, s * .16)); c.strokeStyle = C.foodE; c.stroke(); c.restore();
    });
  }

  /* the key's samples: the same shapes, drawn as svg (WKit.keyOf reads WKit.sw) */
  var SW = {
    ureaD: '<path fill="#F472B6" stroke="#8A1E58" stroke-width="1.1" stroke-linejoin="round" d="M14 1.4L18.4 7L14 12.6L9.6 7Z"/>',
    amino: '<path stroke="#185C2C" stroke-width="1.1" d="M13 7L18.6 3.6"/><circle fill="#F472B6" stroke="#8A1E58" stroke-width=".8" cx="19.6" cy="3" r="2.3"/><circle fill="#6FD08C" stroke="#185C2C" stroke-width="1" cx="12" cy="7.6" r="4.4"/>',
    deam: '<circle fill="#A7B8A2" stroke="#5C6B58" stroke-width="1" cx="14" cy="7" r="4.4"/>',
    ammonia: '<circle fill="#F472B6" stroke="#8A1E58" stroke-width=".9" cx="14" cy="7" r="3"/>',
    protein: '<path fill="none" stroke="#185C2C" stroke-width="1.2" d="M4 9L8 5L12.5 8L17 5L21 8.5L25 6"/><path stroke="#185C2C" stroke-width=".8" d="M4 9V11.8M8 5V2.2M12.5 8V10.8M17 5V2.2M21 8.5V11.3M25 6V3.2"/><g fill="#F472B6" stroke="#8A1E58" stroke-width=".6"><circle cx="4" cy="11.8" r="1.3"/><circle cx="8" cy="2.2" r="1.3"/><circle cx="12.5" cy="10.8" r="1.3"/><circle cx="17" cy="2.2" r="1.3"/><circle cx="21" cy="11.3" r="1.3"/><circle cx="25" cy="3.2" r="1.3"/></g><g fill="#6FD08C" stroke="#185C2C" stroke-width=".7"><circle cx="4" cy="9" r="2.4"/><circle cx="8" cy="5" r="2.4"/><circle cx="12.5" cy="8" r="2.4"/><circle cx="17" cy="5" r="2.4"/><circle cx="21" cy="8.5" r="2.4"/><circle cx="25" cy="6" r="2.4"/></g>',
    gluH: '<path fill="rgba(255,201,92,.30)" stroke="#8A5A00" stroke-width="2" stroke-linejoin="round" d="M10.6 2.6L17.4 2.6L20.8 7L17.4 11.4L10.6 11.4L7.2 7Z"/><path fill="none" stroke="#FFC95C" stroke-width="1.2" stroke-linejoin="round" d="M10.6 2.6L17.4 2.6L20.8 7L17.4 11.4L10.6 11.4L7.2 7Z"/>',
    ionS: '<circle fill="#E2E8F0" stroke="#475569" stroke-width="1" cx="14" cy="7" r="2.8"/>',
    rbcD: '<ellipse fill="#E8453F" stroke="#7A1E21" stroke-width="1" cx="14" cy="7" rx="6.4" ry="5.6"/><ellipse fill="#F27467" cx="14" cy="7" rx="2.7" ry="2.3"/>',
    co2d: '<circle fill="#58A6FF" stroke="#1E4E8C" stroke-width="1" cx="14" cy="7" r="3.2"/>',
    foodF: '<path fill="#8B5A2B" stroke="#4A2E14" stroke-width=".9" d="M8.5 5.6L12.6 4.2L18.8 5.5L19.5 8.6L14 9.8L9.4 8.6Z"/>',
    h2o: '<circle fill="#FFFFFF" stroke="#94A6B6" stroke-width=".5" cx="10.4" cy="9.2" r="2.3"/><circle fill="#FFFFFF" stroke="#94A6B6" stroke-width=".5" cx="17.6" cy="9.2" r="2.3"/><circle fill="#FF7468" stroke="#B83A34" stroke-width=".5" cx="14" cy="6.6" r="3.9"/>',
    liquid: '<rect fill="#2A6E9A" stroke="#7FC0E6" stroke-width="1" x="5" y="2.5" width="18" height="9" rx="3"/>',
    urineL: '<rect fill="#E9D46A" stroke="#8A6A12" stroke-width="1" x="5" y="2.5" width="18" height="9" rx="3"/>',
    carrier: '<rect fill="#37D3B0" stroke="#0D7A65" stroke-width="1" x="8.4" y="1.8" width="4.8" height="10.4" rx="2.2"/><rect fill="#37D3B0" stroke="#0D7A65" stroke-width="1" x="14.8" y="1.8" width="4.8" height="10.4" rx="2.2"/>',
    vol0: '<rect fill="none" stroke="#9FD0EE" stroke-width="1.4" stroke-dasharray="3 2.4" x="3" y="2.5" width="22" height="9" rx="3"/>',
    mito: '<rect fill="#E39A6A" stroke="#8A4A22" stroke-width="1" x="4.5" y="2.4" width="19" height="9.2" rx="4.6"/><path fill="none" stroke="#A85C2C" stroke-width=".9" stroke-linecap="round" d="M9.5 3.6V8.2M14 10.4V5.8M18.5 3.6V8.2"/>',
    capB: '<rect fill="#C8403F" stroke="#F2B9AC" stroke-width="1.3" x="4" y="3.4" width="20" height="7.2" rx="1.2"/>',
    flowA: '<path fill="#FFF3C4" stroke="#0E1D2E" stroke-width=".8" d="M2 5h15V1.6L26 7l-9 5.4V9H2z"/>'
  };
  if (global.WKit && global.WKit.sw) Object.keys(SW).forEach(function (k) { global.WKit.sw[k] = SW[k]; });

  global.ExParts = { C: C, urea: urea, knob: knob, amino: amino, protein: protein, fold: foldOf, glucose: glucose, ion: ion, co2: co2, water: water, rbc: rbc, food: food, SW: SW };
})(window);
