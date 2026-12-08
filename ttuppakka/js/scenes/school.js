// =====================================================================
// school — 교실 (허브)
//   · 글씨 표지판 없이 공간으로: 앞문(컵라면·빵 간판, 노란 불빛) = 매점 / 뒷문(계단·달 간판) = 옥상 / 사물함
//   · 이름은 의자 등받이 이름표 · 마우스를 올리면 문이 살짝 열리고, 캐릭터는 폴짝
//   · 친구 캐릭터 클릭 → 게이지 / 가방에서 물건 주기 / 하트 채우기(게임) / 카톡으로 말 걸기
//   · 장소를 누르면 내 캐릭터가 총총총 걸어가서 화면 전환
//   · 마우스 휠: 내려다보는 각도 · 핀치(⌘/ctrl+휠): 확대
//   · 영상이 도착해 있으면 들어오자마자 편지 봉투가 뜸
//
//   🙋 손짓   : 내 하트 칸이 제일 빈 캐릭터는 나를 보고 손을 흔듦 (먼저 연락할 핑계)
//   😴 잠     : 주인이 앱을 안 켜 둔 캐릭터는 엎드려 잠 → 물건은 책상 위에 두고 감 → 주인이 켜면 확인
//   ✨ 같이 있음: 동시에 켜 있으면 불이 켜지고, 같이 박수 = 하이파이브 / 같이 갸웃 = 같이 갸웃
//   😤 삐짐   : 뚜뚜가 고개를 홱 돌리면 언니들 교실 창밖에 비 → 언니가 10초 달래기
//   🧨 장난   : 언니 자리에 물풍선·방귀 쿠션 설치 → 그 언니가 켜면 걸림 → 걸린 얼굴이 박제돼서 옴
// =====================================================================

const LANES = { shop: -150, board: -150, locker: 100, window: 100, roof: 340 };
const SIDE = 385; // 캐릭터들 자리 바깥쪽 통로 (책상·친구랑 안 부딪히게)

// ---------------------------------------------------------------
// 교실 길찾기: 바닥을 20칸짜리 격자로 나눠서, 책상·의자·교탁·사물함·친구를 피해 가는 길 찾기
// ---------------------------------------------------------------
const NAV = {
  C: 20, X0: -425, Z0: -370, NX: 43, NZ: 40,
  base: null,
  _build() {
    const g = new Uint8Array(this.NX * this.NZ);
    const rects = [[-100, -332, 20, -266], [-462, -105, -404, 150]]; // 교탁, 사물함
    for (const [dx, dz] of Object.values(SCHOOL.desks)) rects.push([dx - 66, dz - 47, dx + 66, dz + 80]); // 책상 + 의자
    for (let i = 0; i < this.NX; i++) for (let j = 0; j < this.NZ; j++) {
      const x = this.X0 + i * this.C, z = this.Z0 + j * this.C;
      for (const [a, b, c, d] of rects) if (x > a - 14 && x < c + 14 && z > b - 14 && z < d + 14) g[j * this.NX + i] = 1;
    }
    this.base = g;
  },
  cell(x, z) { return [Math.round((x - this.X0) / this.C), Math.round((z - this.Z0) / this.C)]; },
  free(x, z) {
    if (!this.base) this._build();
    if (x < -420 || x > 420 || z < -360 || z > 410) return false;
    const [i, j] = this.cell(x, z);
    return i >= 0 && j >= 0 && i < this.NX && j < this.NZ && !this.base[j * this.NX + i];
  },
  pt(i, j) { return [this.X0 + i * this.C, this.Z0 + j * this.C]; },
  // blockers: [[x, z, r]] 이번에 피할 사람들
  find(from, to, blockers = []) {
    if (!this.base) this._build();
    const NX = this.NX, NZ = this.NZ, grid = this.base.slice();
    for (const [bx, bz, r] of blockers) for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const [x, z] = this.pt(i, j);
      if (Math.hypot(x - bx, z - bz) < r) grid[j * NX + i] = 1;
    }
    const ok = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && !grid[j * NX + i];
    const near = ([i, j]) => { // 막힌 칸이면 가장 가까운 빈칸
      if (ok(i, j)) return [i, j];
      for (let r = 1; r < 12; r++) for (let a = -r; a <= r; a++) for (const [p, q] of [[i + a, j - r], [i + a, j + r], [i - r, j + a], [i + r, j + a]]) if (ok(p, q)) return [p, q];
      return [i, j];
    };
    const s = near(this.cell(...from)), e = near(this.cell(...to));
    const key = (i, j) => j * NX + i;
    const open = [[0, s[0], s[1]]], gs = new Map([[key(...s), 0]]), came = new Map();
    const H = (i, j) => { const dx = Math.abs(i - e[0]), dz = Math.abs(j - e[1]); return dx + dz - 0.59 * Math.min(dx, dz); };
    let found = false, guard = 0;
    while (open.length && guard++ < 6000) {
      open.sort((a, b) => a[0] - b[0]);
      const [, i, j] = open.shift();
      if (i === e[0] && j === e[1]) { found = true; break; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di, nj = j + dj;
        if (!ok(ni, nj) || (di && dj && (!ok(i + di, j) || !ok(i, j + dj)))) continue;
        const g2 = gs.get(key(i, j)) + (di && dj ? 1.41 : 1);
        if (g2 < (gs.get(key(ni, nj)) ?? 1e9)) { gs.set(key(ni, nj), g2); came.set(key(ni, nj), [i, j]); open.push([g2 + H(ni, nj), ni, nj]); }
      }
    }
    if (!found) return [to];
    let cells = [e];
    while (cells[0][0] !== s[0] || cells[0][1] !== s[1]) cells.unshift(came.get(key(...cells[0])));
    // 곧게 펴기: 보이는 데까지 한 번에
    const clear = (a, b) => {
      const [x0, z0] = this.pt(...a), [x1, z1] = this.pt(...b), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 6);
      for (let k = 0; k <= n; k++) { const c = this.cell(lerp(x0, x1, k / n), lerp(z0, z1, k / n)); if (!ok(...c)) return false; }
      return true;
    };
    const out = [];
    let cur = 0;
    while (cur < cells.length - 1) {
      let nxt = cells.length - 1;
      while (nxt > cur + 1 && !clear(cells[cur], cells[nxt])) nxt--;
      out.push(this.pt(...cells[nxt]));
      cur = nxt;
    }
    if (out.length) out[out.length - 1] = ok(...this.cell(...to)) ? to.slice() : out[out.length - 1];
    return out.length ? out : [to];
  },
};

Game.register("school", {
  orbit: true,

  enter(p = {}) {
    this.me = Store.me;
    if (!this.me) return Game.go("intro");
    SND.init();
    SND.playSong("school");
    if (p.bell) setTimeout(() => SND.bell(), 300);
    this.sel = null;
    this.hover = null;
    this.react = {};
    this.walk = null;
    this._nearKey = null;
    this.nearEl = null;
    const home = petSpot(this.me.id);
    if (p.from && SCHOOL.spot[p.from]) {
      const [sx, sz] = SCHOOL.spot[p.from];
      this.pos = [sx, sz];
      this.dir = 0;
      this._walkTo(home[0], home[1], LANES[p.from], null);
    } else {
      this.pos = home.slice();
      this.dir = 0;
    }
    const tgt = [0, -70, 30];
    Cam.set(Cam.orbit(tgt, 880), tgt, 0.82);
    if (Sensors.camOn) UI.showPip(true, false);
    this._ui();
    this.off = Store.onChange(() => this._refresh());
    this._lastStages = {};
    CONFIG.members.forEach((m) => (this._lastStages[m.id] = Store.pet(m.id).stage));
    // 클릭 · 마우스 올리기 (3D 공간 자체를 누름)
    this._down = (e) => { if (e.target.tagName === "CANVAS") this._dn = [e.clientX, e.clientY]; };
    this._up = (e) => {
      if (e.target.tagName !== "CANVAS" || !this._dn) return;
      if (window.multiTouch) { this._dn = null; return; } // 두 손가락 확대 중
      if (Math.hypot(e.clientX - this._dn[0], e.clientY - this._dn[1]) > (e.pointerType === "touch" ? 14 : 8)) return;
      this._dn = null;
      const h = this._pick(e.clientX, e.clientY);
      if (h) this._click(h);
      else {
        // 바닥을 누르면 그 자리로 총총
        const p = Cam.floorAt(e.clientX, e.clientY);
        if (this.sel) this._closePanel();
        if (p) this._walkFree(p);
      }
    };
    this._move = (e) => {
      if (e.target.tagName !== "CANVAS") { this.hover = null; return; }
      this.hover = this._pick(e.clientX, e.clientY);
      document.body.style.cursor = this.hover ? "pointer" : "";
    };
    window.addEventListener("pointerdown", this._down);
    window.addEventListener("pointerup", this._up);
    window.addEventListener("pointermove", this._move);
    Game.startBeat();
    this._bindBody();
    this._seenSync = {};
    CONFIG.members.forEach((m) => { const pl = Store.player(m.id); this._seenSync[m.id] = [pl.clapAt || 0, pl.tiltAt || 0]; });
    // 켜자마자: 장난에 걸렸나? → 자는 동안 두고 간 선물 → 편지 → 누가 날 찾나
    const myPet = Store.pet(this.me.id);
    if (myPet.trap) this._springTrap(myPet.trap);
    else this._arrivals();
  },
  _arrivals() {
    setTimeout(async () => {
      if (Game.name !== "school") return;
      await Talk.arrive(); // 카톡 링크로 들어왔으면 먼저 반기기 (닫을 때까지 기다림)
      if (Game.name !== "school") return;
      if (Talk.queued) { const q = Talk.queued; Talk.queued = null; Talk.offer(q.kind, q.o, q.line); }
      this._notesOpen = true;
      Game.checkNotes(() => {
        this._notesOpen = false;
        if (Game.name !== "school") return;
        if (this._newGifts().length) this._showGifts();
        else Game.checkMail();
      });
    }, 900);
    setTimeout(() => {
      if (Game.name !== "school") return;
      const who = CONFIG.members.filter((m) => m.id !== this.me.id && Store.calling(m.id) === this.me.id).map((m) => m.name);
      if (who.length) {
        UI.toast(`🙋 ${who.join(", ")}${who.length > 1 ? "가" : josa(who[0], "이가", "가")} 너 찾는 중`, 3200);
        SND.pop();
      }
      const sulk = Store.pet(CONFIG.center).sulk;
      if (sulk && !isMaknae(this.me.id)) setTimeout(() => UI.toast("☔ 뚜뚜 삐졌어… 창밖에 비 와", 3000), 1200);
    }, 2400);
  },

  // ------------------------------------------------------------
  // 몸으로: 교실에서도 박수 · 갸웃 · 고개 홱 (카메라 켜져 있을 때)
  _bindBody() {
    Sensors.on("clap", () => this._bodySync("clap"));
    Sensors.on("tilt", (d) => this._bodySync("tilt", d.dir));
    Sensors.on("turnAway", () => {
      if (!isMaknae(this.me.id) || Store.pet(this.me.id).sulk) return;
      this._sulk(true);
    });
  },
  _bodySync(kind, dir) {
    if (Game.name !== "school" || Game.viewer) return;
    const now = Date.now();
    this.react[this.me.id] = kind === "clap" ? { kind: "clap", t0: millis() } : { kind: "tilt", t0: millis(), dir };
    const others = this._onlineOthers();
    if (!others.length) return;
    this._mySync = this._mySync || {};
    this._mySync[kind] = { at: now, dir };
    Store.beat(kind === "clap" ? { clapAt: now } : { tiltAt: now, tiltDir: dir || 0 });
    for (const o of others) this._checkSync(o.id, kind);
    // 시연용 가짜 친구: 0.4초 뒤에 따라 함
    const fake = Store.settings.fake;
    if (fake && fake !== this.me.id) {
      setTimeout(() => Store.setPlayer(fake, kind === "clap" ? { clapAt: Date.now() } : { tiltAt: Date.now(), tiltDir: dir || 0 }), 420);
    }
  },
  _checkSync(id, kind) {
    const mine = this._mySync && this._mySync[kind];
    if (!mine) return;
    const pl = Store.player(id);
    const at = kind === "clap" ? pl.clapAt : pl.tiltAt;
    if (!at || Math.abs(at - mine.at) > CONFIG.presence.syncMs) return;
    const key = kind + id + Math.max(at, mine.at);
    if (this._synced === key || (this._lastSync && Date.now() - this._lastSync < 1500)) return;
    this._synced = key;
    this._lastSync = Date.now();
    const m = memberById(id);
    const [fx, fz] = petSpot(id);
    const [mx, mz] = this.pos;
    if (kind === "clap") {
      this.react[id] = { kind: "high5", t0: millis() };
      this.react[this.me.id] = { kind: "high5", t0: millis() };
      SND.slap();
      setTimeout(() => SND.fanfare(), 150);
      for (let i = 0; i < 14; i++) setTimeout(() => FX.spark([mx, -150, mz], [fx, -150, fz], 0.6), i * 30);
      FX.burst(fx, -150, fz, "confetti", 30, 220);
      FX.burst(mx, -150, mz, "confetti", 30, 220);
      UI.toast(`🙌 ${m.name}랑 하이파이브! +10`);
      Store.addCoins(this.me.id, 10);
    } else {
      const dir = mine.dir || 1;
      this.react[id] = { kind: "tilt", t0: millis(), dir, long: true };
      this.react[this.me.id] = { kind: "tilt", t0: millis(), dir, long: true };
      SND.whine();
      FX.hearts(fx, -150, fz, 6);
      FX.hearts(mx, -150, mz, 6);
      UI.toast(`🙆 ${m.name}랑 같이 갸웃 +5`);
      Store.addCoins(this.me.id, 5);
    }
  },
  _onlineOthers() {
    return CONFIG.members.filter((m) => m.id !== this.me.id && Store.online(m.id));
  },
  // 자는 애는 자기 의자에 앉아서 책상에 엎드림
  _seated(m) {
    if (m.id === this.me.id) return false;
    const r = this.react[m.id];
    return (r && (r.kind === "stir" || r.kind === "woken")) || this._asleep(m, Store.pet(m.id));
  },
  _spot(m) {
    if (m.id === this.me.id) return this.pos;
    if (this._seated(m)) { const [dx, dz] = SCHOOL.desks[m.id]; return [dx, dz + napPose().z]; }
    return petSpot(m.id);
  },
  _asleep(m, pet) {
    if (m.id === this.me.id || Store.online(m.id) || this.react[m.id]) return false;
    if (pet.sulk || Store.calling(m.id) === this.me.id) return false; // 나를 찾는 애는 깨어 있음
    return true;
  },

  // ------------------------------------------------------------
  // 😤 삐짐 (뚜뚜만)
  async _sulk(on) {
    if (on) {
      await Store.patchPet(this.me.id, { sulk: { at: Store.now() } });
      SND.annoyed();
      const [x, z] = this.pos;
      FX.anger(x, -170, z);
      UI.toast("😤 삐짐! 언니들 교실에 비가 와… 달래 주러 오겠지?", 3200);
    } else {
      await Store.patchPet(this.me.id, { sulk: null });
      SND.sparkle();
    }
    if (this.panelPet) this._fillPanel(true);
  },

  // ------------------------------------------------------------
  // 😴 자는 동안 두고 간 것
  _newGifts() {
    const pet = Store.pet(this.me.id);
    return pet.gifts.filter((g) => g.at > (pet.giftsSeen || 0));
  },
  _showGifts() {
    const pet = Store.pet(this.me.id);
    const p = UI.panel(`<h2>😴 자는 동안 두고 간 거</h2><p class="sub">내 책상 위에 있었어</p>`, "giftbox");
    p.style.zIndex = 30;
    const gl = UI.el("div", "gl", "", p);
    for (const g of this._newGifts().reverse()) {
      const by = memberById(g.by), it = itemById(g.item);
      if (!by || !it) continue;
      const h = Math.max(0, Math.round((Store.now() - g.at) / 3600000));
      UI.el("div", "", `<i style="background:${by.locker}"></i><b>${by.name}</b> ${it.emoji} ${it.name}<span class="sub" style="margin-left:auto">${h ? h + "시간 전" : "방금"}</span>`, gl);
    }
    SND.sparkle();
    UI.button("💗 고마워", async () => {
      p.remove();
      await Store.patchPet(this.me.id, { giftsSeen: Store.now() }); // 선물은 책상 위에 그대로
      const [x, z] = this.pos;
      FX.hearts(x, -150, z, 10);
      this.react[this.me.id] = { kind: "love", t0: millis() };
      setTimeout(() => Game.checkMail(), 900);
    }, "pink", p);
  },

  // ------------------------------------------------------------
  // 🧨 장난에 걸림: 켜자마자 1.6초 뒤 펑 → 그 순간 얼굴이 녹화돼서 설치한 언니한테 감
  _springTrap(trap) {
    const by = memberById(trap.by);
    const rec = Recorder.supported ? Recorder.start() : null;
    this._trap = { item: trap.item, t0: millis() + 1600, by: trap.by };
    setTimeout(() => {
      if (Game.name !== "school") return;
      Recorder.mark("ambush");
      const [x, z] = this.pos;
      this.react[this.me.id] = { kind: "prank", t0: millis(), item: trap.item };
      if (trap.item === "balloon") { SND.splash(); FX.puff(x, -60, z, 14); FX.burst(x, -120, z, "confetti", 10, 120); }
      else { SND.fart(); FX.puff(x, -30, z, 8); }
      UI.shake();
      UI.flashScreen(trap.item === "balloon" ? "rgba(120,190,255,.45)" : "rgba(200,220,120,.35)");
    }, 1600);
    setTimeout(async () => {
      let clip = null;
      if (rec) {
        const res = await rec.stop();
        Recorder.session = null;
        if (res.blob) clip = { data: await blobToDataURL(res.blob), events: res.events, track: res.track, duration: res.duration, game: "prank", motion: "prank" };
      }
      await Store.sendVideo({ from: this.me.id, to: trap.by, game: "prank", motion: "prank", kind: "prank", result: trap.item }, clip);
      if (trap.item === "balloon") await Store.carePet(this.me.id, { clean: 10 }, 0, trap.by, "balloon");
      await Store.patchPet(this.me.id, { trap: null });
      this._trap = null;
      if (Game.name !== "school") return;
      UI.toast(`🤣 ${by.name}${josa(by.name, "이", "")}가 설치한 ${itemById(trap.item).emoji}에 걸림… 표정이 박제돼서 갔어`, 3600);
      this._arrivals();
    }, 5200);
  },
  exit() {
    this.off && this.off();
    window.removeEventListener("pointerdown", this._down);
    window.removeEventListener("pointerup", this._up);
    window.removeEventListener("pointermove", this._move);
    if (this.nearEl) this.nearEl.remove();
    this.nearEl = null;
    this._nearKey = null;
    document.body.style.cursor = "";
  },

  // ------------------------------------------------------------
  _ui() {
    UI.clear();
    UI.topBar();
    if (!Sensors.camOn) {
      const b = UI.button("📷 카메라 켜기", async () => { if (await Game.ensureCamera()) b.remove(); }, "pink small camfix");
      const iv = setInterval(() => { if (Sensors.camOn || !document.body.contains(b)) { b.remove(); clearInterval(iv); } }, 500);
    }
    this._hint = UI.el("div", "wheelhint passthru", IS_TOUCH ? "끌기: 돌려 보기 · 두 손가락: 확대 · 두 번 톡: 처음으로" : "🖱️ 꾹 누르고 끌기: 돌려 보기 · 휠: 각도 · 핀치: 확대 · 더블클릭: 처음으로");
    setTimeout(() => this._hint && this._hint.classList.add("fade"), 4000);
    this.togEl = null;
    this._together();
  },
  _refresh() {
    if (Game.name !== "school") return;
    for (const m of CONFIG.members) {
      const st = Store.pet(m.id).stage;
      const prev = this._lastStages[m.id] ?? st;
      if (st > prev) this._levelUp(m, prev, st);
      this._lastStages[m.id] = st;
    }
    if (this.panelPet) this._fillPanel();
    // 친구 박수·갸웃이 새로 들어왔으면 하이파이브 판정
    for (const o of this._onlineOthers()) {
      const pl = Store.player(o.id), seen = this._seenSync[o.id] || [0, 0];
      if ((pl.clapAt || 0) > seen[0]) this._checkSync(o.id, "clap");
      if ((pl.tiltAt || 0) > seen[1]) this._checkSync(o.id, "tilt");
      this._seenSync[o.id] = [pl.clapAt || 0, pl.tiltAt || 0];
    }
    this._together();
    if (!this._notesOpen && !document.querySelector(".notepop") && Store.notes(this.me.id).length) {
      this._notesOpen = true;
      Game.checkNotes(() => { this._notesOpen = false; });
    }
    if (!this.walk && !this._trap && !this._notesOpen && !document.querySelector(".giftbox")) Game.checkMail();
  },
  // 위쪽 칩: 지금 같이 켜 둔 사람
  _together() {
    const on = this._onlineOthers();
    const sig = on.map((m) => m.id).join();
    if (sig === this._togSig && this.togEl) return;
    if (on.length && !this._togSig && this._togSig !== undefined) { SND.sparkle(); UI.toast(`💡 ${on.map((m) => m.name).join(", ")}도 지금 교실에 있어!`, 2600); }
    this._togSig = sig;
    if (this.togEl) this.togEl.remove();
    this.togEl = null;
    if (!on.length) return;
    this.togEl = UI.el("div", "together", "");
    for (const m of on) UI.el("div", "p on", `<i style="background:${m.locker}"></i>${m.name} 접속 중 · 👏 같이 박수`, this.togEl);
  },
  // 변신: 화면 전체가 변신 장면으로 (henshin.js) → 끝나면 교실에서 폴짝 + 폭죽
  _levelUp(m, from, to) {
    this.evolving = m.id;
    Henshin.start(m, from, to, () => {
      this.evolving = null;
      if (Game.name !== "school") return;
      const [x, z] = m.id === this.me.id ? this.pos : this._spot(m);
      FX.burst(x, -120, z, "confetti", 50, 260);
      this.react[m.id] = { kind: "high5", t0: millis() };
      SND.playSong("school");
      UI.toast(`${m.name} ${CONFIG.stages[to].name}로 변신!`, 2600);
      setTimeout(() => Game.name === "school" && Talk.offer("evolve", { about: m, stage: CONFIG.stages[to].name, image: Henshin.shot }, `${m.name} 변신한 거 단톡에 자랑할까?`), 1200);
    });
  },

  // ------------------------------------------------------------
  // 3D 공간에서 누른 곳 찾기: 상자 8꼭짓점을 화면에 투영해서 그 안에 있으면
  _hotspots() {
    const hs = [];
    for (const m of CONFIG.members) {
      const isMe = m.id === this.me.id;
      const [x, z] = this._spot(m);
      const sc = CONFIG.stages[Store.pet(m.id).stage].scale;
      hs.push({ id: "pet:" + m.id, box: [x - 34, -150 * sc, z - 24, x + 34, 0, z + 24] });
    }
    hs.push({ id: "shop", box: [-458, -300, -320, -380, 0, -180] });
    hs.push({ id: "roof", box: [-458, -300, 230, -380, 0, 370] });
    hs.push({ id: "locker", box: [-454, -170, -95, -430, -20, 140] });
    return hs;
  },
  _pick(px, py) {
    let best = null, ba = 1e12;
    for (const h of this._hotspots()) {
      const [x0, y0, z0, x1, y1, z1] = h.box;
      let a = 1e9, b = 1e9, c = -1e9, d = -1e9, vis = false;
      for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
        const p = Cam.project(x, y, z);
        if (p.visible || Math.abs(p.x) > 0) vis = vis || p.visible;
        a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y);
      }
      if (!vis) continue;
      if (px >= a && px <= c && py >= b && py <= d) {
        const area = (c - a) * (d - b) * (h.id.startsWith("pet:") ? 0.5 : 1); // 캐릭터 우선
        if (area < ba) { ba = area; best = h.id; }
      }
    }
    return best;
  },
  _click(id) {
    if (this.walk && this.walk.onArrive && this.going) return; // 매점·옥상 가는 중엔 그대로
    if (id.startsWith("pet:")) {
      const pid = id.slice(4);
      if (pid === this.me.id) return this._select(pid);
      // 친구한테 걸어가서 (바로 앞에 서면) 패널 열기
      this._closePanel();
      this._meet(memberById(pid), () => this._select(pid));
      return;
    }
    if (id === "roof" && !Game.activeRaid()) {
      // 아직 안 열림: 문만 덜컹
      SND.annoyed();
      this.rattle = millis();
      return;
    }
    this._goPlace(id);
  },

  // ------------------------------------------------------------
  // 길찾기로 걸어가기 (책상·친구를 돌아서). except: 피하지 않을 친구 (그 친구한테 가는 중)
  _walkTo(tx, tz, lane, onArrive, except) {
    const blockers = CONFIG.members.filter((m) => m.id !== this.me.id && m.id !== except && !this._seated(m)).map((m) => [...this._spot(m), 34]);
    const pts = NAV.find(this.pos.slice(), [tx, tz], blockers);
    this.walk = { pts, onArrive, v: this.walk ? this.walk.v : 0 };
    this._faceT = null;
  },
  // 바닥 아무 데나: 교실 안으로 제한 + 도착 표시
  _walkFree([x, z]) {
    x = constrain(x, -420, 420);
    z = constrain(z, -360, 410);
    this.going = null;
    this._walkTo(x, z, null, null);
    const end = this.walk.pts[this.walk.pts.length - 1];
    this.clickMark = { x: end[0], z: end[1], t0: millis() };
    SND.pop();
  },
  _goPlace(place) {
    if (this.walk && this.going) return;
    this._closePanel();
    const [tx, tz] = SCHOOL.spot[place];
    this.going = place;
    this._walkTo(tx, tz, LANES[place], () => {
      if (place === "shop") Game.go("shop", {}, true);
      if (place === "locker") Game.go("locker", {}, true);
      if (place === "roof") Game.go("roof", {}, true);
    });
  },

  _select(id) {
    SND.pop();
    this.sel = id;
    this.panelPet = id;
    this._fillPanel(true);
  },
  _closePanel() {
    this.sel = null;
    this.panelPet = null;
    if (this.panel) this.panel.remove();
    this.panel = null;
  },
  _fillPanel(rebuild) {
    const id = this.panelPet;
    const m = memberById(id);
    const pet = Store.pet(id);
    const mine = id === this.me.id;
    const owner = m.name;
    if (!this.panel || rebuild) {
      if (this.panel) this.panel.remove();
      this.panel = UI.el("div", "carepanel", "");
      this.headEl = UI.el("div", "head", "", this.panel);
      this.gEl = UI.gauges(this.panel, id);
      this.whyEl = UI.el("div", "why", "", this.panel);
      this.bagEl = UI.el("div", "bag", "", this.panel);
      this.actEl = UI.el("div", "row", "", this.panel);
      UI.button("✕", () => this._closePanel(), "icon white small x", this.panel);
      const soothe = !mine && isMaknae(id) && pet.sulk && !isMaknae(this.me.id);
      if (soothe) UI.button("☔ 달래 주기 (10초)", () => { this._closePanel(); Game.go("play", { game: "soothe", target: id }, true); }, "big pink pulse", this.actEl);
      if (!mine) UI.button("💗 하트 채우기", () => this._pickGame(id), soothe ? "white" : "big pink", this.actEl);
      // 카톡으로 말 걸기: 지금 이 친구 캐릭터 상태가 핑계가 됨 (부름 · 배고픔 · 꼬질 · 삐짐)
      if (!mine) { const sit = Talk.situation(id); UI.button(sit === "sulk" ? "단톡에 알리기" : "카톡으로 말 걸기", () => Talk.send(sit, { to: id, about: m }), "white small talkbtn", this.actEl); }
      else if (isMaknae(id)) {
        if (pet.sulk) UI.button("🌤️ 그냥 풀기", () => this._sulk(false), "white small", this.actEl);
        else UI.button("😤 삐지기", () => this._sulk(true), "white small", this.actEl);
        if (pet.sulk) UI.button("단톡에 삐졌다고 하기", () => Talk.send("sulkme", { about: m }), "white small talkbtn", this.actEl);
      }
    }
    const st = CONFIG.stages[pet.stage], nx = CONFIG.stages[pet.stage + 1];
    const ev = Store.canEvolve(pet);
    this.headEl.innerHTML = `<span class="dot" style="background:${m.locker}"></span><b>${m.name}</b> <span class="stage">${st.name}</span>` +
      `<span class="lvhint">${!nx ? "다 컸어!" : ev.full && !ev.fed ? "💗 다 찼는데 배고파서 변신을 못 해 → 🍙🫧 반 넘게" : `💗 세 칸이 다 차면 → ${nx.name}로 변신 ✨`}</span>`;
    this.gEl.set(pet);
    // 지금 상태 한 줄
    let why = "", cls = "why";
    if (mine) {
      why = isMaknae(id)
        ? pet.sulk ? "☔ 삐진 중… 언니가 달래 줘야 풀려" : "내 캐릭터는 친구들이 챙겨 줘야 자라 · 카메라 보고 고개를 홱 돌리면 😤 삐짐"
        : "내 캐릭터는 친구들이 챙겨 줘야 자라 · 💗 칸마다 그 친구 몫";
    } else if (isMaknae(id) && pet.sulk && !isMaknae(this.me.id)) { why = "☔ 삐졌어… 등 돌리고 앉아 있어"; cls += " rain"; }
    else if (Store.calling(id) === this.me.id) { why = `🙋 너를 찾고 있었어 · 네 💗 칸이 비어 가`; cls += " call"; }
    else if (this._asleep(m, pet)) why = `😴 ${owner}${josa(owner, "이는", "는")} 지금 앱을 안 켜 둠 · 물건은 책상에 두고 갈 수 있어`;
    else if (Store.online(id)) why = `✨ ${owner}${josa(owner, "이도", "도")} 지금 켜 있어! 👏 같이 박수 쳐 봐`;
    this.whyEl.className = cls;
    this.whyEl.textContent = why;
    this.whyEl.style.display = why ? "" : "none";
    if (!mine) {
      const bag = Store.player(this.me.id).bag || {};
      const prankOk = !isMaknae(id) && !isMaknae(this.me.id);
      const keys = Object.keys(bag).filter((k) => !itemById(k).prank || prankOk);
      this.bagEl.innerHTML = "";
      if (!keys.length) this.bagEl.innerHTML = `<span class="sub">가방이 비었어 → 앞문 매점</span>`;
      for (const k of keys) {
        const it = itemById(k);
        const b = UI.el("button", "item" + (it.prank ? " prank" : ""), `<span class="em tname">${it.name}</span><span class="n">${bag[k]}</span>`, this.bagEl);
        b.title = it.prank ? `${it.name} 몰래 설치` : it.name;
        b.onclick = () => this._give(id, it);
      }
      if (pet.trap && prankOk) UI.el("span", "label", `🤫 ${memberById(pet.trap.by).name}${josa(memberById(pet.trap.by).name, "이", "")}가 ${itemById(pet.trap.item).emoji} 설치해 둠`, this.bagEl);
    } else this.bagEl.innerHTML = "";
  },

  async _give(id, it) {
    const m = memberById(id);
    const before = Store.pet(id);
    const [x, z] = this._spot(m);
    // 🧨 장난 설치
    if (it.prank) {
      if (before.trap) return UI.toast("이미 뭔가 설치돼 있어 🤫");
      if (!(await Store.useItem(this.me.id, it.id))) return;
      await Store.patchPet(id, { trap: { item: it.id, by: this.me.id, at: Store.now() } });
      SND.squeak();
      UI.toast(`🤫 ${m.name} 자리에 ${it.emoji} 설치 완료 · 걸리면 표정이 박제돼서 와`, 3000);
      this._fillPanel();
      return;
    }
    const sleeping = this._asleep(m, before);
    if (!(await Store.useItem(this.me.id, it.id))) return;
    const eff = Object.assign({}, it.eff || {});
    if (it.deco) eff.deco = it.deco;
    const mineBefore = before.hearts[this.me.id] || 0;
    await Store.carePet(id, eff, it.price, this.me.id, it.id, { cap: CONFIG.heart.giftCap, leave: sleeping });
    if (eff.heart && mineBefore >= CONFIG.heart.giftCap) setTimeout(() => UI.toast("💗 선물로는 여기까지! 더 채우려면 하트 채우기", 2600), 300);
    if (sleeping) {
      SND.pop();
      this.react[id] = { kind: "stir", t0: millis(), item: it.id };
      UI.toast(`😴 자고 있어서 ${it.emoji} 책상에 두고 왔어 · ${m.name}${josa(m.name, "이가", "가")} 켜면 봐`, 2800);
      this._fillPanel();
      return;
    }
    const annoyed = m.role === "unni" && (eff.heart || 0) > 0 && mineBefore >= CONFIG.annoyAt;
    this.react[id] = { kind: annoyed ? "annoyed" : eff.hunger ? "eat" : eff.clean ? "clean" : "love", t0: millis(), item: it.id };
    if (annoyed) { SND.annoyed(); FX.anger(x, -170, z); }
    else if (eff.hunger) SND.pop();
    else if (eff.clean) { SND.sparkle(); FX.puff(x, -90, z, 10); }
    else { SND.sparkle(); FX.hearts(x, -120, z, 8); }
    this._fillPanel();
  },

  _pickGame(id) {
    const m = memberById(id);
    const p = UI.panel(`<h2>${m.name}랑 뭐 하고 놀까?</h2>`, "gamepick");
    p.style.zIndex = 30;
    const row = UI.el("div", "games", "", p);
    for (const g of CONFIG.games.filter((x) => !x.hidden)) {
      const c = UI.el("div", "gcard", `<div class="gi">${g.icon}</div><b>${g.name}</b><div class="how">${g.how}</div><div class="rule">${g.rule}</div><div class="rw">🪙 ${g.win}</div>`, row);
      c.onclick = () => {
        SND.pop();
        p.remove();
        this._closePanel();
        const spot = g.id === "board" ? "board" : g.id === "mosquito" ? "window" : g.id === "ramen" ? "shop" : null;
        if (spot) {
          const [tx, tz] = SCHOOL.spot[spot];
          this.going = spot;
          this._walkTo(tx, tz, LANES[spot], () => Game.go("play", { game: g.id, target: id }, true));
        } else {
          // 분필 피하기: 내 의자 뒤에 섬
          const [dx, dz] = SCHOOL.desks[this.me.id];
          this._walkTo(dx, dz + 100, dz < 0 ? 100 : 340, () => Game.go("play", { game: g.id, target: id }, true));
        }
      };
    }
    UI.button("닫기", () => p.remove(), "white small", p);
  },

  // ------------------------------------------------------------
  draw(dt) {
    const phase = dayPhase();
    const together = this._onlineOthers().length > 0;
    const sulk = Store.pet(CONFIG.center).sulk;
    const rain = !!sulk && !isMaknae(this.me.id); // 뚜뚜가 삐지면 언니들 교실에 비
    setLights(rain ? "rain" : together ? "together" : phase === "night" ? "night" : phase === "dusk" ? "dusk" : "day");
    background(rain ? "#dfe4ee" : together ? "#fff4d8" : "#f6efe2");
    const t = millis() / 1000;

    if (this.walk) {
      const w = this.walk;
      const [tx, tz] = w.pts[0];
      const dx = tx - this.pos[0], dz = tz - this.pos[1];
      const d = Math.hypot(dx, dz);
      // 출발할 땐 천천히 빨라지고, 마지막 지점에 다가가면 천천히 멈춤
      let rest = d;
      for (let i = 1; i < w.pts.length; i++) rest += Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]);
      w.v = lerp(w.v || 0, Math.min(320, 70 + rest * 3), 0.1);
      const sp = w.v * dt;
      if (d > 0.5) this.dirT = Math.atan2(dx, dz);
      this.dir = lerpAngle(this.dir, this.dirT, 0.22);
      if (d <= sp) {
        this.pos = [tx, tz];
        w.pts.shift();
        if (!w.pts.length) {
          this.walk = null;
          this.dirT = this._faceT ?? this.dirT;
          if (w.onArrive) w.onArrive();
          else Game.checkMail();
        }
      } else {
        this.pos[0] += (dx / d) * sp;
        this.pos[1] += (dz / d) * sp;
      }
      if (t - (this._lastStep || 0) > 0.16) { this._lastStep = t; SND.step(Math.floor(t * 6)); }
    }

    // 카메라 (휠로 바꾼 각도·거리 반영)
    let tgt = [0, -70, 30], dist = 880, yaw = 0, ex = 0;
    if (this.evolving) {
      const [x, z] = this.evolving === this.me.id ? this.pos : petSpot(this.evolving);
      tgt = [x, -90, z];
      dist = 380;
      yaw = x > 0 ? -0.6 : 0.6; // 통로 쪽에서 (앞자리 친구에 안 가리게)
    } else if (this.sel) {
      const [x, z] = this._spot(memberById(this.sel));
      // 캐릭터 몸 한가운데를 화면 정중앙에
      const sc = CONFIG.stages[Store.pet(this.sel).stage].scale;
      tgt = [x, -78 * sc, z];
      dist = 470;
      yaw = x > 0 ? -0.55 : 0.55;
      ex = 0.05;
    } else if (this.walk) {
      tgt = [this.pos[0] * 0.6, -70, this.pos[1] * 0.6];
      dist = 760;
    }
    Cam.ease(Cam.orbit(tgt, dist, yaw, ex, 420), tgt, 0.08);
    Cam.apply();

    const unread = Store.unread(this.me.id);
    const doorOpen = {};
    if (this.walk && this.going && Math.hypot(this.pos[0] - SCHOOL.spot[this.going][0], this.pos[1] - SCHOOL.spot[this.going][1]) < 160) doorOpen[this.going] = 50;
    const hv = this.hover === "shop" || this.hover === "roof" ? this.hover : null;
    if (this.rattle && millis() - this.rattle < 500) doorOpen.roof = Math.sin(millis() / 25) * 4;
    drawClassroom({ phase, hover: hv, doorOpen, raid: !!Game.activeRaid(), hoverLocker: this.hover === "locker", myId: this.me.id, unread, rain, lamps: together });
    this._drawDeskStuff(t);
    if (this.clickMark) {
      const k = (millis() - this.clickMark.t0) / 700;
      if (k > 1 && !this.walk) this.clickMark = null;
      else {
        push(); translate(this.clickMark.x, -1.2, this.clickMark.z); rotateX(HALF_PI); noLights();
        const pulse = (k % 1);
        fill(255, 220, 90, 200 * (1 - pulse)); scale(16 + pulse * 22); model(LP.torus);
        pop();
      }
    }

    for (const m of CONFIG.members) {
      const isMe = m.id === this.me.id;
      const [x, z] = this._spot(m);
      const pet = Store.pet(m.id);
      const o = this._petPose(m, pet, t, isMe);
      const hovered = this.hover === "pet:" + m.id;
      if (hovered && !o.hop && !o.sit) o.hop = Math.abs(Math.sin(t * 8)) * 10;
      push();
      translate(x, 0, z);
      if (!o.sit) drawShadow(30);
      if (hovered || this.sel === m.id) { push(); translate(0, -1.5, 0); rotateX(HALF_PI); noLights(); fill(255, 220, 90); scale(34, 26, 30); model(LP.torus); pop(); }
      if (o.sit) translate(0, napPose(o.scale || 1).y, 0); // 의자 위 (허벅지 밑이 의자 바닥에 닿게)
      if (isMe && !this.walk) this.dir = lerpAngle(this.dir || 0, o.face !== undefined ? o.face : this.dirT || 0, 0.12);
      rotateY(isMe ? this.dir : o.face || 0);
      drawKid(m, o);
      if (isMe && !o._evolveK) drawMeMarker(-175 * CONFIG.stages[pet.stage].scale);
      if (o._sulk) this._rainCloud(t, o.scale);
      if (o._sleep) this._zzz(t, o.scale);
      if (o._online) this._glow(t);
      if (o._evolveK !== undefined) this._evolveFx(o._evolveK, x, z, o.hop || 0, this.react[m.id]);
      const r = this.react[m.id];
      if (r && r.item && millis() - r.t0 < 900) {
        const k = (millis() - r.t0) / 900;
        push(); translate(0, -190 + k * 40, 30); scale(1 - k); drawItem(r.item, 1.2); pop();
      }
      pop();
      // 필요한 게 있으면 머리 위 생각 풍선 (글씨 대신 물건)
      if (!isMe || !this.walk) this._needBubble(m, pet, x, z, t);
      if (!isMe && pet.love > 80 && !o._sleep && Math.random() < 0.01) FX.hearts(x, -150, z, 1);
      if (o._online && Math.random() < 0.06) FX.spark([x + random(-40, 40), -random(20, 160), z + random(-30, 30)], [x, -200, z], 0.8);
    }
    FX.update(dt);
    FX.draw();
    this._nearUI();
  },

  // ------------------------------------------------------------
  // 친구 바로 옆에 가면: 머리 위에 버튼 (깨어 있으면 하이파이브·안기·콕·영상 편지 / 자면 영상 편지·깨우기)
  _nearUI() {
    let near = null, best = 105;
    if (!this.walk && !Game.viewer && !Game._letter && !Game._mailEl) {
      for (const m of CONFIG.members) {
        if (m.id === this.me.id) continue;
        const [x, z] = this._spot(m);
        const d = Math.hypot(x - this.pos[0], z - this.pos[1]);
        if (d < best) { best = d; near = m; }
      }
    }
    const sleeping = near ? this._seated(near) : false;
    const key = near ? near.id + (sleeping ? ":z" : "") : null;
    if (key !== this._nearKey) {
      if (this.nearEl) this.nearEl.remove();
      this.nearEl = null;
      this._nearKey = key;
      if (near) {
        const el = UI.el("div", "nearbtns", "");
        const add = (icon, label, fn, cls = "") => { const b = document.createElement("button"); b.className = cls; b.innerHTML = `<b>${icon}</b>${label}`; b.onclick = (e) => { e.stopPropagation(); fn(); }; el.appendChild(b); };
        if (sleeping) {
          add("📹", "영상 편지", () => Game.recordLetter(near.id), "main");
          add("⏰", "깨우기", () => this._interact("wake", near), "wake");
        } else {
          add("🙌", "하이파이브", () => this._interact("high5", near));
          add("🤗", "안아 주기", () => this._interact("hug", near));
          add("👉", "콕", () => this._interact("poke", near));
          add("📹", "영상 편지", () => Game.recordLetter(near.id), "main");
        }
        el.addEventListener("pointerdown", (e) => e.stopPropagation());
        el.addEventListener("pointerup", (e) => e.stopPropagation());
        this.nearEl = el;
      }
    }
    if (this.nearEl && near) {
      const [x, z] = this._spot(near);
      const sc = CONFIG.stages[Store.pet(near.id).stage].scale;
      const p = Cam.project(x, sleeping ? -150 : -215 * sc, z);
      const hw = (this.nearEl.offsetWidth || 160) / 2 + 6; // 화면 밖으로 안 나가게 (폰)
      this.nearEl.style.left = constrain(p.x, hw, window.innerWidth - hw) + "px";
      this.nearEl.style.top = p.y + "px";
      this.nearEl.style.display = p.visible ? "" : "none";
    }
  },
  // 친구랑 마주 설 자리: 서 있는 친구 → 몸이 안 닿는 거리(74)에서 마주 봄 / 자는 친구 → 의자 옆 통로에서 옆으로 봄
  _meetSpot(m) {
    const [fx, fz] = this._spot(m);
    if (this._seated(m)) {
      const [dx, dz] = SCHOOL.desks[m.id];
      const pref = Math.sign(this.pos[0] - dx) || 1;
      for (const side of [pref, -pref]) {
        const x = dx + side * 86, z = dz + 50;
        if (NAV.free(x, z)) return [x, z];
      }
      return [dx + pref * 86, dz + 110];
    }
    const base = Math.atan2(this.pos[0] - fx, this.pos[1] - fz);
    for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
      const x = fx + Math.sin(base + da) * 74, z = fz + Math.cos(base + da) * 74;
      if (NAV.free(x, z)) return [x, z];
    }
    return [fx + Math.sin(base) * 74, fz + Math.cos(base) * 74];
  },
  // 그 자리까지 걸어가서 친구 쪽을 보고 → then
  _meet(m, then) {
    const [tx, tz] = this._meetSpot(m);
    const face = () => {
      const [fx, fz] = this._spot(m);
      this.dirT = Math.atan2(fx - this.pos[0], fz - this.pos[1]);
      this._faceT = this.dirT;
      this.dir = lerpAngle(this.dir || 0, this.dirT, 0.5);
    };
    this.going = null;
    if (Math.hypot(tx - this.pos[0], tz - this.pos[1]) < 6) { face(); return then && then(); }
    this._walkTo(tx, tz, null, () => { face(); then && then(); }, m.id);
  },
  // 주고받는 모션 (상대한테는 쪽지로 가서, 켜면 '나도!'로 돌려줄 수 있음)
  _interact(kind, m) {
    if (this.walk) return;
    this._meet(m, () => this._doInteract(kind, m));
  },
  async _doInteract(kind, m) {
    const [fx, fz] = this._spot(m);
    const [mx, mz] = this.pos;
    const t0 = millis();
    if (kind === "high5") {
      this.react[this.me.id] = { kind: "high5", t0 };
      this.react[m.id] = { kind: "high5", t0, toward: [mx, mz] };
      SND.slap(); setTimeout(() => SND.fanfare(), 150);
      FX.burst((fx + mx) / 2, -150, (fz + mz) / 2, "confetti", 28, 200);
    }
    if (kind === "hug") {
      this.react[this.me.id] = { kind: "hug", t0 };
      this.react[m.id] = { kind: "hug", t0, toward: [mx, mz] };
      SND.sparkle();
      FX.hearts((fx + mx) / 2, -140, (fz + mz) / 2, 12);
    }
    if (kind === "poke") {
      this.react[this.me.id] = { kind: "poke", t0 };
      this.react[m.id] = { kind: "poked", t0, toward: [mx, mz] };
      SND.boing();
      if (m.role === "unni") setTimeout(() => FX.anger(fx, -170, fz), 250);
      else setTimeout(() => FX.hearts(fx, -150, fz, 5), 250);
    }
    if (kind === "wake") {
      this.react[this.me.id] = { kind: "shake", t0 };
      this.react[m.id] = { kind: "woken", t0 };
      SND.bell();
      for (let i = 0; i < 4; i++) setTimeout(() => FX.puff(fx, -120, fz, 4), i * 200);
    }
    await Store.sendNote(this.me.id, m.id, kind);
    const word = { high5: "🙌 하이파이브!", hug: "🤗 꼭 안아 줬어", poke: "👉 콕!", wake: `⏰ ${m.name} 흔들어 깨웠어 · 켜면 알림이 가` }[kind];
    UI.toast(word + (kind !== "wake" ? ` · ${m.name}한테도 알림이 가` : ""), 2400);
  },

  _evolveFx(k, x, z, hop, r) {
    // 모여드는 반짝이
    if (k < 1.2 && Math.random() < 0.8) {
      const a = random(TAU), r = random(90, 160);
      FX.spark([x + Math.cos(a) * r, -100 - random(80), z + Math.sin(a) * r], [x, -100 - hop, z], 0.5);
    }
    push();
    translate(0, -95 - hop, 0);
    noLights();
    // 빛 기둥 + 하얀 번쩍
    const glow = smoothstep(0.6, 1.1, k) * (1 - smoothstep(1.1, 1.6, k));
    if (glow > 0.01) { fill(255, 255, 255, 230 * glow); sphere(60 + glow * 40, 16, 12); }
    const ring = smoothstep(0.2, 1.6, k) * (1 - smoothstep(1.6, 2.2, k));
    if (ring > 0.01) {
      for (let i = 0; i < 3; i++) {
        push(); rotateX(HALF_PI); rotateZ(millis() / 300 + i); fill(255, 230, 120, 200 * ring); scale(70 + i * 22 + Math.sin(millis() / 120 + i) * 6); model(LP.torus); pop();
      }
    }
    pop();
    if (k > 1.05 && r && !r.flashed) { r.flashed = true; UI.flashScreen("rgba(255,255,255,.6)"); SND.sparkle(); }
  },

  // 책상 위: 자는 동안 두고 간 선물 · 몰래 설치한 장난
  _drawDeskStuff(t) {
    for (const m of CONFIG.members) {
      const pet = Store.pet(m.id);
      const [dx, dz] = SCHOOL.desks[m.id];
      // 친구들이 두고 간 선물: 두 줄로 최대 12개 (확인한 뒤에도 책상 위에 쌓여 있음)
      pet.gifts.slice(-12).forEach((g, i) => {
        const col = i % 6, row = Math.floor(i / 6);
        const gx = dx - 40 + col * 16, gz = dz - 32 + row * 17;
        bx(gx, -75.4, gz + 3, 11, 0.8, 9, memberById(g.by).locker); // 누가 줬는지: 그 친구 색 쪽지
        push();
        translate(gx, -76, gz);
        rotateY(i * 0.7 + 0.3);
        scale(0.5);
        drawItem(g.item, 1);
        pop();
      });
      if (pet.trap && !(this._trap && m.id === this.me.id && millis() > this._trap.t0)) {
        push();
        translate(dx, -46, dz + 50);
        if (pet.trap.item === "balloon") {
          const w = 1 + Math.sin(t * 6) * 0.04;
          part(LP.ball, 0, -14, 0, 16 * w, 14 / w, 16 * w, "#5fb6ff");
          part(LP.ball, 0, -1, 0, 3, 3, 3, "#3b8de0");
          part(LP.ball, -5, -20, 6, 4, 3, 2, "#d6eeff");
        } else {
          part(LP.ball, 0, -4, 0, 20, 5, 18, "#ff7aa2");
          part(LP.ball, 0, -4, 18, 5, 4, 6, "#ff5d8f");
        }
        pop();
      }
    }
    // 걸린 순간: 물풍선이 위에서 떨어짐
    if (this._trap && this._trap.item === "balloon") {
      const k = (millis() - (this._trap.t0 - 500)) / 500;
      if (k > 0 && k < 1) { const [x, z] = this.pos; part(LP.ball, x, lerp(-420, -150, k * k), z, 16, 14, 16, "#5fb6ff"); }
    }
  },
  _rainCloud(t, sc = 1) {
    push();
    translate(0, -205 * sc, 0);
    for (const [x, y, r] of [[0, 0, 26], [-24, 6, 18], [24, 6, 18], [-10, -12, 18], [12, -10, 16]]) part(LP.ball, x, y, 0, r, r * 0.8, r * 0.9, "#7c8599");
    for (let i = 0; i < 7; i++) {
      const k = (t * 1.6 + i * 0.37) % 1;
      bx(-30 + i * 10, 20 + k * 110, ((i * 13) % 20) - 10, 1.6, 10, 1.6, "#6fa8ff");
    }
    pop();
  },
  _zzz(t, sc = 1) {
    // 카메라 쪽을 보는 Z 세 개가 둥실
    push();
    translate(22, -150 * sc, 10);
    rotateY(Math.atan2(Cam.eye[0], Cam.eye[2]));
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.45 + i / 3) % 1;
      push();
      translate(k * 26, -k * 60, 0);
      const s = (0.5 + k * 0.7) * (1 - smoothstep(0.75, 1, k));
      scale(s);
      bx(0, -8, 0, 14, 3, 2, "#6c7bd6");
      bx(0, 8, 0, 14, 3, 2, "#6c7bd6");
      push(); rotateZ(-0.85); bx(0, 0, 0, 3, 20, 2, "#6c7bd6"); pop();
      pop();
    }
    pop();
  },
  _glow(t) {
    push();
    translate(0, -1.2, 0);
    rotateX(HALF_PI);
    noLights();
    fill(255, 236, 140, 120 + Math.sin(t * 4) * 60);
    scale(40 + Math.sin(t * 4) * 4, 32 + Math.sin(t * 4) * 3, 30);
    model(LP.torus);
    pop();
  },

  _needBubble(m, pet, x, z, t) {
    const sc = CONFIG.stages[pet.stage].scale;
    if (m.id !== this.me.id && (this._asleep(m, pet) || pet.sulk)) return;
    const calling = m.id !== this.me.id && Store.calling(m.id) === this.me.id;
    const need = calling ? "me" : pet.hunger < 25 ? "hunger" : pet.clean < 25 ? "clean" : null;
    if (!need) return;
    push();
    translate(x + 30, -200 * sc + Math.sin(t * 3) * 5, z);
    part(LP.ball, -22, 30, 0, 4, 4, 4, "#ffffff");
    part(LP.ball, -14, 20, 0, 6, 6, 6, "#ffffff");
    part(LP.ball, 0, 0, 0, 24, 20, 12, "#ffffff");
    push();
    translate(0, 0, 12);
    if (need === "hunger") { translate(0, 12, 0); drawItem("ramen", 0.6); }
    if (need === "clean") { for (let i = 0; i < 3; i++) part(LP.ball, Math.cos(t * 3 + i * 2) * 8, Math.sin(t * 3 + i * 2) * 6, 0, 5, 5, 5, "#8a7a6a"); }
    if (need === "me") {
      // 나를 찾음: 내 색 하트가 콩닥콩닥
      push(); scale(1 + Math.abs(Math.sin(t * 5)) * 0.18); drawHeart(11, "#ff4f8b"); pop();
      part(LP.ball, 13, -10, 4, 5, 5, 3, this.me.locker); // 내 색 점 = 나를 찾는 중
    }
    if (need === "love") {
      // 금 간 하트
      push(); translate(-3, 0, 0); rotateZ(-0.2); drawHeart(10, m.role === "maknae" ? "#ff4f8b" : "#9aa0b4"); pop();
      bx(0, -2, 6, 2, 16, 2, "#ffffff");
    }
    pop();
    pop();
  },

  _petPose(m, pet, t, isMe) {
    const o = { t, scale: CONFIG.stages[pet.stage].scale, deco: pet.deco, party: Game.birthdayToday(m) };
    if (isMe && this.walk) { o.walk = true; o.bob = true; return o; }
    const low = (k) => pet[k] < 25;
    if (low("clean")) o.dirty = 1 - pet.clean / 25;
    if (m.role === "maknae") {
      if (pet.love < 25) { o.mood = "pout"; o.armL = o.armR = "cross"; }
      else if (low("hunger")) { o.mood = "cry"; }
      else if (pet.love > 70) { o.mood = "happy"; o.bob = true; o.blush = 0.5; }
    } else {
      if (low("hunger")) o.mood = "sleepy";
      if (pet.love < 25) { o.mood = "sleepy"; o.face = Math.sin(t * 0.5) * 0.4; }
    }
    if (this.sel === m.id && !isMe) { o.wave = m.role === "maknae"; o.mood = m.role === "maknae" ? "happy" : o.mood; }
    // 😤 삐짐 > 😴 잠 > 🙋 손짓 > ✨ 접속 중
    const [px, pz] = petSpot(m.id);
    if (isMaknae(m.id) && pet.sulk) {
      o.mood = "pout"; o.armL = o.armR = "cross"; o.face = PI; o.bob = false; o.wave = false; o._sulk = true;
      o.squash = Math.abs(Math.sin(t * 2.2)) * 0.03;
    } else if (this._asleep(m, pet)) {
      // 의자에 앉아서 책상에 엎드려 잠 (칠판 쪽을 보고)
      o.mood = "sleepy"; o.sit = true; o.slump = napPose().slump + Math.sin(t * 1.7) * 0.012; o.face = PI;
      o.headRoll = 0.38; o.look = 0; o.armL = o.armR = "nap"; o.bob = false; o.wave = false; o.hop = 0;
      o._sleep = true;
    } else if (!isMe && Store.calling(m.id) === this.me.id) {
      o.face = Math.atan2(this.pos[0] - px, this.pos[1] - pz);
      o.armR = "wave"; o.wave = true; o.hop = Math.abs(Math.sin(t * 5)) * 6;
      o.mood = m.role === "maknae" ? "happy" : o.mood === "sleepy" ? undefined : o.mood;
      o._call = true;
    }
    if (!isMe && Store.online(m.id) && !o._sulk) o._online = true;
    const r = this.react[m.id];
    if (r) {
      const k = (millis() - r.t0) / 1000;
      if (k > (r.kind === "evolve" ? 3.0 : 2.2)) delete this.react[m.id];
      else {
        if (r.toward && !this._seated(m)) { const [sx, sz] = this._spot(m); o.face = Math.atan2(r.toward[0] - sx, r.toward[1] - sz); }
        if (r.kind === "hug") { o.armL = o.armR = "reach"; o.mood = "happy"; o.blush = 1; o.squash = Math.sin(k * 10) * 0.03; }
        if (r.kind === "poke") { o.armR = k < 0.5 ? "reach" : "down"; o.mood = "happy"; }
        if (r.kind === "poked") {
          o.hop = k < 0.4 ? Math.sin((k / 0.4) * PI) * 22 : 0;
          if (m.role === "unni") { o.mood = k < 0.4 ? "shock" : "annoyed"; if (k > 0.6) o.armR = "middle"; }
          else { o.mood = "happy"; o.blush = 1; o.bob = true; }
        }
        if (r.kind === "shake") { o.armR = "reach"; o.armL = "down"; o.look = Math.sin(k * 30) * 0.05; }
        if (r.kind === "woken") {
          o.sit = true; o.face = PI; o._sleep = k > 1.6; o.armL = o.armR = "nap";
          const up = Math.sin(Math.min(1, k / 1.6) * PI);
          o.slump = napPose().slump * (1 - up * 0.75);
          o.headRoll = Math.sin(k * 26) * 0.18 * (1 - k / 2.2);
          o.mood = k < 1.3 ? "shock" : "sleepy";
          o.look = Math.sin(k * 20) * 0.2;
        }
        if (r.kind === "eat") { o.armR = "hold"; o.hop = Math.abs(Math.sin(k * 9)) * 12; o.mood = "happy"; }
        if (r.kind === "clean") { o.spin = k * 9; o.mood = "happy"; }
        if (r.kind === "love") { o.hop = Math.abs(Math.sin(k * 7)) * 18; o.mood = "happy"; o.blush = 1; }
        if (r.kind === "level") { o.hop = Math.abs(Math.sin(k * 6)) * 30; o.armsUp = true; o.mood = "happy"; }
        if (r.kind === "stir") { o._sleep = true; o.sit = true; o.face = PI; o.mood = "sleepy"; o.armL = o.armR = "nap"; o.slump = napPose().slump * (1 - Math.sin(Math.min(1, k) * PI) * 0.6); o.headRoll = 0.38; o.look = Math.sin(k * 8) * 0.2; o.hop = 0; }
        if (r.kind === "clap") { o.armL = o.armR = "clap"; o.hop = Math.abs(Math.sin(k * 10)) * 6 * (1 - k / 2.2); }
        if (r.kind === "tilt") { o.headRoll = (r.dir || 1) * 0.35 * Math.sin(Math.min(1, k * 3) * HALF_PI); o.mood = "happy"; o.blush = r.long ? 0.8 : 0; if (k > (r.long ? 1.8 : 0.8)) delete this.react[m.id]; }
        if (r.kind === "high5") { o.armR = "up"; o.armL = k < 0.5 ? "up" : "down"; o.hop = Math.abs(Math.sin(k * 6)) * 26 * (1 - k / 2.2); o.mood = "happy"; o.blush = 0.6; }
        if (r.kind === "prank") {
          o.mood = "shock"; o.hop = k < 0.6 ? Math.sin((k / 0.6) * PI) * 40 : 0; o.armsUp = k < 1.2;
          if (r.item === "balloon") o.dirty = Math.max(o.dirty || 0, 0.6 * (1 - k / 2.2));
          if (k > 1.2) o.mood = "annoyed";
        }
        if (r.kind === "annoyed") { o.face = k < 0.9 ? Math.min(PI, k * 8) : Math.max(0.7, PI - (k - 0.9) * 6); o.armR = k > 0.9 ? "middle" : "down"; o.mood = "annoyed"; }
        if (r.kind === "evolve") {
          if (k > 3.0) delete this.react[m.id];
          const rise = smoothstep(0.3, 1.0, k) * (1 - smoothstep(1.5, 1.8, k));
          o.hop = rise * 70 + (k > 1.8 ? Math.abs(Math.sin((k - 1.8) * 7)) * 16 * (1 - smoothstep(2.4, 3, k)) : 0);
          o.spin = smoothstep(0.3, 1.7, k) * TAU * 2; // 두 바퀴 빙글
          o.stage = k < 1.1 ? r.from : r.to; // 번쩍하는 순간 옷이 바뀜
          o.armsUp = k > 0.5;
          o.mood = k < 0.3 ? "shock" : "happy";
          o.blush = 1;
          o.scale = lerp(CONFIG.stages[r.from].scale, CONFIG.stages[r.to].scale, smoothstep(1.0, 1.3, k));
          o._evolveK = k;
        }
      }
    }
    return o;
  },
});

// 각도를 가장 짧은 쪽으로 부드럽게
function lerpAngle(a, b, k) {
  let d = ((b - a + PI) % TAU + TAU) % TAU - PI;
  return a + d * k;
}
