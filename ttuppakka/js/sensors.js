// =====================================================================
// sensors.js — 몸으로 하는 입력 4가지
//   닦기   : 손 위치 (ml5 handPose) — 손이 안 잡히면 화면 속 움직임(프레임 차이)으로 대신
//   후후   : 마이크 소리 크기 (+ 입 오므림)
//   박수   : 짧고 큰 소리 (마이크) 또는 두 손이 탁 붙는 순간
//   기울이기: 얼굴(ml5 faceMesh) 두 눈을 잇는 선의 각도
//   + 욕(음성인식): 영상 번역에서 '사랑 버전'일 때 입에 하트를 붙이려고
//
// 좌표는 전부 '거울에 비친 화면' 기준 0~1
//
// 카메라·마이크 없이 테스트할 때 키
//   ← → 고개 기울이기 · 스페이스(누르고 있기) 후후 · C 박수 · 마우스 드래그 닦기 · X 욕 · 0 센서 숫자
// =====================================================================

const Sensors = {
  camOn: false, micOn: false, speechOn: false,
  video: null, stream: null, micStream: null,
  faces: [], hands: [],
  base: { mouthW: 0.4, ok: false },
  rollBase: 0, // 평소 고개 각도 (카메라가 비스듬하거나 원래 고개가 살짝 기운 사람도 '똑바로'를 0으로)
  m: { hasFace: false, faceBox: null, pucker: 0, roll: 0, tilt: 0, vol: 0, blow: 0, hands: 0, motion: 0, mx: 0.5, my: 0.5 },
  g: { boxes: [], palms: [] },
  lastText: "",
  mouse: { down: false, x: 0.5, y: 0.5 },

  _listeners: {}, _keys: {},
  _lastClap: 0, _tiltState: 0, _heardAt: 0,
  micGain: +(localStorage.getItem("tpk.micGain") || 1),
  setMicGain(g) { this.micGain = constrain(g, 0.25, 8); localStorage.setItem("tpk.micGain", this.micGain); },
  // 마이크가 켜져 있는데 몇 초째 아무 소리도 안 들어오면 true
  get micSilent() { return this.micOn && millis() - this._heardAt > 3000; },
  _speechRun: 0, _emitted: new Map(),

  status: { cam: "off", mic: "off", face: "off", hand: "off", speech: "off" },
  camError: "",

  async start({ cam = true, mic = true } = {}) {
    this._bindKeys();
    const jobs = [];
    if (cam) jobs.push(this._startCam());
    if (mic && !this.micOn) jobs.push(this._startMic().catch((e) => { this.status.mic = this._errKind(e); this.micError = (e && (e.name + ": " + e.message)) || ""; console.warn("마이크 실패", e); }));
    await Promise.all(jobs);
    if (mic && this.micOn && !this.rec) this._startSpeech();
  },

  _errKind(e) {
    const n = (e && e.name) || "", msg = ((e && e.message) || "").toLowerCase();
    // 크롬에선 허용했는데 맥(시스템)이 크롬의 마이크·카메라를 막은 경우
    if (n === "NotAllowedError" && /system/.test(msg)) return "system";
    if (n === "NotAllowedError" || n === "SecurityError") return "denied";
    if (n === "NotReadableError" || n === "TrackStartError" || n === "AbortError") return "busy";
    if (n === "NotFoundError" || n === "OverconstrainedError") return "nodevice";
    return "error";
  },

  async _startCam() {
    if (this.camOn) return;
    this.status.cam = "asking";
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.status.cam = location.protocol === "file:" ? "file" : "error";
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" }, audio: false });
    } catch (e) {
      console.warn("카메라 실패", e);
      this.status.cam = this._errKind(e);
      this.camError = (e && (e.name + ": " + e.message)) || "";
      return;
    }
    const el = document.createElement("video");
    el.playsInline = true;
    el.setAttribute("playsinline", "");
    el.muted = true;
    el.autoplay = true;
    el.srcObject = stream;
    el.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1"; // 완전히 숨기면 아이폰이 영상을 멈춤
    document.body.appendChild(el);
    await new Promise((res) => (el.readyState >= 1 ? res() : (el.onloadedmetadata = res)));
    try { await el.play(); } catch (e) {}
    el.width = el.videoWidth || 640;
    el.height = el.videoHeight || 480;
    this.video = new p5.MediaElement(el, p5.instance);
    this.video.width = el.width;
    this.video.height = el.height;
    this.stream = stream;
    this.camOn = true;
    this.status.cam = "on";
    // 움직임 감지용 작은 캔버스
    this._mc = document.createElement("canvas");
    this._mc.width = 48; this._mc.height = 36;
    this._mctx = this._mc.getContext("2d", { willReadFrequently: true });
    this._startModels();
  },

  _startModels() {
    if (typeof ml5 === "undefined") {
      this.status.face = this.status.hand = "error";
      return console.warn("ml5 없음 → 움직임 감지/키보드로");
    }
    this.status.face = "loading";
    this.status.hand = "loading";
    try {
      const face = ml5.faceMesh({ maxFaces: 1, refineLandmarks: false, flipped: true }, (r, err) => {
        if (err) { this.status.face = "error"; return console.warn("faceMesh 로딩 실패", err); }
        face.detectStart(this.video, (res) => { this.faces = res || []; });
        this.status.face = "ready";
      });
    } catch (e) { this.status.face = "error"; console.warn("faceMesh 실패", e); }
    try {
      const hand = ml5.handPose({ maxHands: 2, flipped: true }, (r, err) => {
        if (err) { this.status.hand = "error"; return console.warn("handPose 로딩 실패", err); }
        this._handModel = hand;
        this.status.hand = "ready";
        this.needHands(this._wantHands || !IS_TOUCH);
      });
    } catch (e) { this.status.hand = "error"; console.warn("handPose 실패", e); }
  },

  // 손 인식은 무거워서, 폰에서는 미니 게임 중에만 돌림 (박수는 마이크로도 잡힘)
  needHands(on) {
    this._wantHands = on;
    const h = this._handModel;
    if (!h) return;
    if (!on && IS_TOUCH) {
      if (this._handRun) { try { h.detectStop(); } catch (e) {} this._handRun = false; this.hands = []; }
      return;
    }
    if (!this._handRun) { h.detectStart(this.video, (res) => { this.hands = res || []; }); this._handRun = true; }
  },

  // 마이크만 다시 켜 보기 (설정 바꾼 뒤)
  async retryMic() {
    if (this.micOn) return true;
    try { await this._startMic(); } catch (e) { this.status.mic = this._errKind(e); this.micError = (e && (e.name + ": " + e.message)) || ""; return false; }
    if (!this.rec) this._startSpeech();
    return true;
  },
  // 소리 엔진이 '정지' 상태면 다음 클릭 때 깨움 (크롬은 클릭 전엔 소리를 막아서, 마이크 소리도 안 들어옴)
  _wakeAudio() {
    if (!SND.ctx || SND.ctx.state !== "suspended") return;
    SND.ctx.resume();
    if (this._wakeBound) return;
    this._wakeBound = true;
    const f = () => { SND.ctx && SND.ctx.resume(); if (SND.ctx && SND.ctx.state === "running") { window.removeEventListener("pointerdown", f, true); window.removeEventListener("keydown", f, true); this._wakeBound = false; } };
    window.addEventListener("pointerdown", f, true);
    window.addEventListener("keydown", f, true);
  },

  async _startMic() {
    SND.init();
    this.status.mic = "asking";
    this.micStream = await navigator.mediaDevices.getUserMedia({
      // 크롬의 소리 보정(에코 제거·잡음 제거)은 '짝!' 같은 짧은 소리랑 바람 소리를 지워 버려서 끔
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const src = SND.ctx.createMediaStreamSource(this.micStream);
    this.analyser = SND.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    src.connect(this.analyser);
    this._buf = new Float32Array(this.analyser.fftSize);
    // 소리를 10ms마다 빠짐없이 검사 (화면이 느려도 짧은 '짝!'을 놓치지 않게)
    try {
      const proc = SND.ctx.createScriptProcessor(512, 1, 1);
      const mute = SND.ctx.createGain();
      mute.gain.value = 0;
      src.connect(proc);
      proc.connect(mute);
      mute.connect(SND.ctx.destination);
      proc.onaudioprocess = (e) => this._onAudio(e.inputBuffer.getChannelData(0));
      this._proc = proc;
    } catch (e) { console.warn("오디오 처리기 없음 → 화면마다 검사", e); }
    this.micOn = true;
    this.status.mic = "on";
    this._heardAt = millis();
    this._wakeAudio();
    // 마이크 장치가 끊기면 (블루투스 이어폰 등)
    const tr = this.micStream.getAudioTracks()[0];
    if (tr) tr.onended = () => { this.micOn = false; this.status.mic = "error"; };
  },

  // 욕 감지 (크롬 음성인식) — '사랑 버전' 영상에서 입에 하트 붙일 때만 씀
  _startSpeech() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    // 폰에서는 말 인식이 마이크를 뺏어 가서(후후·박수가 안 잡힘) 끔
    if (!SR || IS_TOUCH) { this.status.speech = "unsupported"; return; }
    const rec = new SR();
    rec.lang = "ko-KR";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onstart = () => { this.speechOn = true; this.status.speech = "on"; this._speechRun++; };
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const txt = e.results[i][0].transcript;
        this.lastText = txt;
        const key = this._speechRun + ":" + i;
        const done = this._emitted.get(key) || 0;
        const n = (txt.match(SWEAR_RE) || []).length;
        for (let k = done; k < n; k++) this._emit("swear", { at: millis() - 700 });
        this._emitted.set(key, Math.max(done, n));
      }
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { this._speechDead = true; this.status.speech = "denied"; }
    };
    rec.onend = () => {
      this.speechOn = false;
      if (!this._speechDead) setTimeout(() => { try { rec.start(); } catch (e) {} }, 300);
    };
    try { rec.start(); } catch (e) {}
    this.rec = rec;
  },

  on(name, fn) {
    (this._listeners[name] = this._listeners[name] || []).push(fn);
    return () => (this._listeners[name] = (this._listeners[name] || []).filter((f) => f !== fn));
  },
  clearListeners() { this._listeners = {}; },
  _emit(name, data) { (this._listeners[name] || []).slice().forEach((f) => f(data || {})); },

  calibrate(seconds, onDone) {
    this._calib = { until: millis() + seconds * 1000, samples: [], onDone };
  },

  // ------------------------------------------------------------
  update(dt) {
    // 폰을 돌리면 카메라 영상 크기도 바뀜 → 좌표 기준도 따라감
    if (this.video && this.video.elt.videoWidth && this.video.elt.videoWidth !== this.video.width) {
      const el = this.video.elt;
      el.width = el.videoWidth; el.height = el.videoHeight;
      this.video.width = el.width; this.video.height = el.height;
    }
    const S = CONFIG.sensor;
    const now = millis();
    const K = this._keys;

    // 1) 마이크: 후후(계속 큰 소리) / 박수(갑자기 튀는 소리)
    //    주변 소음(noise)을 계속 따라가면서, 그보다 얼마나 큰지로 판단 → 조용한 방/시끄러운 방 다 됨
    let rms = 0;
    if (this.micOn && this._proc) {
      rms = this._rmsNow || 0;
    } else if (this.micOn) {
      // (처리기가 없을 때) 화면마다 검사
      this.analyser.getFloatTimeDomainData(this._buf);
      rms = this._analyze(this._buf);
    }
    this.m.vol = lerp(this.m.vol, rms, 0.35);
    let blow = constrain((this.m.vol - (this.noise || 0) * 1.3 - S.blowMin) / S.blowFull, 0, 1.6);
    if (K[" "]) blow = K.shift ? 1.5 : 0.75;
    this.m.blow = lerp(this.m.blow || 0, blow, 0.4);

    // 2) 얼굴
    const f = this.faces && this.faces[0];
    this.m.hasFace = !!(f && f.keypoints && f.keypoints.length > 400);
    if (this.m.hasFace) {
      const kp = f.keypoints;
      const vw = (this.video && this.video.width) || 640, vh = (this.video && this.video.height) || 480;
      const d = (a, b) => Math.hypot(kp[a].x - kp[b].x, kp[a].y - kp[b].y);
      const faceW = d(234, 454) || 1;
      const mouthW = d(61, 291) / faceW;
      if (this._calib) { this._calib.samples.push(mouthW); (this._calib.rolls = this._calib.rolls || []).push(rawRoll()); }
      this.m.pucker = constrain((this.base.mouthW - mouthW) / (this.base.mouthW * S.puckerRange), 0, 1);
      // 고개 기울기 = 두 눈 바깥 끝을 이은 선의 각도 − 평소 각도
      function rawRoll() {
        let a = kp[33], b = kp[263];
        if (a.x > b.x) [a, b] = [b, a];
        return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      }
      const raw = rawRoll();
      // 거의 똑바로일 때만 '평소 각도'를 천천히 따라감 (자세가 바뀌어도 기준이 맞게)
      if (Math.abs(raw - this.rollBase) < 3) this.rollBase = lerp(this.rollBase, raw, 0.02);
      this.m.roll = lerp(this.m.roll, raw - this.rollBase, 0.7);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of kp) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      this.m.faceBox = { x: x0 / vw, y: y0 / vh, w: (x1 - x0) / vw, h: (y1 - y0) / vh };
      this.m.mouth = { x: (kp[13].x + kp[14].x) / 2 / vw, y: (kp[13].y + kp[14].y) / 2 / vh };
      // 눈·코·볼 위치 (웃긴 버전 얼굴 변형이 정확히 그 자리를 부풀리게)
      const mid = (a, b) => [(kp[a].x + kp[b].x) / 2 / vw, (kp[a].y + kp[b].y) / 2 / vh];
      this.m.feat = { e1: mid(33, 133), e2: mid(362, 263), n: [kp[4].x / vw, kp[4].y / vh], c1: [kp[205].x / vw, kp[205].y / vh], c2: [kp[425].x / vw, kp[425].y / vh] };
      // 고개 좌우로 돌림 (코끝이 양 볼 가운데에서 얼마나 벗어났나) → 홱 돌리면 '삐짐'
      const yaw = (kp[1].x - (kp[234].x + kp[454].x) / 2) / faceW;
      this.m.yaw = lerp(this.m.yaw || 0, yaw, 0.5);
      const Y = CONFIG.sulk;
      if (Math.abs(this.m.yaw) > Y.yaw) {
        if (!this._yawSince) this._yawSince = now;
        else if (now - this._yawSince > Y.holdMs && !this._turned) { this._turned = true; this._emit("turnAway", { dir: Math.sign(this.m.yaw) }); }
      } else {
        this._yawSince = 0;
        if (Math.abs(this.m.yaw) < Y.yaw * 0.4) this._turned = false;
      }
    } else {
      this.m.pucker = lerp(this.m.pucker, 0, 0.2);
      this.m.roll = lerp(this.m.roll, 0, 0.1);
    }
    if (K.arrowleft || K.a) this.m.roll = -25;
    if (K.arrowright || K.d) this.m.roll = 25;
    if (this._calib && now > this._calib.until) {
      const c = this._calib;
      this._calib = null;
      if (c.samples.length > 8) this.base = { mouthW: c.samples.reduce((s, x) => s + x, 0) / c.samples.length, ok: true };
      if (c.rolls && c.rolls.length > 8) this.rollBase = c.rolls.slice().sort((x, y) => x - y)[c.rolls.length >> 1];
      c.onDone && c.onDone(this.base.ok);
    }
    // 기울이기: -1 왼쪽 / 0 / 1 오른쪽
    const tilt = this.m.roll > S.tiltDeg ? 1 : this.m.roll < -S.tiltDeg ? -1 : 0;
    const back = Math.abs(this.m.roll) < S.tiltDeg * 0.5;
    if (tilt && tilt !== this._tiltState) { this._tiltState = tilt; this._emit("tilt", { dir: tilt }); }
    else if (back && this._tiltState) { this._tiltState = 0; this._emit("tiltBack", {}); }
    this.m.tilt = this._tiltState;

    // 3) 손
    this._updateHands();

    // 4) 화면 속 움직임 (손이 안 잡힐 때 닦기 대신 / 선생님이 볼 때 들킴 판정)
    this._updateMotion();
  },

  // 소리 한 덩어리(약 10ms) 분석: 주변 소음을 따라가면서 '박수'와 '부는 소리'를 판단
  _onAudio(buf) {
    this._rmsNow = lerp(this._rmsNow || 0, this._analyze(buf), 0.5);
  },
  _analyze(buf) {
    const S = CONFIG.sensor;
    const gain = this.micGain || 1;
    let sum = 0, peak = 0;
    for (let i = 0; i < buf.length; i++) { const v = buf[i]; sum += v * v; const a = v < 0 ? -v : v; if (a > peak) peak = a; }
    const rms = Math.sqrt(sum / buf.length) * gain;
    peak *= gain;
    this.noise = this.noise === undefined ? rms : rms < this.noise ? lerp(this.noise, rms, 0.05) : lerp(this.noise, rms, 0.0003);
    this.noisePeak = this.noisePeak === undefined ? peak : peak < this.noisePeak ? lerp(this.noisePeak, peak, 0.05) : lerp(this.noisePeak, peak, 0.0003);
    const prev = this._prevPeak || 0;
    const now = performance.now();
    // 내가 방금 낸 효과음이 마이크로 다시 들어온 건 무시
    const selfSound = typeof SND !== "undefined" && now - (SND._lastOut || 0) < 140;
    if (!selfSound && peak > Math.max(S.clapPeak, this.noisePeak * 5) && peak > prev * S.clapJump + 0.02 && now - (this._lastClapP || 0) > 260) {
      this._lastClapP = now;
      this._clap("sound");
    }
    this._prevPeak = lerp(prev, peak, 0.3);
    this.m.peak = Math.max(peak, (this.m.peak || 0) * 0.9);
    if (rms > 0.0005) this._heardAt = millis();
    return rms;
  },

  _clap(src, x, y) {
    const now = millis();
    if (now - this._lastClap < 260) return;
    this._lastClap = now;
    // 박수 위치: 손이 보이면 두 손 가운데, 아니면 움직임 중심, 그것도 없으면 가운데
    if (x === undefined) {
      const P = this.g.palms;
      if (P.length >= 2) { x = (P[0].x + P[1].x) / 2; y = (P[0].y + P[1].y) / 2; }
      else if (P.length === 1) { x = P[0].x; y = P[0].y; }
      else if (this.m.motion > CONFIG.sensor.motionMin) { x = this.m.mx; y = this.m.my; }
      else { x = 0.5; y = 0.5; }
    }
    this._emit("clap", { x, y, src });
  },

  _updateHands() {
    const W = (this.video && this.video.width) || 640, H = (this.video && this.video.height) || 480;
    const boxes = [], palms = [];
    for (const h of this.hands || []) {
      const k = h.keypoints;
      if (!k || k.length < 21) continue;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of k) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      boxes.push({ x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H });
      const ids = [0, 5, 9, 13, 17];
      palms.push({ x: ids.reduce((s, i) => s + k[i].x, 0) / 5 / W, y: ids.reduce((s, i) => s + k[i].y, 0) / 5 / H, size: (x1 - x0) / W });
    }
    // 두 손이 탁 붙는 순간도 박수
    if (palms.length === 2) {
      const dd = Math.hypot(palms[0].x - palms[1].x, palms[0].y - palms[1].y);
      const close = dd < Math.max(palms[0].size, palms[1].size) * 0.9;
      if (close && this._handsApart) this._clap("hands", (palms[0].x + palms[1].x) / 2, (palms[0].y + palms[1].y) / 2);
      this._handsApart = !close;
    }
    this.m.hands = palms.length;
    this.g.boxes = boxes;
    this.g.palms = palms;
  },

  _updateMotion() {
    if (!this.camOn || !this._mctx || this.video.elt.readyState < 2) { this.m.motion = lerp(this.m.motion, this.mouse.down ? 0.2 : 0, 0.3); return; }
    const c = this._mctx, W = 48, H = 36;
    c.drawImage(this.video.elt, 0, 0, W, H);
    const d = c.getImageData(0, 0, W, H).data;
    const prev = this._prevFrame;
    const cur = new Uint8ClampedArray(W * H);
    for (let i = 0; i < W * H; i++) cur[i] = (d[i * 4] + d[i * 4 + 1] * 2 + d[i * 4 + 2]) >> 2;
    if (prev) {
      let n = 0, sx = 0, sy = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (Math.abs(cur[i] - prev[i]) > 28) { n++; sx += 1 - (x + 0.5) / W; sy += (y + 0.5) / H; }
      }
      this.m.motion = lerp(this.m.motion, n / (W * H), 0.5);
      if (n > 6) { this.m.mx = lerp(this.m.mx, sx / n, 0.5); this.m.my = lerp(this.m.my, sy / n, 0.5); }
    }
    this._prevFrame = cur;
  },

  // 닦기 커서: 손 → 움직임 중심 → 마우스 순서
  pointer() {
    if (this.g.palms.length) {
      const p = this.g.palms.reduce((a, b) => (a.size > b.size ? a : b));
      return { x: p.x, y: p.y, src: "hand", active: true };
    }
    if (this.mouse.down) return { x: this.mouse.x, y: this.mouse.y, src: "mouse", active: true };
    if (this.camOn && this.m.motion > CONFIG.sensor.motionMin) return { x: this.m.mx, y: this.m.my, src: "motion", active: true };
    return { x: this.mouse.x, y: this.mouse.y, src: "none", active: false };
  },

  _bindKeys() {
    if (this._keysBound) return;
    this._keysBound = true;
    window.addEventListener("keydown", (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === " ") e.preventDefault();
      if (this._keys[k]) return;
      this._keys[k] = true;
      if (k === "c") this._clap("key");
      if (k === "x") this._emit("swear", { at: millis() - 300 });
      if (k === "p") this._emit("turnAway", { dir: 1, src: "key" });
      if (k === "0") UI.toggleDebug();
    });
    window.addEventListener("keyup", (e) => (this._keys[e.key.toLowerCase()] = false));
    const setM = (e) => { this.mouse.x = e.clientX / window.innerWidth; this.mouse.y = e.clientY / window.innerHeight; };
    window.addEventListener("pointerdown", (e) => { setM(e); if (e.target.tagName === "CANVAS") this.mouse.down = true; });
    window.addEventListener("pointermove", setM);
    window.addEventListener("pointerup", () => (this.mouse.down = false));
  },
};

// 영상에 하트를 붙일 욕 (자주 쓰는 걸 추가해도 됨)
const SWEAR_RE = /꺼\s?져|꺼저|미친|미쳤|시\s?발|씨\s?발|시바|씨바|ㅅㅂ|개새|존나/g;

function smoothstep(a, b, x) {
  const t = constrain((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
