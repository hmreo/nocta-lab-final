/* =====================================================================
   NOCTA LAB 최종발표 — 내용 파일
   여기 있는 것만 고쳐도 대부분 바뀐다.
   · SECTIONS : 홈의 6개 타일 (제목 · 한 줄 설명) — 순서 = 발표 순서 · v 는 타일 빛 모양(css/system.css)
   · AURA     : 타일 빛 색(첫째) + 개인 발표 창의 배경 색 3개 [아래 왼쪽, 아래 오른쪽, 위]
   · G        : 타일 도트 로고.  L 라임 큰 점 · O 큰 점 · o 중간 점 · : 작은 점 · 나머지 흐린 점
   · MORNING  : 폰을 켜자마자 뜨는 첫 알림
   · NOTI     : 이어서 쏟아지는 알림 [앱 이름, 아이콘, 제목, 내용, 미리보기] — 그림은 js/noti-art.js (미리보기가 @로 시작하면 보낸 사람 얼굴)
   발표 페이지(타일을 열면 나오는 화면)는 index.html 의 <template id="pages"> 안에 있다.
   ===================================================================== */
(() => {
// 좌표 목록으로 격자 만들기: marks = { "O": [[c,r],...], ... }
function grid(cols, rows, marks) {
  const g = Array.from({ length: rows }, () => Array(cols).fill("."));
  for (const k in marks) marks[k].forEach(([c, r]) => { if (g[r] && c < cols) g[r][c] = k; });
  return g.map(r => r.join(""));
}
const span = (r, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, r]);
const G = {
  // HYPNOS — 큰 물방울 · 작은 마름모 · 십자 (사용자 로고)
  hypnos: grid(19, 10, {
    L: [[3, 0]],
    O: [[3, 1], ...span(2, 2, 4), ...span(3, 2, 4), ...span(4, 1, 5), ...span(5, 1, 5), ...span(6, 1, 5), ...span(7, 2, 4), ...span(8, 2, 4), [3, 9],
        ...span(3, 9, 10), ...span(4, 8, 11), ...span(5, 7, 12), ...span(6, 8, 11), ...span(7, 9, 10)],
    o: [[16, 4], ...span(5, 14, 18), [16, 6]],
  }),
  // COR — 심박 파형 (사용자 로고)
  cor: grid(21, 10, {
    L: [[9, 0]],
    O: [[10, 0], ...span(1, 9, 10), ...span(2, 9, 10), ...span(3, 9, 10), ...span(3, 15, 16), ...span(4, 3, 5), ...span(4, 9, 10), ...span(4, 14, 17),
        ...span(5, 0, 20), ...span(6, 8, 11), ...span(7, 9, 11), [10, 8], [10, 9]],
  }),
  // SONNO PRO — 왼쪽 기둥 · 대각선 · 오른쪽 굵은 기둥 (사용자 로고)
  sonno: grid(11, 11, {
    L: [[10, 0]],
    ":": [...Array.from({ length: 11 }, (_, r) => [0, r]), ...Array.from({ length: 11 }, (_, r) => [1, r])],
    o: [[2, 0], [2, 1], [3, 1], [3, 2], [4, 2], [4, 3], [5, 3], [5, 4]],
    O: [[9, 0], ...Array.from({ length: 10 }, (_, r) => [9, r + 1]), ...Array.from({ length: 11 }, (_, r) => [10, r]).slice(1),
        [6, 4], [6, 5], [7, 5], [7, 6], [8, 6], [7, 7], [8, 7], [8, 8], [8, 9], [8, 10]],
  }),
  // WHY SLEEP — 점점 커지는 막대 (투자·성장)
  why: grid(15, 10, {
    L: [[14, 0]],
    O: [[0, 9], [0, 8], [2, 9], [2, 8], [2, 7], [4, 9], [4, 8], [4, 7], [4, 6], [6, 9], [6, 8], [6, 7], [6, 6], [6, 5], [8, 9], [8, 8], [8, 7], [8, 6], [8, 5], [8, 4],
        [10, 9], [10, 8], [10, 7], [10, 6], [10, 5], [10, 4], [10, 3], [12, 9], [12, 8], [12, 7], [12, 6], [12, 5], [12, 4], [12, 3], [12, 2], ...Array.from({ length: 9 }, (_, r) => [14, r + 1])],
    o: [[1, 9], [3, 9], [5, 9], [7, 9], [9, 9], [11, 9], [13, 9]],
  }),
  // WHY NOT — 끊긴 고리 (잠들지 못하고 맴도는 생각) + 가운데 라임
  whynot: (() => { const m = { O: [], o: [], L: [[6, 5]] };
    for (let r = 0; r < 11; r++) for (let c = 0; c < 13; c++) { const d = Math.hypot(c - 6, r - 5), a = Math.atan2(r - 5, c - 6);
      if (Math.abs(d - 4.6) < .55 && !(a > -1.25 && a < -.35)) m.O.push([c, r]); else if (Math.abs(d - 2.2) < .5 && a > 0) m.o.push([c, r]); }
    return grid(13, 11, m); })(),
  // NOCTA LAB — 로고의 초승달
  brand: (() => { const m = { O: [], o: [], L: [[8, 2]] };
    for (let r = 0; r < 11; r++) for (let c = 0; c < 12; c++) { const d1 = Math.hypot(c - 5, r - 5), d2 = Math.hypot(c - 8, r - 3.6);
      if (d1 < 5.2 && d2 > 4.4) (d2 > 5.6 ? m.O : m.o).push([c, r]); }
    return grid(12, 11, m); })(),
};
const AURA = {
  why: ["#3d6bff", "#2bd4ff", "#9b6bff"], whynot: ["#ff5e9e", "#7b5cff", "#3d6bff"], brand: ["#a6d600", "#3d6bff", "#6a4cff"],
  cor: ["#3ee6e0", "#3d6bff", "#8a5cff"], sonno: ["#9a5cff", "#ff4fb3", "#3d6bff"], hypnos: ["#ff9d5c", "#b14cff", "#6f8cff"],
};
const SECTIONS = [
  { k: "why", row: "team", name: "WHY SLEEP", desc: "잠에 투자하는 사람들", v: "core" },
  { k: "whynot", row: "team", name: "WHY NOT", desc: "그런데도 못 자는 이유", v: "ring" },
  { k: "brand", row: "team", name: "NOCTA LAB", desc: "브랜딩 스토리", v: "bands" },
  { k: "hypnos", row: "item", name: "HYPNOS", desc: "올인원 슬립 시스템", v: "rise" },
  { k: "sonno", row: "item", name: "SONNO PRO", desc: "스마트폰 프리즌", v: "top" },
  { k: "cor", row: "item", name: "COR", desc: "스마트 바디필로우", v: "sweep" },
];

// 폰을 켜자마자 뜨는 첫 알림
const MORNING = ["NOCTA", "nocta", "Good morning", "상쾌한 하루를 시작해 보세요"];
const NOTI = [
  ["캘린더", "calendar", "오늘", "09:00 팀 회의"],
  ["메신저", "chat", "팀플방", "내일 9시까지 자료 올려주세요", "@team"],
  ["SHORTS", "shorts", "추천", "지금 뜨는 쇼츠 12개", "video"],
  ["메일", "mail", "[과제]", "제출 마감 D-1 알림"],
  ["뉴스", "news", "속보", "주요 뉴스 5건", "press"],
  ["쇼핑", "shop", "장바구니", "담아둔 상품 가격 인하", "shoe"],
  ["메신저", "chat", "엄마", "밥은 먹었니", "@mom"],
  ["SNS", "sns", "새 릴스", "친구가 게시물을 올렸어요", "photo"],
  ["워치", "watch", "수면 목표", "오늘도 7시간 미만 예상", "bars"],
  ["메일", "mail", "인턴 지원", "서류 결과 안내"],
  ["SNS", "sns", "DM", "새 메시지 3개", "@friend"],
  ["배달", "food", "야식", "지금 주문하면 20% 할인", "pizza"],
  ["SHORTS", "shorts", "이어보기", "다음 영상 자동 재생", "video2"],
  ["수면 앱", "sleep", "어젯밤", "수면 점수 62점 · 목표 미달", "score"],
  ["수면 앱", "sleep", "리마인더", "지금 자야 7시간 잘 수 있어요"],
];

window.NOCTA = { G, AURA, SECTIONS, NOTI, MORNING };
})();
