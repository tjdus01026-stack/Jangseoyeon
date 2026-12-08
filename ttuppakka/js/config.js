// =====================================================================
// config.js — 우리 넷, 매점 물건, 미니 게임, 밸런스, 센서 감도
//   "뚜빠까 키우기" : 막내 뚜뚜와 센 언니 셋이 서로의 미니 캐릭터를 키우는 학교 다마고치
// =====================================================================

const CONFIG = {
  center: "sujeong", // 막내

  // ---------------------------------------------------------------
  // 우리 넷 (name = 뚜뚜가 붙여준 애칭)
  //   role     : maknae(막내) / unni(센 언니)
  //   birthday : 'MM-DD'  (← 실제 생일로 바꾸기)
  //   look     : 로우폴리 미니 캐릭터 옷차림
  //   decay    : 1시간마다 줄어드는 게이지 (배고픔·청결·관심)
  // ---------------------------------------------------------------
  members: [
    {
      id: "sujeong", name: "뚜뚜", role: "maknae", birthday: "12-25",
      look: {
        style: "maknae", skin: "#ffdcc6", hair: "#3b2420",
        blazer: "#2f3a6b", shirt: "#ffffff", ribbon: "#e63950", skirt: "#4a5a92",
        socks: "#ffffff", shoes: "#4a2c22", acc: "#ff6f9a",
      },
      locker: "#ff8fb3",
      // 레벨업할 때마다 바뀌는 모습 (고1 → 고2 → 고3 → 스무 살)
      evolve: [
        {},
        // 고2: 핑크 가디건 + 커다란 리본 + 책가방
        { blazer: "#ffb3cc", ribbon: "#ff4f8b", bigBow: "#ff4f8b", bag: "#ff8fb3" },
        // 고3: 수험생 — 체크 담요 망토 + 필승 머리띠 + 다크서클 + 안경
        { blazer: "#fff4f8", shirt: "#ffd6e6", ribbon: "#a066ff", bigBow: null, bag: null, blanket: ["#ff9fbc", "#fff1f6"], pilseung: true, tired: true, glasses: "#ff6f9a" },
        // 스무 살: 교복 벗음 — 핑크브라운 염색 + 핑크 원피스 + 선글라스 + 크로스백
        { hair: "#8a4a4a", blazer: "#ff7aa2", skirt: "#ff7aa2", shirt: "#ffffff", ribbon: "#ffffff", socks: "#ffdcc6", shoes: "#ffffff", blanket: null, pilseung: false, tired: false, glasses: null, necklace: "#ffffff", earrings: "#ffd166", sunnies: "#2b2b38", crossbag: "#ffffff" },
      ],
      decay: { hunger: 7, clean: 5, love: 16 }, // 관심이 제일 빨리 떨어짐 → 금방 삐짐
    },
    {
      id: "ttutu", name: "와와", role: "unni", birthday: "03-14",
      look: {
        style: "bun", skin: "#f3cfb0", hair: "#2a1f1c",
        // 교복(셔츠·리본·치마) 위에 오버핏 후드 + 치마 밑에 체육복 바지
        top: "#2b2b33", shirt: "#ffffff", ribbon: "#e63950", skirt: "#4a5a92",
        pants: "#2d3e7a", gym: "#ffffff", socks: "#ffffff", shoes: "#f4f4f4", acc: "#ff7eb6", // 껌 · 머리끈
      },
      locker: "#5a5f6e",
      evolve: [
        {},
        // 고2: 회색 후드 + 헤드폰 + 책가방
        { top: "#6b6b78", acc: "#7ee08a", phones: "#2b2b38", bag: "#2b2b38" },
        // 고3: 수험생 — 체크 담요 망토 + 필승 머리띠 + 다크서클 + 안경
        { top: "#5b4bd1", pants: "#2b2b38", acc: "#ffd23f", phones: null, bag: null, blanket: ["#5a6b8c", "#c9d3e6"], pilseung: true, tired: true, glasses: "#2b2b38" },
        // 스무 살: 보라빛 애쉬 염색 + 가죽 재킷 + 청바지 + 선글라스 + 크로스백
        { hair: "#4e4563", top: "#1f1f24", zip: true, skirt: null, shirt: null, ribbon: null, gym: null, pants: "#3d5a80", shoes: "#5a3a26", acc: "#ff4f8b", blanket: null, pilseung: false, tired: false, glasses: null, necklace: "#d9d9df", earrings: "#d9d9df", sunnies: "#1f1f24", crossbag: "#5a3a26" },
      ],
      decay: { hunger: 6, clean: 4, love: 4 },
    },
    {
      id: "ppappa", name: "빠빠", role: "unni", birthday: "07-07",
      look: {
        style: "longZip", skin: "#efc39f", hair: "#2e1b12",
        // 교복 위에 회색 후드 집업 + 검정 스타킹
        top: "#9ba1aa", shirt: "#ffffff", ribbon: "#e63950", skirt: "#4a5a92", socks: "#1f1f24", shoes: "#1f1f24", acc: "#ffffff", // 이어폰
      },
      locker: "#6c8cff",
      evolve: [
        {},
        // 고2: 라벤더 집업 + 헤드폰 + 책가방
        { top: "#b9a7e8", phones: "#ffffff", bag: "#7a6bc9" },
        // 고3: 수험생 — 체크 담요 망토 + 필승 머리띠 + 다크서클 + 안경
        { top: "#9ee6cf", phones: null, bag: null, blanket: ["#7a9e7e", "#e8efd9"], pilseung: true, tired: true, glasses: "#7a4b2a" },
        // 스무 살: 밀크브라운 염색 + 트렌치코트 + 선글라스 + 크로스백
        { hair: "#8b5e3c", top: "#d6b98c", shirt: "#ffffff", ribbon: null, skirt: "#2b2b38", socks: "#2b2b38", blanket: null, pilseung: false, tired: false, glasses: null, earrings: "#ffd166", necklace: "#ffd166", sunnies: "#5a3a26", crossbag: "#2b2b38" },
      ],
      decay: { hunger: 6, clean: 4, love: 4 },
    },
    {
      id: "kkakka", name: "까까", role: "unni", birthday: "10-10",
      look: {
        style: "cap", skin: "#ffe0c7", hair: "#6a4428",
        // 교복 위에 보라색 트레이닝 져지 + 치마 밑에 체육복 바지 (학교라 모자는 안 씀)
        top: "#7a55d6", jersey: "#ffffff", shirt: "#ffffff", ribbon: "#e63950", skirt: "#4a5a92",
        pants: "#2d3e7a", gym: "#7fd1b9", socks: "#ffffff", shoes: "#f2f2f2", acc: "#ffcf5a", // 막대사탕
      },
      locker: "#7fd1b9",
      evolve: [
        {},
        // 고2: 진보라 져지 + 노란 줄 + 헤드폰 + 책가방
        { top: "#5a3fc0", jersey: "#ffd23f", phones: "#ffd23f", bag: "#ffd23f" },
        // 고3: 수험생 — 체크 담요 망토 + 필승 머리띠 + 다크서클 + 안경
        { top: "#2f2a6b", jersey: "#ff7aa2", phones: null, bag: null, blanket: ["#d1764b", "#f6dcc4"], pilseung: true, tired: true, glasses: "#7a4b2a" },
        // 스무 살: 오렌지 염색 + 바람막이 + 선글라스 + 크로스백
        { hair: "#c2632e", top: "#4c7bf0", jersey: null, zip: true, skirt: null, shirt: null, ribbon: null, gym: null, pants: "#ffffff", shoes: "#ff4f8b", blanket: null, pilseung: false, tired: false, glasses: null, earrings: "#ffffff", sunnies: "#ff4f8b", crossbag: "#ffffff" },
      ],
      decay: { hunger: 6, clean: 4, love: 4 },
    },
  ],

  // 언니들: 관심이 이만큼 넘었는데 또 챙기면 등 돌리고 🖕
  annoyAt: 85,

  // 성장: 💗 하트 3칸(친구 셋이 한 칸씩)이 다 차고, 🍙 밥 · 🫧 청결이 반 이상이면 → 변신 (다음 학년)
  stages: [
    { name: "고1", scale: 0.8 },   // 학년마다 키도 확실히 자람
    { name: "고2", scale: 0.92 },
    { name: "고3", scale: 1.02 },
    { name: "스무 살", scale: 1.12 },
  ],
  fullAt: 95,
  careMin: 50, // 변신하려면 밥 · 청결이 이만큼은 있어야

  // 💗 하트 칸 (친구마다 한 칸 · 그 친구가 같이 놀아야만 참)
  heart: {
    win: 40,        // 게임 이기면 내 칸 +
    lose: 25,       // 져도 +
    reply: 8,       // 영상 보고 자동 답장이 가면 +
    soothe: 35,     // 삐진 뚜뚜 달래면 +
    talk: 30,       // 카톡으로 말 건 걸 보고 링크로 들어오면 → 말 건 친구 · 들어온 친구 둘 다 +
    giftCap: 60,    // 매점 선물(편지지·스티커·곰인형)로는 여기까지만. 가득은 놀아야 참
    decay: { maknae: 4, unni: 2.5 }, // 1시간마다 줄어드는 양
    callBelow: 60,  // 내 칸이 이보다 낮으면 그 캐릭터가 나를 보고 손짓 🙋
    resetTo: 25,    // 변신하고 나면 하트 칸이 여기서 다시 시작
  },

  // 접속 (같이 있음) · 삐짐 · 주간 단체 사진
  presence: { beatMs: 20000, onlineMs: 75000, syncMs: 2200 },
  sulk: { yaw: 0.2, holdMs: 500, lastsH: 24 },
  weekly: { perMember: 2 }, // 이번 주에 넷이 각자 이만큼 놀면 단체 사진

  // ---------------------------------------------------------------
  // 매점 (eff: 게이지 회복량, 경험치 = 가격)
  // ---------------------------------------------------------------
  //   cat: 매점 칸 (밥 · 청결 · 마음 · 꾸미기 · 장난)
  items: [
    // 밥
    { id: "ramen", cat: "food", name: "컵라면", emoji: "🍜", price: 20, eff: { hunger: 30 } },
    { id: "kimbap", cat: "food", name: "참치마요 삼각김밥", emoji: "🍙", price: 14, eff: { hunger: 18 } },
    { id: "bread", cat: "food", name: "소보로빵", emoji: "🥐", price: 15, eff: { hunger: 20 } },
    { id: "pizzabread", cat: "food", name: "피자빵", emoji: "🍕", price: 22, eff: { hunger: 28 } },
    { id: "hotbar", cat: "food", name: "매점 핫바", emoji: "🌭", price: 18, eff: { hunger: 24 } },
    { id: "sotteok", cat: "food", name: "소떡소떡", emoji: "🍢", price: 26, eff: { hunger: 34 } },
    { id: "tteok", cat: "food", name: "떡볶이", emoji: "🌶️", price: 30, eff: { hunger: 45 } },
    { id: "dosirak", cat: "food", name: "편의점 도시락", emoji: "🍱", price: 38, eff: { hunger: 60 } },
    { id: "milk", cat: "food", name: "바나나우유", emoji: "🍌", price: 12, eff: { hunger: 12, heart: 6 } },
    { id: "choco", cat: "food", name: "초코우유", emoji: "🍫", price: 12, eff: { hunger: 10, heart: 6 } },
    { id: "jelly", cat: "food", name: "지렁이 젤리", emoji: "🪱", price: 8, eff: { hunger: 6, heart: 4 } },
    { id: "icecream", cat: "food", name: "막대 아이스크림", emoji: "🍦", price: 10, eff: { hunger: 8, heart: 5 } },
    // 청결
    { id: "tissue", cat: "clean", name: "물티슈", emoji: "🧻", price: 10, eff: { clean: 20 } },
    { id: "blotting", cat: "clean", name: "기름종이", emoji: "📄", price: 8, eff: { clean: 12 } },
    { id: "toothbrush", cat: "clean", name: "칫솔 치약 세트", emoji: "🪥", price: 18, eff: { clean: 28 } },
    { id: "shampoo", cat: "clean", name: "샴푸", emoji: "🧴", price: 25, eff: { clean: 45 } },
    { id: "mist", cat: "clean", name: "섬유 향수", emoji: "🌸", price: 22, eff: { clean: 32, heart: 4 } },
    { id: "cream", cat: "clean", name: "핸드크림", emoji: "🫧", price: 15, eff: { clean: 15, heart: 8 } },
    { id: "lipbalm", cat: "clean", name: "립밤", emoji: "💄", price: 12, eff: { clean: 10, heart: 6 } },
    // 마음
    { id: "letter", cat: "heart", name: "편지지", emoji: "💌", price: 15, eff: { heart: 20 } },
    { id: "flower", cat: "heart", name: "꽃 한 송이", emoji: "🌷", price: 20, eff: { heart: 22 } },
    { id: "polaroid", cat: "heart", name: "폴라로이드 사진", emoji: "📷", price: 25, eff: { heart: 25 } },
    { id: "keyring", cat: "heart", name: "커플 키링", emoji: "🔑", price: 28, eff: { heart: 28 } },
    { id: "sticker", cat: "heart", name: "스티커 사진", emoji: "📸", price: 30, eff: { heart: 30 } },
    { id: "bracelet", cat: "heart", name: "우정 팔찌", emoji: "📿", price: 35, eff: { heart: 35 } },
    { id: "doll", cat: "heart", name: "곰인형", emoji: "🧸", price: 45, eff: { heart: 45 } },
    // 꾸미기 (캐릭터가 계속 하고 다님)
    { id: "pin", cat: "deco", name: "머리핀", emoji: "📎", price: 40, deco: "pin" },
    { id: "ribbon", cat: "deco", name: "리본", emoji: "🎀", price: 40, deco: "ribbon" },
    { id: "catband", cat: "deco", name: "고양이 머리띠", emoji: "🐱", price: 50, deco: "catband" },
    // 🧨 장난 물건 (언니끼리만) : 친구 자리에 설치 → 그 친구가 켜면 걸림 → 걸린 얼굴이 박제돼서 나한테 옴
    { id: "balloon", cat: "prank", name: "물풍선", emoji: "🎈", price: 20, prank: "balloon" },
    { id: "cushion", cat: "prank", name: "방귀 쿠션", emoji: "💨", price: 20, prank: "cushion" },
  ],


  // ---------------------------------------------------------------
  // 미니 게임 (전부 몸으로) — 이기면 코인
  //   motion: 녹화 영상이 받는 사람한테 어떻게 번역될지 정하는 동작
  // ---------------------------------------------------------------
  games: [
    { id: "board", name: "칠판 지우기", motion: "wipe", icon: "🧽", how: "🤚 손으로 쓱쓱", rule: "선생님이 돌아보면 얼음!", secs: 20, win: 45, lose: 6 },
    { id: "ramen", name: "컵라면 식히기", motion: "blow", icon: "🍜", how: "😮‍💨 후후 불기", rule: "너무 세게 불면 엎질러져", secs: 18, win: 40, lose: 6 },
    { id: "mosquito", name: "모기 잡기", motion: "clap", icon: "🦟", how: "👏 박수로 탁!", rule: "벌은 잡으면 안 돼", secs: 22, win: 45, lose: 6 },
    { id: "chalk", name: "분필 피하기", motion: "tilt", icon: "🥢", how: "🙆 고개 좌우로 기울이기", rule: "분필 3번 맞으면 끝", secs: 22, win: 50, lose: 6 },
    // 삐진 뚜뚜 달래기 (게임 고르기에는 안 나옴 · 삐졌을 때만)
    { id: "soothe", name: "뚜뚜 달래기", motion: "wipe", icon: "☔", how: "🤚 쓰다듬기 · 😮‍💨 호호 · 👏 박수", rule: "10초 안에 기분 풀어 주기", secs: 10, win: 30, lose: 8, hidden: true },
  ],
  playXp: 20,
  startCoins: 60,
  ambushChance: 0.35, // 게임 중 구경하던 캐릭터가 화면으로 달려들 확률

  // 녹화 (게임 한 판 전체)
  clip: { videoBps: 160000, audioBps: 32000 },

  // 생일 산타 레이드
  raid: { hp: 400, blowDps: 22, clapDamage: 6 },

  // 센서 감도 (0 키로 숫자 보면서 맞추기)
  sensor: {
    puckerRange: 0.22,
    // 마이크는 방마다 조용한 정도가 달라서 '주변 소음'을 계속 재고 그보다 얼마나 큰지로 판단
    blowMin: 0.004,     // 주변 소음보다 이만큼 크면 '부는 중'
    blowFull: 0.035,    // 이만큼 크면 후후 세기 1 (적당히 셈)
    blowTooHard: 1.35,  // 세기가 이보다 크면 너무 셈 (컵라면 출렁)
    clapPeak: 0.08,     // 박수: 순간 최고 크기 (파형 꼭짓점)
    clapJump: 2.2,      // 박수: 직전보다 이만큼 배로 튀면
    tiltDeg: 5,         // 고개 기울임 각도 (내 평소 고개 각도 기준으로 이만큼만 기울여도 인식)
    motionMin: 0.035,   // 움직임 감지 (선생님이 볼 때 이보다 크면 들킴)
  },
};

// 그 단계의 모습 (기본 look + 변신 덮어쓰기)
const _LOOKS = {};
function lookFor(m, stage) {
  const k = m.id + ":" + stage;
  if (!_LOOKS[k]) _LOOKS[k] = Object.assign({}, m.look, ...(m.evolve || []).slice(1, stage + 1));
  return _LOOKS[k];
}
function memberById(id) {
  return CONFIG.members.find((m) => m.id === id);
}
function itemById(id) {
  return CONFIG.items.find((m) => m.id === id);
}
function gameById(id) {
  return CONFIG.games.find((g) => g.id === id);
}
function isMaknae(id) {
  return id === CONFIG.center;
}
// 받는 사람 눈에 어떻게 보일지: 언니→뚜뚜 'love' / 뚜뚜→언니 'puppy' / 언니→언니 'frame' / 내가 보낸 건 'raw'
function themeFor(viewerId, fromId) {
  if (!viewerId || viewerId === fromId) return "raw";
  if (isMaknae(viewerId)) return "love";
  if (isMaknae(fromId)) return "puppy";
  return "frame";
}
// 받침 있으면 a, 없으면 b  (뚜뚜+이가 / 와와+가)
function josa(word, a, b) {
  const c = (word || "").charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return b;
  return (c - 0xac00) % 28 ? a : b;
}
