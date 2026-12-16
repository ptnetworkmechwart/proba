export const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
export const snow =
  '<svg viewBox="0 0 40 40">' +
  seq(
    6,
    (i) =>
      `<path transform="rotate(${i * 60} 20 20)" stroke="#82f3db" stroke-width="2.6" fill="none" stroke-linecap="round" d="M20 20V2M14 6L20 12L26 6"/>`,
  ) +
  "</svg>";
const pine = (x, y, s, c = "#0f3955") =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${c}" d="M0 0L-34 0L-20 -24H-30L-14 -50H-21L0 -98L21 -50H14L30 -24H20L34 0Z"/><path fill="#d2f3ff" d="M0 -98L-21 -50L-4 -61L6 -54L11 -60L21 -50ZM-14 -50L-30 -24L-7 -36L3 -30L13 -38L30 -24L14 -50L2 -42Z"/></g>`;
const house = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#a34e43" d="M-50 0V-56L0 -96L50 -56V0Z"/><path fill="#432b3f" d="M50 0V-55L0 -96H60L108 -55V0Z"/><path fill="#d2efff" d="M-63 -56L0 -109H65L119 -55H49L0 -93L-57 -46Z"/><path fill="#ffdd89" d="M-30 -42H-9V-15H-30ZM12 -42H33V-15H12ZM66 -40H84V-16H66Z"/></g>`;
export const sky = `<svg viewBox="0 0 1500 900" preserveAspectRatio="xMidYMax slice"><defs><filter id="fog"><feGaussianBlur stdDeviation="30"/></filter></defs><path d="M-50 200 Q400 600 860 290 T1650 140" stroke="#52e8ce" stroke-width="110" fill="none" opacity=".17" filter="url(#fog)"/><circle cx="1210" cy="214" r="95" fill="#ffffdd" opacity=".19" filter="url(#fog)"/><circle cx="1210" cy="214" r="57" fill="#fff5d8"/><path fill="#356383" d="M0 430L225 595L410 468L712 704L1020 532L1110 590L1370 368L1500 470V900H0Z"/><path fill="#83b5cc" d="M1370 368L1170 540L1325 455L1350 483L1376 427L1450 480Z M410 468L310 537L398 508L441 544L437 504L501 540Z"/>${seq(52, (i) => pine(i * 30, 770 + 45 * Math.sin(i / 4), 0.6 + (i % 8) / 8, "#28516d"))}<path fill="#a5d2e8" d="M0 700Q530 850 1500 686V900H0Z"/>${house(1190, 758, 1.3) + house(305, 786, 0.8)}<path fill="#dcf4ff" d="M0 763Q540 725 840 819Q1170 864 1500 706V900H0Z"/>${[25, 125, 225, 373, 1090, 1330, 1430, 1490].map((x, i) => pine(x, 842 + 30 * Math.cos(i), 1.3 + Math.abs(x - 750) / 410 + (i % 2))).join("")}<path fill="#83b5d6" d="M0 817Q370 905 780 855T1500 836V900H0Z"/>${seq(220, (i) => `<circle cx="${(i * 373) % 1500}" cy="${(i * i * 73) % 893}" r="${(i % 4) * 0.7 + 0.6}" fill="white" opacity=".65"/>`)}</svg>`;
const icons = [
  "M94 96H166L157 85H103ZM111 80H149L141 52Q166 25 139 26L134 18H126L121 26Q94 25 119 52Z",
  "M103 83A22 22 0 1 1 102 83M156 85A26 26 0 1 1 155 85M131 53A19 19 0 1 1 130 53",
  "M66 93V76H104V93ZM112 70V53H150V70ZM158 48V31H196V48ZM174 30V8L202 17L174 24",
  "M90 65L128 88Q108 124 78 96ZM108 73L146 21H164L162 34H144L116 78Z",
  "M79 96V38H91V50H106V38H118V64H142V38H154V50H169V38H181V96H142V77H118V96Z",
  "M75 90V23H185V90Z",
  "M77 88V52H120V88ZM139 88V52H182V88ZM98 48A17 17 0 1 1 97 48M160 48A17 17 0 1 1 159 48",
  "M130 98A40 40 0 1 1 129 98",
  "M62 82L78 56L119 51L136 32H167L177 53H196L202 82Z",
  "M94 22H166V94H94Z",
  "M130 97C68 97 105 13 130 13S192 97 130 97",
  "M71 96V54L103 34V54L135 34V54H156V16H178L184 96Z",
  "M80 96V49L130 12L180 49V96H144V65H116V96Z",
  "M65 80V29H145V80ZM150 80V44H177L197 62V80Z",
  "M97 100V14H105V18L167 30L105 53V100Z",
  "M130 96Q98 78 71 86V20Q98 12 130 30Q162 12 189 20V86Q162 78 130 96",
];
export function art(i) {
  let c = ["#236780", "#684888", "#265990", "#246e65", "#834551"][i % 5];
  return `<svg viewBox="0 0 260 118"><rect width="260" height="118" fill="${c}"/><circle cx="130" cy="60" r="54" fill="white" opacity=".11"/>${seq(25, (j) => `<circle cx="${(j * 71) % 260}" cy="${(j * j * 17) % 118}" r="1.5" fill="#ffffff85"/>`)}<path fill="#ffffff44" d="M0 79Q113 127 260 65V118H0Z"/>${pine(34, 108, 0.6) + pine(229, 105, 0.83)}<g stroke="#0a314a" stroke-linejoin="round" stroke-width="4" fill="${[1, 7, 9, 10, 15].includes(i) ? "#fffbe9" : "#ffc566"}"><path d="${icons[i]}"/>${i === 5 ? seq(12, (j) => `<circle cx="${91 + (j % 4) * 26}" cy="${36 + Math.floor(j / 4) * 21}" r="8" fill="${j % 3 ? "#ed6760" : "#bdfaff"}"/>`) : i === 9 ? seq(5, (j) => `<circle cx="${[111, 149, 130, 111, 149][j]}" cy="${[39, 39, 58, 77, 77][j]}" r="5" fill="#133858"/>`) : i === 7 ? '<path fill="#103550" d="M130 40L150 54L142 74H118L110 54Z"/>' : [8, 13].includes(i) ? '<circle cx="93" cy="82" r="14"/><circle cx="169" cy="82" r="14"/>' : i === 15 ? '<path d="M130 30V96"/>' : ""}</g></svg>`;
}
