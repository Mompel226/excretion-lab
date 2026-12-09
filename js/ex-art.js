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
   ExArt.nephron   the lab's ONE nephron (the kidney itself, and its lobe of nephrons: js/ex-kidney.js)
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
         that join it or leave it (TREE, below); veins first, arteries over them. Before 5 Dec 2026 each was one line of one width.
         only: the vessels to draw (all of them when not given); vc: the hepatic veins' last twig too, the vena cava */
      tubes: function (c, a, only, vc) {
        var al = a == null ? 1 : a; if (al <= .01) return;
        function ln(P) { return D.line(D.smooth(P.map(function (p) { return [ox + p[0] * k, oy + p[1] * k]; }), 8), 2); }
        function wOf(w0, w1) { return function (f) { return lerp(w0, w1, f) * k; }; }
        c.save(); c.globalAlpha *= al;
        [true, false].forEach(function (vein) {
          Object.keys(EXTRA).filter(function (n) { return (!only || only.indexOf(n) >= 0) && /^vein|hepV|portal/.test(n) === vein; }).forEach(function (n) {
            var key = n + (vc ? '|vc' : '');
            if (!LN[key]) {
              var T = TREE[n] || { w: [4.3, 4.3] };
              LN[key] = (T.twigs || []).filter(function (q) { return !q[3] || vc; }).map(function (q) { return { ln: ln(q[0]), w: wOf(q[1], q[2]), rim: false }; }).concat([{ ln: ln(EXTRA[n]), w: wOf(T.w[0], T.w[1]) }]);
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
    co2: route([[192,626],[203,590],[212,550],[217,510],[222,470],[232,434],[250,400],[274,378],[300,372],[330,376],[362,384],[388,392],[402,400],[402,436],[402,450],[398,492],[438,528],[436,486],[430,440],[425,438],[404,438],[379,450],[366,463],[360,477],[358,490],[351,496],[346,495],[332,480],[321,472],[317,471],[310,473],[308,475],[320,475],[333,490],[340,492],[353,505],[358,504],[366,496],[368,484],[383,465],[392,449],[397,433],[419,406],[419,300],[421,292],[421,248],[423,204],[426,172]], {"lung":0.6583,"parts":[["vein",0.0],["vena cava",0.3304],["heart",0.3716],["pulmonary artery",0.4853],["alveolus",0.656],["bronchi",0.6583],["trachea",0.8068],["out",0.901]]}),
    breathOut: route([[308,475],[320,475],[333,490],[340,492],[353,505],[358,504],[366,496],[368,484],[383,465],[392,449],[397,433],[419,406],[419,300],[421,292],[421,248],[423,204],[426,172]]),
    portal: route([[452,846],[446,806],[436,766],[422,726],[404,690],[386,660],[372,632]]),
    urea: route([[372,606],[384,590],[396,574],[402,562],[402,540],[402,450],[398,492],[438,528],[436,486],[430,440],[425,438],[404,438],[379,450],[366,463],[360,477],[358,490],[351,496],[346,495],[332,480],[321,472],[317,471],[310,473],[310,477],[319,490],[324,500],[350,504],[363,501],[387,486],[412,487],[440,478],[476,522],[446,476],[440,452],[433,446],[432,441],[432,417],[438,392],[432,420],[432,447],[437,469],[437,486],[433,538],[430,700],[441,697],[470,695],[475,697],[478,702]], {"lung":0.4199,"parts":[["hepatic vein",0.0],["vena cava",0.0436],["heart",0.135],["pulmonary artery",0.2476],["lungs",0.4166],["pulmonary vein",0.4199],["heart",0.5418],["aorta",0.633],["renal artery",0.9578],["kidney",1.0]]}),
    urea2: route([[372,606],[384,590],[396,574],[402,562],[402,540],[402,450],[398,492],[438,528],[436,486],[430,440],[425,438],[404,438],[379,450],[366,463],[360,477],[358,490],[351,496],[346,495],[332,480],[321,472],[317,471],[310,473],[310,477],[319,490],[324,500],[350,504],[363,501],[387,486],[412,487],[440,478],[476,522],[446,476],[440,452],[433,446],[432,441],[432,417],[438,392],[432,420],[432,447],[437,469],[437,486],[433,538],[430,700],[429,705],[423,707],[376,705],[360,702]], {"lung":0.4121,"parts":[["hepatic vein",0.0],["vena cava",0.0428],["heart",0.1325],["pulmonary artery",0.243],["lungs",0.4089],["pulmonary vein",0.4121],["heart",0.5318],["aorta",0.6213],["renal artery",0.9401],["kidney",1.0]]}),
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
     divide inside the liver; three hepatic veins join the vena cava. The hepatic artery is not drawn (Daniel, 10 Dec 2026, of the
     liver picture: "it's not used, nothing is there happening ... overlapping with the other"): no particle travelled in it and no
     name named it, it stopped short of the aorta and it lay across the hepatic portal vein's branches. The Circulation Lab teaches
     the three vessels of the liver. EXTRA still holds its line: tools/trace-routes.py writes it with the others.
     Drawn only: no particle travels in a twig, so no route and no check reads them */
  var TREE = {
    portal: { w: [5, 13], twigs: [
      [[[410, 936], [424, 906], [442, 874], [452, 846]], 2, 4.6], [[[462, 930], [450, 910], [436, 888]], 1.6, 2.8],
      [[[506, 906], [490, 884], [468, 860], [452, 846]], 2, 4.6], [[[524, 870], [506, 872], [486, 878]], 1.6, 2.8],
      [[[526, 812], [500, 802], [472, 800], [447, 808]], 1.8, 4], [[[366, 852], [392, 830], [418, 802], [436, 768]], 1.8, 4.2],
      [[[352, 812], [372, 818], [394, 828]], 1.5, 2.6], [[[518, 742], [488, 734], [456, 734], [424, 730]], 2, 4.6],
      [[[346, 770], [370, 752], [392, 724], [404, 692]], 1.8, 4],
      [[[306, 652], [330, 648], [352, 638], [372, 632]], 1.6, 8], [[[436, 626], [414, 618], [392, 621], [372, 632]], 1.4, 6.5]] },
    /* its last twig is the vena cava itself, on towards the heart: drawn only when asked (tubes' vc: the liver picture, where the
       liver hides the model's own) */
    hepV: { w: [5, 10], twigs: [[[[328, 598], [354, 584], [380, 572], [399, 566]], 2.4, 6.5], [[[446, 612], [432, 592], [417, 575], [403, 564]], 2.4, 6], [[[402, 300], [402, 440], [402, 562]], 13, 12, true]] },
    veinL: { w: [3.4, 7] }, veinR: { w: [3.4, 7] }, artL: { w: [6.4, 3.2] }, artR: { w: [6.4, 3.2] }, brachio: { w: [7, 7] }
  };

  /* ======================================================================= the way a substance takes */
  /* A list of the structures a substance passes, the one it is in now lit (Daniel, 9 Dec 2026: "to the right of the human being ...
     see the pathway of the urea ... a good opportunity to recap on structures that the students should know"; "for left side of the
     heart and right side, maybe you can mention the atria and ventricles ... as well as the valves, atrioventricular, as well as the
     semilunar valves ... for everything that has a pathway ... state the pathway"). Used by every film and picture that moves a
     substance round the body.
       way(c, o)   o.title; o.items: strings, one ending in ':' a heading of the items under it (the side of the heart); o.cur: the
                   index of the item now (fractional: the light passes between two); o.a: strength; o.box {x0, x1, y0, y1}; o.rows: true
                   for rows (a band under a picture on a phone), else a column. Its words stay 9.6 px on any screen
       wayH(o, fs, width)   the height the rows need */
  function wayFs(c) { var pu = (c.getTransform ? Math.abs(c.getTransform().a) : 1) / (global.devicePixelRatio || 1); return Math.max(11, 9.6 / (pu || 1)); }
  function wayChips(c, fs, items) {
    return items.map(function (s) {
      var head = /:$/.test(s); c.font = (head ? 'italic 600 ' + (fs * .9).toFixed(1) : '600 ' + fs.toFixed(1)) + 'px Inter, sans-serif';
      return { s: s, head: head, w: c.measureText(s).width + (head ? 2 : fs * .9) };
    });
  }
  function wayRows(list, x0, x1, gap) {
    var rows = [[]], x = x0;
    list.forEach(function (q) { if (rows[rows.length - 1].length && x + q.w > x1) { rows.push([]); x = x0; } rows[rows.length - 1].push(q); x += q.w + gap; });
    return rows;
  }
  function wayH(o, fs, width) {
    var cv = document.createElement('canvas').getContext('2d'), rows = wayRows(wayChips(cv, fs, o.items), 0, width, fs * 1.6);
    return Math.round(fs * 2.2 + rows.length * fs * 2.1 + 10);
  }
  function way(c, o) {
    var a = o.a == null ? 1 : o.a; if (a <= .01) return;
    var fs = o.fs || wayFs(c), list = wayChips(c, fs, o.items), ch = fs * 1.5, X = o.box, cur = o.cur;
    c.save(); c.globalAlpha *= a; c.textBaseline = 'middle';
    function chip(q, x, y, i) {
      if (q.head) { c.font = 'italic 600 ' + (fs * .9).toFixed(1) + 'px Inter, sans-serif'; c.fillStyle = '#AFC0D4'; c.textAlign = 'left'; c.fillText(q.s, x, y + .5); return; }
      var now = Math.max(0, 1 - Math.abs(i - cur)), done = i < cur;
      c.fillStyle = now > .02 ? 'rgba(245,166,35,' + (.25 + .7 * now).toFixed(3) + ')' : done ? 'rgba(226,232,240,.16)' : 'rgba(12,24,38,.7)';
      D.rr(c, x, y - ch / 2, q.w, ch, ch * .3); c.fill();
      c.strokeStyle = now > .02 ? 'rgba(245,166,35,.95)' : done ? 'rgba(226,232,240,.4)' : 'rgba(148,163,184,.35)'; c.lineWidth = 1; c.stroke();
      c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; c.fillStyle = now > .5 ? '#1B1305' : done || now > .02 ? '#E8EEF4' : '#8796AA'; c.textAlign = 'left'; c.fillText(q.s, x + fs * .45, y + .5);
    }
    function arrow(x0, y0, x1, y1) { var an = Math.atan2(y1 - y0, x1 - x0); c.strokeStyle = 'rgba(203,213,225,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1 - 4 * Math.cos(an - .5), y1 - 4 * Math.sin(an - .5)); c.moveTo(x1, y1); c.lineTo(x1 - 4 * Math.cos(an + .5), y1 - 4 * Math.sin(an + .5)); c.stroke(); }
    c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; c.fillStyle = '#CBD5E1';
    if (!o.rows) {
      /* a column, its chips centred; a heading stands at the left of the chips under it */
      var cx = (X.x0 + X.x1) / 2, n = list.length, st = Math.min(ch + fs * 1.3, (X.y1 - X.y0 - fs * 1.6) / n), yy = X.y0 + fs * 1.6 + st / 2;
      c.textAlign = 'center'; c.fillText(o.title, cx, X.y0 + fs * .5);
      list.forEach(function (q, i) {
        var y = yy + i * st, x = q.head ? X.x0 + 2 : cx - q.w / 2; chip(q, x, y, i);
        if (i + 1 < n && !q.head) arrow(cx, y + ch / 2 + 1, cx, y + st - (list[i + 1].head ? fs * .6 : ch / 2) - 1);
      });
    } else {
      /* rows: each chip followed by an arrow, a heading before its chips */
      var gap = fs * 1.6, rows = wayRows(list, X.x0, X.x1, gap), i = 0;
      c.textAlign = 'left'; c.fillText(o.title, X.x0, X.y0 + fs * .5);
      rows.forEach(function (r, ri) {
        var y = X.y0 + fs * 1.5 + ri * fs * 2.1 + ch / 2, x = X.x0;
        r.forEach(function (q, k) { chip(q, x, y, i); if (k + 1 < r.length && !q.head) arrow(x + q.w + 3, y, x + q.w + gap - 3, y); x += q.w + (q.head ? fs * .5 : gap); i++; });
      });
    }
    c.restore();
  }
  /* where a route's parts send the way's light: o.at[part] is an item's index, or [first, last] for a part that passes several items
     in turn (the heart: atrium, valve, ventricle, valve); parts from partsAt */
  function wayCur(at, parts, fallback) {
    var cur = fallback;
    parts.forEach(function (q) { var m = at[q.nm]; if (m == null || q.now <= .5) return; cur = Array.isArray(m) ? m[0] + (m[1] - m[0]) * q.frac : m; });
    return cur;
  }
  /* the parts of a route at a point u: each part's strength now (1 in it, crossing over 3 % of the route at its ends), after it (1 once
     passed), and how far through it the point is */
  function partsAt(rt, u) {
    var P = rt.marks.parts, out = [], seen = {}, du = .03;
    P.forEach(function (q, i) {
      var s0 = q[1], s1 = i + 1 < P.length ? P[i + 1][1] : 1.02, nm = seen[q[0]] ? q[0] + '2' : q[0]; seen[q[0]] = 1;
      out.push({ nm: nm, now: D.clamp((u - s0) / du + .5) * D.clamp((s1 - u) / du + .5), done: D.clamp((u - s1) / du + .5), frac: D.clamp((u - s0) / Math.max(1e-6, s1 - s0)) });
    });
    return out;
  }
  /* a name for a moment, on a dark ground, with a line to what it names (Daniel, 9 Dec 2026: "label for a moment the amino acid and say
     the pink is the amino group ... a lot of the students are not going to look down. They're going to look at whatever is moving").
     (x, y): the middle of its words; (tx, ty): the point it names; a: strength. Its words stay 9.6 px on any screen */
  function callTag(c, text, x, y, tx, ty, a, col) {
    if (a <= .01) return;
    var fs = wayFs(c); c.save(); c.globalAlpha *= a; c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif';
    var w = c.measureText(text).width + fs * .8, h = fs * 1.55, bx = x - w / 2, by = y - h / 2;
    c.strokeStyle = 'rgba(255,243,196,.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(Math.max(bx, Math.min(bx + w, tx)), ty < by ? by : by + h); c.lineTo(tx, ty); c.stroke();
    c.beginPath(); c.arc(tx, ty, 1.8, 0, TAU); c.fillStyle = '#FFF3C4'; c.fill();
    c.fillStyle = 'rgba(8,16,26,.88)'; D.rr(c, bx, by, w, h, fs * .3); c.fill();
    c.fillStyle = col || '#F2F6FA'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + .5); c.restore();
  }
  /* a tubule cut across, drawn (station 4 moves one from the drawing onto a micrograph): the ring of its wall's cells, each with
     its nucleus, round the liquid inside; rx, ry its two radii (ry small: the cut face seen edge on), ang the direction of rx */
  function crossRing(c, x, y, rx, ry, ang, a) {
    if (a <= .01 || rx < .5) return;
    var n = 11, ri = .58;
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.ellipse(0, 0, rx, Math.max(.3, ry), 0, 0, TAU); c.fillStyle = '#F0BC6A'; c.fill(); c.strokeStyle = '#8A5416'; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.ellipse(0, 0, rx * ri, Math.max(.2, ry * ri), 0, 0, TAU); c.fillStyle = '#A9CBE0'; c.fill(); c.stroke();
    c.beginPath(); for (var i = 0; i < n; i++) { var an = TAU * i / n; c.moveTo(Math.cos(an) * rx * ri, Math.sin(an) * ry * ri); c.lineTo(Math.cos(an) * rx, Math.sin(an) * ry); } c.lineWidth = .9; c.stroke();
    c.fillStyle = '#6B3F1A'; for (i = 0; i < n; i++) { var am2 = TAU * (i + .5) / n, rr = (1 + ri) / 2; c.beginPath(); c.ellipse(Math.cos(am2) * rx * rr, Math.sin(am2) * ry * rr, rx * .07, Math.max(.2, ry * .07), 0, 0, TAU); c.fill(); }
    c.restore();
  }
  /* the heart, as the syllabus names it on each side */
  var HEART_R = ['right side of the heart:', 'right atrium', 'atrioventricular valve', 'right ventricle', 'semilunar valve'];
  var HEART_L = ['left side of the heart:', 'left atrium', 'atrioventricular valve', 'left ventricle', 'semilunar valve'];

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
      /* only while breathing out: each comes in softly as the lungs start to empty and leaves with the air (Daniel, 9 Dec 2026: "when the
         lungs ... are compressing, that's when the air should leave"; they had stood in the airway while the lungs filled) */
      var a = b.out > 0 ? Math.min(1, b.out * 8, (1 - u) * 14) : 0, p = B.to(rt.at(u)), q = B.to(rt.at(Math.min(1, u + .01)));
      var dx = q[0] - p[0], dy = q[1] - p[1], dl = Math.hypot(dx, dy) || 1, w = 3.2 * B.k * SIDE[i];
      p = [p[0] - dy / dl * w, p[1] + dx / dl * w];
      if (occ) occ.push(p);
      P.co2(c, p[0], p[1], size, a * al);
    }
  }

  /* ======================================================================= one nephron, in its true shape */
  /* ONE drawing of a nephron for the whole lab (6 Dec 2026; Daniel: "invest more time to make sure that the nephron drawing is good";
     the two drawings it replaced, Servier's, coloured some vessels red and others pale pink, with no rule a pupil could read). Its
     frame is 600 x 470: the cortex above the line y = BY, the medulla below. The glomerulus in its Bowman's capsule; the proximal
     convoluted tubule, long and coiled, the widest, its cells with microvilli; the loop of Henle, a thin descending limb and a thick
     ascending limb; the distal convoluted tubule, short; the collecting duct, which another nephron's tubule joins. The blood passes
     through two sets of capillaries: the glomerulus, then a net round the tubule (the blood vessels' own note, below); the
     arterioles are red, the vein blue, and in the net the colour changes gradually from red to blue.
       ground(c, x0, x1, salt, words)   the two regions between x0 and x1 (salt 0 to 1: the medulla's tone), with their two words
                                 unless words is false
       body(c, { urine })        the vessels, the tubule's liquid (urine: 0 to 1, yellow low in the duct) and its walls
       glow(c, u0, u1, a)        a soft light along a stretch of the tubule (u: parts of its length; U names the stretches' ends)
       glowLine(c, line, a), glowGlom(c, a)   the same along a vessel, and round the glomerulus
       spot(c, holes, a)         one part shown and the rest veiled, for a picture's button
     Used by the film "The nephron at work" (js/ex-films.js `nephparts`), station 5's Nephrons picture and station 6's picture
     (js/views/ex-views.js). */
  var NEPHRON = null;
  function nephron() {
    if (NEPHRON) return NEPHRON;
    var H = 470, BY = 236;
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
    /* the blood: TWO sets of capillaries, one after the other (OpenStax Anatomy and Physiology 2e, Figure 25.10: "The two capillary
       beds are clearly shown"; the 0610 papers' own nephrons, w24 P42 Fig. 3.1, s23 P43 Fig. 4.1, s08 P3 Fig. 5.2). In: the afferent
       arteriole, to the glomerulus, the first set. Out of it: the efferent arteriole, still red. It divides at ONE place, where the
       proximal tubule begins, into the second set, a net round the tubule: a capillary on each side of each convoluted tubule, joined
       across it, one cross-capillary on each straight stretch (never on a bend, where it would lie along the tubule), three across the
       loop of Henle, then down beside the collecting duct and back; the net joins at ONE place into the vein, which leaves up through
       the cortex. Daniel, 6 Dec 2026: of the one red vessel drawn before, "it feels like it's an artery the whole way"; of a first
       draft whose capillaries divided at places with no reason, "you're bifurcating ... and you don't really know why"; of the
       second, "the way they are connected, it's very wrong ... there are gaps": so the net is drawn as one, all its walls first, then
       all its insides, and a capillary flows into the next with no seam.
       In the net the colour goes gradually from red to blue in the direction the blood flows (p, 0 to 1): the blood gives oxygen to
       the tubule's cells as it passes; the arterioles are red, the vein blue */
    var RED = [216, 71, 62], BLUE = [79, 116, 200], WRED = [242, 190, 180], WBLUE = [192, 206, 240];
    function mix(A, B, p) { return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(lerp(A[i], B[i], clamp(p))); }).join(',') + ')'; }
    var C0 = .012, C1 = U.dct1 - .022, CAP0 = at(C0, coff(C0));
    function pAt(u) { return u < U.pct1 ? lerp(.04, .3, u / U.pct1) : u < U.lh1 ? lerp(.3, .58, (u - U.pct1) / (U.lh1 - U.pct1)) : lerp(.58, .72, (u - U.lh1) / (C1 - U.lh1)); }
    /* a line beside the tubule folds on itself where the tubule bends more tightly than the line's distance from it. So: smoothed
       (which removes the fold), then every point pushed back out to its distance from the nearest part of the tubule (smoothing
       alone pulls a line round the OUTSIDE of a bend in under the tubule's wall), then smoothed lightly. The ends stay put */
    function smooth9(P, it, w) { for (; it > 0; it--) P = P.map(function (q, k) { if (k < w || k > P.length - 1 - w) return q; var x = 0, y = 0; for (var j = -w; j <= w; j++) { x += P[k + j][0]; y += P[k + j][1]; } return [x / (2 * w + 1), y / (2 * w + 1)]; }); return P; }
    function unfold(P) {
      P = smooth9(P, 5, 4).map(function (q, k) {
        if (k === 0 || k === P.length - 1) return q;
        var best = 0, bd = 1e12; TUBE.pts.forEach(function (t, j) { var d = (t[0] - q[0]) * (t[0] - q[0]) + (t[1] - q[1]) * (t[1] - q[1]); if (d < bd) { bd = d; best = j; } });
        var t = TUBE.pts[best], d = Math.sqrt(bd), want = coff(best / TUBE.n) - .5;
        return d >= want || d < .01 ? q : [t[0] + (q[0] - t[0]) * want / d, t[1] + (q[1] - t[1]) * want / d];
      });
      return smooth9(P, 2, 2);
    }
    /* the capillary on the + side (below the convoluted tubules, outside the loop): the films' particles cross into it */
    var CAPL = D.line(unfold(TUBE.part(C0, C1).aside(function (f) { return coff(lerp(C0, C1, f)); })), 2);
    /* the capillary on the - side of a convoluted tubule; `gap`: a dip too narrow for it ([x0, x1, y]): it crosses the dip's mouth */
    function side(u0, u1, gap, trim) {
      var P = TUBE.part(u0, u1).aside(function (f) { return -coff(lerp(u0, u1, f)); });
      if (gap) P = P.filter(function (q) { return !(q[0] > gap[0] && q[0] < gap[1] && q[1] > gap[2]); });
      var full = D.line(unfold(D.line(P, 2).pts), 2), k0 = trim[0] / full.len, k1 = trim[1] / full.len;
      return { ln: full.part(k0, 1 - k1), full: full, w: 5, pf: function (f) { return pAt(lerp(u0, u1, lerp(k0, 1 - k1, f))); } };
    }
    var NEAR = { ln: CAPL, w: 5, pf: function (f) { return pAt(lerp(C0, C1, f)); } };
    var B1 = side(.03, U.pct1 - .006, [218, 262, 97], [8, 14]), B2 = side(U.dct0 + .012, U.dct1 - .03, null, [14, 14]);
    /* a cross-capillary at u: from the capillary on the + side (at ua, or u) to the one on the - side (rail), its two ends ON them,
       bowed a little along the tubule */
    function snap(ln, q) { var a = ln.at(ln.near(q)); return [a[0], a[1]]; }
    function cross(u, rail, ua, corner) {
      var a = snap(CAPL, at(ua == null ? u : ua, coff(ua == null ? u : ua))), b = snap(rail.ln, at(u, -coff(u))), t = TUBE.at(u), bw = corner ? 0 : 3.5;
      var m = [(a[0] + b[0]) / 2 + t[3] * bw, (a[1] + b[1]) / 2 - t[2] * bw], P = [a, m, b];
      /* where it meets the END of the other capillary, it turns into it: a round corner, not a hook */
      if (corner) { var q = corner === 'start' ? rail.full.at(0) : rail.full.at(1), r = corner === 'start' ? rail.ln.at(0) : rail.ln.at(1); b = [r[0], r[1]]; P = [a, [lerp(a[0], q[0], .55), lerp(a[1], q[1], .55)], [q[0], q[1]], b]; }
      return { ln: D.line(D.smooth(P, 8), 2), w: corner ? 5 : 4, ends: [a, b], pf: function () { return pAt(u); } };
    }
    /* the efferent arteriole divides where the proximal tubule begins (the first cross-capillary takes half of its blood to the other
       side); then a cross-capillary at each top and each dip of the convoluted tubules; the two sides join again where each convoluted
       tubule ends */
    var RUNGS = [];
    [[184, 66], [240, 152], [296, 66]].forEach(function (q) { RUNGS.push(cross(TUBE.near(q), B1)); });
    RUNGS.push(cross(U.pct1 - .006, B1, null, 'end'), cross(U.dct0 + .012, B2, null, 'start'), cross(TUBE.near([454, 156]), B2), cross(U.dct1 - .03, B2, null, 'end'));
    /* across the loop at three heights that keep clear of the film's names of the two limbs (y 290 and 300) */
    [262, 326, 368].forEach(function (y) {
      var fd = CAPL.near([310, y]), fe = CAPL.near([384, y]), d = CAPL.at(fd), e = CAPL.at(fe), ud = lerp(C0, C1, fd), ue = lerp(C0, C1, fe);
      RUNGS.push({ ln: D.line(D.smooth([[d[0], d[1]], [(d[0] + e[0]) / 2, (d[1] + e[1]) / 2 + 3], [e[0], e[1]]], 6), 2), w: 4, ends: [[d[0], d[1]], [e[0], e[1]]], pf: function (f) { return lerp(pAt(ud), pAt(ue), f); } });
    });
    /* a vessel that runs on into another arrives in that one's own direction (else its edge kinks at the join) */
    function lead(ln, end, d) { var P = ln.pts, i = end ? P.length - 1 : 0, j = end ? P.length - 5 : 4, L = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); return [P[i][0] + (P[i][0] - P[j][0]) / L * d, P[i][1] + (P[i][1] - P[j][1]) / L * d]; }
    var cIn = lead(CAPL, false, 9); CAP0 = CAPL.pts[0];
    var EFF = D.line(D.smooth([[59, 110], [45, 122], [44, 144], [60, 163], [88, 169], [114, 161], [130, 145], cIn, [CAP0[0], CAP0[1]]], 8), 2);
    /* the efferent arteriole divides just before the tubule: one branch runs on as the + side's capillary, the other passes under
       the start of the tubule and comes out on its - side */
    var e0 = EFF.at(EFF.near([140, 136])), f0 = B1.full.at(0), g0 = B1.ln.at(0), h0 = at(.012, 0), h1 = at(.019, -11);
    var DIV = { ln: D.line(D.smooth([[e0[0], e0[1]], [146, 127], [150, 117], [h0[0], h0[1]], [h1[0], h1[1]], [f0[0], f0[1]], [g0[0], g0[1]]], 8), 2), w: 5, pf: function () { return pAt(.03); } };
    /* beside the collecting duct: down into the medulla and back up (the water that leaves the duct enters it: VRX), then the vein,
       which rises and leaves the cortex at the top */
    var cEnd = CAPL.at(1), VRX = 558, VX = 584;
    var cP = CAPL.pts, cT = [cP[cP.length - 1][0] - cP[cP.length - 4][0], cP[cP.length - 1][1] - cP[cP.length - 4][1]], cL = Math.hypot(cT[0], cT[1]);
    /* round the foot of the loop: a half circle */
    var foot = [180, 150, 120, 90, 60, 30, 0].map(function (a) { return [VRX + 7 + 7 * Math.cos(a * Math.PI / 180), 422 + 7 * Math.sin(a * Math.PI / 180)]; });
    var VR = D.line(D.rounded([[cEnd[0], cEnd[1]], lead(CAPL, true, 5), [cEnd[0] + 16, cEnd[1] + 4], [530, 178], [VRX - 3, 198], [VRX, 222], [VRX, 330]].concat(foot, [[VRX + 14, 330], [VRX + 14, 258], [VRX + 17, 247], [VX - 4, 237]]), 5), 2);
    var vEnd = VR.at(1), vOut = lead(VR, true, 7), VEIN = D.line(D.smooth([[vEnd[0], vEnd[1]], vOut, [VX, 214], [VX, 120], [VX, 40], [VX, -14]], 8), 2);
    /* under the tubule: the efferent arteriole, the capillaries beside the tubule and the duct, and the vein; over it: RUNGS */
    var UNDER = [{ ln: EFF, w: 6.4, wf: function (f) { return lerp(6.4, 5, D.sstep(.78, 1, f)); }, wallFill: mix(WRED, WBLUE, 0), fill: mix(RED, BLUE, 0) }, DIV, NEAR, B1, B2, { ln: VR, w: 5, pf: function (f) { return lerp(.72, .97, f); } },
      { ln: VEIN, w: 9, wf: veinW, vein: true, fill: '#4F74C8' }];
    var RAILS = [NEAR, B1, B2];
    /* the net drawn as one: every wall, then every inside (a short stretch at a time, each its own colour), then a soft light along
       the middle. Round ends and joins: where two meet, the walls merge and the insides open into each other */
    function veinW(f) { return lerp(5, 9, D.sstep(0, 22 / VEIN.len, f)); }
    function chunks(v, fn) { var P = v.ln.pts, n = P.length - 1; for (var i = 0; i < n; i += 3) { var j = Math.min(n, i + 3); fn(P.slice(i, j + 1), (i + j) / 2 / n); } }
    function path(c, P) { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (var k = 1; k < P.length; k++) c.lineTo(P[k][0], P[k][1]); }
    function netWalls(c, list) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      list.forEach(function (v) {
        var lw = v.w + 2.2;
        if (v.wf) { var g = v.wallFill; if (v.vein) { g = c.createLinearGradient(vEnd[0], vEnd[1], vEnd[0], vEnd[1] - 26); g.addColorStop(0, mix(WRED, WBLUE, 1)); g.addColorStop(1, '#263E7C'); }
          var ww = function (f) { return v.vein ? lerp(1.1, 1.5, D.sstep(0, 22 / v.ln.len, f)) : 1.1; };
          D.trace(c, v.ln.aside(function (f) { return -v.wf(f) / 2 - ww(f); }), v.ln.aside(function (f) { return v.wf(f) / 2 + ww(f); })); c.fillStyle = g; c.fill(); return; }
        chunks(v, function (P, f) { c.strokeStyle = mix(WRED, WBLUE, v.pf(f)); c.lineWidth = lw; path(c, P); c.stroke(); });
      });
      c.restore();
    }
    function netInside(c, list) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      list.forEach(function (v) {
        if (v.wf) { D.trace(c, v.ln.aside(function (f) { return -v.wf(f) / 2; }), v.ln.aside(function (f) { return v.wf(f) / 2; })); c.fillStyle = v.fill; c.fill(); return; }
        chunks(v, function (P, f) { c.strokeStyle = mix(RED, BLUE, v.pf(f)); c.lineWidth = v.w; path(c, P); c.stroke(); });
      });
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineCap = 'butt';
      list.forEach(function (v) { c.lineWidth = v.w * (v.vein ? .26 : .32); path(c, v.vein ? v.ln.part(.1, 1).pts : v.ln.pts); c.stroke(); });
      c.restore();
    }
    var VESC = { wall: '#F2B9AC', fill: '#D8473E', wallW: 1.5, shine: .17 }, VEINC = { wall: '#263E7C', fill: '#4F74C8', wallW: 1.5, shine: .2 };
    /* the end of ANOTHER nephron's tubule, cut short: many nephrons join one collecting duct */
    var STUB = D.line(D.smooth([[452, 200], [476, 198], [498, 202], [516, 212], [528, 224], [536, 236]], 8), 2), SH = 5.2, ST = 4.4;
    var S1 = D.line(STUB.aside(SH), 2), S2 = D.line(STUB.aside(-SH), 2);
    function lumen(c, u0, u1) { var A0 = F1.part(u0, u1).pts, B0 = F2.part(u0, u1).pts; D.trace(c, A0, B0); }
    function ground(c, x0, x1, salt, words) {
      var gm = c.createLinearGradient(0, BY, 0, H), k = salt == null ? .35 : salt;
      gm.addColorStop(0, 'rgba(148,163,184,' + (.05 * k).toFixed(3) + ')'); gm.addColorStop(1, 'rgba(148,163,184,' + (.3 * k).toFixed(3) + ')');
      c.fillStyle = 'rgba(232,150,120,.07)'; c.fillRect(x0, 0, x1 - x0, BY); c.fillStyle = gm; c.fillRect(x0, BY, x1 - x0, H - BY);
      c.strokeStyle = 'rgba(226,232,240,.4)'; c.lineWidth = 1; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x0, BY); c.lineTo(x1, BY); c.stroke(); c.setLineDash([]);
      if (words === false) return;
      /* the two words stay at least 7 pt tall on the screen, a phone's too; a one-colour gradient ink, so the print stills keep it light */
      var ink = c.createLinearGradient(0, 0, 0, 1); ink.addColorStop(0, '#CBD5E1'); ink.addColorStop(1, '#CBD5E1');
      var perUnit = (c.getTransform ? Math.abs(c.getTransform().a) : 1) / (global.devicePixelRatio || 1), fs = Math.max(12, Math.min(18, 9.6 / (perUnit || 1)));
      c.fillStyle = ink; c.font = '600 ' + fs.toFixed(1) + 'px Inter, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('cortex', 14 + x0 * .5, BY - 8); c.textBaseline = 'top'; c.fillText('medulla', 14 + x0 * .5, BY + 8);
    }
    function body(c, o) {
      o = o || {};
      /* the blood's vessels under the tubule (the efferent arteriole, the second set of capillaries, the vein), drawn as one; then the
         afferent arteriole and the glomerulus */
      netWalls(c, UNDER); netInside(c, UNDER);
      D.vessels(c, [{ ln: AFF, w: function (f) { return lerp(15, 10, f); } }].concat(KNOT.map(function (ln) { return { ln: ln, w: 6.4, rim: false }; })), VESC);
      /* the other nephron's tubule: its wall, then its liquid */
      D.cellWall(c, S1, ST, 12, WALLC); D.cellWall(c, S2, -ST, 12, WALLC);
      D.trace(c, S1.pts, S2.pts); c.fillStyle = LUM; c.fill();
      /* the capsule's space and the tubule's, filled with filtrate; lower in the collecting duct it is urine */
      c.save(); c.beginPath(); c.arc(G.cx, G.cy, G.R, 0, TAU); c.fillStyle = 'rgba(46,112,150,.5)'; c.fill(); c.restore();
      lumen(c, 0, 1); c.fillStyle = LUM; c.fill();
      var ur = o.urine || 0; if (ur > .01) { c.save(); lumen(c, U.cd0, 1); c.clip(); var gu = c.createLinearGradient(0, 262, 0, H); gu.addColorStop(0, 'rgba(233,205,85,0)'); gu.addColorStop(.6, 'rgba(233,205,85,' + (.95 * ur).toFixed(3) + ')'); gu.addColorStop(1, 'rgba(233,205,85,' + (.95 * ur).toFixed(3) + ')'); c.fillStyle = gu; c.fillRect(500, 250, 80, 250); c.restore(); }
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
      /* the cross-capillaries, over the tubule (as the 0610 papers draw them): their walls; then, round each end, the inside of the
         capillary it joins, drawn again, so the two open into each other; then their insides */
      netWalls(c, RUNGS);
      c.save(); c.beginPath(); RUNGS.forEach(function (v) { v.ends.forEach(function (q) { c.moveTo(q[0] + 7, q[1]); c.arc(q[0], q[1], 7, 0, TAU); }); }); c.clip(); netInside(c, RAILS); c.restore();
      netInside(c, RUNGS);
    }
    /* a soft light: layers of a wide, faint line, never the canvas's blur filter (an iPad's browser has none) */
    function glowPts(c, pts, a) { if (a <= .01) return; c.save(); c.strokeStyle = '#FFE9A8'; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
      [[40, .045], [32, .06], [25, .07]].forEach(function (g) { c.globalAlpha = a * g[1]; c.lineWidth = g[0]; D.trace(c, pts); c.stroke(); }); c.restore(); }
    function glow(c, u0, u1, a) { if (u1 - u0 < .004) return; glowPts(c, TUBE.part(u0, u1).pts, a); }
    function glowLine(c, ln, a) { glowPts(c, ln.pts, a); }
    /* the glomerulus alone in its capsule, in the drawing's own units (station 4 lays it over a real one in the cortex's micrograph):
       the capsule's liquid, the knot of capillaries, the capsule's wall */
    function glom(c) {
      c.save(); c.beginPath(); c.arc(G.cx, G.cy, G.R, 0, TAU); c.fillStyle = 'rgba(46,112,150,.5)'; c.fill(); c.restore();
      D.vessels(c, KNOT.map(function (ln) { return { ln: ln, w: 6.4, rim: false }; }), VESC);
      D.cellWall(c, CAPS, -3.4, 15, WALLC);
    }
    function glowGlom(c, a) { if (a <= .01) return; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#FFE9A8'; [[10, .05], [6, .06], [2, .07]].forEach(function (g) { c.globalAlpha = a * g[1]; c.beginPath(); c.arc(G.cx, G.cy, G.R + g[0], 0, TAU); c.fill(); }); c.restore(); }
    /* one part shown, the rest veiled (a picture's button): `holes` are the stretches to keep clear, each { pts, w } (a line and half
       the width to clear) or { circle: [x, y, r] }. The veil is made on a canvas of its own, so stretches that overlap stay clear */
    var veilCv = null;
    function spot(c, holes, a) {
      var cv = c.canvas, m = c.getTransform ? c.getTransform() : null; if (!cv || !m) return;
      if (!veilCv) veilCv = document.createElement('canvas');
      if (veilCv.width !== cv.width || veilCv.height !== cv.height) { veilCv.width = cv.width; veilCv.height = cv.height; }
      var v = veilCv.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); v.clearRect(0, 0, cv.width, cv.height); v.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
      v.globalCompositeOperation = 'source-over'; v.fillStyle = 'rgba(9,20,33,' + (a == null ? .64 : a) + ')'; v.fillRect(-50, -50, 700, H + 100);
      v.globalCompositeOperation = 'destination-out'; v.lineCap = 'round'; v.lineJoin = 'round'; v.strokeStyle = '#000'; v.fillStyle = '#000';
      holes.forEach(function (h) { if (h.circle) { v.beginPath(); v.arc(h.circle[0], h.circle[1], h.circle[2], 0, TAU); v.fill(); } else { v.lineWidth = h.w * 2; D.trace(v, h.pts); v.stroke(); } });
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(veilCv, 0, 0); c.restore();
    }
    return (NEPHRON = { spot: spot, W: 600, H: H, BY: BY, G: G, TUBE: TUBE, U: U, glom: glom, hw: hw, th: th, coff: coff, at: at, KNOT: KNOT, AFF: AFF, EFF: EFF, CAPL: CAPL, VR: VR, VEIN: VEIN, VRX: VRX, NETL: [EFF, DIV.ln, CAPL, B1.ln, B2.ln, VR].concat(RUNGS.map(function (v) { return v.ln; })), NET: { B1: B1, B2: B2, RUNGS: RUNGS, DIV: DIV, VX: VX }, STUB: STUB, CAPS: CAPS,
      WALLC: WALLC, VESC: VESC, VEINC: VEINC, LUM: LUM, ground: ground, body: body, glow: glow, glowLine: glowLine, glowGlom: glowGlom });
  }


  global.ExArt = { Body: Body, onBody: onBody, R: R, EXTRA: EXTRA, spark: spark, panel: panel, callout: callout, scatter: scatter, TISSUE: TISSUE,
    callTag: callTag, crossRing: crossRing, way: way, wayH: wayH, wayFs: wayFs, wayCur: wayCur, partsAt: partsAt, HEART_R: HEART_R, HEART_L: HEART_L,
    liverCell: liverCell, bodyCell: bodyCell, poreMembrane: poreMembrane, channel: channel, vessel: vessel, breath: breath, lungs: lungs, puff: puff, nephron: nephron };
})(window);
