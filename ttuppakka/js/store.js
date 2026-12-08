// =====================================================================
// store.js — 저장소
//   · FIREBASE_CONFIG가 비어 있으면: 이 브라우저(IndexedDB)에만 저장 → 한 기기 시연용
//   · 채워져 있으면: Firestore → 넷이 각자 폰/노트북에서 같은 학교를 씀
//
// 컬렉션
//   pets    : { id(주인), hunger, clean, hearts:{친구id:0~100}, level, at, xp, deco:[], sulk, trap, gifts, lastCare }
//   players : { id, coins, bag:{아이템id:개수}, seen(마지막 접속), clapAt, tiltAt }
//   videos  : { id, from, to, game, motion, result, kind(reply/prank), replyTo, createdAt, opened, clipId }
//   clips   : { id, data(영상 dataURL), events, track, duration }
//   raids   : { id, owner, hp, maxHp, attackers, status, forceOpen, createdAt }
// =====================================================================

const Store = {
  mode: "local",
  pets: {},
  players: {},
  videos: [],
  raids: [],
  _listeners: [],
  _clipCache: new Map(),
  SKEY: "tpk.settings.v4",

  async init() {
    try {
      this.settings = JSON.parse(localStorage.getItem(this.SKEY)) || {};
    } catch (e) {
      this.settings = {};
    }
    this.settings = Object.assign({ me: null, debug: false, timeShift: 0, seen: {} }, this.settings);
    const params = new URLSearchParams(location.search);
    if (params.get("me") && memberById(params.get("me"))) this.settings.me = params.get("me");

    if (FIREBASE_CONFIG.apiKey && window.firebase && !params.has("local")) {
      try {
        if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
        // 익명 로그인 (규칙: 로그인한 기기만 읽고 씀)
        await Promise.race([
          firebase.auth().signInAnonymously(),
          new Promise((_, rej) => setTimeout(() => rej(new Error("로그인 시간 초과")), 12000)),
        ]);
        this.fs = firebase.firestore();
        this.root = this.fs.collection("tpk").doc("school");
        this.mode = "firebase";
        // 먼저 지금 상태를 다 불러온 다음에 (안 그러면 친구들 캐릭터를 처음 상태로 덮어씀)
        await this._loadFirebase();
        this._watchFirebase();
        await this._ensureDefaults();
        return;
      } catch (e) {
        console.warn("Firebase 연결 실패 → 이 브라우저에만 저장합니다", e);
        this.fbError = (e && (e.code || e.message)) || "연결 실패";
        this.mode = "local";
      }
    }
    this.mode = "local";
    this.db = await this._openDB();
    await this._loadLocal();
    await this._ensureDefaults();
    setInterval(() => this._loadLocal(), 2500);
  },

  // 시간 (설정에서 '시간 빨리 감기'로 테스트)
  now() {
    return Date.now() + (this.settings.timeShift || 0);
  },

  // ---------------- 설정 ----------------
  get me() {
    return this.settings.me ? memberById(this.settings.me) : null;
  },
  setMe(id) {
    this.settings.me = id;
    this.saveSettings();
  },
  saveSettings() {
    localStorage.setItem(this.SKEY, JSON.stringify(this.settings));
  },

  onChange(fn) {
    this._listeners.push(fn);
    return () => (this._listeners = this._listeners.filter((f) => f !== fn));
  },
  _emit() {
    this._listeners.slice().forEach((f) => f());
  },

  async _ensureDefaults() {
    for (const m of CONFIG.members) {
      if (!this.pets[m.id]) {
        const hearts = {};
        this.friendsOf(m.id).forEach((f) => (hearts[f] = 40));
        const p = { id: m.id, hunger: 70, clean: 70, hearts, level: 0, at: this.now(), xp: 0, deco: [] };
        await this._put("pets", p);
        this.pets[m.id] = p;
      }
      if (!this.players[m.id]) {
        const pl = { id: m.id, coins: CONFIG.startCoins, bag: {} };
        await this._put("players", pl);
        this.players[m.id] = pl;
      }
    }
    this._emit();
  },

  // ---------------- 캐릭터 상태 (시간이 지나면 줄어듦) ----------------
  //   hunger·clean : 밥 · 청결 (누구든 매점 물건으로 채움)
  //   hearts       : { 친구id: 0~100 } 친구마다 한 칸. 그 친구가 같이 놀아야만 참
  //   level        : 학년 (하트 3칸 + 밥·청결 반 이상 → 변신)
  //   sulk         : 뚜뚜 삐짐 { at }   trap : 장난 설치 { item, by, at }   gifts : 자는 동안 두고 간 것
  friendsOf(id) {
    return CONFIG.members.filter((m) => m.id !== id).map((m) => m.id);
  },
  pet(id) {
    const p = this.pets[id];
    if (!p) return null;
    const m = memberById(id);
    const h = Math.max(0, (this.now() - p.at) / 3600000);
    const v = (k) => Math.max(0, Math.min(100, p[k] - m.decay[k] * h));
    const hd = CONFIG.heart.decay[m.role] || 3;
    const hearts = {};
    for (const f of this.friendsOf(id)) hearts[f] = Math.max(0, Math.min(100, ((p.hearts || {})[f] ?? 40) - hd * h));
    const hv = Object.values(hearts);
    const love = hv.reduce((a, b) => a + b, 0) / hv.length;
    const sulk = p.sulk && this.now() - p.sulk.at < CONFIG.sulk.lastsH * 3600000 ? p.sulk : null;
    return Object.assign({}, p, { hunger: v("hunger"), clean: v("clean"), hearts, love, stage: p.level || 0, sulk, gifts: p.gifts || [], trap: p.trap || null });
  },
  // 하트 3칸 중 제일 빈 칸 = 이 캐릭터가 지금 찾는 친구 (🙋 손짓)
  calling(id) {
    const pet = this.pet(id);
    let best = null, bv = 1e9;
    for (const [f, v] of Object.entries(pet.hearts)) if (v < bv) { bv = v; best = f; }
    return bv < CONFIG.heart.callBelow ? best : null;
  },
  // 변신 조건
  canEvolve(pet) {
    const full = Object.values(pet.hearts).every((v) => v >= CONFIG.fullAt);
    const fed = pet.hunger >= CONFIG.careMin && pet.clean >= CONFIG.careMin;
    return { full, fed, ok: full && fed && pet.stage < CONFIG.stages.length - 1 };
  },
  // eff: { hunger, clean, heart, deco, level }  by: 누가 (하트는 그 사람 칸에)  opts: { cap, leave(자는 중이라 책상에 두고 감) }
  async carePet(id, eff = {}, xp = 0, by = null, kind = "", opts = {}) {
    const cur = this.pet(id);
    const next = Object.assign({}, this.pets[id], {
      id, at: this.now(), xp: (cur.xp || 0) + xp, deco: cur.deco || [],
      hunger: Math.min(100, cur.hunger + (eff.hunger || 0)),
      clean: Math.min(100, cur.clean + (eff.clean || 0)),
      hearts: Object.assign({}, cur.hearts),
      level: cur.stage,
      lastCare: { by, at: this.now(), kind },
    });
    delete next.love;
    if (eff.heart && by && next.hearts[by] !== undefined) {
      const cap = opts.cap || 100;
      if (next.hearts[by] < cap) next.hearts[by] = Math.min(cap, next.hearts[by] + eff.heart);
    }
    if (eff.deco && !next.deco.includes(eff.deco)) next.deco = next.deco.concat([eff.deco]);
    if (opts.leave && by) next.gifts = (cur.gifts || []).concat([{ item: kind, by, at: this.now() }]).slice(-12);
    // 변신!
    let leveled = false;
    const chk = this.canEvolve(Object.assign({}, next, { stage: next.level }));
    if (chk.ok) {
      next.level++;
      leveled = true;
      for (const f of Object.keys(next.hearts)) next.hearts[f] = CONFIG.heart.resetTo;
    }
    if (eff.level !== undefined) next.level = Math.max(next.level, eff.level);
    this.pets[id] = next;
    await this._put("pets", next);
    this._emit();
    return { before: cur, after: this.pet(id), leveled };
  },
  async patchPet(id, patch) {
    const next = Object.assign({}, this.pets[id], patch);
    for (const k of Object.keys(patch)) if (patch[k] === null) delete next[k];
    this.pets[id] = next;
    await this._put("pets", next);
    this._emit();
  },

  // ---------------- 접속 (같이 있음) ----------------
  //   players[id].seen = 마지막으로 앱을 켜 둔 시각 / clapAt · tiltAt = 교실에서 박수·갸웃한 시각
  async beat(extra = {}) {
    const me = this.me;
    if (!me) return;
    const p = Object.assign({}, this.player(me.id), { seen: Date.now() }, extra);
    this.players[me.id] = p;
    await this._put("players", p);
  },
  online(id) {
    if (this.settings.fake === id) return true; // 시연용: 친구 접속 흉내
    if (this.me && id === this.me.id) return true;
    const p = this.players[id];
    return !!(p && p.seen && Date.now() - p.seen < CONFIG.presence.onlineMs);
  },
  async setPlayer(id, patch) {
    const p = Object.assign({}, this.player(id), patch);
    this.players[id] = p;
    await this._put("players", p);
    this._emit();
  },

  // ---------------- 랠리 · 주간 단체 사진 ----------------
  rally(a, b) {
    return this.videos.filter((v) => (v.from === a && v.to === b) || (v.from === b && v.to === a)).length;
  },
  weekStart() {
    const d = new Date(this.now());
    const day = (d.getDay() + 6) % 7; // 월요일 시작
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - day).getTime();
  },
  weekPlays() {
    const w = this.weekStart();
    const out = {};
    CONFIG.members.forEach((m) => (out[m.id] = []));
    for (const v of this.videos) if (v.createdAt >= w && gameById(v.game) && !v.kind && out[v.from]) out[v.from].push(v);
    return out;
  },

  // ---------------- 코인 · 가방 ----------------
  player(id) {
    return this.players[id] || { id, coins: 0, bag: {} };
  },
  async addCoins(id, n) {
    const p = Object.assign({}, this.player(id));
    p.coins = Math.max(0, (p.coins || 0) + n);
    this.players[id] = p;
    await this._put("players", p);
    this._emit();
  },
  async buy(id, item) {
    const p = Object.assign({}, this.player(id));
    if ((p.coins || 0) < item.price) return false;
    p.coins -= item.price;
    p.bag = Object.assign({}, p.bag);
    p.bag[item.id] = (p.bag[item.id] || 0) + 1;
    this.players[id] = p;
    await this._put("players", p);
    this._emit();
    return true;
  },
  async useItem(id, itemId) {
    const p = Object.assign({}, this.player(id));
    p.bag = Object.assign({}, p.bag);
    if (!p.bag[itemId]) return false;
    p.bag[itemId]--;
    if (!p.bag[itemId]) delete p.bag[itemId];
    this.players[id] = p;
    await this._put("players", p);
    this._emit();
    return true;
  },

  // ---------------- 영상 ----------------
  async sendVideo(meta, clip) {
    if (clip) {
      clip.id = uid("c");
      await this._put("clips", clip);
      this._clipCache.set(clip.id, clip);
      meta.clipId = clip.id;
    }
    const full = clean(Object.assign({ id: uid("v"), createdAt: this.now(), opened: false }, meta));
    await this._put("videos", full);
    await this._refresh();
    return full;
  },
  async openVideo(id) {
    await this._patch("videos", id, { opened: true });
    await this._refresh();
  },
  // 영상이 아닌 '쪽지' (깨우기·하이파이브·안아주기·콕) — 같은 목록에 저장하되 사물함엔 안 보임
  isNote(v) { return ["wake", "high5", "hug", "poke", "came"].includes(v.kind); },
  isVid(v) { return !this.isNote(v) && v.kind !== "talk"; }, // 카톡 기록(talk)은 영상 목록에 안 나옴
  inbox(id) {
    return this.videos.filter((v) => v.to === id && this.isVid(v)).sort((a, b) => b.createdAt - a.createdAt);
  },
  outbox(id) {
    return this.videos.filter((v) => v.from === id && this.isVid(v)).sort((a, b) => b.createdAt - a.createdAt);
  },
  unread(id) {
    return this.videos.filter((v) => v.to === id && !v.opened && this.isVid(v)).length;
  },
  // 카톡 링크로 누가 들어왔는지 기록
  async claimTalk(id, who) {
    const v = this.videos.find((x) => x.id === id);
    if (this.mode === "firebase") {
      try { await this._col("videos").doc(id).update({ came: firebase.firestore.FieldValue.arrayUnion(who) }); } catch (e) {}
    } else if (v) await this._patch("videos", id, { came: (v.came || []).concat([who]) });
    await this._refresh();
  },
  notes(id) {
    return this.videos.filter((v) => v.to === id && !v.opened && this.isNote(v)).sort((a, b) => a.createdAt - b.createdAt);
  },
  async sendNote(from, to, kind) {
    return this.sendVideo({ from, to, kind, game: "note" }, null);
  },
  replies(id) { // 이 영상에 온 답장들
    return this.videos.filter((v) => v.replyTo === id);
  },
  async getClip(id) {
    if (!id) return null;
    if (this._clipCache.has(id)) return this._clipCache.get(id);
    const c = await this._get("clips", id);
    if (c) this._clipCache.set(id, c);
    return c;
  },

  // ---------------- 산타 레이드 ----------------
  raid(id) {
    return this.raids.find((r) => r.id === id);
  },
  async ensureRaid(r) {
    if (this.raid(r.id)) return this.raid(r.id);
    const existing = await this._get("raids", r.id);
    if (existing) {
      await this._refresh();
      return existing;
    }
    const full = clean(Object.assign({ hp: r.maxHp, attackers: [], status: "alive", createdAt: this.now() }, r));
    await this._put("raids", full);
    await this._refresh();
    return full;
  },
  async damageRaid(id, amount, attacker) {
    if (this.mode === "firebase") {
      const FV = firebase.firestore.FieldValue;
      await this._col("raids").doc(id).update({ hp: FV.increment(-amount), attackers: FV.arrayUnion(attacker) });
    } else {
      const r = await this._get("raids", id);
      if (!r) return;
      r.hp -= amount;
      if (!r.attackers.includes(attacker)) r.attackers.push(attacker);
      await this._put("raids", r);
      await this._refresh();
    }
  },
  async updateRaid(id, patch) {
    await this._patch("raids", id, clean(patch));
    await this._refresh();
  },

  async resetLocal() {
    if (this.mode !== "local") return alert("Firebase 모드에서는 Firebase 콘솔에서 지워 주세요.");
    for (const s of ["pets", "players", "videos", "clips", "raids"]) await this._idb(s, "readwrite", (st) => st.clear());
    localStorage.removeItem(this.SKEY);
  },

  // 넷이 쓰는 교실을 처음 상태로 (테스트 기록 지우기)
  async resetShared() {
    if (this.mode !== "firebase") return;
    for (const name of ["pets", "players", "videos", "raids", "clips"]) {
      const s = await this._col(name).get();
      for (const d of s.docs) {
        if (name === "clips") { const ps = await d.ref.collection("parts").get(); for (const x of ps.docs) await x.ref.delete(); }
        await d.ref.delete();
      }
    }
    this._clipCache.clear();
  },

  // ================= 내부: Firebase =================
  //   경로: tpk/school/{pets|players|videos|clips|raids}/{id}
  //   영상(dataURL)은 문서 하나 한도(1MB)를 넘을 수 있어서 clips/{id}/parts/{0,1,2…}로 잘라 저장
  _col(name) {
    return this.root.collection(name);
  },
  async _loadFirebase() {
    const [pets, players, raids, videos] = await Promise.all([
      this._col("pets").get(), this._col("players").get(), this._col("raids").get(),
      this._col("videos").orderBy("createdAt").limitToLast(300).get(),
    ]);
    pets.docs.forEach((d) => (this.pets[d.id] = d.data()));
    players.docs.forEach((d) => (this.players[d.id] = d.data()));
    this.raids = raids.docs.map((d) => d.data());
    this.videos = videos.docs.map((d) => d.data());
  },
  _watchFirebase() {
    const col = (name, fn) => this._col(name).onSnapshot((s) => { fn(s.docs.map((d) => d.data())); this._emit(); }, (e) => console.warn(name, e));
    col("pets", (a) => a.forEach((p) => (this.pets[p.id] = p)));
    col("players", (a) => a.forEach((p) => (this.players[p.id] = p)));
    col("raids", (a) => (this.raids = a));
    this._col("videos").orderBy("createdAt").limitToLast(300).onSnapshot((s) => {
      this.videos = s.docs.map((d) => d.data());
      this._emit();
    }, (e) => console.warn("videos", e));
  },
  CHUNK: 700000,
  async _putClipFB(clip) {
    const { data, ...meta } = clip;
    const str = data || "";
    const n = Math.max(1, Math.ceil(str.length / this.CHUNK));
    const ref = this._col("clips").doc(clip.id);
    for (let i = 0; i < n; i++) await ref.collection("parts").doc(String(i)).set({ i, d: str.slice(i * this.CHUNK, (i + 1) * this.CHUNK) });
    await ref.set(clean(Object.assign(meta, { parts: n }))); // 조각을 다 올린 다음에 '다 됐음'
  },
  async _getClipFB(id) {
    const ref = this._col("clips").doc(id);
    const d = await ref.get();
    if (!d.exists) return null;
    const meta = d.data();
    const ps = await ref.collection("parts").get();
    const parts = ps.docs.map((x) => x.data()).sort((a, b) => a.i - b.i);
    return Object.assign({}, meta, { data: parts.map((x) => x.d).join("") });
  },

  // ================= 내부: 공통 =================
  async _refresh() {
    if (this.mode === "local") await this._loadLocal();
  },
  async _put(col, obj) {
    if (this.mode === "firebase") {
      if (col === "clips") return this._putClipFB(obj);
      return this._col(col).doc(obj.id).set(clean(obj));
    }
    this._wseq = (this._wseq || 0) + 1;
    return this._idb(col, "readwrite", (s) => s.put(clean(obj)));
  },
  async _patch(col, id, patch) {
    if (this.mode === "firebase") return this._col(col).doc(id).update(patch);
    const o = await this._get(col, id);
    if (o) await this._put(col, Object.assign(o, patch));
  },
  async _get(col, id) {
    if (this.mode === "firebase") {
      if (col === "clips") return this._getClipFB(id);
      const d = await this._col(col).doc(id).get();
      return d.exists ? d.data() : null;
    }
    return this._idb(col, "readonly", (s) => s.get(id));
  },

  // ================= 내부: IndexedDB =================
  async _loadLocal() {
    if (!this.db) return;
    const seq = this._wseq || 0;
    const [pets, players, videos, raids] = await Promise.all(
      ["pets", "players", "videos", "raids"].map((s) => this._idb(s, "readonly", (st) => st.getAll()))
    );
    if ((this._wseq || 0) !== seq) return; // 읽는 사이에 새로 저장한 게 있으면 옛날 값으로 덮어쓰지 않기
    const sig = JSON.stringify([pets, players, videos.map((v) => [v.id, v.opened]), raids]);
    pets.forEach((p) => (this.pets[p.id] = p));
    players.forEach((p) => (this.players[p.id] = p));
    this.videos = videos.sort((a, b) => a.createdAt - b.createdAt);
    this.raids = raids;
    if (sig !== this._sig) {
      this._sig = sig;
      this._emit();
    }
  },
  _openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("tpk-school", 1);
      req.onupgradeneeded = () => {
        for (const s of ["pets", "players", "videos", "clips", "raids"]) req.result.createObjectStore(s, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },
  _idb(store, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
    });
  },
};

function uid(p) {
  return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function clean(o) {
  return JSON.parse(JSON.stringify(o));
}
// 영상 Blob → dataURL ('video/webm;codecs=vp8,opus'의 쉼표가 dataURL을 깨뜨려서 종류만 남김)
function blobToDataURL(blob) {
  const plain = new Blob([blob], { type: (blob.type || "video/webm").split(";")[0] });
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.readAsDataURL(plain);
  });
}
