// =====================================================================
// mailfx.js — 메시지 도착 연출 (로우폴리 3D)
//   뚜뚜: 날개 달린 '사랑의 편지' 봉투가 날아와서 후광 아래 둥실 + 로우폴리 하트 뿅뿅
//   다른 친구들: 로우폴리 똥 편지가 위에서 뚝 떨어져 철퍼덕 + 파리 윙윙 + 냄새 방울
//   (별도 작은 WEBGL 화면에 그려서 편지 창 위에 띄움)
// =====================================================================
const MailFX = {
  g: null, kind: null, t0: 0, openT: 0, parts: [],
  W: 380, H: 340,

  start(kind, holder) {
    if (!this.g) {
      this.g = createGraphics(this.W, this.H, WEBGL);
      this.g.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      this.g.setAttributes && this.g.setAttributes("antialias", true);
    }
    // 화면의 80%를 채우는 크기 → 그만큼 선명하게
    const disp = Math.min((window.innerWidth * 0.8) / this.W, (window.innerHeight * 0.8) / this.H);
    const pd = Math.min(3, Math.max(1, disp * (window.devicePixelRatio || 1)));
    if (Math.abs(this.g.pixelDensity() - pd) > 0.05) this.g.pixelDensity(pd);
    this.kind = kind;
    this.t0 = millis();
    this.openT = 0;
    this.parts = [];
    this._landed = false;
    this.g.elt.className = "m3";
    this.g.elt.style.display = "block";
    holder.appendChild(this.g.elt);
    if (kind === "love" && !this.label) this.label = this._labelTex();
  },
  open() { if (!this.openT) this.openT = millis(); },
  stop() {
    this.kind = null;
    if (this.g && this.g.elt.parentNode) this.g.elt.parentNode.removeChild(this.g.elt);
  },

  // ------------------------------------------------------------
  update() {
    if (!this.kind || !this.g) return;
    const g = this.g, t = (millis() - this.t0) / 1000, ot = this.openT ? (millis() - this.openT) / 1000 : 0;
    g.clear();
    g.push();
    g.noStroke();
    g.perspective(0.62, this.W / this.H, 10, 4000);
    g.camera(0, -20, this.kind === "love" ? 440 : 400, 0, this.kind === "love" ? -22 : -8, 0, 0, 1, 0);
    g.ambientLight(150, 145, 155);
    g.directionalLight(255, 248, 236, -0.4, 0.7, -0.6);
    g.directionalLight(120, 110, 150, 0.7, -0.2, -0.4);
    if (this.kind === "love") this._love(g, t, ot);
    else this._poop(g, t, ot);
    this._particles(g);
    g.pop();
  },

  // ================= 사랑의 편지 =================
  _love(g, t, ot) {
    // 날아오기 (1.3초) → 둥실둥실
    const k = constrain(t / 1.3, 0, 1), e = 1 - Math.pow(1 - k, 3);
    const fx = lerp(-520, 0, e) + Math.sin(k * PI) * 60, fy = lerp(-360, 0, e) - Math.sin(k * PI) * 40;
    const bob = k >= 1 ? Math.sin((t - 1.3) * 2.6) * 10 : 0;
    g.push();
    g.translate(fx, fy + bob, 0);
    g.rotateZ(lerp(-0.6, 0, e) + (k >= 1 ? Math.sin(t * 1.7) * 0.04 : 0));
    g.rotateY((k >= 1 ? Math.sin(t * 1.1) * 0.32 : lerp(1.2, 0, e)));
    g.rotateX(-0.08);
    const op = constrain(ot / 0.5, 0, 1);
    if (ot) g.scale(1 + op * 0.15);
    // 후광 (로우폴리 고리)
    g.push(); g.translate(0, -112 + Math.sin(t * 3) * 5, 0); g.rotateX(0.22); this._torus(g, 58, 8, 12, 4, "#ffd45a", true); g.pop();
    // 날개 (깃털 여러 장, 파닥파닥)
    const flap = Math.sin(t * 18) * 0.38;
    for (const s of [-1, 1]) {
      g.push(); g.translate(s * 98, -18, -6); g.rotateY(s * (0.35 + flap)); g.scale(s, 1, 1);
      this._wing(g);
      g.pop();
    }
    // 편지지 (열 때 쑥 올라옴)
    if (ot) { g.push(); g.translate(0, -op * 120, -2); this._box(g, 170, 110, 3, "#fffdf6"); g.pop(); }
    // 봉투
    this._box(g, 200, 130, 16, "#ffc1da");
    // 앞판 V 접힘 (밝은 분홍 면)
    this._tri(g, [-100, -65, 8.2], [0, 10, 8.2], [-100, 65, 8.2], "#ffd6e6");
    this._tri(g, [100, -65, 8.2], [100, 65, 8.2], [0, 10, 8.2], "#ffcfe2");
    this._tri(g, [-100, 65, 8.3], [0, 10, 8.3], [100, 65, 8.3], "#ffdbe9");
    // 윗 뚜껑 (열리면 뒤로 젖혀짐)
    g.push(); g.translate(0, -65, 8.5); g.rotateX(-op * 2.6);
    this._tri(g, [-100, 0, 0.1], [100, 0, 0.1], [0, 78, 0.1], "#ffb0cf");
    this._tri(g, [-100, 0, -0.1], [0, 78, -0.1], [100, 0, -0.1], "#ff9fc4");
    g.pop();
    // 글씨 '사랑의 편지'
    if (this.label) { g.push(); g.translate(0, 44, 9); g.noLights(); g.texture(this.label); g.plane(140, 28); g.pop(); }
    // 하트 씰
    g.push(); g.translate(0, -6, 12); g.scale(1 + Math.max(0, Math.sin(t * 6)) * 0.12); this._heart(g, 22, 9, "#ff4f8b"); g.pop();
    g.pop();
    // 하트 뿅뿅 + 반짝이
    if (k > 0.4 && Math.random() < 0.35) this.parts.push({ k: "heart", x: random(-150, 150), y: random(-60, 80), z: random(-40, 60), vx: random(-40, 40), vy: random(-120, -70), r: random(TAU), vr: random(-3, 3), s: random(10, 20), life: 1.6, max: 1.6, c: random(["#ff4f8b", "#ff7aa8", "#ffb3cc"]) });
    if (k > 0.4 && Math.random() < 0.2) this.parts.push({ k: "star", x: random(-170, 170), y: random(-160, 120), z: 30, vx: 0, vy: -10, r: 0, vr: 2, s: random(6, 12), life: 0.9, max: 0.9, c: "#fff3a0" });
  },

  // ================= 똥 편지 =================
  _poop(g, t, ot) {
    // 뚝 떨어짐 (0.6초) → 철퍼덕 → 출렁출렁
    const fall = constrain(t / 0.6, 0, 1);
    const y = lerp(-650, 0, fall * fall);
    if (fall >= 1 && !this._landed) { this._landed = true; for (let i = 0; i < 10; i++) this.parts.push({ k: "dust", x: random(-110, 110), y: 70, z: random(-30, 60), vx: random(-90, 90), vy: random(-60, -20), r: random(TAU), vr: random(-4, 4), s: random(8, 16), life: 0.7, max: 0.7, c: "#c9a77a" }); }
    const st = Math.max(0, t - 0.6);
    let sx = 1, sy = 1;
    if (fall >= 1) { const d = Math.exp(-st * 5) * Math.cos(st * 16); sx = 1 + d * 0.32; sy = 1 - d * 0.36; }
    if (ot) { const o = constrain(ot / 0.7, 0, 1); sx *= 1 + Math.sin(o * PI) * 0.3; sy *= 1 - o * 0.95; }
    g.push();
    g.translate(0, y + 70, 0);
    g.scale(sx, sy, sx);
    g.translate(0, -70, 0);
    g.rotateY(Math.sin(t * 0.9) * 0.45 + (ot ? ot * 8 : 0));
    g.rotateX(-0.1);
    const B = ["#8a5a35", "#7c5030", "#966640"];
    this._blob(g, [0, 46, 0], [100, 34, 84], 10, 4, B, 3);
    this._blob(g, [0, 6, 0], [76, 30, 64], 9, 4, B, 7);
    this._blob(g, [0, -30, 0], [50, 24, 44], 8, 3, B, 11);
    // 꼭지 (살짝 휜 뿔)
    this._cone(g, [6, -48, 0], [14, -96, -4], 19, 6, "#8a5a35");
    // 눈
    for (const s of [-1, 1]) {
      this._blob(g, [s * 24, 2, 58], [14, 15, 8], 6, 3, ["#ffffff", "#f4f4f4", "#ececec"], 13);
      this._blob(g, [s * 22, 5, 66], [6.5, 7, 3], 5, 2, ["#222", "#2a2a2a", "#1a1a1a"], 17);
    }
    // 앞에 꽂힌 편지 봉투
    g.push(); g.translate(0, 58, 80); g.rotateX(-0.18); g.rotateZ(-0.08);
    this._box(g, 80, 46, 5, "#fff7e6");
    this._tri(g, [-40, -23, 2.7], [40, -23, 2.7], [0, 6, 2.7], "#efe2c6");
    this._tri(g, [-40, 23, 2.7], [0, 2, 2.7], [40, 23, 2.7], "#f8eedb");
    g.pop();
    g.pop();
    // 파리 (로우폴리 점 + 날개)
    for (let i = 0; i < 3; i++) {
      const a = t * (3 + i * 0.7) + i * 2.1;
      const x = Math.cos(a) * (130 + i * 12), z = Math.sin(a) * 70, yy = -90 + Math.sin(a * 2) * 25 + y * 0.3;
      g.push(); g.translate(x, yy, z);
      this._blob(g, [0, 0, 0], [6, 5, 6], 5, 2, ["#222", "#333", "#111"], 19 + i);
      const w = Math.abs(Math.sin(t * 40 + i));
      for (const s of [-1, 1]) this._tri(g, [0, -3, 0], [s * 10, -8 - w * 4, -2], [s * 4, -11, 2], "#e8f2ff");
      g.pop();
    }
    // 냄새 방울 (초록빛 로우폴리 덩어리가 피어오름)
    if (fall >= 1 && Math.random() < 0.12) this.parts.push({ k: "stink", x: random(-50, 50), y: -90, z: random(-10, 30), vx: random(-15, 15), vy: random(-70, -45), r: 0, vr: random(-1, 1), s: random(8, 14), life: 1.4, max: 1.4, c: "#a8c26a" });
  },

  // ================= 입자 =================
  _particles(g) {
    const dt = Math.min(0.05, deltaTime / 1000);
    for (const p of this.parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.k === "dust") p.vy += 160 * dt;
      const u = Math.max(0, p.life / p.max);
      g.push(); g.translate(p.x, p.y, p.z); g.rotateZ(p.r); g.rotateY(p.r * 0.7);
      const s = p.s * Math.min(1, (1 - u) * 6) * (p.k === "stink" ? 0.6 + (1 - u) : 1);
      if (p.k === "heart") this._heart(g, s, s * 0.35, p.c);
      else if (p.k === "star") { g.noLights(); g.fill(255, 245, 170, 255 * u); this._star(g, s); }
      else this._blob(g, [0, 0, 0], [s, s * 0.8, s], 5, 2, [p.c, p.c, p.c], 23);
      g.pop();
    }
    this.parts = this.parts.filter((p) => p.life > 0).slice(-80);
  },

  // ================= 로우폴리 도형들 (면마다 평평한 음영) =================
  _tri(g, a, b, c, col) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((q) => q / l);
    g.fill(col);
    g.beginShape(TRIANGLES);
    for (const p of [a, b, c]) { g.normal(n[0], n[1], n[2]); g.vertex(p[0], p[1], p[2]); }
    g.endShape();
  },
  _shadeHex(hex, k) { const c = color(hex); return color(red(c) * k, green(c) * k, blue(c) * k); },
  _box(g, w, h, d, col) {
    const x = w / 2, y = h / 2, z = d / 2;
    const P = [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z]];
    const F = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7]];
    for (const f of F) { this._tri(g, P[f[0]], P[f[1]], P[f[2]], col); this._tri(g, P[f[0]], P[f[2]], P[f[3]], col); }
  },
  // 울퉁불퉁 로우폴리 타원체: 면마다 색을 살짝 다르게
  _blob(g, c, r, lon, lat, cols, seed) {
    const key = [lon, lat, seed].join();
    this._bc = this._bc || {};
    if (!this._bc[key]) {
      const V = [];
      for (let j = 0; j <= lat; j++) {
        const row = [];
        for (let i = 0; i < lon; i++) {
          const th = (i / lon) * TAU + (j % 2) * (Math.PI / lon), ph = -HALF_PI + (j / lat) * PI;
          const jit = j === 0 || j === lat ? 0 : (Math.sin(seed * 12.9 + i * 7.1 + j * 3.3) * 0.5 + 0.5) * 0.14 - 0.07;
          row.push([Math.cos(ph) * Math.sin(th) * (1 + jit), Math.sin(ph) * (1 + jit * 0.5), Math.cos(ph) * Math.cos(th) * (1 + jit)]);
        }
        V.push(row);
      }
      this._bc[key] = V;
    }
    const V = this._bc[key];
    const P = (j, i) => { const v = V[j][((i % lon) + lon) % lon]; return [c[0] + v[0] * r[0], c[1] + v[1] * r[1], c[2] + v[2] * r[2]]; };
    let n = 0;
    for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) {
      const col = cols[(i + j * 2 + seed) % cols.length];
      if (j > 0) this._tri(g, P(j, i), P(j + 1, i), P(j, i + 1), col);
      if (j < lat - 1) this._tri(g, P(j, i + 1), P(j + 1, i), P(j + 1, i + 1), cols[(n++ + seed) % cols.length]);
    }
  },
  _cone(g, base, tip, r, n, col) {
    const ring = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ring.push([base[0] + Math.cos(a) * r, base[1], base[2] + Math.sin(a) * r]); }
    for (let i = 0; i < n; i++) this._tri(g, ring[i], ring[(i + 1) % n], tip, i % 2 ? col : this._shadeHex(col, 0.9));
  },
  _torus(g, R, r, n, m, col, glow) {
    if (glow) g.emissiveMaterial(140, 110, 20);
    const P = (i, j) => { const a = (i / n) * TAU, b = (j / m) * TAU; return [(R + Math.cos(b) * r) * Math.cos(a), Math.sin(b) * r, (R + Math.cos(b) * r) * Math.sin(a)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { this._tri(g, P(i, j), P(i + 1, j), P(i + 1, j + 1), col); this._tri(g, P(i, j), P(i + 1, j + 1), P(i, j + 1), col); }
    if (glow) g.emissiveMaterial(0, 0, 0);
  },
  // 납작하게 두께 있는 하트 (외곽 10점)
  _heart(g, s, d, col) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const x = 16 * Math.pow(Math.sin(a), 3), y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      pts.push([(x / 17) * s, (y / 17) * s]);
    }
    const f = [0, 0, d / 2], b = [0, 0, -d / 2];
    const dk = this._shadeHex(col, 0.82);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      this._tri(g, [0, s * 0.05, d / 2], [p[0], p[1], d / 2], [q[0], q[1], d / 2], i % 2 ? col : this._shadeHex(col, 1.06));
      this._tri(g, [0, s * 0.05, -d / 2], [q[0], q[1], -d / 2], [p[0], p[1], -d / 2], dk);
      this._tri(g, [p[0], p[1], d / 2], [p[0], p[1], -d / 2], [q[0], q[1], -d / 2], dk);
      this._tri(g, [p[0], p[1], d / 2], [q[0], q[1], -d / 2], [q[0], q[1], d / 2], dk);
    }
  },
  // 날개: 길이가 다른 깃털 4장 (마름모를 둘로 접은 면)
  _wing(g) {
    const F = [[0, -40, 120, 26], [6, -10, 132, 24], [10, 18, 112, 22], [12, 42, 86, 20]];
    F.forEach(([x0, y0, L, w], i) => {
      const a = [x0, y0, 0], tip = [x0 + L, y0 - 34 + i * 10, -6];
      const m1 = [x0 + L * 0.45, y0 - w * 0.55, 4], m2 = [x0 + L * 0.5, y0 + w * 0.45, -3];
      this._tri(g, a, m1, tip, i % 2 ? "#ffffff" : "#fff4f8");
      this._tri(g, a, tip, m2, i % 2 ? "#f6e3ec" : "#ffe9f1");
    });
  },
  _star(g, s) {
    g.beginShape(TRIANGLES);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      g.vertex(0, 0, 0); g.vertex(Math.cos(a - 0.35) * s * 0.3, Math.sin(a - 0.35) * s * 0.3, 0); g.vertex(Math.cos(a) * s, Math.sin(a) * s, 0);
      g.vertex(0, 0, 0); g.vertex(Math.cos(a) * s, Math.sin(a) * s, 0); g.vertex(Math.cos(a + 0.35) * s * 0.3, Math.sin(a + 0.35) * s * 0.3, 0);
    }
    g.endShape();
  },
  _labelTex() {
    const t = createGraphics(300, 60);
    t.pixelDensity(2);
    t.clear();
    t.textAlign(CENTER, CENTER);
    t.textFont("Galmuri14");
    t.textSize(40);
    t.fill("#d23a78");
    t.text("사랑의 편지", 150, 32);
    return t;
  },
};
