// =====================================================================
// henshin.js — 학년 변신 (캐릭캐릭 체인지처럼 화면 전체)
//   ① 지금 모습으로 떠오르며 빙글빙글 → ② 하얀 실루엣이 되어 빛 리본이 감쌈
//   → ③ 번쩍! 새 모습으로 등장 (후광 + 빛줄기 + 하트·별 폭죽 + 학년 이름)
// =====================================================================
const Henshin = {
  active: false,
  queue: [],
  T: { a: 1.4, flash: 3.0, pose: 4.4, end: 7.0 },

  start(m, from, to, onDone) {
    if (this.active) { this.queue.push([m, from, to, onDone]); return; }
    this.active = true;
    Object.assign(this, { m, from, to, onDone, t0: millis(), parts: [], did: {} });
    this.saved = { eye: Cam.eye.slice(), target: Cam.target.slice(), fov: Cam.fov, fit: Cam.fit };
    document.body.classList.add("henshin");
    this.el = UI.el("div", "henshinUI", "");
    SND.stopSong();
    SND.transform();
  },

  _end() {
    Cam.set(this.saved.eye, this.saved.target, this.saved.fov, this.saved.fit);
    Cam.noWiden = false;
    this.el && this.el.remove();
    document.body.classList.remove("henshin");
    this.active = false;
    const f = this.onDone;
    f && f();
    const nx = this.queue.shift();
    if (nx) setTimeout(() => this.start(...nx), 400);
  },

  draw(dt) {
    const T = this.T, m = this.m;
    const k = (millis() - this.t0) / 1000;
    const ease = (x) => 1 - Math.pow(1 - constrain(x, 0, 1), 3);
    const after = k >= T.flash;
    const sil = k >= T.a && !after; // 하얀 실루엣
    const sFrom = CONFIG.stages[this.from].scale, sTo = CONFIG.stages[this.to].scale;
    const sc = after ? sTo : sFrom;

    // ---- 화면: 어두운 보라 → 번쩍 뒤엔 그 친구 색으로 화사하게 ----
    // 캐릭터가 화면을 꽉 채우게 (폰 세로 화면도: 옆으로는 후광까지만 들어오게)
    Cam.noWiden = true;
    Cam.set([0, -100, 330], [0, -100, 0], 0.8, 118);
    const base = color(m.locker);
    const pulse = 0.5 + 0.5 * Math.sin(k * 6);
    const bg = after ? lerpColor(color("#fff5fa"), base, 0.42) : lerpColor(color("#1b1035"), base, 0.18 + (sil ? 0.12 * pulse : 0));
    background(bg);
    Cam.apply();
    noLights();
    noStroke();

    // ---- 빛줄기 (뒤에서 빙글빙글) ----
    push();
    translate(0, -100, -340);
    rotateZ(k * (after ? 0.35 : 0.4 + k * 0.5));
    const n = 20, R = 2400, w = after ? 0.07 : 0.05;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      if (after) fill(255, 255, 255, i % 2 ? 150 : 70);
      else fill(red(base), green(base), blue(base), (i % 2 ? 70 : 30) + (sil ? 60 * pulse : 0));
      triangle(0, 0, Math.cos(a - w) * R, Math.sin(a - w) * R, Math.cos(a + w) * R, Math.sin(a + w) * R);
    }
    pop();

    // ---- 캐릭터 뒤 빛 원판 ----
    const glowK = sil ? 1 : after ? Math.max(0.45, 1 - (k - T.flash) * 0.6) : smoothstep(0.2, T.a, k) * 0.7;
    push();
    translate(0, -96, -150);
    for (const [r, a] of [[330, 22], [250, 34], [180, 52], [120, 80]]) {
      fill(255, 255, 255, a * glowK);
      circle(0, 0, r * (1 + Math.sin(k * 4 + r) * 0.04) * (sil ? 1.15 : 1));
    }
    pop();

    // ---- 몸 움직임 ----
    let hop, spin, armsUp = true, wave = false, mood = "happy";
    if (!after) {
      hop = smoothstep(0, T.a, k) * 26 + (sil ? Math.sin(k * 5) * 5 : 0);
      spin = Math.pow(k, 2.1) * 2.4; // 점점 빨라지는 회전
    } else {
      const q = k - T.flash;
      hop = 26 * (1 - ease(q / 0.7)) + Math.abs(Math.sin(q * 9)) * 12 * (1 - smoothstep(0.4, 1.4, q));
      spin = TAU * 2 * (1 - ease(q / 1.1)); // 두 바퀴 돌다가 정면에서 멈춤
      if (k > T.pose) { armsUp = false; wave = true; }
    }
    if (k < 0.35) { mood = "shock"; armsUp = false; }

    // ---- 후광 (머리 뒤 금빛 고리) ----
    const headY = -(108 * sc + hop + 18 * sc);
    push();
    translate(0, headY - 8, -36);
    const hk = after ? 1 : smoothstep(0.4, T.a, k);
    fill(255, 222, 120, 230 * hk);
    torus(48 * sc * (1 + Math.sin(k * 5) * 0.03), 3.6, 32, 8);
    fill(255, 245, 200, 120 * hk);
    torus(60 * sc * (1 + Math.sin(k * 3 + 1) * 0.05), 1.6, 32, 6);
    pop();

    // ---- 빛 리본 (실루엣일 때 나선으로 감싸며 올라감) ----
    if (sil || (after && k < T.flash + 0.4)) {
      for (let j = 0; j < 46; j++) {
        const a = k * 7 + j * 0.42;
        const y = -6 - ((j * 9 + k * 210) % (200 * sc + 60));
        const r = 58 * sc + Math.sin(j) * 6;
        push();
        translate(Math.cos(a) * r, y - hop * 0.6, Math.sin(a) * r);
        fill(j % 3 ? 255 : red(base), j % 3 ? 255 : green(base), j % 3 ? 255 : blue(base), 230);
        sphere(j % 4 ? 2.6 : 4.2, 6, 4);
        pop();
      }
    }

    // ---- 캐릭터 ----
    push();
    translate(0, 0, 0);
    if (sil) {
      KID_TINT = "#ffffff";
      const sp = 1 + Math.sin(k * 22) * 0.025;
      scale(sp, sp, sp);
    } else setLights("day");
    drawKid(m, {
      stage: after ? this.to : this.from, t: k + 3, scale: sc, hop, spin,
      armsUp, wave, mood, blush: 1, look: 0, deco: Store.pet(m.id).deco,
    });
    KID_TINT = null;
    pop();
    noLights();

    // ---- 반짝이·하트 ----
    if (Math.random() < (after ? 0.5 : 0.8)) this.parts.push({ x: random(-220, 220), y: random(-10, 40), z: random(-60, 60), vy: -random(50, 130), vx: random(-12, 12), life: 1, kind: "star", s: random(3, 6) });
    if (after && !this.did.burst) {
      this.did.burst = true;
      for (let i = 0; i < 70; i++) {
        const a = random(TAU), v = random(160, 420);
        this.parts.push({ x: 0, y: -100 * sc, z: 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 1.6, kind: i % 3 ? "star" : "heart", s: random(4, 9), g: 260 });
      }
    }
    for (const p of this.parts) {
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt;
      p.life -= dt * 0.55;
      push();
      translate(p.x, p.y, p.z);
      const al = 255 * constrain(p.life, 0, 1);
      if (p.kind === "heart") drawHeart(p.s, color(255, 90, 150, al));
      else { rotateZ(k * 3 + p.x); fill(255, 246, 190, al); box(p.s, p.s * 0.3, 1); box(p.s * 0.3, p.s, 1); }
      pop();
    }
    this.parts = this.parts.filter((p) => p.life > 0);

    // ---- 순간들 ----
    if (k > T.a && !this.did.sil) { this.did.sil = true; SND.whoosh(); }
    if (after && !this.did.flash) {
      this.did.flash = true;
      UI.flashScreen("rgba(255,255,255,1)");
      SND.sparkle();
      setTimeout(() => SND.fanfare(), 150);
      const st = CONFIG.stages[this.to];
      this.el.innerHTML = `<div class="hs-box"><span class="hs-name">${m.name}</span><span class="hs-stage">${st.name}</span><span class="hs-sub">변신!</span></div>`;
    }
    if (k > T.pose && !this.did.shot) { this.did.shot = true; try { this.shot = document.querySelector("canvas.p5Canvas").toDataURL("image/jpeg", 0.85); } catch (e) { this.shot = null; } }
    if (k > T.end - 0.5 && !this.did.out) { this.did.out = true; this.el.classList.add("out"); }
    if (k > T.end) this._end();
  },
};
