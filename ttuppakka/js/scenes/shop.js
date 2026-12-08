// =====================================================================
// shop — 매점: 내 캐릭터가 문으로 들어와 계산대까지 총총총 → 코인으로 물건 사기
// =====================================================================

Game.register("shop", {
  orbit: true,
  enter() {
    this.me = Store.me;
    SND.playSong("shop");
    this.pos = [0, 380];
    this.target = [0, -80];
    this.dir = PI;
    this.v = 0;
    this.leaving = false;
    this.bought = [];
    Cam.set([0, -230, 640], [0, -40, -80], 0.82);
    UI.clear();
    UI.topBar();
    UI.showPip(false);
    this.wave = millis();
    setTimeout(() => this._ui(), 900);
  },

  _ui() {
    if (Game.name !== "shop") return;
    const box = UI.el("div", "shopbox", "");
    // 칸 나누기: 밥 · 청결 · 마음 · 꾸미기 · 장난(언니만)
    const cats = [["food", "밥"], ["clean", "청결"], ["heart", "마음"], ["deco", "꾸미기"], ["prank", "장난"]].filter(([c]) => c !== "prank" || !isMaknae(this.me.id));
    const tabs = UI.el("div", "shoptabs", "", box);
    const grid = UI.el("div", "shopgrid", "", box);
    const show = (cat) => {
      this.cat = cat;
      tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.c === cat));
      grid.querySelectorAll(".sitem").forEach((b) => (b.style.display = b.dataset.c === cat ? "" : "none"));
    };
    for (const [c, nm] of cats) { const b = UI.el("button", "stab", nm, tabs); b.dataset.c = c; b.onclick = () => { SND.click && SND.click(); show(c); }; }
    for (const it of CONFIG.items.filter((x) => !x.prank || !isMaknae(this.me.id))) {
      const eff = it.prank ? "🧨 언니끼리 장난" : it.eff ? Object.entries(it.eff).map(([k, v]) => `${{ hunger: "밥", clean: "청결", heart: "하트" }[k]} +${v}`).join(" ") : "꾸미기";
      const c = UI.el("button", "sitem", `<span class="tx"><b>${it.name}</b><span class="eff">${eff}</span></span><span class="pr">🪙${it.price}</span>`, grid);
      c.dataset.c = it.cat || "food";
      c.onclick = async () => {
        SND.init();
        if (!(await Store.buy(this.me.id, it))) {
          SND.annoyed();
          c.classList.add("no");
          setTimeout(() => c.classList.remove("no"), 400);
          UI.toast("🪙 코인이 모자라 → 🎮 친구랑 놀아서 벌기");
          return;
        }
        SND.coin();
        this.bought.push({ id: it.id, t0: millis() });
        this.wave = millis();
        UI._coinEl && UI._coinEl.upd();
      };
    }
    show(this.cat || "food");
    const row = UI.el("div", "row", "", box);
    UI.button("🏫 교실로", () => this._leave(), "white", row);
  },

  _leave() {
    if (this.leaving) return;
    this.leaving = true;
    this.target = [0, 420];
    this.onArrive = () => { UI.showPip(Sensors.camOn); Game.go("school", { from: "shop" }, true); };
  },

  draw(dt) {
    setLights("store");
    background("#fff1d6");
    const t = millis() / 1000;
    const [tx, tz] = this.target;
    const dx = tx - this.pos[0], dz = tz - this.pos[1];
    const d = Math.hypot(dx, dz);
    const walking = d > 2;
    if (walking) {
      this.v = lerp(this.v || 0, Math.min(300, 60 + d * 3), 0.1);
      const sp = this.v * dt;
      this.dir = lerpAngle(this.dir, Math.atan2(dx, dz), 0.2);
      if (d < sp) this.pos = [tx, tz];
      else { this.pos[0] += (dx / d) * sp; this.pos[1] += (dz / d) * sp; }
      if (t - (this._ls || 0) > 0.16) { this._ls = t; SND.step(Math.floor(t * 6)); }
    } else if (this.onArrive) {
      const f = this.onArrive;
      this.onArrive = null;
      f();
    } else { this.v = 0; this.dir = lerpAngle(this.dir, 0, 0.1); }

    const tg = [this.pos[0] * 0.2, -40, -80];
    Cam.ease(Cam.orbit(tg, 720), tg, 0.06);
    Cam.apply();
    drawShop({ wave: millis() - this.wave < 1600 });

    // 나
    push();
    translate(this.pos[0], 0, this.pos[1]);
    drawShadow(30);
    rotateY(this.dir);
    const pet = Store.pet(this.me.id);
    drawKid(this.me, { walk: walking, bob: walking, scale: CONFIG.stages[pet.stage].scale, deco: pet.deco, mood: this.bought.length ? "happy" : undefined, armR: !walking && this.bought.length ? "hold" : undefined });
    pop();

    // 산 물건: 계산대에 톡 → 나한테 쏙
    for (const b of this.bought) {
      const k = (millis() - b.t0) / 1000;
      if (k > 1.4) continue;
      const a = Math.min(1, k / 0.5), f = smoothstep(0.7, 1.4, k);
      push();
      translate(lerp(0, this.pos[0], f), lerp(-160 - Math.sin(a * PI) * 40, -130, f), lerp(-160, this.pos[1], f));
      rotateY(k * 4);
      scale(1.4 * (1 - f * 0.7));
      drawItem(b.id);
      pop();
    }
    this.bought = this.bought.filter((b) => millis() - b.t0 < 1500);
    FX.update(dt);
    FX.draw();
  },
});
