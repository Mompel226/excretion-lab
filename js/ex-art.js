/* ============================================================
   ex-art.js — what the Excretion Lab's body pictures share (memory: one drawing vocabulary in a lab).

   ExArt.Body     one real body (the Human Body Hub's BodyParts3D model, rendered part by part with one camera by
                  tools/body_layers.mjs), with a part that can glow, and the vessels the model lacks drawn as tubes (EXTRA)
   ExArt.R        the routes, traced along the model's own vessels and tubes by tools/trace-routes.py (written between
                  ROUTES and END ROUTES: never by hand): carbon dioxide to the lungs, urea from the liver to the kidneys,
                  the urine to the bladder and out, undigested food to the anus
   ExArt.spark    energy released when the rest of a deaminated amino acid is respired: one gold star, as in the Respiration Lab
   ExArt.panel, ExArt.callout   a magnified view in the corner of a picture, joined by a dashed line to its place
   ExArt.liverCell, ExArt.bodyCell, ExArt.poreMembrane, ExArt.channel   a liver cell under its blood space, a body cell, a membrane
                  with pores and a channel of liquid, each drawn with its structure (5 Dec 2026)
   Particles come from js/ex-parts.js, the drawing kit from js/ex-draw.js.
   ============================================================ */
(function (global) {
  'use strict';
  var D = global.ExDraw;
  if (!D) return;
  var TAU = D.TAU, lerp = D.lerp, clamp = D.clamp, ease = D.ease, seg = D.seg;

  /* ======================================================================= the body */
  var IMG = {}, listeners = [];
  function layer(n) {
    if (IMG[n]) return IMG[n];
    var i = new Image();
    i.onload = function () { i.ok = true; listeners.slice().forEach(function (f) { f(); }); };
    i.src = 'assets/photos/body-' + n + '.webp';
    return (IMG[n] = i);
  }
  /* the same part in one flat colour, for its glow */
  var TINT = {};
  function tinted(n, rgb) {
    var key = n + '|' + rgb; if (TINT[key]) return TINT[key];
    var i = layer(n); if (!i.ok) return null;
    var cv = document.createElement('canvas'); cv.width = i.naturalWidth; cv.height = i.naturalHeight;
    var g = cv.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(' + rgb + ')'; g.fillRect(0, 0, cv.width, cv.height);
    return (TINT[key] = cv);
  }
  /* win: the window of the body shown, in its own pixels; W, H: the picture */
  function Body(win, W, H) {
    var k = Math.min(W / win.w, H / win.h), ox = (W - win.w * k) / 2 - win.x0 * k, oy = (H - win.h * k) / 2 - win.y0 * k;
    ['base', 'lungs', 'airways', 'pulmA', 'pulmV', 'gut', 'colon', 'stomach', 'liver', 'kidneys', 'ureters', 'bladder', 'urethra', 'renal', 'renalV', 'bigart', 'vc', 'heart'].forEach(layer);
    var LN = {};   /* each drawn vessel's lines, in this picture's own places: made once */
    function put(c, im, a) {
      if (!im) return;
      if (a != null) c.globalAlpha = a;
      c.drawImage(im, ox, oy, im.width * k, im.height * k);
      c.globalAlpha = 1;
    }
    return {
      k: k,
      to: function (p) { return [ox + p[0] * k, oy + p[1] * k]; },
      /* parts: [name, alpha], in drawing order */
      draw: function (c, parts) {
        parts.forEach(function (p) { var i = layer(p[0]); if (i.ok) put(c, i, p[1]); });
      },
      /* one part scaled about a point of the body: the heart that beats, the lungs that fill */
      scaled: function (c, n, sx, sy, px, py, al) {
        var i = layer(n); if (!i.ok) return;
        var q = [ox + px * k, oy + py * k];
        c.save(); c.translate(q[0], q[1]); c.scale(sx, sy); c.translate(-q[0], -q[1]); put(c, i, al); c.restore();
      },
      /* the vessels the model does not have (the arms, and those of the liver), in the model's colours: red arteries, blue veins.
         Each is a vessel of the kit (js/ex-draw.js), with a wall, depth and its own width from end to end, and the smaller vessels
         that join it or leave it (TREE, below); veins first, arteries over them. Before 5 Dec 2026 each was one line of one width */
      tubes: function (c, a, only) {
        var al = a == null ? 1 : a; if (al <= .01) return;
        function ln(P) { return D.line(D.smooth(P.map(function (p) { return [ox + p[0] * k, oy + p[1] * k]; }), 8), 2); }
        function wOf(w0, w1) { return function (f) { return lerp(w0, w1, f) * k; }; }
        c.save(); c.globalAlpha *= al;
        [true, false].forEach(function (vein) {
          Object.keys(EXTRA).filter(function (n) { return (!only || only.indexOf(n) >= 0) && /^vein|hepV|portal/.test(n) === vein; }).forEach(function (n) {
            var key = n + (only ? '|' : '');
            if (!LN[key]) {
              var T = TREE[n] || { w: [4.3, 4.3] };
              LN[key] = (T.twigs || []).filter(function (q) { return !q[3] || !only; }).map(function (q) { return { ln: ln(q[0]), w: wOf(q[1], q[2]), rim: false }; }).concat([{ ln: ln(EXTRA[n]), w: wOf(T.w[0], T.w[1]) }]);
            }
            D.vessels(c, LN[key], vein ? { wall: '#263E7C', fill: '#4F74C8', wallW: Math.max(.7, 1.1 * k), shine: .3 } : { wall: '#8A241F', fill: '#D8473E', wallW: Math.max(.7, 1.1 * k), shine: .3 });
          });
        });
        c.restore();
      },
      glow: function (c, n, rgb, a) {
        var t = tinted(n, rgb); if (!t || a <= .01) return;
        c.save(); c.globalCompositeOperation = 'lighter'; put(c, t, a); c.restore();
      },
      /* a part painted over in one flat colour (the empty tubes of the urine film, in a tissue colour) */
      paint: function (c, n, rgb, a) {
        var t = tinted(n, rgb); if (!t || a <= .01) return;
        c.save(); put(c, t, a); c.restore();
      }
    };
  }
  function onBody(f) { listeners.push(f); }

  /* a route through the body: a list of points; at(u) is the point a fraction u along it */
  function route(P, marks) {
    var L = [0];
    for (var i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    var T = L[L.length - 1];
    return { P: P, len: T, marks: marks || {},
      /* the fraction of the route nearest to a point (to enter a vessel where the molecule is) */
      near: function (q, upTo) {
        var best = 0, bd = 1e12, n = Math.ceil(T / 4), top = upTo == null ? 1 : upTo;
        for (var k = 0; k <= n * top; k++) { var p = this.at(k / n), d = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]); if (d < bd) { bd = d; best = k / n; } }
        return best;
      },
      at: function (u) {
      var w = clamp(u) * T;
      for (var j = 1; j < P.length; j++) if (w <= L[j]) { var q = (w - L[j - 1]) / (L[j] - L[j - 1] || 1); return [lerp(P[j - 1][0], P[j][0], q), lerp(P[j - 1][1], P[j][1], q)]; }
      return P[P.length - 1];
    } };
  }
  /* ROUTES: written by tools/trace-routes.py, along the middle of the model's vessels and airways. Do not edit by hand. */
  var EXTRA = {"brachio":[[428,384],[418,378],[406,370]],"artL":[[327,362],[304,368],[280,382],[258,406],[240,438],[229,474],[224,512],[218,552],[210,592],[200,628]],"veinL":[[192,626],[203,590],[212,550],[217,510],[222,470],[232,434],[250,400],[274,378],[300,372],[330,376],[362,384],[388,392],[402,400]],"artR":[[519,365],[540,370],[564,384],[586,408],[603,440],[613,476],[618,514],[624,554],[632,594],[642,630]],"veinR":[[650,628],[640,592],[631,552],[625,512],[620,472],[610,436],[593,402],[570,380],[544,372],[510,376],[470,382],[432,388],[402,400]],"hepA":[[431,652],[414,648],[396,642],[378,634]],"hepV":[[372,606],[384,590],[396,574],[402,562]],"portal":[[452,846],[446,806],[436,766],[422,726],[404,690],[386,660],[372,632]]};
  var R = {
    co2: route([[192,626],[203,590],[212,550],[217,510],[222,470],[232,434],[250,400],[274,378],[300,372],[330,376],[362,384],[388,392],[402,400],[402,436],[402,450],[398,492],[438,528],[436,486],[430,440],[425,438],[404,438],[379,450],[366,463],[360,477],[358,490],[351,496],[346,495],[332,480],[321,472],[317,471],[310,473],[308,475],[320,475],[333,490],[340,492],[353,505],[358,504],[366,496],[368,484],[383,465],[392,449],[397,433],[419,406],[419,300],[421,292],[421,248],[423,204],[426,172]], {"lung":0.6583}),
    breathOut: route([[308,475],[320,475],[333,490],[340,492],[353,505],[358,504],[366,496],[368,484],[383,465],[392,449],[397,433],[419,406],[419,300],[421,292],[421,248],[423,204],[426,172]]),
    portal: route([[452,846],[446,806],[436,766],[422,726],[404,690],[386,660],[372,632]]),
    urea: route([[372,606],[384,590],[396,574],[402,562],[402,540],[402,450],[398,492],[438,528],[436,486],[430,440],[425,438],[404,438],[379,450],[366,463],[360,477],[358,490],[351,496],[346,495],[332,480],[321,472],[317,471],[310,473],[310,477],[319,490],[324,500],[350,504],[363,501],[387,486],[412,487],[440,478],[476,522],[446,476],[440,452],[433,446],[432,441],[432,417],[438,392],[432,420],[432,447],[437,469],[437,486],[433,538],[430,700],[441,697],[470,695],[475,697],[478,702]], {"lung":0.4199}),
    urea2: route([[372,606],[384,590],[396,574],[402,562],[402,540],[402,450],[398,492],[438,528],[436,486],[430,440],[425,438],[404,438],[379,450],[366,463],[360,477],[358,490],[351,496],[346,495],[332,480],[321,472],[317,471],[310,473],[310,477],[319,490],[324,500],[350,504],[363,501],[387,486],[412,487],[440,478],[476,522],[446,476],[440,452],[433,446],[432,441],[432,417],[438,392],[432,420],[432,447],[437,469],[437,486],[433,538],[430,700],[429,705],[423,707],[376,705],[360,702]], {"lung":0.4121}),
    renalOut: route([[474,704],[461,704],[448,707],[428,707],[411,706],[404,700]]),
    urineOut: route([[352,700],[356,707],[365,709],[371,714],[377,727],[380,781],[380,865],[388,898],[385,960],[390,978],[397,982],[411,986],[418,992],[417,1120]]),
    urineOut2: route([[476,700],[474,709],[459,721],[455,737],[454,764],[455,874],[450,906],[455,959],[453,969],[446,978],[441,981],[425,986],[418,992],[417,1120]]),
    faeces: route([[318,872],[318,865],[324,852],[324,817],[328,802],[328,774],[324,744],[326,719],[322,713],[313,706],[327,714],[343,714],[364,718],[445,718],[464,717],[489,710],[508,709],[519,701],[528,700],[521,701],[511,712],[511,729],[503,762],[503,774],[511,806],[512,819],[512,843],[508,852],[506,869],[507,873],[514,880],[507,874],[500,875],[479,898],[454,922],[446,926],[432,927],[428,929],[424,934],[423,940],[424,944],[430,950],[424,952],[420,958],[421,981],[416,993],[415,999],[415,1008],[420,1029],[420,1042],[416,1050]])
  };
  /* END ROUTES */
  /* TREE (5 Dec 2026, Daniel, of the liver's vessels: "basically 3 lines very badly done"): how each drawn vessel is drawn. Its
     route's own line (EXTRA, above: never moved, the particles travel on it) is its trunk; w: the trunk's width from its first point
     to its last, in the body's own pixels (a vein widens towards the liver or the heart, an artery narrows away from the heart);
     twigs: the smaller vessels that join it or leave it, each [its points, ending ON the trunk; its width at its far end; its width
     where it joins]. So the hepatic portal vein is seen to GATHER the blood of the small intestine from many small veins and to
     divide inside the liver; three hepatic veins join the vena cava; the hepatic artery leaves the aorta and divides in the liver.
     Drawn only: no particle travels in a twig, so no route and no check reads them */
  var TREE = {
    portal: { w: [5, 13], twigs: [
      [[[410, 936], [424, 906], [442, 874], [452, 846]], 2, 4.6], [[[462, 930], [450, 910], [436, 888]], 1.6, 2.8],
      [[[506, 906], [490, 884], [468, 860], [452, 846]], 2, 4.6], [[[524, 870], [506, 872], [486, 878]], 1.6, 2.8],
      [[[526, 812], [500, 802], [472, 800], [447, 808]], 1.8, 4], [[[366, 852], [392, 830], [418, 802], [436, 768]], 1.8, 4.2],
      [[[352, 812], [372, 818], [394, 828]], 1.5, 2.6], [[[518, 742], [488, 734], [456, 734], [424, 730]], 2, 4.6],
      [[[346, 770], [370, 752], [392, 724], [404, 692]], 1.8, 4],
      [[[306, 652], [330, 648], [352, 638], [372, 632]], 1.6, 8], [[[436, 626], [414, 618], [392, 621], [372, 632]], 1.4, 6.5]] },
    /* its last twig is the vena cava itself, on towards the heart: drawn only with the whole set, where the liver hides the model's own */
    hepV: { w: [5, 10], twigs: [[[[328, 598], [354, 584], [380, 572], [399, 566]], 2.4, 6.5], [[[446, 612], [432, 592], [417, 575], [403, 564]], 2.4, 6], [[[402, 300], [402, 440], [402, 562]], 13, 12, true]] },
    hepA: { w: [6.5, 5], twigs: [[[[334, 616], [356, 622], [378, 634]], 1.6, 4.4]] },
    veinL: { w: [3.4, 7] }, veinR: { w: [3.4, 7] }, artL: { w: [6.4, 3.2] }, artR: { w: [6.4, 3.2] }, brachio: { w: [7, 7] }
  };

  /* ======================================================================= small things */
  function spark(c, x, y, s, a) {
    if (a <= .01) return;
    c.save(); c.translate(x, y); c.globalAlpha = a;
    var rg = c.createRadialGradient(0, 0, 0, 0, 0, s * 1.5); rg.addColorStop(0, 'rgba(255,240,170,.75)'); rg.addColorStop(1, 'rgba(255,220,110,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(0, 0, s * 1.5, 0, TAU); c.fill();
    c.fillStyle = '#FFE680'; c.beginPath();
    for (var i = 0; i < 8; i++) { var r = i % 2 ? s * .3 : s, th = i * TAU / 8 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](r * Math.cos(th), r * Math.sin(th)); }
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(140,84,0,.8)'; c.lineWidth = Math.max(.5, s * .08); c.lineJoin = 'round'; c.stroke();   /* its edge: on the pale matrix the gold could not be seen */
    c.restore();
  }
  /* a magnified view in the corner of a picture, joined by a dashed line to the place it shows */
  function panel(c, P, paint) {
    c.save(); D.rr(c, P.x, P.y, P.w, P.h, 12); c.fillStyle = '#0C1A28'; c.fill();
    c.save(); D.rr(c, P.x, P.y, P.w, P.h, 12); c.clip(); paint(); c.restore();
    D.rr(c, P.x, P.y, P.w, P.h, 12); c.strokeStyle = 'rgba(255,244,196,.88)'; c.lineWidth = 1.6; c.stroke(); c.restore();
  }
  function callout(c, a, P) {
    var bx = clamp((a[0] - P.x) / P.w) * P.w + P.x, by = clamp((a[1] - P.y) / P.h) * P.h + P.y;
    c.save(); c.strokeStyle = 'rgba(255,244,196,.82)'; c.lineWidth = 1.4; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(255,244,196,.98)'; c.beginPath(); c.arc(a[0], a[1], 3.4, 0, TAU); c.fill(); c.restore();
  }

  /* n points in a w x h window (x wraps round, as a flowing window does), each clear of the discs `avoid` [{x, y, r}] and of one another
     by `gap` around their own size r, between the rows y0 and y1: urea between the red cells, never on one (audit 2, 4 Dec 2026). The
     same seed gives the same points, so the picture never jumps */
  function scatter(n, w, h, avoid, r, seed, y0, y1, x0, x1) {
    var s = seed || 7, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }, out = [];
    var lo = x0 || 0, hi = x1 == null ? w : x1, top = y0 || 0, bot = y1 == null ? h : y1;
    function d(ax, ay, bx, by) { var dx = Math.abs(ax - bx); dx = Math.min(dx, w - dx); return Math.hypot(dx, ay - by); }
    for (var tries = 0; out.length < n && tries < 6000; tries++) {
      var x = lo + rnd() * (hi - lo), y = top + rnd() * (bot - top), gap = tries < 3000 ? 3 : 1;
      if (avoid.every(function (q) { return d(x, y, q.x, q.y) > q.r + r + gap; }) && out.every(function (q) { return d(x, y, q[0], q[1]) > 2 * r + gap; })) out.push([x, y]);
    }
    return out;
  }

  /* ======================================================================= cells and membranes, drawn with their structure
     (5 Dec 2026, Daniel: the drawings "look simple ... not done with detail and care"; before, a liver cell was a flat rectangle with
     an oval, a membrane a white bar with black gaps) */
  /* a window on the liver: the blood plasma of a blood space (a sinusoid) along the top; its thin wall of flat cells with gaps
     between them (through the gaps amino acids, proteins and urea pass); and ONE liver cell below, many-sided, with its membrane,
     its cytoplasm and its round nucleus, its neighbours at its sides. band: the plasma's share of the height; nuc: where the
     nucleus is, as fractions of the window */
  function liverCell(c, X, Y, Wd, Ht, band, nuc) {
    var yb = Y + Ht * band, top = yb + 9, i;
    c.save();
    c.fillStyle = '#D6A892'; c.fillRect(X, yb, Wd, Ht - (yb - Y));                       /* the neighbouring liver cells */
    c.fillStyle = '#EFD6C8'; c.fillRect(X, yb, Wd, top - yb);                            /* the narrow space under the wall */
    D.plasma(c, X, Y, Wd, yb - Y, ['#742C34', '#531D28']);
    /* many-sided: each side wall turns a corner half-way down, where the cell meets two neighbours */
    var P = D.rounded([[X + Wd * .062, Y + Ht + 24], [X + Wd * .018, Y + Ht * .64], [X + Wd * .056, top], [X + Wd * .5, top - 2], [X + Wd * .964, top], [X + Wd * .99, Y + Ht * .6], [X + Wd * .952, Y + Ht + 24]], [20, 16, 0, 16, 20]);
    D.trace(c, P); c.closePath();
    var g = c.createRadialGradient(X + Wd * .45, Y + Ht * .5, Ht * .05, X + Wd * .5, Y + Ht * .6, Math.max(Wd, Ht) * .72); g.addColorStop(0, '#F4D5C3'); g.addColorStop(1, '#E7BDA8');
    c.fillStyle = g; c.fill();
    /* fine grains in the cytoplasm, the same each time */
    c.save(); D.trace(c, P); c.closePath(); c.clip(); c.fillStyle = 'rgba(150,84,60,.12)';
    var s = 7, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (i = 0; i < 240; i++) { c.beginPath(); c.arc(X + rnd() * Wd, top + rnd() * (Y + Ht - top), .7 + rnd() * .9, 0, TAU); c.fill(); }
    c.restore();
    D.membrane(c, P, 3.6, { edge: '#9A5B45', mid: '#F9E4D7' }, true);
    /* the wall of the blood space: four flat cells, each with its nucleus, and the gaps between them */
    var n = 4, gap = Math.max(6, Wd * .028), L0 = (Wd + 24 - gap * (n - 1)) / n;
    for (i = 0; i < n; i++) {
      var x0 = X - 12 + i * (L0 + gap), x1 = x0 + L0, xm = (x0 + x1) / 2;
      c.beginPath(); c.moveTo(x0, yb); c.quadraticCurveTo(xm, yb - 8, x1, yb); c.quadraticCurveTo(xm, yb + 5, x0, yb); c.closePath();
      c.fillStyle = '#B9666A'; c.fill(); c.strokeStyle = '#7A3238'; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.ellipse(xm, yb - 1.2, Math.min(9, L0 * .1), 2.2, 0, 0, TAU); c.fillStyle = '#74365A'; c.fill();
    }
    var r = Wd * .068; D.nucleus(c, X + Wd * nuc[0], Y + Ht * nuc[1], r, r, .4);
    /* the wall's own name, written on the plasma beside it (the independent review, 5 Dec 2026: a row of cells with no name) */
    /* its ink is given as a gradient of one colour: the print capture of the Topic 13 decks turns every light PLAIN ink dark, for words
       that stand on the white ground, and these words stand on the dark plasma (IGCSE Lessons/Deck tools/examples/t13/lab-captures) */
    var ink = c.createLinearGradient(0, yb - 30, 0, yb); ink.addColorStop(0, '#FFE4D8'); ink.addColorStop(1, '#FFE4D8');
    c.fillStyle = ink; c.font = '600 ' + Math.round(Math.max(10, Ht * .03)) + 'px Inter, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'alphabetic';
    c.fillText('capillary wall', X + Wd * .975, yb - 10);
    c.restore();
  }
  /* a body cell in its tissue fluid: an uneven rounded cell with its membrane, its cytoplasm, its nucleus and its mitochondria
     (never an oval with a blob). nuc: where the nucleus is, as fractions of the window; mitos: [x, y, turn] of each mitochondrion */
  function bodyCell(c, X, Y, Wd, Ht, nuc, mitos) {
    var g0 = c.createLinearGradient(0, Y, 0, Y + Ht); g0.addColorStop(0, '#33495C'); g0.addColorStop(1, '#22323F'); c.fillStyle = g0; c.fillRect(X, Y, Wd, Ht);
    var cx = X + Wd * .5, cy = Y + Ht * .53, rx = Wd * .4, ry = Ht * .33, P = [], i;
    for (i = 0; i <= 48; i++) { var a = i / 48 * TAU, k = 1 + .055 * Math.sin(2 * a + 1) + .04 * Math.sin(3 * a + .4) + .02 * Math.sin(5 * a); P.push([cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]); }
    D.trace(c, P); c.closePath();
    var g = c.createRadialGradient(cx + rx * .15, cy - ry * .3, ry * .1, cx, cy, rx * 1.05); g.addColorStop(0, '#EEDCC0'); g.addColorStop(1, '#D3BC98');
    c.fillStyle = g; c.fill();
    c.save(); D.trace(c, P); c.closePath(); c.clip(); c.fillStyle = 'rgba(120,92,52,.13)';
    var s = 11, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (i = 0; i < 90; i++) { c.beginPath(); c.arc(cx + (rnd() * 2 - 1) * rx, cy + (rnd() * 2 - 1) * ry, .6 + rnd() * .7, 0, TAU); c.fill(); }
    c.restore();
    D.membrane(c, P, 3, { edge: '#8A7350', mid: '#F6EBD6' });
    var r = Math.min(Wd, Ht) * .095; D.nucleus(c, X + Wd * nuc[0], Y + Ht * nuc[1], r * 1.05, r * .95, .3);
    (mitos || []).forEach(function (q) { D.mito(c, X + Wd * q[0], Y + Ht * q[1], Wd * .16, Wd * .07, q[2]); });
  }
  /* a partially permeable membrane seen from the side: pieces of membrane with pores between them. y0, y1: its two faces; pores:
     the middle of each pore; pw: a pore's width; over, under: the colours of the liquids on its two sides, which meet in each pore */
  function poreMembrane(c, x0, x1, y0, y1, pores, pw, over, under) {
    c.save();
    var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, over); g.addColorStop(1, under); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    var m = c.createLinearGradient(0, y0, 0, y1); m.addColorStop(0, '#F6F9FC'); m.addColorStop(.45, '#D9E2EB'); m.addColorStop(1, '#A9B8C8');
    var Q = pores.slice().sort(function (a, b) { return a - b; }), a = x0 - 30, h = y1 - y0;
    Q.concat([x1 + 30 + pw / 2]).forEach(function (px) {
      var b = px - pw / 2;
      if (b - a > 1) { D.rr(c, a, y0, b - a, h, Math.min(h * .42, 5, (b - a) / 2)); c.fillStyle = m; c.fill(); c.strokeStyle = '#66788C'; c.lineWidth = 1; c.stroke(); }
      a = px + pw / 2;
    });
    c.restore();
  }
  /* a channel of liquid between two walls, seen from the side: deeper in colour towards its walls */
  function channel(c, x0, x1, y0, y1, mid, edge) {
    var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, edge); g.addColorStop(.3, mid); g.addColorStop(.7, mid); g.addColorStop(1, edge); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  /* the wall of an empty tube (the ureters, the urethra), in every outside view of the body, 2D and 3D: urine is drawn only where it
     flows or is held (the model's yellow had read as tubes full of urine: the educator's review and the main session, 5 Dec 2026) */
  var TISSUE = '226,186,172';
  /* a liquid in a glass vessel, seen from the side (station 7's three liquids: they had been three flat coloured cards). The glass has
     a lip and a thick base; the liquid is deeper in colour towards the glass at each side, as in a round vessel; its surface curves up
     the glass (a meniscus); the light falls on the glass from the left; the vessel has a shadow on the bench. x, y, w, h: the whole
     vessel; lev: the liquid's surface, as a part of h from the top; ground: the liquid's two colours, top and bottom. It returns the
     rectangle of liquid that particles are drawn in. Vessels of one size filled to one level show equal volumes */
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { return Math.round(v * k); }).join(','); }
  function vessel(c, x, y, w, h, ground, lev) {
    var wall = 3, base = 6, r = 13, ix = x + wall, iw = w - 2 * wall, bot = y + h - base, sy = y + h * lev, m = 5, e = 15, hw = wall / 2;
    function inner() { c.beginPath(); c.moveTo(ix, y + 5); c.lineTo(ix, bot - r); c.quadraticCurveTo(ix, bot, ix + r, bot); c.lineTo(ix + iw - r, bot); c.quadraticCurveTo(ix + iw, bot, ix + iw, bot - r); c.lineTo(ix + iw, y + 5); c.closePath(); }
    function surface() { c.beginPath(); c.moveTo(ix, sy - m); c.bezierCurveTo(ix + 3, sy, ix + e * .6, sy, ix + e, sy); c.lineTo(ix + iw - e, sy); c.bezierCurveTo(ix + iw - e * .6, sy, ix + iw - 3, sy, ix + iw, sy - m); }
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    /* its shadow on the bench */
    c.save(); c.translate(x + w / 2, y + h + 3); c.scale(1, .11); var sg = c.createRadialGradient(0, 0, 0, 0, 0, w * .64); sg.addColorStop(0, 'rgba(0,0,0,.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.beginPath(); c.arc(0, 0, w * .64, 0, Math.PI * 2); c.fill(); c.restore();
    /* the empty glass above the liquid */
    var ge = c.createLinearGradient(0, y, 0, sy); ge.addColorStop(0, 'rgba(214,236,250,0)'); ge.addColorStop(1, 'rgba(214,236,250,.1)'); inner(); c.fillStyle = ge; c.fill();
    /* the liquid: its own colour, deeper at each side, lighter under its surface */
    c.save(); inner(); c.clip();
    surface(); c.lineTo(ix + iw, bot + 2); c.lineTo(ix, bot + 2); c.closePath();
    var g = c.createLinearGradient(0, sy, 0, bot); g.addColorStop(0, ground[0]); g.addColorStop(1, ground[1]); c.fillStyle = g; c.fill();
    var dk = shade(ground[1], .6), gs = c.createLinearGradient(ix, 0, ix + iw, 0);
    gs.addColorStop(0, 'rgba(' + dk + ',.75)'); gs.addColorStop(.2, 'rgba(' + dk + ',0)'); gs.addColorStop(.8, 'rgba(' + dk + ',0)'); gs.addColorStop(1, 'rgba(' + dk + ',.75)'); c.fillStyle = gs; c.fill();
    var gt = c.createLinearGradient(0, sy - m, 0, sy + 18); gt.addColorStop(0, 'rgba(255,255,255,.22)'); gt.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gt; c.fill();
    c.restore();
    surface(); c.strokeStyle = 'rgba(255,255,255,.62)'; c.lineWidth = 1.3; c.stroke();
    /* the light on the glass: a long line at the left, a short one at the right */
    var gl = c.createLinearGradient(0, y, 0, bot); gl.addColorStop(0, 'rgba(255,255,255,.28)'); gl.addColorStop(1, 'rgba(255,255,255,.07)');
    c.fillStyle = gl; D.rr(c, ix + 6, y + 12, 5, h - base - 42, 2.5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.11)'; D.rr(c, ix + iw - 9, y + 16, 2.2, h * .34, 1.1); c.fill();
    /* the glass: its lip, its two walls and its base, which is thicker */
    c.beginPath(); c.moveTo(x - 3.5, y); c.quadraticCurveTo(x + hw, y + 1, x + hw, y + 6); c.lineTo(x + hw, bot - r + 2); c.quadraticCurveTo(x + hw, bot + hw, x + r, bot + hw);
    c.lineTo(x + w - r, bot + hw); c.quadraticCurveTo(x + w - hw, bot + hw, x + w - hw, bot - r + 2); c.lineTo(x + w - hw, y + 6); c.quadraticCurveTo(x + w - hw, y + 1, x + w + 3.5, y);
    c.strokeStyle = 'rgba(206,230,246,.74)'; c.lineWidth = wall; c.stroke();
    c.strokeStyle = 'rgba(206,230,246,.38)'; c.lineWidth = base - 2; c.beginPath(); c.moveTo(x + r - 2, y + h - 2.5); c.lineTo(x + w - r + 2, y + h - 2.5); c.stroke();
    c.restore();
    return { x: ix + 4, y: sy + 6, w: iw - 8, h: bot - sy - 10 };
  }

  /* BREATHING (Daniel, 5 Dec 2026: "You don't even see the lungs breathing and moving, like, inspiring and expiring", where the words
     said that carbon dioxide leaves in expired air). A breath lasts 5 s, 12 a minute, a body at rest: 2 s in, 3 s out.
     breath(t): v, how full the lungs are (0 to 1); into, how far inspiration has gone; out, how far expiration has gone (0 while the
     lungs fill). lungs(c, B, v, alpha): the lungs drawn larger as they fill, more downwards than sideways (the diaphragm), about the
     top of the chest. puff(c, B, P, t, size, alpha, occ): the carbon dioxide in the air of the lungs. It collects in the airways of
     one lung while the lungs fill (it has diffused there from the blood, whose own particles end at that place), and it is carried
     up the trachea and out ONLY while the lungs empty: R.breathOut, the model's own airways. Nothing moves out during inspiration. */
  var BREATH = 5;
  function breath(t) { var q = ((t % BREATH) + BREATH) % BREATH; return q < 2 ? { v: ease(q / 2), into: q / 2, out: 0 } : { v: 1 - ease((q - 2) / 3), into: 1, out: (q - 2) / 3 }; }
  /* with the lungs, their airways (the trachea and its branches), lit by `air`: the way the expired air takes */
  function lungs(c, B, v, al, air) { B.scaled(c, 'lungs', 1 + .04 * v, 1 + .075 * v, 419, 330, al); if (air > .01) B.draw(c, [['airways', air]]); }
  function puff(c, B, P, t, size, al, occ) {
    /* five molecules, not evenly spaced and not in one line (a row of equal beads read as a string): each keeps its own place across
       the airway's width */
    var b = breath(t), rt = R.breathOut, U0 = [.02, .075, .16, .205, .3], SIDE = [-.9, .8, -.2, 1, -.7];
    for (var i = 0; i < 5; i++) {
      var u = U0[i] + b.out * 1.3; if (u >= 1) continue;
      var a = b.out > 0 ? Math.min(1, (1 - u) * 14) : seg(b.into, .15 + i * .12, .45 + i * .12), p = B.to(rt.at(u)), q = B.to(rt.at(Math.min(1, u + .01)));
      var dx = q[0] - p[0], dy = q[1] - p[1], dl = Math.hypot(dx, dy) || 1, w = 3.2 * B.k * SIDE[i];
      p = [p[0] - dy / dl * w, p[1] + dx / dl * w];
      if (occ) occ.push(p);
      P.co2(c, p[0], p[1], size, a * al);
    }
  }

  global.ExArt = { Body: Body, onBody: onBody, R: R, EXTRA: EXTRA, spark: spark, panel: panel, callout: callout, scatter: scatter, TISSUE: TISSUE,
    liverCell: liverCell, bodyCell: bodyCell, poreMembrane: poreMembrane, channel: channel, vessel: vessel, breath: breath, lungs: lungs, puff: puff };
})(window);
