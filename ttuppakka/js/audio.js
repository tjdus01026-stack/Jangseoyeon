// =====================================================================
// audio.js — 효과음 + 배경음악 (전부 Web Audio로 직접 합성 → 파일 필요 없음)
//   삐(욕 가리기), 형광등 소리 포함
//   캐럴: Jingle Bells (퍼블릭 도메인) / 나머지 곡: 이 프로젝트용 자작 멜로디
// =====================================================================

const SND = {
  ctx: null, master: null, musicGain: null, sfxGain: null,
  muted: false,

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.35;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.8;
      this.sfxGain.connect(this.master);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  },

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.6;
  },

  mtof(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  },

  // 음 하나
  tone(freq, dur, { type = "triangle", vol = 0.2, when = 0, attack = 0.01, release = 0.12, dest = null, slideTo = null } = {}) {
    if (!this.ctx) return;
    this._lastOut = performance.now() + when * 1000;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur - release));
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g);
    g.connect(dest || this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  },

  _noiseBuffer() {
    if (this._nb) return this._nb;
    const len = this.ctx.sampleRate * 1.5;
    const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return (this._nb = b);
  },

  noise(dur, { vol = 0.3, freq = 1200, q = 0.8, type = "bandpass", when = 0, sweepTo = null } = {}) {
    if (!this.ctx) return;
    this._lastOut = performance.now() + when * 1000;
    const t = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource();
    s.buffer = this._noiseBuffer();
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    s.start(t);
    s.stop(t + dur + 0.05);
  },

  // ---------------- 효과음 ----------------
  pop() { this.tone(500, 0.12, { type: "sine", vol: 0.3, slideTo: 1100 }); },
  click() { this.tone(900, 0.06, { type: "square", vol: 0.08 }); },
  hit() {
    this.noise(0.25, { vol: 0.5, freq: 700, type: "lowpass" });
    this.tone(120, 0.2, { type: "sine", vol: 0.4, slideTo: 50 });
  },
  kiss() {
    this.tone(1400, 0.09, { type: "sine", vol: 0.3, slideTo: 2600 });
    this.tone(2200, 0.12, { type: "sine", vol: 0.15, when: 0.06 });
  },
  // 불길이 확 번질 때: 낮게 우르릉 → 화르륵
  roar(k = 1) {
    this.noise(1.1, { vol: 0.3 + k * 0.25, freq: 180, sweepTo: 1400, q: 0.7, type: "lowpass" });
    this.noise(0.7, { vol: 0.25 + k * 0.15, freq: 900, sweepTo: 3200, q: 1.1, when: 0.08 });
    this.tone(60, 0.9, { type: "sawtooth", vol: 0.08 + k * 0.06, slideTo: 38 });
  },
  whoosh() { this.noise(0.5, { vol: 0.35, freq: 300, sweepTo: 2500, q: 1.2 }); },
  sparkle() {
    [0, 4, 7, 12, 16].forEach((s, i) => this.tone(this.mtof(84 + s), 0.25, { type: "triangle", vol: 0.12, when: i * 0.06 }));
  },
  fanfare() {
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => this.tone(this.mtof(n), 0.3, { type: "square", vol: 0.08, when: i * 0.08 }));
  },
  sad() {
    [67, 63, 60].forEach((n, i) => this.tone(this.mtof(n), 0.35, { type: "triangle", vol: 0.15, when: i * 0.25 }));
  },

  // 욕 가리는 삐~
  bleep(dur = 0.6) {
    this.tone(1000, Math.max(0.2, dur), { type: "sine", vol: 0.25, attack: 0.005, release: 0.02 });
  },
  // 형광등 웅~ (편의점)
  hum(on) {
    if (!this.ctx) return;
    if (on && !this._hum) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = 60; g.gain.value = 0.015;
      o.connect(g); g.connect(this.sfxGain); o.start();
      this._hum = { o, g };
    } else if (!on && this._hum) {
      this._hum.o.stop(); this._hum = null;
    }
  },

  // 불타는 소리 (계속 재생, 세기만 조절)
  setFire(level) {
    if (!this.ctx) return;
    if (!this._fire) {
      const s = this.ctx.createBufferSource();
      s.buffer = this._noiseBuffer();
      s.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 900;
      f.Q.value = 0.6;
      const g = this.ctx.createGain();
      g.gain.value = 0;
      s.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      s.start();
      this._fire = { g, f };
    }
    const t = this.ctx.currentTime;
    this._fire.g.gain.setTargetAtTime(Math.min(0.5, level * 0.4), t, 0.1);
    this._fire.f.frequency.setTargetAtTime(500 + level * 1500 + Math.random() * 300, t, 0.05);
  },

  // ---------------- 학교 효과음 ----------------
  coin() {
    this.tone(this.mtof(88), 0.08, { type: "square", vol: 0.08 });
    this.tone(this.mtof(95), 0.18, { type: "square", vol: 0.08, when: 0.07 });
  },
  step(i = 0) { this.tone(i % 2 ? 330 : 392, 0.05, { type: "sine", vol: 0.07 }); }, // 총총총
  door() { this.noise(0.35, { vol: 0.25, freq: 500, sweepTo: 200, q: 2 }); },
  bell() { [76, 72, 74, 67, 0, 67, 74, 76, 72].forEach((n, i) => n && this.tone(this.mtof(n), 0.45, { type: "sine", vol: 0.13, when: i * 0.28 })); },
  chalk() { this.noise(0.12, { vol: 0.12, freq: 4200, q: 6 }); },
  erase() { this.noise(0.09, { vol: 0.08, freq: 1800, q: 0.6 }); },
  cough() {
    this.noise(0.16, { vol: 0.35, freq: 300, q: 1.5 });
    this.noise(0.18, { vol: 0.3, freq: 260, q: 1.5, when: 0.22 });
  },
  caught() {
    this.tone(220, 0.4, { type: "square", vol: 0.12, slideTo: 110 });
    this.noise(0.2, { vol: 0.3, freq: 900 });
  },
  bubble() { this.tone(random(300, 500), 0.08, { type: "sine", vol: 0.12, slideTo: random(700, 1000) }); },
  splash() {
    this.noise(0.5, { vol: 0.45, freq: 1400, sweepTo: 300, q: 0.6 });
    this.tone(160, 0.3, { type: "sine", vol: 0.3, slideTo: 60 });
  },
  fart() {
    this.tone(95, 0.55, { type: "sawtooth", vol: 0.16, slideTo: 62 });
    this.noise(0.55, { vol: 0.3, freq: 160, q: 4, sweepTo: 90 });
    this.tone(140, 0.25, { type: "square", vol: 0.05, slideTo: 80, when: 0.3 });
  },
  slap() { this.noise(0.09, { vol: 0.55, freq: 2200, q: 0.7 }); this.tone(180, 0.08, { type: "sine", vol: 0.3 }); },
  sting() { this.tone(900, 0.3, { type: "sawtooth", vol: 0.12, slideTo: 300 }); },
  swish() { this.noise(0.22, { vol: 0.3, freq: 800, sweepTo: 3000, q: 2 }); },
  bonk() { this.tone(520, 0.12, { type: "square", vol: 0.15, slideTo: 200 }); this.noise(0.1, { vol: 0.2, freq: 600 }); },
  win() { [72, 76, 79, 84, 88].forEach((n, i) => this.tone(this.mtof(n), 0.22, { type: "square", vol: 0.08, when: i * 0.09 })); },
  lose() { [67, 66, 65, 64].forEach((n, i) => this.tone(this.mtof(n), 0.3, { type: "triangle", vol: 0.14, when: i * 0.22 })); },
  scream() { this.tone(700, 0.5, { type: "sawtooth", vol: 0.1, slideTo: 1400 }); this.noise(0.4, { vol: 0.2, freq: 2000 }); },
  heartbeat() {
    this.tone(70, 0.12, { type: "sine", vol: 0.35 });
    this.tone(60, 0.14, { type: "sine", vol: 0.28, when: 0.18 });
  },
  levelUp() { [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((n, i) => this.tone(this.mtof(n), 0.18, { type: "triangle", vol: 0.12, when: i * 0.07 })); },
  annoyed() { this.tone(200, 0.18, { type: "square", vol: 0.1, slideTo: 140 }); },
  // ---- 영상 번역용 ----
  lick() { this.noise(0.18, { vol: 0.22, freq: 1200, sweepTo: 2600, q: 3 }); this.tone(600, 0.1, { type: "sine", vol: 0.1, slideTo: 900 }); },
  inflate() { this.tone(200, 0.5, { type: "sine", vol: 0.15, slideTo: 600 }); },
  deflate() { this.noise(0.7, { vol: 0.25, freq: 2600, sweepTo: 400, q: 4 }); this.tone(900, 0.7, { type: "square", vol: 0.04, slideTo: 120 }); },
  seal() { [0, 0.22].forEach((w) => this.tone(420, 0.16, { type: "sawtooth", vol: 0.07, slideTo: 300, when: w })); },
  whine() { this.tone(700, 0.28, { type: "sine", vol: 0.14, slideTo: 1300 }); },
  cymbal() { this.noise(0.6, { vol: 0.25, freq: 6000, q: 0.4, type: "highpass" }); },
  squeak() { this.tone(1600, 0.12, { type: "square", vol: 0.04, slideTo: 1900 }); },
  shutter() { this.noise(0.05, { vol: 0.4, freq: 3000 }); this.noise(0.07, { vol: 0.3, freq: 2000, when: 0.08 }); },
  boing() { this.tone(180, 0.35, { type: "sine", vol: 0.25, slideTo: 520 }); },
  doorSlam() { this.noise(0.3, { vol: 0.6, freq: 200, type: "lowpass" }); this.tone(90, 0.25, { type: "sine", vol: 0.4, slideTo: 40 }); },
  tick() { this.tone(1200, 0.03, { type: "square", vol: 0.05 }); },
  // 변신: 뾰로로롱~ ✨
  transform() {
    [72, 76, 79, 83, 84, 88, 91, 95, 96].forEach((n, i) => this.tone(this.mtof(n), 0.16, { type: "sine", vol: 0.12, when: i * 0.055 }));
    this.tone(400, 1.1, { type: "triangle", vol: 0.06, slideTo: 1600, when: 0.1 });
    [96, 100, 103, 108].forEach((n, i) => this.tone(this.mtof(n), 0.5, { type: "sine", vol: 0.07, when: 1.0 + i * 0.09 }));
  },

  // 모기 윙~ (계속, 크기·좌우 조절)
  buzz(level, pan = 0) {
    if (!this.ctx) return;
    if (!this._buzz) {
      const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), g = this.ctx.createGain();
      const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      o.type = "sawtooth"; o.frequency.value = 560; o2.type = "sine"; o2.frequency.value = 23;
      const lfo = this.ctx.createGain(); lfo.gain.value = 40;
      o2.connect(lfo); lfo.connect(o.frequency);
      g.gain.value = 0;
      o.connect(g);
      if (p) { g.connect(p); p.connect(this.sfxGain); } else g.connect(this.sfxGain);
      o.start(); o2.start();
      this._buzz = { o, o2, g, p };
    }
    const t = this.ctx.currentTime;
    this._buzz.g.gain.setTargetAtTime(Math.min(0.12, level * 0.12), t, 0.05);
    if (this._buzz.p) this._buzz.p.pan.setTargetAtTime(constrain(pan, -1, 1), t, 0.05);
  },
  stopBuzz() {
    if (this._buzz) { this._buzz.o.stop(); this._buzz.o2.stop(); this._buzz = null; }
  },
  // 컵라면 김 소리
  steam(level) {
    if (!this.ctx) return;
    if (!this._steam) {
      const s = this.ctx.createBufferSource();
      s.buffer = this._noiseBuffer(); s.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 3000;
      const g = this.ctx.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.sfxGain); s.start();
      this._steam = { s, g };
    }
    this._steam.g.gain.setTargetAtTime(Math.min(0.15, level * 0.15), this.ctx.currentTime, 0.1);
  },
  stopLoops() {
    this.stopBuzz();
    if (this._steam) { this._steam.s.stop(); this._steam = null; }
    if (this._fire) this.setFire(0);
  },

  // ---------------- 배경음악 (전부 이 프로젝트용 자작 멜로디) ----------------
  songs: {
    // 교실: 쉬는 시간
    school: {
      tempo: 116, wave: "triangle", bassWave: "sine", vol: 0.13, transpose: 0,
      mel: [
        [72,0.5],[76,0.5],[79,1],[77,0.5],[76,0.5],[74,1],[72,0.5],[74,0.5],[76,1],[72,2],
        [69,0.5],[72,0.5],[74,1],[76,0.5],[74,0.5],[72,1],[71,0.5],[72,0.5],[74,1],[67,2],
      ],
      bass: [[48,2],[53,2],[55,2],[48,2],[45,2],[50,2],[55,2],[43,2]],
    },
    // 매점: 통통 튀는 곡
    shop: {
      tempo: 132, wave: "square", bassWave: "triangle", vol: 0.06, transpose: 0,
      mel: [
        [79,0.5],[0,0.5],[79,0.5],[81,0.5],[79,0.5],[76,0.5],[72,1],
        [74,0.5],[0,0.5],[74,0.5],[76,0.5],[74,0.5],[71,0.5],[67,1],
      ],
      bass: [[48,1],[55,1],[48,1],[55,1],[43,1],[50,1],[43,1],[50,1]],
    },
    // 게임: 긴장
    tense: {
      tempo: 150, wave: "square", bassWave: "sawtooth", vol: 0.06, transpose: 0,
      mel: [
        [69,0.5],[72,0.5],[76,0.5],[72,0.5],[69,0.5],[72,0.5],[77,0.5],[76,0.5],
        [68,0.5],[71,0.5],[76,0.5],[71,0.5],[68,0.5],[71,0.5],[74,0.5],[71,0.5],
      ],
      bass: [[45,1],[45,1],[45,1],[45,1],[44,1],[44,1],[40,1],[40,1]],
    },
    // 사랑 버전 영상: 오르골 (3/4)
    musicbox: {
      tempo: 84, wave: "sine", bassWave: "sine", vol: 0.2, transpose: 12,
      mel: [
        [76,1],[79,1],[84,1],[83,2],[79,1],[81,1],[79,1],[76,1],[77,3],
        [74,1],[77,1],[81,1],[79,2],[76,1],[74,1],[72,1],[74,1],[76,3],
      ],
      bass: [[48,3],[43,3],[41,3],[43,3],[41,3],[43,3],[48,3],[48,3]],
    },
    // 강아지 버전 영상: 실로폰
    xylo: {
      tempo: 140, wave: "triangle", bassWave: "triangle", vol: 0.16, transpose: 12,
      mel: [
        [72,0.5],[72,0.5],[79,0.5],[79,0.5],[81,0.5],[79,0.5],[76,1],
        [77,0.5],[77,0.5],[76,0.5],[76,0.5],[74,0.5],[72,0.5],[67,1],
      ],
      bass: [[48,1],[48,1],[53,1],[48,1],[43,1],[43,1],[48,1],[48,1]],
    },
    // 옥상: 산타 보스전
    boss: {
      tempo: 160, wave: "square", bassWave: "sawtooth", vol: 0.08, transpose: 0,
      mel: [
        [69,0.5],[69,0.5],[72,0.5],[69,0.5],[74,0.5],[69,0.5],[75,0.5],[74,0.5],
        [69,0.5],[69,0.5],[72,0.5],[69,0.5],[77,0.5],[76,0.5],[74,0.5],[72,0.5],
      ],
      bass: [[45,1],[45,1],[45,1],[45,1],[41,1],[41,1],[43,1],[44,1]],
    },
    // 뚜뚜의 날: Jingle Bells (퍼블릭 도메인)
    carol: {
      tempo: 132, wave: "triangle", bassWave: "sine", vol: 0.2, transpose: 12,
      mel: [
        [64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,0.5],[64,4],
        [65,1],[65,1],[65,1.5],[65,0.5],[65,1],[64,1],[64,1],[64,0.5],[64,0.5],[64,1],[62,1],[62,1],[64,1],[62,2],[67,2],
      ],
      bass: [[48,4],[48,4],[48,4],[48,4],[53,4],[48,4],[50,4],[55,4]],
    },
  },

  playSong(name) {
    if (!this.ctx) return;
    if (this._song && this._song.name === name) return;
    this.stopSong();
    const song = this.songs[name];
    if (!song) return;
    const st = { name, song, mi: 0, bi: 0, mt: this.ctx.currentTime + 0.1, bt: this.ctx.currentTime + 0.1 };
    const beat = 60 / song.tempo;
    const tick = () => {
      const horizon = this.ctx.currentTime + 0.25;
      while (st.mt < horizon) {
        const [n, b] = song.mel[st.mi];
        if (n > 0) this._musicNote(this.mtof(n + song.transpose), b * beat * 0.9, st.mt, song.wave, song.vol);
        st.mt += b * beat;
        st.mi = (st.mi + 1) % song.mel.length;
      }
      while (st.bt < horizon) {
        const [n, b] = song.bass[st.bi];
        this._musicNote(this.mtof(n), b * beat * 0.85, st.bt, song.bassWave, song.vol * 0.8);
        st.bt += b * beat;
        st.bi = (st.bi + 1) % song.bass.length;
      }
    };
    tick();
    st.timer = setInterval(tick, 60);
    this._song = st;
  },

  _musicNote(freq, dur, at, wave, vol) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = wave;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + dur + 0.05);
  },

  stopSong() {
    if (this._song) clearInterval(this._song.timer);
    this._song = null;
  },
};
