// =====================================================================
// games.js — 미니 게임 4개 (전부 몸으로, 쉽게 안 깨지게)
//   board    칠판 지우기 : 손으로 쓱쓱. 선생님이 돌아보면 얼음! (움직이면 들킴) · 들키면 판서가 늘어남
//   ramen    컵라면 식히기: 후후. 끓어오름 경고 · 너무 세게 불면 출렁 → 엎어짐
//   mosquito 모기 잡기    : 박수로 탁! 모기는 갈수록 빨라지고 얼굴로 돌진 · 벌을 치면 쏘임
//   chalk    분필 피하기  : 고개를 좌우로. 옆으로 휘는 분필은 반대쪽으로 · 갈수록 빨라지고 연속으로 날아옴
// =====================================================================

const GAMES = {};

// ---------------------------------------------------------------
// 칠판 지우기
// ---------------------------------------------------------------
GAMES.board = {
  BW: 536, BH: 186, CELL: 12,
  setup(P) {
    this.chalk = createGraphics(this.BW, this.BH);
    this.chalk.pixelDensity(1);
    this.tex = createGraphics(this.BW, this.BH);
    this.tex.pixelDensity(1);
    this.cells = new Map();
    this._scribble(0, 0, this.BW, this.BH, 16, true);
    this.eraser = { x: this.BW / 2, y: this.BH / 2, px: 0, py: 0, moving: 0 };
    this.teacher = { state: "write", until: 2.6, face: PI, angry: 0 };
    this.lastMark = 0;
    // 칠판 왼쪽의 선생님까지 어떤 화면에서도 꼭 보이게 (가운데를 선생님 쪽으로 살짝 옮기고 폭 맞춤)
    Cam.set([-60, -195, 140], [-60, -190, -385], 0.74, 360);
  },
  // 판서 (글씨 대신 수식 같은 낙서)
  _scribble(x0, y0, w, h, n, fresh) {
    const g = this.chalk;
    g.push();
    g.strokeCap(ROUND);
    for (let i = 0; i < n; i++) {
      const x = x0 + 20 + Math.random() * (w - 40), y = y0 + 16 + Math.random() * (h - 32);
      g.stroke(random(["#ffffff", "#ffffff", "#ffffff", "#ffe66d", "#ff9fbd", "#9bf6ff"]));
      g.strokeWeight(random(4, 7));
      g.noFill();
      const kind = Math.floor(Math.random() * 4);
      if (kind === 0) { g.beginShape(); for (let k = 0; k < 6; k++) g.vertex(x + k * 12, y + Math.sin(k * 1.7) * 10); g.endShape(); }
      if (kind === 1) { g.line(x, y, x + 50, y); g.line(x + 25, y - 18, x + 25, y + 18); g.circle(x + 75, y, 22); }
      if (kind === 2) { g.line(x, y, x + 60, y - 20); g.line(x + 60, y - 20, x + 48, y - 26); g.line(x + 60, y - 20, x + 52, y - 8); }
      if (kind === 3) { g.rect(x, y - 12, 40, 24); g.line(x + 50, y - 8, x + 70, y - 8); g.line(x + 50, y + 4, x + 70, y + 4); }
    }
    g.pop();
    // 어디에 분필이 있는지 칸으로 기억
    g.loadPixels();
    const C = this.CELL;
    for (let cy = Math.floor(y0 / C); cy < Math.ceil((y0 + h) / C); cy++)
      for (let cx = Math.floor(x0 / C); cx < Math.ceil((x0 + w) / C); cx++) {
        let has = false;
        for (let yy = cy * C; yy < cy * C + C && !has; yy += 3) for (let xx = cx * C; xx < cx * C + C; xx += 3) {
          if (xx >= this.BW || yy >= this.BH) continue;
          if (g.pixels[(yy * this.BW + xx) * 4 + 3] > 60) { has = true; break; }
        }
        if (has) this.cells.set(cx + "," + cy, true);
      }
  },
  progress() {
    let t = 0, c = 0;
    for (const v of this.cells.values()) { t++; if (!v) c++; }
    return t ? c / t : 0;
  },
  hud(P) {
    this.bar = UI.el("div", "gbar passthru", `<span>🧽</span><div class="bar"><i></i></div>`, P.hud);
    P._lifeHud();
    this.eye = UI.el("div", "alert passthru hidden", "❗");
  },
  start(P) {},
  update(dt, P) {
    const T = this.teacher;
    // 지우개 = 손 (거울 화면 좌표 → 칠판 좌표)
    const ptr = Sensors.pointer();
    let nx = constrain((ptr.x - 0.12) / 0.76, 0, 1), ny = constrain((ptr.y - 0.18) / 0.6, 0, 1);
    if (ptr.src === "mouse") {
      // 손가락·마우스는 화면에 보이는 칠판 위 그 자리를 지움 (폰 세로 화면에서도 정확히)
      const a = Cam.project(-this.BW / 2, -190 - this.BH / 2, -372), b = Cam.project(this.BW / 2, -190 + this.BH / 2, -372);
      if (a.visible && b.visible && b.x - a.x > 10) {
        nx = constrain((ptr.x * window.innerWidth - a.x) / (b.x - a.x), 0, 1);
        ny = constrain((ptr.y * window.innerHeight - a.y) / (b.y - a.y), 0, 1);
      }
    }
    const E = this.eraser;
    const tx = nx * this.BW, ty = ny * this.BH;
    const mv = Math.hypot(tx - E.x, ty - E.y);
    E.moving = lerp(E.moving, ptr.active ? mv / Math.max(dt, 0.001) : 0, 0.3);
    E.x = lerp(E.x, tx, 0.45);
    E.y = lerp(E.y, ty, 0.45);
    const wiping = ptr.active && E.moving > 40;
    if (wiping) {
      const g = this.chalk;
      g.erase();
      g.noStroke();
      g.ellipse(E.x, E.y, 74, 52);
      g.noErase();
      const C = this.CELL;
      for (let cy = Math.floor((E.y - 26) / C); cy <= Math.floor((E.y + 26) / C); cy++)
        for (let cx = Math.floor((E.x - 37) / C); cx <= Math.floor((E.x + 37) / C); cx++) {
          const k = cx + "," + cy;
          if (this.cells.has(k)) this.cells.set(k, false);
        }
      if (P.t - this.lastMark > 0.12) { this.lastMark = P.t; P.mark("wipe", { x: +ptr.x.toFixed(3), y: +ptr.y.toFixed(3) }); if (Math.random() < 0.5) SND.erase(); }
    }
    // 선생님: 판서 → (기침) 돌아봄 → 얼음! → 다시 판서
    T.until -= dt;
    const hard = P.t / P.g.secs;
    if (T.state === "write") {
      T.face = lerp(T.face, PI, 0.2);
      if (Math.random() < dt * 3) SND.chalk();
      if (T.until <= 0) { T.state = "warn"; T.until = lerp(0.75, 0.45, hard); SND.cough(); SND.stopSong(); this.eye.classList.remove("hidden"); }
    } else if (T.state === "warn") {
      T.face = lerp(T.face, PI * 0.45, 0.12);
    } else if (T.state === "look") {
      T.face = lerp(T.face, 0, 0.3);
      const moving = wiping || (Sensors.camOn && Sensors.m.motion > CONFIG.sensor.motionMin * 1.8 && Sensors.g.palms.length > 0) || Sensors.mouse.down;
      if (moving && !T.caughtThis) {
        T.caughtThis = true;
        T.angry = 1;
        SND.caught();
        P.mark("caught");
        // 벌: 판서가 늘어남
        this._scribble(Math.random() * (this.BW - 200), 0, 200, this.BH, 5);
        P.hit();
      }
    }
    if (T.state === "warn" && T.until <= 0) { T.state = "look"; T.until = random(1.2, 2.0); T.caughtThis = false; }
    else if (T.state === "look" && T.until <= 0) {
      T.state = "write";
      T.until = lerp(random(3.0, 4.6), random(1.6, 2.6), hard);
      T.angry = 0;
      this.eye.classList.add("hidden");
      SND.playSong("tense");
      // 가끔 새 줄을 씀
      if (Math.random() < 0.6) this._scribble(Math.random() * (this.BW - 160), Math.random() * (this.BH - 60), 160, 60, 3);
    }
    const pr = this.progress();
    this.bar.querySelector("i").style.width = pr * 100 + "%";
    if (pr >= 0.88) P.end(true);
  },
  timeout(P) { P.end(this.progress() >= 0.88); },
  draw(dt, P) {
    setLights("day");
    background("#f6efe2");
    Cam.apply();
    // 칠판 텍스처 = 초록 + 분필
    const tg = this.tex;
    tg.background("#2f6b4f");
    tg.noStroke();
    tg.fill(255, 255, 255, 14);
    for (let i = 0; i < 6; i++) tg.ellipse(80 + i * 90, 90 + Math.sin(i) * 40, 120, 60);
    tg.image(this.chalk, 0, 0);
    drawClassroom({ phase: "day", boardTex: tg, noDesk: true });
    // 선생님
    const T = this.teacher;
    push();
    translate(-300, 0, -320);
    const look = T.state === "look";
    drawTeacher({ face: T.face, arm: T.state === "write" ? "write" : look ? "point" : "down", angry: T.angry > 0.5 });
    pop();
    // 지우개
    const E = this.eraser;
    push();
    translate(-this.BW / 2 + E.x, -190 - this.BH / 2 + E.y, -372);
    rotateX(-HALF_PI);
    rotateY(Math.sin(millis() / 60) * (E.moving > 40 ? 0.15 : 0));
    drawEraser();
    pop();
    // 선생님 머리 위 ❗
    if (this.eye) {
      const sp = Cam.project(-300, -268, -320); // 머리 위 (얼굴 안 가리게)
      this.eye.style.left = sp.x + "px";
      this.eye.style.top = sp.y + "px";
      this.eye.classList.toggle("red", look);
    }
    // 지우는 먼지
    if (E.moving > 40 && Math.random() < 0.4) FX.puff(-this.BW / 2 + E.x, -190 - this.BH / 2 + E.y + 20, -360, 2);
    FX.update(dt);
    FX.draw();
    // 기습 대상 친구는 창가에서 구경
    push();
    translate(300, 0, -140);
    rotateY(-0.6);
    drawKid(P.target, { mood: T.state === "look" ? "shock" : undefined, t: millis() / 1000 });
    pop();
  },
  dispose() {
    this.chalk && this.chalk.remove();
    this.tex && this.tex.remove();
    this.eye && this.eye.remove();
  },
};

// ---------------------------------------------------------------
// 컵라면 식히기
// ---------------------------------------------------------------
GAMES.ramen = {
  setup(P) {
    this.temp = 100;
    this.slosh = 0;
    this.blowing = false;
    this.surge = { next: 2.6, warn: 0 };
    this.wob = 0;
    Cam.set([0, -250, 270], [0, -105, -10], 0.8);
  },
  hud(P) {
    this.thermo = UI.el("div", "thermo passthru", `<div class="tube"><i></i><b class="goal"></b></div><span>🌡️</span>`, P.hud);
    this.wave = UI.el("div", "gbar slosh passthru", `<span>🌊</span><div class="bar"><i></i></div>`, P.hud);
    P._lifeHud();
  },
  start(P) {},
  update(dt, P) {
    const b = Sensors.m.blow;
    const on = b > 0.2;
    if (on && !this.blowing) { this.blowing = true; P.mark("blowStart", { s: +b.toFixed(2) }); }
    if (!on && this.blowing && b < 0.1) { this.blowing = false; P.mark("blowEnd"); }
    // 식히기: 적당히(초록 구간) 불면 잘 식음
    this.temp -= Math.min(b, 1.1) * 12 * dt;
    this.temp += 1.6 * dt; // 국물이 뜨거움
    // 너무 세면 출렁 (빨간 구간)
    const tooHard = CONFIG.sensor.blowTooHard;
    if (b > tooHard) this.slosh += (b - tooHard + 0.15) * 170 * dt;
    else this.slosh -= 35 * dt;
    this.slosh = constrain(this.slosh, 0, 100);
    if (this.slosh >= 100) {
      this.slosh = 0;
      this.temp = Math.min(100, this.temp + 18);
      SND.splash();
      P.mark("spill");
      this._splash = millis();
      P.hit();
    }
    // 끓어오름
    const S = this.surge;
    S.next -= dt;
    const hard = P.t / P.g.secs;
    if (S.next <= 0 && !S.warn) { S.warn = 0.85; }
    if (S.warn) {
      S.warn -= dt;
      if (Math.random() < 0.3) SND.bubble();
      if (S.warn <= 0) {
        S.warn = 0;
        S.next = lerp(random(3.2, 4.2), random(1.8, 2.6), hard);
        this.temp = Math.min(100, this.temp + 13);
        this._burst = millis();
        SND.whoosh();
        P.mark("surge");
      }
    }
    this.temp = constrain(this.temp, 20, 100);
    SND.steam((this.temp - 30) / 70);
    this.thermo.querySelector("i").style.height = ((this.temp - 20) / 80) * 100 + "%";
    this.thermo.classList.toggle("ok", this.temp <= 38);
    this.wave.querySelector("i").style.width = this.slosh + "%";
    this.wave.classList.toggle("danger", this.slosh > 65);
    if (this.temp <= 35) P.end(true);
  },
  timeout(P) { P.end(this.temp <= 38); },
  draw(dt, P) {
    setLights("store");
    background("#fff1d6");
    Cam.apply();
    const t = millis() / 1000;
    // 테이블
    part(LP.cyl, 0, 4, 0, 260, 8, 200, "#ffffff");
    bx(0, 120, 0, 30, 220, 30, "#c9c3d8");
    // 뒤 배경: 매점 선반 (흐릿)
    for (let i = 0; i < 8; i++) bx(-350 + i * 100, -200, -420, 80, 260, 40, ["#ffd6e0", "#fff3b0", "#d6ecff", "#e5dbff"][i % 4]);
    // 컵라면 (출렁이면 흔들)
    this.wob = lerp(this.wob, this.slosh / 100, 0.2);
    const warn = this.surge.warn > 0;
    push();
    rotateZ(Math.sin(t * 18) * this.wob * 0.12 + (warn ? Math.sin(t * 50) * 0.02 : 0));
    drawCupRamen();
    // 국물 표면 기울기 (출렁)
    push(); translate(0, -101, 0); rotateZ(Math.sin(t * 9) * this.wob * 0.35); part(LP.cyl, 0, 0, 0, 56, 2, 56, "#f4b860"); pop();
    pop();
    // 김
    const lvl = (this.temp - 25) / 75;
    if (Math.random() < lvl * 0.9 + (warn ? 0.6 : 0)) FX.puff(random(-40, 40), -120, random(-30, 30), 1);
    if (this._burst && millis() - this._burst < 300) FX.puff(0, -130, 0, 6);
    // 바람 (후후)
    if (Sensors.m.blow > 0.22) for (let i = 0; i < 2; i++) FX.add({ k: "puff", x: random(-30, 30), y: -150, z: 200, vx: random(-30, 30), vy: random(-10, 10), vz: -400, life: 0.5, max: 0.5, s: 6, r: 0 });
    // 엎질러짐
    if (this._splash && millis() - this._splash < 700) {
      const k = (millis() - this._splash) / 700;
      for (let i = 0; i < 8; i++) part(LP.ball, Math.cos(i) * 80 * k + 30, -90 + k * 80, Math.sin(i) * 60 * k + 40, 8, 4, 8, "#f4b860");
    }
    FX.update(dt);
    FX.draw();
    // 친구는 옆에서 젓가락 들고 대기
    push();
    translate(-170, 0, -60);
    rotateY(0.5);
    drawKid(P.target, { armR: "hold", mood: this.temp < 50 ? "happy" : undefined, t, bob: this.temp < 50 });
    pop();
  },
};

// ---------------------------------------------------------------
// 모기 잡기
// ---------------------------------------------------------------
GAMES.mosquito = {
  NEED: 5,
  setup(P) {
    this.kills = 0;
    this.bugs = [this._newBug(false)];
    this.flicker = 0;
    Cam.set([0, -170, 330], [0, -170, -100], 0.85, 310); // 창가에서 자는 친구까지
  },
  _newBug(bee) {
    const a = random(TAU);
    return { bee, x: Math.cos(a) * 230, y: -170 + Math.sin(a) * 110, z: random(-80, 40), vx: 0, vy: 0, vz: 0, seed: random(1000), dive: 0, dead: 0, life: bee ? random(4, 6) : 999, ang: a, rad: 200 };
  },
  // 조준 원 반지름 (화면 픽셀)
  _R() {
    return Math.min(window.innerWidth, window.innerHeight) * 0.2;
  },
  // 지금 조준 원 안에 있는 벌레
  _inZone() {
    const aim = this._aim();
    const ax = aim.x * window.innerWidth, ay = aim.y * window.innerHeight;
    let best = null, bd = 1e9;
    for (const b of this.bugs) {
      if (b.dead) continue;
      const p = Cam.project(b.x, b.y, b.z);
      const dd = Math.hypot(p.x - ax, p.y - ay);
      if (dd < bd) { bd = dd; best = b; }
    }
    return best && bd < this._R() * (best.dive > 0.5 ? 1.4 : 1) ? best : null;
  },
  hud(P) {
    this.count = UI.el("div", "gbar passthru", `<span>🦟</span><div class="dots"></div>`, P.hud);
    this.cross = UI.el("div", "cross passthru", "");
    P._lifeHud();
    this._countHud();
  },
  _countHud() {
    this.count.querySelector(".dots").innerHTML = Array.from({ length: this.NEED }, (_, i) => `<i class="${i < this.kills ? "on" : ""}"></i>`).join("");
  },
  start(P) {
    Sensors.on("clap", (d) => this._clap(d, P));
  },
  // 박수 위치: 손이 보이면 손 위치, 아니면 화면 가운데 원
  _aim() {
    const ptr = Sensors.pointer();
    if (ptr.src === "hand" || ptr.src === "mouse") return { x: ptr.x, y: ptr.y, free: true };
    return { x: 0.5, y: 0.5, free: false };
  },
  _clap(d, P) {
    if (P.state !== "play") return;
    const aim = this._aim();
    const best = this._inZone();
    SND.slap();
    this.cross.classList.remove("clap");
    void this.cross.offsetWidth;
    this.cross.classList.add("clap");
    if (best) {
      best.dead = 1;
      if (best.bee) {
        SND.sting();
        P.mark("sting", { x: aim.x, y: aim.y });
        P.mark("clap", { x: aim.x, y: aim.y, hit: 0 });
        P.hit();
      } else {
        this.kills++;
        SND.pop();
        FX.burst(best.x, best.y, best.z, "confetti", 16, 180);
        P.mark("clap", { x: aim.x, y: aim.y, hit: 1 });
        this._countHud();
        if (this.kills >= this.NEED) setTimeout(() => P.end(true), 400);
      }
    } else {
      P.mark("clap", { x: aim.x, y: aim.y, hit: 0 });
      P.mark("miss");
      this.missStreak = (this.missStreak || 0) + 1;
      if (this.missStreak >= 3) { this.missStreak = 0; P.hit(); }
    }
  },
  update(dt, P) {
    const hard = P.t / P.g.secs;
    const t = millis() / 1000;
    for (const b of this.bugs) {
      if (b.dead) { b.dead += dt; continue; }
      b.life -= dt;
      // 가운데(조준 원)를 중심으로 빙빙 돌다가 가끔 가로질러 감 → 원 안에 들어오는 순간 짝!
      const spd = (b.bee ? 0.9 : 1.2 + hard * 1.6) * (0.7 + noise(b.seed, t) * 0.8);
      b.ang += spd * dt * (noise(b.seed + 5, t * 0.3) > 0.5 ? 1 : -1);
      b.rad = lerp(b.rad, 40 + noise(b.seed + 9, t * 0.5) * 260, 0.03);
      const tx = Math.cos(b.ang) * b.rad + (noise(b.seed + 1, t * 3) - 0.5) * 60;
      const ty = -170 + Math.sin(b.ang * 1.3) * b.rad * 0.5 + (noise(b.seed + 2, t * 3) - 0.5) * 40;
      let tz = -40 + (noise(b.seed + 3, t) - 0.5) * 120;
      // 얼굴로 돌진!
      if (!b.bee && b.dive <= 0 && Math.random() < dt * (0.12 + hard * 0.3)) b.dive = 1.4;
      if (b.dive > 0) {
        b.dive -= dt;
        tz = 200;
        if (b.dive > 1.0 && Math.random() < 0.2) UI.shake();
      }
      const k = b.dive > 0 ? 0.08 : 0.12;
      b.vx = tx - b.x; b.vy = ty - b.y; b.vz = tz - b.z; // 날아가는 방향 (몸 돌리기용)
      b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; b.z += (tz - b.z) * k * 0.7;
    }
    // 소리: 제일 가까운 모기
    const live = this.bugs.filter((b) => !b.dead && !b.bee);
    if (live.length) {
      const b = live[0];
      SND.buzz(0.35 + constrain((b.z + 150) / 380, 0, 1) * 0.65, b.x / 260);
    } else SND.buzz(0);
    // 다음 모기 / 벌
    this.bugs = this.bugs.filter((b) => (!b.dead || b.dead < 0.6) && b.life > 0);
    if (!this.bugs.some((b) => !b.dead && !b.bee) && this.kills < this.NEED) this.bugs.push(this._newBug(false));
    if (hard > 0.45 && this.kills >= 2 && !this.bugs.some((b) => !b.dead && !b.bee) === false && this.bugs.filter((b) => !b.dead).length < 2 && Math.random() < dt * 0.5) this.bugs.push(this._newBug(Math.random() < 0.55));
    // 불 깜빡
    if (Math.random() < dt * (0.2 + hard * 0.5)) this.flicker = 0.25;
    this.flicker = Math.max(0, this.flicker - dt);
    // 조준 원
    const aim = this._aim();
    this.cross.style.left = aim.x * 100 + "%";
    this.cross.style.top = aim.y * 100 + "%";
    this.cross.classList.toggle("free", aim.free);
    const z = this._inZone();
    this.cross.classList.toggle("hot", !!z && !z.bee);
    this.cross.classList.toggle("bee", !!z && z.bee);
  },
  timeout(P) { P.end(this.kills >= this.NEED); },
  draw(dt, P) {
    const dark = this.flicker > 0 && Math.floor(this.flicker * 30) % 2 === 0;
    setLights("night");
    background(dark ? "#05070f" : "#141a36");
    Cam.apply();
    if (!dark) {
      // 밤 교실 창가
      bx(0, 6, 0, 900, 12, 900, "#8a6a48");
      bx(0, -170, -260, 900, 340, 10, "#3a4166");
      push(); translate(0, -200, -254); noLights(); fill("#1b2350"); plane(520, 230); pop();
      bx(0, -200, -252, 540, 10, 6, "#e8e8f0"); bx(0, -88, -252, 540, 10, 6, "#e8e8f0"); bx(0, -312, -252, 540, 10, 6, "#e8e8f0");
      bx(0, -200, -252, 10, 230, 6, "#e8e8f0");
      push(); translate(170, -280, -250); noLights(); fill("#fff6c9"); circle(0, 0, 50); pop();
      // 책상 + 스탠드 빛
      bx(-60, -70, 60, 260, 10, 140, "#c99a6a");
      push(); translate(-160, -140, 40); emissiveMaterial(255, 230, 180); fill(255, 240, 200); model(LP.coneUp); emissiveMaterial(0, 0, 0); pop();
      // 친구: 책상에 엎드려 자다가 모기 소리에 뒤척
      push();
      translate(250, 0, -120);
      rotateY(-0.5);
      drawKid(P.target, { mood: "sleepy", t: millis() / 1000, headRoll: Math.sin(millis() / 700) * 0.2 });
      pop();
    }
    const t = millis() / 1000;
    for (const b of this.bugs) {
      push();
      translate(b.x, b.y, b.z);
      rotateY(Math.atan2(b.vx, b.vz));
      if (b.dead) { scale(1 + b.dead * 3, Math.max(0.05, 1 - b.dead * 2), 1); }
      drawMosquito(t, b.dive > 0 ? 1.8 : 1.4, b.bee);
      pop();
    }
    FX.update(dt);
    FX.draw();
  },
  dispose() {
    SND.stopBuzz();
    this.cross && this.cross.remove();
  },
};

// ---------------------------------------------------------------
// 분필 피하기
// ---------------------------------------------------------------
GAMES.chalk = {
  setup(P) {
    this.chalks = [];
    this.next = 1.4;
    this.wind = 0;
    this.roll = 0;
    this.dodge = 0; // -1 왼쪽으로 피함 ~ 1 오른쪽으로 피함 (몸 전체)
    this.squash = 0;
    this.dodges = 0;
    Cam.set([0, -270, 480], [0, -130, -200], 0.8);
  },
  hud(P) {
    this.side = UI.el("div", "sidewarn passthru", "");
    P._lifeHud();
  },
  start(P) {},
  _throw(P, kind) {
    // kind: straight(아무 쪽이나) / L(왼쪽으로 휨 → 오른쪽으로 피해야) / R
    const hard = P.t / P.g.secs;
    this.chalks.push({ kind, k: 0, dur: lerp(1.05, 0.62, hard), done: false, spin: random(TAU) });
    SND.swish();
  },
  update(dt, P) {
    const hard = P.t / P.g.secs;
    this.roll = lerp(this.roll, constrain(Sensors.m.roll, -35, 35), 0.5);
    // 살짝만 기울여도 몸이 확 피하게: 기울기 4°면 반, 8°면 끝까지
    const lean = constrain(Sensors.m.roll / 8, -1, 1);
    this.dodge = lerp(this.dodge, Math.abs(lean) < 0.3 ? 0 : lean, 0.45);
    this.squash *= 0.9;
    this.next -= dt;
    if (this.next <= 0.55 && !this.windKind) {
      // 던지기 전 준비 자세 (어느 쪽으로 휠지 보여줌)
      const r = Math.random();
      this.windKind = hard < 0.2 ? "S" : r < 0.34 ? "S" : r < 0.67 ? "L" : "R";
      this.side.className = "sidewarn passthru " + (this.windKind === "S" ? "" : "on " + this.windKind);
    }
    if (this.next <= 0) {
      this._throw(P, this.windKind || "S");
      if (hard > 0.5 && Math.random() < 0.35) {
        const k2 = Math.random() < 0.5 ? "L" : "R";
        setTimeout(() => { if (P.state === "play") { this._throw(P, k2); this.side.className = "sidewarn passthru on " + k2; } }, 380);
      }
      this.windKind = null;
      this.next = lerp(random(1.6, 2.1), random(0.85, 1.15), hard);
    }
    for (const c of this.chalks) {
      if (c.done) { c.k += dt / c.dur; continue; }
      c.k += dt / c.dur;
      // 날아오는 마지막 구간에 한 번이라도 맞는 쪽으로 피했으면 성공 (순간 판정이 너무 빡빡하지 않게)
      if (c.k >= 0.55) {
        const d = this.dodge;
        const good = c.kind === "S" ? Math.abs(d) > 0.45 : c.kind === "L" ? d > 0.45 : d < -0.45;
        if (good) c.saw = (c.saw || 0) + dt;
      }
      if (c.k >= 0.86) {
        const d = this.dodge;
        const nowGood = c.kind === "S" ? Math.abs(d) > 0.45 : c.kind === "L" ? d > 0.45 : d < -0.45;
        const ok = nowGood || (c.saw || 0) > 0.08;
        c.done = true;
        c.ok = ok;
        if (ok) {
          this.dodges++;
          P.mark("dodge");
          SND.whoosh();
          P.slow = 0.25;
          setTimeout(() => (P.slow = 1), 320);
        } else {
          P.mark("hit");
          SND.bonk();
          this.squash = 1;
          FX.burst(0, -130, 170, "confetti", 10, 120);
          P.hit();
        }
        this.side.className = "sidewarn passthru";
      }
    }
    this.chalks = this.chalks.filter((c) => c.k < 1.4);
  },
  timeout(P) { P.end(true); },
  draw(dt, P) {
    setLights("day");
    background("#f6efe2");
    Cam.apply();
    push();
    translate(0, 0, 80);
    drawClassroom({ phase: "day" });
    pop();
    const t = millis() / 1000;
    // 선생님: 던지기 준비 → 휙
    const wind = this.next < 0.55 ? 1 - this.next / 0.55 : 0;
    push();
    translate(0, 0, -170);
    drawTeacher({ face: 0, arm: wind > 0 || this.chalks.some((c) => c.k < 0.2) ? "throw" : "down", throwK: this.chalks.some((c) => c.k < 0.2) ? 1 : 0, angry: true });
    pop();
    // 친구는 옆자리에서 구경 (분필 맞으면 웃음)
    push();
    translate(-270, 0, -40);
    rotateY(0.5);
    drawKid(P.target, { mood: this.squash > 0.3 ? "happy" : undefined, t, bob: this.squash > 0.3 });
    pop();
    // 나 (뒷모습, 고개가 내 고개 따라 기울어짐)
    push();
    translate(0, 0, 170);
    rotateY(PI);
    const pet = Store.pet(P.me.id);
    // 몸 전체가 옆으로 휙 (화면 기준 오른쪽 = 내 오른쪽)
    translate(-this.dodge * 58, -Math.abs(this.dodge) * 6, 0);
    rotateZ(-this.dodge * 0.32);
    drawKid(P.me, { headRoll: (-this.roll * Math.PI) / 180 * 1.4, squash: this.squash * 0.6, t, scale: CONFIG.stages[pet.stage].scale });
    pop();
    // 날아오는 분필
    const hand = [34, -215, -170], head = [0, -112, 170];
    for (const c of this.chalks) {
      const k = Math.min(c.k, 1.4);
      let x = lerp(hand[0], head[0], k), y = lerp(hand[1], head[1], k) - Math.sin(Math.min(k, 1) * PI) * 40, z = lerp(hand[2], head[2], k);
      const curve = c.kind === "L" ? -1 : c.kind === "R" ? 1 : 0;
      x += curve * Math.sin(Math.min(k, 1) * PI * 0.9) * 70 + curve * 18 * k;
      if (c.done && c.ok) z += (k - 0.86) * 600; // 피한 자리 옆을 스치고 지나감
      if (c.done && !c.ok) { y -= (k - 0.86) * 400; z -= (k - 0.86) * 300; }
      push();
      translate(x, y, z);
      rotateY(c.spin + k * 20);
      rotateX(k * 15);
      drawChalk(30);
      pop();
      if (!c.done && Math.random() < 0.5) FX.add({ k: "puff", x, y, z, vx: 0, vy: 0, vz: 0, life: 0.3, max: 0.3, s: 4, r: 0 });
    }
    FX.update(dt);
    FX.draw();
  },
  dispose() {
    this.side && this.side.remove();
  },
};

// ---------------------------------------------------------------
// ☔ 삐진 뚜뚜 달래기 (뚜뚜가 고개를 홱 돌려서 삐졌을 때만 · 10초)
//   쓰다듬기(손으로 쓱쓱) · 호호 불기 · 박수 — 아무거나 섞어서 기분 게이지를 채우면 돌아봄
//   가만히 있으면 기분이 다시 내려감
// ---------------------------------------------------------------
GAMES.soothe = {
  setup(P) {
    this.mood = 0;
    this.turn = 0; // 0 = 등 돌림 → 1 = 돌아봄
    this.lastMark = 0;
    this.blowing = false;
    this.pet = 0;
    this.clapK = 0;
    Cam.set([0, -175, 470], [0, -150, 0], 0.8);
  },
  hud(P) {
    this.bar = UI.el("div", "gbar soothebar passthru", `<span>☔</span><div class="bar"><i></i></div><span>🌤️</span>`, P.hud);
  },
  start(P) {
    this.offClap = Sensors.on("clap", (d) => {
      if (P.state !== "play") return;
      this.mood += 9;
      this.clapK = 1;
      P.mark("clap", { x: d.x, y: d.y, hit: 1 });
      FX.hearts(random(-60, 60), -200, 40, 4);
      SND.pop();
    });
  },
  update(dt, P) {
    // 쓰다듬기: 손(또는 마우스)이 뚜뚜 머리 근처에서 움직이면
    const ptr = Sensors.pointer();
    const head = screenOf(0, -170, 0);
    if (ptr.active) {
      const px = ptr.x, py = ptr.y;
      const near = Math.abs(px - head.x) < 0.22 && Math.abs(py - head.y) < 0.28;
      const sp = this._pp ? Math.hypot(px - this._pp[0], py - this._pp[1]) / Math.max(dt, 0.001) : 0;
      this._pp = [px, py];
      if (near && sp > 0.15) {
        this.mood += Math.min(sp, 2) * 9 * dt;
        this.pet = Math.min(1, this.pet + dt * 4);
        if (P.t - this.lastMark > 0.12) { this.lastMark = P.t; P.mark("wipe", { x: +px.toFixed(3), y: +py.toFixed(3) }); }
      }
    } else this._pp = null;
    this.pet = Math.max(0, this.pet - dt * 2);
    // 호호 불기
    const b = Sensors.m.blow;
    if (b > 0.2 && !this.blowing) { this.blowing = true; P.mark("blowStart", { s: +b.toFixed(2) }); }
    if (b < 0.1 && this.blowing) { this.blowing = false; P.mark("blowEnd"); }
    if (b > 0.2) this.mood += Math.min(b, 1.2) * 14 * dt;
    // 가만히 있으면 다시 시무룩
    this.mood -= 4 * dt;
    this.mood = constrain(this.mood, 0, 100);
    this.clapK *= 0.9;
    this.turn = lerp(this.turn, smoothstep(30, 100, this.mood), 0.08);
    this.bar.querySelector("i").style.width = this.mood + "%";
    if (this.mood >= 100) {
      FX.hearts(0, -160, 0, 20);
      FX.burst(0, -160, 0, "confetti", 40, 240);
      P.end(true);
    }
  },
  timeout(P) { P.end(this.mood >= 75); },
  draw(dt, P) {
    const k = this.turn;
    const sunny = P.state === "result" ? 1 : k;
    setLights(sunny > 0.7 ? "pink" : "rain");
    background(lerpColor(color("#c9cfdc"), color("#ffe9f1"), sunny));
    Cam.apply();
    push();
    translate(0, 0, -120);
    drawClassroom({ phase: "day", rain: sunny < 0.7 });
    pop();
    const t = millis() / 1000;
    // 미니 뚜뚜: 등 돌리고 팔짱 → 점점 돌아봄 → 다 풀리면 폴짝
    const won = P.state === "result" && P.win;
    push();
    translate(0, 0, 0);
    rotateY(lerp(PI, 0, won ? 1 : k));
    drawKid(P.target, {
      t, scale: 1.25,
      mood: won ? "happy" : k > 0.6 ? "happy" : "pout",
      armL: won ? "up" : k > 0.5 ? "down" : "cross", armR: won ? "up" : k > 0.5 ? "wave" : "cross",
      blush: k, hop: won ? Math.abs(Math.sin(t * 7)) * 24 : this.clapK * 10,
      squash: this.pet * Math.abs(Math.sin(t * 10)) * 0.06, // 쓰다듬으면 꾹꾹
      headRoll: this.pet * Math.sin(t * 8) * 0.12,
    });
    pop();
    // 머리 위 비구름 (기분이 풀릴수록 작아지고 해가 나옴)
    const cs = 1 - (won ? 1 : k);
    if (cs > 0.05) {
      push();
      translate(0, -280, 0);
      scale(cs);
      for (const [x, y, r] of [[0, 0, 40], [-36, 8, 28], [36, 8, 28], [-14, -18, 28], [16, -16, 24]]) part(LP.ball, x, y, 0, r, r * 0.8, r * 0.9, "#7c8599");
      for (let i = 0; i < 10; i++) {
        const q = (t * 1.6 + i * 0.29) % 1;
        bx(-45 + i * 10, 30 + q * 180, ((i * 13) % 30) - 15, 2, 14, 2, "#6fa8ff");
      }
      pop();
    }
    if (1 - cs > 0.3) {
      push();
      translate(120, -300, -40);
      noLights();
      fill(255, 214, 90);
      sphere(26 * (1 - cs), 12, 10);
      pop();
    }
    if (Sensors.m.blow > 0.22 && Math.random() < 0.5) FX.hearts(random(-20, 20), -150, 120, 1);
    FX.update(dt);
    FX.draw();
  },
  dispose() {
    this.offClap && this.offClap();
    this.bar && this.bar.remove();
  },
};
