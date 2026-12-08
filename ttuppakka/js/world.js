// =====================================================================
// world.js — 장소: 교실(학교 허브), 매점, 옥상 + 매점 물건 / 게임 소품
//   교실 배치 (위에서 본 그림)
//          [ 칠판 ]   ← 앞 (z -380)
//   매점문  뚜뚜  와와     창문
//   사물함  빠빠  까까     창문
//   옥상문                  ← 뒤 (카메라 쪽)
// =====================================================================

const SCHOOL = {
  desks: { sujeong: [-185, -80], ttutu: [185, -80], ppappa: [-185, 210], kkakka: [185, 210] }, // 자리끼리 넉넉하게
  spot: {
    shop: [-395, -250],     // 앞문 → 매점
    roof: [-395, 300],      // 뒷문 → 옥상
    locker: [-380, 40],     // 사물함 앞
    board: [90, -250],      // 칠판 앞 (교탁 옆)
    window: [380, 40],      // 창가
  },
  lockerOrder: ["sujeong", "ttutu", "ppappa", "kkakka"],
};
function petSpot(id) {
  const [x, z] = SCHOOL.desks[id];
  return [x + (x < 0 ? -112 : 112), z + 12]; // 책상과 안 겹치게 옆으로 띄움
}

// 시간대: 낮 / 노을 / 밤
function dayPhase() {
  const h = new Date(Store.now()).getHours();
  if (h >= 7 && h < 17) return "day";
  if (h >= 17 && h < 19) return "dusk";
  return "night";
}
// 조명: 어떤 장면이든 첫 화면(낮)만큼 밝게 — 시간대·분위기는 '색'으로만 살짝 다르게
function setLights(mode = "day") {
  const L = {
    day:      [[160, 158, 165], [255, 246, 232], [95, 105, 135]],
    night:    [[150, 152, 178], [236, 238, 255], [110, 110, 150]],
    dusk:     [[166, 152, 150], [255, 226, 196], [110, 105, 140]],
    store:    [[164, 161, 164], [255, 248, 236], [95, 100, 125]],
    rain:     [[152, 158, 172], [236, 242, 252], [95, 105, 135]],
    together: [[170, 165, 156], [255, 244, 222], [105, 100, 120]],
    pink:     [[170, 156, 164], [255, 236, 244], [115, 110, 150]],
  }[mode] || null;
  const [a, d1, d2] = L || [[160, 158, 165], [255, 246, 232], [95, 105, 135]];
  ambientLight(...a);
  directionalLight(...d1, 0.55, 1, -0.5);
  directionalLight(...d2, -0.6, 0.2, 0.6);
}
function skyColor(phase) {
  return phase === "night" ? "#24305e" : phase === "dusk" ? "#ffb38a" : "#9ad7ff";
}

// ---------------------------------------------------------------
// 교실
// ---------------------------------------------------------------
let CLASS_GEOM = null;
function buildClassroom() {
  CLASS_GEOM = buildGeometry(() => {
    noStroke();
    // 나무 마루
    for (let i = -9; i < 9; i++) {
      fill(i % 2 ? "#d9a86c" : "#cf9c5f");
      push(); translate(i * 50 + 25, 6, 250); box(50, 12, 1300); pop();
    }
    fill("#cdbfa6"); push(); translate(-452, -14, 20); box(4, 28, 840); pop();
    // 벽
    fill("#f6efe2"); push(); translate(0, -170, -400); box(920, 340, 12); pop(); // 앞벽
    fill("#eef3ea"); push(); translate(-458, -170, 20); box(12, 340, 840); pop(); // 왼벽(복도 쪽)
    fill("#eef3ea"); push(); translate(458, -170, 20); box(12, 340, 840); pop(); // 오른벽(창문)
    fill("#cdbfa6"); push(); translate(0, -14, -393); box(900, 28, 4); pop(); // 걸레받이
    // 칠판
    fill("#7a5a3a"); push(); translate(0, -190, -392); box(560, 210, 6); pop();
    fill("#2f6b4f"); push(); translate(0, -190, -388); box(540, 190, 4); pop();
    fill("#7a5a3a"); push(); translate(0, -88, -380); box(560, 8, 24); pop(); // 분필 받침
    for (let i = 0; i < 5; i++) { fill(["#ffffff", "#ffe66d", "#ff8fab", "#9bf6ff", "#ffffff"][i]); push(); translate(-200 + i * 18, -95, -376); box(12, 4, 4); pop(); }
    // 시계
    push(); translate(0, -320, -393); rotateX(HALF_PI); fill("#ffffff"); cylinder(24, 4, 24, 1); pop();
    // 왼벽: 앞문 · 사물함 · 뒷문
    // 문틀
    for (const z of [-250, 300]) {
      fill("#8f6a46"); push(); translate(-452, -226, z); box(8, 12, 136); pop();
      for (const k of [-1, 1]) { push(); translate(-452, -110, z + k * 64); box(8, 232, 8); pop(); }
      fill("#3b3040"); push(); translate(-456, -110, z); box(2, 220, 120); pop(); // 문 너머 복도 그림자
    }
    for (let i = 0; i < 4; i++) {
      push(); translate(-446, -95, -60 + i * 66);
      fill("#d9d9df"); box(14, 150, 62);
      pop();
    }
    // 오른벽: 창문 3개
    for (const z of [-220, 40, 300]) {
      fill("#ffffff"); push(); translate(452, -185, z); box(6, 160, 200); pop();
    }
    // 뒤쪽 게시판
    fill("#c9a878"); push(); translate(-200, -200, -393); box(1, 1, 1); pop();
  });
}

function drawClassroom(o = {}) {
  if (!CLASS_GEOM) buildClassroom();
  const phase = o.phase || dayPhase();
  model(CLASS_GEOM);
  // 창밖 (하늘 + 나무)
  for (const z of [-220, 40, 300]) {
    push();
    translate(447, -185, z);
    noLights();
    fill(o.rain ? "#7d879e" : skyColor(phase));
    box(2, 146, 186);
    pop();
    // 창밖에 비 (뚜뚜 삐짐)
    if (o.rain) {
      const tt = millis() / 1000;
      for (let i = 0; i < 26; i++) {
        const k = (tt * 1.8 + i * 0.137) % 1;
        bx(452 + (i % 3) * 8, -255 + k * 140, z - 85 + ((i * 53) % 170), 1.4, 14, 1.4, "#cfe3ff");
      }
    }
    bx(445, -185, z, 3, 8, 190, "#ffffff");
    bx(445, -185, z, 3, 150, 8, "#ffffff");
    if (phase !== "night" && !o.rain) { push(); translate(470, -150, z + 30); fill("#5bbf6a"); part(LP.ball, 0, 0, 0, 40, 50, 40, "#5bbf6a"); pop(); }
    else { push(); translate(470, -230, z - 40); noLights(); fill("#fff6c9"); sphere(10, 8, 6); pop(); }
  }
  // 칠판 판서 (o.boardTex가 있으면 그걸로)
  if (o.boardTex) {
    push(); translate(0, -190, -385.5); noLights(); texture(o.boardTex); plane(536, 186); pop();
  } else drawBoardScribbles();
  // 교탁 (칠판 지우기 게임에서는 치움)
  if (!o.noDesk) { bx(-40, -50, -300, 120, 100, 60, "#b5835a"); bx(-40, -102, -300, 130, 6, 70, "#9c6c45"); }
  // 시계 바늘
  push();
  translate(0, -320, -389);
  const d = new Date(Store.now());
  push(); rotateZ(((d.getHours() % 12) / 12) * TAU + (d.getMinutes() / 60) * (TAU / 12)); bx(0, -8, 0, 3, 16, 2, "#2b2b38"); pop();
  push(); rotateZ((d.getMinutes() / 60) * TAU); bx(0, -12, 0, 2, 24, 2, "#2b2b38"); pop();
  pop();
  // 사물함 문 (주인 색) — o.openLocker = 열린 사물함 주인 id
  SCHOOL.lockerOrder.forEach((id, i) => {
    const m = memberById(id);
    push();
    translate(-438, -95, -60 + i * 66 - 29);
    const jig = o.hoverLocker && o.myId === id ? Math.sin(millis() / 60) * 0.06 : 0;
    rotateY(o.openLocker === id ? -1.6 * (o.lockerK ?? 1) : -jig);
    translate(0, 0, 29);
    bx(0, 0, 0, 3, 140, 56, m.locker);
    if (o.hoverLocker && o.myId === id) { push(); translate(3, 0, 0); emissiveMaterial(255, 230, 120); fill(255, 240, 160); box(1, 146, 62); emissiveMaterial(0, 0, 0); pop(); }
    // 안 읽은 영상 = 편지 봉투가 통풍구로 삐져나옴
    if (o.myId === id && o.unread && o.openLocker !== id) {
      for (let k = 0; k < Math.min(3, o.unread); k++) {
        push();
        translate(8, -46 + k * 4, -8 + k * 9);
        rotateZ(0.2 + Math.sin(millis() / 300 + k) * 0.08);
        bx(0, 0, 0, 10, 20, 28, isMaknae(id) ? "#ff9fbd" : "#fff1c1");
        push(); translate(5.5, 0, 0); rotateY(HALF_PI); drawHeart(5, "#ff4f8b"); pop();
        pop();
      }
      push(); translate(30, -100 + Math.sin(millis() / 250) * 6, 0); drawHeart(10, "#ff4f8b"); pop();
    }
    for (let k = 0; k < 4; k++) bx(2, -50 + k * 7, 0, 1, 2.5, 30, lerpColor(color(m.locker), color("#000"), 0.25));
    part(LP.ball, 3, 8, 18, 3, 3, 3, "#d8c36a");
    pop();
  });
  // 책상 + 의자
  for (const id of Object.keys(SCHOOL.desks)) {
    const [x, z] = SCHOOL.desks[id];
    drawDesk(x, z, memberById(id));
  }
  // 같이 있음: 천장 형광등이 켜짐 (벽 위쪽 띠 조명)
  if (o.lamps) {
    push();
    noLights();
    for (const x of [-220, 0, 220]) {
      fill(255, 246, 214);
      push(); translate(x, -392, -383); box(150, 10, 4); pop();
    }
    pop();
  }
  drawDoors(o);
}

function drawDesk(x, z, m) {
  push();
  translate(x, 0, z);
  // 책상: 물건을 많이 올릴 수 있게 넓게 (가로 124 · 세로 78)
  bx(0, -72, -4, 124, 6, 78, "#c99a6a");
  bx(0, -64, -4, 118, 10, 72, "#b5835a");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(sx * 56, -34, -4 + sz * 32, 5, 64, 5, "#8f8f99");
  // 의자 (뒤쪽)
  bx(0, -42, 52, 46, 5, 40, "#c99a6a");
  bx(0, -72, 72, 46, 40, 5, "#c99a6a");
  bx(0, -54, 72, 46, 3, 5.5, "#a37a4f");
  for (const sx of [-1, 1]) for (const sz of [32, 70]) bx(sx * 19, -20, sz, 4, 40, 4, "#8f8f99");
  // 의자 등받이에 붙은 이름표
  if (m) {
    const tex = nameTex(m);
    push();
    translate(0, -76, 74.8);
    if (tex) { noLights(); texture(tex); plane(40, 16); } else bx(0, 0, 0, 40, 16, 1, "#ffffff");
    pop();
  }
  // 책상 위 물건: 주인마다 다름
  if (m) {
    // (엎드려 자는 머리가 책상 가운데 앞쪽에 오니까, 물건은 칠판 쪽 가장자리에)
    // 주인 물건은 칠판 쪽 양 끝 모서리에 (가운데는 친구들이 두고 간 선물 자리)
    if (m.id === "sujeong") { push(); translate(-46, -78, -30); rotateY(0.3); bx(0, 0, 0, 22, 4, 24, "#ffb3cc"); pop(); part(LP.ball, 50, -82, -30, 6, 6, 6, "#ff6f9a"); }
    if (m.id === "ttutu") { bx(50, -77, -28, 12, 3, 20, "#2b2b38"); bx(-48, -80, -30, 20, 8, 14, "#e9e3d5"); }
    if (m.id === "ppappa") { bx(-46, -77, -28, 26, 3, 20, "#ffffff"); part(LP.ball, 50, -79, -30, 4, 2, 4, "#ffffff"); }
    if (m.id === "kkakka") { part(LP.ball, 50, -82, -30, 7, 7, 7, "#ffcf5a"); bx(-48, -77, -28, 18, 3, 14, "#7fd1b9"); }
  }
  pop();
}

function drawBoardScribbles() {
  push();
  translate(0, -190, -385.6);
  noLights();
  fill(255, 255, 255, 200);
  // 수식처럼 보이는 낙서 (글자 아님)
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
    const w = 18 + ((r * 7 + i * 13) % 22);
    push(); translate(-220 + i * 50 + (r % 2) * 10, -60 + r * 36, 0); rotateZ(((i + r) % 3 - 1) * 0.1); rect(-w / 2, -2, w, 3); pop();
  }
  push(); translate(170, 50, 0); fill(255, 200, 220, 220); circle(0, 0, 22); pop();
  pop();
}

// ---------------------------------------------------------------
// 매점
// ---------------------------------------------------------------
let SHOP_GEOM = null;
function buildShop() {
  randomSeed(7);
  const pastel = ["#ff6b6b", "#ffd166", "#6ec8ff", "#7ee08a", "#c3a6ff", "#ff9f6e", "#ff8fb3"];
  SHOP_GEOM = buildGeometry(() => {
    noStroke();
    const B = (x, y, z, w, h, d, c) => { fill(c); push(); translate(x, y, z); box(w, h, d); pop(); };
    const S = (x, y, z, sx, sy, sz, c, g = LP.ball) => { fill(c); push(); translate(x, y, z); scale(sx, sy, sz); model(g); pop(); };
    // 바닥 타일 + 벽 + 걸레받이
    for (let i = -7; i <= 7; i++) for (let j = -5; j <= 7; j++) B(i * 64, 6, j * 64, 63, 12, 63, (i + j) % 2 ? "#f6f1e6" : "#ffd9e3");
    B(0, -170, -400, 960, 340, 12, "#fff1d6");
    B(-470, -170, 0, 12, 340, 820, "#ffe7a8");
    B(470, -170, 0, 12, 340, 820, "#ffe7a8");
    B(0, -10, -393, 950, 20, 4, "#e8a87c");
    for (const x of [-463, 463]) B(x, -10, 0, 4, 20, 800, "#e8a87c");
    // 벽 줄무늬 띠
    B(0, -230, -393, 950, 10, 3, "#ff9fbd");
    // ---- 뒤 선반 (과자봉지 · 컵라면 · 음료 · 사탕병) ----
    for (let r = 0; r < 3; r++) {
      const y = -140 - r * 64;
      B(0, y + 8, -372, 660, 6, 42, "#c99a6a");
      B(0, y + 13, -352, 660, 6, 2, "#ffd23f"); // 가격표 띠
      for (let k = 0; k < 13; k++) {
        const x = -300 + k * 50, c = pastel[(k + r * 3) % pastel.length];
        if (r === 0) { // 과자봉지 (빵빵한 베개 모양)
          S(x, y - 12, -368, 18, 22, 7, c);
          B(x, y - 14, -361, 22, 6, 1, "#ffffff");
          S(x, y - 13, -360.4, 4, 4, 1, shade(c, -0.3));
        } else if (r === 1) { // 컵라면
          S(x, y - 14, -368, 11, 14, 11, "#ffffff", LP.cyl);
          S(x, y - 15, -368, 11.4, 5, 11.4, c, LP.cyl);
          S(x, y - 28.5, -368, 11.8, 1.5, 11.8, "#f4f4f4", LP.cyl);
        } else { // 음료병
          S(x - 8, y - 16, -368, 6, 16, 6, c, LP.cyl);
          S(x - 8, y - 34, -368, 3, 3, 3, "#ffffff", LP.cyl);
          S(x + 9, y - 14, -368, 7, 14, 7, shade(c, 0.4), LP.cyl);
          S(x + 9, y - 29, -368, 3.5, 2, 3.5, c, LP.cyl);
        }
      }
    }
    // 그림 메뉴판 (글씨 없이 그림 칸)
    B(-330, -300, -392, 170, 90, 4, "#2f6b4f");
    B(-330, -300, -394, 182, 102, 2, "#8f6a46");
    for (let i = 0; i < 6; i++) {
      const x = -390 + (i % 3) * 60, y = -320 + Math.floor(i / 3) * 40;
      S(x, y, -389, 12, 10, 2, pastel[i]);
      for (let d = 0; d < 3; d++) B(x + 20 + d * 5, y, -389.5, 3, 3, 1, "#ffffff");
    }
    // ---- 계산대 ----
    B(0, -52, -160, 520, 96, 70, "#ff9fb8");
    for (let i = -4; i <= 4; i++) B(i * 56, -52, -124.5, 4, 90, 1, "#ff86ad"); // 판넬 줄
    B(0, -103, -160, 540, 8, 82, "#c99a6a");
    B(0, -98, -118, 540, 3, 3, "#a37a4f");
    // 계산기(포스기)
    B(150, -118, -170, 56, 24, 40, "#4a4a58");
    B(150, -132, -183, 52, 6, 14, "#3a3a46");
    for (let i = 0; i < 12; i++) B(130 + (i % 4) * 13, -131, -168 + Math.floor(i / 4) * 9, 9, 2, 7, i === 11 ? "#ff6b6b" : "#e6e6ee");
    push(); translate(150, -160, -192); rotateX(-0.3); fill("#3a3a46"); box(44, 26, 4); translate(0, 0, 2.2); fill("#7ee08a"); box(36, 18, 1); pop();
    // 빵 진열장 (유리 상자 안에 빵)
    B(-150, -106, -165, 120, 4, 60, "#ffffff");
    for (let i = 0; i < 6; i++) {
      S(-190 + (i % 3) * 40, -115, -178 + Math.floor(i / 3) * 26, 14, 8, 10, i % 2 ? "#e0a85a" : "#c98a3c");
      for (let d = 0; d < 4; d++) S(-196 + (i % 3) * 40 + d * 4, -122, -180 + Math.floor(i / 3) * 26 + (d % 2) * 4, 2.5, 1.5, 2.5, "#f3d08a");
    }
    for (const x of [-210, -90]) B(x, -132, -165, 3, 52, 62, "#cfeffc");
    B(-150, -158, -165, 124, 3, 64, "#cfeffc");
    B(-150, -132, -134, 124, 52, 1, "#e6f7ff");
    // 떡볶이 냄비
    S(30, -116, -175, 26, 10, 26, "#3a3a46", LP.cyl);
    S(30, -126, -175, 25, 1, 25, "#e8463a", LP.cyl);
    for (let i = 0; i < 8; i++) { push(); translate(18 + (i % 4) * 8, -128, -183 + Math.floor(i / 4) * 12); rotateY(i); fill("#ff6f5e"); box(10, 3, 3.5); pop(); }
    // ---- 오른쪽: 냉장고 + 아이스크림 냉동고 ----
    B(390, -120, -250, 120, 240, 90, "#e9f4f8");
    B(390, -120, -204, 104, 210, 2, "#bfe6f5");
    B(336, -120, -203, 4, 60, 4, "#c9cfd6"); // 손잡이
    for (let r = 0; r < 5; r++) {
      B(390, -200 + r * 42 + 18, -230, 104, 3, 40, "#d6e2ea");
      for (let k = 0; k < 5; k++) S(352 + k * 19, -200 + r * 42, -228, 6.5, 14, 6.5, r % 2 ? "#ffe066" : ["#ffffff", "#ff9fbd", "#7ee08a"][k % 3], LP.cyl);
    }
    B(360, -40, 40, 140, 80, 80, "#ffffff"); // 냉동고
    B(360, -81, 40, 132, 2, 72, "#bfe6f5");
    for (let i = 0; i < 10; i++) { push(); translate(310 + (i % 5) * 25, -88, 22 + Math.floor(i / 5) * 30); rotateZ(0.3); fill(pastel[i % pastel.length]); box(10, 16, 6); fill("#e0b070"); translate(0, 10, 0); box(2, 8, 2); pop(); }
    // ---- 왼쪽: 먹고 가는 테이블 + 의자 + 분리수거함 ----
    for (const [tx, tz] of [[-300, 120], [-300, 300]]) {
      S(tx, -70, tz, 62, 5, 62, "#ffffff", LP.cyl);
      S(tx, -36, tz, 6, 34, 6, "#c9c3d8", LP.cyl);
      S(tx, -2, tz, 26, 2, 26, "#c9c3d8", LP.cyl);
      for (const a of [0, PI]) { S(tx + Math.cos(a) * 80, -40, tz + Math.sin(a) * 80, 18, 4, 18, "#ff9fbd", LP.cyl); S(tx + Math.cos(a) * 80, -20, tz + Math.sin(a) * 80, 3, 20, 3, "#c9c3d8", LP.cyl); }
    }
    for (let i = 0; i < 3; i++) { B(-420 + i * 34, -32, -300, 30, 64, 30, ["#6ec8ff", "#7ee08a", "#ffd166"][i]); B(-420 + i * 34, -64, -300, 32, 4, 32, shade(["#6ec8ff", "#7ee08a", "#ffd166"][i], -0.2)); }
    // 온수기 + 컵라면 피라미드 (계산대 옆)
    B(-310, -60, -230, 60, 120, 50, "#ffffff");
    B(-310, -90, -204, 40, 30, 2, "#e6e6ee");
    S(-300, -60, -202, 3, 3, 3, "#ff6b6b");
    for (let r = 0; r < 4; r++) for (let k = 0; k <= 3 - r; k++) {
      const x = -250 + k * 20 + r * 10, y = -125 - r * 22;
      S(x, y, -230, 9, 11, 9, "#ffffff", LP.cyl);
      S(x, y - 1, -230, 9.3, 4, 9.3, "#e63950", LP.cyl);
    }
  });
  randomSeed(millis());
}
function drawShop(o = {}) {
  if (!SHOP_GEOM) buildShop();
  model(SHOP_GEOM);
  // 간판 (매점 색 띠 + 컵라면·우유)
  bx(0, -320, -383, 360, 50, 4, "#ff7aa2");
  bx(0, -320, -385, 372, 62, 2, "#ffffff");
  push(); translate(-140, -305, -378); drawItem("ramen", 0.9); pop();
  push(); translate(140, -305, -378); drawItem("milk", 0.9); pop();
  for (let i = 0; i < 5; i++) part(LP.ball, -60 + i * 30, -320, -380, 6, 6, 3, ["#ffd166", "#ffffff", "#ffd166", "#ffffff", "#ffd166"][i]);
  // 매점 이모
  push(); translate(-38, 0, -232); scale(1.28); drawLunchLady({ wave: o.wave }); pop();
  // 떡볶이 김
  if (Math.random() < 0.15) FX.puff(30, -135, -175, 1);
}

// ---------------------------------------------------------------
// 옥상 (밤 · 눈 · 도시 불빛)
// ---------------------------------------------------------------
let ROOF_GEOM = null;
function buildRoof() {
  randomSeed(25);
  ROOF_GEOM = buildGeometry(() => {
    noStroke();
    fill("#7d8a87"); push(); translate(0, 10, 0); box(1400, 20, 1000); pop();
    fill("#4f8a72"); push(); translate(0, 0.5, 0); box(1100, 2, 760); pop(); // 초록 방수 바닥
    // 난간
    for (let x = -560; x <= 560; x += 40) { fill("#c9cfd6"); push(); translate(x, -50, -420); box(4, 100, 4); pop(); }
    fill("#c9cfd6"); push(); translate(0, -100, -420); box(1130, 6, 6); pop();
    for (let z = -420; z <= 360; z += 40) for (const x of [-560, 560]) { push(); translate(x, -50, z); box(4, 100, 4); pop(); }
    // 물탱크
    fill("#6ec8ff"); push(); translate(330, -120, -250); cylinder(90, 180, 24, 1); pop();
    fill("#4aa9e0"); push(); translate(330, -215, -250); cylinder(94, 12, 24, 1); pop();
    fill("#c9cfd6"); for (const s of [-1, 1]) { push(); translate(330 + s * 60, -15, -250); box(10, 30, 120); pop(); }
    // 도시
    for (let i = 0; i < 22; i++) {
      const w = random(90, 160), h = random(200, 600), x = -1500 + i * 140, z = random(-1400, -900);
      fill(random(["#3b3f6b", "#2f3360", "#46407a", "#36305e"]));
      push(); translate(x, -h / 2 + 120, z); box(w, h, 100); pop();
      for (let k = 0; k < 10; k++) {
        if (random() < 0.5) continue;
        fill(random(["#ffe66d", "#ffd6a5", "#fff3b0"]));
        push(); translate(x + random(-w / 2.6, w / 2.6), -random(0, h) + 120, z + 51); box(12, 14, 2); pop();
      }
    }
  });
  randomSeed(millis());
}
function drawRoof(o = {}) {
  if (!ROOF_GEOM) buildRoof();
  model(ROOF_GEOM);
  push(); translate(-500, -700, -1300); noLights(); fill("#fff6c9"); sphere(60, 16, 12); pop(); // 달
}

// ---------------------------------------------------------------
// 매점 물건 (3D)
// ---------------------------------------------------------------
function drawItem(id, s = 1) {
  push();
  scale(s);
  switch (id) {
    case "balloon":
      part(LP.ball, 0, -20, 0, 18, 17, 18, "#5fb6ff");
      part(LP.ball, 0, -3, 0, 4, 4, 4, "#3b8de0");
      part(LP.ball, -6, -27, 9, 5, 4, 3, "#d6eeff");
      break;
    case "cushion":
      part(LP.ball, 0, -6, 0, 24, 7, 22, "#ff7aa2");
      part(LP.ball, 0, -6, 22, 6, 5, 8, "#ff5d8f");
      break;
    case "ramen":
      part(LP.cyl, 0, -16, 0, 18, 32, 18, "#ffffff");
      part(LP.cyl, 0, -18, 0, 18.6, 10, 18.6, "#e63950");
      part(LP.cyl, 0, -33, 0, 19.5, 2, 19.5, "#f4f4f4");
      break;
    case "bread":
      part(LP.ball, 0, -12, 0, 22, 13, 18, "#e0a85a");
      for (let i = 0; i < 7; i++) part(LP.ball, -12 + ((i * 9) % 24), -22, -8 + ((i * 7) % 16), 4, 3, 4, "#f3d08a");
      break;
    case "milk":
      part(LP.ball, 0, -18, 0, 15, 20, 15, "#ffe066");
      part(LP.cyl, 0, -38, 0, 6, 8, 6, "#ffe066");
      part(LP.cyl, 0, -44, 0, 7, 4, 7, "#3fa34d");
      bx(0, -16, 14, 12, 8, 1, "#ffffff");
      break;
    case "tteok":
      part(LP.cyl, 0, -8, 0, 24, 16, 24, "#ff7b3a");
      for (let i = 0; i < 6; i++) { push(); translate(-12 + (i % 3) * 12, -18, -6 + Math.floor(i / 3) * 12); rotateY(i); bx(0, 0, 0, 16, 5, 5, "#e8463a"); pop(); }
      break;
    case "tissue":
      bx(0, -10, 0, 40, 20, 24, "#ffffff");
      bx(0, -10, 12.5, 30, 14, 1, "#6ec8ff");
      part(LP.ball, 0, -22, 0, 8, 6, 5, "#ffffff");
      break;
    case "shampoo":
      bx(0, -24, 0, 22, 48, 14, "#c3a6ff");
      part(LP.cyl, 0, -52, 0, 5, 10, 5, "#ffffff");
      bx(6, -58, 0, 14, 4, 4, "#ffffff");
      break;
    case "cream":
      push(); translate(0, -8, 0); rotateZ(HALF_PI); part(LP.cyl, 0, 0, 0, 7, 40, 7, "#a0e7e5"); pop();
      part(LP.cyl, 24, -8, 0, 4, 8, 4, "#ffffff");
      break;
    case "letter":
      bx(0, -16, 0, 40, 28, 3, "#ffd6e0");
      push(); translate(0, -22, 2); rotateZ(PI / 4); bx(0, 0, 0, 20, 20, 1, "#ffc2d1"); pop();
      push(); translate(0, -16, 3); drawHeart(6, "#ff4f8b"); pop();
      break;
    case "sticker":
      bx(0, -26, 0, 22, 52, 2, "#ffffff");
      for (let i = 0; i < 4; i++) bx(0, -44 + i * 12, 1.5, 18, 10, 1, ["#ffb3cc", "#bde0fe", "#fff3b0", "#caffbf"][i]);
      break;
    case "doll":
      part(LP.ball, 0, -14, 0, 14, 14, 12, "#c68b59");
      part(LP.ball, 0, -36, 0, 13, 12, 12, "#c68b59");
      for (const k of [-1, 1]) { part(LP.ball, k * 10, -46, 0, 5, 5, 4, "#c68b59"); part(LP.ball, k * 4, -37, 11, 1.6, 1.6, 1, "#2b2b38"); }
      part(LP.ball, 0, -32, 11, 4, 3, 2, "#f1d3b3");
      break;
    case "pin":
      bx(0, -6, 0, 34, 6, 6, "#ffd166");
      part(LP.ball, -14, -10, 0, 6, 6, 4, "#ff6f9a");
      break;
    case "ribbon":
      part(LP.gem, -10, -14, 0, 12, 9, 6, "#ff4f8b");
      part(LP.gem, 10, -14, 0, 12, 9, 6, "#ff4f8b");
      part(LP.ball, 0, -14, 3, 5, 5, 5, "#ff2d6f");
      break;
    // ---------- 밥 ----------
    case "kimbap": // 삼각김밥: 흰 밥 삼각형 + 아래 김
      push(); translate(0, -18, 0); rotateX(HALF_PI); part(LP.coneUp, 0, 0, 0, 22, 8, 22, "#ffffff"); pop();
      push(); translate(0, -18, 0); bx(0, 0, 0, 34, 30, 9, "#ffffff"); pop();
      bx(0, -10, 0, 26, 18, 9.6, "#25402f");
      bx(0, -22, 5, 16, 6, 0.6, "#ff4f6b"); // 포장 띠
      break;
    case "hotbar": // 핫바: 막대 + 길쭉한 어묵
      bx(0, -4, 0, 3, 14, 3, "#e9d6a8");
      push(); translate(0, -26, 0); part(LP.cyl, 0, 0, 0, 7, 34, 7, "#d9894a"); for (let i = 0; i < 4; i++) bx(0, -12 + i * 8, 6.6, 10, 1.4, 0.6, "#a8582a"); pop();
      break;
    case "pizzabread": // 피자빵: 동그란 빵 위에 토마토 소스 · 치즈 · 옥수수
      part(LP.ball, 0, -10, 0, 22, 10, 22, "#e0a85a");
      part(LP.cyl, 0, -17, 0, 18, 2, 18, "#e84a3a");
      for (let i = 0; i < 9; i++) part(LP.ball, Math.cos(i * 2.3) * 11, -19, Math.sin(i * 2.3) * 11, 4, 1.6, 4, i % 3 ? "#ffe066" : "#4caf50");
      break;
    case "sotteok": // 소떡소떡: 꼬치에 떡·소시지 번갈아
      bx(0, -28, 0, 2.4, 56, 2.4, "#e9d6a8");
      for (let i = 0; i < 4; i++) part(LP.cyl, 0, -14 - i * 11, 0, i % 2 ? 6 : 5.5, 9, i % 2 ? 6 : 5.5, i % 2 ? "#c9572e" : "#f3efe3");
      for (let i = 0; i < 4; i++) part(LP.ball, 0, -14 - i * 11, 5, 4, 3, 1.4, "#e8463a");
      break;
    case "dosirak": // 편의점 도시락: 칸 나뉜 통
      bx(0, -6, 0, 50, 12, 34, "#2b2b38");
      bx(-12, -12.4, -4, 22, 1, 22, "#ffffff"); // 밥
      bx(13, -12.4, -8, 20, 1, 14, "#e8463a"); // 제육
      bx(13, -12.4, 9, 20, 1, 12, "#7ec850"); // 나물
      bx(-12, -12.4, 12, 22, 1, 6, "#ffd166"); // 계란말이
      bx(0, -13, 0, 52, 0.6, 36, "rgba(255,255,255,0.25)");
      break;
    case "choco": // 초코우유: 갈색 우유팩
      bx(0, -18, 0, 20, 34, 16, "#7b4a2e");
      push(); translate(0, -38, 0); rotateZ(PI / 4); bx(0, 0, 0, 10, 10, 16, "#7b4a2e"); pop();
      bx(0, -18, 8.2, 14, 12, 0.6, "#ffffff");
      part(LP.ball, 0, -18, 8.8, 4, 4, 0.6, "#5a3220");
      break;
    case "jelly": // 지렁이 젤리: 봉지 + 알록달록 젤리
      bx(0, -16, 0, 30, 32, 6, "#fff3b0");
      for (let i = 0; i < 3; i++) { push(); translate(-7 + i * 7, -16, 3.4); rotateZ(Math.sin(i) * 0.6); bx(0, 0, 0, 4, 20, 1.4, ["#ff4f6b", "#ffd23f", "#4fc3f7"][i]); pop(); }
      break;
    case "icecream": // 막대 아이스크림
      bx(0, -6, 0, 4, 14, 2, "#e9d6a8");
      part(LP.ball, 0, -26, 0, 12, 18, 6, "#ffb3cc");
      part(LP.ball, 0, -36, 0, 11, 8, 6.4, "#7b4a2e"); // 초코 코팅
      break;
    // ---------- 청결 ----------
    case "blotting": // 기름종이 수첩
      bx(0, -3, 0, 30, 6, 20, "#ffd6e0"); bx(0, -6.4, 0, 26, 0.6, 16, "#ffffff");
      break;
    case "toothbrush": // 칫솔 + 치약
      push(); translate(-8, -4, 0); rotateZ(HALF_PI); bx(0, 0, 0, 5, 44, 5, "#6ec8ff"); bx(0, -22, 3, 4, 8, 6, "#ffffff"); pop();
      push(); translate(10, -5, 6); rotateZ(HALF_PI); part(LP.cyl, 0, 0, 0, 6, 34, 6, "#ffffff"); part(LP.cyl, 0, 18, 0, 3.5, 5, 3.5, "#e8463a"); pop();
      break;
    case "mist": // 섬유 향수: 분홍 스프레이 병
      part(LP.cyl, 0, -18, 0, 11, 36, 11, "#ffb3cc");
      part(LP.cyl, 0, -38, 0, 5, 5, 5, "#ffffff");
      bx(3, -42, 0, 8, 4, 4, "#ffffff");
      bx(0, -18, 11, 12, 10, 0.6, "#ffffff");
      break;
    case "lipbalm": // 립밤
      part(LP.cyl, 0, -12, 0, 6, 24, 6, "#ff6f9a");
      part(LP.cyl, 0, -26, 0, 6.2, 6, 6.2, "#ffffff");
      break;
    // ---------- 마음 ----------
    case "flower": // 꽃 한 송이 (포장지)
      bx(0, -22, 0, 2.4, 40, 2.4, "#3f9a4a");
      push(); translate(5, -24, 0); rotateZ(-0.6); part(LP.ball, 0, 0, 0, 6, 3, 2, "#5cbf6a"); pop();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; part(LP.ball, Math.cos(a) * 6, -46 + Math.sin(a) * 6, 0, 6, 6, 4, "#ff7aa2"); }
      part(LP.ball, 0, -46, 2, 4, 4, 3, "#ffd166");
      push(); translate(0, -12, 0); part(LP.coneUp, 0, -10, 0, 12, 22, 8, "#fff1d6"); pop();
      break;
    case "polaroid": // 폴라로이드 사진
      bx(0, -20, 0, 30, 36, 2, "#ffffff");
      bx(0, -24, 1.2, 24, 22, 0.6, "#bde0fe");
      part(LP.ball, -4, -26, 1.6, 4, 4, 0.4, "#ffd6a5"); part(LP.ball, 5, -25, 1.6, 4, 4, 0.4, "#ffd6a5");
      break;
    case "keyring": // 커플 키링: 고리 + 하트 두 개
      push(); translate(0, -34, 0); noStroke(); fill("#c9c9d6"); torus(6, 1.4, 16, 6); pop();
      push(); translate(-6, -18, 0); drawHeart(7, "#ff4f8b"); pop();
      push(); translate(6, -16, 2); drawHeart(7, "#6ec8ff"); pop();
      break;
    case "bracelet": // 우정 팔찌: 알록달록 구슬
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; part(LP.ball, Math.cos(a) * 14, -4, Math.sin(a) * 14, 3.6, 3.6, 3.6, ["#ff7aa2", "#ffd166", "#6ec8ff", "#b8f2a8"][i % 4]); }
      part(LP.ball, 14, -4, 0, 5, 5, 5, "#ffffff");
      break;
    // ---------- 꾸미기 ----------
    case "catband": // 고양이 머리띠
      push(); translate(0, -14, 0); rotateZ(PI); noStroke(); fill("#2b2b38"); torus(16, 1.8, 16, 6); pop();
      for (const k of [-1, 1]) { part(LP.coneUp, k * 9, -30, 0, 7, 12, 4, "#2b2b38"); part(LP.coneUp, k * 9, -29, 1.6, 4, 8, 2, "#ff9fbc"); }
      break;
    case "cake":
      part(LP.cyl, 0, -18, 0, 40, 36, 40, "#fff1f3");
      part(LP.cyl, 0, -38, 0, 41, 6, 41, "#ff8fab");
      for (let i = 0; i < 8; i++) { push(); rotateY((i / 8) * TAU); part(LP.ball, 0, -44, 32, 5, 5, 5, "#ff4f8b"); pop(); }
      for (let i = 0; i < 3; i++) { bx(-12 + i * 12, -54, 0, 3, 16, 3, ["#6ec8ff", "#ffd166", "#7ee08a"][i]); part(LP.ball, -12 + i * 12, -64, 0, 2.5, 4, 2.5, "#ffb703"); }
      break;
  }
  pop();
}

// ---------------------------------------------------------------
// 게임 소품
// ---------------------------------------------------------------
// 모기 / 벌: 몸통·머리·날개·다리가 전부 한 몸으로 붙어 있게 (+z가 앞)
function drawMosquito(t, s = 1, bee = false) {
  push();
  scale(s);
  const flap = Math.sin(t * 90);
  const wing = (k, len, wid, attachY, attachZ) => {
    push();
    translate(k * 2.5, attachY, attachZ);
    rotateY(k * 0.55); // 뒤로 젖힌 날개
    rotateZ(-k * (0.25 + flap * 0.55)); // 파닥
    translate(k * len * 0.5, 0, 0);
    rotateX(HALF_PI);
    noLights();
    fill(215, 235, 255, 170);
    ellipse(0, 0, len, wid, 14);
    pop();
  };
  if (bee) {
    part(LP.ball, 0, 0, -3, 12, 11, 15, "#ffd23f"); // 통통한 몸
    for (const [z, r] of [[-10, 9.6], [-3, 11.4], [4, 10.6]]) { push(); translate(0, 0, z); rotateX(HALF_PI); part(LP.cyl, 0, 0, 0, r + 0.6, 3, r * 0.92 + 0.6, "#2b2b38"); pop(); }
    part(LP.ball, 0, -2, 12, 7.5, 7, 6.5, "#2b2b38"); // 머리
    for (const k of [-1, 1]) part(LP.ball, k * 3.5, -4, 17, 1.6, 1.6, 1.2, "#ffffff");
    push(); translate(0, 0, -19); rotateX(-HALF_PI); part(LP.coneUp, 0, -4, 0, 2.2, 6, 2.2, "#2b2b38"); pop(); // 침
    for (const k of [-1, 1]) { wing(k, 22, 13, -9, 2); wing(k, 15, 9, -8, -4); }
    for (const k of [-1, 1]) for (const z of [-4, 1, 6]) { push(); translate(k * 6, 7, z); rotateZ(k * 0.7); bx(0, 5, 0, 1.4, 10, 1.4, "#2b2b38"); pop(); }
  } else {
    part(LP.ball, 0, 0, 0, 5.5, 5, 6.5, "#4a4a55"); // 가슴
    push(); translate(0, 1.5, -11); rotateX(0.22); part(LP.ball, 0, 0, 0, 3.2, 3, 10, "#5c5c6a"); pop(); // 길쭉한 배
    for (let i = 0; i < 4; i++) { push(); translate(0, 1.5 + i * 0.5, -5 - i * 4); rotateX(HALF_PI + 0.22); part(LP.cyl, 0, 0, 0, 3.2 - i * 0.35, 0.8, 3 - i * 0.35, "#c9c9d6"); pop(); } // 흰 줄무늬
    part(LP.ball, 0, -1, 7.5, 3.6, 3.4, 3.4, "#3a3a44"); // 머리
    for (const k of [-1, 1]) part(LP.ball, k * 2.2, -2, 9.6, 1.4, 1.4, 1.2, "#ff5b4f"); // 빨간 눈
    bx(0, 0.5, 17, 0.9, 0.9, 13, "#2b2b38"); // 침 (머리에서 바로 이어짐)
    for (const k of [-1, 1]) wing(k, 20, 7, -4.5, 0);
    // 다리 6개: 가슴 아래에서 뻗어 나가서 꺾임
    for (const k of [-1, 1]) for (const z of [-3, 0, 3]) {
      push();
      translate(k * 2.5, 4, z);
      rotateY(z * 0.12 * k);
      rotateZ(k * 1.0);
      bx(0, 6, 0, 0.9, 12, 0.9, "#2b2b38");
      translate(0, 12, 0);
      rotateZ(-k * 1.3);
      bx(0, 6, 0, 0.8, 12, 0.8, "#2b2b38");
      pop();
    }
  }
  pop();
}

function drawChalk(len = 26) {
  bx(0, 0, 0, 6, 6, len, "#ffffff");
}

function drawEraser() {
  bx(0, 0, 0, 70, 26, 24, "#ff6f9a");
  bx(0, 12, 0, 72, 8, 26, "#3b3b4f");
}

function drawCupRamen(steam, lidOpen = 1) {
  part(LP.cyl, 0, -50, 0, 60, 100, 60, "#ffffff");
  part(LP.cyl, 0, -55, 0, 61, 34, 61, "#e63950");
  part(LP.cyl, 0, -101, 0, 58, 4, 58, "#f1c27d"); // 국물
  for (let i = 0; i < 10; i++) { push(); translate(-35 + (i % 5) * 18, -104, -15 + Math.floor(i / 5) * 24); rotateY(i); bx(0, 0, 0, 30, 3, 3, "#ffe08a"); pop(); }
  part(LP.ball, 12, -106, 8, 8, 2, 8, "#ff6b6b");
  part(LP.ball, -18, -106, 14, 6, 2, 6, "#7ee08a");
  // 젓가락
  for (const k of [-1, 1]) { push(); translate(40 + k * 6, -130, 10); rotateZ(-0.5); bx(0, 0, 0, 4, 120, 4, "#d9a86c"); pop(); }
}

// ---------------------------------------------------------------
// 의자 이름표 텍스처 (폰트가 로드된 뒤에 그림)
// ---------------------------------------------------------------
const NAME_TEX = {};
let _fontReady = false;
if (document.fonts) document.fonts.load("40px Galmuri11").then(() => { _fontReady = true; for (const k in NAME_TEX) delete NAME_TEX[k]; });
function nameTex(m) {
  const me = Store.me && Store.me.id === m.id;
  const key = m.id + (me ? "*" : "") + (_fontReady ? "f" : "");
  if (NAME_TEX[key]) return NAME_TEX[key];
  if (typeof createGraphics !== "function") return null;
  const g = createGraphics(200, 80);
  g.pixelDensity(2);
  g.noStroke();
  g.fill("#2b2b38");
  g.rect(0, 0, 200, 80, 18);
  g.fill("#ffffff");
  g.rect(5, 5, 190, 70, 14);
  g.fill(m.locker);
  g.rect(5, 5, 26, 70, 14, 0, 0, 14);
  g.fill("#2b2b38");
  g.textFont(_fontReady ? "Galmuri11" : "sans-serif");
  g.textSize(44);
  g.textAlign(CENTER, CENTER);
  g.text((me ? "★" : "") + m.name, 114, 44);
  NAME_TEX[key] = g;
  return g;
}

// ---------------------------------------------------------------
// 교실 문 두 개: 앞문 = 매점 (컵라면·빵 간판, 따뜻한 불빛) / 뒷문 = 옥상 (계단 화살표·달)
//   o.hover : 'shop' | 'roof' → 문이 살짝 열리고 테두리가 반짝
//   o.raid  : 산타 레이드 중이면 옥상 문이 빨갛게 + 산타 모자
// ---------------------------------------------------------------
function drawDoors(o = {}) {
  const t = millis() / 1000;
  for (const [id, z] of [["shop", -250], ["roof", 300]]) {
    const hov = o.hover === id;
    const open = hov ? 36 + Math.sin(t * 6) * 4 : o.doorOpen && o.doorOpen[id] ? o.doorOpen[id] : 0;
    const col = id === "shop" ? "#e9a23b" : "#6ec8ff";
    // 문 너머 (매점 = 노란 불빛 / 옥상 = 밤하늘 계단)
    push();
    translate(-455, -110, z);
    noLights();
    fill(id === "shop" ? "#ffd98a" : "#26305e");
    box(1, 218, 118);
    pop();
    if (id === "roof") for (let k = 0; k < 5; k++) bx(-457, -12 - k * 22, z - 40 + k * 18, 2, 4, 30, "#8a93b8");
    // 미닫이 문 (열리면 옆으로 밀림)
    push();
    translate(-450, -110, z - open);
    bx(0, 0, 0, 5, 216, 116, col);
    bx(2.6, -40, 0, 1, 80, 76, id === "shop" ? "#fff1c1" : "#bfe6ff"); // 유리창
    bx(2.6, -40, 0, 1.2, 80, 4, col);
    part(LP.ball, 4, 14, 44, 4, 4, 4, "#c9c3d8");
    if (hov) { push(); translate(3.5, 0, 0); emissiveMaterial(255, 230, 120); fill(255, 240, 170); box(1, 224, 124); emissiveMaterial(0, 0, 0); pop(); }
    pop();
    // 문 위 그림 간판 (벽에 수직으로 튀어나온 걸개)
    push();
    translate(-398, -272 + (hov ? Math.sin(t * 8) * 4 : 0), z);
    bx(-40, -32, 0, 4, 10, 4, "#8f8f99"); bx(40, -32, 0, 4, 10, 4, "#8f8f99");
    bx(-30, -38, 0, 60, 3, 3, "#8f8f99");
    rotateZ(hov ? Math.sin(t * 8) * 0.05 : 0);
    bx(0, 0, 0, 96, 56, 6, id === "shop" ? "#ffd23f" : o.raid ? "#ff5b4f" : "#2f3a6b");
    if (id === "shop") {
      push(); translate(-22, 20, 7); drawItem("ramen", 0.75); pop();
      push(); translate(22, 14, 9); rotateY(0.4); drawItem("bread", 0.75); pop();
    } else {
      // 계단 + 위 화살표 + 달
      for (let k = 0; k < 3; k++) bx(-26 + k * 12, 14 - k * 9, 4, 12, 9 + k * 9, 4, "#ffffff");
      push(); translate(18, -2, 4); part(LP.coneUp, 0, -6, 0, 8, 10, 4, "#ffd23f"); bx(0, 6, 0, 5, 14, 4, "#ffd23f"); pop();
      push(); translate(34, -16, 4); noLights(); fill("#fff6c9"); circle(0, 0, 14); fill(o.raid ? "#ff5b4f" : "#2f3a6b"); circle(4, -2, 11); pop();
      if (o.raid) { push(); translate(30, -34, 0); rotateZ(0.4); part(LP.coneUp, 0, 0, 0, 16, 26, 16, "#d62828"); part(LP.ball, 0, -26, 0, 6, 6, 6, "#ffffff"); part(LP.cyl, 0, 4, 0, 18, 6, 18, "#ffffff"); pop(); }
    }
    pop();
    if (id === "roof" && o.raid && Math.random() < 0.3) FX.add({ k: "snow", x: -420 + random(-10, 30), y: -260, z: z + random(-60, 60), vx: 0, vy: 40, vz: 0, life: 3, max: 3, s: 4, r: 0 });
  }
}
