// Small, reusable trading symbols. All paths share the same 64-unit artboard.
const furStreetGoods = [
  // Salmon
  `<g transform="rotate(-29 32 32)">
    <path fill="#617d85" d="M20 23Q20 18 27 11Q33 12 39 19L24 28ZM22 40Q19 46 19 50Q28 50 32 44Z"/>
    <path fill="#fc8c7b" d="M16 30Q11 24 5 21L8 34L4 47Q11 46 17 39Z"/>
    <path fill="#ef8a84" d="M12 31Q26 11 49 19Q58 22 63 31L59 33L61 36Q43 52 24 42L12 38Q15 35 12 31Z"/>
    <g stroke="none">
      <path fill="#7197a4" d="M13 32Q30 10 50 21Q57 24 61 30Q39 23 13 32Z"/>
      <path fill="#ffb3a2" d="M16 32Q39 23 57 30Q31 29 16 35Z"/>
      <path fill="#fff1d8" d="M15 37Q37 40 52 32L59 36Q46 49 25 41Z"/>
      <path fill="#bccfd2" d="M20 39Q44 48 59 34L59 36Q41 51 20 39Z"/>
      <path fill="#d0e8de" d="M24 24Q33 17 44 20Q33 20 24 24Z"/>
      <path fill="#ffc59c" d="M47 22Q60 25 61 30L57 33L59 36Q54 42 47 42Q42 33 47 22Z"/>
      <path fill="#60828c" d="M47 20Q57 24 61 30L46 27Z"/>
    </g>
    <path fill="none" stroke-width="2" d="M46 25Q40 33 47 43M54 33H60"/>
    <path fill="#f67564" stroke-width="2" d="M42 35L32 41Q31 34 35 32"/>
    <g stroke="none" fill="#402723">
      <circle cx="52" cy="29" r="2.8"/><circle fill="#fff" cx="53" cy="28.3" r=".9"/>
      <circle cx="24" cy="27" r="1.3"/><circle cx="30" cy="24" r="1.5"/>
      <circle cx="36" cy="26" r="1.3"/><circle cx="40" cy="22.6" r="1.1"/>
    </g>
  </g>`,
  // Potatoes
  `<path fill="#df9c46" d="M24 24C21 11 33 4 43 8C54 10 62 22 60 34C60 48 47 50 37 43Q28 38 24 24Z"/>
  <path fill="#ffcc74" stroke="none" d="M26 23Q25 7 40 9Q54 13 53 25Q49 33 38 33Z"/>
  <path fill="#ab602a" stroke="none" d="M58 26Q58 43 36 39Q47 48 54 42Q61 38 58 26Z"/>
  <path fill="#ffca6e" d="M4 44Q4 33 16 27C27 19 37 21 43 31Q54 47 36 54C21 60 4 59 4 44Z"/>
  <path fill="#df9140" stroke="none" d="M6 46Q17 55 32 47Q45 40 39 28C50 37 47 48 36 52Q12 61 6 46Z"/>
  <path fill="#ae602a" stroke="none" d="M9 50Q25 59 44 45Q41 54 20 55Q13 54 9 50Z"/>
  <path fill="none" stroke="#ffecae" stroke-width="4" d="M11 39Q14 33 23 30M31 16Q35 12 40 13"/>
  <path fill="none" stroke="#9e5829" stroke-width="2.8" d="M17 44l2 1M33 35l-2 1M30 50l2-1M46 18l1 2M52 32l1-1"/>
  <path fill="none" stroke="#bf7534" stroke-width="2" d="M24 39h.1M39 41h.1M26 28h.1M39 23h.1M54 25h.1"/>
  `,
  // Carrot
  `<path fill="#6ab33b" d="M35 24Q29 14 34 5Q36 2 39 5Q44 10 41 20Q45 8 55 6Q61 5 58 11Q56 19 46 22Q54 19 60 24Q62 29 56 30Q47 32 41 29Z"/>
  <path fill="#377b37" stroke="none" d="M36 21L37 10L39 21L54 11L44 24L56 25L40 28Z"/>
  <path fill="#ff9127" d="M5 55C10 40 21 19 30 18Q38 17 44 26Q51 35 38 43Q27 51 10 59Q3 62 5 55Z"/>
  <path fill="#e56322" stroke="none" d="M6 57Q26 45 36 36Q41 31 39 23Q52 34 33 44L9 57Z"/>
  <path fill="none" stroke="#ffd573" stroke-width="4.6" d="M16 41L25 28Q28 24 31 24"/>
  <path fill="none" stroke="#ad4920" stroke-width="2.5" d="M22 24l5 4M14 38l5 3M31 46l-4-5M41 38l-5-5M16 55l-2-3"/>
  `,
  // Bananas
  `<path fill="#ffda3d" d="M37 14Q47 22 34 38Q22 50 5 40L3 35L7 32Q25 34 30 18Z"/>
  <path fill="#ffec66" d="M42 16Q50 35 31 48Q23 53 10 49L8 44L11 41Q31 39 34 20Z"/>
  <path fill="none" stroke="#fffbab" stroke-width="3" d="M12 36Q26 36 31 27M17 44Q30 42 35 32"/>
  <path fill="#ffda31" d="M48 14C67 37 48 58 26 58L20 54L23 49C37 45 44 32 39 20Z"/>
  <path fill="#eca726" stroke="none" d="M52 24Q58 45 24 54Q38 61 52 43Q57 35 52 24Z"/>
  <path fill="none" stroke="#fff4a0" stroke-width="3.6" d="M30 49Q48 42 45 25"/>
  <path fill="#a7b73e" d="M30 19Q35 14 34 7L42 5Q43 12 49 16Q45 22 38 21Z"/>
  <path fill="#8a5429" stroke-width="2.2" d="M33 7L42 4L43 9L34 11ZM3 35L7 32L10 35L6 40ZM8 44L12 41L16 45L12 49ZM20 54L23 49L28 51L25 58Z"/>
  `,
  // Melons
  `<path fill="#84bd42" d="M4 29C4 15 14 6 28 6Q49 6 50 27Q50 48 27 49Q5 49 4 29Z"/>
  <g stroke="none">
    <path fill="#4a8d43" d="M6 35Q32 51 45 17Q54 41 32 47Q12 49 6 35Z"/>
    <path fill="#296039" d="M25 7Q12 13 10 22L11 24Q8 32 14 44Q5 36 7 22Q11 9 25 7ZM26 7Q18 18 20 30L22 31Q20 40 28 48Q15 43 15 29L16 27Q14 18 26 7ZM28 7Q35 17 33 28L31 30Q33 42 28 48Q24 39 26 26L28 24Q26 15 28 7ZM30 7Q45 14 44 26L42 29L42 40L36 42Q41 18 30 7Z"/>
  </g>
  <path fill="none" stroke="#d6f394" stroke-width="3.5" d="M12 21Q14 16 18 14"/>
  <path fill="#63af42" d="M17 44L55 22Q70 48 45 57Q28 63 17 44Z"/>
  <path fill="#fff1b2" stroke="none" d="M19 45L54 25Q64 43 43 53Q29 58 19 45Z"/>
  <path fill="#f64f43" stroke="none" d="M19 45L54 25Q60 42 42 50Q30 55 19 45Z"/>
  <path fill="none" stroke="#ff9082" stroke-width="3" d="M26 44L50 30"/>
  <path fill="none" stroke-width="2.7" d="M30 45l2 1M39 41l1 2M48 36v2"/>
  `
];

function produceIcon(i) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false" stroke="#482817" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${furStreetGoods[i] || ''}</svg>`;
}
