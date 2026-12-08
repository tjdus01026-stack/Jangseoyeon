// =====================================================================
// vplayer.js — 받는 사람 버전으로 꾸며서 재생 (글씨 없이 연출만)
//
//   love  (언니 → 뚜뚜)  : 핑크 화면 · 볼 발그레 · 하트 뿅뿅 · 오르골
//      닦기 → 손 아래 미니 뚜뚜 쓰다듬받음 + 반짝이 / 후후 → 입에서 하트 방울 + 쪽
//      박수 → 손 사이 하트 폭죽 / 기울이기 → 애교 (볼 빨개짐·반대편 하트·별·화면 통통)
//      욕 → 입에 하트 스티커 + 쪽 소리
//      시작: 하트 씰 봉투 / 끝: 보낸 언니가 얼굴 빨개져서 후드 뒤집어쓰고 도망
//   puppy (뚜뚜 → 언니)  : 강아지 귀·꼬리 · 실로폰 · 헬륨 목소리
//      닦기 → 혀가 할짝할짝 + 침 자국 / 후후 → 복어처럼 부풀다 피슝
//      박수 → 물개 박수 / 기울이기 → 강아지 갸웃 + 낑?
//      끝: 미니 뚜뚜 언니를 졸졸 따라가다 문에 얼굴이 납작
//   frame (언니 ↔ 언니)  : 펜 낙서 · 플래시 · 액자 박제
//      닦기 → 두건 청소부 / 후후 → 콧수염 / 박수 → 심벌즈 원숭이 / 기울이기 → 와이퍼
//      끝: 진 장면 리플레이 → 찰칵 → 금색 액자
//   raw   (내가 보낸 것) : 원본 그대로
// =====================================================================

class VPlayer {
  constructor(clip, { theme = "raw", fromId, toId, w = 640, h = 480, audible = true, loop = false } = {}) {
    this.clip = clip || {};
    this.theme = theme;
    this.from = memberById(fromId) || CONFIG.members[1];
    this.to = memberById(toId) || CONFIG.members[0];
    this.motion = (gameById(this.clip.game) || {}).motion || this.clip.motion || "";
    this.audible = audible;
    this.loop = loop;
    this.pg = createGraphics(w, h);
    this.pg.pixelDensity(1);
    this.W = w;
    this.H = h;
    this.el = document.createElement("video");
    this.el.playsInline = true;
    this.el.setAttribute("playsinline", "");
    this.el.muted = !audible;
    this.el.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
    document.body.appendChild(this.el);
    this.parts = [];
    this.trail = [];
    this.spit = [];
    this.done = new Set();
    this.phase = theme === "love" ? "intro" : "play";
    this.phaseT = millis();
    this.ended = false;
    this.fx = { bounce: 0, flash: 0, blush: 0, puff: 0, flyOff: 0, earFlap: 0, cymbal: 0, wiper: 0, doodles: new Set() };
    this.deck = Stickers.deal(theme); // 이번에 붙을 스티커 (매번 랜덤)
    this.el.onended = () => this._onVideoEnd();
    const src = clip && clip.data ? fetch(clip.data).then((r) => r.blob()) : clip && clip.blob ? Promise.resolve(clip.blob) : null;
    this.hasVideo = !!src;
    if (src)
      src.then((b) => {
        this.url = URL.createObjectURL(b);
        this.el.src = this.url;
        this.el.preservesPitch = this.theme !== "puppy";
        this.el.mozPreservesPitch = this.theme !== "puppy";
        this.el.playbackRate = this.theme === "love" ? 0.85 : this.theme === "puppy" ? 1.2 : 1;
        if (this.phase === "play") this._play();
      });
    if (audible) SND.playSong(theme === "love" ? "musicbox" : theme === "puppy" ? "xylo" : null);
  }

  get ready() {
    return this.el.readyState >= 2 && this.el.videoWidth > 0;
  }
  _play() {
    this.el.playbackRate = this.theme === "love" ? 0.85 : this.theme === "puppy" ? 1.2 : 1;
    this.el.play().catch(() => {});
  }
  restart() {
    this.ended = false;
    this.done.clear();
    this.parts = [];
    this.trail = [];
    this.spit = [];
    this.fx.doodles.clear();
    this.phase = this.theme === "love" ? "intro" : "play";
    this.phaseT = millis();
    this.el.currentTime = 0;
    if (this.phase === "play") this._play();
    else this.el.pause();
    if (this.audible) SND.playSong(this.theme === "love" ? "musicbox" : this.theme === "puppy" ? "xylo" : null);
  }
  _onVideoEnd() {
    if (this.phase !== "play") { if (this.phase === "replay") this._toOutro(); return; }
    if (this.theme === "frame") {
      // 진 장면(실패/맞음/들킴) 다시 보기
      const bad = (this.clip.events || []).filter((e) => /fail|hit|caught|spill|miss|sting/.test(e.type)).pop();
      if (bad && this.ready) {
        this.phase = "replay";
        this.phaseT = millis();
        this.el.currentTime = Math.max(0, bad.t - 0.9);
        this.el.playbackRate = 0.5;
        this.el.play().catch(() => {});
        if (this.audible) SND.whoosh();
        setTimeout(() => { if (this.phase === "replay") { this.el.pause(); this._toOutro(); } }, 2300);
        return;
      }
    }
    this._toOutro();
  }
  _toOutro() {
    this.phase = this.theme === "raw" ? "end" : "outro";
    this.phaseT = millis();
    if (this.theme === "frame" && this.audible) { SND.shutter(); this.fx.flash = 1; }
    if (this.phase === "end") this._finish();
  }
  _finish() {
    this.phase = "end";
    this.ended = true;
    if (this.loop) setTimeout(() => this.restart(), 800);
  }

  // ------------------------------------------------------------
  update() {
    const g = this.pg, W = this.W, H = this.H, c = g.drawingContext;
    const now = millis();
    const pt = (now - this.phaseT) / 1000;

    // ---- 사랑 버전: 하트 씰 봉투 ----
    if (this.phase === "intro") {
      this._drawEnvelope(g, pt);
      if (pt > 1.9) { this.phase = "play"; this.phaseT = now; if (this.audible) SND.sparkle(); this._play(); }
      return;
    }
    if (!this.ready) {
      g.background(this.theme === "love" ? "#ffd6e6" : this.theme === "puppy" ? "#fff3b0" : "#e9e6f2");
      g.noStroke();
      g.fill(255, 255, 255, 170);
      for (let i = 0; i < 3; i++) g.circle(W / 2 - 24 + i * 24, H / 2 + Math.sin(now / 300 + i) * 6, 14);
      if (!this.hasVideo) this._drawNoVideo(g, now / 1000);
      return;
    }
    const t = this.el.currentTime;
    const s = this._at(t);
    const face = (s && s.f) || this._lastFace || { x: 0.36, y: 0.22, w: 0.28, h: 0.42 };
    if (s && s.f) this._lastFace = s.f;
    const F = { cx: (face.x + face.w / 2) * W, cy: (face.y + face.h / 2) * H, w: face.w * W, h: face.h * H, top: face.y * H };
    const mouth = s && s.mo ? { x: s.mo.x * W, y: s.mo.y * H } : { x: F.cx, y: F.top + F.h * 0.78 };
    const roll = ((s ? s.r : 0) * Math.PI) / 180;

    // ---- 영상 ----
    c.save();
    const bz = 1 + this.fx.bounce * 0.05;
    c.translate(W / 2, H / 2);
    c.scale(bz, 1 + this.fx.bounce * 0.025);
    c.translate(-W / 2, -H / 2);
    c.translate(W, 0);
    c.scale(-1, 1);
    if (this.theme === "puppy") c.filter = "saturate(1.8) contrast(1.08) brightness(1.05)";
    if (this.theme === "love") c.filter = "saturate(1.1) brightness(1.06)";
    this._drawVid(c, W, H);
    if (this.theme === "love") {
      // 부드럽게 번지는 빛
      c.globalAlpha = 0.18;
      c.globalCompositeOperation = "screen";
      c.filter = "blur(10px) brightness(1.15)";
      this._drawVid(c, W, H);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
    }
    c.filter = "none";
    c.restore();
    this.fx.bounce *= 0.85;
    if (this.theme === "raw") return;
    if (this.theme === "love") this._beauty(g, F, mouth, roll, t);
    else if (this.deck && this.deck.warp) this._warp(g, F, roll, this.deck.warp, t);
    if (this.phase === "outro" || this.phase === "end") this.el.pause();

    // ---- 사건 처리 (한 번씩) ----
    const ev = this.clip.events || [];
    ev.forEach((e, i) => {
      const k = i + ":" + e.type;
      if (t >= e.t && t < e.t + 0.5 && !this.done.has(k) && this.phase === "play") {
        this.done.add(k);
        this._onEvent(e, F, mouth, s);
      }
    });

    if (this.theme === "love") this._love(g, t, s, F, mouth, roll);
    if (this.theme === "puppy") this._puppy(g, t, s, F, mouth, roll);
    if (this.theme === "frame") this._frame(g, t, s, F, mouth, roll);
    Stickers.draw(this, g, t, F, mouth, roll);
    this._drawParts(g);

    // 번쩍
    if (this.fx.flash > 0.01) { g.noStroke(); g.fill(255, 255, 255, 255 * this.fx.flash); g.rect(0, 0, W, H); this.fx.flash *= 0.85; }

    // ---- 끝 연출 ----
    if (this.phase === "outro") {
      const done = this.theme === "love" ? this._outroLove(g, pt) : this.theme === "puppy" ? this._outroPuppy(g, pt) : this._outroFrame(g, pt);
      if (done) this._finish();
    }
    if (this.phase === "end") {
      if (this.theme === "love") this._outroLove(g, 99);
      if (this.theme === "puppy") this._outroPuppy(g, 99);
      if (this.theme === "frame") this._outroFrame(g, 99);
    }
  }

  // ------------------------------------------------------------
  // 💗 사랑 버전 얼굴 보정 (스티커가 아니라 영상 위 얼굴 자체를)
  //   피부 뽀얗게(얼굴만 부드럽게 블러) → 볼 발그레(진짜 홍조처럼 번짐) → 입술 틴트 + 윤기 → 눈 반짝 → 핑크 빛번짐
  _fxCanvas() {
    if (!this._fx) { this._fx = document.createElement("canvas"); this._fx.width = this.W; this._fx.height = this.H; this._fxc = this._fx.getContext("2d"); }
    return this._fxc;
  }
  _beauty(g, F, mouth, roll, t) {
    const c = g.drawingContext, W = this.W, H = this.H;
    const now = millis() / 1000;
    // 1) 피부 보정: 흐리게+밝게 만든 영상을 얼굴 모양(가장자리 부드럽게)으로만 덮기
    const f = this._fxCanvas();
    f.save();
    f.clearRect(0, 0, W, H);
    f.filter = "blur(4px) brightness(1.1) saturate(1.06)";
    f.translate(W, 0); f.scale(-1, 1);
    this._drawVid(f, W, H);
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.filter = "none";
    f.globalCompositeOperation = "destination-in";
    f.translate(F.cx, F.cy + F.h * 0.05); f.rotate(roll); f.scale(1, F.h / F.w * 1.05);
    const m = f.createRadialGradient(0, 0, F.w * 0.18, 0, 0, F.w * 0.56);
    m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
    f.fillStyle = m; f.beginPath(); f.arc(0, 0, F.w * 0.56, 0, TAU); f.fill();
    f.restore();
    c.save(); c.globalAlpha = 0.45; c.drawImage(this._fx, 0, 0); c.restore();

    // 2) 볼 발그레: 기본으로 은은하게, 갸웃·박수·기습 때 확 빨개졌다가 천천히 돌아옴
    this.fx.blush = Math.max(0.55, this.fx.blush * 0.985);
    const b = this.fx.blush;
    c.save();
    c.translate(F.cx, F.cy); c.rotate(roll);
    for (const s of [-1, 1]) {
      const x = s * F.w * 0.27, y = F.h * 0.15, r = F.w * (0.2 + b * 0.05);
      for (const [op, col, a] of [["multiply", "255,140,160", 0.42 * b], ["soft-light", "255,60,110", 0.6 * b], ["screen", "255,150,180", 0.12 * b]]) {
        c.globalCompositeOperation = op;
        c.save(); c.translate(x, y); c.scale(1.35, 0.85);
        const gr = c.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.55, `rgba(${col},${a * 0.5})`); gr.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
        c.restore();
      }
    }
    // 코끝도 살짝
    c.globalCompositeOperation = "soft-light";
    const gn = c.createRadialGradient(0, F.h * 0.06, 0, 0, F.h * 0.06, F.w * 0.09);
    gn.addColorStop(0, `rgba(255,70,110,${0.45 * b})`); gn.addColorStop(1, "rgba(255,70,110,0)");
    c.fillStyle = gn; c.beginPath(); c.arc(0, F.h * 0.06, F.w * 0.09, 0, TAU); c.fill();
    c.restore();

    // 3) 입술 틴트 + 윤기
    c.save();
    c.translate(mouth.x, mouth.y); c.rotate(roll); c.scale(1.6, 0.8);
    c.globalCompositeOperation = "multiply";
    const lr = F.w * 0.11;
    const gl = c.createRadialGradient(0, 0, 0, 0, 0, lr);
    gl.addColorStop(0, "rgba(235,60,100,.5)"); gl.addColorStop(1, "rgba(235,60,100,0)");
    c.fillStyle = gl; c.beginPath(); c.arc(0, 0, lr, 0, TAU); c.fill();
    c.globalCompositeOperation = "screen";
    c.fillStyle = "rgba(255,255,255,.22)"; c.beginPath(); c.ellipse(-lr * 0.15, -lr * 0.25, lr * 0.3, lr * 0.12, 0, 0, TAU); c.fill();
    c.restore();

    // 4) 눈 반짝 (작게 깜빡깜빡)
    c.save();
    c.translate(F.cx, F.cy); c.rotate(roll);
    for (const s of [-1, 1]) {
      const tw = Math.max(0, Math.sin(now * 3.1 + s * 1.7));
      if (tw < 0.2) continue;
      const x = s * F.w * 0.19 + s * F.w * 0.04, y = -F.h * 0.1, r = F.w * 0.035 * tw;
      c.fillStyle = `rgba(255,255,255,${0.85 * tw})`;
      c.beginPath();
      for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.3 : r; const a = (i / 8) * TAU; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      c.fill();
    }
    c.restore();

    // 5) 화사한 빛: 모서리에서 번지는 핑크 빛 + 얼굴 주변 은은한 광
    c.save();
    c.globalCompositeOperation = "screen";
    const lk = c.createRadialGradient(W * 0.08, H * 0.05, 0, W * 0.08, H * 0.05, W * 0.6);
    lk.addColorStop(0, `rgba(255,190,215,${0.35 + Math.sin(now * 0.8) * 0.08})`); lk.addColorStop(1, "rgba(255,190,215,0)");
    c.fillStyle = lk; c.fillRect(0, 0, W, H);
    const fg = c.createRadialGradient(F.cx, F.cy, F.w * 0.4, F.cx, F.cy, F.w * 1.1);
    fg.addColorStop(0, "rgba(255,235,245,0)"); fg.addColorStop(0.6, "rgba(255,225,240,.18)"); fg.addColorStop(1, "rgba(255,225,240,0)");
    c.fillStyle = fg; c.fillRect(0, 0, W, H);
    c.restore();
  }

  // 🤣 웃긴 버전 얼굴 변형: 얼굴 부분만 떼어서 크게/길게/넓게 (가장자리 부드럽게 이어 붙임)
  _warp(g, F, roll, kind, t) {
    const c = g.drawingContext, W = this.W, H = this.H;
    const f = this._fxCanvas();
    const now = millis() / 1000;
    const wob = 1 + Math.sin(now * 5) * 0.04 + this.fx.bounce * 0.12;
    const [sx, sy] = kind === "bigHead" ? [1.45 * wob, 1.45 * wob] : kind === "longFace" ? [0.82, 1.55 * wob] : kind === "wideFace" ? [1.6 * wob, 0.82] : [0.62 * wob, 0.62 * wob];
    const cx = F.cx, cy = F.cy - (kind === "bigHead" ? F.h * 0.1 : 0);
    f.save();
    f.clearRect(0, 0, W, H);
    f.translate(cx, cy); f.rotate(roll); f.scale(sx, sy); f.rotate(-roll); f.translate(-cx, -cy);
    f.drawImage(g.elt, 0, 0, W, H);
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.globalCompositeOperation = "destination-in";
    f.translate(cx, cy); f.rotate(roll); f.scale(sx, sy * (F.h / F.w) * 1.1);
    const m = f.createRadialGradient(0, 0, F.w * 0.32, 0, 0, F.w * 0.66);
    m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
    f.fillStyle = m; f.beginPath(); f.arc(0, 0, F.w * 0.66, 0, TAU); f.fill();
    f.restore();
    if (kind === "tinyFace") { // 작아진 얼굴 뒤엔 원래 얼굴이 남지 않게 살짝 흐리게 덮기
      c.save(); c.filter = "blur(14px)"; c.globalAlpha = 0.85;
      c.drawImage(g.elt, F.cx - F.w * 0.7, F.cy - F.h * 0.7, F.w * 1.4, F.h * 1.4, F.cx - F.w * 0.7, F.cy - F.h * 0.7, F.w * 1.4, F.h * 1.4);
      c.restore();
    }
    c.drawImage(this._fx, 0, 0);
  }

  // ------------------------------------------------------------
  _onEvent(e, F, mouth, s) {
    const A = this.audible, W = this.W, H = this.H;
    // 큰 사건마다 스티커가 하나씩 더 '뿅'
    if (/clap|ambush|hit|caught|spill|sting|dodge|win|tilt/.test(e.type) && Math.random() < 0.7) Stickers.add(this.deck, e.t);
    const T = this.theme;
    const hx = e.x !== undefined ? e.x * W : F.cx, hy = e.y !== undefined ? e.y * H : F.cy + F.h * 0.6;
    if (e.type === "clap") {
      if (T === "love") { for (let i = 0; i < 18; i++) this._spawn("heart", hx, hy, { burst: true }); this.fx.flash = 0.3; A && SND.sparkle(); }
      if (T === "puppy") { this.fx.seal = 1; this.fx.sealPos = [hx, hy]; A && SND.seal(); }
      if (T === "frame") { this.fx.cymbal = 1; this.fx.cymPos = [hx, hy]; this.fx.doodles.add("monkey"); A && SND.cymbal(); }
    }
    if (e.type === "tilt") {
      if (T === "love") {
        this.fx.bounce = 1;
        this.fx.blush = 1;
        const side = -e.dir;
        for (let i = 0; i < 3; i++) this._spawn("heart", F.cx + side * F.w * 0.75, F.cy - F.h * 0.2, { big: true });
        this._spawn("star", F.cx - side * F.w * 0.55, F.top + F.h * 0.1);
        A && SND.pop();
      }
      if (T === "puppy") { this.fx.earFlap = 1; this.fx.swirl = 1; A && SND.whine(); }
      if (T === "frame") { this.fx.wiper = 1; this.fx.doodles.add("glasses"); A && SND.squeak(); }
    }
    if (e.type === "blowStart") {
      if (T === "love") A && SND.kiss();
      if (T === "puppy") A && SND.inflate();
      if (T === "frame") { this.fx.doodles.add("stache"); A && SND.boing(); }
    }
    if (e.type === "blowEnd") {
      if (T === "puppy" && this.fx.puff > 0.3) { this.fx.flyOff = 1; A && SND.deflate(); }
      if (T === "frame") A && SND.deflate();
    }
    if (e.type === "swear") {
      if (T === "love") { this.fx.mouthHeart = { until: e.t + 1.0 }; A && SND.kiss(); for (let i = 0; i < 2; i++) this._spawn("heart", mouth.x, mouth.y); }
      if (T === "puppy") A && SND.whine();
    }
    if (e.type === "ambush") {
      this.fx.flash = 0.8;
      if (T === "love") { for (let i = 0; i < 24; i++) this._spawn("heart", F.cx, F.cy, { burst: true }); A && SND.heartbeat(); }
      if (T === "puppy") { this.fx.earFlap = 1; A && SND.boing(); }
      if (T === "frame") { A && SND.shutter(); this.fx.doodles.add("sweat"); }
    }
    if (/caught|hit|spill|miss|sting|fail/.test(e.type)) {
      if (T === "frame") { this.fx.flash = 0.7; A && SND.shutter(); this.fx.doodles.add("sweat"); }
      if (T === "love") this.fx.blush = 1;
    }
    if (e.type === "wipe") {
      if (T === "puppy" && A && !this._lastLick) { SND.lick(); this._lastLick = 1; setTimeout(() => (this._lastLick = 0), 420); }
    }
  }

  // ------------------------------------------------------------
  // 사랑 버전
  _love(g, t, s, F, mouth, roll) {
    const W = this.W, H = this.H, now = millis() / 1000;
    // 핑크빛
    g.noStroke();
    g.drawingContext.globalCompositeOperation = "soft-light";
    g.fill(255, 120, 175, 70);
    g.rect(0, 0, W, H);
    g.drawingContext.globalCompositeOperation = "source-over";
    g.fill(255, 150, 190, 18);
    g.rect(0, 0, W, H);
    this._vignette(g, "255,105,160", 0.38);
    // 필름 질감
    g.fill(255, 255, 255, 22);
    for (let i = 0; i < 40; i++) g.rect(Math.random() * W, Math.random() * H, 1.5, 1.5);
    // 볼 발그레 (늘)
    this.fx.blush = Math.max(0.2, this.fx.blush * 0.97);
    // (볼 발그레·피부 보정은 _beauty 에서, 영상 위에 바로)
    // 주위 하트 뿅뿅
    if (Math.random() < 0.18) {
      const a = Math.random() * TAU;
      this._spawn("heart", F.cx + Math.cos(a) * F.w * 0.8, F.cy + Math.sin(a) * F.h * 0.6);
    }
    // 박동 소리
    if (this.audible && now - (this._hb || 0) > 1.4) { this._hb = now; SND.heartbeat(); }

    const act = this._active(t);
    // 닦기 → 미니 뚜뚜 쓰다듬기
    if (act.wipe) {
      const p = this._hand(s, act.wipe);
      this.trail.push({ x: p.x, y: p.y, life: 1 });
      this._drawMini(g, this.to, p.x, p.y + 70, 1.15, { happy: true, blush: 1, tilt: Math.sin(now * 8) * 0.15, headOnly: true });
      this._drawHand(g, p.x, p.y + 18, "#ffe0cc");
    }
    for (const q of this.trail) { q.life -= 0.03; if (Math.random() < 0.5) this._spark(g, q.x + Math.random() * 20 - 10, q.y + Math.random() * 20 - 10, 6 * q.life); }
    this.trail = this.trail.filter((q) => q.life > 0).slice(-40);
    // 후후 → 하트 방울
    if ((s && s.b > 0.25) || act.blow) {
      // 후후 → 하트 방울: 0.35초에 하나, 화면에 최대 4개
      const nb = this.parts.filter((q) => q.k === "bubble").length;
      if (nb < 4 && now - (this._lastBubble || 0) > 0.35) { this._lastBubble = now; this._spawn("bubble", mouth.x, mouth.y); }
    }
    // 욕 → 입에 하트 스티커
    const mh = this.fx.mouthHeart;
    this.el.volume = mh && t < mh.until ? 0 : 0.35;
    if (mh && t < mh.until) this._heart(g, mouth.x, mouth.y, F.w * 0.42 * (1 + Math.sin(now * 16) * 0.06), false);
  }

  // 강아지 버전
  _puppy(g, t, s, F, mouth, roll) {
    const W = this.W, H = this.H, now = millis() / 1000;
    this.fx.earFlap *= 0.93;
    // 갸웃 소용돌이
    if (this.fx.swirl > 0.02) {
      this.fx.swirl *= 0.95;
      g.noFill(); g.stroke(80, 60, 40, 255 * this.fx.swirl); g.strokeWeight(4);
      g.arc(F.cx + F.w * 0.7, F.top, 30, 30, now * 6, now * 6 + 4.5);
      g.noStroke();
    }
    const act = this._active(t);
    // 닦기 → 혀로 할짝
    if (act.wipe) {
      const p = this._hand(s, act.wipe);
      this.spit.push({ x: p.x, y: p.y });
      this._tongue(g, mouth, p, now);
    }
    g.stroke(255, 255, 255, 110);
    g.strokeWeight(10);
    g.noFill();
    if (this.spit.length > 1) { g.beginShape(); for (const q of this.spit.slice(-120)) g.curveVertex(q.x, q.y); g.endShape(); }
    g.noStroke();
    // 후후 → 복어
    const blowing = (s && s.b > 0.25) || act.blow;
    if (blowing) this.fx.puff = Math.min(1.4, this.fx.puff + 0.03);
    else if (!this.fx.flyOff) this.fx.puff *= 0.9;
    if (this.fx.puff > 0.05) {
      const p = this.fx.puff;
      for (const k of [-1, 1]) {
        g.fill(255, 170, 170, 150);
        g.ellipse(F.cx + k * F.w * 0.28, F.cy + F.h * 0.15, F.w * (0.25 + p * 0.35), F.h * (0.18 + p * 0.3));
      }
      if (p > 0.6) {
        g.fill("#e0b040");
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU;
          const r = F.w * (0.55 + p * 0.25);
          g.push(); g.translate(F.cx + Math.cos(a) * r, F.cy + Math.sin(a) * r * 1.1); g.rotate(a + HALF_PI); g.triangle(-6, 0, 6, 0, 0, -18 * p); g.pop();
        }
      }
    }
    if (this.fx.flyOff > 0.02) {
      // 피슝~ 바람 빠지며 날아감
      const k = 1 - this.fx.flyOff;
      g.push();
      g.translate(F.cx + Math.sin(k * 25) * W * 0.35 * k, F.cy - k * H * 0.5);
      g.rotate(k * 18);
      g.fill(255, 200, 200, 230 * this.fx.flyOff);
      g.ellipse(0, 0, F.w * 1.1 * this.fx.flyOff, F.h * 0.9 * this.fx.flyOff);
      g.pop();
      g.stroke(255, 255, 255, 200 * this.fx.flyOff); g.strokeWeight(3);
      for (let i = 0; i < 5; i++) g.line(F.cx - 40 + i * 20, F.cy + 30, F.cx - 50 + i * 25, F.cy + 80);
      g.noStroke();
      this.fx.flyOff *= 0.94;
      this.fx.puff *= 0.8;
    }
    // 박수 → 물개
    if (this.fx.seal > 0.02) {
      const [x, y] = this.fx.sealPos;
      const k = this.fx.seal;
      for (const sd of [-1, 1]) {
        g.push(); g.translate(x + sd * (14 + (1 - k) * 40), y); g.rotate(sd * (0.3 + (1 - k) * 0.6));
        g.fill("#7d8a96"); g.ellipse(0, 0, 50, 90); g.fill("#9aa7b3"); g.ellipse(0, 10, 30, 50); g.pop();
      }
      // 물개 수염
      g.stroke(40, 40, 50, 230 * k); g.strokeWeight(3);
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) g.line(F.cx + sd * F.w * 0.1, F.cy + F.h * 0.12 + i * 6, F.cx + sd * F.w * 0.42, F.cy + F.h * 0.05 + i * 12);
      g.noStroke();
      this.fx.seal *= 0.95;
    }
  }

  // 박제 버전
  _frame(g, t, s, F, mouth, roll) {
    const now = millis() / 1000;
    const D = this.fx.doodles;
    const act = this._active(t);
    const pen = (w = 5) => { g.noFill(); g.stroke(25, 25, 35); g.strokeWeight(w); g.strokeCap(ROUND); g.strokeJoin(ROUND); };
    if (act.wipe) D.add("bandana");
    // 두건
    if (D.has("bandana")) {
      g.push(); g.translate(F.cx, F.top - F.h * 0.02); g.rotate(roll);
      g.fill(220, 40, 60, 235); g.stroke(25); g.strokeWeight(4);
      g.arc(0, 0, F.w * 1.05, F.h * 0.55, PI, TAU, CHORD);
      g.triangle(F.w * 0.4, -4, F.w * 0.72, 18, F.w * 0.58, 30);
      g.noStroke(); g.fill(255);
      for (let i = 0; i < 6; i++) g.circle(-F.w * 0.35 + i * F.w * 0.14, -F.h * 0.1 + (i % 2) * 8, 6);
      g.pop();
    }
    if (act.wipe) {
      const p = this._hand(s, act.wipe);
      pen(6); g.line(p.x, p.y, p.x + 30, p.y + 90); g.strokeWeight(3);
      for (let i = 0; i < 6; i++) g.line(p.x + 30, p.y + 90, p.x + 12 + i * 8, p.y + 118);
    }
    // 콧수염
    if (D.has("stache")) {
      pen(6);
      const y = mouth.y - F.h * 0.08;
      g.bezier(mouth.x, y, mouth.x - 20, y - 12, mouth.x - 46, y + 4, mouth.x - 52, y - 10);
      g.bezier(mouth.x, y, mouth.x + 20, y - 12, mouth.x + 46, y + 4, mouth.x + 52, y - 10);
    }
    if ((s && s.b > 0.25) || act.blow) {
      pen(3);
      for (let i = 0; i < 4; i++) { const a = -0.5 + i * 0.33; g.line(mouth.x + Math.cos(a) * 30, mouth.y + Math.sin(a) * 30, mouth.x + Math.cos(a) * (60 + (now * 200) % 30), mouth.y + Math.sin(a) * (60 + (now * 200) % 30)); }
    }
    // 원숭이 귀 + 심벌즈
    if (D.has("monkey")) {
      g.stroke(25); g.strokeWeight(4); g.fill("#a0673f");
      for (const k of [-1, 1]) { g.circle(F.cx + k * F.w * 0.55, F.cy - F.h * 0.05, F.w * 0.28); }
      g.fill("#f1c9a5"); g.noStroke();
      for (const k of [-1, 1]) g.circle(F.cx + k * F.w * 0.55, F.cy - F.h * 0.05, F.w * 0.14);
    }
    if (this.fx.cymbal > 0.02) {
      const [x, y] = this.fx.cymPos, k = this.fx.cymbal;
      for (const sd of [-1, 1]) {
        g.push(); g.translate(x + sd * (8 + (1 - k) * 60), y); g.rotate(sd * 1.3);
        g.fill("#f2c14e"); g.stroke(25); g.strokeWeight(3); g.ellipse(0, 0, 90, 30); g.fill("#d9a22b"); g.ellipse(0, 0, 24, 10); g.pop();
      }
      g.stroke(25); g.strokeWeight(3);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.line(x + Math.cos(a) * 30, y + Math.sin(a) * 30, x + Math.cos(a) * 60 * (2 - k), y + Math.sin(a) * 60 * (2 - k)); }
      g.noStroke();
      this.fx.cymbal *= 0.9;
    }
    // 와이퍼
    if (this.fx.wiper > 0.02 || D.has("glasses")) {
      if (this.fx.wiper > 0.02) {
        g.push(); g.translate(F.cx, F.cy + F.h * 0.9); g.rotate(roll * 1.6 + Math.sin(now * 12) * 0.2 * this.fx.wiper);
        g.stroke(25); g.strokeWeight(7); g.line(0, 0, 0, -F.h * 1.2);
        g.strokeWeight(12); g.line(-6, -F.h * 0.55, -6, -F.h * 1.25);
        g.pop();
        this.fx.wiper *= 0.96;
      }
      if (D.has("glasses")) {
        pen(5);
        g.push(); g.translate(F.cx, F.cy - F.h * 0.08); g.rotate(roll);
        for (const k of [-1, 1]) g.circle(k * F.w * 0.2, 0, F.w * 0.3);
        g.line(-F.w * 0.05, 0, F.w * 0.05, 0);
        g.pop();
      }
    }
    if (D.has("sweat")) {
      g.noStroke(); g.fill(120, 190, 255, 220);
      const y = F.top + ((now * 60) % (F.h * 0.4));
      g.ellipse(F.cx + F.w * 0.48, y, 12, 18);
    }
    // 점 하나 (늘)
    g.noStroke(); g.fill(25); g.circle(F.cx + F.w * 0.22, F.cy + F.h * 0.2, 7);
  }

  // ------------------------------------------------------------
  // 끝 연출
  _outroLove(g, pt) {
    const W = this.W, H = this.H;
    this._vignette(g, "255,105,160", 0.7);
    // 보낸 언니가 오른쪽에서 빼꼼 → 얼굴 빨개짐 → 후드 뒤집어씀 → 도망
    const k1 = smoothstep(0, 0.7, pt), run = smoothstep(1.7, 2.6, pt);
    const x = W + 60 - k1 * 150 + run * 260;
    const hood = smoothstep(1.0, 1.5, pt);
    this._drawMini(g, this.from, x, H - 40, 2.0, { blush: smoothstep(0.6, 1.0, pt) * 1.4, hood, run: run > 0, peek: true });
    if (pt > 0.7 && pt < 1.7 && Math.random() < 0.3) this._spawn("heart", x - 30, H - 220);
    if (run > 0 && Math.random() < 0.5) { g.fill(255, 255, 255, 200); g.circle(x - 60 - Math.random() * 40, H - 20, 20 + Math.random() * 20); }
    return pt > 2.9;
  }
  _outroPuppy(g, pt) {
    const W = this.W, H = this.H;
    g.noStroke();
    g.fill(255, 243, 176, 120 * Math.min(1, pt * 2));
    g.rect(0, H - 170, W, 170);
    const doorX = W - 120;
    // 언니가 걸어가고, 미니 뚜뚜 꼬리 흔들며 졸졸
    const ux = lerp(-80, doorX + 30, smoothstep(0, 1.4, pt));
    const sx = Math.min(lerp(-200, doorX - 20, smoothstep(0.2, 1.8, pt)), doorX - 50);
    const slam = smoothstep(1.4, 1.55, pt);
    if (pt < 1.5) this._drawMini(g, this.to, ux, H - 20, 1.3, { run: true });
    // 문
    g.fill("#a8835c"); g.stroke(40); g.strokeWeight(4);
    g.rect(doorX, H - 200 - 10, 100 * (slam < 1 ? 0.2 + slam * 0.8 : 1), 200);
    g.noStroke();
    if (pt > 1.5 && !this._slammed) { this._slammed = true; if (this.audible) SND.doorSlam(); }
    const squash = pt > 1.8 ? 1 : 0;
    if (squash) {
      if (!this._boinged) { this._boinged = true; if (this.audible) SND.boing(); }
      // 문에 얼굴이 납작
      g.push(); g.translate(doorX - 8, H - 120); g.scale(0.45, 1.25);
      this._drawMini(g, this.from, 0, 40, 1.4, { headOnly: true, happy: true });
      g.pop();
    } else this._drawMini(g, this.from, sx, H - 20, 1.2, { run: true, happy: true, tail: true });
    return pt > 3.0;
  }
  _outroFrame(g, pt) {
    const W = this.W, H = this.H;
    g.noFill();
    g.stroke("#d9a22b");
    g.strokeWeight(26);
    g.rect(13, 13, W - 26, H - 26);
    g.stroke("#f2c14e");
    g.strokeWeight(8);
    g.rect(30, 30, W - 60, H - 60);
    g.noStroke();
    for (const [x, y] of [[13, 13], [W - 13, 13], [13, H - 13], [W - 13, H - 13]]) { g.fill("#f2c14e"); g.circle(x, y, 36); }
    return pt > 1.8;
  }

  _drawEnvelope(g, pt) {
    const W = this.W, H = this.H;
    g.background("#ffd6e6");
    for (let i = 0; i < 12; i++) this._heart(g, ((i * 97 + pt * 40) % W), ((i * 53 + pt * 30) % H), 18, true, 90);
    const ew = W * 0.5, eh = ew * 0.66, ex = W / 2, ey = H / 2 + Math.sin(pt * 6) * 4 * (1 - smoothstep(0.8, 1.2, pt));
    const open = smoothstep(0.7, 1.2, pt);
    const grow = smoothstep(1.2, 1.9, pt);
    g.noStroke();
    g.fill("#ff9fbd"); g.rect(ex - ew / 2, ey - eh / 2, ew, eh, 10);
    g.fill("#ffb8cf"); g.triangle(ex - ew / 2, ey + eh / 2, ex + ew / 2, ey + eh / 2, ex, ey);
    // 뚜껑
    g.fill("#ff86ad");
    const fy = ey - eh / 2 + eh * 0.55 * (1 - open * 2);
    g.triangle(ex - ew / 2, ey - eh / 2, ex + ew / 2, ey - eh / 2, ex, fy);
    // 하트 씰
    if (open < 0.5) this._heart(g, ex, ey - eh * 0.05, 46, false, 255, "#e0144c");
    // 보낸 언니 스티커
    g.fill(255); g.circle(ex + ew / 2 - 34, ey + eh / 2 - 34, 46);
    this._drawMini(g, this.from, ex + ew / 2 - 34, ey + eh / 2 - 14, 0.42, { headOnly: true });
    // 편지(영상)가 쑥 나옴
    if (grow > 0) {
      const w = lerp(ew * 0.8, W, grow), h = lerp(eh * 0.6, H, grow);
      g.fill(255); g.rect(W / 2 - w / 2, lerp(ey - eh * 0.4, H / 2, grow) - h / 2, w, h, 12 * (1 - grow));
    }
  }

  _drawNoVideo(g, t) {
    // 영상 없이 보낸 것: 캐릭터만
    this._drawMini(g, this.from, this.W / 2, this.H / 2 + 120, 2.2, { happy: this.theme === "love", blush: this.theme === "love" ? 1 : 0 });
  }

  // ------------------------------------------------------------
  // 도우미
  _active(t) {
    // 지금 진행 중인 동작 (wipe/blow 는 짧은 이벤트가 연속으로 찍힘)
    const a = {};
    for (const e of this.clip.events || []) {
      if (e.type === "wipe" && Math.abs(e.t - t) < 0.22) a.wipe = e;
      if (e.type === "blowStart" && t >= e.t) a._bs = e.t;
      if (e.type === "blowEnd" && t >= e.t) a._be = e.t;
    }
    a.blow = a._bs !== undefined && (a._be === undefined || a._be < a._bs);
    return a;
  }
  _hand(s, e) {
    if (s && s.ptr) return { x: s.ptr.x * this.W, y: s.ptr.y * this.H };
    if (s && s.p && s.p.length) return { x: s.p[0].x * this.W, y: s.p[0].y * this.H };
    const cr = this._crop();
    const ex = e.x ?? 0.5, ey = e.y ?? 0.5;
    return cr ? { x: (ex - cr.ox) * cr.kx * this.W, y: (ey - cr.oy) * cr.ky * this.H } : { x: ex * this.W, y: ey * this.H };
  }
  _at(t) {
    const tr = this.clip.track || [];
    let best = null, bd = 1e9;
    for (const s of tr) {
      const d = Math.abs(s.t - t);
      if (d < bd) { bd = d; best = s; }
    }
    return bd < 0.3 ? this._mapS(best) : null;
  }
  // 폰 세로 영상처럼 비율이 다르면: 가운데를 잘라서 채움 (늘어나지 않게)
  _crop() {
    const vw = this.el.videoWidth, vh = this.el.videoHeight;
    if (!vw || !vh) return null;
    const A = this.W / this.H, a = vw / vh;
    if (Math.abs(a - A) < 0.03) return null;
    if (a < A) { const hv = a / A; return { sx: 0, sy: (vh * (1 - hv)) / 2, sw: vw, sh: vh * hv, ox: 0, oy: (1 - hv) / 2, kx: 1, ky: 1 / hv }; }
    const wv = A / a;
    return { sx: (vw * (1 - wv)) / 2, sy: 0, sw: vw * wv, sh: vh, ox: (1 - wv) / 2, oy: 0, kx: 1 / wv, ky: 1 };
  }
  _drawVid(ctx, W, H) {
    const cr = this._crop();
    if (cr) ctx.drawImage(this.el, cr.sx, cr.sy, cr.sw, cr.sh, 0, 0, W, H);
    else ctx.drawImage(this.el, 0, 0, W, H);
  }
  // 녹화 때 기록한 얼굴·입·손 위치(원본 영상 기준)를 잘라 낸 화면 기준으로
  _mapS(s) {
    if (!s) return s;
    const cr = this._crop();
    if (!cr) return s;
    this._mapped = this._mapped || new WeakMap();
    if (this._mapped.has(s)) return this._mapped.get(s);
    const mx = (x) => (x - cr.ox) * cr.kx, my = (y) => (y - cr.oy) * cr.ky;
    const o = Object.assign({}, s);
    if (s.f) o.f = { x: mx(s.f.x), y: my(s.f.y), w: s.f.w * cr.kx, h: s.f.h * cr.ky };
    if (s.mo) o.mo = { x: mx(s.mo.x), y: my(s.mo.y) };
    if (s.p) o.p = s.p.map((p) => ({ x: mx(p.x), y: my(p.y), s: p.s * cr.kx }));
    this._mapped.set(s, o);
    return o;
  }
  _cheeks(g, F, k, roll) {
    g.push();
    g.translate(F.cx, F.cy);
    g.rotate(roll);
    g.noStroke();
    for (const s of [-1, 1]) {
      for (let r = 3; r > 0; r--) { g.fill(255, 70, 120, 40 * k); g.ellipse(s * F.w * 0.27, F.h * 0.12, F.w * 0.26 * r * 0.55, F.h * 0.12 * r * 0.55); }
      g.stroke(255, 80, 130, 200 * k); g.strokeWeight(3);
      for (let j = 0; j < 3; j++) g.line(s * F.w * (0.2 + j * 0.06), F.h * 0.1, s * F.w * (0.16 + j * 0.06), F.h * 0.16);
      g.noStroke();
    }
    g.pop();
  }
  _vignette(g, rgb, a) {
    const c = g.drawingContext, W = this.W, H = this.H;
    const grd = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
    grd.addColorStop(0, `rgba(${rgb},0)`);
    grd.addColorStop(1, `rgba(${rgb},${a})`);
    c.fillStyle = grd;
    c.fillRect(0, 0, W, H);
  }
  _spawn(k, x, y, o = {}) {
    if (this.parts.length > 140) return;
    const a = Math.random() * TAU, sp = o.burst ? 4 + Math.random() * 5 : 0;
    this.parts.push({
      k, x, y,
      vx: o.burst ? Math.cos(a) * sp : (Math.random() - 0.5) * 1.2,
      vy: o.burst ? Math.sin(a) * sp : -1.2 - Math.random() * 1.6,
      s: k === "bubble" ? 12 + Math.random() * 6 : (o.big ? 34 : 16) + Math.random() * 12, life: 1, grow: k === "bubble",
    });
  }
  _drawParts(g) {
    for (const p of this.parts) {
      p.life -= p.k === "bubble" ? 0.018 : 0.014;
      p.x += p.vx; p.y += p.vy;
      if (p.k === "bubble") { p.vx *= 0.98; p.vy -= 0.02; p.x += Math.sin(p.life * 10) * 1.5; }
      const sz = p.grow ? p.s * (1 + (1 - p.life) * 1.2) : p.s * Math.min(1, (1 - p.life) * 8);
      if (p.k === "heart") this._heart(g, p.x, p.y, sz, true, 255 * Math.min(1, p.life * 2));
      if (p.k === "bubble") {
        this._heart(g, p.x, p.y, sz, true, 200 * Math.min(1, p.life * 2), "#ff6fa5");
        g.fill(255, 255, 255, 150 * p.life); g.ellipse(p.x - sz * 0.2, p.y - sz * 0.2, sz * 0.2, sz * 0.12);
      }
      if (p.k === "star") this._spark(g, p.x, p.y, 22 * p.life);
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }
  _heart(g, x, y, s, soft, alpha = 255, col = "#ff4f8b") {
    g.push();
    const c = color(col);
    c.setAlpha(alpha);
    if (soft) g.noStroke(); else { g.stroke(255, 255, 255, alpha); g.strokeWeight(Math.max(2, s * 0.06)); }
    g.fill(c);
    g.beginShape();
    g.vertex(x, y + s * 0.42);
    g.bezierVertex(x - s * 0.95, y - s * 0.15, x - s * 0.45, y - s * 0.8, x, y - s * 0.32);
    g.bezierVertex(x + s * 0.45, y - s * 0.8, x + s * 0.95, y - s * 0.15, x, y + s * 0.42);
    g.endShape(CLOSE);
    g.noStroke();
    g.fill(255, 255, 255, alpha * 0.55);
    g.ellipse(x - s * 0.28, y - s * 0.28, s * 0.22, s * 0.12);
    g.pop();
  }
  _spark(g, x, y, r) {
    g.push(); g.noStroke(); g.fill(255, 250, 200, 230);
    g.translate(x, y);
    g.beginShape();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.35 : r; const a = (i / 8) * TAU; g.vertex(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.endShape(CLOSE);
    g.pop();
  }
  _drawHand(g, x, y, col) {
    g.noStroke(); g.fill(col); g.ellipse(x, y, 60, 46);
    for (let i = 0; i < 4; i++) g.ellipse(x - 20 + i * 13, y - 22, 12, 22);
  }
  _tongue(g, mouth, p, now) {
    const lick = Math.sin(now * 14) * 10;
    g.push();
    g.stroke("#e0507a"); g.strokeWeight(46); g.strokeCap(ROUND); g.noFill();
    g.bezier(mouth.x, mouth.y, mouth.x, mouth.y + 60, p.x, p.y + 80, p.x, p.y + lick);
    g.stroke("#ff7fa0"); g.strokeWeight(32);
    g.bezier(mouth.x, mouth.y, mouth.x, mouth.y + 60, p.x, p.y + 80, p.x, p.y + lick);
    g.stroke("#c93a64"); g.strokeWeight(3);
    g.line(p.x, p.y + lick + 6, p.x, p.y + lick + 40);
    g.pop();
  }

  // 2D 미니 캐릭터 (봉투 스티커 · 끝 연출 · 쓰다듬기)
  _drawMini(g, m, x, y, s, o = {}) {
    const L = m.look;
    const now = millis() / 1000;
    g.push();
    g.translate(x, y);
    g.scale(s);
    g.noStroke();
    const run = o.run ? Math.sin(now * 22) : 0;
    if (!o.headOnly) {
      // 다리 + 몸
      g.fill(L.pants || L.skin);
      g.rect(-14 + run * 4, -30, 11, 30, 4);
      g.rect(3 - run * 4, -30, 11, 30, 4);
      g.fill(L.blazer || L.top);
      g.rect(-24, -78, 48, 50, 14);
      if (L.skirt) { g.fill(L.skirt); g.rect(-24, -36, 48, 14, 4); }
      if (o.tail) { g.push(); g.translate(-26, -44); g.rotate(Math.sin(now * 25) * 0.6); g.fill("#a0673f"); g.ellipse(-10, -6, 26, 12); g.pop(); }
    }
    g.push();
    g.translate(0, o.headOnly ? 0 : -110);
    g.rotate(o.tilt || 0);
    // 머리카락 뒤
    g.fill(L.hair);
    if (L.style === "longZip") g.rect(-36, -20, 72, 70, 20);
    if (L.style === "maknae") g.ellipse(0, 2, 84, 80);
    g.fill(L.skin);
    g.ellipse(0, 0, 70, 66);
    // 머리 스타일
    if (L.style === "maknae") { g.fill(L.hair); g.arc(0, -8, 74, 60, PI, TAU); g.rect(-37, -10, 14, 40, 6); g.rect(23, -10, 14, 40, 6); g.fill(L.acc); g.rect(-24, -22, 14, 5, 2); }
    if (L.style === "longZip") { g.fill(L.hair); g.arc(0, -8, 74, 60, PI, TAU); }
    if (L.style === "cap") { g.fill(L.hair); g.arc(0, -8, 74, 60, PI, TAU); }
    if (L.style === "bun") { g.fill(L.hair); g.arc(0, -8, 74, 60, PI, TAU); g.circle(0, -42, 30); g.fill(L.acc); g.rect(-8, -30, 16, 5, 2); }
    if (L.style === "cap") { g.fill(L.hair); g.ellipse(30, -18, 16, 34); }
    const hood = o.hood !== undefined ? o.hood : 0;
    if (hood > 0) {
      g.fill(L.top);
      const hy = lerp(-90, 0, hood);
      g.arc(0, hy - 4, 86, 84, PI, TAU);
      if (hood > 0.6) { g.rect(-43, hy - 6, 12, 44, 6); g.rect(31, hy - 6, 12, 44, 6); }
    }
    // 눈
    g.fill("#1d1412");
    if (o.happy) {
      g.stroke("#1d1412"); g.strokeWeight(3); g.noFill();
      g.arc(-13, 4, 12, 10, PI, TAU); g.arc(13, 4, 12, 10, PI, TAU); g.noStroke();
    } else if (m.role === "unni") { g.rect(-19, 2, 12, 4, 2); g.rect(7, 2, 12, 4, 2); }
    else { g.ellipse(-13, 4, 9, 12); g.ellipse(13, 4, 9, 12); g.fill(255); g.circle(-15, 1, 3); g.circle(11, 1, 3); }
    // 볼
    const bl = o.blush || 0;
    g.fill(255, 90, 140, 120 + bl * 100);
    g.ellipse(-22, 16, 14 + bl * 10, 8 + bl * 5);
    g.ellipse(22, 16, 14 + bl * 10, 8 + bl * 5);
    if (bl > 0.8) { g.stroke(255, 80, 130); g.strokeWeight(2); for (const k of [-1, 1]) for (let j = 0; j < 3; j++) g.line(k * (16 + j * 5), 12, k * (13 + j * 5), 20); g.noStroke(); }
    if (L.style === "longZip") { g.fill("#f1c38a"); g.rect(-30, 14, 12, 5, 2); } // 빠빠 반창고
    g.pop();
    g.pop();
  }

  dispose() {
    this.el.pause();
    this.el.remove();
    if (this.url) URL.revokeObjectURL(this.url);
    this.pg.remove();
    SND.stopSong();
  }
}

// =====================================================================
// 스티커 사진 효과: 영상마다 랜덤으로 여러 개 골라서 얼굴에 붙임 (보낼 때마다/볼 때마다 다름)
//   사랑 버전(언니→뚜뚜): 후광·날개·화관·리본·하트 안경·반짝이·하트 비·꽃잎·레이스 액자…
//   웃긴 버전(뚜뚜→언니 / 언니↔언니): 돼지코·왕눈이·삐에로 코·콧수염·눈물 폭포·똥 모자·코풍선…
//   F = 얼굴 상자 {cx, cy, w, h, top}, roll = 고개 기울기
// =====================================================================
const Stickers = {
  // 같은 자리(머리 위·눈·코·입·화면)에 두 개가 겹치지 않게 자리별로 묶음
  love: {
    head: ["halo", "flowerCrown", "catEars", "bunnyEars", "bow", "tiara"],
    eyes: ["heartGlasses", "kira", "starEyes"],
    cheek: ["kissMark", "cheekHearts", "freckleStars"],
    around: ["wings", "butterflies", "heartOutline", "rainbow"],
    screen: ["heartRain", "petals", "bokeh", "laceFrame", "sparkleFrame"],
  },
  funny: {
    head: ["poopHat", "bananaHat", "foreheadShine", "partyHat", "antenna"],
    eyes: ["googly", "nerdGlasses", "dizzy", "unibrow"],
    nose: ["pigNose", "clownNose", "snot"],
    mouth: ["bigStache", "partyHorn", "buckTeeth"],
    face: ["sweat", "anger", "tears", "bandaids", "bites"],
    screen: ["speedLines", "impact", "flies"],
  },
  costumes: ["dog", "cat", "pig", "bunny", "bear"],

  // 이번 영상에 붙일 스티커 뽑기
  // 규칙: 얼굴 자리(머리·눈·코·입·볼·얼굴)마다 스티커는 딱 하나 → 절대 겹치지 않음
  //   웃긴 버전: 얼굴 변형이 나오면 얼굴 스티커·분장은 없음 (화면 효과 하나만) / 변형이 없으면 분장 또는 얼굴 스티커 2개까지
  deal(theme) {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]);
    const out = { costume: null, warp: null, items: [], free: [] };
    let lib, slots;
    if (theme === "love") {
      lib = this.love;
      const all = shuffle(Object.keys(lib));
      slots = all.slice(0, 2 + Math.floor(Math.random() * 2)); // 2~3개 (얼굴 보정이 잘 보이게)
      out.free = all.slice(slots.length).filter((k) => k !== "screen" || !slots.includes("screen"));
    } else if (theme === "puppy" || theme === "frame") {
      lib = this.funny;
      if (Math.random() < 0.7) {
        out.warp = pick(["bigHead", "longFace", "wideFace", "tinyFace"]); // 얼굴 자체가 웃기게
        slots = Math.random() < 0.6 ? ["screen"] : [];
        out.free = [];
      } else {
        if (theme === "puppy" && Math.random() < 0.6) out.costume = pick(this.costumes);
        let keys = ["head", "eyes", "nose", "mouth", "face"];
        if (out.costume) keys = keys.filter((k) => k !== "head" && k !== "nose"); // 분장이 귀·코 자리를 씀
        keys = shuffle(keys);
        slots = keys.slice(0, out.costume ? 1 : 2);
        if (Math.random() < 0.5) slots.push("screen");
        out.free = keys.slice(slots.length).slice(0, 1); // 나중에 사건 때 하나만 더
      }
    } else return out;
    out.lib = lib;
    out.items = slots.map((sl, i) => ({ id: pick(lib[sl]), slot: sl, t0: 0.25 + i * 0.6 + Math.random() * 0.3, seed: Math.random() * 100 }));
    return out;
  },
  // 사건(박수·기습·맞음) 때: 아직 빈 자리가 남아 있으면 그 자리에만 하나 더 (최대 4개)
  add(deck, t) {
    if (!deck || !deck.lib || !deck.free || !deck.free.length || deck.items.length >= 4) return;
    const used = new Set(deck.items.map((x) => x.slot));
    const sl = deck.free.find((k) => !used.has(k));
    if (!sl) return;
    deck.free = deck.free.filter((k) => k !== sl);
    const arr = deck.lib[sl];
    deck.items.push({ id: arr[Math.floor(Math.random() * arr.length)], slot: sl, t0: t, seed: Math.random() * 100 });
  },
  pop(k) { // 뿅: 살짝 커졌다가 제자리
    if (k <= 0) return 0;
    if (k >= 1) return 1;
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
  },
  draw(vp, g, t, F, mouth, roll) {
    const deck = vp.deck;
    if (!deck) return;
    const now = millis() / 1000;
    if (deck.costume) this._costume(deck.costume, g, F, roll, now, vp);
    for (const it of deck.items) {
      const k = this.pop((t - it.t0) / 0.35);
      if (k <= 0) continue;
      const fn = this[it.id];
      if (fn) { g.push(); fn.call(this, g, F, roll, mouth, now, k, vp, it.seed); g.pop(); }
    }
  },

  // ---------- 도우미 ----------
  _face(g, F, roll) { g.translate(F.cx, F.cy); g.rotate(roll); },
  _star4(g, x, y, r, col = "#fff7c2") {
    g.noStroke(); g.fill(col);
    g.beginShape();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r; const a = (i / 8) * TAU - HALF_PI; g.vertex(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.endShape(CLOSE);
  },
  _flower(g, x, y, r, col) {
    g.noStroke(); g.fill(col);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.circle(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.9); }
    g.fill("#ffe066"); g.circle(x, y, r * 0.6);
  },
  _heart(g, x, y, s, col, a = 255) {
    const c = color(col); c.setAlpha(a);
    g.noStroke(); g.fill(c);
    g.beginShape();
    g.vertex(x, y + s * 0.42);
    g.bezierVertex(x - s * 0.95, y - s * 0.15, x - s * 0.45, y - s * 0.8, x, y - s * 0.32);
    g.bezierVertex(x + s * 0.45, y - s * 0.8, x + s * 0.95, y - s * 0.15, x, y + s * 0.42);
    g.endShape(CLOSE);
  },
  _outline(g, w = 4) { g.stroke(40, 30, 40); g.strokeWeight(w); },

  // ================= 사랑 버전 =================
  halo(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(0, -F.h * 0.78 + Math.sin(now * 2.4) * 4);
    g.scale(k);
    g.drawingContext.shadowColor = "rgba(255,220,120,.95)"; g.drawingContext.shadowBlur = 22;
    g.noFill(); g.stroke(255, 214, 90); g.strokeWeight(F.w * 0.05);
    g.ellipse(0, 0, F.w * 0.78, F.w * 0.2);
    g.stroke(255, 250, 210); g.strokeWeight(F.w * 0.018);
    g.ellipse(0, 0, F.w * 0.78, F.w * 0.2);
    g.drawingContext.shadowBlur = 0;
    for (let i = 0; i < 3; i++) this._star4(g, Math.cos(now * 2 + i * 2.1) * F.w * 0.42, Math.sin(now * 2 + i * 2.1) * F.w * 0.1 - 6, 7 + (i % 2) * 4);
  },
  tiara(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(0, -F.h * 0.6); g.scale(k);
    g.fill("#ffd36b"); this._outline(g, 3);
    g.beginShape();
    const w = F.w * 0.5;
    g.vertex(-w, 10); for (let i = 0; i <= 4; i++) { g.vertex(-w + (i * w) / 2, i % 2 ? -10 : -28 - (i === 2 ? 10 : 0)); } g.vertex(w, 10);
    g.endShape(CLOSE);
    g.noStroke();
    for (const [x, c] of [[-w * 0.5, "#ff6fa5"], [0, "#7ad8ff"], [w * 0.5, "#b388ff"]]) { g.fill(c); g.circle(x, -4, 10); }
    this._star4(g, w * 0.2, -30, 8 + Math.sin(now * 6) * 3);
  },
  flowerCrown(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.scale(k);
    const cols = ["#ff8fb3", "#ffd1e3", "#ffb3c7", "#fff0f6", "#ff6fa5"];
    for (let i = 0; i < 9; i++) {
      const a = PI + (i / 8) * PI;
      const x = Math.cos(a) * F.w * 0.52, y = -F.h * 0.42 + Math.sin(a) * F.h * 0.22;
      g.fill("#7cc47c"); g.noStroke(); g.ellipse(x + 8, y + 4, 16, 8);
      this._flower(g, x, y, F.w * 0.075 + (i % 2) * 4, cols[i % cols.length]);
    }
  },
  catEars(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    for (const s of [-1, 1]) {
      g.push(); g.translate(s * F.w * 0.34, -F.h * 0.55); g.rotate(s * 0.25); g.scale(k);
      g.fill("#ffc2d8"); this._outline(g, 4);
      g.triangle(-F.w * 0.14, 10, F.w * 0.14, 10, 0, -F.h * 0.3);
      g.noStroke(); g.fill("#ff8fb3"); g.triangle(-F.w * 0.07, 6, F.w * 0.07, 6, 0, -F.h * 0.18);
      g.pop();
    }
  },
  bunnyEars(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    for (const s of [-1, 1]) {
      g.push(); g.translate(s * F.w * 0.2, -F.h * 0.62); g.rotate(s * (0.18 + Math.sin(now * 3 + s) * 0.06)); g.scale(k);
      g.fill(255); this._outline(g, 4); g.ellipse(0, -F.h * 0.3, F.w * 0.2, F.h * 0.62);
      g.noStroke(); g.fill("#ffb3cc"); g.ellipse(0, -F.h * 0.28, F.w * 0.09, F.h * 0.45);
      g.pop();
    }
  },
  bow(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(F.w * 0.32, -F.h * 0.55); g.rotate(0.3 + Math.sin(now * 3) * 0.05); g.scale(k);
    g.fill("#ff5d8f"); this._outline(g, 3);
    g.triangle(0, 0, -F.w * 0.3, -F.h * 0.16, -F.w * 0.3, F.h * 0.16);
    g.triangle(0, 0, F.w * 0.3, -F.h * 0.16, F.w * 0.3, F.h * 0.16);
    g.fill("#ff2d6f"); g.circle(0, 0, F.w * 0.12);
    g.noStroke(); g.fill(255, 255, 255, 120); g.ellipse(-F.w * 0.17, -F.h * 0.05, F.w * 0.08, F.h * 0.04);
  },
  heartGlasses(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(0, -F.h * 0.07); g.scale(k);
    for (const s of [-1, 1]) {
      this._heart(g, s * F.w * 0.21, 0, F.w * 0.36, "#ff4f8b", 200);
      g.fill(255, 255, 255, 120); g.noStroke(); g.ellipse(s * F.w * 0.21 - F.w * 0.06, -F.w * 0.06, F.w * 0.07, F.w * 0.04);
    }
    g.stroke("#ff4f8b"); g.strokeWeight(5); g.line(-F.w * 0.08, -F.w * 0.02, F.w * 0.08, -F.w * 0.02);
  },
  kira(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    const pts = [[-0.42, -0.22], [0.44, -0.18], [-0.3, 0.05], [0.36, 0.08], [0.05, -0.42], [-0.5, 0.25], [0.52, 0.28]];
    pts.forEach(([x, y], i) => { const tw = 0.5 + 0.5 * Math.sin(now * 7 + i * 1.7); this._star4(g, x * F.w, y * F.h, (6 + tw * 10) * k, i % 2 ? "#ffffff" : "#fff3a0"); });
  },
  starEyes(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    for (const s of [-1, 1]) { g.push(); g.translate(s * F.w * 0.2, -F.h * 0.07); g.rotate(now * 2 * s); this._star4(g, 0, 0, F.w * 0.13 * k * (1 + Math.sin(now * 8) * 0.08), "#ffe14d"); g.pop(); }
  },
  blushPlus(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.noStroke();
    for (const s of [-1, 1]) {
      for (let r = 4; r > 0; r--) { g.fill(255, 60, 110, 34 * k); g.ellipse(s * F.w * 0.28, F.h * 0.14, F.w * 0.3 * r * 0.5, F.h * 0.14 * r * 0.5); }
      g.stroke(255, 70, 120, 220 * k); g.strokeWeight(3);
      for (let j = 0; j < 3; j++) g.line(s * F.w * (0.2 + j * 0.06), F.h * 0.1, s * F.w * (0.16 + j * 0.06), F.h * 0.17);
      g.noStroke();
    }
  },
  kissMark(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(-F.w * 0.3, F.h * 0.12); g.rotate(-0.4); g.scale(k * (F.w / 160));
    g.noStroke(); g.fill(235, 40, 80, 210);
    g.beginShape(); g.vertex(-22, 0); g.bezierVertex(-14, -14, -4, -12, 0, -6); g.bezierVertex(4, -12, 14, -14, 22, 0); g.bezierVertex(10, -2, -10, -2, -22, 0); g.endShape(CLOSE);
    g.beginShape(); g.vertex(-22, 2); g.bezierVertex(-10, 18, 10, 18, 22, 2); g.bezierVertex(10, 4, -10, 4, -22, 2); g.endShape(CLOSE);
  },
  freckleStars(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const tw = 0.6 + 0.4 * Math.sin(now * 5 + i * 2 + s);
      this._star4(g, s * F.w * (0.22 + i * 0.05), F.h * (0.08 + (i % 2) * 0.06), 4.5 * k * tw, i % 2 ? "#ffffff" : "#fff3a0");
    }
  },
  cheekHearts(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    for (const s of [-1, 1]) this._heart(g, s * F.w * 0.3, F.h * 0.14, F.w * 0.14 * k * (1 + Math.sin(now * 6) * 0.1), "#ff6f9a", 230);
  },
  wings(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    const flap = Math.sin(now * 5) * 0.15;
    for (const s of [-1, 1]) {
      g.push(); g.translate(s * F.w * 0.62, F.h * 0.25); g.rotate(s * (-0.4 + flap)); g.scale(s * k, k);
      g.fill(255, 255, 255, 235); this._outline(g, 3);
      for (let i = 0; i < 3; i++) g.ellipse(F.w * (0.18 + i * 0.1), -F.h * (0.12 + i * 0.07), F.w * (0.45 - i * 0.08), F.h * 0.16);
      g.pop();
    }
  },
  butterflies(g, F, roll, m, now, k, vp, seed) {
    for (let i = 0; i < 3; i++) {
      const a = now * (0.8 + i * 0.2) + i * 2.1 + seed;
      const x = F.cx + Math.cos(a) * F.w * (0.75 + i * 0.1), y = F.cy - F.h * 0.2 + Math.sin(a * 1.3) * F.h * 0.45;
      const fl = Math.abs(Math.sin(now * 14 + i));
      g.push(); g.translate(x, y); g.scale(k);
      const col = ["#b388ff", "#7ad8ff", "#ffb3cc"][i];
      g.noStroke(); g.fill(col);
      for (const s of [-1, 1]) { g.ellipse(s * 9 * fl, -5, 18 * fl, 16); g.ellipse(s * 7 * fl, 7, 12 * fl, 11); }
      g.fill(60, 40, 60); g.ellipse(0, 0, 4, 18);
      g.pop();
    }
  },
  heartOutline(g, F, roll, m, now, k) {
    g.translate(F.cx, F.cy + F.h * 0.08);
    const s = F.w * 1.9 * k * (1 + Math.sin(now * 5) * 0.03);
    g.noFill(); g.strokeWeight(10); g.stroke(255, 255, 255, 220);
    g.beginShape(); g.vertex(0, s * 0.42); g.bezierVertex(-s * 0.95, -s * 0.15, -s * 0.45, -s * 0.8, 0, -s * 0.32); g.bezierVertex(s * 0.45, -s * 0.8, s * 0.95, -s * 0.15, 0, s * 0.42); g.endShape();
    g.strokeWeight(5); g.stroke(255, 79, 139, 230); g.beginShape(); g.vertex(0, s * 0.42); g.bezierVertex(-s * 0.95, -s * 0.15, -s * 0.45, -s * 0.8, 0, -s * 0.32); g.bezierVertex(s * 0.45, -s * 0.8, s * 0.95, -s * 0.15, 0, s * 0.42); g.endShape();
  },
  rainbow(g, F, roll, m, now, k) {
    g.translate(F.cx, F.top - F.h * 0.05);
    g.noFill();
    const cols = ["#ff6b6b", "#ffb36b", "#ffe66b", "#7ee08a", "#6bc7ff", "#b388ff"];
    cols.forEach((c, i) => { g.stroke(c); g.strokeWeight(9); g.arc(0, 0, (F.w * 1.7 - i * 18) * k, (F.h * 1.1 - i * 18) * k, PI, TAU); });
  },
  heartRain(g, F, roll, m, now, k, vp) {
    for (let i = 0; i < 16; i++) {
      const x = ((i * 97 + 30) % vp.W), y = ((now * (50 + (i % 4) * 14) + i * 53) % (vp.H + 60)) - 30;
      this._heart(g, x + Math.sin(now * 2 + i) * 10, y, (12 + (i % 3) * 6) * k, i % 2 ? "#ff6fa5" : "#ffb3cc", 220);
    }
  },
  petals(g, F, roll, m, now, k, vp) {
    g.noStroke();
    for (let i = 0; i < 18; i++) {
      const x = ((i * 71 + 15) % vp.W) + Math.sin(now * 1.5 + i) * 20, y = ((now * (35 + (i % 5) * 8) + i * 41) % (vp.H + 40)) - 20;
      g.push(); g.translate(x, y); g.rotate(now * 2 + i); g.fill(255, 170 + (i % 3) * 20, 200, 220 * k); g.ellipse(0, 0, 14, 8); g.pop();
    }
  },
  bokeh(g, F, roll, m, now, k, vp) {
    g.noStroke();
    for (let i = 0; i < 14; i++) {
      const x = (i * 131) % vp.W, y = vp.H - ((now * 22 + i * 67) % (vp.H + 60));
      g.fill(255, 220 + (i % 3) * 10, 240, 70 * k); g.circle(x, y, 22 + (i % 4) * 12);
    }
  },
  laceFrame(g, F, roll, m, now, k, vp) {
    const W = vp.W, H = vp.H, b = 16;
    g.noStroke(); g.fill(255, 214, 230, 235 * k);
    g.rect(0, 0, W, b); g.rect(0, H - b, W, b); g.rect(0, 0, b, H); g.rect(W - b, 0, b, H);
    g.fill(255, 255, 255, 240 * k);
    for (let x = 0; x < W; x += 20) { g.circle(x + 10, b, 18); g.circle(x + 10, H - b, 18); }
    for (let y = 0; y < H; y += 20) { g.circle(b, y + 10, 18); g.circle(W - b, y + 10, 18); }
    for (const [x, y] of [[26, 26], [W - 26, 26], [26, H - 26], [W - 26, H - 26]]) this._heart(g, x, y, 34 * k, "#ff4f8b");
  },
  sparkleFrame(g, F, roll, m, now, k, vp) {
    const W = vp.W, H = vp.H;
    for (let i = 0; i < 22; i++) {
      const p = i / 22, edge = i % 4;
      const x = edge === 0 ? p * W * 4 % W : edge === 1 ? W - 14 : edge === 2 ? (1 - p) * W * 4 % W : 14;
      const y = edge === 0 ? 14 : edge === 1 ? p * H * 4 % H : edge === 2 ? H - 14 : (1 - p) * H * 4 % H;
      this._star4(g, x, y, (6 + 6 * Math.abs(Math.sin(now * 5 + i))) * k, i % 2 ? "#ffffff" : "#ffe14d");
    }
  },

  // ================= 웃긴 버전 =================
  poopHat(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(0, -F.h * 0.62); g.scale(k * (1 + Math.sin(now * 8) * 0.03));
    const w = F.w * 0.5;
    g.fill("#8a5a35"); this._outline(g, 4);
    g.ellipse(0, 0, w * 1.4, w * 0.5); g.ellipse(0, -w * 0.3, w * 1.05, w * 0.42); g.ellipse(0, -w * 0.56, w * 0.7, w * 0.34);
    g.triangle(-w * 0.12, -w * 0.66, w * 0.12, -w * 0.66, w * 0.05, -w * 0.92);
    g.noStroke(); g.fill(255); g.circle(-w * 0.18, -w * 0.3, w * 0.16); g.circle(w * 0.18, -w * 0.3, w * 0.16);
    g.fill(30); g.circle(-w * 0.16, -w * 0.28, w * 0.07); g.circle(w * 0.2, -w * 0.28, w * 0.07);
  },
  bananaHat(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(0, -F.h * 0.62); g.rotate(-0.2 + Math.sin(now * 4) * 0.08); g.scale(k);
    g.fill("#ffe14d"); this._outline(g, 4);
    g.beginShape(); g.vertex(-F.w * 0.4, 0); g.bezierVertex(-F.w * 0.2, -F.h * 0.25, F.w * 0.2, -F.h * 0.25, F.w * 0.4, 0); g.bezierVertex(F.w * 0.2, -F.h * 0.12, -F.w * 0.2, -F.h * 0.12, -F.w * 0.4, 0); g.endShape(CLOSE);
    g.noStroke(); g.fill("#6b4a2a"); g.circle(F.w * 0.4, 0, 8); g.circle(-F.w * 0.4, 0, 8);
  },
  foreheadShine(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.noStroke(); g.fill(255, 255, 255, 170 * k); g.ellipse(-F.w * 0.08, -F.h * 0.33, F.w * 0.3, F.h * 0.09);
    this._star4(g, F.w * 0.12, -F.h * 0.38, (10 + Math.sin(now * 9) * 4) * k, "#ffffff");
    this._star4(g, -F.w * 0.25, -F.h * 0.3, (6 + Math.cos(now * 7) * 3) * k, "#ffffff");
  },
  partyHat(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(F.w * 0.15, -F.h * 0.55); g.rotate(0.35); g.scale(k);
    g.fill("#7ad8ff"); this._outline(g, 4);
    g.triangle(-F.w * 0.2, 0, F.w * 0.2, 0, 0, -F.h * 0.55);
    g.noStroke(); g.fill("#ff6fa5");
    for (let i = 1; i < 4; i++) g.circle(Math.sin(i) * F.w * 0.05, -F.h * 0.13 * i, 9);
    g.fill("#ffe14d"); g.circle(0, -F.h * 0.57, 18);
  },
  antenna(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    for (const s of [-1, 1]) {
      g.push(); g.translate(s * F.w * 0.18, -F.h * 0.55); g.rotate(s * 0.3 + Math.sin(now * 9 + s) * 0.15); g.scale(k);
      this._outline(g, 4); g.line(0, 0, 0, -F.h * 0.35);
      g.fill("#7ee08a"); g.circle(0, -F.h * 0.38, F.w * 0.13);
      g.pop();
    }
  },
  googly(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    for (const s of [-1, 1]) {
      const x = s * F.w * 0.2, y = -F.h * 0.07, r = F.w * 0.22 * k;
      g.fill(255); this._outline(g, 4); g.circle(x, y, r);
      g.noStroke(); g.fill(20);
      g.circle(x + Math.sin(now * 11 + s) * r * 0.2, y + Math.abs(Math.cos(now * 7 + s)) * r * 0.2, r * 0.45);
    }
  },
  nerdGlasses(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(0, -F.h * 0.07); g.scale(k);
    g.noFill(); g.stroke(25); g.strokeWeight(8);
    for (const s of [-1, 1]) g.rect(s * F.w * 0.21 - F.w * 0.14, -F.w * 0.1, F.w * 0.28, F.w * 0.2, 6);
    g.line(-F.w * 0.07, 0, F.w * 0.07, 0);
    g.noStroke(); g.fill(255, 255, 255, 230); g.rect(-F.w * 0.06, -8, F.w * 0.12, 16, 3);
    g.stroke(200); g.strokeWeight(2); for (let i = -2; i <= 2; i++) g.line(i * 5, -8, i * 5, 8);
  },
  dizzy(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.noFill(); g.stroke(30); g.strokeWeight(3.5);
    for (const s of [-1, 1]) {
      g.push(); g.translate(s * F.w * 0.2, -F.h * 0.07); g.rotate(now * 6 * s); g.scale(k);
      g.beginShape(); for (let a = 0; a < 12; a += 0.3) g.vertex(Math.cos(a) * a * 1.6, Math.sin(a) * a * 1.6); g.endShape();
      g.pop();
    }
    for (let i = 0; i < 3; i++) { const a = now * 3 + i * 2.1; this._star4(g, Math.cos(a) * F.w * 0.45, -F.h * 0.55 + Math.sin(a) * 10, 10 * k, "#ffe14d"); }
  },
  unibrow(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.noStroke(); g.fill(25);
    g.translate(0, -F.h * 0.22 + Math.sin(now * 10) * 2); g.scale(k);
    g.beginShape(); g.vertex(-F.w * 0.38, 6); g.bezierVertex(-F.w * 0.2, -10, F.w * 0.2, -10, F.w * 0.38, 6); g.bezierVertex(F.w * 0.2, 2, -F.w * 0.2, 2, -F.w * 0.38, 6); g.endShape(CLOSE);
  },
  pigNose(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(0, F.h * 0.08); g.scale(k);
    g.fill("#ffa3bd"); this._outline(g, 4); g.ellipse(0, 0, F.w * 0.26, F.w * 0.19);
    g.noStroke(); g.fill("#c2557a"); g.ellipse(-F.w * 0.05, 0, F.w * 0.05, F.w * 0.08); g.ellipse(F.w * 0.05, 0, F.w * 0.05, F.w * 0.08);
  },
  clownNose(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(0, F.h * 0.06); g.scale(k * (1 + Math.sin(now * 9) * 0.05));
    g.fill("#ff3b3b"); this._outline(g, 3); g.circle(0, 0, F.w * 0.2);
    g.noStroke(); g.fill(255, 255, 255, 200); g.ellipse(-F.w * 0.04, -F.w * 0.04, F.w * 0.06, F.w * 0.04);
  },
  snot(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    const cyc = (now * 0.6) % 1, r = F.w * (0.05 + cyc * 0.22);
    g.fill(170, 230, 255, 150); g.stroke(255, 255, 255, 200); g.strokeWeight(2);
    if (cyc < 0.92) g.circle(F.w * 0.05, F.h * 0.12 + r * 0.4, r * 2 * k);
    g.noStroke(); g.fill(255, 255, 255, 180); g.ellipse(F.w * 0.05 - r * 0.4, F.h * 0.12, r * 0.4, r * 0.25);
  },
  bigStache(g, F, roll, m, now, k) {
    g.translate(m.x, m.y - F.h * 0.07); g.rotate(roll + Math.sin(now * 10) * 0.05); g.scale(k);
    g.fill(35); g.noStroke();
    for (const s of [-1, 1]) {
      g.beginShape(); g.vertex(0, 0);
      g.bezierVertex(s * F.w * 0.12, -F.h * 0.07, s * F.w * 0.3, -F.h * 0.02, s * F.w * 0.34, -F.h * 0.1);
      g.bezierVertex(s * F.w * 0.4, -F.h * 0.02, s * F.w * 0.22, F.h * 0.06, 0, F.h * 0.03);
      g.endShape(CLOSE);
    }
  },
  partyHorn(g, F, roll, m, now, k) {
    const ext = (0.4 + 0.6 * Math.abs(Math.sin(now * 3))) * k;
    g.translate(m.x, m.y); g.rotate(roll + 0.15);
    g.fill("#ff6fa5"); this._outline(g, 3);
    g.rect(0, -7, F.w * 0.18, 14, 3);
    g.noStroke();
    for (let i = 0; i < 6; i++) { g.fill(i % 2 ? "#ffe14d" : "#7ad8ff"); g.rect(F.w * 0.18 + i * F.w * 0.09 * ext, -6, F.w * 0.09 * ext + 1, 12); }
  },
  buckTeeth(g, F, roll, m, now, k) {
    g.translate(m.x, m.y - 4); g.rotate(roll); g.scale(k);
    g.fill(255); this._outline(g, 3);
    g.rect(-F.w * 0.07, 0, F.w * 0.07, F.h * 0.1, 0, 0, 4, 4);
    g.rect(0, 0, F.w * 0.07, F.h * 0.1, 0, 0, 4, 4);
  },
  sweat(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.noStroke();
    for (let i = 0; i < 3; i++) {
      const y = -F.h * 0.35 + ((now * 50 + i * 40) % (F.h * 0.6));
      g.fill(120, 200, 255, 230 * k);
      g.push(); g.translate(F.w * (0.42 + i * 0.05), y); g.ellipse(0, 0, 14, 20); g.triangle(-6, -4, 6, -4, 0, -16); g.pop();
    }
  },
  anger(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.translate(F.w * 0.32, -F.h * 0.38); g.scale(k * (1 + Math.abs(Math.sin(now * 8)) * 0.18));
    g.noFill(); g.stroke("#ff2d2d"); g.strokeWeight(6);
    for (let i = 0; i < 4; i++) { g.push(); g.rotate((i * HALF_PI)); g.arc(10, 10, 18, 18, PI, PI + HALF_PI); g.pop(); }
  },
  tears(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.noStroke();
    for (const s of [-1, 1]) {
      g.fill(110, 190, 255, 200 * k);
      const x = s * F.w * 0.2;
      g.rect(x - 7, -F.h * 0.04, 14, F.h * 0.9 * k, 6);
      for (let i = 0; i < 4; i++) g.circle(x + Math.sin(now * 9 + i) * 8, -F.h * 0.04 + ((now * 160 + i * 35) % (F.h * 0.9)), 9);
    }
  },
  bandaids(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    for (const [x, y, r] of [[-0.3, -0.3, 0.6], [0.32, 0.14, -0.5]]) {
      g.push(); g.translate(x * F.w, y * F.h); g.scale(k);
      for (const a of [r, r + HALF_PI]) { g.push(); g.rotate(a); g.fill("#f5c28a"); g.noStroke(); g.rect(-F.w * 0.1, -6, F.w * 0.2, 12, 5); g.fill("#e0a868"); g.rect(-6, -5, 12, 10); g.pop(); }
      g.pop();
    }
  },
  bites(g, F, roll, m, now, k) {
    this._face(g, F, roll);
    g.noStroke();
    for (const [x, y] of [[-0.3, 0.2], [0.25, -0.28], [0.36, 0.22], [-0.1, -0.36]]) {
      g.fill(255, 90, 90, 160 * k); g.circle(x * F.w, y * F.h, 18 * k); g.fill(255, 200, 200, 200 * k); g.circle(x * F.w - 2, y * F.h - 2, 6 * k);
    }
  },
  speedLines(g, F, roll, m, now, k, vp) {
    const W = vp.W, H = vp.H;
    g.stroke(30, 30, 30, 140 * k); g.strokeWeight(3);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU + Math.sin(now * 20 + i) * 0.02, r0 = Math.max(W, H) * (0.42 + ((i * 37) % 10) / 60);
      g.line(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0, W / 2 + Math.cos(a) * W, H / 2 + Math.sin(a) * W);
    }
  },
  impact(g, F, roll, m, now, k) {
    g.translate(F.cx - F.w * 0.62, F.top);
    const s = k * (1 + Math.abs(Math.sin(now * 6)) * 0.15);
    g.scale(s);
    g.fill("#ffe14d"); this._outline(g, 4);
    g.beginShape(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 18 : 40; const a = (i / 16) * TAU; g.vertex(Math.cos(a) * r, Math.sin(a) * r); } g.endShape(CLOSE);
    g.noStroke(); g.fill("#ff3b3b"); g.rect(-4, -18, 8, 24, 3); g.circle(0, 14, 8); // ! 표시 (글씨 대신 그림)
  },
  flies(g, F, roll, m, now, k) {
    for (let i = 0; i < 3; i++) {
      const a = now * (3 + i) + i * 2;
      const x = F.cx + Math.cos(a) * F.w * 0.55, y = F.top - F.h * 0.15 + Math.sin(a * 1.7) * 18;
      g.noStroke(); g.fill(30); g.circle(x, y, 8 * k);
      g.fill(255, 255, 255, 180); g.ellipse(x - 4, y - 5, 8 * k, 5 * k); g.ellipse(x + 4, y - 5, 8 * k, 5 * k);
      g.stroke(30, 30, 30, 90); g.strokeWeight(1.5); g.noFill(); g.arc(x - 20, y + 8, 30, 20, -0.5, 1.2);
    }
  },

  // ================= 뚜뚜가 보낸 영상: 동물 분장 (랜덤 하나) =================
  _costume(id, g, F, roll, now, vp) {
    const flap = Math.sin(now * 30) * (vp.fx.earFlap || 0) * 0.5;
    g.push(); this._face(g, F, roll); g.noStroke();
    if (id === "dog") {
      for (const k of [-1, 1]) {
        g.push(); g.translate(k * F.w * 0.36, -F.h * 0.55); g.rotate(k * (0.45 + flap + Math.sin(now * 3) * 0.04));
        g.fill("#a0673f"); g.ellipse(0, -F.h * 0.2, F.w * 0.32, F.h * 0.48);
        g.fill("#e8b9a0"); g.ellipse(0, -F.h * 0.18, F.w * 0.16, F.h * 0.3);
        g.fill("#7b4a2a"); g.push(); g.translate(k * F.w * 0.03, -F.h * 0.4); g.rotate(k * 0.6); g.ellipse(0, 0, F.w * 0.22, F.h * 0.16); g.pop();
        g.pop();
      }
      g.fill("#2b2b38"); g.ellipse(0, F.h * 0.06, F.w * 0.14, F.w * 0.1);
    } else if (id === "cat") {
      for (const k of [-1, 1]) {
        g.push(); g.translate(k * F.w * 0.34, -F.h * 0.55); g.rotate(k * (0.25 + flap));
        g.fill("#f2a65a"); g.triangle(-F.w * 0.15, 10, F.w * 0.15, 10, 0, -F.h * 0.3);
        g.fill("#ffd6c2"); g.triangle(-F.w * 0.07, 6, F.w * 0.07, 6, 0, -F.h * 0.17);
        g.pop();
      }
      g.fill("#ff8fa3"); g.triangle(-F.w * 0.05, F.h * 0.04, F.w * 0.05, F.h * 0.04, 0, F.h * 0.1);
      g.stroke(40); g.strokeWeight(2.5);
      for (const k of [-1, 1]) for (let i = -1; i <= 1; i++) g.line(k * F.w * 0.12, F.h * 0.1 + i * 6, k * F.w * 0.45, F.h * 0.06 + i * 12);
      g.noStroke();
    } else if (id === "pig") {
      for (const k of [-1, 1]) {
        g.push(); g.translate(k * F.w * 0.36, -F.h * 0.5); g.rotate(k * (0.6 + flap));
        g.fill("#ff9fbc"); g.triangle(-F.w * 0.13, 8, F.w * 0.13, 8, k * F.w * 0.05, -F.h * 0.22);
        g.pop();
      }
      g.fill("#ffa3bd"); g.ellipse(0, F.h * 0.08, F.w * 0.26, F.w * 0.19);
      g.fill("#c2557a"); g.ellipse(-F.w * 0.05, F.h * 0.08, F.w * 0.05, F.w * 0.08); g.ellipse(F.w * 0.05, F.h * 0.08, F.w * 0.05, F.w * 0.08);
    } else if (id === "bunny") {
      for (const k of [-1, 1]) {
        g.push(); g.translate(k * F.w * 0.2, -F.h * 0.62); g.rotate(k * (0.15 + flap + Math.sin(now * 3 + k) * 0.06));
        g.fill(255); g.ellipse(0, -F.h * 0.3, F.w * 0.2, F.h * 0.62);
        g.fill("#ffb3cc"); g.ellipse(0, -F.h * 0.28, F.w * 0.09, F.h * 0.45);
        g.pop();
      }
      g.fill("#ff8fa3"); g.ellipse(0, F.h * 0.07, F.w * 0.09, F.w * 0.07);
      g.fill(255); g.stroke(40); g.strokeWeight(2); g.rect(-F.w * 0.05, F.h * 0.23, F.w * 0.1, F.h * 0.08, 0, 0, 3, 3); g.line(0, F.h * 0.23, 0, F.h * 0.31); g.noStroke();
    } else if (id === "bear") {
      for (const k of [-1, 1]) { g.fill("#8a5a35"); g.circle(k * F.w * 0.42, -F.h * 0.5, F.w * 0.34); g.fill("#d9a77a"); g.circle(k * F.w * 0.42, -F.h * 0.5, F.w * 0.17); }
      g.fill(230, 200, 160, 200); g.ellipse(0, F.h * 0.14, F.w * 0.36, F.w * 0.26);
      g.fill("#3a2418"); g.ellipse(0, F.h * 0.07, F.w * 0.13, F.w * 0.09);
    }
    g.pop();
    // 꼬리 (분장마다 다른 꼬리가 화면 아래에서 살랑)
    g.push(); g.noStroke();
    g.translate(vp.W * 0.82, vp.H + 10);
    g.rotate(-0.6 + Math.sin(now * 16) * 0.5);
    const tc = { dog: "#a0673f", cat: "#f2a65a", pig: "#ff9fbc", bunny: "#ffffff", bear: "#8a5a35" }[id];
    g.fill(tc);
    if (id === "bunny" || id === "bear") g.circle(0, -40, 60);
    else if (id === "pig") { g.noFill(); g.stroke(tc); g.strokeWeight(10); g.beginShape(); for (let a = 0; a < 9; a += 0.4) g.vertex(Math.cos(a) * a * 3, -40 - a * 6 + Math.sin(a) * a * 3); g.endShape(); }
    else { g.ellipse(0, -60, 46, 120); g.fill(shade(tc, 0.15)); g.ellipse(0, -100, 30, 44); }
    g.pop();
  },
};
