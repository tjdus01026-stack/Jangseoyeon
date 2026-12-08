// =====================================================================
// roof — 옥상: 12월 24일 밤, 산타가 미니 뚜뚜의 생일 케이크를 훔쳐 감
//   언니들: 🔥 후후 보스전 (산타 수염에 붙은 불을 불어서 키움, 산타가 찬바람으로 반격)
//          → 녹화된 '후후'가 뚜뚜한테는 뽀뽀로 감
//   뚜뚜  : 👏 박수로 응원 (언니들 불에 힘 보태기) → 언니들한테는 물개 박수로 감
//   산타 체력 0 → 「뚜뚜의 날」: 산타 활활 → 케이크 되찾기 → 미니 뚜뚜 최종 진화
//                 → 1년 동안 뚜뚜한테 간 '사랑 버전' 영상 상영회 (언니들도 이날 처음 봄)
// =====================================================================

Game.register("roof", {
  orbit: true,
  enter() {
    this.me = Store.me;
    this.raid = Game.activeRaid() || Store.raids.find((r) => r.status === "burned" || r.status === "done");
    if (!this.raid) return Game.go("school", {}, true);
    this.state = "idle";
    this.fire = 0;
    this.fireShow = 0;
    this._fireStage = 0;
    this.gust = 0;
    // 화면 가장자리 주황 열기 (불이 셀수록 진해짐)
    this.heat = document.createElement("div");
    this.heat.className = "heatglow";
    document.body.appendChild(this.heat);
    this.burn = 0;
    this.t = 0;
    Cam.set([0, -260, 760], [0, -170, -150], 0.85);
    if (this.raid.status === "burned" || this.raid.status === "done") return this._finale();
    SND.playSong("boss");
    this._ui();
    this.off = Store.onChange(() => this._sync());
  },
  exit() {
    this.off && this.off();
    if (this.heat) this.heat.remove();
    this.heat = null;
    document.body.classList.remove("heatshake");
    this._stopShow();
  },
  _sync() {
    if (Game.name !== "roof") return;
    const r = Store.raid(this.raid.id);
    if (!r) return;
    this.raid = r;
    if (this.hpBar) this.hpBar.querySelector(".fill").style.width = Math.max(0, r.hp / r.maxHp) * 100 + "%";
    if (r.hp <= 0 && r.status === "alive" && this.state !== "round") { Store.updateRaid(r.id, { status: "burned" }); }
    if (r.status === "burned" && this.state === "idle") this._finale();
  },

  _ui() {
    UI.clear();
    UI.topBar();
    const top = UI.el("div", "raidtop", "");
    UI.el("h1", "title small pop", `SANTA, <span class="red">GO TO HELL!</span>`, top);
    this.hpBar = UI.el("div", "gauge", `<div class="bar"><div class="fill"></div></div>`, top);
    const dots = UI.el("div", "row", "", top);
    for (const id of this.raid.attackers || []) dots.innerHTML += `<span class="dot" style="background:${memberById(id).locker}"></span>`;
    this._sync();
    const row = UI.el("div", "row bottomrow", "");
    if (isMaknae(this.me.id)) {
      UI.button("👏 박수로 언니들 응원하기", () => this._round("clap"), "big pink pulse", row);
    } else {
      UI.button("🔥 후후 보스전", () => this._round("blow"), "big red pulse", row);
    }
    UI.button("단톡에 집합 부르기", () => Talk.send("raid"), "white small talkbtn", row);
    UI.button("🏫 교실로", () => Game.go("school", { from: "roof" }, true), "white small", row);
  },

  async _round(kind) {
    if (!Sensors.camOn) { const ok = await Game.ensureCamera(); if (!ok) return; }
    UI.clear();
    UI.topBar();
    this.hpBar = UI.el("div", "gauge raidhp passthru", `<div class="bar"><div class="fill"></div></div>`);
    this._sync();
    this.kind = kind;
    this.state = "ready";
    this.dmg = 0;
    UI.showPip(true, false);
    UI.ringCountdown(3, () => {
      this.state = "round";
      this.t = 0;
      this.rec = Recorder.supported ? Recorder.start() : null;
      this.blowing = false;
      this.gustNext = 2.5;
      Sensors.on("swear", (d) => Recorder.mark("swear", {}, d.at));
      if (kind === "clap") Sensors.on("clap", (d) => {
        if (this.state !== "round") return;
        Recorder.mark("clap", { x: d.x, y: d.y, hit: 1 });
        this.dmg += CONFIG.raid.clapDamage;
        SND.sparkle();
        FX.spark([0, -140, 300], [0, -330, -200], 0.9);
      });
      this.timeBar = UI.el("div", "gtime passthru", "<i></i>");
    });
  },

  async _endRound() {
    this.state = "sending";
    const res = this.rec ? await this.rec.stop() : null;
    Recorder.session = null;
    const dmg = Math.round(this.dmg);
    await Store.damageRaid(this.raid.id, dmg, this.me.id);
    const r = Store.raid(this.raid.id) || (await Store._get("raids", this.raid.id));
    // 영상 보내기: 언니 → 뚜뚜 / 뚜뚜 → 언니 셋 모두
    const clip = res && res.blob ? { data: await blobToDataURL(res.blob), events: res.events, track: res.track, duration: res.duration, game: "santa", motion: this.kind } : null;
    const tos = isMaknae(this.me.id) ? CONFIG.members.filter((m) => !isMaknae(m.id)).map((m) => m.id) : [CONFIG.center];
    let clipId = null;
    for (const to of tos) {
      const v = await Store.sendVideo({ from: this.me.id, to, game: "santa", motion: this.kind, result: "win", clipId }, clipId ? null : clip);
      clipId = v.clipId || null;
    }
    await Store.addCoins(this.me.id, 30);
    UI.coinFly(30);
    if (r && r.hp <= 0) {
      await Store.updateRaid(this.raid.id, { status: "burned" });
      this.raid = Store.raid(this.raid.id);
      return this._finale();
    }
    this.state = "idle";
    UI.toast(`🔥 -${dmg}`);
    SND.playSong("boss");
    this._ui();
  },

  // ------------------------------------------------------------
  // 「뚜뚜의 날」
  async _finale() {
    this.state = "finale";
    this.ft = millis();
    UI.clear();
    SND.stopSong();
    SND.whoosh();
    // 미니 뚜뚜 최종 진화
    const sj = Store.pet(CONFIG.center);
    if (sj.stage < CONFIG.stages.length - 1 || !(sj.deco || []).includes("crown"))
      await Store.carePet(CONFIG.center, { hunger: 100, clean: 100, deco: "crown", level: CONFIG.stages.length - 1 }, 0, null, "birthday");
    setTimeout(() => {
      if (Game.name !== "roof") return;
      SND.fanfare();
      SND.playSong("carol");
      UI.el("h1", "title pop finaletitle", `12월 25일<br>「<span class="pink">뚜뚜의 날</span>」`);
      setTimeout(() => this._show(), 2600);
    }, 3200);
  },
  // 상영회: 1년 동안 뚜뚜한테 간 사랑 버전 영상을 전부
  async _show() {
    if (Game.name !== "roof") return;
    const vids = Store.inbox(CONFIG.center).filter((v) => !isMaknae(v.from) && v.clipId).reverse();
    this.queue = vids;
    this.qi = 0;
    const row = UI.el("div", "row bottomrow", "");
    UI.button("⏭", () => this._next(), "icon white", row);
    UI.button("🏫 교실로", () => Game.go("school", { from: "roof" }, true), "white small", row);
    await Store.updateRaid(this.raid.id, { status: "done" });
    this._next(true);
  },
  async _next(first) {
    this._stopShow();
    if (!this.queue || !this.queue.length) return;
    if (!first) this.qi = (this.qi + 1) % this.queue.length;
    const v = this.queue[this.qi];
    const clip = await Store.getClip(v.clipId);
    this.show = new VPlayer(clip, { theme: "love", fromId: v.from, toId: v.to, w: 640, h: 480, audible: true });
    this.showFrom = v.from;
    SND.stopSong();
  },
  _stopShow() {
    if (this.show) this.show.dispose();
    this.show = null;
  },

  // ------------------------------------------------------------
  // 🔥 산타를 감싸는 로우폴리 불길: 세게 불수록 혀가 많아지고 높이 치솟음
  //   단계(0.35 / 0.65 / 0.9)를 넘을 때마다 화르륵! (번쩍 + 흔들 + 불똥 폭발)
  _flames(level, t, dt) {
    this.fireShow = lerp(this.fireShow || 0, level, level > (this.fireShow || 0) ? 0.18 : 0.06);
    const L = this.fireShow;
    // 단계 돌파 연출
    const stage = L > 0.9 ? 3 : L > 0.65 ? 2 : L > 0.35 ? 1 : 0;
    if (stage > this._fireStage) {
      const k = stage / 3;
      SND.roar(k);
      UI.flashScreen(`rgba(255,${140 - stage * 30},40,${0.25 + k * 0.3})`);
      UI.shake();
      document.body.classList.remove("heatshake"); void document.body.offsetWidth; document.body.classList.add("heatshake");
      for (let i = 0; i < 26 + stage * 14; i++) {
        const a = random(TAU), sp = random(160, 360) * (0.6 + k);
        FX.add({ k: "fire", x: random(-60, 60), y: -200 - random(80), z: -190 + random(-30, 30), vx: Math.cos(a) * sp, vy: -random(200, 520) * (0.6 + k), vz: Math.sin(a) * sp * 0.5, life: 1.2, max: 1.2, s: random(10, 22), r: random(TAU) });
      }
    }
    // 내려갈 땐 조금 더 떨어져야 단계가 내려감 (경계에서 화르륵이 반복되지 않게)
    const down = L > 0.8 ? 3 : L > 0.55 ? 2 : L > 0.25 ? 1 : 0;
    this._fireStage = Math.max(stage, Math.min(this._fireStage, down));
    if (this.heat) {
      this.heat.style.opacity = Math.min(0.85, L * 0.95);
      this.heat.style.setProperty("--pulse", (0.92 + Math.sin(t * 9) * 0.05 * L).toFixed(3));
    }
    if (L < 0.02) return;
    // 기본 불꽃 입자 + 불똥 + 연기
    FX.fire(0, -200, -190, L, 80 + L * 90, dt);
    if (Math.random() < L * 0.9) FX.add({ k: "fire", x: random(-90, 90), y: -120 - random(200) * L, z: -190 + random(-40, 40), vx: random(-60, 60), vy: -random(240, 480), vz: random(-30, 30), life: 0.9, max: 0.9, s: random(4, 8), r: random(TAU) });
    // 세게 불고 있으면 불길이 바람 반대쪽(산타 뒤)으로 휘어짐
    const lean = -Math.min(1.2, Sensors.m.blow || 0) * 0.28;
    push();
    translate(0, 0, -200);
    noLights();
    const n = Math.floor(6 + L * 16);
    // 산타를 빙 둘러 감싸도록: 바깥(빨강)은 크게 뒤·옆, 안쪽(노랑·하양)은 산타 앞쪽 발밑에서
    const layers = [
      { col: [235, 40, 24], r: 165, h: 560, w: 36, zf: 0.55, dz: -10 },  // 바깥 빨강
      { col: [255, 110, 26], r: 135, h: 450, w: 30, zf: 0.6, dz: 25 },   // 주황
      { col: [255, 196, 50], r: 100, h: 320, w: 24, zf: 0.6, dz: 60 },   // 노랑
      { col: [255, 246, 190], r: 62, h: 190, w: 17, zf: 0.6, dz: 85 },   // 하얀 속불
    ];
    layers.forEach((ly, li) => {
      const cnt = Math.max(2, Math.floor(n * (1 - li * 0.18)));
      for (let i = 0; i < cnt; i++) {
        const seed = i * 7.31 + li * 31.7;
        const a = (i / cnt) * TAU + li * 0.6 + Math.sin(t * 0.7 + seed) * 0.2;
        const rr = ly.r * (0.7 + 0.3 * ((i * 37 + li * 13) % 10) / 10) * (0.75 + L * 0.45);
        const flick = 0.7 + 0.45 * noise(seed, t * 3.2) + 0.15 * Math.sin(t * 14 + seed);
        const h = ly.h * flick * (0.25 + L * 0.95);
        this._tongue(Math.cos(a) * rr, Math.sin(a) * rr * ly.zf + ly.dz, h, ly.w * (0.75 + L * 0.5), t * 6 + seed, lean, ly.col);
      }
    });
    pop();
  },
  // 불꽃 혀 하나: 5각 밑면 → 가운데 → 휘청이는 뾰족 끝 (면이 평평한 로우폴리)
  _tongue(x, z, h, w, ph, lean, col) {
    const sw = Math.sin(ph) * w * 0.6, sw2 = Math.sin(ph * 1.7 + 1) * w * 0.4;
    // 바깥쪽으로 살짝 벌어지며 치솟음 + 바람(lean) 맞으면 뒤로 휨
    const ox = x * 0.12, oz = z * 0.08;
    const mid = [x + ox * 0.5 + sw2, -h * 0.45, z + oz * 0.5 + lean * h * 0.35];
    const tip = [x + ox + sw, -h, z + oz + lean * h * 0.9 + Math.cos(ph) * w * 0.3];
    const base = [], ring = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + ph * 0.05;
      base.push([x + Math.cos(a) * w, -10, z + Math.sin(a) * w]);
      ring.push([mid[0] + Math.cos(a + 0.6) * w * 0.7, mid[1], mid[2] + Math.sin(a + 0.6) * w * 0.7]);
    }
    beginShape(TRIANGLES);
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5, k = 0.82 + (i % 3) * 0.09; // 면마다 밝기 다르게
      fill(col[0] * k, col[1] * k, col[2] * k);
      vertex(...base[i]); vertex(...base[j]); vertex(...ring[i]);
      vertex(...base[j]); vertex(...ring[j]); vertex(...ring[i]);
      fill(Math.min(255, col[0] * (k + 0.12)), Math.min(255, col[1] * (k + 0.12)), Math.min(255, col[2] * (k + 0.12)));
      vertex(...ring[i]); vertex(...ring[j]); vertex(...tip);
    }
    endShape();
  },

  // ------------------------------------------------------------
  draw(dt) {
    const t = millis() / 1000;
    setLights("night");
    // 불빛이 커질수록 밤하늘이 주황빛으로 물듦
    const fglow = this.fireShow || 0;
    background(lerpColor(color("#141a36"), color("#5a2412"), Math.min(1, fglow * 0.9)));
    if (fglow > 0.02) pointLight(255 * fglow, 130 * fglow, 40 * fglow, 0, -260, -80);
    const R = this.raid || {};
    const fin = this.state === "finale";
    const fk = fin ? (millis() - this.ft) / 1000 : 0;

    // 라운드 진행
    if (this.state === "round") {
      this.t += dt;
      const secs = 15;
      if (this.timeBar) this.timeBar.firstChild.style.width = Math.max(0, 1 - this.t / secs) * 100 + "%";
      if (this.kind === "blow") {
        const b = Sensors.m.blow;
        const on = b > 0.22;
        if (on && !this.blowing) { this.blowing = true; Recorder.mark("blowStart"); }
        if (!on && this.blowing && b < 0.12) { this.blowing = false; Recorder.mark("blowEnd"); }
        // 산타 반격: 찬바람
        this.gustNext -= dt;
        if (this.gustNext <= 0 && !this.gust) { this.gust = 1.4; SND.whoosh(); }
        if (this.gust) {
          this.gust = Math.max(0, this.gust - dt);
          if (b < 0.8) this.fire = Math.max(0, this.fire - dt * 0.9);
          if (!this.gust) this.gustNext = random(2.2, 3.4);
          FX.snow(0, 300, 600, 6);
        }
        this.fire = constrain(this.fire + (Math.min(b, 1.2) * 0.9 - 0.25) * dt, 0, 1);
        this.dmg += CONFIG.raid.blowDps * this.fire * dt;
        SND.setFire(this.fire);
      } else {
        this.fire = constrain(this.fire + dt * 0.1, 0, 0.6);
      }
      if (this.t >= secs) { SND.setFire(0); this._endRound(); }
    }

    let tgt = [0, -170, -150];
    let eye = Cam.orbit(tgt, 920, 0, -0.08);
    if (fin && fk > 3.2) { tgt = [0, -260, -250]; eye = Cam.orbit(tgt, 1150, 0, -0.12); }
    Cam.ease(eye, tgt, 0.04);
    Cam.apply();
    drawRoof();
    FX.snow(0, 0, 1400, 2);

    // 산타 + 케이크
    const burned = fin || R.status === "burned" || R.status === "done";
    const hpK = R.maxHp ? constrain(R.hp / R.maxHp, 0, 1) : 1;
    const santaGone = fin && fk > 2.6;
    if (!santaGone) {
      push();
      translate(0, fin ? -fk * 120 : 0, -200);
      if (fin) rotateY(fk * 6);
      scale(2.1);
      drawSanta({ t, burn: burned ? Math.min(1, fk) : 1 - hpK, hurt: this.state === "round" && this.fire > 0.5 ? 0.3 : 0 });
      // 훔친 케이크
      if (!fin) { push(); translate(52, -95, 20); drawItem("cake", 0.6); pop(); }
      pop();
      const fl = fin && fk > 1.2 ? 0 : fin ? 1 : Math.max(this.fire, (1 - hpK) * 0.5);
      this._flames(fl, t, dt);
    }
    // 미니 뚜뚜: 울다가 → 케이크 받고 → 왕관 진화
    const sj = memberById(CONFIG.center);
    const pet = Store.pet(CONFIG.center);
    push();
    translate(fin ? 0 : -190, 0, fin ? -60 : 40);
    if (fin && fk > 2.8) { const k = fk - 2.8; drawShadow(30); drawKid(sj, { t, mood: "happy", hop: Math.abs(Math.sin(k * 5)) * 20, armsUp: true, crown: k > 0.6, blush: 1, scale: CONFIG.stages[pet.stage].scale * (1 + Math.min(1, k) * 0.3) }); }
    else drawKid(sj, { t, mood: burned ? "happy" : "cry", scale: CONFIG.stages[pet.stage].scale });
    if (fin && fk > 2.8) { push(); translate(0, -230, 0); drawItem("cake", 0.8); pop(); }
    pop();
    if (fin && fk > 2.8 && Math.random() < 0.15) FX.burst(random(-400, 400), -400, random(-300, 0), "confetti", 30, 260);
    // 언니들
    const unnis = CONFIG.members.filter((m) => !isMaknae(m.id));
    unnis.forEach((m, i) => {
      push();
      translate(80 + i * 130, 0, 120 + (i % 2) * 40);
      rotateY(-0.5);
      const blowingMe = this.state === "round" && this.kind === "blow" && m.id === this.me.id && Sensors.m.blow > 0.22;
      drawKid(m, { t, pucker: blowingMe ? 1.4 : 0, mood: fin && fk > 3 ? "happy" : undefined, blush: fin && fk > 4 ? 0.8 : 0 });
      pop();
    });
    // 상영회 화면 (물탱크 위 전광판)
    if (this.show) {
      this.show.update();
      push();
      translate(360, -330, -250);
      drawBillboard(this.show.pg, 320, 240, { post: 0, frame: "#ff6f9a" });
      pop();
      if (this.show.ended && !this._advancing) { this._advancing = true; setTimeout(() => { this._advancing = false; this._next(); }, 1200); }
    }
    FX.update(dt);
    FX.draw();
  },
});
