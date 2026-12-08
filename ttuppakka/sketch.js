// =====================================================================
// 뚜빠까 키우기 — 메인 (p5.js setup / draw)
//   intro → school(교실) ⇄ shop(매점) / locker(사물함) / play(미니 게임) / roof(옥상, 12월 24일 밤)
// =====================================================================

let booted = false;

function setup() {
  setAttributes("antialias", true);
  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(Math.min(IS_TOUCH ? 1.5 : 2, displayDensity())); // 폰은 조금 낮춰서 부드럽게
  noStroke();
  LP.init();
  Cam.load();
  Store.init().then(() => {
    UI.init();
    Game.go(Store.me ? "intro" : "intro");
    booted = true;
    Sensors._bindKeys(); // 카메라 켜기 전에도 손가락·마우스·키보드 입력은 받게
    if (Store.fbError) setTimeout(() => UI.toast("친구들이랑 연결이 안 됐어 · 지금은 이 기기에만 저장돼"), 1500);
  });
}

function draw() {
  if (!booted) {
    background("#f6efe2");
    return;
  }
  const dt = Math.min(deltaTime / 1000, 0.1);
  Sensors.update(dt);
  noStroke();
  try {
    if (!Portraits.done && frameCount > 2) Portraits.render();
    emissiveMaterial(0, 0, 0); // 매 장면 시작: 빛나는 재질 초기화
    Game.draw(dt);
    MailFX.update();
  } catch (e) {
    // 한 장면에서 에러가 나도 멈추지 않게
    if (!window._lastErr || millis() - window._lastErr > 2000) console.error(e);
    window._lastErr = millis();
  }
  UI.tick();
}

// 마우스 휠: 위아래로 굴리면 내려다보는 각도, 핀치(⌘/ctrl+휠)는 확대·축소
function mouseWheel(e) {
  if (!e || !e.target || e.target.tagName !== "CANVAS") return true; // 목록 스크롤은 그대로
  if (Game.current && Game.current.orbit) {
    Cam.wheel(e);
    return false;
  }
  return true;
}

// 꾹 누르고 끌기: 공간 돌려 보기 / 더블클릭(폰은 두 번 톡): 시점 처음으로 / 두 손가락 벌리기: 확대·축소
const IS_TOUCH = window.matchMedia && matchMedia("(pointer: coarse)").matches;
let _drag = null;
const _touches = new Map(); // 화면에 닿은 손가락들
let _pinch = null;
let _lastTap = null;
window.multiTouch = false; // 두 손가락 중이면 '누르기'로 치지 않음
window.addEventListener("pointerdown", (e) => {
  if (e.target.tagName !== "CANVAS") return;
  if (e.pointerType === "touch") {
    _touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (_touches.size >= 2) {
      window.multiTouch = true;
      _drag = null;
      const [a, b] = [..._touches.values()];
      _pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
      return;
    }
  }
  if (Game.current && Game.current.orbit) _drag = { x: e.clientX, y: e.clientY, on: false };
});
window.addEventListener("pointermove", (e) => {
  if (_touches.has(e.pointerId)) _touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (_pinch && _touches.size >= 2) {
    const [a, b] = [..._touches.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    if (Game.current && Game.current.orbit) {
      Cam.zoom = constrain(Cam.zoom * (_pinch.d / d), 0.55, 1.6);
      Cam.save();
    }
    _pinch.d = d;
    return;
  }
  if (!_drag) return;
  const dx = e.clientX - _drag.x, dy = e.clientY - _drag.y;
  if (!_drag.on && Math.hypot(dx, dy) > (e.pointerType === "touch" ? 12 : 6)) { _drag.on = true; document.body.classList.add("grabbing"); }
  if (_drag.on) { Cam.drag(dx * (e.pointerType === "touch" ? 1.4 : 1), dy * (e.pointerType === "touch" ? 1.4 : 1)); _drag.x = e.clientX; _drag.y = e.clientY; }
});
const _endTouch = (e) => {
  if (e.pointerType === "touch") {
    _touches.delete(e.pointerId);
    if (_touches.size < 2) _pinch = null;
    if (_touches.size === 0) setTimeout(() => { if (!_touches.size) window.multiTouch = false; }, 60);
  }
};
window.addEventListener("pointerup", (e) => {
  // 폰: 두 번 톡 = 시점 처음으로
  if (e.pointerType === "touch" && e.target.tagName === "CANVAS" && !window.multiTouch && !(_drag && _drag.on) && Game.current && Game.current.orbit) {
    const now = performance.now();
    if (_lastTap && now - _lastTap.t < 320 && Math.hypot(e.clientX - _lastTap.x, e.clientY - _lastTap.y) < 40) { Cam.resetView(); _lastTap = null; }
    else _lastTap = { t: now, x: e.clientX, y: e.clientY };
  }
  _endTouch(e);
  _drag = null;
  document.body.classList.remove("grabbing");
});
window.addEventListener("pointercancel", (e) => { _endTouch(e); _drag = null; document.body.classList.remove("grabbing"); });
window.addEventListener("dblclick", (e) => {
  if (e.target.tagName === "CANVAS" && Game.current && Game.current.orbit) Cam.resetView();
});
// 아이폰 사파리: 두 손가락으로 페이지 자체가 확대되는 것 막기
document.addEventListener("gesturestart", (e) => e.preventDefault());

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
