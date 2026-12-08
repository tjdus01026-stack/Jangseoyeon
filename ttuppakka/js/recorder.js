// =====================================================================
// recorder.js — 게임 한 판을 녹화 (얼굴 + 목소리)
//   같이 기록하는 것
//     events : 그 순간 무슨 동작이 있었나 (wipe/blow/clap/tilt/swear/ambush/fail/win…) + 시각
//     track  : 0.1초마다 얼굴·입·손 위치, 고개 각도, 부는 세기
//   → 받는 사람 화면에서 이걸 보고 하트/강아지 귀/낙서를 정확한 자리에 붙인다
// =====================================================================

const Recorder = {
  session: null,

  get supported() {
    return !!(Sensors.camOn && Sensors.stream && window.MediaRecorder);
  },

  start() {
    const ses = { t0: millis(), events: [], track: [], done: false };
    this.session = ses;
    let rec = null;
    const chunks = [];
    if (this.supported) {
      try {
        const tracks = [...Sensors.stream.getVideoTracks()];
        if (Sensors.micStream) tracks.push(...Sensors.micStream.getAudioTracks());
        const stream = new MediaStream(tracks);
        // mp4(H.264)를 먼저: 아이폰·안드로이드·노트북 어디서 찍어도 서로 틀 수 있게
        const types = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4;codecs=avc1,opus", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];
        const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t)) || "";
        rec = new MediaRecorder(stream, Object.assign(mimeType ? { mimeType } : {}, {
          videoBitsPerSecond: CONFIG.clip.videoBps, audioBitsPerSecond: CONFIG.clip.audioBps,
        }));
        rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
        rec.start(250);
      } catch (e) {
        console.warn("녹화 실패", e);
        rec = null;
      }
    }
    const r3 = (v) => +(+v).toFixed(3);
    const sampler = setInterval(() => {
      const t = (millis() - ses.t0) / 1000;
      const m = Sensors.m;
      const s = { t: +t.toFixed(2), r: +m.roll.toFixed(1), b: +m.blow.toFixed(2) };
      if (m.hasFace && m.faceBox) s.f = { x: r3(m.faceBox.x), y: r3(m.faceBox.y), w: r3(m.faceBox.w), h: r3(m.faceBox.h) };
      if (m.hasFace && m.mouth) s.mo = { x: r3(m.mouth.x), y: r3(m.mouth.y) };
      if (m.hasFace && m.feat) { const q = m.feat; s.e = [q.e1[0], q.e1[1], q.e2[0], q.e2[1]].map(r3); s.n = q.n.map(r3); s.c = [q.c1[0], q.c1[1], q.c2[0], q.c2[1]].map(r3); }
      if (Sensors.g.palms.length) s.p = Sensors.g.palms.map((p) => ({ x: r3(p.x), y: r3(p.y), s: r3(p.size) }));
      const ptr = Sensors.pointer();
      if (ptr.active && ptr.src !== "mouse") s.ptr = { x: r3(ptr.x), y: r3(ptr.y) };
      ses.track.push(s);
    }, 100);
    ses.stop = () =>
      new Promise((resolve) => {
        clearInterval(sampler);
        const finish = () => {
          ses.done = true;
          if (this.session === ses) this.session = null;
          const duration = (millis() - ses.t0) / 1000;
          resolve({ blob: chunks.length ? new Blob(chunks, { type: (rec && rec.mimeType) || "video/webm" }) : null, events: ses.events, track: ses.track, duration });
        };
        if (rec && rec.state !== "inactive") {
          rec.onstop = finish;
          rec.stop();
        } else finish();
      });
    return ses;
  },

  mark(type, data = {}, atMillis) {
    const s = this.session;
    if (!s || s.done) return;
    const t = ((atMillis || millis()) - s.t0) / 1000;
    s.events.push(Object.assign({ type, t: +Math.max(0, t).toFixed(2) }, data));
  },

  elapsed() {
    return this.session ? (millis() - this.session.t0) / 1000 : 0;
  },
};
