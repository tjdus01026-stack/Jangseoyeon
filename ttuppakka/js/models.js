// =====================================================================
// models.js — 매끈한 로우폴리 기본 도형, 카메라, 소품, 파티클 (v3에서 이어받음)
// =====================================================================
// ---------------------------------------------------------------
// 각진(flat shading) 도형 만들기
// p5의 sphere()는 매끈하게 빛을 받아서, 면마다 법선을 따로 줘서 '로우폴리'처럼 보이게 한다.
// ---------------------------------------------------------------
let _gid = 0;
function flatGeom(src) {
  const g = new p5.Geometry();
  g.gid = "lowpoly-" + _gid++;
  const V = src.vertices;
  let cx = 0, cy = 0, cz = 0;
  V.forEach((v) => { cx += v.x; cy += v.y; cz += v.z; });
  cx /= V.length; cy /= V.length; cz /= V.length;
  for (const f of src.faces) {
    const a = V[f[0]], b = V[f[1]], c = V[f[2]];
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
    const wx = c.x - a.x, wy = c.y - a.y, wz = c.z - a.z;
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) continue;
    nx /= len; ny /= len; nz /= len;
    const fx = (a.x + b.x + c.x) / 3 - cx, fy = (a.y + b.y + c.y) / 3 - cy, fz = (a.z + b.z + c.z) / 3 - cz;
    if (nx * fx + ny * fy + nz * fz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const i = g.vertices.length;
    g.vertices.push(a.copy(), b.copy(), c.copy());
    for (let k = 0; k < 3; k++) g.vertexNormals.push(createVector(nx, ny, nz));
    g.uvs.push(0, 0, 0, 0, 0, 0);
    g.faces.push([i, i + 1, i + 2]);
  }
  return g;
}

const LP = {
  init() {
    // 매끈한(부드러운 음영) 기본 도형들
    this.ball = buildGeometry(() => sphere(1, 16, 12));
    this.head = buildGeometry(() => sphere(1, 24, 18));
    this.gem = buildGeometry(() => sphere(1, 12, 10));
    this.cone = buildGeometry(() => cone(1, 1, 18, 1, true)); // 뾰족한 쪽이 아래
    this.coneUp = buildGeometry(() => { rotateX(PI); cone(1, 1, 18, 1, true); }); // 뾰족한 쪽이 위
    this.cyl = buildGeometry(() => cylinder(1, 1, 20, 1, true, true));
    this.torus = buildGeometry(() => torus(1, 0.12, 24, 8));
    for (const g of [this.ball, this.head, this.gem, this.cone, this.coneUp, this.cyl, this.torus]) g.vertexColors = [];
    this.face = makeFacePatch();
  },
};

// ---------------------------------------------------------------
// 그리기 도우미
// ---------------------------------------------------------------
// 변신 중 하얀 실루엣: 이게 정해져 있으면 모든 조각을 이 색으로
let KID_TINT = null;
function bx(x, y, z, w, h, d, c) {
  push();
  translate(x, y, z);
  fill(KID_TINT || c);
  box(w, h, d);
  pop();
}
// 얼굴 판: 머리(구) 앞쪽을 덮는 곡면 조각 + 0~1 텍스처 좌표
//   눈·코·입·볼터치·앞머리 선을 이 위에 '그림'으로 그려서 붙임 (동물의 숲처럼 입체 안에 그려진 얼굴)
const FACE = { lon: 1.31, top: 1.22, bot: -0.96 }; // 좌우 ±75°, 위 70° ~ 아래 -55°
function makeFacePatch() {
  const N = 32, M = 32;
  const g = new p5.Geometry(N, M, function () {
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const u = i / N, v = j / M;
        const lon = (u - 0.5) * 2 * FACE.lon, lat = FACE.top - v * (FACE.top - FACE.bot);
        const x = Math.sin(lon) * Math.cos(lat), y = -Math.sin(lat), z = Math.cos(lon) * Math.cos(lat);
        this.vertices.push(createVector(x, y, z));
        this.vertexNormals.push(createVector(x, y, z));
        this.uvs.push(u, v);
      }
    this.computeFaces();
  });
  g.gid = "facePatch";
  return g;
}
function part(geom, x, y, z, sx, sy, sz, c) {
  push();
  translate(x, y, z);
  scale(sx, sy, sz);
  fill(KID_TINT || c);
  model(geom);
  pop();
}
// 색 섞기: 불탄 정도(burn)만큼 숯색, 맞았을 때(hurt) 하얗게 번쩍
function tint3(hex, burn = 0, hurt = 0) {
  let c = color(hex);
  if (burn > 0) c = lerpColor(c, color("#2b2220"), constrain(burn, 0, 1) * 0.85);
  if (hurt > 0) c = lerpColor(c, color("#ffffff"), constrain(hurt, 0, 1) * 0.7);
  return c;
}

// ---------------------------------------------------------------
// 카메라 (3D 좌표 → 화면 좌표 계산도 여기서: 이름표/버튼 위치용)
// ---------------------------------------------------------------
const Cam = {
  eye: [0, -420, 900],
  target: [0, -90, -80],
  fov: 0.85,
  // fit: 세로 화면(폰)에서도 꼭 보여야 하는 가로 반폭 (target 거리 기준, 월드 단위)
  set(eye, target, fov, fit) {
    this.eye = eye.slice();
    this.target = target.slice();
    if (fov) this.fov = fov;
    this.fit = fit || 0;
  },
  ease(eye, target, a = 0.05) {
    for (let i = 0; i < 3; i++) {
      this.eye[i] = lerp(this.eye[i], eye[i], a);
      this.target[i] = lerp(this.target[i], target[i], a);
    }
  },
  // 마우스 휠로 바꾸는 시점: pitch(내려다보는 각도), zoom(거리 배율)
  pitch: 0.2,
  zoom: 1,
  yaw: 0,
  // 목표 지점을 정해진 거리·좌우 각도에서 바라보는 눈 위치 (pitch·zoom 반영)
  // maxX: 눈 위치가 이 x 범위(벽 안쪽)를 넘지 않게 거리를 줄임
  orbit(tgt, dist, yaw = 0, extraPitch = 0, maxX = 0) {
    const p = constrain(this.pitch + extraPitch, 0.02, 1.25);
    let d = dist * this.zoom * (width < height ? 0.82 : 1); // 세로 화면은 조금 더 가까이
    yaw += this.yaw;
    if (maxX) {
      const sx = Math.sin(yaw) * Math.cos(p);
      if (Math.abs(sx) > 1e-3) d = Math.min(d, Math.max(120, (maxX - Math.sign(sx) * tgt[0]) / Math.abs(sx)));
    }
    return [tgt[0] + Math.sin(yaw) * Math.cos(p) * d, tgt[1] - Math.sin(p) * d, tgt[2] + Math.cos(yaw) * Math.cos(p) * d];
  },
  wheel(e) {
    if (e.ctrlKey || e.metaKey) this.zoom = constrain(this.zoom * (1 + e.deltaY * 0.004), 0.55, 1.6); // 트랙패드 핀치 / ⌘+휠 = 확대
    else this.pitch = constrain(this.pitch + e.deltaY * 0.0012, 0.02, 1.2);
    this.save();
  },
  // 마우스로 꾹 누르고 끌면 공간을 돌려 봄
  drag(dx, dy) {
    this.yaw = constrain(this.yaw - dx * 0.0032, -1.0, 1.0);
    this.pitch = constrain(this.pitch + dy * 0.003, 0.02, 1.2);
    this.save();
  },
  resetView() {
    this.pitch = 0.2; this.zoom = 1; this.yaw = 0;
    this.save();
  },
  save() {
    try { localStorage.setItem("tpk.cam", JSON.stringify([this.pitch, this.zoom, this.yaw])); } catch (er) {}
  },
  load() {
    try { const v = JSON.parse(localStorage.getItem("tpk.cam")); if (v) { this.pitch = v[0]; this.zoom = v[1]; this.yaw = v[2] || 0; } } catch (er) {}
  },
  // 세로 화면(폰)에서는 위아래 시야를 넓혀서, 가로 시야가 노트북 화면과 비슷하게 보이게
  fovY() {
    const asp = width / height, ref = 1.5;
    let f = asp >= ref || this.noWiden ? this.fov : Math.min(2.1, 2 * Math.atan(Math.tan(this.fov / 2) * (ref / asp)));
    if (this.fit) {
      // 꼭 보여야 하는 폭(선생님 등)이 화면 밖으로 나가지 않게 더 넓힘
      const d = Math.hypot(this.eye[0] - this.target[0], this.eye[1] - this.target[1], this.eye[2] - this.target[2]) || 1;
      f = Math.max(f, 2 * Math.atan(this.fit / d / asp));
    }
    return Math.min(2.3, f);
  },
  apply() {
    perspective(this.fovY(), width / height, 5, 20000);
    camera(...this.eye, ...this.target, 0, 1, 0);
  },
  // 화면 좌표 → 바닥(y = 0)에서 닿는 점 (바닥 클릭으로 걸어가기)
  floorAt(sx, sy) {
    const [ex, ey, ez] = this.eye, [tx, ty, tz] = this.target;
    let zx = ex - tx, zy = ey - ty, zz = ez - tz;
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx;
    l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    const f = 1 / Math.tan(this.fovY() / 2), asp = width / height;
    const nx = (sx / window.innerWidth) * 2 - 1, ny = 1 - (sy / window.innerHeight) * 2;
    const cx = (nx * asp) / f, cy = -ny / f, cz = -1;
    const dx = cx * xx + cy * yx + cz * zx, dy = cy * yy + cz * zy, dz = cx * xz + cy * yz + cz * zz;
    if (dy <= 1e-4) return null; // 하늘 쪽
    const k = -ey / dy;
    return [ex + dx * k, ez + dz * k];
  },
  project(x, y, z) {
    const [ex, ey, ez] = this.eye, [tx, ty, tz] = this.target;
    let zx = ex - tx, zy = ey - ty, zz = ez - tz;
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    // x = up × z  (up = 0,1,0)
    let xx = zz, xy = 0, xz = -zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    const px = x - ex, py = y - ey, pz = z - ez;
    const cx = px * xx + py * xy + pz * xz;
    const cy = px * yx + py * yy + pz * yz;
    const cz = px * zx + py * zy + pz * zz;
    if (cz > -1) return { x: 0, y: 0, visible: false };
    const f = 1 / Math.tan(this.fovY() / 2);
    const ndcX = ((f / (width / height)) * cx) / -cz;
    const ndcY = (-f * cy) / -cz;
    return { x: ((ndcX + 1) / 2) * window.innerWidth, y: ((1 - ndcY) / 2) * window.innerHeight, visible: Math.abs(ndcX) < 1.2 && Math.abs(ndcY) < 1.2 };
  },
};

function drawCloud(x, y, z, s = 1) {
  push();
  translate(x, y, z);
  scale(s);
  const c = "#ffffff";
  bx(0, 0, 0, 130, 40, 70, c);
  bx(-60, 12, 0, 70, 30, 60, c);
  bx(55, -14, 6, 90, 44, 64, c);
  bx(8, -38, 0, 66, 32, 56, c);
  bx(-25, -22, -10, 40, 22, 40, "#f2f6ff");
  pop();
}

function drawTree(x, z, s = 1, snow = false) {
  push();
  translate(x, 0, z);
  scale(s);
  bx(0, -15, 0, 14, 30, 14, "#7a4b2a");
  part(LP.coneUp, 0, -62, 0, 40, 64, 40, snow ? "#2f5d48" : "#2d6a3e");
  part(LP.coneUp, 0, -100, 0, 28, 50, 28, snow ? "#3b7a5c" : "#3a8a4f");
  if (snow) part(LP.coneUp, 0, -120, 0, 12, 14, 12, "#ffffff");
  pop();
}

function drawSanta(o = {}) {
  const t = o.t !== undefined ? o.t : millis() / 1000;
  const T = (h) => tint3(h, o.burn || 0, o.hurt || 0);
  const RED = "#d62828";
  for (const s of [-1, 1]) {
    bx(s * 16, -10, 2, 18, 20, 24, T("#1d1d1d"));
    bx(s * 16, -28, 0, 18, 18, 20, T(RED));
  }
  part(LP.ball, 0, -70, 0, 46, 44, 40, T(RED));
  bx(0, -64, 36, 12, 52, 6, T("#ffffff"));
  part(LP.cyl, 0, -56, 0, 47, 9, 41, T("#1d1d1d"));
  bx(0, -56, 41, 16, 12, 4, T("#ffd166"));
  for (const s of [-1, 1]) {
    push();
    translate(s * 44, -86, 0);
    rotateZ(s * (0.5 + Math.sin(t * 9 + s) * 0.35));
    bx(0, 16, 0, 15, 34, 15, T(RED));
    part(LP.ball, 0, 36, 0, 9, 9, 9, T("#1d1d1d"));
    pop();
  }
  part(LP.head, 0, -124, 0, 28, 26, 26, T("#ffd7c2"));
  part(LP.head, 0, -108, 12, 31, 27, 20, T("#ffffff"));
  for (const s of [-1, 1]) {
    part(LP.ball, s * 8, -116, 25, 9, 4, 4, T("#f3f3f3"));
    part(LP.gem, s * 9, -129, 23, 3.4, 4.6, 2, "#140d0c");
    push();
    translate(s * 9, -137, 23);
    rotateZ(s * 0.45);
    bx(0, 0, 0, 12, 3.5, 3, T("#ffffff"));
    pop();
  }
  part(LP.ball, 0, -122, 26, 5, 5, 5, T("#ff9e93"));
  part(LP.cyl, 0, -144, 0, 31, 8, 29, T("#ffffff"));
  push();
  translate(4, -166, -2);
  rotateZ(0.3 + Math.sin(t * 4) * 0.08);
  part(LP.coneUp, 0, 0, 0, 26, 44, 26, T(RED));
  part(LP.ball, 0, -24, 0, 9, 9, 9, T("#ffffff"));
  pop();
}

// ---------------------------------------------------------------
// 소품
// ---------------------------------------------------------------
function drawGift(w, col, rib) {
  bx(0, -w / 2, 0, w, w, w, col);
  bx(0, -w / 2, 0, w + 1, w + 1, w * 0.18, rib);
  bx(0, -w / 2, 0, w * 0.18, w + 1, w + 1, rib);
  for (const s of [-1, 1]) {
    push();
    translate(s * w * 0.16, -w - w * 0.06, 0);
    rotateZ(s * 0.5);
    part(LP.ball, 0, 0, 0, w * 0.18, w * 0.1, w * 0.1, rib);
    pop();
  }
}

function drawHeart(s, col = "#ff4f8b") {
  for (const k of [-1, 1]) part(LP.ball, k * 0.42 * s, -0.25 * s, 0, 0.58 * s, 0.58 * s, 0.45 * s, col);
  part(LP.cone, 0, 0.42 * s, 0, 0.95 * s, 1.05 * s, 0.45 * s, col);
}

// ---------------------------------------------------------------
// 화면 (번역 재생기 pg를 붙임)
// ---------------------------------------------------------------
function drawScreen(tex, w, h, fallback = "#ffd6e6") {
  push();
  if (tex) { noLights(); texture(tex); } else fill(fallback);
  plane(w, h);
  pop();
}
function drawBillboard(tex, w, h, o = {}) {
  const post = o.post !== undefined ? o.post : 110;
  if (post > 0) for (const s of [-1, 1]) bx(s * w * 0.3, -post / 2, 0, 12, post, 12, "#c9c3d8");
  bx(0, -post - h / 2, -2, w + 18, h + 18, 10, o.frame || "#5b4b8a");
  for (let i = 0; i < 6; i++) part(LP.ball, -w / 2 + (i + 0.5) * (w / 6), -post - h - 9, 4, 4, 4, 4, i % 2 ? "#ffd166" : "#ff6b9a");
  push();
  translate(0, -post - h / 2, 3.6);
  drawScreen(tex, w, h, o.fallback);
  pop();
}

// 바닥에 동그란 그림자 (장난감 느낌)
function drawShadow(r, alpha = 60) {
  push();
  translate(0, -0.6, 0);
  rotateX(HALF_PI);
  noLights();
  fill(40, 30, 60, alpha);
  ellipse(0, 0, r * 2, r * 1.4, 24);
  pop();
}

// 날아오는 입술 (도톰하게)
function drawLips(s = 1) {
  push();
  scale(s);
  part(LP.ball, 0, -3.2, 0, 10, 4.2, 5, "#ff3d6e");
  part(LP.ball, 0, 3.2, 0, 9, 4.6, 5, "#e8255a");
  part(LP.ball, -3, -4.5, 3.5, 2.5, 1.2, 1, "#ffffff");
  pop();
}

// ---------------------------------------------------------------
// 파티클: 불꽃, 연기, 불씨, 하트, 눈, 색종이
// ---------------------------------------------------------------
const FX = {
  list: [],
  max: 700,
  add(p) {
    if (this.list.length < this.max) this.list.push(p);
  },
  // 불 (level 0~1)
  fire(x, y, z, level, spread = 60, dt = 1 / 60) {
    const want = level * 90 * dt;
    const n = Math.floor(want) + (Math.random() < want % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const life = random(0.5, 1.1);
      this.add({
        k: "fire", x: x + random(-spread, spread) * 0.6, y: y + random(-10, 10), z: z + random(-spread, spread) * 0.4,
        vx: random(-20, 20), vy: random(-160, -80) * (0.6 + level), vz: random(-20, 20),
        life, max: life, s: random(10, 22) * (0.7 + level * 0.8), r: random(TAU),
      });
    }
  },
  burst(x, y, z, kind, n = 20, speed = 200) {
    for (let i = 0; i < n; i++) {
      const a = random(TAU), b = random(-1, 1);
      const life = random(0.7, 1.4);
      this.add({
        k: kind, x, y, z,
        vx: Math.cos(a) * speed * random(0.3, 1), vy: -Math.abs(b) * speed - 40, vz: Math.sin(a) * speed * random(0.3, 1),
        life, max: life, s: random(8, 16), r: random(TAU),
        c: random(["#ff4f8b", "#ffd166", "#4cc9f0", "#8ac926", "#b388eb", "#ff924c"]),
      });
    }
  },
  // A에서 B로 날아가는 분홍 불씨 (뚜뚜의 쪽 → 산타)
  spark(from, to, dur = 1.2) {
    this.add({ k: "spark", x: from[0], y: from[1], z: from[2], from, to, life: dur, max: dur, s: 12, r: 0, arc: random(-120, -260) });
  },
  ring(x, y, z, col = "#ffd166") {
    this.add({ k: "ring", x, y, z, vx: 0, vy: 0, vz: 0, life: 0.6, max: 0.6, s: 1, r: 0, c: col });
  },
  anger(x, y, z) {
    this.add({ k: "anger", x, y, z, vx: random(-30, 30), vy: -60, vz: 0, life: 0.8, max: 0.8, s: 1, r: random(-0.5, 0.5) });
  },
  puff(x, y, z, n = 6) {
    for (let i = 0; i < n; i++) this.add({ k: "puff", x: x + random(-20, 20), y: y + random(-10, 10), z, vx: random(-60, 60), vy: random(-40, 10), vz: random(-20, 20), life: 0.7, max: 0.7, s: random(8, 14), r: 0 });
  },
  hearts(x, y, z, n = 6) {
    for (let i = 0; i < n; i++) {
      const life = random(1.4, 2.4);
      this.add({ k: "heart", x: x + random(-80, 80), y, z: z + random(-20, 20), vx: random(-20, 20), vy: random(-90, -50), vz: 0, life, max: life, s: random(12, 24), r: random(-0.4, 0.4) });
    }
  },
  snow(cx, cz, area = 1200, n = 3) {
    for (let i = 0; i < n; i++) {
      const life = 8;
      this.add({ k: "snow", x: cx + random(-area / 2, area / 2), y: -700, z: cz + random(-area / 2, area / 2), vx: random(-10, 10), vy: random(40, 70), vz: 0, life, max: life, s: random(4, 8), r: random(TAU) });
    }
  },
  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      if (p.k === "spark") {
        const u = 1 - p.life / p.max;
        p.x = lerp(p.from[0], p.to[0], u);
        p.z = lerp(p.from[2], p.to[2], u);
        p.y = lerp(p.from[1], p.to[1], u) + Math.sin(u * PI) * p.arc;
        if (Math.random() < 0.6) this.add({ k: "fire", x: p.x, y: p.y, z: p.z, vx: 0, vy: -20, vz: 0, life: 0.4, max: 0.4, s: 8, r: 0, pink: true });
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.r += dt * 3;
      if (p.k === "fire") { p.vx *= 0.97; p.vz *= 0.97; }
      if (p.k === "confetti") { p.vy += 380 * dt; p.vx *= 0.98; p.vz *= 0.98; }
      if (p.k === "snow" && p.y > -4) p.life = 0;
    }
    this.list = this.list.filter((p) => p.life > 0);
  },
  draw() {
    for (const p of this.list) {
      const u = p.life / p.max; // 1 → 0
      push();
      translate(p.x, p.y, p.z);
      if (p.k === "fire") {
        let c;
        if (p.pink) c = color(255, 120, 170);
        else if (u > 0.7) c = color(255, 240, 140);
        else if (u > 0.45) c = color(255, 160, 50);
        else if (u > 0.25) c = color(235, 70, 35);
        else c = color(70, 60, 60);
        rotateY(p.r);
        rotateX(p.r * 0.7);
        emissiveMaterial(c);
        fill(c);
        box(p.s * (0.4 + u * 0.8));
        emissiveMaterial(0, 0, 0); // 빛나는 재질은 여기서만 (다음 물체까지 밝아지지 않게)
      } else if (p.k === "spark") {
        emissiveMaterial(255, 90, 160);
        fill(255, 110, 170);
        drawHeart(18, "#ff5aa0");
        emissiveMaterial(0, 0, 0);
      } else if (p.k === "heart") {
        rotateZ(p.r);
        scale(Math.min(1, (1 - u) * 6) * Math.min(1, u * 3));
        drawHeart(p.s, "#ff4f8b");
      } else if (p.k === "ring") {
        const k = 1 - u;
        rotateX(HALF_PI);
        noLights();
        fill(p.c);
        scale(20 + k * 140);
        model(LP.torus);
      } else if (p.k === "anger") {
        const k = 1 - u;
        rotateZ(p.r);
        scale(Math.min(1, k * 6) * (1 + k * 0.4));
        for (const a of [0.8, -0.8, 2.4, -2.4]) {
          push(); rotateZ(a); translate(0, -9, 0); fill("#ff3b3b"); box(4, 10, 3); pop();
        }
      } else if (p.k === "puff") {
        noLights();
        fill(255, 255, 255, u * 220);
        sphere(p.s * (1.4 - u * 0.6), 8, 6);
      } else if (p.k === "snow") {
        rotateY(p.r);
        fill(255);
        box(p.s);
      } else {
        rotateX(p.r);
        rotateZ(p.r * 1.3);
        fill(p.c);
        box(p.s, p.s * 0.6, 2);
      }
      pop();
    }
  },
  clear() {
    this.list = [];
  },
};
