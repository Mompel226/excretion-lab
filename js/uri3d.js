/* ============================================================
   uri3d.js — the urinary system of one real body in three dimensions, for the Excretion Lab (station 4).

   Loaded ONLY when its station opens, by a dynamic import(), so a reader who never reaches it never downloads three.js or the
   model. Everything is in this repository: js/vendor/three (three.js r185.1, MIT) and assets/3d/uri.bin with uri.json, built by
   labs/excretion-lab-source/uri3d-build/build_uri.py from BodyParts3D (The Database Center for Life Science, CC BY-SA 2.1 JP):
   the real kidneys, ureters, bladder, urethra, renal arteries and veins, the aorta and vena cava, and the bones round them,
   each whole, in its true place. Frame: 1 unit = 1 dm, +x the body's LEFT, +y up, +z forward, so the camera in front sees the
   person facing you, their right kidney on your left.

   A press on a part lights its group (both kidneys, both ureters …) by its own surface: the part glows, everything else is
   veiled (memory highlight-the-exact-part). Each name ends ON its part: a point of the part's surface that faces the camera,
   found by casting a ray from the camera to it and keeping it only if the part is the first thing the ray meets.
   ============================================================ */
import * as THREE from './vendor/three/build/three.module.min.js?v=0.185.1';
import { OrbitControls } from './vendor/three/examples/jsm/controls/OrbitControls.js?v=0.185.1';

const GROUP_NAME = { kidneys: 'kidney', ureters: 'ureter', bladder: 'bladder', urethra: 'urethra', vessels: 'renal artery and renal vein', big: 'aorta and vena cava' };
/* where each name sits: the part, a point of it (in the model's own frame), and the side of the picture its name stands on */
const ANCHORS = [
  { g: 'kidneys', id: 'kidneyR', pt: [-0.86, 1.45, 0.0], side: 'L', text: 'kidney' },
  { g: 'ureters', id: 'ureterR', pt: [-0.5, 0.45, 0.0], side: 'L', text: 'ureter' },
  { g: 'bladder', id: 'bladder', pt: [0.18, -0.9, 0.45], side: 'R', text: 'bladder' },
  { g: 'urethra', id: 'urethra', pt: [0.0, -1.7, 0.6], side: 'R', text: 'urethra' },
  { g: 'vessels', id: 'renalAL', pt: [0.42, 1.52, 0.2], side: 'R', text: 'renal artery' },
  { g: 'vessels', id: 'renalVL', pt: [0.32, 1.44, 0.38], side: 'R', text: 'renal vein' },
  { g: 'big', id: 'aorta', pt: [0.12, 0.9, 0.38], side: 'R', text: 'aorta' },
  { g: 'big', id: 'ivc', pt: [-0.15, 0.9, 0.42], side: 'L', text: 'vena cava' }
];

let MODEL = null;
function loadModel() {
  if (MODEL) return MODEL;
  const base = new URL('../assets/3d/', import.meta.url), v = '?v=1';
  MODEL = Promise.all([fetch(new URL('uri.json' + v, base)).then((r) => r.json()), fetch(new URL('uri.bin' + v, base)).then((r) => r.arrayBuffer())]);
  return MODEL;
}

export function mount(fig, opts) {
  const o = opts || {};
  const wrap = document.createElement('div'); wrap.className = 'u3v__stage';
  const canvas = document.createElement('canvas'); canvas.className = 'u3v__cv';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'u3v__names'); svg.setAttribute('aria-hidden', 'true');
  const chip = document.createElement('div'); chip.className = 'turnchip'; chip.innerHTML = '<span aria-hidden="true">⟲</span> Drag to turn';
  /* the names a press leaves fade out (a copy on a layer under the new names; the animator's review, 5 Dec 2026) */
  const svgOld = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svgOld.setAttribute('class', 'u3v__names u3v__names--old'); svgOld.setAttribute('aria-hidden', 'true');
  wrap.appendChild(canvas); wrap.appendChild(svgOld); wrap.appendChild(svg); wrap.appendChild(chip); fig.appendChild(wrap);
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4656, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff0e6, .6); rim.position.set(4, 2, -3); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 100);
  cam.position.set(0, 1.2, 11);
  const ctl = new OrbitControls(cam, canvas); ctl.enablePan = false; ctl.enableDamping = !still; ctl.minDistance = 6; ctl.maxDistance = 22; ctl.target.set(0, 1.2, 0);
  /* it turns all the way round, but never over the top or under the feet (docs/PICTURE-STANDARD.md, H: the 3D designer, 5 Dec 2026) */
  ctl.minPolarAngle = .35; ctl.maxPolarAngle = Math.PI - .35;
  /* once it has been turned, one press brings it back to the first view, gently (at once with Reduce motion) */
  const front = document.createElement('button'); front.type = 'button'; front.className = 'u3v__front'; front.hidden = true;
  front.innerHTML = '<span aria-hidden="true">↺</span> Front view'; wrap.appendChild(front);
  let fly = null;
  front.addEventListener('click', () => {
    const d = cam.position.distanceTo(ctl.target), to = ctl.target.clone().add(new THREE.Vector3(0, 0, d));
    if (still) { cam.position.copy(to); cam.lookAt(ctl.target); ctl.update(); dirty = true; return; }
    fly = { from: cam.position.clone(), to, t0: performance.now() }; dirty = true;
  });
  ctl.addEventListener('start', () => { chip.classList.add('is-used'); front.hidden = false; fly = null; });
  const meshes = [], byId = {}, FADE = new Map(), FIT_H = 7.9;   /* from the first thoracic vertebra to the end of the urethra, and a margin, in model units (5.3 until the whole rib cage came in, 9 Dec 2026: the urethra had run off the frame) */
  let lit = null, running = false, raf = 0, dirty = true, ready = false, fadeT0 = 0, fading = false;
  loadModel().then(([meta, buf]) => {
    meta.parts.forEach((p) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, p.pos, p.v * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, p.nrm, p.v * 3), 3, true));
      g.setIndex(new THREE.BufferAttribute(p.wide ? new Uint32Array(buf, p.idx, p.n) : new Uint16Array(buf, p.idx, p.n), 1));
      const bone = p.group === 'bone';
      const m = new THREE.MeshStandardMaterial({ color: p.color, roughness: bone ? .8 : .5, metalness: 0, transparent: bone, opacity: bone ? .35 : 1, depthWrite: !bone });
      const mesh = new THREE.Mesh(g, m); mesh.userData = p; mesh.renderOrder = bone ? 2 : 1;
      scene.add(mesh); meshes.push(mesh); byId[p.id] = mesh;
    });
    ready = true; light(lit); dirty = true; tick();
  });
  /* a part lights by its own surface; the rest is veiled */
  function light(group) {
    if (!still && svg.innerHTML && (group || null) !== lit) {
      svgOld.setAttribute('viewBox', svg.getAttribute('viewBox') || ''); svgOld.innerHTML = svg.innerHTML;
      svgOld.style.transition = 'none'; svgOld.style.opacity = '1'; void svgOld.getBoundingClientRect();
      svgOld.style.transition = 'opacity .3s ease-out'; svgOld.style.opacity = '0';
      clearTimeout(svgOld.__t); svgOld.__t = setTimeout(() => { svgOld.innerHTML = ''; }, 380);
    }
    lit = group || null;
    meshes.forEach((mesh) => {
      /* a lit part glows in its own colour (red stays red, blue blue) and is drawn after the bones, so no vertebra veils it; with the
         renal vessels lit, the aorta and the vena cava they join stay in sight (audit 4, 4 Dec 2026) */
      const p = mesh.userData, on = !lit || p.group === lit || (lit === 'vessels' && p.group === 'big'), bone = p.group === 'bone', m = mesh.material;
      /* the renal pelvis lies inside its kidney: seen only while the kidney is solid (at rest, or lit); veiled, it showed through and
         flared as bright as the lit ureters (the 3D designer's review, 5 Dec 2026). It leaves early and comes back late */
      const pelvis = /^pelvis/.test(p.id), op1 = pelvis ? (!lit || lit === 'kidneys' ? 1 : 0) : bone ? (lit ? .18 : .35) : on ? 1 : .22, em1 = on && lit && p.group === lit ? new THREE.Color(p.color).multiplyScalar(.3) : new THREE.Color(0x000000);
      FADE.set(mesh, { op0: m.opacity, op1, em0: m.emissive.clone(), em1, early: pelvis && op1 < m.opacity, late: pelvis && op1 > m.opacity });
      mesh.renderOrder = bone ? 2 : on && lit && p.group === lit ? 3 : 1;
      /* see-through while it fades if either end is see-through; opaque again only at the end, so nothing flickers */
      const tr = bone || op1 < 1 || m.opacity < 1; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; }
    });
    /* the change fades in 0.32 s, never in one frame (docs/PICTURE-STANDARD.md, H); at once with Reduce motion */
    fadeT0 = performance.now(); fading = !still; if (!fading) fadeTo(1);
    dirty = true;
  }
  function fadeTo(f) {
    meshes.forEach((mesh) => {
      const F = FADE.get(mesh); if (!F) return; const m = mesh.material, g = F.early ? Math.min(1, f / .4) : F.late ? Math.max(0, (f - .6) / .4) : f;
      m.opacity = F.op0 + (F.op1 - F.op0) * g; m.emissive.copy(F.em0).lerp(F.em1, g);
      if (f >= 1) { const tr = mesh.userData.group === 'bone' || F.op1 < 1; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } }
    });
  }
  const ray = new THREE.Raycaster();
  function visible(mesh, pt) {
    const dir = pt.clone().sub(cam.position), d = dir.length(); ray.set(cam.position, dir.normalize());
    const hit = ray.intersectObjects(meshes.filter((m) => m.userData.group !== 'bone' && (!lit || m.userData.group === lit || m === mesh)), false)[0];
    return !!hit && hit.object === mesh;   /* its own part is what is seen there: the bladder's name had vanished when it turned (d unused) */
  }
  /* the nearest point of the part's surface to an anchor, so the name's line ends ON the part */
  function onPart(mesh, pt) {
    const pos = mesh.geometry.attributes.position, P = new THREE.Vector3(...pt), q = new THREE.Vector3(), best = new THREE.Vector3(); let bd = 1e9;
    for (let i = 0; i < pos.count; i += 3) { q.fromBufferAttribute(pos, i); const d = q.distanceToSquared(P); if (d < bd) { bd = d; best.copy(q); } }
    return best;
  }
  const SNAP = {};
  function names() {
    const r = wrap.getBoundingClientRect(), W = r.width, H = r.height, f = Math.max(12, Math.min(14, W / 34));
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const L = [], R = [];
    ANCHORS.forEach((a) => {
      if (lit && a.g !== lit) return;
      if (!lit && (a.g === 'vessels' || a.g === 'big')) return;
      const mesh = byId[a.id]; if (!mesh) return;
      const pt = SNAP[a.id] || (SNAP[a.id] = onPart(mesh, a.pt));
      if (!visible(mesh, pt)) return;
      const s = pt.clone().project(cam), x = (s.x + 1) / 2 * W, y = (1 - s.y) / 2 * H;
      (a.side === 'L' ? L : R).push({ x, y, text: a.text });
    });
    const CL = window.CircLearn, items = L.map((n, i) => ({ id: 'l' + i, text: n.text, x: n.x, y: n.y, side: 'L' })).concat(R.map((n, i) => ({ id: 'r' + i, text: n.text, x: n.x, y: n.y, side: 'R' })));
    let out = '';
    /* the names stand in the two side margins, over the dark ground beside the model: `left` and `right` are the margins' INNER edges
       (the words end at the left one and start at the right one), so the words lie on the picture (the audit's look, 4 Dec 2026: they
       were placed at the outer edges, off the picture, and only their lines showed) */
    const M = Math.min(132, W * .24);
    /* the names of a new part fade in with it */
    if (fading) { const e = Math.min(1, (performance.now() - fadeT0) / 350), op = e * e * (3 - 2 * e); items.forEach((q) => { q.op = op; }); }
    if (CL && CL.labels) out = CL.labels({ items, left: M, right: W - M, font: f, top: 8, bottom: H - 8, gap: 6, width: M - 18 });
    svg.innerHTML = out;
  }
  function size() {
    const r = wrap.getBoundingClientRect(); if (!r.width || !r.height) return false;
    renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height;
    /* the whole model fills the picture: from the top of the rib cage to the end of the urethra */
    const fitH = FIT_H, fov = cam.fov * Math.PI / 180, dist = (fitH / 2) / Math.tan(fov / 2) / Math.min(1, cam.aspect * 1.05);
    if (!size.done) { cam.position.setLength(dist); size.done = true; }
    cam.updateProjectionMatrix(); return true;
  }
  const ro = window.ResizeObserver ? new ResizeObserver(() => { size(); dirty = true; }) : null; if (ro) ro.observe(wrap);
  ctl.addEventListener('change', () => { dirty = true; });
  function tick() {
    raf = 0; if (!running) return;
    if (fly) { const e = Math.min(1, (performance.now() - fly.t0) / 650), f = e * e * (3 - 2 * e), d = fly.from.distanceTo(ctl.target);
      cam.position.copy(fly.from).lerp(fly.to, f).sub(ctl.target).setLength(d).add(ctl.target); cam.lookAt(ctl.target); if (e >= 1) fly = null; dirty = true; }
    if (fading) { const e = Math.min(1, (performance.now() - fadeT0) / 320); fadeTo(e * e * (3 - 2 * e)); if (e >= 1) fading = false; dirty = true; }
    if (ctl.enableDamping) ctl.update();
    if (dirty && ready && size()) { renderer.render(scene, cam); names(); dirty = false; }
    raf = requestAnimationFrame(tick);
  }
  /* a press on a part names its group */
  canvas.addEventListener('pointerup', (e) => {
    if (e.button !== 0 || !ready || (e.pointerType === 'mouse' && downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4)) return;
    const r = canvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m, cam);
    const hit = ray.intersectObjects(meshes.filter((x) => x.userData.group !== 'bone'), false)[0];
    if (hit && hit.object.userData.group !== 'big' && o.onPick) o.onPick(hit.object.userData.group);
  });
  let downAt = null; canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  return {
    light, start() { running = true; dirty = true; if (!raf) raf = requestAnimationFrame(tick); }, stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    /* the tools: draw now, and say where each name ended */
    __draw() { size(); renderer.render(scene, cam); names(); return svg.innerHTML; }, __cam: cam, __meshes: meshes
  };
}
