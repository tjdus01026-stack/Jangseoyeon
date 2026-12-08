// =====================================================================
// intro — 제목 · 나는 누구? · 카메라·마이크 켜기 · 입 모양 맞추기
// =====================================================================

Game.register("intro", {
  enter(p = {}) {
    this.t0 = millis();
    this.mode = p.calib ? "calib" : "pick";
    SND.playSong("school");
    Cam.set([0, -195, 640], [0, -183, 0], 0.8);
    if (this.mode === "calib") return this._calib();
    this._pick();
  },

  _pick() {
    UI.clear();
    const box = UI.el("div", "intro passthru-bg", "");
    UI.el("h1", "title pop", `뚜와빠까 <span class="pink">키우기</span>`, box);
    UI.el("p", "guide", "너는 누구야?", box);
    const row = UI.el("div", "members", "", box);
    this.sel = Store.settings.me;
    const cards = CONFIG.members.map((m) => {
      const c = UI.el("div", "member" + (this.sel === m.id ? " on" : ""), `${Portraits.img(m, "sw")}${m.name}`, row);
      c.onclick = () => {
        SND.init(); SND.pop();
        this.sel = m.id;
        cards.forEach((x) => x.classList.remove("on"));
        c.classList.add("on");
        go.disabled = false;
        go2.disabled = false;
      };
      return c;
    });
    const btns = UI.el("div", "row", "", box);
    const go = UI.button("📷🎤 카메라·마이크 켜고 시작", async () => {
      Store.setMe(this.sel);
      const ok = await Game.ensureCamera();
      if (ok) this._calib();
    }, "big pink pulse", btns);
    const go2 = UI.button("⌨️ 카메라 없이 둘러보기", () => {
      Store.setMe(this.sel);
      Game.go("school", {}, true);
    }, "white small", btns);
    go.disabled = go2.disabled = !this.sel;
  },

  _calib() {
    this.mode = "calib";
    UI.clear();
    UI.showPip(true, true);
    const p = UI.panel(`<h2>😐</h2><p>정면 보고 가만히</p>`, "bottom");
    const start = () => {
      UI.ringCountdown(2, () => {});
      Sensors.calibrate(2, () => {
        UI.showPip(true, false);
        Game.go("school", { bell: true }, true);
      });
    };
    // 얼굴 모델이 늦게 뜨면 조금 기다렸다가, 끝까지 안 되면 그냥 시작
    const wait = (n) => {
      if (Sensors.m.hasFace || n > 50) return start();
      setTimeout(() => wait(n + 1), 120);
    };
    wait(0);
  },

  draw() {
    setLights("day");
    background("#9ad7ff");
    Cam.ease([0, -195, 640], [0, -183, 0], 0.05); // 아이들이 화면 아래쪽에 서게
    Cam.apply();
    const t = millis() / 1000;
    push();
    translate(0, 0, -250);
    drawClassroom({ phase: "day" });
    pop();
    CONFIG.members.forEach((m, i) => {
      push();
      translate(-210 + i * 140, 0, 80);
      rotateY(Math.sin(t * 0.8 + i) * 0.25);
      const on = this.sel === m.id;
      drawKid(m, { hop: on ? Math.abs(Math.sin(t * 6)) * 16 : 0, wave: on, mood: on && m.role === "maknae" ? "happy" : undefined, blush: on ? 0.6 : 0 });
      pop();
    });
  },
});
