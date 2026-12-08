// =====================================================================
// locker — 내 사물함: 친구들이 나랑 놀면서 찍힌 영상이 쌓이는 곳
//   받은 것 → 받는 사람 버전(사랑 / 강아지 / 박제)으로 재생
//   보낸 것 → 원본 그대로 (12월 25일 「뚜뚜의 날」이 지나면 언니들도 '뚜뚜가 본 버전'을 볼 수 있음)
// =====================================================================

Game.register("locker", {
  enter() {
    this.me = Store.me;
    SND.playSong("school");
    this.open = 0;
    this.tab = "in";
    SND.door();
    const zi = -60 + SCHOOL.lockerOrder.indexOf(this.me.id) * 66;
    Cam.set([-130, -190, zi + 170], [-446, -100, zi - 10], 0.8);
    UI.showPip(false);
    this._ui();
  },

  _ui() {
    UI.clear();
    UI.topBar();
    const box = UI.el("div", "lockerbox", "");
    const tabs = UI.el("div", "row tabs", "", box);
    UI.button(`📼 받은 것 ${Store.unread(this.me.id) ? `<i class="badge">${Store.unread(this.me.id)}</i>` : ""}`, () => { this.tab = "in"; this._ui(); }, "small " + (this.tab === "in" ? "on" : "white"), tabs);
    UI.button("📤 보낸 것", () => { this.tab = "out"; this._ui(); }, "small " + (this.tab === "out" ? "on" : "white"), tabs);
    UI.button("📷 이번 주 단체 사진", () => { this.tab = "photo"; this._ui(); }, "small " + (this.tab === "photo" ? "on" : "white"), tabs);
    if (this.tab === "photo") return this._photo(box);
    // 랠리: 둘이 주고받은 횟수
    const rally = UI.el("div", "rally", "", box);
    for (const m of CONFIG.members) {
      if (m.id === this.me.id) continue;
      UI.el("span", "", `<i style="background:${m.locker}"></i>${m.name} ↔ 나 <b>${Store.rally(this.me.id, m.id)}</b>번`, rally);
    }
    const list = UI.el("div", "tapes", "", box);
    const vids = this.tab === "in" ? Store.inbox(this.me.id) : Store.outbox(this.me.id);
    if (!vids.length) UI.el("p", "sub", this.tab === "in" ? "아직 없어. 친구들이 내 캐릭터랑 놀면 여기 쌓여" : "친구 캐릭터랑 🎮 같이 놀면 여기 쌓여", list);
    const revealed = Store.raids.some((r) => r.status === "done");
    for (const v of vids.slice(0, 30)) {
      const other = memberById(this.tab === "in" ? v.from : v.to);
      const g = gameById(v.game) || { icon: v.kind === "reply" ? "📩" : v.kind === "letter" ? "📹" : v.kind === "prank" ? (itemById(v.result) || {}).emoji || "🧨" : "🎅" };
      const theme = this.tab === "in" ? themeFor(this.me.id, v.from) : "raw";
      const cover = { love: "💌", puppy: "🐶", frame: "🖼️", raw: "📼" }[theme];
      const d = new Date(v.createdAt);
      const nRe = Store.replies(v.id).length;
      const tag = (v.kind === "reply" ? `<span class="rp">답장</span>` : v.kind === "letter" ? `<span class="rp">편지</span>` : v.kind === "prank" ? `<span class="rp">걸림</span>` : "") + (nRe ? `<span class="rp">↩ ${nRe}</span>` : "");
      const c = UI.el("div", "tape" + (this.tab === "in" && !v.opened ? " new" : ""), `<span class="cv">${cover}</span><span class="dot" style="background:${other.locker}"></span><b>${other.name}</b>${tag}<span class="gi">${g.icon || ""}</span><span class="when">${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}</span>`, list);
      c.onclick = () => this._view(v, theme);
      // 받은 영상마다 바로 답장 (답장도 사물함에 쌓여서 주고받기)
      if (this.tab === "in" && v.from !== this.me.id) {
        const rb = UI.button("📹 답장", (e) => { e.stopPropagation(); Game.recordLetter(v.from, { replyTo: v.id, onDone: () => this._ui() }); }, "small pink", c);
        rb.title = "영상으로 답장";
      }
      // 뚜뚜의 날 이후: 언니들이 '뚜뚜가 본 버전'을 볼 수 있음
      if (this.tab === "out" && revealed && isMaknae(v.to)) {
        const b = UI.button("💗", (e) => { this._view(v, "love"); }, "icon small pink", c);
        b.title = "뚜뚜 화면에서는";
      }
    }
    const row = UI.el("div", "row", "", box);
    UI.button("🏫 교실로", () => { UI.showPip(Sensors.camOn); Game.go("school", { from: "locker" }, true); }, "white", row);
  },

  // ------------------------------------------------------------
  // 📷 이번 주 단체 사진: 넷이 각자 N판씩 놀면, 각자 찍힌 제일 웃긴 순간을 모아 한 장
  _photo(box) {
    const wrap = UI.el("div", "photo", "", box);
    const plays = Store.weekPlays();
    const need = CONFIG.weekly.perMember;
    const done = CONFIG.members.every((m) => plays[m.id].length >= need);
    UI.el("p", "sub", done ? "이번 주 미션 성공! 넷이 찍힌 순간을 모았어" : `이번 주 미션: 넷이 각자 친구랑 ${need}판씩 놀기 (월요일마다 새로)`, wrap);
    const prog = UI.el("div", "prog", "", wrap);
    for (const m of CONFIG.members) {
      const n = plays[m.id].length;
      UI.el("div", n >= need ? "ok" : "", `<span class="dot" style="background:${m.locker}"></span>${m.name}<br><b>${Math.min(n, need)}/${need}</b>${n >= need ? " ✅" : ""}`, prog);
    }
    if (done) {
      const cv = document.createElement("canvas");
      cv.width = 800;
      cv.height = 600;
      wrap.appendChild(cv);
      this._makePhoto(cv, plays).then(() => {
        const a = document.createElement("a");
        a.textContent = "💾 사진 저장";
        a.className = "btn small white";
        a.download = `뚜와빠까-단체사진-${new Date(Store.weekStart()).toISOString().slice(0, 10)}.png`;
        a.href = cv.toDataURL("image/png");
        wrap.appendChild(a);
        const sh = UI.button("단톡에 올리기", () => Talk.send("photo", { image: cv.toDataURL("image/jpeg", 0.9) }), "small pink talkbtn", wrap);
      });
    }
    const row = UI.el("div", "row", "", box);
    UI.button("🏫 교실로", () => { UI.showPip(Sensors.camOn); Game.go("school", { from: "locker" }, true); }, "white", row);
  },
  async _makePhoto(cv, plays) {
    const g = cv.getContext("2d");
    g.fillStyle = "#fff7ea";
    g.fillRect(0, 0, 800, 600);
    // 칠판 배경 띠
    g.fillStyle = "#2f5a46";
    g.fillRect(0, 0, 800, 60);
    g.fillStyle = "#ffffff";
    g.font = "bold 33px Galmuri11, sans-serif";
    g.textAlign = "center";
    const ws = new Date(Store.weekStart());
    g.fillText(`${ws.getMonth() + 1}월 ${ws.getDate()}일 주 · 뚜와빠까`, 400, 42);
    const cells = [[30, 80], [410, 80], [30, 330], [410, 330]];
    for (let i = 0; i < CONFIG.members.length; i++) {
      const m = CONFIG.members[i];
      const [x, y] = cells[i];
      const rot = ((i % 2 ? 1 : -1) * (2 + i)) * Math.PI / 180;
      g.save();
      g.translate(x + 180, y + 115);
      g.rotate(rot);
      g.fillStyle = "#ffffff";
      g.shadowColor = "rgba(0,0,0,.25)";
      g.shadowBlur = 10;
      g.fillRect(-175, -110, 350, 230);
      g.shadowBlur = 0;
      g.fillStyle = m.locker;
      g.fillRect(-165, -100, 330, 190);
      const frame = await this._grab(plays[m.id]);
      if (frame) g.drawImage(frame, -165, -100, 330, 190);
      else { g.font = "64px sans-serif"; g.fillText("🙈", 0, 20); }
      g.fillStyle = "#2b2b38";
      g.font = "bold 22px Galmuri11, sans-serif";
      g.fillText(m.name, 0, 113);
      // 테이프
      g.fillStyle = "rgba(255,214,102,.75)";
      g.fillRect(-40, -122, 80, 22);
      g.restore();
    }
    SND.shutter();
  },
  // 그 사람이 이번 주에 보낸 영상 중 하나에서 제일 극적인 순간(기습·맞음·성공) 한 장면
  async _grab(list) {
    for (const v of list.slice().reverse()) {
      const clip = v.clipId ? await Store.getClip(v.clipId) : null;
      if (!clip || !clip.data) continue;
      const ev = (clip.events || []).find((e) => /ambush|hit|spill|caught|sting/.test(e.type)) || (clip.events || []).find((e) => e.type === "win") || { t: (clip.duration || 4) / 2 };
      const img = await new Promise(async (res) => {
        const el = document.createElement("video");
        el.muted = true;
        el.playsInline = true;
        el.src = URL.createObjectURL(await (await fetch(clip.data)).blob());
        const target = Math.max(0.2, ev.t);
        let done = false;
        const snap = () => {
          if (done || !el.videoWidth) return;
          done = true;
          const c = document.createElement("canvas");
          c.width = 330; c.height = 190;
          const cg = c.getContext("2d");
          // 거울처럼 (내가 보던 모습 그대로)
          cg.translate(330, 0); cg.scale(-1, 1);
          const r = Math.max(330 / el.videoWidth, 190 / el.videoHeight);
          cg.drawImage(el, (330 - el.videoWidth * r) / 2, (190 - el.videoHeight * r) / 2, el.videoWidth * r, el.videoHeight * r);
          el.pause();
          URL.revokeObjectURL(el.src);
          res(c);
        };
        el.ontimeupdate = () => { if (el.currentTime >= target) snap(); };
        el.onended = snap;
        el.onloadeddata = () => { el.playbackRate = 4; el.play().catch(() => snap()); };
        setTimeout(() => { snap(); if (!done) res(null); }, 6000);
      });
      if (img) return img;
    }
    return null;
  },

  _view(v, theme) {
    Game.viewVideo(v, theme, () => { SND.playSong("school"); this._ui(); });
  },

  draw(dt) {
    const phase = dayPhase();
    setLights(phase === "night" ? "night" : "day");
    background("#f6efe2");
    this.open = Math.min(1, this.open + dt * 2);
    Cam.apply();
    drawClassroom({ phase, openLocker: this.me.id, lockerK: smoothstep(0, 1, this.open) });
    // 사물함 안: 쌓인 테이프·편지
    const i = SCHOOL.lockerOrder.indexOf(this.me.id);
    const n = Math.min(12, Store.inbox(this.me.id).length);
    push();
    translate(-444, -40, -60 + i * 66);
    for (let k = 0; k < n; k++) {
      push();
      translate(8, -k * 9, ((k % 3) - 1) * 12);
      rotateY(((k * 37) % 10) / 20);
      bx(0, 0, 0, 14, 7, 30, isMaknae(this.me.id) ? "#ff9fbd" : "#3b3b4f");
      pop();
    }
    pop();
  },
});
