// =====================================================================
// play — 미니 게임 한 판 (공통 틀)
//   준비 카드 → 3초 링 → 게임 (녹화) → 결과 + 코인 → 친구한테 영상 보내기
//   게임 도중: 구경하던 친구 캐릭터가 화면으로 달려듦 (기습, 가끔)
// =====================================================================

Game.register("play", {
  enter(p) {
    this.me = Store.me;
    this.g = gameById(p.game);
    this.target = memberById(p.target);
    this.mod = GAMES[p.game];
    this.state = "intro";
    this.t = 0;
    this.lives = 3;
    this.ambush = null;
    this.from = { board: "board", mosquito: "window", ramen: "shop", chalk: null, soothe: null }[p.game];
    SND.playSong("school");
    this.mod.setup(this);
    this._intro();
  },
  exit() {
    if (this.preview) this.preview.dispose();
    this.preview = null;
    if (this.mod && this.mod.dispose) this.mod.dispose(this);
    SND.stopLoops();
  },

  _intro() {
    UI.clear();
    UI.topBar();
    const g = this.g, m = this.target;
    const p = UI.panel(`<div class="gi big">${g.icon}</div><h2>${g.name}</h2><p class="how">${g.how}</p><p class="rule">⚠️ ${g.rule}</p><p class="sub">${m.name} 자리에서 · 이기면 🪙 ${g.win} · 이 한 판이 녹화돼서 ${m.name}한테 가</p>`, "gamecard");
    const row = UI.el("div", "row", "", p);
    if (!Sensors.camOn) UI.button("📷 카메라 켜기", async () => { if (await Game.ensureCamera()) this._intro(); }, "pink", row);
    UI.button("▶ 시작", () => { p.remove(); this._countdown(); }, "big pink pulse", row);
    UI.button("🏫 그만", () => Game.go("school", { from: this.from }, true), "white small", row);
    if (!Sensors.camOn) UI.el("p", "sub", "카메라 없으면 키보드로: " + (g.id === "soothe" ? "마우스 드래그 · 스페이스 · C 키" : { wipe: "마우스 드래그", blow: "스페이스 누르기", clap: "C 키", tilt: "← → 키" }[g.motion]), p);
  },

  _countdown() {
    UI.showPip(Sensors.camOn, false);
    this.hud = UI.el("div", "ghud passthru", "");
    this.mod.hud && this.mod.hud(this);
    // 소리로 하는 게임: 마이크 세기 막대 (지금 얼마나 세게 부는지 / 박수가 잡혔는지 바로 보이게)
    const mo = this.g.motion;
    if (mo === "blow" || mo === "clap") {
      this.mic = UI.el("div", "micmeter passthru " + mo, `<span>🎤</span><div class="bar"><i></i>${mo === "blow" ? `<b class="ok"></b><b class="hard"></b>` : `<b class="line"></b>`}</div>`);
      this.micI = this.mic.querySelector("i");
    }
    this.state = "ready";
    UI.ringCountdown(3, () => this._start());
  },

  _start() {
    this.state = "play";
    this.t = 0;
    // 소리로 하는 게임은 배경음악 없이 (스피커 소리가 마이크로 들어가 박수/후후로 잘못 잡히지 않게)
    if (this.g.motion === "blow" || this.g.motion === "clap") SND.stopSong();
    else SND.playSong("tense");
    this.rec = Recorder.supported ? Recorder.start() : null;
    if (!this.rec) Recorder.session = null;
    this.ambushAt = this.g.id !== "soothe" && Math.random() < CONFIG.ambushChance ? this.g.secs * random(0.3, 0.7) : -1;
    Sensors.on("swear", (d) => Recorder.mark("swear", {}, d.at));
    Sensors.on("tilt", (d) => Recorder.mark("tilt", { dir: d.dir }));
    this.timeBar = UI.el("div", "gtime passthru", `<i></i>`);
    this.mod.start(this);
  },

  mark(type, data) {
    Recorder.mark(type, data);
  },
  hit() {
    this.lives--;
    UI.shake();
    UI.flashScreen("rgba(255,60,60,.35)");
    this._lifeHud();
    if (this.lives <= 0) this.end(false);
  },
  _lifeHud() {
    if (!this.lifeEl) this.lifeEl = UI.el("div", "lives passthru", "");
    this.lifeEl.innerHTML = [0, 1, 2].map((i) => (i < this.lives ? "❤️" : "🖤")).join("");
  },

  async end(win) {
    if (this.state !== "play") return;
    this.state = "result";
    this.win = win;
    Recorder.mark(win ? "win" : "fail");
    SND.stopSong();
    SND.stopLoops();
    win ? SND.win() : SND.lose();
    const res = this.rec ? await this.rec.stop() : null;
    Recorder.session = null;
    this.clipRaw = res;
    const coins = win ? this.g.win + Math.max(0, this.lives - 1) * 5 : this.g.lose;
    this.coins = coins;
    await Store.addCoins(this.me.id, coins);
    this._result();
  },

  _result() {
    UI.clear();
    UI.topBar();
    const m = this.target;
    const p = UI.panel(`<div class="gi big">${this.win ? "🌟" : "💦"}</div><h2>${this.win ? "성공!" : "아깝다…"}</h2>`, "result");
    UI.coinFly(this.coins, window.innerWidth / 2, window.innerHeight / 2 - 120);
    UI.el("div", "earn", `🪙 +${this.coins}`, p);
    if (this.clipRaw && this.clipRaw.blob) {
      this.preview = new VPlayer({ blob: this.clipRaw.blob, events: this.clipRaw.events, track: this.clipRaw.track, game: this.g.id }, { theme: "raw", fromId: this.me.id, toId: m.id, w: 320, h: 240, audible: false, loop: true });
      this.preview.el.loop = true;
      const fig = UI.el("figure", "mine", "", p);
      fig.appendChild(this.preview.pg.elt);
      this.preview.pg.elt.style.display = "block";
      UI.el("figcaption", "sub", `내 화면 (원본) → ${m.name}한테 가면 ${m.name} 버전으로 바뀌어 보여 🤫`, fig);
    }
    const row = UI.el("div", "row", "", p);
    const send = async (withVideo) => {
      row.querySelectorAll("button").forEach((b) => (b.disabled = true));
      let clip = null;
      if (withVideo && this.clipRaw && this.clipRaw.blob) {
        clip = { data: await blobToDataURL(this.clipRaw.blob), events: this.clipRaw.events, track: this.clipRaw.track, duration: this.clipRaw.duration, game: this.g.id };
      }
      await Store.sendVideo({ from: this.me.id, to: m.id, game: this.g.id, motion: this.g.motion, result: this.win ? "win" : "lose" }, clip);
      // 💗 같이 놀면 그 캐릭터의 '내 칸'이 참 (선물로는 못 채우는 만큼)
      const soothe = this.g.id === "soothe";
      const add = soothe ? (this.win ? CONFIG.heart.soothe : CONFIG.heart.lose) : this.win ? CONFIG.heart.win : CONFIG.heart.lose;
      const r = await Store.carePet(m.id, { heart: add }, CONFIG.playXp, this.me.id, soothe ? "soothe" : "play");
      if (soothe && this.win) await Store.patchPet(m.id, { sulk: null });
      SND.sparkle();
      UI.toast(soothe && this.win ? `🌤️ 뚜뚜 기분 풀림 · 💗 +${add}` : `💌 ${m.name} 사물함에 쏙 · 💗 내 칸 +${add}${r.leveled ? " · ✨ 변신!" : ""}`, 2600);
      if (!soothe) Talk.queued = { kind: "video", o: { to: m.id, game: this.g.name }, line: `${m.name}한테 영상 왔다고 카톡으로도 말해 줄까?` };
      setTimeout(() => Game.go("school", { from: this.from }, true), 700);
    };
    UI.button(`💌 ${m.name}한테 보내기`, () => send(true), "big pink", row);
    if (this.clipRaw && this.clipRaw.blob) UI.button("🙈 영상 빼고 보내기", () => send(false), "white small", row);
    if (this.g.id !== "soothe" || !this.win) UI.button("↺ 한 판 더", () => Game.go("play", { game: this.g.id, target: m.id }), "white small", row);
  },

  // ------------------------------------------------------------
  draw(dt) {
    let gdt = dt;
    if (this.state === "play") {
      // 기습!
      if (this.ambushAt > 0 && this.t >= this.ambushAt && !this.ambush) {
        this.ambush = { t0: millis() };
        this.ambushAt = -1;
        Recorder.mark("ambush");
        if (isMaknae(this.target.id)) { SND.kiss(); setTimeout(() => SND.kiss(), 180); }
        else { SND.scream(); }
        UI.shake();
      }
      const inAmbush = this.ambush && millis() - this.ambush.t0 < 1300;
      if (inAmbush) gdt = 0;
      else {
        this.t += dt * (this.slow || 1);
        gdt = dt * (this.slow || 1);
      }
      if (this.timeBar) this.timeBar.firstChild.style.width = Math.max(0, 1 - this.t / this.g.secs) * 100 + "%";
      this.mod.update(gdt, this);
      if (this.state === "play" && this.t >= this.g.secs) this.mod.timeout(this);
    }
    this.mod.draw(gdt, this);
    if (this.mic) {
      const S = CONFIG.sensor;
      if (this.g.motion === "blow") this.micI.style.width = Math.min(1, Sensors.m.blow / 1.6) * 100 + "%";
      else this.micI.style.width = Math.min(1, (Sensors.m.peak || 0) / (Math.max(S.clapPeak, (Sensors.noisePeak || 0) * 5) * 1.6)) * 100 + "%";
      this.mic.classList.toggle("hot", this.g.motion === "blow" ? Sensors.m.blow > S.blowTooHard : millis() - Sensors._lastClap < 250);
      // 마이크가 꺼져 있거나 소리가 하나도 안 들어오면 알려줌
      if (this.state === "play" && (!Sensors.micOn || Sensors.micSilent) && !this._micWarned && this.t > 2) {
        this._micWarned = true;
        UI.toast(!Sensors.micOn ? "🎤 마이크가 꺼져 있어 → 오른쪽 아래 '마이크' 칩을 눌러 봐" : "🎤 소리가 안 들어와 → 오른쪽 아래 '마이크' 칩을 눌러 봐", 4200);
        Sensors._wakeAudio();
      }
    }
    if (this.ambush && millis() - this.ambush.t0 < 1300) this._drawAmbush();
    if (this.preview) this.preview.update();
  },

  // 친구 캐릭터가 화면으로 확 달려듦
  _drawAmbush() {
    const k = (millis() - this.ambush.t0) / 1300;
    const [ex, ey, ez] = Cam.eye, [tx, ty, tz] = Cam.target;
    let dx = tx - ex, dy = ty - ey, dz = tz - ez;
    const l = Math.hypot(dx, dy, dz);
    dx /= l; dy /= l; dz /= l;
    const d = lerp(700, 95, smoothstep(0, 0.45, k)) + (k > 0.85 ? (k - 0.85) * 3000 : 0);
    const m = this.target;
    push();
    translate(ex + dx * d, ey + dy * d + 110, ez + dz * d);
    rotateY(Math.atan2(-dx, -dz));
    rotateZ(Math.sin(k * 40) * 0.08);
    const maknae = isMaknae(m.id);
    drawKid(m, { t: millis() / 1000, pucker: maknae ? 1.7 : 0, blush: maknae ? 1 : 0, mood: maknae ? "happy" : "annoyed", armL: maknae ? "up" : "down", armR: maknae ? "up" : "middle", scale: 1.1 });
    pop();
    if (k > 0.4 && k < 0.45 && maknae) UI.flashScreen("rgba(255,120,170,.5)");
  },
});

// 각 게임이 쓰는 3D → 화면 좌표 도우미
function screenOf(x, y, z) {
  const p = Cam.project(x, y, z);
  return { x: p.x / window.innerWidth, y: p.y / window.innerHeight, px: p.x, py: p.y };
}
