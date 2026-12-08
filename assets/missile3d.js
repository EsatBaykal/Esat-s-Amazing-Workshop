/* 3B füze sekansı (three.js, WebGL), yaklaşık 10 saniye. Motor çizimine tıklayınca sitenin üstünde oynar:
   1) parçalar patlatılmış görünümde belirir, hızla montajlanır (turbojet arka gövdeye girer)
   2) fırlatıcı yükselir; kanatlar ve kuyruk kanatçıkları gövde boyunca geriye katlanır, füze kanistere girer
   3) kısa geri sayım; kapaklar atılır, buster ateşlenir; füze kanisterden çıkınca kanatlar dışarı açılır
   4) füze dönüp siteye dalar, patlar (ateş topu, duman, kıvılcım, enkaz); sayfa başına döner, başlık yeniden yazılır
   Esc ya da "Geç" ile kapanır. three.js MIT lisanslıdır (assets/vendor/THREE-LICENSE.txt). */
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const MARK = () => (getComputedStyle(document.documentElement).getPropertyValue('--mark') || '#ff5a1f').trim();
const T = (tr, en) => (document.documentElement.lang === 'en' ? en : tr);
const ease = {
  io: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  lin: (t) => t
};
const rnd = (a, b) => a + Math.random() * (b - a);

/* gürültülü duman dokusu: yumuşak kenarlı, içinde düzensiz bulut deseni (birkaç farklı varyasyon) */
function smokeTextures(n) {
  const out = [];
  for (let v = 0; v < n; v++) {
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S);
    const grid = (g) => { const a = []; for (let i = 0; i < (g + 1) * (g + 1); i++) a.push(Math.random()); return a; };
    const oct = [[4, grid(4), .5], [8, grid(8), .3], [16, grid(16), .2]];
    const sample = (g, a, u, w) => { const X = u * g, Y = w * g, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, i = (yy, xx) => a[Math.min(g, yy) * (g + 1) + Math.min(g, xx)]; const s = (t) => t * t * (3 - 2 * t); const top = i(y0, x0) + (i(y0, x0 + 1) - i(y0, x0)) * s(fx), bot = i(y0 + 1, x0) + (i(y0 + 1, x0 + 1) - i(y0 + 1, x0)) * s(fx); return top + (bot - top) * s(fy); };
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const u = px / S, w = py / S, d = Math.hypot(u - .5, w - .5) * 2;
      let nz = 0; oct.forEach(([g, a, amp]) => { nz += sample(g, a, u, w) * amp; });
      const fall = Math.max(0, 1 - d); const al = Math.max(0, Math.min(1, (fall * fall * 1.6) * (.45 + nz * .9) - .08));
      const k = (py * S + px) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = al * 255;
    }
    x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; out.push(t);
  }
  return out;
}

export async function run() {
  /* ---- katman ---- */
  const wrap = document.createElement('div');
  wrap.className = 'm3d';
  wrap.innerHTML = '<canvas></canvas><div class="m3-lb"></div><div class="m3-hud"><span class="m3-t"></span><b class="m3-cd"></b></div><button type="button" class="m3-x">' + T('Geç', 'Skip') + ' ✕</button>';
  const st = document.createElement('style');
  st.textContent = `
  .m3d{position:fixed;inset:0;z-index:2147482900;background:radial-gradient(110% 85% at 50% 45%,rgba(10,14,21,.15),rgba(6,8,12,.55));backdrop-filter:blur(1.5px);-webkit-backdrop-filter:blur(1.5px);opacity:0;transition:opacity .35s}
  .m3d.on{opacity:1}.m3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  .m3-lb{position:absolute;inset:0;pointer-events:none}
  .m3-lb span{position:absolute;transform:translate(-50%,-100%);padding:4px 9px;border:1px solid rgba(234,240,248,.25);border-left:3px solid var(--mark);border-radius:3px;background:rgba(10,14,21,.72);color:#eaf0f8;font:700 13px Manrope,sans-serif;white-space:nowrap;transition:opacity .2s}
  .m3-lb span b{color:var(--mark);margin-right:6px}
  .m3-hud{position:absolute;left:50%;top:9%;transform:translateX(-50%);text-align:center;pointer-events:none}
  .m3-t{display:block;font:800 15px Manrope,sans-serif;letter-spacing:.2em;color:var(--mark);text-shadow:0 0 14px rgba(255,90,31,.6)}
  .m3-cd{display:block;margin-top:8px;font:800 clamp(56px,9vw,110px)/1 Unbounded,sans-serif;color:#eaf0f8}
  .m3-x{position:absolute;right:18px;top:18px;min-height:40px;padding:0 14px;border:1px solid rgba(234,240,248,.3);border-radius:3px;background:rgba(10,14,21,.6);color:#eaf0f8;font:700 14px Manrope,sans-serif;cursor:pointer}
  .m3-x:hover{border-color:#eaf0f8}
  .m3-fl{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 60%,rgba(255,236,200,.7),rgba(255,140,60,.25) 35%,transparent 65%);opacity:0}`;
  document.head.appendChild(st);
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('on'));
  const canvas = wrap.querySelector('canvas'), lbBox = wrap.querySelector('.m3-lb'), hudT = wrap.querySelector('.m3-t'), hudC = wrap.querySelector('.m3-cd');
  const flash = document.createElement('div'); flash.className = 'm3-fl'; wrap.appendChild(flash);

  /* ---- sahne ---- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 200);
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);
  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x10141c, .55));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-6, 12, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 45 }); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xff8a3d, .7); rim.position.set(8, 3, -6); scene.add(rim);
  const GY = -2.2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .42 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = GY; ground.receiveShadow = true; scene.add(ground);
  const grid = new THREE.GridHelper(40, 40, 0x5a7090, 0x2a3a55); grid.position.y = GY + .01; grid.material.transparent = true; grid.material.opacity = .28; grid.material.depthWrite = false; scene.add(grid);

  /* ---- malzemeler ---- */
  const mark = new THREE.Color(MARK());
  const M = {
    body: new THREE.MeshStandardMaterial({ color: 0xe9edf2, metalness: .35, roughness: .32 }),
    nose: new THREE.MeshStandardMaterial({ color: 0x15181d, metalness: .6, roughness: .25, side: THREE.DoubleSide }),
    fin: new THREE.MeshStandardMaterial({ color: 0xd6dde6, metalness: .4, roughness: .35, side: THREE.DoubleSide }),
    grey: new THREE.MeshStandardMaterial({ color: 0x9aa6b5, metalness: .6, roughness: .35 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3a4352, metalness: .7, roughness: .4 }),
    band: new THREE.MeshStandardMaterial({ color: mark, metalness: .3, roughness: .4, emissive: mark, emissiveIntensity: .25 }),
    hot: new THREE.MeshStandardMaterial({ color: mark, emissive: mark, emissiveIntensity: 1.6 }),
    tube: new THREE.MeshStandardMaterial({ color: 0x8e9aab, metalness: .55, roughness: .45 }),
    tubeGlass: new THREE.MeshStandardMaterial({ color: 0xc9d1db, metalness: .3, roughness: .2, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide }),
    frame: new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: .7, roughness: .45 })
  };
  const aftMat = M.body.clone(); aftMat.transparent = true;
  const shadowed = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
  const cylX = (r1, r2, len, mat, seg = 48, open = false) => { const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1, open); g.rotateZ(Math.PI / 2); return new THREE.Mesh(g, mat); };

  /* ---- füze (burun -X yönünde) ---- */
  const R = .36, missile = new THREE.Group(); scene.add(missile);
  const P = {};
  const add = (id, obj, x, explode, label) => { obj.position.x = x; obj.userData = { home: obj.position.clone(), rot: obj.rotation.x, explode, label }; missile.add(shadowed(obj)); P[id] = obj; return obj; };
  const nosePts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; nosePts.push(new THREE.Vector2(R * Math.sqrt(Math.sin(t * Math.PI / 2)), t * 1.1)); }
  const noseG = new THREE.LatheGeometry(nosePts, 48); noseG.rotateZ(-Math.PI / 2);
  add('nose', new THREE.Mesh(noseG, M.nose), -4.7, new THREE.Vector3(-2.2, 0, 0), T('Arayıcı başlık', 'Seeker'));
  add('b1', cylX(R, R, 2.2, M.body), -2.5, new THREE.Vector3(-1.2, 0, 0), T('Ön gövde', 'Forward body'));
  add('band', cylX(R + .012, R + .012, .14, M.band), -1.33, new THREE.Vector3(0, 1.4, 0), null);
  const aft = new THREE.Group(); aft.add(cylX(R, R, 4.6, aftMat));
  const logoCan = document.createElement('canvas'); logoCan.width = 1024; logoCan.height = 1024;
  const logoTex = new THREE.CanvasTexture(logoCan); logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 8;
  const logoImg = new Image(); logoImg.src = new URL('logo-dark.png', import.meta.url).href;
  logoImg.onload = () => { const c = logoCan.getContext('2d'), w = 300, h = w * logoImg.height / logoImg.width; [0, .5, 1].forEach((u) => { c.save(); c.translate(u * 1024, 360); c.rotate(Math.PI / 2); c.drawImage(logoImg, -w / 2, -h / 2, w, h); c.restore(); }); logoTex.needsUpdate = true; };
  aft.add(cylX(R + .004, R + .004, 4.6, new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, alphaTest: .05, metalness: .2, roughness: .5, depthWrite: false }), 64, true));
  add('aft', aft, 1.02, new THREE.Vector3(1.1, 0, 0), T('Arka gövde', 'Aft body'));
  /* hava alığı (kanistere sığacak kadar alçak) */
  const inShape = new THREE.Shape(); inShape.moveTo(-.6, 0); inShape.lineTo(.6, 0); inShape.lineTo(.6, -.13); inShape.lineTo(-.4, -.13); inShape.closePath();
  const inG = new THREE.ExtrudeGeometry(inShape, { depth: .3, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }); inG.translate(0, -R + .03, -.15);
  add('intake', new THREE.Mesh(inG, M.fin), .9, new THREE.Vector3(0, -1.4, 0), T('Hava alığı', 'Air intake'));
  /* turbojet */
  const eng = new THREE.Group(); eng.add(cylX(.28, .22, 1.5, M.dark, 32));
  const fan = new THREE.Group(); for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, .27, .09), M.grey); b.position.y = .14; b.rotation.y = .5; const h = new THREE.Group(); h.add(b); h.rotation.x = i / 14 * Math.PI * 2; fan.add(h); }
  fan.position.x = -.72; eng.add(fan);
  const comb = cylX(.29, .29, .4, M.hot, 32); comb.position.x = .05; eng.add(comb);
  const en2 = cylX(.2, .14, .3, M.grey, 32); en2.position.x = .9; eng.add(en2);
  add('eng', eng, 2.45, new THREE.Vector3(4.2, 0, 0), 'Turbojet');
  const boost = new THREE.Group(); boost.add(cylX(.33, .33, 1.2, M.grey)); const bNoz = cylX(.22, .3, .28, M.dark, 32); bNoz.position.x = .74; boost.add(bNoz);
  add('boost', boost, 3.95, new THREE.Vector3(5.6, 0, 0), T('Buster', 'Booster'));

  /* kanatlar: hücum kenarındaki menteşeden döner; katlıyken açıklık gövde boyunca geriye yatar,
     veter gövdenin içine girer — böylece füze 0,52 yarıçaplı kanistere sığar */
  const finGeo = (root, tip, span, sweep) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(root, 0); s.lineTo(sweep + tip, span); s.lineTo(sweep, span); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 1 }); g.translate(0, 0, -.0175); return g; };
  const wingG = finGeo(.9, .45, .95, .38), tailG = finGeo(.6, .32, .62, .25);
  const folds = [];
  const makeFin = (geo, xLead, deg, chord) => {
    const hinge = new THREE.Group(); hinge.rotation.x = THREE.MathUtils.degToRad(deg);
    const fold = new THREE.Group(); fold.position.y = R - .01; hinge.add(fold);
    const m = new THREE.Mesh(geo, M.fin); fold.add(m);
    folds.push({ fold, m, chord }); return hinge;
  };
  [45, 135, 225, 315].forEach((deg, i) => {
    const a = THREE.MathUtils.degToRad(deg), dir = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
    add('w' + i, makeFin(wingG, -1.4, deg, .9), -1.4, dir.clone().multiplyScalar(1.3), i === 0 ? T('Katlanır kanatlar', 'Folding wings') : null);
    add('t' + i, makeFin(tailG, 2.7, deg, .6), 2.7, dir.clone().multiplyScalar(1.1).add(new THREE.Vector3(.6, 0, 0)), i === 0 ? T('Kuyruk kanatçıkları', 'Tail fins') : null);
  });
  /* k=0 açık, k=1 katlı */
  const setFold = (k) => folds.forEach(({ fold, m }) => { fold.rotation.z = -Math.PI / 2 * k; m.scale.x = 1 - .62 * k; });

  /* ---- fırlatıcı: 2x2 kanister ---- */
  const launcher = new THREE.Group(); scene.add(launcher);
  const pivot = new THREE.Group(); pivot.position.set(5.2, -1.1, 0); launcher.add(pivot);
  const pack = new THREE.Group(); pack.position.set(-5.2, .55, 0); pivot.add(pack);
  const TR = .52, TL = 10.6, tubes = [];
  [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([row, col], i) => {
    const mesh = cylX(TR, TR, TL, i === 0 ? M.tubeGlass : M.tube, 40, i === 0);
    mesh.position.set(0, row * (TR * 2 + .08), col === 0 ? .56 : -.56); pack.add(i === 0 ? mesh : shadowed(mesh)); tubes.push(mesh);
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x5d6878, metalness: .5, roughness: .5 });
  const capF = cylX(TR + .02, TR + .02, .08, capMat); capF.position.set(-TL / 2 - .04, 0, .56); pack.add(shadowed(capF));
  const capR = cylX(TR + .02, TR + .02, .08, capMat); capR.position.set(TL / 2 + .04, 0, .56); pack.add(shadowed(capR));
  [-3.8, 0, 3.8].forEach((x) => { const f = new THREE.Mesh(new THREE.BoxGeometry(.32, TR * 4 + .5, 2.5), M.frame); f.position.set(x, TR + .04, 0); pack.add(shadowed(f)); });
  const base = new THREE.Mesh(new THREE.BoxGeometry(7.5, .5, 3.4), new THREE.MeshStandardMaterial({ color: 0x2a3446, roughness: .9 })); base.position.set(1.5, -1.95, 0); launcher.add(shadowed(base));
  [-1.2, 1.2].forEach((z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.28, 1.4, .28), M.frame); l.position.set(5.2, -1.45, z); launcher.add(shadowed(l)); });
  const strut = new THREE.Mesh(new THREE.BoxGeometry(.2, 1, .2), M.grey); scene.add(shadowed(strut)); strut.visible = false;
  const SB = new THREE.Vector3(.6, -1.7, 0), STop = new THREE.Vector3();
  const placeStrut = () => { pack.updateWorldMatrix(true, false); pack.localToWorld(STop.set(-.8, -TR - .15, 0)); const dx = STop.x - SB.x, dy = STop.y - SB.y; strut.position.set((STop.x + SB.x) / 2, (STop.y + SB.y) / 2, 0); strut.scale.set(1.6, Math.hypot(dx, dy), 1.6); strut.rotation.z = -Math.atan2(dx, dy); };
  launcher.visible = false;

  /* ---- parçacıklar: renk ve boyut ömür boyunca değişir ---- */
  const smokeTex = smokeTextures(4);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const parts = [];
  const C = (h) => new THREE.Color(h);
  /* o: { pos, vel, s0, s1, life, cols:[c0,c1,c2], op, add, drag, rise, glow } */
  const spawn = (o) => {
    if (parts.length > 1500) { const q = parts.shift(); scene.remove(q.s); q.s.material.dispose(); }
    const m = new THREE.SpriteMaterial({ map: o.glow ? glowTex : smokeTex[(Math.random() * 4) | 0], transparent: true, opacity: 0, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: Math.random() * 6.28 });
    const s = new THREE.Sprite(m); s.position.copy(o.pos); s.scale.setScalar(o.s0); scene.add(s);
    parts.push(Object.assign({ s, t: 0, rv: rnd(-.8, .8), drag: 1.6, rise: .3 }, o));
  };
  const tmpC = new THREE.Color();
  const stepParts = (dt) => {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; const k = p.t / p.life;
      if (k >= 1) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); continue; }
      p.vel.multiplyScalar(Math.max(0, 1 - p.drag * dt)); p.vel.y += p.rise * dt; p.s.position.addScaledVector(p.vel, dt);
      if (p.s.position.y < GY + .1) { p.s.position.y = GY + .1; p.vel.y = Math.abs(p.vel.y) * .2; }
      p.s.scale.setScalar(p.s0 + (p.s1 - p.s0) * ease.out(k));
      p.s.material.rotation += p.rv * dt;
      const [a, b, c] = p.cols; if (k < .35) tmpC.copy(a).lerp(b, k / .35); else tmpC.copy(b).lerp(c, (k - .35) / .65); p.s.material.color.copy(tmpC);
      p.s.material.opacity = p.op * (k < .08 ? k / .08 : Math.pow(1 - (k - .08) / .92, 1.4));
    }
  };
  const WHITE = C(0xfff4dc), YEL = C(0xffc060), ORA = C(0xff7a28), RED = C(0x7a2a10), SMK = C(0x3a3f47), SMK2 = C(0x8a929e), LS = C(0xc3cad3);
  /* kıvılcım çizgileri */
  const SPN = 90, sparkPos = new Float32Array(SPN * 6), sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.LineBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const sparks = new THREE.LineSegments(sparkGeo, sparkMat); sparks.frustumCulled = false; scene.add(sparks);
  let sparkData = [];

  /* ---- alev ---- */
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa060, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff1e0, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Group(); const fl1 = new THREE.Mesh(new THREE.ConeGeometry(.3, 2.6, 24, 1, true), flameMat); fl1.rotation.z = Math.PI / 2; fl1.position.x = 1.3;
  const fl2 = new THREE.Mesh(new THREE.ConeGeometry(.16, 1.3, 20, 1, true), coreMat); fl2.rotation.z = Math.PI / 2; fl2.position.x = .65;
  flame.add(fl1, fl2); flame.position.x = 4.75; flame.visible = false; missile.add(flame);
  const fireLight = new THREE.PointLight(0xff8a3d, 0, 18, 1.6); fireLight.position.x = 5.2; missile.add(fireLight);

  /* ---- etiketler ---- */
  const labels = []; let ln = 0;
  Object.values(P).forEach((o) => { if (!o.userData.label) return; const e = document.createElement('span'); e.innerHTML = '<b>' + (++ln) + '</b>' + o.userData.label; e.style.opacity = 0; lbBox.appendChild(e); labels.push({ o, e }); });
  const v3 = new THREE.Vector3();
  const drawLabels = () => labels.forEach(({ o, e }) => { o.getWorldPosition(v3); v3.y += .6; v3.project(camera); e.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; e.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px'; });

  /* ---- zaman ---- */
  let alive = true, now = 0, last = performance.now(), waiters = [];
  const tweens = [];
  const tween = (dur, fn, ez = ease.io, delay = 0) => new Promise((res) => tweens.push({ t0: now + delay, dur, fn, ez, res }));
  const sleep = (ms) => tween(ms / 1000, () => {});
  const cam = { r: 15, theta: -.55, phi: .32, target: new THREE.Vector3(), orbit: .12 };
  const placeCam = () => { const { r, theta, phi, target } = cam; camera.position.set(target.x + r * Math.sin(theta) * Math.cos(phi), target.y + r * Math.sin(phi), target.z + r * Math.cos(theta) * Math.cos(phi)); camera.lookAt(target); };
  let shake = 0, follow = null, onFrame = null;
  const reveal = () => {
    try { scrollTo({ top: 0, behavior: 'instant' }); } catch (e) { scrollTo(0, 0); }
    const h = document.querySelector('h1'); if (!h) return;
    h.classList.add('now'); void h.offsetWidth; h.classList.remove('now');
    h.animate([{ transform: 'scale(1.06)', filter: 'drop-shadow(0 0 26px ' + MARK() + ')' }, { transform: 'none', filter: 'drop-shadow(0 0 0 transparent)' }], { duration: 1100, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  const close = () => {
    if (!alive) return; alive = false; wrap.classList.remove('on');
    tweens.splice(0).forEach((w) => w.res()); waiters.splice(0).forEach((f) => f());
    setTimeout(() => {
      removeEventListener('resize', resize); removeEventListener('keydown', onKey);
      renderer.dispose(); pmrem.dispose(); smokeTex.forEach((t) => t.dispose());
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { if (m.map && !smokeTex.includes(m.map)) m.map.dispose(); m.dispose(); }); });
      wrap.remove(); st.remove();
    }, 380);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  wrap.querySelector('.m3-x').addEventListener('click', close);

  (function loop() {
    if (!alive) return;
    const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; now += dt;
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; if (now < w.t0) continue; const k = Math.min(1, (now - w.t0) / w.dur); w.fn(w.ez(k), k); if (k >= 1) { tweens.splice(i, 1); w.res(); } }
    cam.theta += cam.orbit * dt;
    if (follow) cam.target.lerp(follow(), Math.min(1, dt * 4));
    placeCam();
    if (shake > 0) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; shake = Math.max(0, shake - dt * 1.6); }
    if (onFrame) onFrame(dt);
    stepParts(dt);
    if (sparkData.length) {
      let alive2 = 0;
      sparkData.forEach((s, i) => { s.t += dt; s.v.y -= 9.8 * dt; s.v.multiplyScalar(1 - .6 * dt); s.p.addScaledVector(s.v, dt); if (s.p.y < GY) { s.p.y = GY; s.v.y *= -.3; } const tail = s.p.clone().addScaledVector(s.v, -.035); sparkPos.set([s.p.x, s.p.y, s.p.z, tail.x, tail.y, tail.z], i * 6); if (s.t < s.life) alive2++; });
      sparkGeo.attributes.position.needsUpdate = true; sparkMat.opacity = Math.max(0, sparkMat.opacity - dt * .8); if (!alive2) sparkData = [];
    }
    drawLabels(); renderer.render(scene, camera); requestAnimationFrame(loop);
  })();
  const check = () => { if (!alive) throw new Error('kapandı'); };

  try {
    /* 1) patlatılmış görünüm (hızlı) */
    Object.values(P).forEach((o) => { o.position.copy(o.userData.home).add(o.userData.explode); o.scale.setScalar(.001); });
    aftMat.opacity = .3;
    await Promise.all(Object.values(P).map((o, i) => tween(.42, (e) => { o.scale.setScalar(Math.max(.001, e)); o.rotation.x = o.userData.rot + (1 - e) * 2.2; }, ease.back, i * .03)));
    labels.forEach(({ e }) => { e.style.opacity = 1; });
    await sleep(550); check();

    /* 2) montaj: parçalar üst üste binen kısa hareketlerle yerine oturur */
    const ring = (o, off) => { const w = new THREE.Vector3(); o.getWorldPosition(w).add(off || new THREE.Vector3()); for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28; spawn({ pos: w.clone(), vel: new THREE.Vector3(0, Math.cos(a), Math.sin(a)).multiplyScalar(2.2), s0: .12, s1: .2, life: .35, cols: [WHITE, ORA, ORA], op: .9, add: true, glow: true, drag: 3, rise: 0 }); } };
    const mate = (ids, dur, delay, off) => Promise.all(ids.map((id) => { const o = P[id], from = o.position.clone(); return tween(dur, (e) => o.position.lerpVectors(from, o.userData.home, e), ease.io, delay); })).then(() => { if (off !== undefined) ring(P[ids[0]], off); labels.forEach((l) => { if (ids.some((id) => P[id] === l.o)) l.e.style.opacity = 0; }); });
    await Promise.all([
      mate(['b1'], .38, 0, new THREE.Vector3(1.1, 0, 0)), mate(['nose'], .38, .12, new THREE.Vector3(.5, 0, 0)),
      mate(['aft'], .38, .2, new THREE.Vector3(-2.3, 0, 0)), mate(['band'], .32, .32), mate(['intake'], .32, .4),
      mate(['eng'], .5, .45, new THREE.Vector3(.8, 0, 0))
    ]);
    tween(.25, (e) => { aftMat.opacity = .3 + .7 * e; }).then(() => { aftMat.transparent = false; });
    await Promise.all([mate(['boost'], .32, 0, new THREE.Vector3(-.6, 0, 0)), mate(['t0', 't1', 't2', 't3'], .34, .1), mate(['w0', 'w1', 'w2', 'w3'], .34, .18)]);
    labels.forEach(({ e }) => { e.style.opacity = 0; });
    check();

    /* 3) fırlatıcı yükselir; kanatlar katlanır; füze kanistere girer; fırlatıcı açılanır */
    launcher.visible = true; launcher.position.y = -6; cam.orbit = .04;
    const tubePos = new THREE.Vector3(); const behind = new THREE.Vector3(), m0 = missile.position.clone();
    tween(.6, (e) => { launcher.position.y = -6 + 6 * e; }, ease.out);
    tween(.9, (e) => { cam.r = 15 + 6 * e; cam.phi = .32 + .04 * e; cam.target.set(.8 * e, 1.2 * e, 0); });
    await sleep(600); tubes[0].getWorldPosition(tubePos); behind.copy(tubePos).add(new THREE.Vector3(TL + .8, 0, 0));
    hudT.textContent = T('KANATLAR KATLANIYOR', 'FOLDING WINGS');
    await Promise.all([tween(.55, (e) => missile.position.lerpVectors(m0, behind, e)), tween(.45, (e) => setFold(e), ease.io, .1)]);
    hudT.textContent = '';
    await tween(.45, (e) => missile.position.lerpVectors(behind, tubePos, e), ease.out);
    pack.attach(missile); strut.visible = true; placeStrut();
    await tween(.65, (e) => { pivot.rotation.z = -THREE.MathUtils.degToRad(30) * e; placeStrut(); }, ease.io);
    check();

    /* geri sayım (kısa) */
    hudT.textContent = T('HEDEF KİLİTLENDİ', 'TARGET LOCKED');
    for (const n of [3, 2, 1]) { hudC.textContent = n; hudC.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-out' }); await sleep(290); check(); }
    hudC.textContent = ''; hudT.textContent = T('ATEŞ', 'FIRE');

    /* 4) ateşleme */
    flash.animate([{ opacity: .8 }, { opacity: 0 }], { duration: 350, easing: 'ease-out' });
    shake = .35; flame.visible = true; fireLight.intensity = 60;
    const axis = new THREE.Vector3(-1, 0, 0).applyQuaternion(pack.getWorldQuaternion(new THREE.Quaternion())).normalize();
    [[capF, axis.clone().multiplyScalar(9).add(new THREE.Vector3(0, 3, 2))], [capR, axis.clone().multiplyScalar(-7).add(new THREE.Vector3(0, -1, 3))]].forEach(([cap, v]) => {
      scene.attach(cap); const p0 = cap.position.clone(), r0 = cap.rotation.clone();
      tween(1.2, (e, k) => { cap.position.copy(p0).addScaledVector(v, k).add(new THREE.Vector3(0, -6 * k * k, 0)); cap.rotation.set(r0.x + k * 9, r0.y + k * 6, r0.z); if (cap.position.y < GY) cap.visible = false; }, ease.lin);
    });
    const rear = pack.localToWorld(new THREE.Vector3(TL / 2 + .3, 0, .56));
    for (let i = 0; i < 40; i++) spawn({ pos: rear.clone(), vel: axis.clone().multiplyScalar(-rnd(3, 9)).add(new THREE.Vector3(rnd(-1.5, 1.5), rnd(0, 2), rnd(-2, 2))), s0: rnd(.6, 1), s1: rnd(2.5, 4), life: rnd(1.6, 2.6), cols: [SMK2, LS, LS], op: .55 });
    for (let i = 0; i < 14; i++) spawn({ pos: rear.clone(), vel: axis.clone().multiplyScalar(-rnd(4, 8)), s0: .5, s1: 1.4, life: .35, cols: [WHITE, YEL, ORA], op: .9, add: true });

    /* uçuş: kanisterden çıkınca kanatlar açılır; tırmanır, buster ayrılır, dönüp siteye dalar */
    scene.attach(missile);
    const start = missile.position.clone(), q0 = missile.quaternion.clone();
    let tf = 0, opened = false, sep = false, booster = null, bVel = new THREE.Vector3(), prevTail = null, dive = null;
    const dirNow = axis.clone(), impact = new THREE.Vector3(-3.5, GY, -1.2);
    follow = () => missile.position.clone().lerp(start, .45);
    cam.orbit = 0;
    tween(1.2, (e) => { cam.r = 21 - 6 * e; cam.theta += (-.35 - cam.theta) * .05; });
    let impactRes; const impactP = new Promise((r) => { impactRes = r; waiters.push(r); });
    onFrame = (dt) => {
      tf += dt;
      if (!dive) {
        const s = 2.5 * tf + 7 * tf * tf;
        missile.position.copy(start).addScaledVector(axis, s);
        if (!opened && s > TL / 2 + 5) { opened = true; hudT.textContent = T('KANATLAR AÇILDI', 'WINGS DEPLOYED'); tween(.35, (e) => setFold(1 - e), ease.back); }
        if (!sep && tf > 1.25) {
          sep = true; booster = P.boost; scene.attach(booster); bVel.copy(axis).multiplyScalar(6).add(new THREE.Vector3(0, -.5, 1.2));
          flame.position.x = 3.4; fl1.scale.setScalar(.6);
        }
        if (tf > 1.6) {
          const p0 = missile.position.clone();
          dive = { p0, c: p0.clone().addScaledVector(axis, 5).add(new THREE.Vector3(1, 4, 0)), t: 0, dur: 1.05 };
          hudT.textContent = T('HEDEFE DALIŞ', 'TERMINAL DIVE');
          follow = () => impact.clone().add(new THREE.Vector3(1, 2.2, 0));
          const th0 = cam.theta; tween(.9, (e) => { cam.theta = th0 + (.15 - th0) * e; cam.r = 15 + 11 * e; cam.phi = .36 - .02 * e; });
        }
      } else {
        dive.t = Math.min(1, dive.t + dt / dive.dur); const u = dive.t * dive.t * (1.4 - .4 * dive.t), w = 1 - u;
        const a = dive.p0, c = dive.c, b = impact;
        const pos = new THREE.Vector3(w * w * a.x + 2 * w * u * c.x + u * u * b.x, w * w * a.y + 2 * w * u * c.y + u * u * b.y, w * w * a.z + 2 * w * u * c.z + u * u * b.z);
        const d = pos.clone().sub(missile.position); if (d.lengthSq() > 1e-8) { d.normalize(); dirNow.copy(d); missile.quaternion.setFromUnitVectors(new THREE.Vector3(-1, 0, 0), d); }
        missile.position.copy(pos);
        if (dive.t >= 1) { onFrame = null; impactRes(); }
      }
      if (booster) { bVel.y -= 9.8 * dt; booster.position.addScaledVector(bVel, dt); booster.rotation.x += 2 * dt; booster.rotation.z += 3 * dt; if (booster.position.y < GY - 1) { booster.visible = false; booster = null; } }
      flame.scale.set(1 + Math.random() * .25, 1 + Math.random() * .15, 1 + Math.random() * .15); fireLight.intensity = 40 + Math.random() * 30;
      const tail = missile.localToWorld(new THREE.Vector3(sep ? 3.4 : 4.8, 0, 0));
      if (!prevTail) prevTail = tail.clone();
      const n = Math.min(40, Math.ceil(prevTail.distanceTo(tail) / .22));
      for (let j = 1; j <= n; j++) {
        const q = prevTail.clone().lerp(tail, j / n);
        spawn({ pos: q, vel: dirNow.clone().multiplyScalar(-1).add(new THREE.Vector3(rnd(-.3, .3), rnd(0, .4), rnd(-.3, .3))), s0: .3, s1: rnd(1.2, 1.8), life: rnd(1.6, 2.2), cols: [LS, LS, SMK2], op: .32, drag: 2, rise: .15 });
        if (j % 3 === 0) spawn({ pos: q.clone(), vel: dirNow.clone().multiplyScalar(-2), s0: .35, s1: .5, life: .22, cols: [WHITE, YEL, ORA], op: .8, add: true, glow: true, rise: 0 });
      }
      prevTail.copy(tail);
    };
    await impactP; check();

    /* 5) patlama */
    const at = impact.clone();
    missile.visible = false; flame.visible = false; fireLight.intensity = 0; hudT.textContent = '';
    flash.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }); shake = .7;
    document.body.animate([0, 1, 2, 3, 4, 5, 6].map((k) => ({ transform: k === 6 ? 'none' : 'translate(' + rnd(-7, 7) + 'px,' + rnd(-5, 5) + 'px)' })), { duration: 420 });
    const pl = new THREE.PointLight(0xffa050, 420, 40, 1.4); pl.position.copy(at).add(new THREE.Vector3(0, 1.2, 0)); scene.add(pl);
    tween(1.1, (e, k) => { pl.intensity = 420 * Math.pow(1 - k, 2.2) * (.85 + Math.random() * .3); }, ease.lin);
    /* yanık izi */
    const scorchTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(10,8,6,.85)'); g.addColorStop(.5, 'rgba(20,16,12,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    const scorch = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: scorchTex, transparent: true, opacity: 0, depthWrite: false }));
    scorch.rotation.x = -Math.PI / 2; scorch.position.copy(at).setY(GY + .02); scene.add(scorch);
    tween(.4, (e) => { scorch.material.opacity = e; });
    /* çekirdek parlaması ve ateş topu: beyaz → sarı → turuncu → koyu kırmızı, sonra dumana döner */
    for (let i = 0; i < 6; i++) spawn({ pos: at.clone().add(new THREE.Vector3(0, .5, 0)), vel: new THREE.Vector3(0, .5, 0), s0: 2.2, s1: rnd(7, 9), life: rnd(.25, .4), cols: [WHITE, WHITE, YEL], op: 1, add: true, glow: true, rise: 0 });
    for (let i = 0; i < 34; i++) { const v = new THREE.Vector3(rnd(-1, 1), rnd(.3, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(3.5, 8.5)); spawn({ pos: at.clone().add(new THREE.Vector3(0, .6, 0)), vel: v, s0: rnd(1, 1.8), s1: rnd(4, 6.5), life: rnd(.8, 1.2), cols: [YEL, ORA, RED], op: .95, add: true, drag: 3.2, rise: 1.5 }); }
    /* duman: ateş topunun içinden yükselen koyu bulut ve yerde yayılan toz halkası */
    for (let i = 0; i < 30; i++) { const v = new THREE.Vector3(rnd(-1, 1), rnd(.6, 1.6), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 4.5)); spawn({ pos: at.clone().add(new THREE.Vector3(rnd(-.8, .8), .8, rnd(-.8, .8))), vel: v, s0: rnd(1.5, 2.6), s1: rnd(6, 9.5), life: rnd(2.2, 3.2), cols: [ORA, SMK, SMK], op: .75, drag: 1.2, rise: .9 }); }
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.28; spawn({ pos: at.clone().setY(GY + .25), vel: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(rnd(8, 12)), s0: .9, s1: rnd(2.6, 3.6), life: rnd(1.2, 1.8), cols: [SMK2, SMK2, LS], op: .45, drag: 2.4, rise: .05 }); }
    /* kıvılcımlar ve enkaz */
    sparkData = []; for (let i = 0; i < SPN; i++) sparkData.push({ p: at.clone().add(new THREE.Vector3(0, .4, 0)), v: new THREE.Vector3(rnd(-1, 1), rnd(.2, 1.3), rnd(-1, 1)).normalize().multiplyScalar(rnd(8, 19)), t: 0, life: rnd(.7, 1.4) });
    sparkMat.opacity = 1;
    for (let i = 0; i < 16; i++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(rnd(.08, .22), .04, rnd(.08, .2)), i % 2 ? M.dark : M.body); d.position.copy(at).add(new THREE.Vector3(0, .4, 0)); d.castShadow = true; scene.add(d);
      const v = new THREE.Vector3(rnd(-1, 1), rnd(.5, 1.4), rnd(-1, 1)).normalize().multiplyScalar(rnd(4, 8)), sp = new THREE.Vector3(rnd(0, 14), rnd(0, 14), rnd(0, 14));
      tween(1.6, (e, k) => { const t = k * 1.6; d.position.set(at.x + v.x * t, Math.max(GY + .03, at.y + .4 + v.y * t - 4.9 * t * t), at.z + v.z * t); d.rotation.set(sp.x * t, sp.y * t, sp.z * t); }, ease.lin);
    }
    await sleep(1500);
  } catch (e) { if (alive) console.warn('füze sekansı:', e); }
  close();
  reveal();
  if (window.ewTrack) window.ewTrack('füze fırlatıldı (3B)');
}
