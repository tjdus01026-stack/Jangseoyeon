// =====================================================================
// firebase-config.js — 넷이 같은 교실을 쓰는 연결 설정
//   메모마트 때 만든 Firebase 프로젝트를 같이 쓴다.
//   뚜빠까 데이터는 Firestore의 tpk/school/… 아래에만 저장 (메모마트 데이터와 안 섞임)
//   규칙은 firestore.rules (Firebase 콘솔 → Firestore → 규칙에 붙여넣기)
//   apiKey는 웹앱이면 원래 공개되는 값이라 괜찮음. 실제 보호는 규칙이 함.
//   비워 두면 이 브라우저 안에만 저장된다 (혼자 시연용).
// =====================================================================

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCnbsa040ADEgQ-COsVIZVtB7_YH1FABsQ",
  authDomain: "memomart-sj0126.firebaseapp.com",
  projectId: "memomart-sj0126",
  storageBucket: "memomart-sj0126.firebasestorage.app",
  messagingSenderId: "412705671782",
  appId: "1:412705671782:web:c23076ede8ce26280d3ba7",
};
