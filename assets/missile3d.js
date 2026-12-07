/* 3B füze sekansı (three.js, WebGL). Motor çizimine tıklayınca tam ekran açılır:
   1) parçalar patlatılmış görünümde, etiketleriyle (CAD gibi), kamera etrafında döner
   2) parçalar sırayla montajlanır, jet motoru arka gövdeye girer, katlanır kanatlar açılır
   3) 2x2 kanisterli fırlatıcı yerden yükselir, füze kanistere yüklenir, fırlatıcı açılanır
   4) kilitlenme ve geri sayım; kapaklar atılır, buster ateşlenir, füze duman iziyle çıkar, buster ayrılır
   Esc, "Geç" ya da boş alana tıklama ile kapanır. three.js MIT lisanslıdır (assets/vendor/THREE-LICENSE.txt). */
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const MARK = () => (getComputedStyle(document.documentElement).getPropertyValue('--mark') || '#ff5a1f').trim();
const EN = () => document.documentElement.lang === 'en';
const T = (tr, en) => (EN() ? en : tr);
const ease = {
  io: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  in: (t) => t * t * t
};

export async function run() {
  /* ---- katman, sahne, kamera ---- */
  const wrap = document.createElement('div');
  wrap.className = 'm3d';
  wrap.innerHTML = '<canvas></canvas><div class="m3-lb"></div><div class="m3-hud"><span class="m3-t"></span><b class="m3-cd"></b></div><button type="button" class="m3-x">' + T('Geç', 'Skip') + ' ✕</button>';
  const st = document.createElement('style');
  st.textContent = `
  .m3d{position:fixed;inset:0;z-index:2147482900;background:radial-gradient(110% 85% at 50% 45%,rgba(10,14,21,.18),rgba(6,8,12,.6));backdrop-filter:blur(1.5px) saturate(.9);-webkit-backdrop-filter:blur(1.5px) saturate(.9);opacity:0;transition:opacity .45s}
  .m3d.on{opacity:1}.m3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  .m3-lb{position:absolute;inset:0;pointer-events:none}
  .m3-lb span{position:absolute;transform:translate(-50%,-100%);padding:4px 9px;border:1px solid rgba(234,240,248,.25);border-left:3px solid var(--mark);border-radius:3px;background:rgba(10,14,21,.72);color:#eaf0f8;font:700 13px Manrope,sans-serif;white-space:nowrap;transition:opacity .25s}
  .m3-lb span b{color:var(--mark);margin-right:6px}
  .m3-hud{position:absolute;left:50%;top:9%;transform:translateX(-50%);text-align:center;pointer-events:none}
  .m3-t{display:block;font:800 15px Manrope,sans-serif;letter-spacing:.2em;color:var(--mark);text-shadow:0 0 14px rgba(255,90,31,.6)}
  .m3-cd{display:block;margin-top:8px;font:800 clamp(64px,10vw,120px)/1 Unbounded,sans-serif;color:#eaf0f8}
  .m3-x{position:absolute;right:18px;top:18px;min-height:40px;padding:0 14px;border:1px solid rgba(234,240,248,.3);border-radius:3px;background:rgba(10,14,21,.6);color:#eaf0f8;font:700 14px Manrope,sans-serif;cursor:pointer}
  .m3-x:hover{border-color:#eaf0f8}
  .m3-fl{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 60% 60%,rgba(255,243,232,.95),rgba(255,140,60,.55) 25%,transparent 60%);opacity:0}`;
  document.head.appendChild(st);
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('on'));
  const canvas = wrap.querySelector('canvas'), lbBox = wrap.querySelector('.m3-lb'), hudT = wrap.querySelector('.m3-t'), hudC = wrap.querySelector('.m3-cd');
  const flash = document.createElement('div'); flash.className = 'm3-fl'; wrap.appendChild(flash);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 200);
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);

  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x10141c, .55));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-6, 12, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 }); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xff8a3d, .8); rim.position.set(8, 3, -6); scene.add(rim);

  /* zemin görünmez: sadece gölgeyi gösterir, arkada web sitesi görünür */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .42 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -2.2; ground.receiveShadow = true; scene.add(ground);
  const grid = new THREE.GridHelper(40, 40, 0x5a7090, 0x2a3a55); grid.position.y = -2.19; grid.material.transparent = true; grid.material.opacity = .28; grid.material.depthWrite = false; scene.add(grid);

  /* ---- malzemeler ---- */
  const mark = new THREE.Color(MARK());
  const M = {
    body: new THREE.MeshStandardMaterial({ color: 0xe9edf2, metalness: .35, roughness: .32, transparent: true }),
    nose: new THREE.MeshStandardMaterial({ color: 0x15181d, metalness: .6, roughness: .25, side: THREE.DoubleSide }),
    fin: new THREE.MeshStandardMaterial({ color: 0xd6dde6, metalness: .4, roughness: .35 }),
    grey: new THREE.MeshStandardMaterial({ color: 0x9aa6b5, metalness: .6, roughness: .35 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3a4352, metalness: .7, roughness: .4 }),
    band: new THREE.MeshStandardMaterial({ color: mark, metalness: .3, roughness: .4, emissive: mark, emissiveIntensity: .25 }),
    hot: new THREE.MeshStandardMaterial({ color: mark, emissive: mark, emissiveIntensity: 1.6 }),
    tube: new THREE.MeshStandardMaterial({ color: 0x8e9aab, metalness: .55, roughness: .45 }),
    tubeGlass: new THREE.MeshStandardMaterial({ color: 0xc9d1db, metalness: .3, roughness: .2, transparent: true, opacity: .22, depthWrite: false }),
    frame: new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: .7, roughness: .45 })
  };
  const shadowed = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
  const cylX = (r1, r2, len, mat, seg = 48, open = false) => { const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1, open); g.rotateZ(Math.PI / 2); return new THREE.Mesh(g, mat); };

  /* ---- füze (burun -X yönünde) ---- */
  const R = .36, missile = new THREE.Group(); scene.add(missile);
  const P = {};
  const add = (id, obj, x, explode, label) => { obj.position.x = x; obj.userData = { home: obj.position.clone(), homeRot: obj.rotation.clone(), explode, label }; missile.add(shadowed(obj)); P[id] = obj; return obj; };
  const nosePts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; nosePts.push(new THREE.Vector2(R * Math.sqrt(Math.sin(t * Math.PI / 2)), t * 1.1)); }
  const noseG = new THREE.LatheGeometry(nosePts, 48); noseG.rotateZ(-Math.PI / 2);
  add('nose', new THREE.Mesh(noseG, M.nose), -4.7, new THREE.Vector3(-2.4, 0, 0), T('Arayıcı başlık', 'Seeker'));
  add('b1', cylX(R, R, 2.2, M.body), -2.5, new THREE.Vector3(-1.3, 0, 0), T('Ön gövde', 'Forward body'));
  add('band', cylX(R + .012, R + .012, .14, M.band), -1.33, new THREE.Vector3(0, 1.6, 0), T('Bağlantı halkası', 'Joint ring'));
  /* arka gövde ve TASE logosu */
  const aft = new THREE.Group();
  aft.add(cylX(R, R, 4.6, M.body.clone()));
  const logoCan = document.createElement('canvas'); logoCan.width = 1024; logoCan.height = 1024;
  const logoTex = new THREE.CanvasTexture(logoCan); logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 8;
  const logoImg = new Image(); logoImg.src = new URL('logo-dark.png', import.meta.url).href;
  logoImg.onload = () => {
    const c = logoCan.getContext('2d'), w = 300, h = w * logoImg.height / logoImg.width;
    [0, .5, 1].forEach((u) => { c.save(); c.translate(u * 1024, 360); c.rotate(Math.PI / 2); c.drawImage(logoImg, -w / 2, -h / 2, w, h); c.restore(); });
    logoTex.needsUpdate = true;
  };
  const logoMesh = cylX(R + .004, R + .004, 4.6, new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, alphaTest: .05, metalness: .2, roughness: .5, depthWrite: false }), 64, true);
  aft.add(logoMesh);
  add('aft', aft, 1.02, new THREE.Vector3(1.2, 0, 0), T('Arka gövde', 'Aft body'));
  /* hava alığı */
  const inShape = new THREE.Shape(); inShape.moveTo(-.6, 0); inShape.lineTo(.6, 0); inShape.lineTo(.6, -.26); inShape.lineTo(-.4, -.26); inShape.closePath();
  const inG = new THREE.ExtrudeGeometry(inShape, { depth: .34, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); inG.translate(0, -R + .04, -.17);
  add('intake', new THREE.Mesh(inG, M.fin), .9, new THREE.Vector3(0, -1.7, 0), T('Hava alığı', 'Air intake'));
  /* turbojet */
  const eng = new THREE.Group();
  eng.add(cylX(.28, .22, 1.5, M.dark, 32));
  const fan = new THREE.Group(); for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, .27, .09), M.grey); b.position.y = .14; const h = new THREE.Group(); h.add(b); h.rotation.x = i / 14 * Math.PI * 2; b.rotation.y = .5; fan.add(h); }
  fan.position.x = -.72; eng.add(fan);
  const comb = cylX(.29, .29, .4, M.hot, 32); comb.position.x = .05; eng.add(comb);
  const engNoz = cylX(.2, .14, .3, M.grey, 32); engNoz.position.x = .9; eng.add(engNoz);
  add('eng', eng, 2.45, new THREE.Vector3(4.6, 0, 0), 'Turbojet');
  /* buster */
  const boost = new THREE.Group(); boost.add(cylX(.33, .33, 1.2, M.grey)); const bNoz = cylX(.22, .3, .28, M.dark, 32); bNoz.position.x = .74; boost.add(bNoz);
  add('boost', boost, 3.95, new THREE.Vector3(6.2, 0, 0), T('Buster', 'Booster'));
  /* kanatlar (X düzeni, katlanır) ve kuyruk kanatçıkları */
  const finShape = (root, tip, span, sweep) => { const s = new THREE.Shape(); s.moveTo(-root / 2, 0); s.lineTo(root / 2, 0); s.lineTo(-root / 2 + sweep + tip, span); s.lineTo(-root / 2 + sweep, span); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 }); g.translate(0, 0, -.0175); return g; };
  const wingG = finShape(.9, .45, .95, .38), tailG = finShape(.6, .32, .62, .25);
  const wings = [], tails = [];
  [45, 135, 225, 315].forEach((deg, i) => {
    const a = THREE.MathUtils.degToRad(deg);
    const hinge = new THREE.Group(); hinge.rotation.x = a;
    const w = new THREE.Mesh(wingG, M.fin); w.position.y = R - .02; const fold = new THREE.Group(); fold.add(w); hinge.add(fold);
    const dir = new THREE.Vector3(0, Math.cos(a), Math.sin(a)).multiplyScalar(1.5);
    add('w' + i, hinge, -.95, dir, i === 0 ? T('Katlanır kanatlar', 'Folding wings') : null); wings.push(fold);
    const th = new THREE.Group(); th.rotation.x = a; const t = new THREE.Mesh(tailG, M.fin); t.position.y = R - .02; const tfold = new THREE.Group(); tfold.add(t); th.add(tfold);
    add('t' + i, th, 3.0, dir.clone().multiplyScalar(1.1).add(new THREE.Vector3(.6, 0, 0)), i === 0 ? T('Kuyruk kanatçıkları', 'Tail fins') : null); tails.push(tfold);
  });

  /* ---- fırlatıcı: 2x2 kanister, çerçeve, ayaklar ---- */
  const launcher = new THREE.Group(); scene.add(launcher);
  const pivot = new THREE.Group(); launcher.add(pivot);                 // açılanma ekseni arka altta
  pivot.position.set(5.2, -1.1, 0);
  const pack = new THREE.Group(); pack.position.set(-5.2, .55, 0); pivot.add(pack);
  const TUBE_R = .52, TL = 10.6, tubes = [];
  [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([row, col], i) => {
    const mesh = cylX(TUBE_R, TUBE_R, TL, i === 0 ? M.tubeGlass : M.tube, 40, i === 0);
    mesh.position.set(0, row * (TUBE_R * 2 + .08), col === 0 ? .56 : -.56);
    pack.add(i === 0 ? mesh : shadowed(mesh)); tubes.push(mesh);
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x5d6878, metalness: .5, roughness: .5 });
  const capF = cylX(TUBE_R + .02, TUBE_R + .02, .08, capMat); capF.position.set(-TL / 2 - .04, 0, .56); pack.add(shadowed(capF));
  const capR = cylX(TUBE_R + .02, TUBE_R + .02, .08, capMat); capR.position.set(TL / 2 + .04, 0, .56); pack.add(shadowed(capR));
  [-3.8, 0, 3.8].forEach((x) => { const f = new THREE.Mesh(new THREE.BoxGeometry(.32, TUBE_R * 4 + .5, 2.5), M.frame); f.position.set(x, TUBE_R + .04, 0); pack.add(shadowed(f)); });
  const base = new THREE.Mesh(new THREE.BoxGeometry(7.5, .5, 3.4), new THREE.MeshStandardMaterial({ color: 0x2a3446, roughness: .9 })); base.position.set(1.5, -1.95, 0); launcher.add(shadowed(base));
  const legs = [];
  [-1.2, 1.2].forEach((z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.28, 1.4, .28), M.frame); l.position.set(5.2, -1.45, z); launcher.add(shadowed(l)); legs.push(l); });
  const strut = new THREE.Mesh(new THREE.BoxGeometry(.2, 1, .2), M.grey); scene.add(shadowed(strut)); strut.visible = false;
  launcher.visible = false;

  /* ---- parçacıklar (duman ve kıvılcım) ---- */
  const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const parts = [];
  const puff = (pos, vel, size, life, color, add = false, op = .55) => {
    if (parts.length > 1400) { const o = parts.shift(); scene.remove(o.s); o.s.material.dispose(); }
    const m = new THREE.SpriteMaterial({ map: puffTex, color, transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(size); scene.add(s);
    parts.push({ s, vel, life, t: 0, size, grow: add ? .6 : 3.2, op });
  };
  const stepParts = (dt) => {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; const k = p.t / p.life;
      if (k >= 1) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); continue; }
      p.vel.multiplyScalar(1 - 1.4 * dt); p.vel.y += .25 * dt; p.s.position.addScaledVector(p.vel, dt);
      p.s.scale.setScalar(p.size * (1 + p.grow * k)); p.s.material.opacity = p.op * (1 - k) * (1 - k * .3);
    }
  };

  /* ---- alev ---- */
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa060, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff1e0, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Group(); const fl1 = new THREE.Mesh(new THREE.ConeGeometry(.3, 2.6, 24, 1, true), flameMat); fl1.rotation.z = Math.PI / 2; fl1.position.x = 1.3;
  const fl2 = new THREE.Mesh(new THREE.ConeGeometry(.16, 1.3, 20, 1, true), coreMat); fl2.rotation.z = Math.PI / 2; fl2.position.x = .65;
  flame.add(fl1, fl2); flame.position.x = 4.75; flame.visible = false; missile.add(flame);
  const fireLight = new THREE.PointLight(0xff8a3d, 0, 18, 1.6); fireLight.position.x = 5.2; missile.add(fireLight);

  /* ---- etiketler ---- */
  const labels = [];
  let ln = 0;
  Object.values(P).forEach((o) => { if (!o.userData.label) return; const e = document.createElement('span'); e.innerHTML = '<b>' + (++ln) + '</b>' + o.userData.label; e.style.opacity = 0; lbBox.appendChild(e); labels.push({ o, e }); });
  const v3 = new THREE.Vector3();
  const drawLabels = () => labels.forEach(({ o, e }) => {
    o.getWorldPosition(v3); v3.y += .65; v3.project(camera);
    e.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; e.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px';
  });

  /* kanatları gövdeye doğru katla (k=1) ya da aç (k=0) */
  const FOLD = -Math.PI / 2 + .12;
  const setFold = (k) => { wings.forEach((f) => { f.rotation.x = FOLD * k; }); tails.forEach((f) => { f.rotation.x = FOLD * .92 * k; }); };

  /* ---- zaman çizelgesi yardımcıları ---- */
  let alive = true, now = 0, last = performance.now(), boomDone = null;
  const tweens = [];
  const tween = (dur, fn, ez = ease.io, delay = 0) => new Promise((res) => tweens.push({ t0: now + delay, dur, fn, ez, res }));
  const sleep = (ms) => tween(ms / 1000, () => {});
  const camState = { r: 15, theta: -.55, phi: .32, target: new THREE.Vector3(0, 0, 0), orbit: .12 };
  const placeCam = () => { const { r, theta, phi, target } = camState; camera.position.set(target.x + r * Math.sin(theta) * Math.cos(phi), target.y + r * Math.sin(phi), target.z + r * Math.cos(theta) * Math.cos(phi)); camera.lookAt(target); };
  let shake = 0, follow = null, onFrame = null;

  const close = () => {
    if (!alive) return; alive = false; wrap.classList.remove('on');
    tweens.splice(0).forEach((w) => w.res()); if (boomDone) boomDone();
    setTimeout(() => {
      removeEventListener('resize', resize); removeEventListener('keydown', onKey);
      renderer.dispose(); pmrem.dispose(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
      wrap.remove(); st.remove();
    }, 480);
  };
  /* sayfanın başına dön ve başlığı yeniden yaz */
  const reveal = () => {
    try { scrollTo({ top: 0, behavior: 'instant' }); } catch (e) { scrollTo(0, 0); }
    const h = document.querySelector('header h1, h1');
    if (!h) return;
    h.classList.add('now'); void h.offsetWidth; h.classList.remove('now');
    h.animate([{ transform: 'scale(1.08)', filter: 'drop-shadow(0 0 28px ' + MARK() + ')' }, { transform: 'scale(1)', filter: 'drop-shadow(0 0 0 transparent)' }], { duration: 1300, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  wrap.querySelector('.m3-x').addEventListener('click', close);

  (function loop() {
    if (!alive) return;
    const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; now += dt;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const w = tweens[i]; if (now < w.t0) continue;
      const k = Math.min(1, (now - w.t0) / w.dur); w.fn(w.ez(k), k);
      if (k >= 1) { tweens.splice(i, 1); w.res(); }
    }
    camState.theta += camState.orbit * dt;
    if (follow) camState.target.lerp(follow(), Math.min(1, dt * 3));
    placeCam();
    if (shake > 0) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; shake = Math.max(0, shake - dt * 1.2); }
    if (onFrame) onFrame(dt);
    stepParts(dt); drawLabels();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  })();
  const check = () => { if (!alive) throw new Error('kapandı'); };

  try {
    /* 1) patlatılmış görünüm */
    Object.values(P).forEach((o) => { o.position.copy(o.userData.home).add(o.userData.explode); o.scale.setScalar(.001); });
    wings.forEach((f) => { f.rotation.y = 0; f.rotation.x = -Math.PI / 2 + .12; });
    P.aft.children[0].material.opacity = .32;
    const list = Object.values(P);
    await Promise.all(list.map((o, i) => tween(.55, (e) => { o.scale.setScalar(Math.max(.001, e)); o.rotation.x = o.userData.homeRot.x + (1 - e) * 2.4; }, ease.back, .1 + i * .06)));
    labels.forEach(({ e }, i) => setTimeout(() => { e.style.opacity = 1; }, i * 90));
    await tween(1.4, (e) => { camState.r = 15 - 2 * e; camState.phi = .32 + .12 * e; });
    check();

    /* 2) montaj */
    const ring = (pos) => { for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2; puff(pos.clone(), new THREE.Vector3(0, Math.cos(a), Math.sin(a)).multiplyScalar(2.4), .18, .45, mark, true, .9); } };
    const hide = (o) => labels.forEach((l) => { if (l.o === o) l.e.style.opacity = 0; });
    const mateTo = async (ids, dur, fx) => {
      await Promise.all(ids.map((id) => { const o = P[id], from = o.position.clone(); hide(o); return tween(dur, (e) => o.position.lerpVectors(from, o.userData.home, e), ease.io); }));
      if (fx) { const w = new THREE.Vector3(); P[ids[0]].getWorldPosition(w); ring(w.add(fx)); }
      await sleep(90); check();
    };
    await mateTo(['b1'], .55, new THREE.Vector3(1.1, 0, 0));
    await mateTo(['nose'], .55, new THREE.Vector3(.55, 0, 0));
    await mateTo(['aft'], .5, new THREE.Vector3(-2.3, 0, 0));
    await mateTo(['band'], .45);
    await mateTo(['intake'], .45);
    await mateTo(['eng'], .8, new THREE.Vector3(.8, 0, 0));
    await tween(.4, (e) => { P.aft.children[0].material.opacity = .32 + .68 * e; });
    P.aft.children[0].material.transparent = false;
    await mateTo(['boost'], .55, new THREE.Vector3(-.6, 0, 0));
    await mateTo(['t0', 't1', 't2', 't3'], .55);
    await mateTo(['w0', 'w1', 'w2', 'w3'], .55);
    await tween(.7, (e) => wings.forEach((f) => { f.rotation.x = (-Math.PI / 2 + .12) * (1 - e); }), ease.back);
    labels.forEach(({ e }) => { e.style.opacity = 0; });
    await sleep(250); check();

    /* 3) fırlatıcı yükselir, füze kanistere girer, fırlatıcı açılanır */
    launcher.visible = true; launcher.position.y = -6;
    camState.orbit = .05;
    await Promise.all([
      tween(1.2, (e) => { launcher.position.y = -6 + 6 * e; }, ease.out),
      tween(1.4, (e) => { camState.r = 13 + 10 * e; camState.theta = THREE.MathUtils.lerp(camState.theta, -.75, e * .2); camState.phi = .44 - .14 * e; camState.target.set(.8 * e, 1.6 * e, 0); })
    ]);
    const tubePos = new THREE.Vector3(); tubes[0].getWorldPosition(tubePos);
    const behind = tubePos.clone().add(new THREE.Vector3(TL + 1, 0, 0));
    const m0 = missile.position.clone();
    await tween(.9, (e) => missile.position.lerpVectors(m0, behind, e), ease.io);
    /* kanistere girerken kanatlar ve kuyruk kanatçıkları içeri katlanır */
    hudT.textContent = T('KANATLAR KATLANIYOR', 'FOLDING WINGS');
    await tween(.8, (e) => setFold(e), ease.io);
    hudT.textContent = '';
    await tween(1.1, (e) => missile.position.lerpVectors(behind, tubePos, e), ease.out);
    pack.attach(missile);
    check();
    strut.visible = true;
    const B = new THREE.Vector3(.6, -1.7, 0), top = new THREE.Vector3();
    const placeStrut = () => {
      pack.updateWorldMatrix(true, false); pack.localToWorld(top.set(-.8, -TUBE_R - .15, 0));
      const dx = top.x - B.x, dy = top.y - B.y, len = Math.hypot(dx, dy);
      strut.position.set((top.x + B.x) / 2, (top.y + B.y) / 2, 0); strut.scale.set(1.6, len, 1.6); strut.rotation.z = -Math.atan2(dx, dy);
    };
    placeStrut();
    await tween(1.6, (e) => { pivot.rotation.z = -THREE.MathUtils.degToRad(32) * e; placeStrut(); }, ease.io);
    check();

    /* kilit ve geri sayım */
    hudT.textContent = T('HEDEF KİLİTLENDİ · SİLAH HAZIR', 'TARGET LOCKED · ARMED');
    for (const n of [3, 2, 1]) { hudC.textContent = n; hudC.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' }); await sleep(540); check(); }
    hudC.textContent = ''; hudT.textContent = T('ATEŞ', 'FIRE');

    /* 4) ateşleme */
    flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
    shake = .55; flame.visible = true; fireLight.intensity = 60;
    const wp = (obj, local) => obj.localToWorld(local.clone());
    const axis = new THREE.Vector3(-1, 0, 0).applyQuaternion(pack.getWorldQuaternion(new THREE.Quaternion())).normalize();
    /* kapaklar */
    [[capF, axis.clone().multiplyScalar(9).add(new THREE.Vector3(0, 3, 2))], [capR, axis.clone().multiplyScalar(-7).add(new THREE.Vector3(0, -1, 3))]].forEach(([cap, v]) => {
      scene.attach(cap); const p0 = cap.position.clone(), r0 = cap.rotation.clone();
      tween(1.3, (e, k) => { cap.position.copy(p0).addScaledVector(v, k).add(new THREE.Vector3(0, -6 * k * k, 0)); cap.rotation.set(r0.x + k * 9, r0.y + k * 6, r0.z); }, (t) => t);
    });
    /* arka duman bulutu ve yer dumanı */
    const rear = wp(pack, new THREE.Vector3(TL / 2 + .3, 0, .56));
    for (let i = 0; i < 90; i++) { const d = axis.clone().multiplyScalar(-(2 + Math.random() * 7)).add(new THREE.Vector3((Math.random() - .5) * 3, Math.random() * 2.5, (Math.random() - .5) * 4)); puff(rear.clone(), d, .9 + Math.random() * 1.2, 2.4 + Math.random() * 2, 0x9aa5b5, false, .5); }
    for (let i = 0; i < 26; i++) puff(rear.clone(), axis.clone().multiplyScalar(-(3 + Math.random() * 5)).add(new THREE.Vector3(0, Math.random(), (Math.random() - .5) * 2)), .6, .6, 0xffa060, true, .9);
    for (let i = 0; i < 40; i++) puff(new THREE.Vector3(2 + Math.random() * 8, -2, (Math.random() - .5) * 6), new THREE.Vector3((Math.random() - .3) * 4, .3, (Math.random() - .5) * 4), 1.2, 3 + Math.random() * 2, 0x8794a8, false, .45);

    /* çarpma patlaması: ateş topu, şok halkası, kıvılcım, enkaz, duman sütunu; sayfa da sarsılır */
    const boom = (at) => {
      missile.visible = false; flame.visible = false; fireLight.intensity = 0; hudT.textContent = '';
      flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }); shake = 1.1;
      document.body.animate([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ transform: k === 8 ? 'none' : 'translate(' + ((Math.random() - .5) * 16) + 'px,' + ((Math.random() - .5) * 12) + 'px)' })), { duration: 600 });
      const pl = new THREE.PointLight(0xffa060, 220, 40, 1.4); pl.position.copy(at).add(new THREE.Vector3(0, 1.5, 0)); scene.add(pl);
      /* ateş topu: üst üste binen parlak bulutlar (ışık katkılı), ortada beyaz çekirdek */
      for (let i = 0; i < 46; i++) { const v = new THREE.Vector3(Math.random() - .5, Math.random() * .8 + .1, Math.random() - .5).normalize().multiplyScalar(2 + Math.random() * 4); puff(at.clone().add(new THREE.Vector3(0, .5, 0)), v, 3 + Math.random() * 3, 1.1 + Math.random() * .9, i % 3 ? 0xff7a30 : 0xffc070, true, .85); }
      setTimeout(() => { for (let i = 0; i < 24; i++) { const v = new THREE.Vector3(Math.random() - .5, Math.random() + .4, Math.random() - .5).normalize().multiplyScalar(3 + Math.random() * 3); puff(at.clone().add(new THREE.Vector3(0, 1.4, 0)), v, 3.5 + Math.random() * 3, 1.2, 0xff6a20, true, .7); } shake = .6; }, 180);
      for (let i = 0; i < 10; i++) puff(at.clone().add(new THREE.Vector3((Math.random() - .5) * .6, .6, (Math.random() - .5) * .6)), new THREE.Vector3(0, 1.2, 0), 3.4 + Math.random() * 1.5, .55, 0xfff1e0, true, 1);
      const ringM = new THREE.MeshBasicMaterial({ color: mark, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 64), ringM); ring.rotation.x = -Math.PI / 2; ring.position.copy(at).add(new THREE.Vector3(0, .03, 0)); scene.add(ring);
      tween(1.4, (e, k) => { pl.intensity = 220 * (1 - k) * (1 - k); }, ease.out);
      tween(1.1, (e, k) => { ring.scale.setScalar(.5 + 13 * e); ringM.opacity = .9 * (1 - k); }, ease.out);
      for (let i = 0; i < 120; i++) { const v = new THREE.Vector3(Math.random() - .5, Math.random() * .9 + .2, Math.random() - .5).normalize().multiplyScalar(6 + Math.random() * 10); puff(at.clone().add(new THREE.Vector3(0, .4, 0)), v, .22, .6 + Math.random() * .5, 0xffb070, true, 1); }
      for (let i = 0; i < 70; i++) { const v = new THREE.Vector3((Math.random() - .5) * 3, 1.5 + Math.random() * 4, (Math.random() - .5) * 3); puff(at.clone().add(new THREE.Vector3((Math.random() - .5) * 1.5, .5, (Math.random() - .5) * 1.5)), v, 1 + Math.random() * 1.4, 2.4 + Math.random() * 1.6, i < 18 ? 0xff9a50 : 0x6b7483, i < 18, i < 18 ? .8 : .55); }
      for (let i = 0; i < 26; i++) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(.12 + Math.random() * .2, .05, .1 + Math.random() * .2), i % 3 ? M.grey : M.body); d.position.copy(at).add(new THREE.Vector3(0, .4, 0)); d.castShadow = true; scene.add(d);
        const v = new THREE.Vector3(Math.random() - .5, Math.random() * .8 + .5, Math.random() - .5).normalize().multiplyScalar(5 + Math.random() * 7), sp = new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12);
        tween(1.8, (e, k) => { const t = k * 1.8; d.position.set(at.x + v.x * t, Math.max(-2.15, at.y + .4 + v.y * t - 4.9 * t * t), at.z + v.z * t); d.rotation.set(sp.x * t, sp.y * t, sp.z * t); }, (t) => t);
      }
      setTimeout(() => { if (boomDone) boomDone(); }, 300);
    };

    /* uçuş */
    scene.attach(missile);
    const start = missile.position.clone();
    let tf = 0, sep = false, prevTail = null, booster = null, opened = false, dive = null, bVel = new THREE.Vector3(), bSpin = new THREE.Vector3(); const axisNow = axis.clone();
    follow = () => missile.position.clone().multiplyScalar(.55).add(new THREE.Vector3(-1, .5, 0));
    camState.orbit = 0;
    tween(2.6, (e) => { camState.r = 19 + 4 * e; camState.phi = .34 + .1 * e; camState.theta += (-.95 - camState.theta) * .02; }, ease.out);
    onFrame = (dt) => {
      tf += dt;
      const s = 3.2 * tf + (tf < 1.1 ? 5 * tf * tf : 6.05 + 11 * (tf * tf - 1.21));
      if (!dive) missile.position.copy(start).addScaledVector(axis, s);
      else {
        /* dalış: yükselişten dönüp siteye doğru iner (ikinci derece Bezier) */
        dive.t = Math.min(1, dive.t + dt / dive.dur); const u = dive.t * dive.t * (1.6 - .6 * dive.t);
        const a = dive.p0, c = dive.c, b = dive.p1, w = 1 - u;
        const pos = new THREE.Vector3(w * w * a.x + 2 * w * u * c.x + u * u * b.x, w * w * a.y + 2 * w * u * c.y + u * u * b.y, w * w * a.z + 2 * w * u * c.z + u * u * b.z);
        const dir = pos.clone().sub(missile.position); if (dir.lengthSq() > 1e-6) missile.quaternion.setFromUnitVectors(new THREE.Vector3(-1, 0, 0), dir.normalize());
        axisNow.copy(dir);
        missile.position.copy(pos);
        if (dive.t >= 1 && !dive.hit) { dive.hit = true; boom(pos); }
      }
      /* kanisterden tamamen çıkınca kanatlar dışarı açılır */
      if (!opened && s > TL / 2 + 5) { opened = true; tween(.55, (e) => setFold(1 - e), ease.back); hudT.textContent = T('KANATLAR AÇILDI', 'WINGS DEPLOYED'); }
      flame.scale.set(1 + Math.random() * .25, 1 + Math.random() * .15, 1 + Math.random() * .15);
      fireLight.intensity = 40 + Math.random() * 30;
      /* iz: önceki ve şimdiki kuyruk konumu arasına eşit aralıkla duman ve kor bırak (kare hızından bağımsız) */
      const tail = wp(missile, new THREE.Vector3(sep ? 3.4 : 4.8, 0, 0));
      if (!prevTail) prevTail = tail.clone();
      const segLen = prevTail.distanceTo(tail), n = Math.min(60, Math.ceil(segLen / .16));
      for (let j = 1; j <= n; j++) {
        const q = prevTail.clone().lerp(tail, j / n);
        puff(q, axisNow.clone().multiplyScalar(-1.2).add(new THREE.Vector3((Math.random() - .5) * .5, Math.random() * .5, (Math.random() - .5) * .5)), .32 + Math.random() * .28, 2.8, 0xaab3c0, false, .38);
        if (j % 2 === 0) puff(q.clone(), axisNow.clone().multiplyScalar(-2.5), .42, .28, 0xffb070, true, .75);
      }
      prevTail.copy(tail);
      if (!sep && tf > 1.6) {
        sep = true; booster = P.boost; scene.attach(booster);
        bVel.copy(axis).multiplyScalar(s * .0 + 9).add(new THREE.Vector3(0, -1, 1.5)); bSpin.set(2, 1.4, 3);
        flame.position.x = 3.4; flame.scale.multiplyScalar(.6); fl1.scale.set(.6, .6, .6);
      }
      if (booster && tf > 3.1) { booster.visible = false; booster = null; }
      if (booster) { bVel.y -= 9.8 * dt; booster.position.addScaledVector(bVel, dt); booster.rotation.x += bSpin.x * dt; booster.rotation.z += bSpin.z * dt; }
    };
    /* yükselişin sonunda dönüp siteye dalar */
    await sleep(2300); check();
    const impact = new THREE.Vector3(-4.5, -2.2, -1.5);
    dive = { p0: missile.position.clone(), c: missile.position.clone().addScaledVector(axis, 6).add(new THREE.Vector3(0, 6, -3)), p1: impact, t: 0, dur: 1.7, hit: false };
    hudT.textContent = T('HEDEFE DALIŞ', 'TERMINAL DIVE');
    follow = () => impact.clone().add(new THREE.Vector3(0, 1.2, 0));
    const th0 = camState.theta; tween(1.5, (e) => { camState.theta = th0 + (.25 - th0) * e; camState.r = 23 + 3 * e; camState.phi = .44 - .06 * e; });
    await new Promise((res) => { boomDone = res; });
    check();
    await sleep(1500);
  } catch (e) { if (alive) console.warn('füze sekansı:', e); }
  close();
  reveal();
  if (window.ewTrack) window.ewTrack('füze fırlatıldı (3B)');
}
