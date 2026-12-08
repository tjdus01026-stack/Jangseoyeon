// =====================================================================
// game.js — 장면 전환, 카메라 켜기, 산타 레이드 일정, 설정창
// =====================================================================

const Game = {
  scenes: {},
  current: null,
  name: "",

  register(name, scene) {
    this.scenes[name] = scene;
  },
  // iris: 동그랗게 닫혔다 열리는 전환
  go(name, params = {}, iris = false) {
    const doGo = () => {
      if (this.current && this.current.exit) this.current.exit();
      this.closeViewer();
      if (this._mailEl) { this._mailEl.remove(); this._mailEl = null; }
      document.body.style.cursor = "";
      Sensors.clearListeners();
      UI.clear();
      FX.clear();
      SND.stopLoops();
      this.name = name;
      this.current = this.scenes[name];
      Sensors.needHands(name === "play");
      this.current.enter(params);
      if (iris) setTimeout(() => UI.irisOpen(), 60);
    };
    if (iris) UI.irisClose(doGo);
    else doGo();
  },
  draw(dt) {
    if (Henshin.active) { Henshin.draw(dt); return; } // 학년 변신 중엔 화면 전체가 변신 장면
    if (this.current) this.current.draw(dt);
    if (this.viewer && this.viewer.vp) this.viewer.vp.update();
  },

  // ------------------------------------------------------------
  // 영상 보기 (어느 장면에서든 위에 뜸)
  // ------------------------------------------------------------
  async viewVideo(v, theme, onClose) {
    this.closeViewer();
    const me = Store.me;
    theme = theme || themeFor(me.id, v.from);
    const clip = v.clipId ? await Store.getClip(v.clipId) : null;
    const first = v.to === me.id && !v.opened;
    if (first) Store.openVideo(v.id);
    SND.stopSong();
    const ov = document.createElement("div");
    ov.className = "viewer theme-" + theme;
    UI.root.appendChild(ov);
    const vp = new VPlayer(clip || { game: v.game }, { theme, fromId: v.from, toId: v.to, w: 640, h: 480, audible: true });
    ov.appendChild(vp.pg.elt);
    vp.pg.elt.style.display = "block";
    const row = UI.el("div", "row", "", ov);
    UI.button("↺", () => vp.restart(), "icon white", row);
    // 📹 답장하기: 내 얼굴로 영상 답장 → 보낸 친구 사물함에 (그 친구 버전으로 꾸며져서)
    if (v.to === me.id && v.from !== me.id) {
      const rb = UI.button(`📹 ${memberById(v.from).name}한테 답장`, () => { this.closeViewer(); this.recordLetter(v.from, { replyTo: v.id, onDone: onClose }); }, "pink", row);
      rb.classList.add("replybtn");
    }
    // 📸 지금 장면 캡처해서 카톡으로 (보낸 친구한테 / 내가 보낸 거면 받은 친구한테)
    if (v.from !== me.id || (v.to && v.to !== "all" && v.to !== me.id)) {
      UI.button("📸 캡처해서 카톡", () => {
        SND.shutter();
        ov.classList.remove("snapflash"); void ov.offsetWidth; ov.classList.add("snapflash");
        const img = Talk.snap(vp, v);
        if (img) {
          const th = UI.el("img", "snapthumb", "", ov);
          th.src = img;
          setTimeout(() => th.remove(), 1600);
        }
      }, "white talkbtn snapbtn", row);
    }
    UI.button("✕", () => { this.closeViewer(); onClose && onClose(); }, "icon white", row);
    this.viewer = { ov, vp };
  },

  // ------------------------------------------------------------
  // 📹 영상 편지 (게임이 아니어도) — 친구 앞에서 / 답장으로
  //   뚜뚜한테는 사랑 버전, 다른 친구들한테는 웃긴 버전으로 도착 (받는 쪽에서 꾸며짐)
  // ------------------------------------------------------------
  async recordLetter(toId, o = {}) {
    if (this._letter) return;
    const to = memberById(toId), me = Store.me;
    if (!(await this.ensureCamera())) return;
    SND.stopSong();
    const ov = UI.el("div", "letterrec " + (isMaknae(toId) ? "love" : "funny"), "");
    ov.innerHTML = `
      <div class="lr-card">
        <div class="lr-head">${Portraits.img(to, "lr-face")}<div><b>${to.name}</b>한테 ${o.replyTo ? "답장" : "영상 편지"}<div class="sub">${isMaknae(toId) ? "💗 사랑 버전으로 꾸며져서 도착해" : "🤣 웃긴 버전으로 꾸며져서 도착해"}</div></div></div>
        <div class="lr-stage"><div class="lr-count"></div><div class="lr-rec"><span class="dot"></span><span class="t">0.0</span> / 10초</div><div class="lr-bar"><i></i></div></div>
        <div class="row lr-btns"></div>
      </div>`;
    this._letter = { ov };
    UI.showPip(true, true);
    const stage = ov.querySelector(".lr-stage"), btns = ov.querySelector(".lr-btns");
    const close = () => { ov.remove(); this._letter = null; UI.showPip(Sensors.camOn, false); if (this.name === "school") SND.playSong("school"); };
    const cancel = UI.button("✕ 그만", () => { if (this._letter && this._letter.rec) { this._letter.rec.stop(); Recorder.session = null; } close(); o.onDone && o.onDone(); }, "white small", btns);
    const go = UI.button("● 녹화 시작", () => start(), "big pink pulse", btns);
    const start = () => {
      go.remove();
      const cnt = ov.querySelector(".lr-count");
      let n = 3;
      cnt.textContent = n; SND.tick && SND.tick();
      const iv = setInterval(() => {
        n--;
        if (n > 0) { cnt.textContent = n; SND.pop(); return; }
        clearInterval(iv);
        cnt.textContent = "";
        rec();
      }, 700);
    };
    const rec = () => {
      const r = Recorder.start();
      this._letter.rec = r;
      stage.classList.add("on");
      SND.shutter();
      const offs = [
        Sensors.on("tilt", (d) => Recorder.mark("tilt", { dir: d.dir })),
        Sensors.on("clap", (d) => Recorder.mark("clap", { x: d.x, y: d.y })),
        Sensors.on("swear", (d) => Recorder.mark("swear", {}, d.at)),
      ];
      let blowing = false;
      const t0 = millis();
      const tick = setInterval(() => {
        const b = Sensors.m.blow;
        if (b > 0.25 && !blowing) { blowing = true; Recorder.mark("blowStart", { s: +b.toFixed(2) }); }
        if (b < 0.1 && blowing) { blowing = false; Recorder.mark("blowEnd"); }
        const sec = (millis() - t0) / 1000;
        ov.querySelector(".lr-rec .t").textContent = sec.toFixed(1);
        ov.querySelector(".lr-bar i").style.width = Math.min(100, sec * 10) + "%";
        if (sec >= 10) send();
      }, 100);
      const send = async () => {
        if (!this._letter || this._letter.sending) return;
        this._letter.sending = true;
        clearInterval(tick);
        offs.forEach((f) => f());
        stop.remove(); cancel.remove();
        const res = await r.stop();
        Recorder.session = null;
        if (!res.blob) { close(); return UI.toast("녹화가 안 됐어 😢 다시 해 봐"); }
        const clip = { data: await blobToDataURL(res.blob), events: res.events, track: res.track, duration: res.duration, game: "letter", motion: "react" };
        await Store.sendVideo({ from: me.id, to: toId, game: "letter", motion: "react", kind: o.replyTo ? "reply" : "letter", replyTo: o.replyTo }, clip);
        await Store.carePet(toId, { heart: CONFIG.heart.reply }, 0, me.id, "letter");
        close();
        SND.sparkle();
        UI.toast(`💌 ${to.name} 사물함에 쏙 · ${isMaknae(toId) ? "사랑 버전" : "웃긴 버전"}으로 도착할 거야`, 3000);
        o.onDone && o.onDone();
      };
      const stop = UI.button("■ 보내기", send, "big pink", btns);
    };
  },
  _startReply(v, ov) {
    const from = memberById(v.from);
    const rec = Recorder.start();
    const offs = [
      Sensors.on("tilt", (d) => Recorder.mark("tilt", { dir: d.dir })),
      Sensors.on("clap", (d) => Recorder.mark("clap", { x: d.x, y: d.y })),
      Sensors.on("swear", (d) => Recorder.mark("swear", {}, d.at)),
    ];
    let blowing = false;
    const blowT = setInterval(() => {
      const b = Sensors.m.blow;
      if (b > 0.25 && !blowing) { blowing = true; Recorder.mark("blowStart", { s: +b.toFixed(2) }); }
      if (b < 0.1 && blowing) { blowing = false; Recorder.mark("blowEnd"); }
    }, 100);
    const chip = UI.el("div", "replyrec", `<span class="dot"></span><span class="txt">보는 얼굴이 ${from.name}한테 답장으로 가</span>`, ov);
    const r = { v, rec, offs, blowT, chip, cancel: false };
    UI.button("🙈 이번엔 안 보내기", () => { r.cancel = true; chip.classList.add("off"); chip.querySelector(".txt").textContent = "답장 안 보냄"; }, "white small", chip);
    this._reply = r;
    UI.showPip(true, false);
  },
  async _finishReply() {
    const r = this._reply;
    if (!r) return;
    this._reply = null;
    r.offs.forEach((f) => f());
    clearInterval(r.blowT);
    const res = await r.rec.stop();
    Recorder.session = null;
    if (r.cancel || !res.blob || res.duration < 2) return;
    const me = Store.me;
    const clip = { data: await blobToDataURL(res.blob), events: res.events, track: res.track, duration: res.duration, game: "reply", motion: "react" };
    await Store.sendVideo({ from: me.id, to: r.v.from, game: "reply", motion: "react", kind: "reply", replyTo: r.v.id }, clip);
    // 답장도 그 친구 캐릭터한테 내 하트 조금
    await Store.carePet(r.v.from, { heart: CONFIG.heart.reply }, 0, me.id, "reply");
    const n = Store.rally(me.id, r.v.from);
    UI.toast(`📩 내 표정이 ${memberById(r.v.from).name}한테 답장으로 갔어 · 주고받은 지 ${n}번째`, 3000);
  },
  closeViewer() {
    if (!this.viewer) return;
    this._finishReply();
    this.viewer.vp.dispose();
    this.viewer.ov.remove();
    this.viewer = null;
    if (this.name === "school") SND.playSong("school");
  },

  // 접속 신호 (20초마다 '나 켜 있음') → 친구 화면에서 내 캐릭터가 깨어 있음 ✨
  startBeat() {
    if (this._beat) return;
    Store.beat();
    this._beat = setInterval(() => { if (!document.hidden) Store.beat(); }, CONFIG.presence.beatMs);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) Store.beat(); });
  },

  // ------------------------------------------------------------
  // 편지 도착! (사물함에 안 가도 웹 켜자마자 봉투가 뜸)
  // ------------------------------------------------------------
  _mailSkip: new Set(),
  checkMail() {
    const me = Store.me;
    if (!me || this.viewer || this._mailEl || this._letter) return;
    const list = Store.inbox(me.id).filter((v) => !v.opened && !this._mailSkip.has(v.id));
    if (!list.length) return;
    const v = list[0];
    const from = memberById(v.from);
    const theme = themeFor(me.id, v.from);
    const love = isMaknae(me.id); // 뚜뚜한테는 사랑의 편지, 다른 친구들한테는 똥 편지
    const kindIcon = v.kind === "reply" ? "📩 답장" : v.kind === "letter" ? "📹 영상 편지" : v.kind === "prank" ? "🤣 장난" : "🎮 놀이 영상";
    const el = document.createElement("div");
    el.className = "mail2 " + (love ? "love" : "poop");
    el.innerHTML = `<div class="m2-bg"></div>
      <div class="m2-obj">
        <div class="m2-stamp">${Portraits.img(from, "m2-face")}<b>${from.name}</b><span class="m2-kind">${kindIcon}${list.length > 1 ? ` +${list.length - 1}` : ""}</span></div>
      </div>`;
    UI.root.appendChild(el);
    this._mailEl = el;
    SND.init();
    const obj = el.querySelector(".m2-obj");
    MailFX.start(love ? "love" : "poop", obj);
    if (love) { SND.sparkle(); setTimeout(() => SND.heartbeat(), 500); setTimeout(() => SND.sparkle(), 1100); }
    else { SND.swish(); setTimeout(() => { SND.fart(); UI.shake(); }, 600); setTimeout(() => SND.pop(), 900); }
    const close = () => { MailFX.stop(); el.remove(); this._mailEl = null; };
    obj.onclick = () => {
      if (el.classList.contains("opening")) return;
      SND.click();
      el.classList.add("opening");
      MailFX.open();
      if (love) SND.sparkle(); else SND.splash();
      setTimeout(() => {
        close();
        this.viewVideo(v, theme, () => setTimeout(() => this.checkMail(), 400));
      }, love ? 900 : 750);
    };
    // ✕ : 나중에 보기 (사물함에 그대로 남아 있음)
    const x = UI.button("✕", () => { list.forEach((q) => this._mailSkip.add(q.id)); close(); UI.toast("사물함에 넣어 뒀어 · 나중에 봐"); }, "icon white m2-x", obj);
    x.title = "나중에 보기";
  },

  // ⏰ 깨우기 · 🙌 하이파이브 · 🤗 안아주기 · 👉 콕 — 켜자마자 한 장씩 보여 주고, 같은 걸로 되돌려 줄 수 있음
  checkNotes(onDone) {
    // 이미 한 장 떠 있으면 기다렸다가 같이 끝냄 (두 장 겹치지 않게)
    this._noteWait = this._noteWait || [];
    if (onDone) this._noteWait.push(onDone);
    if (this._noteEl && document.body.contains(this._noteEl)) return;
    const me = Store.me;
    const list = me ? Store.notes(me.id) : [];
    if (!list.length) { const w = this._noteWait; this._noteWait = []; this._noteEl = null; w.forEach((f) => f()); return; }
    const n = list[0];
    const from = memberById(n.from);
    const info = {
      wake: ["⏰", `${from.name}${josa(from.name, "이가", "가")} 자는 너를 흔들어 깨웠어!`, "😪 일어났어 → 나도 깨우기"],
      high5: ["🙌", `${from.name}${josa(from.name, "이가", "가")} 하이파이브 하고 갔어`, "🙌 나도 하이파이브"],
      hug: ["🤗", `${from.name}${josa(from.name, "이가", "가")} 꼭 안아 주고 갔어`, "🤗 나도 안아 주기"],
      poke: ["👉", `${from.name}${josa(from.name, "이가", "가")} 콕 찌르고 도망감`, "👉 나도 콕"],
      came: ["", `${from.name}${josa(from.name, "이가", "가")} 네 카톡 보고 들어왔어 · 둘 다 하트 +${CONFIG.heart.talk}`, "카톡 이어가기"],
    }[n.kind];
    const el = this._noteEl = UI.el("div", "notepop " + n.kind, `<div class="np-icon">${info[0]}</div>${Portraits.img(from, "np-face")}<div class="np-txt">${info[1]}</div>`);
    n.kind === "wake" ? SND.bell() : SND.pop();
    const row = UI.el("div", "row", "", el);
    const done = async (back) => {
      if (back && n.kind === "came") { Talk.send("again", { to: n.from }); back = false; } // 공유창은 누른 그 순간에 열어야 해서 먼저
      el.remove();
      await Store.openVideo(n.id);
      if (back) { await Store.sendNote(me.id, n.from, n.kind); UI.toast(`${info[0]} ${from.name}한테 보냈어`); }
      this._noteEl = null;
      setTimeout(() => this.checkNotes(), 250);
    };
    UI.button(info[2], () => done(true), "pink small", row);
    UI.button("확인", () => done(false), "white small", row);
  },

  async ensureCamera() {
    SND.init();
    if (!Sensors.camOn) {
      UI.toast("📷 카메라 켜는 중… 위쪽 권한 창에서 '허용'", 4000);
      await Sensors.start({ cam: true, mic: true });
    } else if (!Sensors.micOn) await Sensors.retryMic(); // 카메라만 켜져 있으면 마이크도 다시 시도
    Sensors._wakeAudio();
    if (Sensors.camOn && !Sensors.micOn) setTimeout(() => UI.micHelp(), 600);
    if (!Sensors.camOn) {
      UI.cameraHelp();
      return false;
    }
    UI.showPip(true, UI.pip.classList.contains("big"));
    return true;
  },

  // ------------------------------------------------------------
  // 산타 레이드: 12월 24일 20시 ~ 12월 25일 끝까지 (뚜뚜 생일)
  // ------------------------------------------------------------
  raidWindow() {
    const now = new Date(Store.now());
    const y = now.getMonth() === 11 ? now.getFullYear() : now.getFullYear();
    const open = new Date(y, 11, 24, 20).getTime(), close = new Date(y, 11, 26).getTime();
    return { open: now.getTime() >= open && now.getTime() < close, year: y, id: `santa-${y}` };
  },
  activeRaid() {
    const w = this.raidWindow();
    const r = Store.raids.find((x) => x.forceOpen && x.status !== "done") || Store.raid(w.id);
    if (r && (r.forceOpen || w.open)) return r;
    return null;
  },
  async ensureRaid(force = false) {
    const w = this.raidWindow();
    const id = force ? `santa-test-${Date.now().toString(36)}` : w.id;
    if (!force && !w.open) return null;
    return Store.ensureRaid({ id, owner: CONFIG.center, maxHp: CONFIG.raid.hp, forceOpen: force });
  },
  // 생일인 사람 (오늘)
  birthdayToday(m) {
    const d = new Date(Store.now());
    const [mm, dd] = m.birthday.split("-").map(Number);
    return d.getMonth() + 1 === mm && d.getDate() === dd;
  },

  // ------------------------------------------------------------
  // 설정창
  // ------------------------------------------------------------
  openSettings() {
    if (this._set) return this._closeSet();
    const p = document.createElement("div");
    p.className = "panel";
    p.id = "settings";
    p.style.zIndex = 50;
    this._set = p;
    UI.root.appendChild(p);
    p.innerHTML = `<h2>설정</h2><p class="sub">저장: ${Store.mode === "firebase" ? "넷이 같이 쓰는 교실 (Firebase 연결됨)" : Store.fbError ? "연결 안 됨 → 이 기기에만 저장 중 (" + Store.fbError + ")" : "이 브라우저에만 (혼자 시연용)"}</p>`;
    const row = (title) => {
      const r = document.createElement("div");
      r.style.margin = "10px 0";
      r.innerHTML = `<div class="sub">${title}</div>`;
      p.appendChild(r);
      return r;
    };
    // 넷이 같이 쓰는 중이면 시연용 버튼(코인·시간·하트 조작, 교실 지우기)은 주소 끝에 ?demo 붙였을 때만
    const demo = Store.mode !== "firebase" || /[?&]demo/.test(location.search);
    const drow = (title) => (demo ? row(title) : document.createElement("div"));
    const r1 = row(Store.mode === "firebase" ? "나는 누구? (이 기기 주인)" : "나는 누구? (한 기기로 시연할 때 바꿔 가며)");
    CONFIG.members.forEach((m) =>
      UI.button(m.name, () => { Store.setMe(m.id); this._closeSet(); this.go("school", {}, true); }, "small " + (Store.settings.me === m.id ? "on" : ""), r1)
    );
    const r2 = row("센서 · 소리");
    UI.button(UI.debugOn ? "센서 숫자 끄기" : "센서 숫자 보기 (0 키)", () => { UI.toggleDebug(); this._closeSet(); }, "small", r2);
    UI.button("입 모양 다시 맞추기", () => { this._closeSet(); this.go("intro", { calib: true }); }, "small", r2);
    UI.button(SND.muted ? "소리 켜기" : "소리 끄기", () => { SND.setMuted(!SND.muted); this._closeSet(); }, "small", r2);
    const r2b = row(`🎤 마이크 감도 (후후·박수) : ${Sensors.micGain.toFixed(2)}배`);
    UI.button("➕ 더 잘 잡히게", () => { Sensors.setMicGain(Sensors.micGain * 1.5); this._closeSet(); this.openSettings(); }, "small", r2b);
    UI.button("➖ 덜 민감하게", () => { Sensors.setMicGain(Sensors.micGain / 1.5); this._closeSet(); this.openSettings(); }, "small", r2b);
    const r3 = drow("시연용");
    UI.button("⏩ 시간 6시간 빨리 감기", () => { Store.settings.timeShift += 6 * 3600000; Store.saveSettings(); this._closeSet(); this.go("school"); }, "small", r3);
    UI.button("🪙 코인 +100", async () => { await Store.addCoins(Store.me.id, 100); this._closeSet(); this.go(this.name); }, "small", r3);
    UI.button("🎅 산타 레이드 열기", async () => { await this.ensureRaid(true); this._closeSet(); this.go("school"); }, "small", r3);
    const r3b = drow(`👯 친구 접속 흉내 (같이 있음 · 하이파이브 시연) : ${Store.settings.fake ? memberById(Store.settings.fake).name : "끔"}`);
    CONFIG.members.filter((m) => m.id !== (Store.me && Store.me.id)).forEach((m) =>
      UI.button(m.name, () => { Store.settings.fake = Store.settings.fake === m.id ? null : m.id; Store.saveSettings(); this._closeSet(); this.go(this.name); }, "small " + (Store.settings.fake === m.id ? "on" : ""), r3b));
    const r3c = drow("시연용 상태 만들기");
    UI.button("💔 하트 칸 비우기 (손짓 보기)", async () => {
      for (const m of CONFIG.members) { const h = Object.assign({}, Store.pet(m.id).hearts); for (const f of Object.keys(h)) h[f] = 20; await Store.patchPet(m.id, { hearts: h, at: Store.now(), hunger: Store.pet(m.id).hunger, clean: Store.pet(m.id).clean }); }
      this._closeSet(); this.go("school");
    }, "small", r3c);
    UI.button("💗 하트 거의 채우기", async () => {
      for (const m of CONFIG.members) { const h = Object.assign({}, Store.pet(m.id).hearts); for (const f of Object.keys(h)) h[f] = 90; await Store.patchPet(m.id, { hearts: h, hunger: 80, clean: 80, at: Store.now() }); }
      this._closeSet(); this.go("school");
    }, "small", r3c);
    UI.button("시간 되돌리기", () => { Store.settings.timeShift = 0; Store.saveSettings(); this._closeSet(); this.go("school"); }, "small", r3);
    const r4 = row("");
    if (Store.mode === "local")
      UI.button("이 기기 데이터 전부 지우기", async () => {
        if (!confirm("캐릭터, 코인, 영상이 전부 지워져요.")) return;
        await Store.resetLocal();
        location.reload();
      }, "small red", r4);
    else if (demo)
      UI.button("모두의 교실 처음부터 (테스트 기록 지우기)", async () => {
        if (!confirm("넷이 같이 쓰는 교실이 처음 상태로 돌아가요. 캐릭터, 코인, 영상, 쪽지가 모든 기기에서 지워지고 되돌릴 수 없어요.")) return;
        if (!confirm("정말 지울까? 친구들이 이미 쓰고 있으면 걔네 기록도 사라져.")) return;
        UI.toast("지우는 중…", 4000);
        await Store.resetShared();
        location.reload();
      }, "small red", r4);
    UI.button("닫기", () => this._closeSet(), "small", r4);
  },
  _closeSet() {
    if (this._set) this._set.remove();
    this._set = null;
  },
};
