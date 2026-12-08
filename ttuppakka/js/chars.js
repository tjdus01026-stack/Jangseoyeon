// =====================================================================
// chars.js — 미니 캐릭터 4명 + 선생님 + 매점 이모
//   뚜뚜  : 막내. 교복(블레이저·리본·주름치마·무릎 양말·로퍼), 단발(갈래 앞머리·안으로 말린 끝), 반짝 큰 눈
//   와와  : 오버핏 후드(캥거루 주머니·끈), 트레이닝 바지, 삼선 슬리퍼, 똥머리, 껌 풍선
//   빠빠  : 교복 위 후드 집업(지퍼), 긴 생머리(가르마), 이어폰, 팔짱
//   와와·빠빠·까까도 처음엔 교복(셔츠·리본·주름치마) 위에 겉옷: 와와 후드 / 빠빠 집업·반창고 / 까까 보라 져지·막대사탕
//
// 관절: 어깨 → 팔꿈치 → 손 / 엉덩이 → 무릎 → 발 (걸을 때 무릎이 굽고 팔이 반대로 흔들림)
// 가만히 있을 때: 숨쉬기 · 무게중심 옮기기 · 두리번 · 눈 깜빡임 · 머리카락 흔들림
//
// drawKid(m, o)
//   o.t 시간 · o.walk 걷기 · o.bob 통통 · o.hop 점프 높이 · o.spin 몸 돌리기 · o.squash 찌부 · o.lean
//   o.armL/armR : down | up | wave | middle | cross | phone | clap | pet | hold | reach
//   o.mood : happy | pout | annoyed | sleepy | cry | shock | cool
//   o.blush 0~1 · o.pucker · o.headRoll · o.look(고개 좌우) · o.scale · o.deco · o.dirty · o.party · o.crown · o.stage
// =====================================================================

function shade(c, k) {
  return lerpColor(color(c), color(k > 0 ? "#ffffff" : "#000000"), Math.abs(k));
}

function drawKid(m, o = {}) {
  const stage = o.stage !== undefined ? o.stage : typeof Store !== "undefined" && Store.pets[m.id] ? Store.pet(m.id).stage : 0;
  const L = lookFor(m, stage);
  o._L = L;
  const t = o.t !== undefined ? o.t : millis() / 1000;
  const seed = m.id.length * 1.7 + m.id.charCodeAt(0) * 0.01;
  const unni = m.role === "unni";
  let armL = o.armL || "down", armR = o.armR || "down";
  if (!o.armL && !o.armR && !o.walk && unni) {
    if (L.style === "longZip") armL = armR = "cross";
    if (L.style === "bun") armR = "phone";
  }
  if (o.wave) armR = "wave";
  if (o.armsUp) armL = armR = "up";
  const ph = t * 11 + seed; // 걷기 박자
  const walk = !!o.walk;

  push();
  if (o.scale) scale(o.scale);
  if (o.hop) translate(0, -o.hop, 0);
  if (o.bob) translate(0, -Math.abs(Math.sin(t * 7)) * 9, 0);
  if (walk) translate(0, -Math.abs(Math.sin(ph)) * 4, 0);
  if (o.spin) rotateY(o.spin);
  const sit = !!o.sit;
  if (o.lean && !sit) rotateX(-o.lean);
  if (walk) rotateX(0.07);
  // 가만히: 무게중심 옮기기
  if (!walk && !o.hop && !sit) rotateZ(Math.sin(t * 0.8 + seed) * 0.025);
  if (o.squash) scale(1 + o.squash * 0.35, 1 - o.squash * 0.35, 1 + o.squash * 0.35);
  const breath = walk ? 0 : Math.sin(t * 2.2 + seed);

  // ---------- 다리 ----------
  for (const s of [-1, 1]) kidLeg(s, L, walk ? Math.sin(ph) * s : 0, walk ? Math.max(0, Math.sin(ph * 1 + (s > 0 ? 0 : PI) + 1.3)) : 0.05, sit);

  // 앉아서 엎드림: 엉덩이를 축으로 상체를 앞으로 숙임
  push();
  if (sit && o.slump) { translate(0, -28, 0); rotateX(-o.slump); translate(0, 28, 0); }

  // ---------- 몸통 (숨쉬기) ----------
  push();
  translate(0, -52, 0);
  scale(1, 1 + breath * 0.015, 1 + breath * 0.01);
  translate(0, 52, 0);
  kidBody(m, L, o, t);
  // 팔
  for (const s of [-1, 1]) kidArm(s, s === -1 ? armL : armR, L, t, walk ? -Math.sin(ph) * s : 0, o);
  pop();

  // ---------- 목 ----------
  part(LP.cyl, 0, -72, -0.5, 7.6, 8, 7, shade(L.skin, -0.05)); // 짧은 목
  // ---------- 머리 ----------
  push();
  translate(0, -108.5 - breath * 0.6, 0);
  const look = o.look !== undefined ? o.look : walk ? 0 : (noise(seed, t * 0.18) - 0.5) * 0.8;
  rotateY(look);
  rotateZ((o.headRoll || 0) + Math.sin(t * 2.1 + seed) * 0.03);
  rotateX((noise(seed + 3, t * 0.2) - 0.5) * 0.12);
  HeadGeo.init();
  push(); noStroke(); fill(L.skin); model(HeadGeo.head); pop();
  // 귀: 동물의 숲처럼 얇고 납작한 반달 — 머리 옆에 붙어서 바깥으로 펼쳐지고, 납작한 면이 앞쪽을 봄
  for (const s of [-1, 1]) {
    push();
    translate(s * 35.2, 7, 0.5);
    rotateY(-s * 0.28);
    rotateZ(s * 0.08);
    part(LP.ball, s * 3.2, 0, 0, 6.4, 8.8, 1.9, L.skin);
    part(LP.ball, s * 4.2, 0.6, 1.35, 3.4, 5.4, 0.7, shade(L.skin, -0.1)); // 귓바퀴 안쪽
    pop();
  }
  drawKidHair(m, o, t);
  drawKidFace(m, o, t);
  pop();
  pop(); // 상체
  pop();
}

// 다리: 원통형 허벅지 → 무릎 → 정강이 → 신발 (팔이랑 같은 방식: 이음새는 같은 굵기 공)
//   sit: 허벅지는 앞으로 눕히고 정강이는 아래로
function kidLeg(s, L, swing, knee, sit) {
  push();
  translate(s * 9.5, -28, 0);
  if (sit) rotateX(HALF_PI);
  else rotateX(swing * 0.6);
  const r1 = 6.8, r2 = 6.1;
  const thigh = L.pants || L.skin;
  part(LP.ball, 0, 0, 0, r1, r1, r1, thigh); // 엉덩이 이음새
  part(LP.cyl, 0, 6.25, 0, r1, 12.5, r1, thigh); // 허벅지
  if (L.gym && L.pants) bx(s * r1, 6.25, 0, 0.8, 12.5, 2, L.gym); // 체육복 옆줄
  translate(0, 12.5, 0);
  rotateX(sit ? -HALF_PI : -knee * 0.9);
  if (L.pants) {
    part(LP.ball, 0, 0, 0, r1 * 0.97, r1 * 0.97, r1 * 0.97, L.pants); // 무릎
    part(LP.cyl, 0, 5, 0, r2 + 0.3, 10, r2 + 0.3, L.pants); // 정강이
    if (L.gym) bx(s * (r2 + 0.3), 5, 0, 0.8, 10, 2, L.gym);
    part(LP.cyl, 0, 10.6, 0, r2 + 0.7, 2.4, r2 + 0.7, shade(L.pants, -0.15)); // 밑단 시보리
  } else {
    part(LP.ball, 0, 0, 0, r2 + 0.4, r2 + 0.4, r2 + 0.4, L.skin); // 무릎
    part(LP.cyl, 0, 2, 0, r2, 4, r2, L.skin);
    part(LP.cyl, 0, 7.6, 0, r2 + 0.15, 7.6, r2 + 0.15, L.socks); // 무릎 양말
    part(LP.cyl, 0, 4, 0, r2 + 0.5, 1.4, r2 + 0.5, shade(L.socks, -0.12)); // 양말 밴드
  }
  // 신발
  translate(0, 12, 0);
  rotateX(sit ? 0 : knee * 0.5);
  if (L.style === "bun" && !L.zip) {
    // 삼선 슬리퍼: 흰 양말 + 띠
    part(LP.ball, 0, 0, 3, 6.4, 3.5, 9, L.socks);
    bx(0, 3, 3, 15, 2.5, 22, L.shoes);
    bx(0, 0.5, 2, 14, 4, 8, "#2b2b38");
    for (const k of [-3, 0, 3]) bx(k, -1.4, 2, 1.4, 0.6, 8.2, "#ffffff");
  } else {
    part(LP.ball, 0, 0, 3.5, 8, 5.2, 11.5, L.shoes);
    bx(0, 3.6, 3.5, 15.5, 2.4, 22, shade(L.shoes, L.style === "maknae" ? -0.3 : -0.12)); // 밑창
    if (L.style !== "maknae") for (let k = 0; k < 3; k++) bx(0, -3.6, 6 + k * 3, 6, 0.8, 1, "#ffffff"); // 끈
    else part(LP.ball, 0, -3, 9, 3, 1, 2, shade(L.shoes, 0.2)); // 로퍼 장식
    if (L.style === "cap") bx(0, -1, -6.5, 14, 4, 2, shade(L.shoes, -0.25)); // 꺾어 신은 뒤꿈치
  }
  pop();
}

// 의자에 앉아 책상에 엎드린 자세 (책상 가운데 기준: z = 의자 쪽으로 얼마나, y = 몸 높이, slump = 숙인 각도)
function napPose(sc = 1) {
  return { z: 47, y: -44.5 + 21 * sc, slump: 0.56 };
}

// 교복 공통: 주름치마 · 셔츠 깃 · 리본
//   inner: 겉옷 안에서 시작하는 치마 (윗부분은 겉옷 속에 숨고, 겉옷 밑으로만 퍼져 나옴)
function kidSkirt(L, flare = 15.5, inner = false) {
  const n = inner ? 16 : 12;
  if (inner) { push(); scale(1.38, 1, 1.05); } // 몸통처럼 옆으로 넓은 타원
  for (let i = 0; i < n; i++) {
    push();
    rotateY((i / n) * TAU);
    if (inner) { translate(0, -26.5, 13); rotateX(0.62); bx(0, 0, 0, 7.4, 16, 2.2, i % 2 ? L.skirt : shade(L.skirt, -0.14)); }
    else { translate(0, -29, flare); rotateX(0.22); bx(0, 0, 0, 9, 15, 3, i % 2 ? L.skirt : shade(L.skirt, -0.14)); }
    pop();
  }
  if (inner) pop();
  if (!inner) part(LP.cyl, 0, -36, 0, 18, 4, 14, shade(L.skirt, -0.1)); // 허리
}
function kidCollar(L, t, y = -69, z = 14.6, small = false) {
  if (!L.shirt) return;
  for (const k of [-1, 1]) { push(); translate(k * 6, y, z); rotateZ(k * 0.6); bx(0, 0, 0, 8, 6, 1.4, L.shirt); pop(); }
  if (!L.ribbon) return;
  const r = small ? 0.75 : 1;
  push();
  translate(0, y + 4, z + 1.4);
  rotateZ(Math.sin(t * 3) * 0.05);
  part(LP.gem, -4.5 * r, 0, 0, 5.5 * r, 3.6 * r, 2.4, L.ribbon);
  part(LP.gem, 4.5 * r, 0, 0, 5.5 * r, 3.6 * r, 2.4, L.ribbon);
  part(LP.ball, 0, 0, 1, 2.4 * r, 2.4 * r, 2, shade(L.ribbon, -0.15));
  pop();
}

// 팔: 어깨 → 팔꿈치 → 손 (rotateX +가 앞쪽)
function kidArm(s, mode, L, t, swing, o) {
  let sz = 0.16, sx = swing * 0.55, ex = 0.25 + Math.max(0, swing) * 0.5, ez = 0;
  if (mode === "up") { sz = 2.65 + Math.sin(t * 9 + s) * 0.18; sx = 0; ex = 0.35; }
  if (mode === "wave") { sz = 2.2; sx = 0.1; ex = 0.3; ez = -s * (0.2 + Math.sin(t * 12) * 0.55); }
  if (mode === "middle") { sz = 0.4; sx = 0.9; ex = 1.2; }
  if (mode === "cross") { sz = 0.2; sx = 0.75; ex = 1.0; ez = s * 1.3; }
  if (mode === "phone") { sz = 0.25; sx = 0.55; ex = 2.05; ez = s * 0.35; }
  if (mode === "clap") { sz = 0.05; sx = 1.25; ex = 0.35; ez = s * (0.75 + Math.abs(Math.sin(t * 9)) * 0.35); }
  if (mode === "pet") { sz = 0.25; sx = 2.1 + Math.sin(t * 8) * 0.2; ex = 0.4; }
  if (mode === "hold") { sz = 0.12; sx = 0.75; ex = 1.05; ez = s * 0.35; }
  if (mode === "reach") { sz = 0.1; sx = 1.45 + Math.sin(t * 6 + s) * 0.12; ex = 0.15; }
  if (mode === "nap") { sz = 0.15; sx = 2.0; ex = 0.2; ez = s * 1.4; } // 책상 위에 팔 포개고 엎드림
  const sleeve = L.style === "maknae" ? L.blazer : L.top;
  const big = L.style === "bun" ? 1.12 : 1;
  push();
  translate(s * 19.5 * big, -64, 0);
  // 원통형 팔: 어깨·팔꿈치 이음새는 팔과 같은 굵기의 공으로만 메워서 튀어나오지 않게
  const r1 = 5.6 * big, r2 = 5.1 * big;
  part(LP.ball, 0, 0, 0, r1, r1, r1, sleeve);
  rotateZ(-s * sz);
  rotateX(sx);
  part(LP.cyl, 0, 7.5, 0, r1, 15, r1, sleeve); // 위팔
  if (L.jersey) bx(s * r1, 7.5, 0, 1, 15, 2.2, L.jersey); // 져지 소매 줄
  translate(0, 15, 0);
  part(LP.ball, 0, 0, 0, r1 * 0.98, r1 * 0.98, r1 * 0.98, sleeve); // 팔꿈치
  rotateX(ex);
  rotateZ(ez);
  part(LP.cyl, 0, 6.5, 0, r2, 13, r2, sleeve); // 아래팔
  if (L.jersey) bx(s * r2, 6.5, 0, 1, 13, 2.2, L.jersey);
  const cuff = L.style === "maknae" ? L.shirt : shade(sleeve, -0.12);
  part(LP.cyl, 0, 12.4, 0, r2 + 0.5, 2.6, r2 + 0.5, cuff); // 소매 끝
  translate(0, 17, 0);
  // 손 (벙어리장갑 모양 + 엄지)
  part(LP.ball, 0, 0, 0, 5.4, 6, 4.6, L.skin);
  part(LP.ball, -s * 3.8, -1.5, 2.2, 2.2, 3.2, 2.2, L.skin);
  if (mode === "middle") part(LP.ball, 0, 7, 0, 1.8, 6, 1.8, L.skin);
  if (mode === "phone") {
    push(); translate(0, 4, 4); rotateX(-0.3);
    bx(0, 0, 0, 9, 16, 1.8, "#2b2b38"); bx(0, -0.5, 1, 7.6, 13, 0.4, "#6ec8ff"); pop();
  }
  pop();
}

// 몸통: 둥근 몸 + 옷 디테일
function kidBody(m, L, o, t) {
  const dirty = o.dirty || 0;
  switch (L.style) {
    case "maknae": {
      // 주름치마 (밖으로 살짝 퍼짐)
      for (let i = 0; i < 12; i++) {
        push();
        rotateY((i / 12) * TAU);
        translate(0, -29, 15.6);
        rotateX(0.4);
        bx(0, 0, 0, 9, 15, 3, i % 2 ? L.skirt : shade(L.skirt, -0.14));
        pop();
      }
      part(LP.cyl, 0, -36, 0, 18, 4, 14, shade(L.skirt, -0.1)); // 허리
      // 블레이저
      part(LP.ball, 0, -52, 0, 20.5, 20, 15, L.blazer);
      bx(0, -50, 0, 37, 26, 24, L.blazer);
      // 셔츠 V + 깃
      push(); translate(0, -62, 14.6); rotateZ(PI / 4); bx(0, 0, 0, 12, 12, 1, L.shirt); pop();
      for (const k of [-1, 1]) { push(); translate(k * 6, -66, 14.8); rotateZ(k * 0.6); bx(0, 0, 0, 7, 9, 1.2, L.shirt); pop(); }
      for (const k of [-1, 1]) { push(); translate(k * 9, -58, 14.2); rotateZ(-k * 0.35); bx(0, 0, 0, 5, 16, 1.6, shade(L.blazer, 0.1)); pop(); } // 라펠
      // 리본 (흔들)
      push();
      translate(0, -66, 16.4);
      rotateZ(Math.sin(t * 3) * 0.05);
      part(LP.gem, -5, 0, 0, 6, 4, 2.5, L.ribbon);
      part(LP.gem, 5, 0, 0, 6, 4, 2.5, L.ribbon);
      part(LP.ball, 0, 0, 1, 2.6, 2.6, 2, shade(L.ribbon, -0.15));
      push(); translate(-2, 6, 0); rotateZ(0.15); bx(0, 0, 0, 3, 9, 1, L.ribbon); pop();
      push(); translate(2, 6, 0); rotateZ(-0.15); bx(0, 0, 0, 3, 9, 1, L.ribbon); pop();
      pop();
      for (const y of [-52, -44]) part(LP.ball, 0, y, 15.2, 1.8, 1.8, 1, "#d8c36a"); // 단추
      for (const k of [-1, 1]) bx(k * 11, -44, 14.4, 9, 2, 1.2, shade(L.blazer, -0.2)); // 주머니 덮개
      bx(12, -60, 14.8, 7, 3.5, 1, "#ffffff"); // 명찰
      bx(9.8, -60, 15.3, 1.4, 3.5, 0.4, L.acc);
      break;
    }
    case "bun": {
      if (L.skirt) kidSkirt(L, 0, true);
      // 교복 위에 오버핏 후드
      part(LP.ball, 0, -55, 0, 23, 17, 16.5, L.top); // 어깨
      part(LP.cyl, 0, -45, 0, 23, 26, 16.5, L.top); // 몸통 (둥근 통)
      part(LP.cyl, 0, -31.5, 0, 23.4, 4, 16.9, shade(L.top, -0.1)); // 밑단 시보리 (몸통보다 살짝 도톰)
      for (let i = -3; i <= 3; i++) bx(i * 5.5, -31.5, 16.9, 0.7, 3.6, 0.6, shade(L.top, -0.2)); // 시보리 골
      // 캥거루 주머니: 몸통 앞면에 납작하게 붙은 사다리꼴 판 + 양옆 손 넣는 입구
      push();
      translate(0, -40.5, 16.6);
      bx(0, 0, 0, 22, 9, 0.8, shade(L.top, 0.05));
      for (const k of [-1, 1]) { push(); translate(k * 11, 0, 0.3); rotateZ(k * 0.35); bx(0, 0, 0, 1.2, 10, 0.8, shade(L.top, -0.2)); pop(); }
      bx(0, -4.6, 0.3, 15, 0.9, 0.8, shade(L.top, -0.2)); // 윗선
      pop();
      // 후드 끈 (끝에 쇠붙이)
      for (const k of [-1, 1]) {
        const sw = Math.sin(t * 3 + k) * 1.2;
        bx(k * 6 + sw * 0.3, -58, 16.8, 1.4, 12, 1.2, "#f2f2f2");
        part(LP.cyl, k * 6 + sw * 0.4, -51, 16.8, 1.2, 2.5, 1.2, "#c9c9d6");
      }
      if (!L.zip) part(LP.ball, 0, -72, -14, 20, 9, 10, L.top); // 목 뒤로 내린 후드
      kidCollar(L, t, -70.5, 13.4, true); // 후드 목 위로 삐죽 나온 셔츠 깃 + 리본
      break;
    }
    case "longZip": {
      if (L.skirt) kidSkirt(L, 0, true);
      // 집업 (앞이 열림)
      part(LP.ball, 0, -56, 0, 21, 16, 15, L.top);
      part(LP.cyl, 0, -49, 0, 20.5, 28, 15, L.top);
      bx(0, -52, 15.1, 9, 30, 1, L.shirt); // 셔츠
      for (const k of [-1, 1]) {
        bx(k * 5, -52, 15.6, 1.6, 30, 1.2, "#c9ccd2"); // 지퍼
        for (let y = -64; y < -38; y += 3) bx(k * 5, y, 16.3, 2.4, 0.8, 0.6, "#9aa0aa");
      }
      push(); translate(5, -40, 16.6); rotateZ(Math.sin(t * 2) * 0.2); bx(0, 2.5, 0, 2, 5, 1, "#9aa0aa"); pop(); // 지퍼 손잡이
      part(LP.cyl, 0, -35, 0, 19.5, 3.5, 14.5, shade(L.top, -0.12));
      part(LP.ball, 0, -72, -14, 20, 9, 10, L.top); // 뒤로 넘긴 후드
      kidCollar(L, t, -68, 15.6);
      break;
    }
    case "cap": {
      if (L.skirt) kidSkirt(L, 0, true);
      part(LP.ball, 0, -56, 0, 21, 16, 15, L.top);
      part(LP.cyl, 0, -49, 0, 20.5, 28, 15, L.top);
      part(LP.cyl, 0, -36, 0, 20, 4.5, 15, shade(L.top, -0.12)); // 밑단
      if (L.jersey) {
        // 트레이닝 져지: 세운 깃 + 가운데 지퍼(살짝 내림) + 어깨에서 내려오는 줄 + 가슴 로고 + 옆 주머니
        part(LP.cyl, 0, -70, -1, 13.2, 6, 11, L.top); // 세운 깃
        part(LP.cyl, 0, -72.6, -1, 13.5, 1.2, 11.3, L.jersey); // 깃 끝 줄
        bx(0, -48, 15.4, 1.6, 24, 0.8, "#d9d9e3"); // 지퍼
        part(LP.ball, 0, -61, 15.9, 1.3, 2.4, 1, "#c9c9d6"); // 지퍼 손잡이
        for (const k of [-1, 1]) bx(k * 4.5, -66, 14.4, 6, 8, 1, L.shirt || L.top); // 지퍼 내린 틈으로 셔츠
        for (const k of [-1, 1]) bx(k * 20.2, -50, 3, 1.2, 26, 3, L.jersey); // 옆선 줄
        part(LP.ball, -10, -57, 15.1, 2.6, 2.6, 0.8, L.jersey); // 가슴 로고
        for (const k of [-1, 1]) { push(); translate(k * 12, -41, 15.2); rotateZ(k * 0.35); bx(0, 0, 0, 1, 8, 0.8, shade(L.top, -0.25)); pop(); } // 주머니
        kidCollar(L, t, -68.5, 14.6, true);
      } else {
        push(); translate(0, -71, 0); rotateX(HALF_PI); part(LP.torus, 0, 0, 0, 10, 8, 10, shade(L.top, 0.25)); pop(); // 목 시보리
      }
      if (!L.skirt) bx(0, -31, 0, 40, 8, 26, L.pants);
      break;
    }
  }
  if (L.zip) {
    // 재킷: 가운데 지퍼 + 깃
    bx(0, -52, 16.6, 2, 30, 1, "#d9d9df");
    for (const k of [-1, 1]) { push(); translate(k * 7, -67, 15.8); rotateZ(k * 0.5); bx(0, 0, 0, 10, 12, 2, shade(L.top, 0.15)); pop(); }
  }
  if (L.necklace) {
    for (let i = 0; i < 9; i++) { const a = -1 + (i / 8) * 2; part(LP.ball, Math.sin(a) * 10, -70 + Math.cos(a) * 6, 15.8, 1.2, 1.2, 1.2, L.necklace); }
    push(); translate(0, -62.5, 16.8); drawHeart(3.6, L.necklace); pop();
  }
  if (dirty > 0.2) for (let i = 0; i < 6 * dirty; i++) part(LP.ball, -16 + ((i * 37) % 32), -40 - ((i * 23) % 30), 15.5, 3, 3, 1, "#8a7a6a");
  // ---- 학년 소품 (몸) ----
  const wide = L.style === "bun" ? 1.12 : 1;
  if (L.bag) { // 고2: 책가방 (등 뒤 + 앞으로 보이는 어깨끈)
    bx(0, -50, -24 * wide, 32, 34, 14, L.bag);
    bx(0, -44, -31.5 * wide, 24, 14, 2, shade(L.bag, 0.18)); // 앞주머니
    bx(0, -67.5, -24 * wide, 14, 3, 6, shade(L.bag, -0.2)); // 손잡이
    for (const k of [-1, 1]) {
      push(); translate(k * 11 * wide, -58, 15.8); rotateZ(-k * 0.08); bx(0, 0, 0, 4.2, 26, 1.6, shade(L.bag, -0.12)); pop();
      bx(k * 11 * wide, -71, 4, 4.2, 2, 22, shade(L.bag, -0.12)); // 어깨 위로 넘어가는 끈
    }
  }
  if (L.blanket) { // 고3: 체크무늬 담요를 망토처럼 (어깨부터 등·옆을 감쌈)
    const [c1, c2] = L.blanket, n = 14;
    for (let i = 0; i < n; i++) {
      const a = PI - 2.25 + (i / (n - 1)) * 4.5; // 등·옆을 감싸고 앞쪽만 열려 있음
      const r = 25 * wide, flare = 1 + (i % 2) * 0.02;
      push(); translate(Math.sin(a) * r * flare, -48, Math.cos(a) * r * 0.8 - 1); rotateY(a);
      for (let j = 0; j < 4; j++) { push(); translate(0, -15 + j * 10, 0); rotateX(-0.06 * j); bx(0, 0, 0, 12.4, 10.2, 2.6, (i + j) % 2 ? c1 : c2); pop(); }
      if (i % 2 === 0) bx(0, 23, 0.6, 3, 5, 1.4, c2); // 술 장식
      pop();
    }
    // 어깨 위 + 앞에서 여민 두 자락 (가운데 매듭)
    part(LP.ball, 0, -68, -1, 25 * wide, 7, 18, c1);
    for (const k of [-1, 1]) { push(); translate(k * 9, -58, 17.4); rotateZ(k * 0.25); bx(0, 0, 0, 10, 18, 2.4, k > 0 ? c2 : c1); pop(); }
    part(LP.ball, 0, -63, 19, 4.4, 3.8, 3, shade(c1, -0.15));
  }
  if (L.crossbag) { // 스무 살: 크로스백 (어깨에서 옆구리로 대각선 끈)
    push(); translate(2, -52, 16.4); rotateZ(-0.72); bx(0, 0, 0, 2.6, 46, 1.2, shade(L.crossbag, -0.2)); pop();
    push(); translate(17, -35, 12); rotateY(-0.5);
    bx(0, 0, 0, 14, 11, 6, L.crossbag); bx(0, -3, 3.2, 14.4, 5, 0.8, shade(L.crossbag, -0.12)); part(LP.ball, 0, -0.5, 3.7, 1.4, 1.4, 0.8, "#d8c36a");
    pop();
  }
}
// 필승 머리띠 글씨 (빨간 글씨)
let _pilTex = null;
function pilseungTex() {
  if (_pilTex) return _pilTex;
  _pilTex = createGraphics(208, 60);
  _pilTex.pixelDensity(1);
  _pilTex.background("#ffffff");
  _pilTex.fill("#e02a3a"); _pilTex.noStroke();
  _pilTex.textAlign(CENTER, CENTER); _pilTex.textFont("Galmuri11"); _pilTex.textStyle(BOLD); _pilTex.textSize(44);
  _pilTex.text("필승", 104, 32);
  return _pilTex;
}

// ---------------------------------------------------------------
// 두상: 동물의 숲처럼 '둥근 원기둥' 모양 (위아래가 납작하고 옆이 살짝 각진 슈퍼타원체)
//   lon: 0 = 정면, ±π = 뒤통수 / lat: +π/2 = 정수리, −π/2 = 턱 밑
// ---------------------------------------------------------------
const HEAD = { a: 35, b: 33, bBot: 34, c: 34.5, eTop: 0.6, eBot: 0.74, e2: 0.98, taper: 0.07 }; // c·e2: 앞뒤로 살짝 동그랗게
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
// 위쪽은 납작한 원기둥, 아래는 볼살이 통통하게 둥근 턱 (앞으로 꽉 찬 턱 · 옆폭만 살짝 좁아짐)
function headW(lat) {
  const e = lat >= 0 ? HEAD.eTop : HEAD.eBot;
  return Math.pow(Math.max(0, Math.cos(lat)), e);
}
function headTX(lat) { return lat < 0 ? 1 - HEAD.taper * Math.pow(-Math.sin(lat), 1.6) : 1; }
function headPt(lon, lat) {
  const w = headW(lat);
  const e = lat >= 0 ? HEAD.eTop : HEAD.eBot;
  const by = lat >= 0 ? HEAD.b : HEAD.bBot;
  return [HEAD.a * w * headTX(lat) * spow(Math.sin(lon), HEAD.e2), -by * spow(Math.sin(lat), e), HEAD.c * w * spow(Math.cos(lon), HEAD.e2)];
}
// 바깥쪽 방향 (표면을 살짝 움직여 본 기울기로 계산)
function headNL(lon, lat) {
  const d = 0.004;
  const lat2 = constrain(lat, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
  const p0 = headPt(lon, lat2);
  const a1 = headPt(lon + d, lat2), a0 = headPt(lon - d, lat2);
  const b1 = headPt(lon, lat2 + d), b0 = headPt(lon, lat2 - d);
  const u = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]], v = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  let l = Math.hypot(n[0], n[1], n[2]);
  if (l < 1e-9) return [0, lat > 0 ? -1 : 1, 0];
  n = n.map((q) => q / l);
  if (n[0] * p0[0] + n[1] * p0[1] + n[2] * p0[2] < 0) n = n.map((q) => -q);
  return n;
}
function headLat(y) {
  return y <= 0 ? Math.asin(Math.min(1, Math.pow(-y / HEAD.b, 1 / HEAD.eTop))) : -Math.asin(Math.min(1, Math.pow(y / HEAD.bBot, 1 / HEAD.eBot)));
}
function headLon(x, lat) { return Math.asin(constrain(spow(x / (HEAD.a * Math.max(1e-4, headW(lat) * headTX(lat))), 1 / HEAD.e2), -1, 1)); }
function headFrontZ(x, y) { const lat = headLat(y); return headPt(headLon(x, lat), lat)[2]; }
const HeadGeo = {
  head: null, face: null,
  init() {
    if (this.head) return;
    const N = 72, M = 44;
    this.head = new p5.Geometry(1, 1, function () {
      for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
        const [x, y, z] = headPt(-Math.PI + (i / N) * Math.PI * 2, Math.PI / 2 - (j / M) * Math.PI);
        this.vertices.push(createVector(x, y, z));
      }
      const id = (i, j) => j * N + ((i % N) + N) % N;
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) this.faces.push([id(i, j), id(i + 1, j), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i, j + 1)]);
      this.computeNormals();
    });
    this.head.gid = "kidHead";
    // 얼굴 판: 앞에서 본 (x, y) 를 그대로 그림 좌표로 → 정면에서 찌그러짐 없이 붙음
    const U = 36, V = 36;
    this.face = new p5.Geometry(U, V, function () {
      for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
        const y = lerp(-32.4, 31.5, j / V);
        const lat = headLat(y), w = HEAD.a * headW(lat) * headTX(lat) * 0.985;
        const x = lerp(-1, 1, i / U) * w;
        const lon = headLon(x, lat);
        const z = headPt(lon, lat)[2];
        const n = headNL(lon, lat);
        this.vertices.push(createVector(x + n[0] * 0.35, y + n[1] * 0.35, z + n[2] * 0.35));
        this.vertexNormals.push(createVector(n[0], n[1], n[2])); // 머리와 같은 음영 → 경계선 안 보이게
        this.uvs.push((x + 35) / 70, (y + 33) / 66);
      }
      this.computeFaces();
    });
    this.face.gid = "kidFace";
  },
};

// ---------------------------------------------------------------
// 머리카락: '가발' 하나를 두상 위에 씌움
//   두상 표면에서 바깥으로 두께만큼 띄운 껍데기: 정수리 쪽은 도톰(볼륨), 아래 끝으로 갈수록 얇아져서 머리에 붙음
//   앞머리 끝은 살짝 떠 있고 뭉툭한 단면이 보임
// ---------------------------------------------------------------
const WIG = { cache: {} };
const DEG = Math.PI / 180;
const ssf = (e0, e1, x) => { const k = constrain((x - e0) / (e1 - e0), 0, 1); return k * k * (3 - 2 * k); };
// 경도마다 가발이 어디까지 내려오나: 높이 h (1 = 정수리, 0 = 눈 높이쯤, −1 = 턱)
const tri = (x) => 1 - Math.abs(((x % 2) + 2) % 2 - 1) * 2; // 삼각파 (−1~1)
function wigBottomH(style, lon) {
  const a = Math.abs(lon) / DEG, left = lon < 0;
  switch (style) {
    case "maknae": { // 끝이 살짝 뾰족한 갈래 앞머리 → 볼 옆으로 턱선까지 내려오는 단발
      const front = 0.37 + 0.03 * ssf(0, 44, a); // 가지런한 일자 앞머리 (양끝만 살짝 올라감)
      return a < 44 ? front : a < 62 ? lerp(front, -0.8, ssf(44, 62, a)) : lerp(-0.8, -0.7, ssf(90, 180, a));
    }
    case "bun": { // 가르마 타서 넘긴 이마 → 귀 윗부분 덮고 → 목덜미에서 올려 묶음
      const split = 0.07 * (1 - ssf(0, 4.5, Math.abs(lon / DEG + 5))); // 앞머리 가운데 살짝 갈라진 틈
      const front = 0.33 + 0.03 * ssf(0, 46, a) + split;
      return a < 46 ? front : a < 64 ? lerp(front, -0.42, ssf(46, 64, a)) : a < 100 ? -0.42 : lerp(-0.42, -0.52, ssf(100, 170, a));
    }
    case "longZip": { // 가운데 가르마 커튼 앞머리 → 얼굴 옆으로 (아래는 '긴 머리 커튼'이 이어받음)
      const front = 0.76 - 0.5 * ssf(0, 40, a);
      return a < 42 ? front : a < 62 ? lerp(front, -0.7, ssf(42, 62, a)) : -0.7;
    }
    default: { // 까까: 뭉툭한 일자 앞머리 (끝이 들쭉) → 귀 위 → 목덜미
      const front = 0.31 + 0.03 * ssf(0, 50, a); // 가지런한 일자 앞머리
      return a < 50 ? front : a < 74 ? lerp(front, -0.26, ssf(50, 74, a)) : lerp(-0.26, -0.56, ssf(95, 170, a));
    }
  }
}
// 가발 두께: 정수리 볼륨 → 아래 끝 (앞머리는 떠 있게, 옆·뒤는 붙게)
function wigThick(style, lon, lat, bottom) {
  const a = Math.abs(lon) / DEG;
  const up = ssf(bottom, bottom + 70 * DEG, lat);
  // 두께는 뚜뚜(단발) 기준으로 모두 같게: 앞머리 끝 3.4 · 옆/뒤 끝 1.1 · 정수리 5.6
  let edge = lerp(3.4, style === "bun" ? 2.6 : 1.1, ssf(30, 70, a)); // 와와는 옆·뒤까지 풍성하게
  if (style === "maknae" && a > 50) {
    // 단발: 볼 옆에서 둥글게 부풀었다가 끝은 안으로 말림
    const k = 1 - up;
    edge += 3.4 * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.62) - 1.6 * Math.pow(Math.max(0, k - 0.85) / 0.15, 2);
  }
  return lerp(edge, 5.6, up);
}
function wigGeom(style) {
  if (WIG.cache[style]) return WIG.cache[style];
  const N = 120, M = 30;
  const g = new p5.Geometry(1, 1, function () {
    const V = this.vertices, F = this.faces, NR = this.vertexNormals, UV = this.uvs;
    // 겉/안 껍데기. 결 그림을 위해 이음매 열을 하나 더 (i = 0 … N)
    for (const inner of [false, true])
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const lon = -Math.PI + (i / N) * Math.PI * 2;
          const bh = wigBottomH(style, lon);
          const b = headLat(-bh * HEAD.b);
          const lat = Math.min(Math.PI / 2 - 0.002, b + (Math.PI / 2 - b) * Math.pow(j / M, 0.85));
          const p = headPt(lon, lat), n = headNL(lon, lat);
          const t = inner ? 0.25 : wigThick(style, lon, lat, b);
          V.push(createVector(p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t));
          NR.push(inner ? createVector(-n[0], -n[1], -n[2]) : createVector(n[0], n[1], n[2]));
          UV.push(i / N * 3, j / M); // 결이 머리를 세 바퀴 반복
        }
    const W = N + 1;
    const id = (inner, i, j) => (inner ? (M + 1) * W : 0) + j * W + i;
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        F.push([id(0, i, j), id(0, i + 1, j), id(0, i + 1, j + 1)], [id(0, i, j), id(0, i + 1, j + 1), id(0, i, j + 1)]);
        F.push([id(1, i, j), id(1, i + 1, j + 1), id(1, i + 1, j)], [id(1, i, j), id(1, i, j + 1), id(1, i + 1, j + 1)]);
      }
    for (let i = 0; i < N; i++) F.push([id(0, i, 0), id(1, i + 1, 0), id(0, i + 1, 0)], [id(0, i, 0), id(1, i, 0), id(1, i + 1, 0)]); // 끝 단면
  });
  g.gid = "wig2-" + style;
  return (WIG.cache[style] = g);
}

// ---------------------------------------------------------------
// 머리카락 결 그림: 가는 가닥 선 + 정수리 쪽 윤기 띠 (머리색마다 한 장)
//   v = 0 이 머리끝(아래), v = 1 이 정수리
// ---------------------------------------------------------------
const HairTex = {
  cache: {},
  get(col) {
    if (this.cache[col]) return this.cache[col];
    const S = 256, img = createImage(S, S), g = img.drawingContext;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = col;
    g.fillRect(0, 0, S, S);
    // 가닥 (세로 결)
    for (let i = 0; i < 150; i++) {
      const x0 = rnd() * S, w = 0.8 + rnd() * 2.2, dk = rnd() < 0.6;
      g.strokeStyle = shade(col, dk ? -0.06 - rnd() * 0.06 : 0.03 + rnd() * 0.04);
      g.globalAlpha = 0.25 + rnd() * 0.3;
      g.lineWidth = w;
      g.beginPath();
      for (let y = 0; y <= S; y += 16) { const x = x0 + Math.sin(y * 0.02 + i) * 2; y ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1;
    // 윤기 띠 (정수리와 앞머리 사이, 가닥 따라 끊김)
    for (let x = 0; x < S; x += 2) {
      const yc = S * (0.42 + Math.sin(x * 0.07) * 0.03), h = 10 + rnd() * 10;
      const gr = g.createLinearGradient(0, yc - h, 0, yc + h);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${0.03 + rnd() * 0.04})`); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(x, yc - h, 2, h * 2);
    }
    // 머리끝 쪽은 살짝 진하게
    const gb = g.createLinearGradient(0, 0, 0, S * 0.18);
    gb.addColorStop(0, "rgba(0,0,0,0.16)"); gb.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gb; g.fillRect(0, 0, S, S * 0.18);
    img.setModified(true);
    return (this.cache[col] = img);
  },
};

// 관(튜브) 모양 머리: 길을 따라 굵기가 변하는 원기둥 (포니테일·똥머리 감은 결)
//   path(t) → [x,y,z], rad(t) → 굵기. 결 그림이 길 방향으로 붙음
function tubeGeom(key, path, rad, segs = 28, ring = 14, flat = 1) {
  WIG.cache[key] = WIG.cache[key] || (() => {
    const g = new p5.Geometry(1, 1, function () {
      const V = this.vertices, F = this.faces, UV = this.uvs;
      let prevN = [1, 0, 0];
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        const p = path(t), q = path(Math.min(1, t + 0.01)), q0 = path(Math.max(0, t - 0.01));
        let T = [q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]];
        const tl = Math.hypot(...T) || 1; T = T.map((v) => v / tl);
        // 기준 방향을 이전 것에 맞춰 비틀림 없이
        let Nn = [prevN[0], prevN[1], prevN[2]];
        const d = Nn[0] * T[0] + Nn[1] * T[1] + Nn[2] * T[2];
        Nn = [Nn[0] - d * T[0], Nn[1] - d * T[1], Nn[2] - d * T[2]];
        let nl = Math.hypot(...Nn);
        if (nl < 1e-4) { Nn = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const d2 = Nn[0] * T[0] + Nn[1] * T[1] + Nn[2] * T[2]; Nn = [Nn[0] - d2 * T[0], Nn[1] - d2 * T[1], Nn[2] - d2 * T[2]]; nl = Math.hypot(...Nn); }
        Nn = Nn.map((v) => v / nl);
        prevN = Nn;
        const B = [T[1] * Nn[2] - T[2] * Nn[1], T[2] * Nn[0] - T[0] * Nn[2], T[0] * Nn[1] - T[1] * Nn[0]];
        const r = rad(t);
        for (let i = 0; i <= ring; i++) {
          const a = (i / ring) * Math.PI * 2, ca = Math.cos(a) * r, sa = Math.sin(a) * r * flat;
          V.push(createVector(p[0] + Nn[0] * ca + B[0] * sa, p[1] + Nn[1] * ca + B[1] * sa, p[2] + Nn[2] * ca + B[2] * sa));
          UV.push((i / ring) * 2, 1 - t);
        }
      }
      const W = ring + 1;
      for (let k = 0; k < segs; k++) for (let i = 0; i < ring; i++) {
        const a = k * W + i, b = a + 1, c = a + W + 1, d = a + W;
        F.push([a, b, c], [a, c, d]);
      }
      this.computeNormals();
    });
    g.gid = key;
    return g;
  })();
  return WIG.cache[key];
}

// 긴 머리 커튼: 가발 아래에서 이어져 양옆(어깨 앞)과 등으로 곧게 떨어지는 머리
function curtainGeom() {
  const key = "curtain2";
  if (WIG.cache[key]) return WIG.cache[key];
  const N = 64, M = 22, A0 = 58 * DEG, A1 = (360 - 58) * DEG;
  const g = new p5.Geometry(1, 1, function () {
    const V = this.vertices, F = this.faces, UV = this.uvs;
    // 바깥 껍데기 / 안 껍데기 (두께가 있는 머리 다발)
    for (const inner of [false, true])
      for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
        const phi = lerp(A0, A1, i / N); // 58° (오른쪽 앞) → 뒤 → 302° (왼쪽 앞)
        const side = Math.abs(Math.cos(phi));
        const yEnd = lerp(66, 60, ssf(0.2, 0.9, Math.cos(phi) * Math.cos(phi))); // 끝도 가지런하게
        const y = lerp(-6, yEnd, j / M);
        const k = ssf(-6, 40, y);
        const rx = lerp(37.6, 31, k), rz = lerp(38, 29.5, k);
        const zOff = lerp(0, -7, k) * (1 - side);
        const nx = Math.sin(phi) / rx, nz = Math.cos(phi) / rz, nl = Math.hypot(nx, nz);
        // 두께: 위는 가발 속, 가운데가 제일 도톰, 끝으로 갈수록 얇아짐 + 앞쪽 끝 가장자리도 얇게
        const edgeI = Math.min(i, N - i) / N;
        const T = inner ? -0.4 : 4.6 * Math.sin(Math.min(1, (j / M) * 1.15 + 0.15) * Math.PI * 0.92) * ssf(0, 0.08, edgeI) + 0.6;
        V.push(createVector(rx * Math.sin(phi) + (nx / nl) * T, y, rz * Math.cos(phi) + zOff + (nz / nl) * T));
        UV.push((i / N) * 2.2, 1 - j / M);
      }
    const W = N + 1, O = (M + 1) * W;
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const a = j * W + i, b = a + 1, c = a + W + 1, d = a + W;
      F.push([a, b, c], [a, c, d]);
      F.push([O + a, O + c, O + b], [O + a, O + d, O + c]);
    }
    // 머리끝 단면 · 앞쪽 양 가장자리 단면
    for (let i = 0; i < N; i++) { const a = M * W + i; F.push([a, a + 1, O + a + 1], [a, O + a + 1, O + a]); }
    for (const i of [0, N]) for (let j = 0; j < M; j++) { const a = j * W + i, d = a + W; F.push([a, d, O + d], [a, O + d, O + a]); }
    this.computeNormals();
  });
  g.gid = key;
  return (WIG.cache[key] = g);
}

function drawKidHair(m, o, t) {
  const L = o._L || m.look;
  const H = L.hair;
  const c = [0, -2, 0, 40, 38, 36.5]; // 머리띠 등 얹을 때 쓰는 가발 바깥 크기
  const tex = HairTex.get(H);
  const skin = () => (KID_TINT ? fill(KID_TINT) : texture(tex)); // 변신 실루엣이면 하얗게
  const hair = (geom) => { push(); noStroke(); skin(); model(geom); pop(); };
  hair(wigGeom(L.style));
  switch (L.style) {
    case "maknae": { // 단발 + 머리핀
      push(); translate(-21, -21, headFrontZ(-21, -21) + 5.8); rotateZ(-0.5); rotateY(-0.45);
      bx(0, 0, 0, 12, 3, 2.4, L.acc); part(LP.ball, -6, 0, 0.8, 2.2, 2.2, 1.6, shade(L.acc, 0.25)); pop(); // 머리핀
      if (o.deco && o.deco.includes("ribbon")) {
        push(); translate(0, -40, 0);
        part(LP.gem, -12, 0, 0, 13, 9, 7, "#ff4f8b"); part(LP.gem, 12, 0, 0, 13, 9, 7, "#ff4f8b"); part(LP.ball, 0, 0, 3, 5, 5, 5, "#ff2d6f");
        pop();
      }
      break;
    }
    case "bun": { // 똥머리: 정수리 뒤쪽에 대각선으로 붙음 (머리 표면에서 바깥 방향으로)
      const lat = 62 * DEG, lon = Math.PI;
      const p0 = headPt(lon, lat), n = headNL(lon, lat), th = 5.2;
      push();
      translate(p0[0] + n[0] * th, p0[1] + n[1] * th, p0[2] + n[2] * th);
      rotateX(Math.atan2(-n[2], -n[1])); // 위쪽(−y)이 머리 표면 바깥 방향을 보게
      rotateZ(Math.sin(t * 2.2) * 0.04);
      push(); translate(0, -10, 0); scale(17, 14.5, 17); noStroke(); skin(); model(LP.ball); pop(); // 동그란 똥머리 (크게)
      push(); translate(0, 0, 0); rotateX(HALF_PI); scale(13, 13, 7); noStroke(); skin(); torus(1, 0.32, 24, 10); pop(); // 밑동을 감은 다발
      part(LP.cyl, 0, 2.4, 0, 10.2, 2.8, 10.2, L.acc); // 머리끈 (밑동에 살짝 보임)
      pop();
      break;
    }
    case "longZip": { // 긴 생머리: 가발 아래로 이어지는 커튼 머리 (어깨 앞 · 등까지)
      push();
      rotateX(Math.sin(t * 1.6) * 0.015);
      hair(curtainGeom());
      pop();
      break;
    }
    case "cap": { // 옆으로 높게 묶은 머리: 휘어진 꼬리 모양 + 곱창 머리끈
      push();
      translate(31, -17, -13);
      rotateZ(Math.sin(t * 3) * 0.1);
      rotateX(Math.sin(t * 2.2) * 0.06);
      hair(tubeGeom("sideTail2", (q) => [lerp(-4, 16, q) + Math.sin(q * Math.PI) * 9, lerp(-2, 44, q) - Math.sin(q * Math.PI) * 6, lerp(2, -10, q)],
        (q) => (q < 0.12 ? lerp(5.5, 7.5, q / 0.12) : 7.5 + 2.2 * Math.sin(((q - 0.12) / 0.88) * Math.PI * 0.55) - 9.5 * Math.pow(Math.max(0, q - 0.45) / 0.55, 1.6)) + 0.4, 30, 14));
      push(); translate(-3.5, -1, 1.5); rotateZ(-0.6); rotateX(HALF_PI); noStroke(); fill("#ff8fb3"); torus(6.4, 2.6, 16, 8); pop(); // 곱창 머리끈
      pop();
      break;
    }
  }
  if (o.deco && o.deco.includes("pin") && L.style !== "maknae") {
    push(); translate(20, -24, 24); rotateZ(0.5); bx(0, 0, 0, 13, 4, 3, "#ffd166"); pop();
  }
  if (L.headband) {
    for (let i = 0; i <= 12; i++) {
      const a = -1.45 + (i / 12) * 2.9;
      push(); translate(Math.sin(a) * c[3] * 1.01, c[1] - Math.cos(a) * c[4] * 1.01, c[2] + 9); rotateZ(a); bx(0, 0, 0, 7, 3.6, 9, L.headband); pop();
    }
    if (L.style === "maknae") { push(); translate(-20, -36, 14); part(LP.gem, -5, 0, 0, 6, 4, 3, L.headband); part(LP.gem, 5, 0, 0, 6, 4, 3, L.headband); pop(); }
  }
  if (L.glasses) {
    const gz = headFrontZ(11, 3) + 2;
    for (const k of [-1, 1]) { push(); translate(k * 11, 3, gz); noLights(); fill(KID_TINT || L.glasses); torus(7.5, 1.1, 18, 6); pop(); }
    bx(0, 2, gz + 0.5, 6, 1.4, 1.2, L.glasses);
    for (const k of [-1, 1]) bx(k * 27, 1, 22, 1.2, 1.4, 22, L.glasses); // 안경다리
  }
  if (L.earrings) for (const k of [-1, 1]) { part(LP.ball, k * 34.5, 12, 1, 2.2, 2.2, 2.2, L.earrings); part(LP.ball, k * 34.5, 17, 1, 1.6, 2.8, 1.6, L.earrings); }
  // ---- 학년 소품 (머리) ----
  const T = (col) => KID_TINT || col;
  if (L.bigBow) { // 고2 뚜뚜: 정수리 옆 커다란 리본
    push(); translate(15, -37, -2); rotateZ(0.35 + Math.sin(t * 2.4) * 0.05); rotateX(-0.2);
    part(LP.gem, -12, 0, 0, 15, 11, 7, L.bigBow); part(LP.gem, 12, 0, 0, 15, 11, 7, L.bigBow);
    part(LP.ball, 0, 0, 2, 5.5, 5.5, 5.5, shade(L.bigBow, -0.18));
    for (const k of [-1, 1]) { push(); translate(k * 4, 9, 0); rotateZ(k * 0.35); bx(0, 0, 0, 4, 14, 2, L.bigBow); pop(); }
    pop();
  }
  if (L.phones) { // 고2 언니들: 머리 위로 넘긴 헤드폰
    for (let i = 0; i <= 14; i++) {
      const a = -1.5 + (i / 14) * 3.0;
      push(); translate(Math.sin(a) * (c[3] + 2), c[1] - Math.cos(a) * (c[4] + 2), -2); rotateZ(a); bx(0, 0, 0, 7.5, 3.4, 7, L.phones); pop();
    }
    for (const k of [-1, 1]) {
      push(); translate(k * 40, 4, -1); rotateZ(HALF_PI);
      part(LP.cyl, 0, 0, 0, 10, 7, 10, L.phones);
      part(LP.cyl, 0, k * 3.8, 0, 7.5, 1.2, 7.5, shade(L.phones, L.phones === "#ffffff" ? -0.12 : 0.25));
      pop();
    }
  }
  if (L.pilseung) { // 고3 수험생: 이마(앞머리 위)에 하얀 필승 머리띠 + 옆에 묶은 매듭
    const by = -17, rr = 38.6, n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      push(); translate(Math.sin(a) * rr, by, Math.cos(a) * rr * 0.99); rotateY(a); bx(0, 0, 0, (TAU * rr) / n + 0.8, 5.6, 1.8, "#ffffff"); pop();
    }
    push(); translate(0, by, rr + 1.2); noStroke(); if (KID_TINT) fill(KID_TINT); else texture(pilseungTex()); plane(24, 6.4); pop();
    push(); translate(-rr * 0.72, by + 1, -rr * 0.7); rotateY(-0.8);
    part(LP.ball, 0, 0, 0, 3.6, 3.4, 3, "#ffffff");
    for (const k of [-1, 1]) { push(); translate(0, 7, k * 3); rotateX(k * 0.35 + Math.sin(t * 3 + k) * 0.12); bx(0, 0, 0, 2, 13, 4, "#ffffff"); pop(); }
    pop();
  }
  if (L.sunnies) { // 스무 살: 머리 위에 올린 선글라스
    push(); translate(0, -31, 23); rotateX(-0.55);
    for (const k of [-1, 1]) { part(LP.ball, k * 11, 0, 0, 8.5, 6.2, 2.2, L.sunnies); part(LP.ball, k * 11 - 2.5, -2, 1.4, 2.4, 1.2, 0.6, "#ffffff"); }
    bx(0, -1.5, 0, 6, 1.6, 1.6, L.sunnies);
    pop();
  }
  if (o.deco && o.deco.includes("catband")) { // 매점 꾸미기: 고양이 머리띠
    for (let i = 0; i <= 10; i++) {
      const a = -1.3 + (i / 10) * 2.6;
      push(); translate(Math.sin(a) * (c[3] + 0.5), c[1] - Math.cos(a) * (c[4] + 0.5), 6); rotateZ(a); bx(0, 0, 0, 7, 3, 5, "#2b2b38"); pop();
    }
    for (const k of [-1, 1]) {
      push(); translate(k * 20, -38, 6); rotateZ(k * 0.45);
      part(LP.coneUp, 0, -6, 0, 9, 14, 4, "#2b2b38"); part(LP.coneUp, 0, -5, 1.8, 5, 9, 2, "#ff9fbc");
      pop();
    }
  }
  if (o.party) {
    push(); translate(10, -48, 0); rotateZ(0.25);
    part(LP.coneUp, 0, 0, 0, 13, 26, 13, "#ff6b9a");
    for (let i = 0; i < 3; i++) part(LP.ball, 0, -6 - i * 7, 0, 13 - i * 4 + 0.4, 1.4, 13 - i * 4 + 0.4, "#ffffff");
    part(LP.ball, 0, -26, 0, 4, 4, 4, "#ffd166"); pop();
  }
  if (o.crown) {
    push(); translate(0, -46, 0);
    for (let i = 0; i < 5; i++) { push(); rotateY((i / 5) * TAU); part(LP.coneUp, 0, -6, 13, 4, 10, 4, "#ffd166"); part(LP.ball, 0, -16, 13, 2, 2, 2, "#ff4f8b"); pop(); }
    part(LP.cyl, 0, 0, 0, 15, 6, 15, "#ffd166");
    pop();
  }
}

// ---------------------------------------------------------------
// 얼굴: 눈·눈썹·코·입·볼터치·앞머리 선을 '그림'으로 그려서 머리 앞쪽 곡면에 붙임
//   (표정·깜빡임·볼 빨개짐마다 그림을 하나씩 만들어 두고 다시 씀)
// ---------------------------------------------------------------
const FaceTex = {
  R: 384,
  cache: new Map(),
  get(m, L, mood, blink, blush) {
    const key = [m.id, L.style, L.skin, L.hair, mood, blink ? 1 : 0, blush, L.tired ? 1 : 0].join("|");
    let img = this.cache.get(key);
    if (img) { this.cache.delete(key); this.cache.set(key, img); return img; } // 최근 사용 순서
    img = createImage(this.R, this.R);
    this._paint(img.drawingContext, m, L, mood, blink, blush);
    img.setModified(true);
    this.cache.set(key, img);
    if (this.cache.size > 60) {
      const [k0, old] = this.cache.entries().next().value;
      this.cache.delete(k0);
      try { const tex = _renderer.textures.get(old); if (tex) { _renderer.GL.deleteTexture(tex.glTex); _renderer.textures.delete(old); } } catch (e) {}
    }
    return img;
  },
  // 머리 모델 좌표 (x: 좌우, y: 아래가 +) → 그림 좌표
  P(x, y) {
    return [((x + 35) / 70) * this.R, ((y + 33) / 66) * this.R];
  },
  // (x, y) 자리에 원점을 두고, 모델 단위로 그릴 수 있게 비율 맞추기
  at(g, x, y, fn) {
    const [px, py] = this.P(x, y);
    const R = this.R;
    const kx = R / 70, ky = R / 66;
    g.save(); g.translate(px, py); g.scale(kx, ky); fn(); g.restore();
  },
  _paint(g, m, L, mood, blink, blush) {
    const R = this.R, unni = m.role === "unni";
    const pk = mood.endsWith("-p"); // 뽀뽀 중: 입은 입체 입술로
    if (pk) mood = mood.slice(0, -2);
    g.fillStyle = L.skin;
    g.fillRect(0, 0, R, R);
    const ell = (x, y, rx, ry, col, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fillStyle = col; g.fill(); };
    const line = (pts, w, col) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineWidth = w; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
    const curve = (x0, y0, cx, cy, x1, y1, w, col) => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.lineWidth = w; g.strokeStyle = col; g.lineCap = "round"; g.stroke(); };
    const ink = "#2a1d1a";

    // ---------- 볼터치 (부드럽게 번진 분홍) ----------
    const puff = mood === "pout" ? 1.35 : 1;
    for (const s of [-1, 1]) {
      this.at(g, s * 20, 10.5, () => {
        const rx = (6.5 + blush * 2.5) * puff, ry = (3.6 + blush * 1.6) * puff;
        g.save(); g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        const a = unni ? 0.45 : 0.6;
        gr.addColorStop(0, `rgba(255,120,150,${Math.min(0.95, a + blush * 0.35)})`);
        gr.addColorStop(0.6, `rgba(255,140,165,${(a + blush * 0.3) * 0.55})`);
        gr.addColorStop(1, "rgba(255,150,170,0)");
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
        g.restore();
        if (blush > 0.6) for (let j = 0; j < 3; j++) line([[-3 + j * 3, -1.6], [-4.4 + j * 3, 1.6]], 0.7, "rgba(255,70,120,.9)");
      });
    }
    // ---------- 다크서클 (고3 수험생) ----------
    if (L.tired) for (const s of [-1, 1]) this.at(g, s * 11, 8.2, () => {
      g.save(); g.scale(1, 0.42);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 6.2);
      gr.addColorStop(0, "rgba(120,90,140,.42)"); gr.addColorStop(1, "rgba(120,90,140,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 6.2, 0, TAU); g.fill();
      g.restore();
      curve(-4, 0.4, 0, 2.2, 4, 0.4, 0.6, "rgba(110,80,120,.55)");
    });
    // ---------- 반창고 (빠빠) ----------
    if (L.style === "longZip") this.at(g, -19, 11, () => {
      g.save(); g.rotate(-0.4);
      g.fillStyle = "#f1c38a"; g.beginPath(); g.roundRect ? g.roundRect(-5.5, -2, 11, 4, 1.6) : g.rect(-5.5, -2, 11, 4); g.fill();
      g.fillStyle = "#e3ad6e"; g.fillRect(-1.8, -1.6, 3.6, 3.2);
      g.fillStyle = "#c98f52"; for (const k of [-3.8, 3.2]) for (const q of [-0.8, 0.8]) g.fillRect(k, q - 0.3, 0.6, 0.6);
      g.restore();
    });

    // ---------- 눈 ----------
    for (const s of [-1, 1]) {
      const ex = s * 11;
      this.at(g, ex, 3, () => {
        if (mood === "happy") { // ^ ^
          line([[-4.6, 1.6], [0, -2.4], [4.6, 1.6]], 1.7, ink);
        } else if (mood === "sleepy" || (blink && mood !== "shock")) { // 감은 눈
          curve(-4.6, 0.4, 0, mood === "sleepy" ? 2.8 : 2.2, 4.6, 0.4, 1.5, ink);
          if (!unni) line([[s * 4.6, 0.4], [s * 6, -0.6]], 1, ink);
        } else if (mood === "cry") { // > < + 눈물
          line([[-4, -2], [3, 0.5], [-4, 3]].map(([a, b]) => [a * s, b]), 1.5, ink);
          g.fillStyle = "rgba(120,190,255,.85)"; g.fillRect(-1.6, 3, 3.2, 12);
        } else if (mood === "shock") { // 작아진 눈동자
          ell(0, 0, 4.6, 5.6, "#ffffff"); g.lineWidth = 0.8; g.strokeStyle = ink; g.stroke();
          ell(0, 0.6, 2, 2.4, ink);
        } else if (unni) { // 언니: 위가 살짝 덮인 시크한 눈 + 굵은 아이라인
          const lid = mood === "annoyed" ? -0.4 : -2.3;
          g.save();
          g.beginPath(); g.ellipse(0, 0.8, 4.9, 5.4, 0, 0, TAU); g.clip();
          ell(0, 0.8, 4.9, 5.4, "#1d1412");
          ell(0, 2.4, 3, 3, "#5a3426");
          ell(-s * 1.6, 0.2, 1.35, 1.35, "#ffffff");
          ell(s * 1.5, 3.6, 0.7, 0.7, "#ffffff");
          g.fillStyle = L.skin; g.fillRect(-7, -8, 14, 8 + lid); // 위 눈꺼풀
          g.restore();
          line([[-5.6, lid + 0.2], [5.2, lid + 0.2], [s * 7.2, lid - 1.5]].map(([a, b], i) => i < 2 ? [a * s, b] : [a, b]), 1.4, ink);
        } else { // 막내: 반짝이는 큰 눈 + 속눈썹
          ell(0, 0, 4.6, 6.2, "#1d1412");
          ell(0, 2.2, 3.2, 3.4, "#6b3f2a");
          ell(-s * 1.4, -2.2, 1.7, 1.7, "#ffffff");
          ell(s * 1.6, 2.8, 0.85, 0.85, "#ffffff");
          line([[s * 3.6, -4.6], [s * 6.2, -6]], 1, ink);
          line([[s * 4.6, -2.6], [s * 6.8, -3.2]], 0.9, ink);
        }
      });
      // 눈썹
      this.at(g, s * 11, unni ? -8 : -9.5, () => {
        const ang = mood === "annoyed" ? 0.38 : mood === "pout" || mood === "cry" ? -0.32 : mood === "shock" ? -0.15 : unni ? 0.06 : -0.1;
        g.save(); g.rotate(s * ang);
        if (unni) { g.lineWidth = 1.8; line([[-5, 0], [5, -0.4]].map(([a, b]) => [a * s, b]), 1.8, shade(L.hair, -0.15)); }
        else curve(-4.2, 0.6, 0, -1.2, 4.2, 0.6, 1.1, shade(L.hair, -0.1));
        g.restore();
      });
    }
    // ---------- 코 ----------
    this.at(g, 0, 8.6, () => ell(0, 0, 1.5, 1, shade(L.skin, -0.16)));
    // ---------- 입 ----------
    if (!pk) this.at(g, 0, 15, () => {
      if (mood === "happy") {
        g.beginPath(); g.moveTo(-4.4, -1.2); g.quadraticCurveTo(0, 6.5, 4.4, -1.2); g.closePath(); g.fillStyle = "#b8394f"; g.fill();
        ell(0, 2.4, 2.3, 1.2, "#ff8fa3");
      } else if (mood === "shock") ell(0, 1, 2.4, 3.2, "#7a3b3b");
      else if (mood === "pout") ell(0, 1, 1.8, 1.4, "#c2445a");
      else if (mood === "annoyed") line([[-3.6, 1], [3.6, -0.6]], 1.2, "#7a3b3b");
      else if (mood === "cry") { g.beginPath(); g.ellipse(0, 1.2, 3.4, 2.4, 0, PI, TAU); g.fillStyle = "#8a3a4a"; g.fill(); }
      else if (mood === "sleepy") ell(0, 0.6, 1.4, 1.2, "#a5525c");
      else if (unni) line([[-3, 0], [3, 0]], 1.1, "#8a4a4a");
      else { curve(-3.4, -0.4, -1.7, 2, 0, -0.2, 1, "#8a4a4a"); curve(0, -0.2, 1.7, 2, 3.4, -0.4, 1, "#8a4a4a"); } // ω
    });

  },
};

function drawKidFace(m, o, t) {
  const L = o._L || m.look;
  const unni = m.role === "unni";
  const mood = o.mood || (unni ? "cool" : "");
  const seed = m.id.length * 0.37;
  const blink = (t * 0.7 + seed) % 4 < 0.12 || (t * 0.7 + seed + 0.3) % 9 < 0.1;
  const blush = Math.round(constrain(o.blush || 0, 0, 1) * 2) / 2;
  const img = FaceTex.get(m, L, o.pucker ? mood + "-p" : mood, blink, blush);
  push();
  noStroke();
  if (KID_TINT) fill(KID_TINT); else texture(img);
  model(HeadGeo.face);
  pop();
  const fz = (y) => headFrontZ(0, y); // 그 높이의 얼굴 앞면
  // 입체로 남는 것: 뽀뽀 입술 · 껌 풍선(와와) · 막대사탕(까까)
  if (o.pucker) part(LP.ball, 0, 15, fz(15) + 1 + (o.pucker > 1 ? 3 : 0), 4.2 * Math.min(1.6, o.pucker), 4.2 * Math.min(1.6, o.pucker), 4, "#ff5d8f");
  if (L.style === "bun" && !o.pucker && mood !== "shock" && mood !== "sleepy") {
    const gg = Math.pow(Math.max(0, Math.sin(t * 1.1)), 4);
    if (gg > 0.05) { part(LP.ball, 0, 15, fz(15) + 1.5 + gg * 8, 3 + gg * 10, 3 + gg * 10, 3 + gg * 10, L.acc); part(LP.ball, -2 - gg * 3, 12 - gg * 3, fz(15) + 2.5 + gg * 14, 1 + gg * 2, 1 + gg * 2, 1, "#ffffff"); }
  }
  if (L.style === "cap" && !o.pucker && mood !== "shock" && mood !== "sleepy") {
    push(); translate(5, 15, fz(15) + 0.5); rotateZ(-0.5 + Math.sin(t * 2) * 0.1); bx(0, 8, 0, 1.4, 14, 1.4, "#ffffff"); part(LP.ball, 0, 16, 0, 5, 5, 3, L.acc); part(LP.ball, -1.5, 14.5, 2.4, 1.4, 1.4, 0.8, "#ffffff"); pop();
  }
}

function drawTeacher(o = {}) {
  const t = o.t !== undefined ? o.t : millis() / 1000;
  push();
  rotateY(o.face || 0);
  for (const s of [-1, 1]) {
    bx(s * 12, -20, 0, 16, 40, 18, "#4a4a58");
    bx(s * 12, -2, 4, 18, 6, 24, "#2b2220");
  }
  bx(0, -68, 0, 50, 56, 32, "#a8835c"); // 갈색 조끼
  bx(0, -76, 16.5, 14, 30, 1, "#ffffff");
  bx(0, -72, 17.2, 4, 22, 1, "#3a5a9a"); // 넥타이
  for (const s of [-1, 1]) {
    const mode = s === 1 ? o.arm || "down" : "down";
    push();
    translate(s * 31, -90, 0);
    let rz = -s * 0.1, rx = 0;
    if (mode === "write") { rz = -s * 2.4 + Math.sin(t * 14) * 0.15; rx = 0.4; }
    if (mode === "throw") { rz = -s * (o.throwK !== undefined ? lerp(2.8, 0.6, o.throwK) : 2.8); rx = -0.6; }
    if (mode === "point") { rz = -s * 1.4; rx = -1.3; }
    rotateZ(rz);
    rotateX(rx);
    bx(0, 18, 0, 14, 36, 14, "#a8835c");
    part(LP.ball, 0, 40, 0, 8, 8, 8, "#f3cfb0");
    if (mode === "write" || mode === "throw") bx(0, 50, 0, 3, 10, 3, "#ffffff");
    pop();
  }
  push();
  translate(0, -128, 0);
  part(LP.head, 0, 0, 0, 30, 30, 28, "#f3cfb0");
  part(LP.head, 0, -8, -6, 32, 26, 28, "#7d7d86"); // 희끗한 머리
  bx(0, -26, 4, 30, 8, 26, "#f3cfb0"); // 넓은 이마
  for (const s of [-1, 1]) {
    push(); translate(s * 10, 2, 27); noLights(); fill("#2b2b38"); torus(6.5, 1.2, 16, 6); pop(); // 안경
    part(LP.gem, s * 10, 2, 27, 2.4, 2.8, 1.4, "#1d1412");
    push(); translate(s * 10, -8, 27); rotateZ(s * (o.angry ? 0.5 : 0.1)); bx(0, 0, 0, 11, 2.6, 2, "#4a4a52"); pop();
  }
  bx(0, 2, 28, 6, 1.4, 1, "#2b2b38");
  bx(0, 14, 28, o.angry ? 12 : 8, o.angry ? 4 : 1.8, 1.5, "#7a3b3b");
  pop();
  pop();
}

// 매점 이모: 뽀글 파마 + 위생모 + 앞치마 + 토시
function drawLunchLady(o = {}) {
  const t = o.t !== undefined ? o.t : millis() / 1000;
  const breath = Math.sin(t * 2);
  push();
  rotateZ(Math.sin(t * 0.7) * 0.02);
  // 다리·신발 (계산대에 가려지지만)
  for (const s of [-1, 1]) { part(LP.ball, s * 12, -18, 0, 9, 18, 9, "#4a4a58"); part(LP.ball, s * 12, -2, 4, 9, 5, 12, "#ffffff"); }
  push();
  translate(0, -60, 0); scale(1, 1 + breath * 0.012, 1); translate(0, 60, 0);
  part(LP.ball, 0, -60, 0, 29, 32, 20, "#ff9fb8"); // 몸
  bx(0, -54, 16, 40, 44, 6, "#ffffff"); // 앞치마
  for (const k of [-1, 1]) { push(); translate(k * 13, -84, 14); rotateZ(k * 0.25); bx(0, 0, 0, 4, 16, 4, "#ffffff"); pop(); } // 앞치마 끈
  bx(0, -42, 19.5, 22, 10, 1.4, "#ffd6e0"); // 주머니
  part(LP.ball, 8, -46, 20.6, 2, 6, 1, "#6ec8ff"); // 주머니 속 펜
  // 팔 (손 흔들기)
  for (const s of [-1, 1]) {
    const wave = o.wave && s === 1;
    push();
    translate(s * 27, -82, 0);
    part(LP.ball, 0, 0, 0, 9, 9, 9, "#ff9fb8");
    rotateZ(-s * (wave ? 2.3 : 0.2));
    rotateX(wave ? 0 : 0.5);
    part(LP.ball, 0, 10, 0, 7.5, 11, 7.5, "#ff9fb8");
    translate(0, 19, 0);
    rotateX(wave ? 0.2 : 0.9);
    rotateZ(wave ? Math.sin(t * 10) * 0.5 : 0);
    part(LP.ball, 0, 8, 0, 7, 10, 7, "#ffffff"); // 토시
    part(LP.ball, 0, 20, 0, 6.5, 7, 6, "#f6cfb0");
    pop();
  }
  pop();
  // 머리
  push();
  translate(0, -122, 0);
  rotateY((noise(9, t * 0.2) - 0.5) * 0.5);
  part(LP.head, 0, 0, 0, 30, 29, 28, "#f6cfb0");
  for (const s of [-1, 1]) part(LP.ball, s * 29, 4, 0, 4, 6, 3.5, "#ecbf9f");
  for (let i = 0; i < 16; i++) { // 뽀글 파마
    const a = (i / 16) * TAU;
    part(LP.ball, Math.cos(a) * 25, -8 + Math.sin(a * 3) * 3, Math.sin(a) * 21 - 7, 9, 9, 9, i % 2 ? "#5a3a2a" : "#6b4632");
  }
  part(LP.ball, 0, -22, -2, 26, 13, 24, "#ffffff"); // 위생모
  part(LP.cyl, 0, -14, -2, 27, 4, 25, "#ffd6e0");
  for (const s of [-1, 1]) {
    push(); translate(s * 9, 2, 26.5); rotateZ(s * 0.6); bx(-s * 2, 0, 0, 6, 2, 2, "#2a1d1a"); rotateZ(-s * 1.2); bx(s * 2, 0, 0, 6, 2, 2, "#2a1d1a"); pop();
    part(LP.ball, s * 16, 10, 23, 5, 3, 2, "#ff9db8");
    push(); translate(s * 9, -8, 27); rotateZ(-s * 0.15); bx(0, 0, 0, 8, 1.6, 1.5, "#5a3a2a"); pop();
  }
  part(LP.ball, 0, 7, 28, 2.2, 1.6, 1.4, "#e0a88a");
  part(LP.ball, 0, 14, 27, 5.5, 3, 1.5, "#c2445a");
  part(LP.ball, 0, 15.4, 27.6, 3, 1.4, 1, "#ff8fa3");
  pop();
  pop();
}

// 머리 위에 '나' 표시 (통통 튀는 화살표)
function drawMeMarker(y = -170) {
  const t = millis() / 1000;
  push();
  translate(0, y + Math.sin(t * 5) * 6, 0);
  rotateY(t * 2);
  part(LP.cone, 0, 0, 0, 10, 14, 10, "#ffd23f");
  pop();
}

// ---------------------------------------------------------------
// 얼굴 사진: 처음 그릴 때 한 번, 캐릭터 얼굴을 클로즈업으로 그려서 이미지로 저장
//   → 첫 화면 '너는 누구야?' 카드 · 위쪽 내 이름표에 씀
// ---------------------------------------------------------------
const Portraits = {
  url: {},
  done: false,
  BLANK: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  img(m, cls = "face") {
    return `<img class="${cls}" data-id="${m.id}" src="${this.url[m.id] || this.BLANK}" style="background:${m.locker}" alt="">`;
  },
  render() {
    const src = drawingContext.canvas;
    const out = document.createElement("canvas");
    out.width = out.height = 180;
    const g = out.getContext("2d");
    for (const m of CONFIG.members) {
      clear();
      noLights();
      setLights("day");
      const mn = Math.min(src.width, src.height);
      perspective(2 * Math.atan(Math.tan(0.25) * (src.height / mn)), width / height, 5, 5000); // 세로 화면도 얼굴 크기 같게
      camera(0, -107, 260, 0, -107, 0, 0, 1, 0);
      push();
      drawKid(m, { t: 1.0, look: 0, stage: 0, headRoll: 0 });
      pop();
      const side = mn * 0.52;
      g.clearRect(0, 0, 180, 180);
      g.drawImage(src, (src.width - side) / 2, (src.height - side) / 2 + side * 0.02, side, side, 0, 0, 180, 180);
      this.url[m.id] = out.toDataURL("image/png");
    }
    clear();
    noLights();
    this.done = true;
    document.querySelectorAll("img[data-id]").forEach((el) => { if (this.url[el.dataset.id]) el.src = this.url[el.dataset.id]; });
  },
};
