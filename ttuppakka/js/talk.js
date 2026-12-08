// =====================================================================
// talk.js — 카톡으로 말 걸기
//   게임에서 생긴 일을 '핑계' 삼아 진짜 카톡(갠톡·단톡)에 먼저 말을 걸게 해 줌
//   · 상황마다 가벼운 농담 메시지 + 게임 링크를 폰 공유창으로 (카톡 누르면 끝)
//   · 친구가 그 카톡 링크로 들어오면 → 친구 캐릭터가 반겨 주고, 둘 다 하트 칸 +30
//     (게임 안에서 몇 판 하는 것보다, 밖에서 진짜로 말 걸고 응답한 게 더 키워 줌)
// =====================================================================
const Talk = {
  pending: null, // 링크로 들어온 정보 { from, to, t }
  queued: null,  // 교실 돌아가서 물어볼 것 (영상 보낸 뒤 · 변신 뒤)

  base() { return location.origin + location.pathname; },

  // ---------------- 핑계 메시지 ----------------
  //   to: 받는 친구 (단톡이면 null) · about: 이야기 대상 캐릭터
  msg(kind, o = {}) {
    const to = o.to && o.to !== "all" ? memberById(o.to) : null;
    const ab = o.about || to;
    const n = ab ? ab.name : "";
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const L = {
      call: [`야 네 캐릭터가 자꾸 나 쳐다봄 ㅋㅋ 데려가라`, `너 캐릭터가 나한테 손 흔들고 있음 ㅋㅋ 뭐야`, `${n} 캐릭터가 나 찾는대 ㅋㅋ 들어와 봐`],
      hungry: [`네 캐릭터 굶고 있음 ㅋㅋ 밥 좀 줘라`, `너 캐릭터 배고프대 매점 가자`, `${n} 캐릭터 밥 못 먹었대 ㅋㅋㅋ`],
      dirty: [`네 캐릭터 좀 씻겨야 될 듯 ㅋㅋ`, `너 캐릭터 꼬질꼬질함 ㅋㅋ 물티슈 사 줘라`],
      hi: [`네 캐릭터 보다가 생각나서 ㅋㅋ 요즘 뭐 해?`, `교실 들어왔는데 너 없더라 ㅋㅋ`, `심심하다 한 판 할래?`, `너 캐릭터 귀엽네 ㅋㅋ 근데 잘 지내?`],
      video: [`너 캐릭터랑 ${o.game || "게임"} 했는데 영상 꼭 봐 ㅋㅋ`, `영상 보냈다 웃기니까 봐라`, `사물함에 영상 넣어 놨다 ㅋㅋ`],
      sulk: [`뚜뚜 삐짐 ㅋㅋ 누가 달래 줘`, `뚜뚜 또 삐졌다 나 혼자 못 달램`, `뚜뚜 캐릭터 비 맞고 있음 ㅋㅋ 다 와`],
      sulkme: [`나 삐졌어 (진짜임)`, `언니들 나 삐졌어 달래 줘`, `흥 나 삐짐`],
      evolve: [`${n} ${o.stage || ""} 됐다 ㄷㄷ`, `우리 ${n} 벌써 ${o.stage || ""}…`, `${n} 변신함 ㅋㅋ 봐 봐`],
      photo: [`이번 주 단체 사진 나옴 ㅋㅋ`, `이번 주 사진 봐라 ㅋㅋㅋ`],
      raid: [`오늘 8시 옥상 집합`, `산타가 뚜뚜 케이크 훔쳐 감 다 모여`, `옥상 열렸다 다 들어와`],
      cap: o.letter
        ? (o.love ? [`언니 영상 편지 이 장면 박제함 ㅋㅋ`, `이 표정 뭐야 ㅋㅋㅋ 저장했어`, `언니 이거 나한테 보낸 거 맞지 ㅋㅋ 캡처함`] : [`너 영상 편지 이 장면 미쳤음 ㅋㅋㅋ`, `ㅋㅋㅋㅋ 얼굴 이거 뭔데 박제`, `영상 편지 잘 받았다 근데 이 장면 뭐임 ㅋㅋ`])
        : (o.love ? [`언니 ${o.game || "게임"}하는 거 이 장면 너무 웃김 ㅋㅋ`, `언니 이 표정 박제함 ㅋㅋㅋ`, `${o.game || "게임"} 영상 받았는데 이 장면 봐 ㅋㅋ`] : [`${o.game || "게임"} 영상 이 장면 미쳤음 ㅋㅋㅋ`, `ㅋㅋㅋㅋ 너 얼굴 이거 뭔데`, `이 장면 박제했다 ㅋㅋ 평생 간직함`]),
      again: [`ㅋㅋ 들어왔네`, `왔구나 ㅋㅋ 근데 요즘 뭐 해?`, `오 진짜 들어옴 ㅋㅋ`],
    }[kind] || [`들어와 봐 ㅋㅋ`];
    return pick(L);
  },

  // 지금 친구 캐릭터 상태에 맞는 핑계
  situation(id) {
    const pet = Store.pet(id), me = Store.me;
    if (isMaknae(id) && pet.sulk && !isMaknae(me.id)) return "sulk";
    if (Store.calling(id) === me.id) return "call";
    if (pet.hunger < 35) return "hungry";
    if (pet.clean < 35) return "dirty";
    return "hi";
  },

  // ---------------- 보내기 (버튼 누른 그 순간에 바로 공유창을 띄워야 해서 기다리지 않음) ----------------
  send(kind, o = {}) {
    const me = Store.me;
    if (!me) return;
    const to = kind === "sulk" || kind === "sulkme" || kind === "evolve" || kind === "photo" || kind === "raid" ? "all" : o.to || "all";
    const id = uid("t");
    const url = `${this.base()}?from=${me.id}&to=${to}&t=${id}`;
    const text = o.text || this.msg(kind, Object.assign({}, o, { to }));
    Store.sendVideo({ id, from: me.id, to, kind: "talk", talk: kind, game: "talk" }, null).catch(() => {}); // 기록 (기다리지 않음)
    const data = { title: "뚜와빠까 키우기", text: `${text}\n${url}` };
    if (o.image && navigator.canShare) {
      try {
        const f = this._file(o.image, `뚜와빠까-${kind}.${o.image.startsWith("data:image/jpeg") ? "jpg" : "png"}`);
        if (navigator.canShare({ files: [f] })) data.files = [f];
      } catch (e) {}
    }
    const shareFiles = !!data.files;
    if (o.image && !shareFiles) this._save(o.image, `뚜와빠까-${kind}.jpg`);
    const done = () => UI.toast(to === "all" ? "단톡에 보냈으면, 누가 링크로 들어오면 둘 다 하트 +30" : `${memberById(to).name}${josa(memberById(to).name, "이가", "가")} 링크로 들어오면 둘 다 하트 +30`, 3200);
    if (navigator.share) {
      navigator.share(data).then(done).catch((e) => { if (!e || e.name !== "AbortError") this._copy(data.text, done); });
    } else this._copy(data.text, done);
  },
  _save(dataURL, name) {
    try { const a = document.createElement("a"); a.href = dataURL; a.download = name; document.body.appendChild(a); a.click(); a.remove(); UI.toast("📸 사진 저장했어 · 카톡에 같이 올려 줘", 2600); } catch (e) {}
  },
  _copy(txt, done) {
    const ok = () => { UI.toast("메시지를 복사했어 · 카톡에 붙여넣기", 2600); setTimeout(done, 2700); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, () => prompt("이걸 복사해서 카톡에 붙여넣기", txt));
    else prompt("이걸 복사해서 카톡에 붙여넣기", txt);
  },
  _file(dataURL, name) {
    const [head, b64] = dataURL.split(",");
    const mime = (head.match(/:(.*?);/) || [])[1] || "image/png";
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new File([u], name, { type: mime });
  },

  // ---------------- 영상 캡처 → 카톡 ----------------
  //   지금 재생 중인 화면(꾸며진 버전 그대로)을 사진으로 떠서 폴라로이드처럼 감싸 보냄
  //   버튼 누른 그 순간에 바로 공유창이 떠야 해서 전부 기다리지 않고 처리
  snap(vp, v) {
    const me = Store.me;
    if (!me || !vp || !vp.pg) return;
    const other = v.from === me.id ? v.to : v.from;
    const src = vp.pg.elt, W = src.width, H = src.height;
    const love = vp.theme === "love";
    const pad = Math.round(W * 0.035), foot = Math.round(W * 0.11);
    const cv = document.createElement("canvas");
    cv.width = W + pad * 2; cv.height = H + pad + foot;
    const c = cv.getContext("2d");
    c.fillStyle = love ? "#ffe3ee" : vp.theme === "puppy" ? "#fff3c4" : "#fffdf6";
    c.fillRect(0, 0, cv.width, cv.height);
    c.drawImage(src, pad, pad, W, H);
    c.strokeStyle = "#2b2b38"; c.lineWidth = 3; c.strokeRect(pad, pad, W, H);
    const from = memberById(v.from), to = memberById(v.to);
    const d = new Date();
    c.fillStyle = "#2b2b38"; c.textBaseline = "middle";
    c.font = `bold ${Math.round(foot * 0.34)}px Galmuri11, "Apple SD Gothic Neo", sans-serif`;
    c.textAlign = "left";
    c.fillText(`${from ? from.name : ""} → ${to ? to.name : ""}  ${v.game === "letter" ? "영상 편지" : (gameById(v.game) || {}).name || ""}`, pad, H + pad + foot * 0.5);
    c.textAlign = "right";
    c.fillStyle = love ? "#d23a78" : "#8a7a55";
    c.font = `${Math.round(foot * 0.26)}px Galmuri11, sans-serif`;
    c.fillText(`뚜와빠까 키우기 · ${d.getMonth() + 1}.${String(d.getDate()).padStart(2, "0")}`, pad + W, H + pad + foot * 0.5);
    const image = cv.toDataURL("image/jpeg", 0.9);
    const gname = v.game === "letter" ? "" : (gameById(v.game) || {}).name || "";
    const isTo = other && other !== "all" && memberById(other);
    this.send("cap", { to: isTo ? other : "all", image, love, letter: v.game === "letter", game: gname });
    return image;
  },

  // ---------------- 물어보기 카드 (영상 보낸 뒤 · 변신 뒤 · 옥상) ----------------
  //   카드 안의 버튼을 눌러야 공유창이 뜸 (폰은 버튼을 직접 눌러야만 공유창을 열어 줌)
  offer(kind, o = {}, line) {
    const box = UI.el("div", "talkcard", "");
    const who = o.to && o.to !== "all" ? memberById(o.to) : null;
    UI.el("div", "tc-line", line || (who ? `${who.name}한테 카톡으로도 말 걸어 볼까?` : "단톡에도 알려 볼까?"), box);
    const preview = this.msg(kind, o);
    UI.el("div", "tc-msg", preview, box);
    const row = UI.el("div", "row", "", box);
    UI.button("카톡으로 보내기", () => { box.remove(); this.send(kind, Object.assign({}, o, { text: preview })); }, "pink small", row);
    UI.button("괜찮아", () => box.remove(), "white small", row);
    setTimeout(() => box.isConnected && box.classList.add("fade"), 14000);
    setTimeout(() => box.remove(), 15000);
    return box;
  },

  // ---------------- 링크로 들어왔을 때 ----------------
  read() {
    const q = new URLSearchParams(location.search);
    if (q.get("from") && q.get("t")) this.pending = { from: q.get("from"), to: q.get("to") || "all", t: q.get("t") };
  },
  async arrive() {
    const p = this.pending, me = Store.me;
    if (!p || !me) return false;
    this.pending = null;
    try { history.replaceState(null, "", this.base() + (location.search.includes("demo") ? "?demo" : "")); } catch (e) {}
    const from = memberById(p.from);
    if (!from || p.from === me.id || (p.to !== "all" && p.to !== me.id)) return false;
    const key = `tpk.talk.${p.t}.${me.id}`;
    const rec = Store.videos.find((v) => v.id === p.t);
    if (localStorage.getItem(key) || (rec && (rec.came || []).includes(me.id))) return false;
    localStorage.setItem(key, "1");
    const H = CONFIG.heart.talk;
    await Store.claimTalk(p.t, me.id);
    await Store.carePet(me.id, { heart: H }, 0, p.from, "talk");   // 말 건 친구 → 내 캐릭터의 그 친구 칸
    await Store.carePet(p.from, { heart: H }, 0, me.id, "talk");   // 응답한 나 → 그 친구 캐릭터의 내 칸
    await Store.sendNote(me.id, p.from, "came");                  // 말 건 친구한테: "들어왔어"
    SND.sparkle();
    const el = UI.el("div", "notepop came", `${Portraits.img(from, "np-face")}<div class="np-txt">${from.name}${josa(from.name, "이가", "가")} 보낸 카톡 보고 왔구나!</div><div class="sub">${from.name} 캐릭터 · 내 캐릭터 둘 다 하트 +${H}</div>`);
    const row = UI.el("div", "row", "", el);
    return new Promise((res) => {
      UI.button("좋아", () => { el.remove(); res(true); }, "pink small", row);
      UI.button("카톡 답장하기", () => { el.remove(); this.send("again", { to: p.from }); res(true); }, "white small", row);
    });
  },
};
Talk.read();
