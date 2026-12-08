// =====================================================================
// ui.js — 3D 화면 위 버튼·게이지·코인·카메라 미니화면·화면 전환
// =====================================================================

const UI = {
  sceneEls: [],
  tags: new Map(),
  pipOn: false,
  debugOn: false,

  init() {
    this.root = document.getElementById("ui");
    this.toasts = this._mk("div", "", "", this.root, false);
    this.toasts.id = "toasts";
    this.pip = this._mk("canvas", "hidden", "", this.root, false);
    this.pip.id = "pip";
    this.pip.width = 240;
    this.pip.height = 180;
    this.pipCtx = this.pip.getContext("2d");
    this.stat = this._mk("div", "hidden", "", this.root, false);
    this.stat.id = "status";
    // 마이크 칩을 누르면 이유랑 고치는 법
    this.stat.addEventListener("click", (e) => { if (e.target.closest("span") && /마이크/.test(e.target.textContent) && !(Sensors.micOn && !Sensors.micSilent)) this.micHelp(); });
    this.debug = this._mk("div", "hidden", "", this.root, false);
    this.debug.id = "debug";
    this.iris = this._mk("div", "", "", document.body, false);
    this.iris.id = "iris";
    const gear = this._mk("button", "btn white small gearbtn", "설정", this.root, false);
    gear.id = "gear";
    gear.onclick = () => Game.openSettings();
    this.debugOn = !!Store.settings.debug;
  },

  _mk(tag, cls, html, parent, track = true) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    (parent || this.root).appendChild(e);
    if (track) this.sceneEls.push(e);
    return e;
  },
  el(tag, cls, html, parent) {
    return this._mk(tag, cls, html, parent, !parent);
  },
  clear() {
    this.sceneEls.forEach((e) => e.remove());
    this.sceneEls = [];
    this.tags.clear();
  },
  button(text, onClick, cls = "", parent) {
    const b = this.el("button", "btn " + cls, text, parent);
    b.onclick = (e) => { e.stopPropagation(); SND.init(); SND.click(); onClick && onClick(e); };
    return b;
  },
  panel(html, cls = "") { return this.el("div", "panel " + cls, html); },
  toast(msg, ms = 2200) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    this.toasts.appendChild(t);
    setTimeout(() => t.remove(), ms);
  },
  popAt(x, y, html, cls = "") {
    const e = document.createElement("div");
    e.className = "pop " + cls;
    e.style.left = x + "px";
    e.style.top = y + "px";
    e.innerHTML = html;
    this.root.appendChild(e);
    setTimeout(() => e.remove(), 1100);
  },

  // ---------- 상단: 나 + 코인 ----------
  topBar() {
    const me = Store.me;
    const bar = this.el("div", "topbar", "");
    if (me) this.el("div", "me", `${Portraits.img(me, "dot face")}${me.name}`, bar);
    const coin = this.el("div", "coins", "", bar);
    const upd = () => { coin.innerHTML = `코인 <b>${Store.player(me ? me.id : "").coins || 0}</b>`; };
    upd();
    coin.upd = upd;
    this._coinEl = coin;
    return bar;
  },
  coinFly(n, x = window.innerWidth / 2, y = window.innerHeight / 2) {
    for (let i = 0; i < Math.min(12, Math.ceil(n / 4)); i++) {
      setTimeout(() => {
        const e = document.createElement("div");
        e.className = "coinfly";
        e.textContent = "🪙";
        e.style.left = x + (Math.random() - 0.5) * 120 + "px";
        e.style.top = y + (Math.random() - 0.5) * 60 + "px";
        this.root.appendChild(e);
        SND.coin();
        setTimeout(() => e.remove(), 900);
      }, i * 70);
    }
    setTimeout(() => this._coinEl && this._coinEl.upd(), 900);
  },

  // ---------- 게이지 : 1줄 🍙 밥 · 🫧 청결 / 2줄 💗 하트 3칸 (친구마다 한 칸) ----------
  gauges(parent, ownerId) {
    const box = this.el("div", "gauges", "", parent);
    const care = this.el("div", "g care", "", box);
    const rows = {};
    for (const [k, icon, col] of [["hunger", "밥", "#ffb03a"], ["clean", "청결", "#4cc9f0"]]) {
      const r = this.el("div", "half", `<span class="ic">${icon}</span><div class="bar"><div class="fill" style="background:${col}"></div></div>`, care);
      rows[k] = r;
    }
    const hb = this.el("div", "hearts", "", box);
    const slots = {};
    const me = Store.me ? Store.me.id : null;
    for (const f of Store.friendsOf(ownerId)) {
      const fm = memberById(f);
      const cid = "hc" + ownerId + f + Math.random().toString(36).slice(2, 6);
      const el = this.el("div", "slot" + (f === me ? " mine" : ""), `
        <svg viewBox="-2.5 -2.5 37 34" class="hs"><defs><clipPath id="${cid}"><rect x="0" y="29" width="32" height="0"/></clipPath></defs>
          <path d="M16 28 C 6 20 0 14 0 8 C 0 3 4 0 8 0 C 12 0 14 2 16 5 C 18 2 20 0 24 0 C 28 0 32 3 32 8 C 32 14 26 20 16 28 Z" fill="#eee3ea" stroke="${fm.locker}" stroke-width="2.2"/>
          <path clip-path="url(#${cid})" d="M16 28 C 6 20 0 14 0 8 C 0 3 4 0 8 0 C 12 0 14 2 16 5 C 18 2 20 0 24 0 C 28 0 32 3 32 8 C 32 14 26 20 16 28 Z" fill="#ff4f8b"/></svg>
        <span class="who"><i style="background:${fm.locker}"></i>${f === me ? "나" : fm.name}</span>`, hb);
      slots[f] = { el, rect: el.querySelector("rect") };
    }
    box.set = (pet) => {
      for (const k of Object.keys(rows)) {
        rows[k].querySelector(".fill").style.width = pet[k] + "%";
        rows[k].classList.toggle("low", pet[k] < 25);
      }
      for (const [f, o] of Object.entries(slots)) {
        const v = pet.hearts[f] || 0;
        o.rect.setAttribute("y", 29 - (v / 100) * 29);
        o.rect.setAttribute("height", (v / 100) * 29);
        o.el.classList.toggle("full", v >= CONFIG.fullAt);
        o.el.classList.toggle("empty", v < 25);
      }
    };
    return box;
  },

  tag(id, html, onClick, cls = "") {
    const t = this.el("div", "tag " + cls, html);
    if (onClick) { t.classList.add("click"); t.onclick = (e) => { e.stopPropagation(); SND.init(); SND.click(); onClick(); }; }
    else t.style.pointerEvents = "none";
    this.tags.set(id, t);
    return t;
  },
  place(id, x, y, z) {
    const t = this.tags.get(id);
    if (!t) return;
    const p = Cam.project(x, y, z);
    t.style.display = p.visible ? "" : "none";
    t.style.left = p.x + "px";
    t.style.top = p.y + "px";
  },

  // ---------- 화면 전환: 동그랗게 닫히고 열림 ----------
  irisClose(cb, ms = 520) {
    this.iris.className = "close";
    SND.swish();
    setTimeout(() => cb && cb(), ms);
  },
  irisOpen() {
    this.iris.className = "open";
  },

  // ---------- 움직임 효과 ----------
  shake() {
    document.body.classList.remove("shake");
    void document.body.offsetWidth;
    document.body.classList.add("shake");
    setTimeout(() => document.body.classList.remove("shake"), 360);
  },
  flashScreen(col) {
    const e = document.createElement("div");
    e.className = "flash";
    e.style.background = col;
    this.root.appendChild(e);
    setTimeout(() => e.remove(), 500);
  },
  ringCountdown(sec, done) {
    const e = this.el("div", "ring passthru", "");
    e.style.setProperty("--d", sec + "s");
    for (let i = 0; i < sec; i++) setTimeout(() => SND.tick(), i * 1000);
    setTimeout(() => { e.remove(); done && done(); }, sec * 1000);
  },

  // ---------- 카메라 미니화면 ----------
  showPip(on, big = false) {
    this.pipOn = on;
    this.pip.classList.toggle("hidden", !on);
    this.pip.classList.toggle("big", big);
    this.stat.classList.toggle("hidden", !on);
    this.stat.classList.toggle("big", big);
  },
  drawStatus() {
    if (!this.pipOn) return;
    const S = Sensors.status;
    const chip = (label, ok, warn) => `<span class="${ok ? "ok" : warn ? "warn" : "bad"}">${ok ? "●" : warn ? "◌" : "✕"} ${label}</span>`;
    const face = S.face === "ready" && Sensors.m.hasFace;
    const html =
      chip("카메라", S.cam === "on", S.cam === "asking") +
      chip(face ? "얼굴" : S.face === "loading" ? "얼굴 준비 중" : S.face === "error" ? "얼굴 모델 실패" : "얼굴 안 보임", face, S.face === "loading" || S.face === "ready") +
      chip(Sensors.m.hands ? "손" : S.hand === "loading" ? "손 준비 중" : S.hand === "error" ? "손 대신 움직임" : "손 안 보임", Sensors.m.hands > 0, S.hand !== "off") +
      chip(S.mic === "on" ? (Sensors.micSilent ? "마이크 소리 없음" : SND.ctx && SND.ctx.state === "suspended" ? "마이크 (화면 한 번 클릭)" : "마이크") : S.mic === "asking" ? "마이크 켜는 중" : S.mic === "system" ? "마이크 맥에서 막힘" : S.mic === "denied" ? "마이크 막힘" : "마이크 꺼짐", S.mic === "on" && !Sensors.micSilent, S.mic === "asking" || Sensors.micSilent);
    if (html !== this._statHtml) { this._statHtml = html; this.stat.innerHTML = html; }
  },
  // 🎤 마이크가 안 될 때: 이유별 안내 + 다시 켜 보기
  micHelp() {
    if (document.querySelector(".michelp")) return;
    const S = Sensors.status.mic;
    const [title, how] =
      S === "system" ? ["맥이 크롬의 마이크를 막고 있어", "크롬 사이트 권한은 허용인데, 맥 설정에서 크롬이 꺼져 있어.<br><b>시스템 설정 → 개인정보 보호 및 보안 → 마이크 → Google Chrome 켜기</b><br>켠 다음 <b>크롬을 완전히 껐다 켜야(⌘Q)</b> 적용돼."]
      : S === "denied" ? ["크롬에서 마이크가 막혀 있어", "주소창 왼쪽 <b>ⓘ / 설정 아이콘 → 마이크 → 허용</b>으로 바꾸고 <b>새로고침</b> 해 줘.<br>그래도 안 되면 <b>chrome://settings/content/microphone</b> 에서 이 주소가 '차단'에 있는지 확인."]
      : S === "busy" ? ["다른 앱이 마이크를 쓰고 있어", "줌·디스코드·페이스타임·다른 크롬 탭을 끄고 다시 눌러 줘."]
      : S === "nodevice" ? ["마이크를 못 찾았어", "맥 <b>시스템 설정 → 사운드 → 입력</b>에서 마이크가 선택돼 있는지 확인해 줘."]
      : Sensors.micSilent ? ["마이크는 켜졌는데 소리가 0이야", "1) 화면을 한 번 클릭해 줘 (크롬은 클릭 전엔 소리를 막아)<br>2) <b>시스템 설정 → 사운드 → 입력</b>에서 맞는 마이크 + 입력 음량 확인<br>3) 맥 설정 <b>개인정보 보호 및 보안 → 마이크 → Google Chrome</b> 켜져 있는지"]
      : ["마이크가 꺼져 있어", "아래 버튼으로 다시 켜 봐. 권한 창이 뜨면 '허용'."];
    const p = this.panel(`<h2>🎤 ${title}</h2><p>${how}</p>${Sensors.micError ? `<p class="sub">(${Sensors.micError})</p>` : ""}`, "michelp");
    p.style.zIndex = 45;
    const row = this.el("div", "row", "", p);
    this.button("🎤 다시 켜 보기", async () => { SND.init(); Sensors._wakeAudio(); const ok = await Sensors.retryMic(); p.remove(); if (ok) this.toast("🎤 마이크 켜졌어!"); else this.micHelp(); }, "pink", row);
    this.button("닫기", () => p.remove(), "white", row);
  },
  camReason() {
    const c = Sensors.status.cam;
    if (c === "denied") return ["카메라가 막혀 있어", "주소창 왼쪽 ⓘ(자물쇠)를 눌러 카메라·마이크를 '허용'으로 바꾸고 새로고침해 줘"];
    if (c === "busy") return ["다른 앱이 카메라를 쓰고 있어", "줌, 페이스타임, 다른 크롬 탭 등을 끄고 다시 눌러 줘"];
    if (c === "nodevice") return ["카메라를 못 찾았어", "카메라가 켜져 있는지 확인해 줘"];
    if (c === "file") return ["파일로 열면 카메라가 안 켜져", "VS Code에서 Live Server로 열어 줘 (주소가 http://127.0.0.1 로 시작)"];
    return ["카메라를 못 켰어", "크롬에서 열었는지, 권한 창에서 '허용'을 눌렀는지 확인해 줘"];
  },
  cameraHelp(onOk) {
    const [title, how] = this.camReason();
    const p = this.panel(`<h2>📷 ${title}</h2><p>${how}</p>`);
    p.style.zIndex = 40;
    const row = this.el("div", "row", "", p);
    this.button("📷 다시 켜기", async () => {
      p.remove();
      const ok = await Game.ensureCamera();
      if (ok && onOk) onOk();
    }, "pink", row);
    this.button("닫기", () => p.remove(), "white small", row);
    return p;
  },
  drawPip() {
    if (!this.pipOn) return;
    const g = this.pipCtx, W = this.pip.width, H = this.pip.height;
    g.fillStyle = "#111";
    g.fillRect(0, 0, W, H);
    if (Sensors.camOn && Sensors.video && Sensors.video.elt.readyState >= 2) {
      // 폰 세로 카메라면 미니화면도 세로로
      const tall = Sensors.video.elt.videoHeight > Sensors.video.elt.videoWidth;
      if (tall !== this.pip.classList.contains("tall")) {
        this.pip.classList.toggle("tall", tall);
        this.pip.width = tall ? 180 : 240; this.pip.height = tall ? 240 : 180;
        return;
      }
      g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(Sensors.video.elt, 0, 0, W, H); g.restore();
      for (const p of Sensors.g.palms) { g.strokeStyle = "#f2c53d"; g.lineWidth = 3; g.beginPath(); g.arc(p.x * W, p.y * H, 12, 0, TAU); g.stroke(); }
      if (Sensors.m.hasFace && Sensors.m.faceBox) {
        const b = Sensors.m.faceBox;
        g.save(); g.translate((b.x + b.w / 2) * W, (b.y + b.h / 2) * H); g.rotate((Sensors.m.roll * Math.PI) / 180);
        g.strokeStyle = Sensors.m.tilt ? "#ff4f8b" : "rgba(255,255,255,.6)"; g.lineWidth = 2; g.strokeRect((-b.w / 2) * W, (-b.h / 2) * H, b.w * W, b.h * H); g.restore();
      }
    } else {
      g.fillStyle = "#555"; g.beginPath(); g.arc(W / 2, H / 2, 18, 0, TAU); g.fill();
    }
    // 소리 크기 막대 (후후·박수 확인용)
    g.fillStyle = Sensors.m.blow > 0.05 ? "#ff4f8b" : "rgba(255,255,255,.5)";
    g.fillRect(6, H - 10, Math.min(1, Sensors.m.vol * 6) * (W - 12), 5);
    if (Recorder.session) {
      g.fillStyle = "#ff2d55"; g.beginPath(); g.arc(18, 18, 8 + Math.sin(millis() / 150) * 2, 0, TAU); g.fill();
    }
  },

  toggleDebug(force) {
    this.debugOn = force !== undefined ? force : !this.debugOn;
    Store.settings.debug = this.debugOn;
    Store.saveSettings();
  },
  drawDebug() {
    this.debug.classList.toggle("hidden", !this.debugOn);
    if (!this.debugOn) return;
    const m = Sensors.m;
    const row = (k, v, txt) => `<div class="r"><span>${k}</span><div class="m"><i style="width:${constrain(v, 0, 1) * 100}%"></i></div><span>${txt ?? v.toFixed(2)}</span></div>`;
    this.debug.innerHTML =
      `<div>얼굴 ${m.hasFace ? "O" : "X"} · 손 ${m.hands} · 마이크 ${Sensors.micOn ? "O" : "X"} · 저장 ${Store.mode}</div>` +
      row("고개°", (m.roll + 40) / 80, m.roll.toFixed(0) + "°") + row("후후", m.blow / 1.4) + row("소리", m.vol * 6) + row("움직임", m.motion * 8) + row("오므림", m.pucker) +
      `<div style="color:#999">키: ←→ 기울이기 · 스페이스 후후 · C 박수 · 마우스 드래그 닦기 · X 욕</div>`;
  },
  tick() {
    this.drawPip();
    this.drawStatus();
    this.drawDebug();
  },
};


// ---------------------------------------------------------------
// 글씨만: 화면에 뜨는 버튼·알림·패널 글씨에서 이모티콘을 지움
//   (게임 화면의 경고 표시처럼 그림이 꼭 필요한 곳은 .keepemoji 안이면 그대로)
// ---------------------------------------------------------------
const NoEmoji = {
  RE: /(?![↔↩←→↑↓★☆●○◌✕✓↺·])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}]\u{FE0F}?(\u{200D}\p{Extended_Pictographic}\u{FE0F}?)*|\u{FE0F}|\u{20E3}/gu,
  KEEP: ".keepemoji, .alert, .thermo, .sidewarn, .cross, script, style",
  clean(str) {
    const out = str.replace(this.RE, "");
    if (out === str) return str;
    return out.replace(/ {2,}/g, " ").replace(/^\s*·\s*/, "").replace(/\(\s*\)/g, "").replace(/^\s+/, (m) => (str.startsWith(" ") ? " " : ""));
  },
  node(n) {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (!p || p.closest(this.KEEP)) return;
      const c = this.clean(n.nodeValue);
      if (c !== n.nodeValue) n.nodeValue = c;
    } else if (n.nodeType === 1) {
      if (n.closest && n.closest(this.KEEP)) return;
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
      let t;
      while ((t = w.nextNode())) this.node(t);
      if (n.title) n.title = this.clean(n.title);
    }
  },
  start() {
    this.node(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === "characterData") this.node(m.target);
        else m.addedNodes.forEach((x) => this.node(x));
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  },
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => NoEmoji.start());
else NoEmoji.start();
