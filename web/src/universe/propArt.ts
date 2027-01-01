/** The things people carry or stand by, drawn as SVG on a square of 100 by 100. */
export interface Prop {
  /** What goes inside the svg element. */
  art: string;
  /** hand: held in the hand on the picture's right. floor: stands on the ground on that side. over: floats above the head. behind: large, stands on the ground behind the person, in the middle. */
  hold: 'hand' | 'floor' | 'over' | 'behind';
  /** How large the 100 by 100 square is in the world, where a person is 2 high (body 1.3, head 0.7). */
  size: number;
  /** For hand: the point of the drawing that sits in the hand. */
  grip?: [number, number];
}

const INK = '#1c1826';
const CREAM = '#f7efdd';
const SHADE = '#e2d3b4';
const GOLD = '#ffcf6b';
const ORANGE = '#d2792a';
const PINK = '#dd5f98';
const ROSE = '#f3a9c4';
const VIOLET = '#8257d6';
const LILAC = '#bda4ee';
const BLUE = '#2b93cf';
const SKY = '#a5daf0';
const TEAL = '#4f8f97';
const GREEN = '#6fa958';
const LEAF = '#3f7a45';
const RED = '#cf4640';
const BROWN = '#a8501f';
const DARK = '#6b3216';
const WOOD = '#cf9250';
const GREY = '#aaa6b8';
const SLATE = '#575169';

/** A path; ink outline unless told otherwise, and no outline at width 0. */
const p = (d: string, fill = 'none', w = 4, ink = INK) => `<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="${w}"/>`;
/** An ellipse. */
const e = (x: number, y: number, rx: number, ry: number, fill = 'none', w = 4, ink = INK) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${ink}" stroke-width="${w}"/>`;
/** A circle. */
const c = (x: number, y: number, r: number, fill = 'none', w = 4, ink = INK) => e(x, y, r, r, fill, w, ink);
/** A dot of ink. */
const dot = (x: number, y: number, r = 2.6, fill = INK) => c(x, y, r, fill, 0);
/** A coloured rod with an ink outline on both sides. */
const rod = (d: string, colour: string, w = 5) => p(d, 'none', w + 6) + p(d, 'none', w, colour);
/** A short word on a sign, squeezed to a width so that any font fits. */
const word = (x: number, y: number, size: number, width: number, text: string, fill = INK) =>
  `<text x="${x}" y="${y}" font-size="${size}" textLength="${width}" lengthAdjust="spacingAndGlyphs" font-family="Londrina Solid, Impact, sans-serif" text-anchor="middle" fill="${fill}" stroke="none">${text}</text>`;
/** Several shapes moved or turned together. */
const g = (transform: string, ...shapes: string[]) => `<g transform="${transform}">${shapes.join('')}</g>`;

const cut = (shapes: string[]) => `<g stroke-linecap="round" stroke-linejoin="round">${shapes.join('')}</g>`;
const hand = (size: number, grip: [number, number], ...shapes: string[]): Prop => ({ art: cut(shapes), hold: 'hand', size, grip });
const floor = (size: number, ...shapes: string[]): Prop => ({ art: cut(shapes), hold: 'floor', size });
const over = (size: number, ...shapes: string[]): Prop => ({ art: cut(shapes), hold: 'over', size });
const behind = (size: number, ...shapes: string[]): Prop => ({ art: cut(shapes), hold: 'behind', size });

const HEART = 'M0 9 C-14 -1 -9 -11 -4 -10 Q-1 -9 0 -5 Q2 -10 5 -10 C11 -10 13 0 0 9Z';
const steam = (x: number, y: number) => p(`M${x} ${y} q-6 -5 0 -10 t0 -10`, 'none', 3.5, GREY);

/** One of the seven cobras: a neck from the middle below, a hood with a pale belly, and a head. */
const cobra = (turn: number, reach: number) => {
  const y = 92 - reach;
  return g(
    `rotate(${turn} 50 92)`,
    p(`M46 87 L45 ${y + 24} L55 ${y + 24} L54 87Z`, TEAL, 3),
    p(`M50 ${y + 3} C34 ${y + 3} 36 ${y + 20} 45 ${y + 29} L55 ${y + 29} C64 ${y + 20} 66 ${y + 3} 50 ${y + 3}Z`, TEAL, 3),
    p(`M50 ${y + 15} V${y + 27}`, 'none', 5, GOLD),
    e(50, y + 7, 6.5, 7, GREEN, 3),
    dot(47.4, y + 6, 1.5),
    dot(52.6, y + 6, 1.5),
  );
};

export const PROPS: Record<string, Prop> = {
  /** Offered at the Convergence, and nowhere else. */
  _degree: hand(
    1, [50, 90],
    p('M5 15 L95 13 L96 86 L4 88Z', WOOD), p('M13 23 L87 21 L88 78 L12 80Z', CREAM, 3),
    word(50, 39, 14, 62, 'MEDICAL DEGREE'), p('M24 47 H76 M29 54 H71', 'none', 2.5, SLATE), word(36, 71, 13, 26, 'M.D.'),
    p('M66 66 L61 84 L68 80 L72 86 L75 66Z', RED, 2.5), c(70, 64, 8, GOLD, 3), p('M66 64 l3 3 l5 -6', 'none', 2.5),
  ),
  _sockA: hand(
    1.25, [50, 92],
    p('M36 96 L34 56 Q14 52 12 34 Q12 12 38 12 Q66 10 70 30 L70 96Z', BLUE), p('M14 40 Q30 46 48 38', 'none', 4), p('M35 72 H70 M35 84 H70', 'none', 6, CREAM), c(30, 14, 8, CREAM, 3.5), c(48, 12, 8, CREAM, 3.5), dot(27, 15, 3.4), dot(45, 13, 3.4),
    p('M62 14 Q72 4 78 12 M66 20 Q78 14 82 24', 'none', 4, BROWN),
  ),
  _sockB: hand(
    1.25, [50, 92],
    p('M36 96 L34 56 Q14 52 12 34 Q12 12 38 12 Q66 10 70 30 L70 96Z', PINK), p('M14 38 Q30 50 50 36', 'none', 4), p('M35 72 H70 M35 84 H70', 'none', 6, GOLD), c(30, 14, 8, CREAM, 3.5), c(48, 12, 8, CREAM, 3.5), dot(31, 14, 3.4), dot(49, 12, 3.4),
    p('M58 12 Q80 8 80 40 M62 20 Q74 24 72 46', 'none', 5, INK),
  ),
  /** Pulled out to say how to work with them. */
  _phone: hand(
    0.95, [50, 84],
    p('M27 6 H73 Q80 6 80 13 V87 Q80 94 73 94 H27 Q20 94 20 87 V13 Q20 6 27 6Z', SLATE), p('M28 16 H72 V80 H28Z', CREAM, 3), p('M44 11 H56', 'none', 2.5, GREY), c(50, 87, 2.6, GREY, 0),
    c(50, 32, 9, GOLD, 3), p('M34 50 H66 V58 H34Z', GREEN, 2.5), p('M34 65 H66 V73 H34Z', SKY, 2.5),
  ),
  _butterfly: hand(
    1, [50, 60],
    p('M48 48 Q30 8 12 12 Q3 20 10 42 Q14 56 34 57 Q14 62 17 78 Q24 93 36 87 Q47 78 49 60Z', ORANGE), p('M52 48 Q70 8 88 12 Q97 20 90 42 Q86 56 66 57 Q86 62 83 78 Q76 93 64 87 Q53 78 51 60Z', ORANGE),
    p('M40 44 Q28 20 17 21 Q13 30 19 41 Q27 49 40 44Z M60 44 Q72 20 83 21 Q87 30 81 41 Q73 49 60 44Z', GOLD, 2.5), c(30, 74, 7, PINK, 2.5), c(70, 74, 7, PINK, 2.5),
    p('M48 34 Q46 18 36 11 M52 34 Q54 18 64 11', 'none', 3), p('M50 34 Q57 38 55 58 Q54 74 50 82 Q46 74 45 58 Q43 38 50 34Z', SLATE, 3.5), 
  ),
  _cookie: hand(
    0.5, [50, 80],
    p('M50 8 Q58 9 62 12 Q60 24 72 25 Q74 37 91 38 Q97 66 78 82 Q60 97 36 90 Q10 82 8 54 Q7 28 26 15 Q37 7 50 8Z', WOOD),
    p('M33 27 l9 3 l-4 8 l-8 -2Z M55 40 l9 2 l-3 8 l-9 -2Z M24 53 l9 1 l-2 9 l-9 -3Z M46 66 l10 1 l-3 8 l-9 -1Z M70 60 l8 2 l-3 8 l-8 -2Z', DARK, 3), dot(47, 21, 2, DARK), dot(41, 52, 2, DARK), dot(65, 77, 2, DARK), dot(31, 76, 2, DARK), dot(80, 50, 2, DARK),
  ),
  _book: hand(
    0.8, [50, 84],
    p('M20 80 Q18 91 28 91 L84 90 V76 H24Z', CREAM), p('M28 84 H82', 'none', 2.5, SLATE),
    p('M18 82 L17 17 Q17 8 27 8 L84 9 L84 78 L28 79 Q18 79 18 86', VIOLET), p('M30 9 V78', 'none', 3), p('M21 86 Q21 92 30 92 H86', 'none', 4), p('M39 18 L75 18 L75 69 L39 69Z', 'none', 2.5, LILAC),
  ),
  _tv: floor(
    0.9,
    p('M50 30 L31 8 M50 30 L71 9', 'none', 4), c(31, 9, 3, GOLD, 2.5), c(71, 9, 3, GOLD, 2.5), p('M25 84 L19 93 M75 84 L81 93', 'none', 6),
    p('M14 29 Q50 25 86 29 Q93 30 92 40 L91 78 Q91 86 83 86 L17 87 Q9 86 9 78 L8 39 Q8 30 14 29Z', ORANGE),
    p('M21 37 Q44 33 66 37 Q70 57 66 77 Q44 81 21 77 Q16 57 21 37Z', SKY, 3.5), c(80, 44, 5, CREAM, 3), c(80, 59, 5, CREAM, 3), p('M76 71 H85 M76 77 H85', 'none', 2.5),
  ),
  _mic: hand(
    0.8, [50, 84],
    rod('M50 62 V88', SLATE, 5), p('M24 38 V44 Q25 67 50 67 Q75 67 76 44 V38', 'none', 5), p('M32 92 H68', 'none', 6),
    p('M33 26 Q33 8 50 8 Q67 8 67 26 V41 Q67 58 50 58 Q33 58 33 41Z', GREY), p('M34 40 H66', 'none', 5, RED), p('M34 37 H66 M34 43 H66', 'none', 2.5), p('M42 17 V29 M50 15 V29 M58 17 V29', 'none', 3),
  ),
  _paper: hand(
    0.7, [50, 86],
    p('M18 9 L67 8 L83 24 Q80 58 82 91 L19 92 Q15 50 18 9Z', CREAM), p('M67 8 L66 25 L83 24Z', SHADE, 3),
    p('M28 24 q5 -5 9 0 t9 0 t9 0 M28 39 q5 -5 9 0 t9 0 t9 0 t9 0 t9 0 M28 53 q5 -5 9 0 t9 0 t9 0 t9 0 M28 67 q5 -5 9 0 t9 0 t9 0 t9 0 t9 0 M28 80 q5 -5 9 0 t9 0', 'none', 3, SLATE),
  ),
  adyashanti: floor(
    1.5,
    c(26, 73, 19, CREAM), c(75, 73, 19, CREAM),
    p('M26 55 V91 M8 73 H44 M75 55 V91 M57 73 H93', 'none', 1.5, GREY),
    rod('M26 73 L47 74 L66 45 L38 44 L47 74 M26 73 L38 44 L36 36 M75 73 L64 34', RED, 4),
    p('M26 34 Q36 28 47 33 Q38 37 28 38Z', INK, 3),
    p('M63 33 L79 32 Q88 34 85 42 Q82 48 75 45', 'none', 5),
    c(47, 74, 5, GOLD, 3),
  ),
  'ajahn-brahm': hand(
    0.95, [14, 74],
    p('M8 21 L91 18 Q94 50 92 79 L9 82 Q6 50 8 21Z', GOLD),
    p('M9 34 L92 31 L91 19 L8 21Z', VIOLET),
    c(29, 57, 15, CREAM),
    p('M20 49 L27 53 M38 48 L31 53 M22 66 Q29 58 36 65', 'none', 3.2),
    dot(25, 56, 2), dot(33, 56, 2),
    word(68, 55, 17, 40, 'LICENSE'), word(68, 74, 18, 40, 'GRUMPY', RED),
  ),
  'ajahn-chah': floor(
    1.15,
    p('M9 82 Q6 72 17 72 L84 71 Q95 73 91 82 Q95 93 82 93 L18 93 Q6 93 9 82Z', VIOLET),
    p('M20 83 Q50 88 81 82', 'none', 2.5, GOLD),
    p('M22 40 Q12 34 16 26 Q28 32 36 42 Q46 48 56 38 Q58 14 70 14 Q82 15 81 30 Q88 72 52 73 Q22 72 22 40Z', CREAM),
    p('M62 17 Q58 7 66 9 Q69 4 73 9 Q81 7 78 18Z', RED, 3),
    p('M81 25 L92 30 L81 34Z', ORANGE, 3), p('M77 35 Q83 45 76 45 Q71 43 75 35', RED, 2.5),
    p('M36 50 Q42 64 58 55', 'none', 3), dot(72, 25, 3),
  ),
  'ajahn-mun': hand(
    1.7, [50, 76],
    rod('M50 14 V91', WOOD, 4),
    p('M50 10 Q88 14 93 50 Q83 43 75 50 Q63 42 50 50 Q38 42 25 50 Q17 43 7 50 Q12 14 50 10Z', ORANGE),
    p('M50 11 Q28 22 25 49 M50 11 V49 M50 11 Q72 22 75 49', 'none', 2.5),
    c(50, 10, 3, GOLD, 3),
  ),
  'alan-watts': behind(
    2.6,
    p('M58 30 L60 9 L74 9 L75 30Z', RED), p('M60 16 H74', 'none', 4, CREAM),
    p('M31 47 L32 29 L82 28 L83 47Z', CREAM), p('M20 64 L21 46 L89 45 L88 64Z', GOLD),
    c(43, 38, 4, SKY, 2.5), c(57, 38, 4, SKY, 2.5), c(71, 38, 4, SKY, 2.5),
    p('M31 51 h9 v8 h-9Z M48 51 h9 v8 h-9Z M65 51 h9 v8 h-9Z', SKY, 2.5),
    p('M7 62 L93 61 Q90 80 80 90 L23 90 Q12 80 7 62Z', BLUE),
    p('M12 70 Q50 73 89 69', 'none', 3, CREAM),
    p('M7 84 Q14 76 21 84 Q28 91 36 84 Q43 76 50 84 Q58 91 65 84 Q72 76 79 84 Q86 91 93 83 L93 93 L7 93Z', SKY),
  ),
  'alma-campiani': hand(
    0.75, [78, 60],
    g(
      'translate(-1.7 0) scale(1.0)',
      steam(33, 28), steam(50, 28),
      p('M68 44 Q92 40 90 59 Q87 75 66 72', 'none', 12), p('M68 44 Q92 40 90 59 Q87 75 66 72', 'none', 5, PINK),
      p('M11 36 L71 35 Q74 70 63 88 Q42 94 21 88 Q9 70 11 36Z', PINK),
      p('M12 41 H70', 'none', 7, BROWN), p('M12 46 H70', 'none', 2.5),
      word(41, 81, 36, 18, '2', CREAM),
    ),
  ),
  'angelo-dilullo': hand(
    0.75, [78, 60],
    g(
      'translate(-1.7 0) scale(1.0)',
      g('translate(31 16) scale(.8)', p(HEART, PINK, 3)), g('translate(52 20) scale(.6)', p(HEART, PINK, 3)),
      p('M68 44 Q92 40 90 59 Q87 75 66 72', 'none', 12), p('M68 44 Q92 40 90 59 Q87 75 66 72', 'none', 5, CREAM),
      p('M11 36 L71 35 Q74 70 63 88 Q42 94 21 88 Q9 70 11 36Z', CREAM),
      p('M12 40 H70', 'none', 6, BROWN), p('M12 44 H70', 'none', 2.5),
      c(41, 67, 17, GOLD, 3), dot(35, 63), dot(47, 63), p('M32 70 Q41 80 50 70', 'none', 3),
    ),
  ),
  'arvis-joen-justi': hand(
    0.95, [50, 86],
    p('M58 50 Q66 26 88 20 Q95 42 72 60Z', GOLD), 
    c(28, 40, 15, RED), p('M28 27 Q28 18 34 15', 'none', 3), p('M33 20 Q42 12 45 21 Q39 25 33 20Z', GREEN, 2.5),
    c(52, 41, 15, ORANGE), c(67, 47, 8, VIOLET, 3), c(41, 52, 8, VIOLET, 3), 
    p('M8 54 Q50 60 92 53 Q88 82 64 86 L64 92 L36 92 L36 86 Q12 82 8 54Z', TEAL),
    p('M17 67 Q50 74 83 66', 'none', 3, CREAM),
  ),
  'atmananda-krishna-menon': hand(
    0.75, [20, 40],
    p('M69 13 l3 -7 M82 18 l7 -5 M85 30 l8 0', 'none', 3.5, GOLD),
    p('M8 34 L64 32 Q92 34 91 61 Q89 87 63 88 Q40 87 38 62 L36 52 L8 52Z', GREY),
    p('M43 33 L48 48 L60 48 L59 33Z', INK, 3), c(64, 64, 12, SLATE, 3), c(66, 66, 5, ORANGE, 2.5),
    c(18, 63, 9, 'none', 4), p('M9 43 H34', 'none', 2.5, CREAM),
  ),
  'bernadette-roberts': hand(
    0.9, [50, 11],
    p('M29 38 Q28 8 50 9 Q72 8 71 38', 'none', 4.5),
    p('M36 34 L41 23 L59 23 L64 34Z', TEAL), p('M26 34 H74 V42 H26Z', TEAL),
    p('M29 42 L71 42 Q77 62 70 80 L30 80 Q23 62 29 42Z', CREAM),
    p('M50 47 Q64 62 57 74 Q50 80 43 74 Q36 63 50 47Z', GOLD, 3), p('M50 62 Q55 68 50 74 Q46 69 50 62Z', ORANGE, 0),
    p('M23 80 H77 L80 92 H20Z', TEAL),
  ),
  'bhausaheb-maharaj': hand(
    0.6, [50, 12],
    p('M38 24 Q37 9 50 9 Q63 9 62 24', 'none', 5),
    p('M20 46 Q8 48 10 74 Q12 84 22 82 M80 46 Q92 48 90 74 Q88 84 78 82', BLUE),
    p('M20 90 Q15 22 50 21 Q85 22 80 90 Q50 95 20 90Z', ORANGE),
    p('M22 48 Q50 56 78 48', 'none', 3), p('M30 63 Q50 60 70 63 L69 84 Q50 87 31 84Z', GOLD, 3.5), p('M50 50 v8', 'none', 5, CREAM),
  ),
  bodhidharma: behind(
    3,
    p('M7 12 L93 9 L93 93 L7 93Z', BROWN),
    p('M7 12 L93 9 V24 L7 26Z', ORANGE, 0), p('M36 40 h29 v13 h-29Z M66 67 h27 v13 h-27Z M7 40 h13 v13 h-13Z', ORANGE, 0),
    p('M7 26 L93 24 M7 40 L93 38 M7 53 L93 53 M7 67 L93 66 M7 80 L93 80', 'none', 2.5),
    p('M28 12 V25 M64 11 V24 M46 26 V39 M80 25 V38 M20 27 V39 M35 40 V53 M65 39 V53 M20 54 V67 M50 53 V66 M80 53 V66 M35 67 V80 M66 67 V80 M50 80 V93 M20 80 V93', 'none', 2.5),
    p('M7 12 L93 9 L93 93 L7 93Z'),
  ),
  'britt-hartley': hand(
    0.95, [50, 88],
    p('M50 88 L7 42 Q24 12 50 11 Q76 12 93 42Z', CREAM),
    p('M50 86 L20 28 M50 86 L36 16 M50 86 L64 16 M50 86 L80 28', 'none', 2.5, SHADE),
    p('M24 38 Q50 18 76 38 M31 46 Q50 32 69 46', 'none', 3, SLATE),
    p('M50 88 L30 66 Q50 54 70 66Z', VIOLET),
    p('M45 62 L41 78 L50 72 L59 78 L55 62', RED, 2.5), c(50, 57, 8, GOLD, 3), c(50, 89, 3, INK, 2),
  ),
  buddhadasa: hand(
    1, [30, 74],
    g('rotate(38 50 50)', p('M46 50 L45 96 Q50 101 55 96 L54 50Z', GOLD), p('M42 34 H58 L56 52 H44Z', GREY), p('M42 34 Q35 14 50 0 Q51 9 57 16 Q63 25 58 34Z', PINK)),
    c(22, 21, 6, BLUE, 3), c(38, 14, 4, GOLD, 2.5),
  ),
  buddha: over(
    1.8,
    g(
      'translate(0 -2.1) scale(0.994)',
      cobra(-74, 43), cobra(74, 43), cobra(-49, 54), cobra(49, 54), cobra(-25, 68), cobra(25, 68), cobra(0, 83),
      p('M33 93 Q34 76 50 75 Q66 76 67 93Z', TEAL, 3), p('M42 83 H58 M40 89 H60', 'none', 3, GOLD),
    ),
  ),
  'byron-katie': hand(
    0.85, [24, 80],
    p('M17 9 L78 8 Q84 50 82 91 L19 92 Q15 50 17 9Z', CREAM),
    word(49, 32, 20, 52, 'IS IT TRUE?', RED),
    p('M27 41 h9 v9 h-9Z M27 57 h9 v9 h-9Z M27 73 h9 v9 h-9Z', GOLD, 2.5),
    p('M44 46 Q56 43 73 46 M44 62 Q58 64 71 61 M44 78 Q54 75 66 78', 'none', 3, SLATE),
  ),
  'carl-jung': hand(
    1, [79, 81],
    g(
      'translate(0 -0.5) scale(0.988)',
      rod('M60 62 L89 90', BROWN, 7),
      c(40, 40, 32, SLATE), c(40, 40, 25, '#3b364b', 2.5),
      p('M24 40 Q20 27 33 27 Q42 19 50 29 Q61 32 56 43 Q58 56 45 53 Q34 60 30 50 Q23 48 24 40Z', CREAM, 2.5), c(41, 40, 8, GOLD, 2.5),
    ),
  ),
  'chogyam-trungpa': hand(
    0.95, [50, 82],
    p('M50 64 Q44 40 60 24', 'none', 4.5, LEAF), p('M49 52 Q30 50 24 34 Q42 34 49 52Z', GREEN, 3),
    c(52, 18, 8, PINK, 3), c(67, 13, 7, PINK, 3), c(73, 26, 8, PINK, 3), c(58, 32, 8, PINK, 3), c(63, 22, 6, GOLD, 3),
    p('M38 62 L63 62 Q59 69 68 75 Q76 92 50 92 Q24 92 33 75 Q42 69 38 62Z', BLUE), p('M33 80 Q50 86 68 79', 'none', 3, CREAM),
  ),
  'chris-west': floor(
    1,
    p('M10 58 Q7 46 20 47 Q50 38 80 46 Q93 46 90 58 Q96 75 89 88 Q78 94 50 92 Q20 95 11 88 Q4 74 10 58Z', TEAL),
    p('M22 60 Q50 70 78 59', 'none', 3), p('M56 72 L75 69 L78 85 L59 87Z', GOLD, 2.5), p('M53 76 l6 0 M66 67 l1 6 M74 77 l7 -1 M67 83 l1 6', 'none', 2.5),
    p('M12 50 Q2 42 9 37 M15 48 Q12 38 20 36', 'none', 3, CREAM), p('M22 79 l10 5 M23 85 l8 -7', 'none', 2.5),
  ),
  'christina-guimond': floor(
    1.4,
    p('M27 58 L75 56 L93 86 L10 88 Z', PINK), p('M10 88 Q8 93 14 93 L88 92 Q94 91 93 86Z', '#a83d6e'),
    p('M34 65 L70 64 M27 77 L79 75', 'none', 2.5, ROSE),
    p('M14 50 l-5 6 l6 4 l-6 7 M86 48 l5 6 l-6 4 l6 7', 'none', 3.5, GOLD),
    p('M33 47 q5 -7 9 0 t9 0 t9 0 t9 0 M40 34 q4 -6 7 0 t7 0 t7 0', 'none', 3.5, GOLD),
  ),
  'dalai-lama': hand(
    0.8, [47, 82],
    p('M33 34 L36 8 L58 8 L61 34Z M33 64 L36 92 L58 92 L61 64Z', BROWN), 
    c(47, 50, 24, GOLD), c(47, 50, 17, CREAM, 2.5), p('M47 50 L46 39 M47 50 L55 55', 'none', 3.5),
    p('M67 37 L77 38 L73 27 L84 29 L80 17 L91 19 L88 9', 'none', 8), p('M67 37 L77 38 L73 27 L84 29 L80 17 L91 19 L88 9', 'none', 3.5, SKY), c(85, 63, 6, GREY, 3), dot(85, 63, 2),
  ),
  'daniel-ingram': hand(
    0.85, [50, 14],
    p('M19 56 Q15 13 50 13 Q85 13 81 56', 'none', 14), p('M19 56 Q15 13 50 13 Q85 13 81 56', 'none', 6, VIOLET),
    p('M12 52 Q24 46 34 53 L35 84 Q24 92 13 85 Q5 68 12 52Z M88 52 Q76 46 66 53 L65 84 Q76 92 87 85 Q95 68 88 52Z', SLATE),
    p('M34 55 Q41 68 35 82 M66 55 Q59 68 65 82', PINK, 3.5), p('M18 62 v13 M82 62 v13', 'none', 3.5, GOLD),
  ),
  dhammarato: hand(
    0.85, [50, 88],
    p('M14 18 L86 16 L88 90 L13 92Z', CREAM), p('M14 18 L86 16 L87 38 L14 39Z', RED),
    p('M32 9 v15 M68 8 v15', 'none', 7), p('M32 10 v13 M68 9 v13', 'none', 2.5, GREY),
    word(49, 71, 28, 60, 'TODAY'), p('M87 72 Q76 74 72 91 Z', SHADE, 3),
  ),
  dogen: hand(
    1.1, [78, 27],
    rod('M38 62 L90 11', GOLD, 5), p('M62 33 l7 7 M76 20 l6 6', 'none', 2.5),
    p('M11 48 Q30 40 49 49 L46 82 Q30 92 14 82Z', GOLD), e(30, 49, 19, 7, SKY, 3.5), p('M13 69 Q30 78 47 69', 'none', 2.5, ORANGE),
  ),
  'donald-hoffman': hand(
    0.95, [33, 72],
    p('M25 9 H41 L41 32 Q53 40 53 54 L52 92 H14 L13 54 Q13 40 25 32Z', BROWN), p('M24 9 H42 V17 H24Z', GOLD, 3), p('M14 56 H52 V76 H14Z', CREAM, 3),
    p('M50 50 l9 -3 M50 62 l8 1 M51 75 l9 3', 'none', 3),
    e(67, 63, 15, 20, GREEN, 3.5), p('M55 50 Q67 40 79 50 Q67 57 55 50Z', LEAF, 3), p('M67 54 V82', 'none', 2.5), p('M80 52 l8 -4 M82 64 h9 M80 75 l8 5', 'none', 3),
    p('M61 44 q-1 -8 -6 -9 M72 44 q1 -8 6 -9', 'none', 3), g('translate(76 20) rotate(8)', p(HEART, PINK, 3)),
  ),
  'douglas-harding': hand(
    0.85, [36, 66],
    p('M15 65 L70 14 Q86 14 91 35 L36 86 Q16 88 15 65Z', CREAM), g('rotate(-43 80 25)', e(80, 25, 10, 15, SLATE)),
    p('M27 58 L62 27', 'none', 2.5, SHADE), p('M46 78 Q42 58 32 50', 'none', 2.5),
  ),
  'eckhart-tolle': behind(
    2.3,
    g(
      'translate(1.3 1.2) scale(0.972)',
      p('M19 40 L16 93 M81 40 L84 93 M27 74 V92 M73 74 V92', 'none', 7),
      p('M8 35 L92 33 L92 42 L8 44Z M8 48 L92 47 L92 56 L8 57Z', GREEN), p('M7 66 L93 65 L94 75 L6 76Z', GREEN),
      p('M16 62 Q8 56 10 50 M84 62 Q92 56 90 50', 'none', 4), dot(19, 39), dot(81, 38), dot(19, 53), dot(81, 52),
    ),
  ),
  'eli-jaxon-bear': hand(
    1.6, [52, 91],
    p('M27 45 Q30 74 52 91 M74 56 Q72 76 52 91', 'none', 5.5), p('M27 45 Q30 74 52 91 M74 56 Q72 76 52 91', 'none', 2, CREAM),
    p('M26 7 L45 24 L27 47 L8 25Z', PINK), p('M26 7 L27 47 M8 25 L45 24', 'none', 2.5),
    p('M74 18 L92 35 L74 58 L56 36Z', GOLD), p('M74 18 V58 M56 36 L92 35', 'none', 2.5),
    p('M29 56 l-8 -4 l1 9Z M29 56 l9 -3 l-2 9Z', BLUE, 2.5), p('M72 68 l-8 -4 l1 9Z M72 68 l9 -3 l-2 9Z', VIOLET, 2.5),
  ),
  'erik-ireland': hand(
    // The blade points outward, well away from the body.
    1.6, [42, 38],
    g(
      'translate(100 0) scale(-1 1)',
      p('M66 9 L36 78 Q32 87 9 82 L8 91 Q38 97 46 82 L75 13Z', WOOD), p('M26 84 L24 93 L10 91 L11 83Z', INK, 2),
      p('M66 9 L58 27 L67 31 L75 13Z', INK, 3), p('M61 26 l8 3 M63 20 l8 3', 'none', 2.5, GREY),
      p('M54 8 Q46 15 48 25 M44 6 Q33 16 37 30 M83 17 Q87 27 80 35 M91 14 Q97 31 86 43', 'none', 3.5, GOLD),
    ),
  ),
  eshwar: hand(
    0.95, [50, 80],
    p('M44 60 L43 88 Q50 96 57 88 L56 60Z', VIOLET), e(50, 36, 28, 29, VIOLET), e(50, 36, 20, 21, SKY, 3),
    p('M38 38 L52 22 M46 46 L62 28', 'none', 4, CREAM), c(50, 78, 2.5, GOLD, 2),
  ),
  'francis-lucille': hand(
    0.9, [89, 56],
    p('M20 52 Q7 48 8 58 Q9 66 20 64 M80 52 Q93 48 92 58 Q91 66 80 64', 'none', 5),
    p('M18 45 L82 45 Q84 78 76 87 Q50 93 24 87 Q16 78 18 45Z', BLUE), p('M26 58 Q26 72 30 80', 'none', 3.5, SKY),
    p('M13 45 Q18 22 50 21 Q82 22 87 45Z', SKY), p('M13 45 H87', 'none', 5), c(50, 15, 6, ORANGE),
  ),
  gangaji: behind(
    2.6,
    g(
      'translate(0 -0.4) scale(0.983)',
      p('M14 93 L14 9 L86 8 L86 93Z', WOOD), p('M24 93 V19 H76 V93Z', GOLD),
      p('M76 19 L38 25 L37 95 L76 93Z', TEAL), p('M68 29 L46 32 V52 L68 51Z M68 60 L46 61 V84 L68 83Z', '#3b727b', 2.5), c(43, 57, 3.5, GOLD, 2.5),
    ),
  ),
  gaudapada: floor(
    0.9,
    p('M9 91 Q4 72 18 60 Q22 38 44 35 Q66 28 76 48 Q94 60 91 80 Q93 91 84 93 L16 93Z', GREY),
    p('M42 45 Q32 48 30 57 M70 57 L64 68 L72 76 M22 74 l6 4', 'none', 3), p('M16 91 Q46 86 88 88', 'none', 3, SLATE),
  ),
  'geshe-dorji-damdul': floor(
    1.6,
    p('M27 66 L16 93 M73 66 L84 93 M50 66 V90', 'none', 6), p('M27 66 L17 91 M73 66 L83 91', 'none', 2.5, WOOD),
    p('M8 11 L92 9 L92 68 L8 70Z', WOOD), p('M16 19 L84 17 L84 60 L16 62Z', '#35594f', 3),
    p('M25 30 Q34 26 47 30 M25 41 H42 M25 51 Q32 49 38 51', 'none', 3, CREAM), p('M56 41 L62 49 L76 27', 'none', 4.5, GOLD),
    p('M56 66 h14 v6 h-14Z', CREAM, 2.5),
  ),
  'greg-goode': floor(
    1.5,
    c(26, 73, 19, CREAM), c(75, 73, 19, CREAM), p('M26 55 V91 M8 73 H44 M75 55 V91 M57 73 H93', 'none', 1.5, GREY),
    rod('M26 73 L48 74 L68 48 Q50 62 36 48 L48 74 M26 73 L36 48 L34 38 M75 73 L65 28 L53 25', TEAL, 4),
    p('M23 36 Q34 29 46 35 Q36 41 25 40Z', BROWN, 3), p('M53 25 L48 26', 'none', 6),
    p('M72 34 L93 33 L90 49 L75 50Z', WOOD, 3), p('M73 41 H91 M82 34 V49', 'none', 2),
    c(79, 26, 5, PINK, 2.5), c(88, 25, 5, GOLD, 2.5), p('M55 28 Q53 40 60 38 Q64 44 57 47', 'none', 2.5, RED), c(48, 74, 5, GOLD, 3),
  ),
  hafez: hand(
    0.85, [50, 72],
    p('M46 58 L46 80 Q28 82 28 92 L72 92 Q72 82 54 80 L54 58Z', GOLD),
    p('M23 20 L77 20 Q82 60 50 61 Q18 60 23 20Z', GOLD), e(50, 21, 27, 8, '#a0274f', 3.5), c(50, 70, 5, PINK, 3),
    p('M31 38 Q50 45 69 38', 'none', 3, ORANGE), p('M70 9 q6 7 0 9 q-6 -2 0 -9Z', '#a0274f', 2.5),
  ),
  hakuin: hand(
    1, [66, 34],
    p('M8 78 Q18 63 32 76 Q46 91 58 78 Q70 66 90 74 Q74 76 62 87 Q46 97 28 86 Q18 80 8 78Z', INK, 2, CREAM),
    rod('M42 60 L82 11', WOOD, 5), p('M48 63 L36 53 Q26 62 22 77 Q38 76 48 63Z', SLATE, 3.5), p('M35 54 L49 65', 'none', 5, RED),
  ),
  'harada-daiun': floor(
    1.2,
    p('M10 54 Q8 23 28 23 Q48 23 46 54 M54 54 Q52 23 72 23 Q92 23 90 54', 'none', 4),
    p('M7 53 L48 53 L43 91 Q28 95 13 91Z M52 53 L93 53 L87 91 Q72 95 57 91Z', WOOD),
    e(27.5, 53, 20, 6, SKY, 3.5), e(72.5, 53, 20, 6, SKY, 3.5),
    p('M10 72 Q28 77 45 72 M55 72 Q72 77 90 72', 'none', 5), p('M11 72 Q28 77 44 72 M56 72 Q72 77 89 72', 'none', 1.8, GREY),
    p('M50 38 q5 7 0 9 q-5 -2 0 -9Z', BLUE, 2.5),
  ),
  huineng: floor(
    1,
    p('M36 27 Q22 9 34 13 Q42 7 50 12 Q58 7 66 13 Q78 9 64 27Z', CREAM),
    p('M36 27 Q6 46 12 82 Q14 94 28 93 L74 93 Q88 93 88 80 Q92 46 64 27Z', CREAM), p('M34 27 Q50 32 66 27', 'none', 6, BROWN),
    word(50, 74, 32, 48, 'RICE', RED), p('M22 60 Q23 52 29 46 M78 58 Q76 50 72 46', 'none', 2.5),
  ),
  'jakusho-kwong': hand(
    0.8, [30, 80],
    p('M84 46 Q97 46 92 58 Q88 68 80 66', 'none', 5),
    p('M9 38 L43 33 L36 46 L47 54 L38 68 L46 88 Q16 88 9 38Z', TEAL),
    p('M55 27 L88 36 Q90 74 60 86 L53 67 L62 53 L51 44Z', TEAL),
    p('M14 50 L38 46 M64 46 L87 48', 'none', 3, CREAM), p('M44 16 L52 10 L56 19Z M69 12 L78 17 L70 22Z', TEAL, 3),
    p('M30 23 l-5 -7 M89 25 l4 -7', 'none', 3, GOLD),
  ),
  'jean-klein': hand(
    0.95, [50, 84],
    rod('M36 12 V44 Q36 60 50 60 Q64 60 64 44 V12 M50 60 V88', SKY, 6), 
    p('M25 17 Q18 30 25 43 M14 13 Q3 30 14 48 M75 17 Q82 30 75 43 M86 13 Q97 30 86 48', 'none', 3.5, GOLD),
  ),
  'jeff-foster': hand(
    0.85, [50, 84],
    p('M22 37 L10 20 L32 12 L42 30 M78 37 L91 21 L70 11 L60 30', GOLD), p('M22 37 L36 27 L66 27 L78 37Z', DARK),
    p('M20 37 L80 37 L75 91 L26 92Z', RED), p('M21 47 L79 47 L77 65 L23 65Z', CREAM, 3), word(50, 62, 16, 48, 'NUGGETS'),
    p('M44 79 Q50 73 57 79', 'none', 3, CREAM), dot(44, 72, 2.5, CREAM), dot(57, 72, 2.5, CREAM),
  ),
  'jiddu-krishnamurti': floor(
    1.8,
    p('M45 93 L46 10 Q50 6 54 10 L55 93Z', WOOD),
    p('M16 18 L82 16 L93 27 L82 38 L17 39Z', CREAM), p('M84 47 L18 47 L7 58 L18 69 L84 67Z', GOLD),
    dot(50, 22, 2), dot(50, 34, 2), dot(50, 52, 2), dot(50, 63, 2), p('M30 93 Q34 83 38 91 Q44 82 50 91 Q58 82 61 91 Q68 85 70 93Z', GREEN, 3),
  ),
  'jill-bolte-taylor': hand(
    1.4, [68, 32],
    p('M54 48 L80 18 L85 23 L60 54Z', DARK), p('M78 17 L87 7 L94 14 L86 24Z', WOOD, 3.5),
    p('M50 44 Q38 36 30 48 Q26 54 17 56 Q3 64 10 80 Q19 95 34 91 Q45 87 47 77 Q49 72 57 69 Q68 60 60 51Z', ORANGE),
    c(41, 62, 8, INK, 3), p('M22 74 L30 82', 'none', 5), p('M27 77 L82 17', 'none', 2, CREAM),
  ),
  'jim-newman': behind(
    2.9,
    p('M7 93 V28 H93 V93 H80 V42 H20 V93Z', RED), p('M20 42 Q33 60 21 82 L20 93 H7 V42Z M80 42 Q67 60 79 82 L80 93 H93 V42Z', PINK, 3),
    p('M12 9 L88 8 L89 31 L11 32Z', GOLD), word(50, 28, 20, 60, 'CINEMA'),
    p('M20 39 Q27 50 35 39 Q42 50 50 39 Q58 50 65 39 Q73 50 80 39 V34 H20Z', RED, 3),
    p('M23 93 V84 Q30 77 37 84 V93 M42 93 V84 Q50 77 57 84 V93 M63 93 V84 Q70 77 77 84 V93', VIOLET, 3), p('M7 93 H93', 'none', 4),
  ),
  'joan-tollifson': hand(
    1.7, [62, 40],
    rod('M80 10 L48 56', WOOD, 5),
    p('M36 54 Q8 60 9 88 Q14 95 20 88 Q24 97 31 89 Q36 97 43 89 Q49 97 55 88 Q63 94 66 86 Q72 74 58 66Z', CREAM),
    p('M36 60 Q20 68 20 87 M42 63 Q31 72 31 88 M48 66 Q41 76 43 88 M54 68 Q52 78 55 87', 'none', 2.8, TEAL),
    p('M36 49 L61 65 L56 73 L31 57Z', BLUE), p('M79 74 q7 9 0 12 q-7 -3 0 -12Z M88 58 q5 7 0 9 q-5 -2 0 -9Z', SKY, 2.5),
  ),
  'john-of-the-cross': over(
    1.5,
    p('M18 58 Q5 55 8 42 Q11 31 24 33 Q28 12 48 14 Q62 14 67 27 Q82 22 88 36 Q97 52 80 59Z', SLATE), p('M24 46 Q32 38 40 45 M56 34 Q65 34 68 42', 'none', 3, GREY),
    p('M52 53 L41 72 L50 72 L44 91 L64 66 L54 66 L62 53Z', GOLD, 3.5),
    p('M24 68 q6 9 0 11 q-6 -2 0 -11Z M33 81 q6 9 0 11 q-6 -2 0 -11Z M76 67 q6 9 0 11 q-6 -2 0 -11Z M68 81 q6 9 0 11 q-6 -2 0 -11Z', SKY, 2.5),
  ),
  'josh-putnam': hand(
    0.9, [74, 84],
    p('M32 13 L88 18 L82 92 L28 88Z', SHADE), p('M23 11 L81 11 L80 89 L22 89Z', CREAM),
    p('M23 11 L16 33 Q42 28 72 36 L81 11Z', VIOLET), word(48, 27, 15, 38, 'SCRIPT', CREAM), dot(30, 17, 2.2, GOLD), dot(73, 17, 2.2, GOLD),
    p('M80 74 Q70 75 66 89Z', SHADE, 3),
  ),
  kabir: floor(
    1.6,
    g(
      'translate(2.8 3.2) scale(0.942)',
      p('M12 93 V12 M88 93 V12 M7 93 H20 M80 93 H93', 'none', 9), p('M12 91 V14 M88 91 V14', 'none', 4, WOOD),
      p('M24 18 V80 M33 18 V80 M42 18 V80 M50 18 V80 M58 18 V80 M67 18 V80 M76 18 V80', 'none', 3, CREAM),
      p('M20 47 H80 V79 H20Z', PINK, 3), p('M20 55 H80', 'none', 4, GOLD), p('M21 70 L30 62 L40 70 L50 62 L60 70 L70 62 L79 70', 'none', 3.5, CREAM),
      p('M7 12 H93 V22 H7Z M9 78 H91 V87 H9Z', WOOD, 3.5), p('M32 38 Q50 30 68 38 Q50 46 32 38Z', BLUE, 3),
    ),
  ),
  karuna: hand(
    0.85, [50, 14],
    p('M34 30 V18 Q34 12 41 12 H59 Q66 12 66 18 V30', 'none', 10), p('M34 30 V18 Q34 12 41 12 H59 Q66 12 66 18 V30', 'none', 4, GREY),
    p('M50 92 C8 68 1 42 16 30 Q35 20 50 39 Q65 20 84 30 C99 42 92 68 50 92Z', RED), p('M11 51 Q50 57 89 51', 'none', 3.5),
    p('M42 47 h16 v14 h-16Z', GOLD, 3), p('M21 38 Q25 34 31 36', 'none', 4, ROSE),
  ),
  'kat-van-oudheusden': hand(
    1, [50, 88],
    e(50, 84, 43, 8, SKY), p('M12 43 L88 37 L88 78 L14 80Z', GOLD), p('M12 43 L88 37 V48 L12 54Z', PINK, 3), p('M13 62 L88 58 V67 L14 71Z', PINK, 3),
    p('M12 43 Q34 24 74 22 Q88 27 88 37Z', ROSE), p('M12 47 Q15 62 21 52 Q27 66 34 51 Q40 60 46 50 Q54 62 60 48 Q68 58 74 47 Q82 56 88 45', PINK, 3),
    c(60, 21, 9, RED, 3.5), p('M61 13 Q63 7 71 8', 'none', 3), dot(57, 18, 2, CREAM),
  ),
  'kevin-schanilec': hand(
    0.9, [50, 88],
    p('M16 15 L84 14 L86 92 L15 93Z', BROWN), p('M23 23 L77 22 L78 85 L22 86Z', CREAM, 3), p('M36 24 V15 H43 Q44 7 50 7 Q57 7 57 15 H64 V24Z', GREY, 3.5),
    ...[31, 42, 53, 64, 75].flatMap((y) => [p(`M31 ${y} h8 v7 h-8Z M56 ${y} h8 v7 h-8Z`, GOLD, 2.2)]),
    p('M32 33 l3 4 l8 -10 M32 44 l3 4 l8 -10 M32 55 l3 4 l8 -10 M32 66 l3 4 l8 -10', 'none', 3.2, LEAF),
  ),
  kogen: hand(
    1, [12, 82],
    p('M20 18 L82 16 Q86 16 86 21 L85 66 L17 67 L16 22 Q16 18 20 18Z', SLATE), p('M24 25 L78 24 L77 59 L25 60Z', SKY, 3),
    p('M17 67 L85 66 L94 82 Q94 87 89 87 L11 88 Q6 87 7 82Z', GREY), p('M23 74 H79', 'none', 3.5), p('M43 81 H58', 'none', 3),
    p('M34 36 V48', 'none', 4), p('M41 36 V48', 'none', 2.5, BLUE),
  ),
  laozi: floor(
    1.7,
    p('M31 72 V93 H42 V74 M48 74 V93 H57 V74 M67 74 V91 H76 V72 M80 66 V93 H89 V60', SLATE),
    p('M26 45 Q46 34 74 38 Q92 40 91 62 Q88 78 66 79 L36 78 Q26 74 26 45Z', SLATE), p('M90 48 Q96 60 92 72', 'none', 4),
    p('M20 42 Q6 34 9 17 Q17 28 30 32 Q43 28 51 16 Q54 34 40 43Z', CREAM, 3.5),
    p('M18 39 Q30 34 41 39 Q43 55 37 66 Q29 73 21 66 Q15 54 18 39Z', SLATE), p('M20 60 Q29 55 38 60 Q38 70 29 71 Q21 70 20 60Z', ROSE, 3), dot(25, 49, 2.6, CREAM), dot(35, 49, 2.6, CREAM), dot(26, 64, 1.8), dot(33, 64, 1.8),
    p('M42 42 l9 1 l-6 6Z', SLATE, 3),
  ),
  linji: hand(
    1, [45, 78],
    p('M30 60 L38 88 L51 85 L46 58Z', SLATE), p('M12 47 Q7 57 14 65 L33 62 L68 80 L62 19 L32 43Z', RED), p('M32 43 L34 62', 'none', 3),
    e(66, 49, 9, 31, CREAM), e(67, 49, 3.5, 11, GOLD, 3), p('M83 32 l8 -7 M85 49 h8 M83 66 l8 6', 'none', 4.5, GOLD),
  ),
  'lisa-cairns': hand(
    1, [50, 90],
    c(56, 34, 16, CREAM), c(38, 42, 14, ROSE), c(68, 47, 13, CREAM, 3.5), p('M44 25 Q50 12 65 18 Q74 26 71 38 Q66 31 62 38 Q57 27 52 35 Q48 25 44 25Z', BROWN, 3),
    p('M12 68 Q10 47 32 54 Q46 60 44 74Z', GOLD), p('M88 68 Q92 49 70 55 Q55 60 56 74Z', GOLD), p('M31 74 Q32 57 50 57 Q68 57 69 74Z', ORANGE),
    p('M20 62 l4 3 M30 60 l3 4 M44 65 l4 2 M56 65 l3 3 M76 61 l3 4', 'none', 2.5, BROWN),
    p('M7 71 H93 Q86 90 66 91 H34 Q14 90 7 71Z', BLUE), p('M20 79 Q50 84 80 79', 'none', 3, CREAM),
  ),
  'lisette-larkins': behind(
    2.4,
    p('M22 57 L47 54 L43 67 L52 76 L44 93 L7 93Z', WOOD), p('M53 51 L79 57 L93 88 L54 93 L61 77 L53 67Z', GOLD),
    p('M17 70 L44 67 M12 81 L49 80 M33 56 L27 93 M54 66 L83 67 M59 80 L88 79 M66 54 L73 90', 'none', 2.5),
    p('M13 60 l-6 -8 l8 -5 l-6 -9 M87 57 l6 -8 l-8 -5 l6 -9 M26 46 l-6 -7 l8 -5 l-6 -8 M74 45 l6 -7 l-8 -5 l6 -8', 'none', 4, PINK),
    p('M42 45 l5 -9 l5 7Z M57 38 l7 -5 l1 8Z M35 31 l6 -3 l1 6Z', WOOD, 3),
  ),
  'loch-kelly': hand(
    0.75, [50, 84],
    p('M30 8 L70 7 Q78 8 78 16 L79 84 Q79 92 71 92 L30 93 Q22 92 22 84 L21 17 Q22 8 30 8Z', VIOLET),
    p('M30 15 H48 Q51 15 51 19 V39 Q51 43 47 43 H31 Q28 43 28 39 V19 Q28 15 30 15Z', LILAC, 3), c(39, 23, 5.5, INK, 2), c(39, 36, 5.5, INK, 2), dot(63, 20, 3.5, GOLD),
    p('M40 66 Q50 74 60 66 M40 60 l-3 -2 M60 60 l3 -2', 'none', 3.2, LILAC),
  ),
  longchenpa: floor(
    1.1,
    g(
      'translate(0 2.1) scale(0.978)',
      p('M34 38 Q28 24 20 14 M47 36 Q46 20 46 8 M60 38 Q68 24 78 14', 'none', 4, ORANGE),
      p('M20 7 q9 5 8 13 q-9 -3 -8 -13Z M16 17 q12 1 14 11 q-11 0 -14 -11Z M46 5 q7 8 0 15 q-7 -7 0 -15Z M46 20 q8 7 1 14 q-9 -6 -1 -14Z M78 7 q-9 5 -8 13 q9 -3 8 -13Z M82 17 q-12 1 -14 11 q11 0 14 -11Z', GOLD, 2.5),
      p('M22 42 Q8 66 13 84 Q15 93 28 93 L74 93 Q88 92 87 82 Q90 62 77 42Z', WOOD), p('M20 39 Q48 30 79 39 Q83 47 77 50 Q49 43 22 50 Q15 47 20 39Z', '#e3b276'),
      p('M50 58 V82 M50 66 Q42 65 40 58 M50 66 Q58 65 60 58 M50 76 Q42 75 40 68 M50 76 Q58 75 60 68', 'none', 3.5, DARK),
    ),
  ),
  'mahasi-sayadaw': hand(
    0.75, [50, 82],
    p('M40 24 V10 H58 V24Z', RED), c(50, 56, 35, GREY), p('M82 38 Q95 35 92 48 Q88 54 84 52', SLATE, 3.5),
    p('M23 43 H77 V67 H23Z', CREAM), p('M36.500 43 V67 M50 43 V67 M63.500 43 V67', 'none', 2.5),
    word(30, 62, 17, 8, '0'), word(43, 62, 17, 8, '1'), word(57, 62, 17, 8, '0'), word(70, 62, 17, 8, '8'), p('M36 78 Q50 84 64 78', 'none', 3, CREAM),
  ),
  'maria-schonfeld': behind(
    2.6,
    g(
      'translate(1.8 3.6) scale(0.962)',
      p('M54 20 H92 V93 H54Z', SKY), p('M54 78 Q62 70 70 78 T92 76 V93 H54Z', BLUE, 3),
      p('M61 43 Q58 31 66 25 Q68 34 76 40Z', GREY, 3.5), p('M46 76 Q50 44 66 39 Q80 37 85 52 L93 61 Q90 67 81 64 Q70 64 64 82Z', GREY, 3.5), p('M56 80 Q62 62 74 62 Q68 68 64 80Z', CREAM, 0),
      p('M67 59 Q76 66 73 76 Q64 72 62 64Z', GREY, 3), dot(77, 52, 2.8), p('M90 61 Q83 61 79 58', 'none', 2.5), p('M54 85 Q62 78 70 84 T92 82 V93 H54Z', BLUE, 3),
      p('M9 15 H56 Q50 40 55 60 Q51 80 56 93 L7 93 Q12 50 9 15Z', PINK), p('M20 18 Q25 55 18 91 M32 18 Q35 55 31 91 M44 18 Q42 55 45 91', 'none', 3, '#9d3468'),
      p('M8 12 H92', 'none', 9), p('M8 12 H92', 'none', 3.5, GOLD),
    ),
  ),
  marpa: floor(
    1.6,
    g(
      'translate(3.3 6.9) scale(0.927)',
      p('M58 74 L82 72 Q80 90 60 93 L49 93 Q56 84 58 74Z', GREY),
      p('M8 32 Q18 32 24 42 Q36 66 62 74', 'none', 12), p('M8 32 Q18 32 24 42 Q36 66 62 74', 'none', 6, WOOD), p('M42 63 Q66 48 93 52', 'none', 11), p('M42 63 Q66 48 93 52', 'none', 5, WOOD),
      p('M10 67 H32 L31 93 H11Z', GOLD), p('M32 73 Q42 73 40 82 Q38 88 32 86', 'none', 4), p('M11 67 q3 -6 8 -3 q5 -5 9 0 q5 0 4 4', CREAM, 3),
      p('M12 62 Q12 47 21 48 Q31 46 32 62Z', VIOLET, 3.5), p('M6 63 Q21 58 38 63', 'none', 5),
      p('M50 93 H93', 'none', 4, BROWN),
    ),
  ),
  'meister-eckhart': floor(
    1.4,
    p('M40 62 H60 V93 H40Z', DARK), p('M28 93 Q30 84 50 84 Q70 84 72 93Z', DARK), p('M14 34 L86 33 L84 70 L16 71Z', WOOD), p('M8 25 L92 24 L89 37 L11 38Z', BROWN),
    p('M40 31 H60', 'none', 5), c(50, 15, 8, GOLD, 3.5), p('M50 12 v6', 'none', 2.5), word(50, 62, 20, 42, 'POOR'), dot(22, 45, 2), dot(78, 45, 2), dot(22, 63, 2), dot(78, 63, 2),
  ),
  'michael-taft': hand(
    1, [50, 84],
    rod('M50 62 V88', SLATE, 5), p('M24 38 V44 Q25 67 50 67 Q75 67 76 44 V38', 'none', 5), p('M32 92 H68', 'none', 6),
    p('M33 26 Q33 8 50 8 Q67 8 67 26 V41 Q67 58 50 58 Q33 58 33 41Z', GOLD), p('M34 36 H66', 'none', 6), p('M42 17 V29 M50 15 V29 M58 17 V29', 'none', 3), p('M42 46 h16', 'none', 3, ORANGE),
  ),
  'michaela-carlin': hand(
    0.95, [50, 28],
    g(
      'translate(0.8 2.8) scale(0.978)',
      p('M50 5 V13 M20 12 L27 22 M80 12 L73 22 M7 34 L14 39 M93 34 L86 39', 'none', 4.5, GOLD),
      p('M37 42 V31 Q37 25 44 25 H56 Q63 25 63 31 V42', 'none', 5),
      p('M13 58 Q13 38 32 38 L68 38 Q87 38 87 58Z', TEAL), p('M13 58 L87 58 L85 65 L15 65Z', '#fff3a8', 3), p('M12 65 H88 L87 92 H13Z', TEAL), p('M43 58 h14 v14 h-14Z', GOLD, 3), g('translate(28 79) scale(.7)', p(HEART, PINK, 3)), g('translate(72 79) scale(.7)', p(HEART, PINK, 3)),
    ),
  ),
  milarepa: hand(
    0.95, [50, 88],
    p('M50 56 Q48 30 50 16 M34 56 Q28 38 22 30 M66 56 Q72 38 78 30', 'none', 4, LEAF),
    p('M50 6 L57 14 L63 16 L59 23 L62 30 L54 32 L50 42 L46 32 L38 30 L41 23 L37 16 L43 14Z', GREEN, 3),
    p('M14 17 L23 19 L30 17 L31 26 L38 32 L33 38 L36 48 L25 44 L16 45 L17 36 L9 31 L15 26Z', GREEN, 3), p('M86 17 L77 19 L70 17 L69 26 L62 32 L67 38 L64 48 L75 44 L84 45 L83 36 L91 31 L85 26Z', GREEN, 3),
    p('M50 12 V32 M19 23 L30 41 M81 23 L70 41', 'none', 2.2, LEAF),
    p('M15 54 H85 Q92 76 76 91 H24 Q8 76 15 54Z', SLATE), p('M12 54 H88', 'none', 9), p('M13 54 H87', 'none', 3.5, GREY), p('M24 66 Q23 74 28 81', 'none', 3.5, GREY),
  ),
  'mingyur-rinpoche': hand(
    0.9, [16, 72],
    g('rotate(-8 50 50)', p('M9 27 H91 V42 Q82 50 91 58 V74 H9 V58 Q18 50 9 42Z', GOLD), p('M66 30 V72', 'none', 2.5),
    p('M24 38 H40 V46 H54 Q61 48 60 62 H24Z', RED, 3), p('M29 42 h6 v7 h-6Z', SKY, 2), p('M50 46 V38 H55 V46', INK, 2), c(32, 63, 4, SLATE, 2.5), c(44, 63, 4, SLATE, 2.5), c(55, 63, 4, SLATE, 2.5), word(75.5, 59, 24, 8, '1')),
  ),
  'mira-funk': hand(
    1.6, [60, 38],
    rod('M80 18 L42 61', WOOD, 5), p('M71 10 L88 25', 'none', 11), p('M71 10 L88 25', 'none', 5, RED),
    p('M31 51 L54 71 Q46 90 11 92 Q12 60 31 51Z', GREY), p('M41 63 L25 79', 'none', 3), p('M10 92 Q20 78 38 85 Q50 86 52 92Z', DARK, 3),
  ),
  mooji: hand(
    1.1, [30, 71],
    g(
      'translate(0 0.9) scale(0.947)',
      p('M22 92 L42 44 L66 34', 'none', 14), p('M22 92 L42 44 L66 34', 'none', 8, CREAM), p('M23 86 l7 3 M28 74 l7 3 M33 62 l7 3 M38 50 l7 4 M50 37 l3 7 M60 33 l3 7', 'none', 4, PINK),
      c(72, 27, 3, SKY, 2.5),
      p('M54 26 Q44 22 50 14 Q56 5 65 9 Q75 3 82 11 Q93 12 91 21 Q89 30 79 27 Q70 33 64 27 Q58 30 54 26Z', SKY), p('M65 18 h1 M72 18 h1 M79 18 h1', 'none', 4),
    ),
  ),
  nagarjuna: floor(
    1.2,
    e(50, 82, 41, 11, GREEN), e(50, 68, 31, 10, GREEN), p('M12 84 Q50 97 88 83 M24 70 Q50 82 76 70', 'none', 3, GOLD),
    p('M42 66 Q30 50 34 34 Q32 9 52 9 Q74 9 71 30 Q68 42 56 43 Q54 54 62 66Z', GREEN),
    c(45, 25, 8.5, CREAM, 3.5), c(63, 25, 8.5, CREAM, 3.5), dot(47, 26), dot(64, 26), p('M48 37 Q54 40 61 37 M56 40 V48 l-3 4 M56 48 l4 3', 'none', 2.5, RED),
    p('M65 52 Q74 47 80 52 Q86 46 94 50 V68 Q87 64 80 70 Q73 65 65 70Z', CREAM, 3), p('M80 52 V69', 'none', 2.5),
  ),
  naropa: floor(
    1.1,
    g(
      'translate(2.2 -1.5) scale(1.0)',
      ...([[25, 82], [71, 82], [48, 60], [25, 82]] as const).slice(0, 3).map(([x, y]) => [p(`M${x - 17} ${y - 11} H${x + 14} Q${x + 21} ${y} ${x + 14} ${y + 11} H${x - 17} Q${x - 23} ${y} ${x - 17} ${y - 11}Z`, CREAM), e(x + 14, y, 5, 11, SHADE, 3), p(`M${x - 5} ${y - 11} V${y + 11}`, 'none', 7, RED)].join('')),
      p('M31 37 L31 47 Q48 55 66 47 L66 37Z', SLATE), p('M48 16 L89 29 L49 43 L9 30Z', VIOLET), p('M49 29 Q74 30 78 36 V48', 'none', 3, GOLD), p('M78 46 l-4 12 h8Z', GOLD, 2.5),
    ),
  ),
  'neem-karoli-baba': hand(
    1, [50, 18],
    p('M14 13 Q50 6 86 13 Q90 50 84 86 Q50 92 16 86 Q10 50 14 13Z', RED),
    p('M31 11 Q29 50 32 88 M68 11 Q71 50 67 88 M12 32 Q50 27 88 32 M13 64 Q50 69 87 64', 'none', 9, TEAL),
    p('M43 10 V89 M56 10 V89 M12 44 Q50 41 88 44 M12 53 Q50 53 88 53', 'none', 2.5, GOLD),
    p('M14 13 Q50 6 86 13 Q90 50 84 86 Q50 92 16 86 Q10 50 14 13Z'), p('M20 88 v5 M30 89 v4 M40 90 v3 M50 90 v3 M60 90 v3 M70 89 v4 M80 88 v5', 'none', 3, GOLD),
  ),
  'nisargadatta-maharaj': hand(
    0.75, [48, 82],
    g(
      'translate(0 1.7) scale(1.0)',
      ...[-20, -10, 0, 10, 20].map((a) => g(`rotate(${a} 50 88)`, p('M44 24 L56 24 L54 90 L46 90Z', a % 20 ? WOOD : '#b27a42', 3), p('M45 20 Q50 14 55 20 V28 H45Z', a === 0 ? ORANGE : DARK, 2.5))),
      p('M33 60 Q50 54 67 60 L64 72 Q50 67 36 72Z', RED, 3.5), p('M50 12 q-6 -4 0 -7', 'none', 3, GREY),
    ),
  ),
  osho: behind(
    3,
    p('M20 73 L27 61 Q28 59 32 59 L80 59 Q83 59 84 62 L88 73Z', SKY, 3.5), p('M32 60 V73 M41 60 V73 M50 60 V73 M59 60 V73 M68 60 V73 M77 60 V73', 'none', 2.5),
    p('M7 88 L7 77 Q8 73 14 73 L89 72 Q93 73 93 78 L93 88Z', VIOLET, 3.5), p('M9 80 H92', 'none', 2.5, GOLD),
    p('M32 74 V86 M41 74 V86 M50 74 V86 M59 74 V86 M68 74 V86', 'none', 1.8), c(19, 87, 6, SLATE, 3.5), c(82, 87, 6, SLATE, 3.5), dot(19, 87, 2, CREAM), dot(82, 87, 2, CREAM),
    p('M55 59 V44', 'none', 3), p('M56 43 Q64 38 72 43 T86 42 L86 51 Q78 55 71 51 T56 53Z', PINK, 3),
  ),
  padmasambhava: behind(
    2.4,
    p('M50 91 Q20 56 24 30 Q42 38 50 56 Q58 38 76 30 Q80 56 50 91Z', ROSE), p('M50 14 Q72 42 58 88 H42 Q28 42 50 14Z', ROSE),
    p('M50 92 Q22 88 7 48 Q32 48 46 90Z M50 92 Q78 88 93 48 Q68 48 54 90Z', PINK), p('M50 93 Q36 84 33 58 Q50 66 50 90 Q50 66 67 58 Q64 84 50 93Z', PINK),
    p('M8 86 Q26 72 50 88 Q74 72 92 86 Q74 93 50 93 Q26 93 8 86Z', GREEN), p('M50 26 V42', 'none', 3, CREAM), 
  ),
  'pamela-olson': hand(
    1, [46, 85],
    g(
      'translate(0.4 0.9) scale(0.952)',
      c(37, 60, 30, CREAM), c(37, 60, 20, SHADE, 2.5), p('M25 57 Q31 49 38 56 Q48 54 46 64 Q38 72 31 66 Q22 66 25 57Z', BROWN, 0), dot(50, 72, 2.5, BROWN), dot(27, 74, 2, BROWN), dot(43, 48, 2, BROWN),
      g('rotate(14 70 45)', p('M52 34 V10 L58 13 L63 8 L69 13 L75 8 L80 12 L89 9 V34Z', DARK), p('M52 24 H89 M64 12 V34 M77 11 V34', 'none', 2.5, WOOD), p('M50 33 H91 V80 H50Z', PINK), p('M50 33 l5 -5 l5 5 l5 -5 l5 5 l5 -5 l5 5 l5 -5 l6 5Z', GREY, 2.5), p('M57 48 H84 V64 H57Z', CREAM, 2.5), g('translate(70.500 56) scale(.6)', p(HEART, RED, 0))),
    ),
  ),
  papaji: hand(
    1.4, [72, 24],
    rod('M58 41 L84 10', RED, 6), p('M70 18 l6 5 M65 25 l6 5 M76 11 l6 5', 'none', 2.5),
    p('M46 36 L66 52 L32 90 Q21 95 13 88 Q6 80 13 72Z', WOOD), p('M53 47 L22 82', 'none', 3, '#e9c48f'), c(79, 76, 12, RED), p('M71 69 Q80 74 85 85', 'none', 2.5, CREAM),
  ),
  'pema-chodron': floor(
    1.4,
    g(
      'translate(0 -0.2) scale(0.962)',
      p('M22 60 L20 93 M39 60 L38 90 M66 58 L66 69', 'none', 10), p('M22 60 L20 91 M39 60 L38 88 M66 58 L66 67', 'none', 4, WOOD),
      p('M61 68 l3 6 l3 -4 l4 5 l1 -7', WOOD, 2.5), p('M20 10 L64 8 L66 24 L22 27Z', RED), p('M26 27 V51 M61 25 V51', 'none', 10), p('M26 27 V51 M61 25 V51', 'none', 4, WOOD), p('M37 27 V50 M50 26 V50', 'none', 3.5),
      p('M16 49 L73 48 L78 61 L13 62Z', RED), g('rotate(-14 74 89)', p('M57 86 H90 V93 H57 l4 -3Z', WOOD, 3.5)),
    ),
  ),
  'philip-kapleau': hand(
    1.6, [40, 36],
    rod('M46 10 L30 57', WOOD, 5), p('M22 55 L42 61 L46 91 Q24 95 7 84Z', GOLD), p('M27 67 L19 85 M34 69 L32 88', 'none', 2.5, BROWN), p('M22 57 L42 63', 'none', 6, RED),
    p('M55 52 L90 50 L92 91 L57 93Z', TEAL), p('M62 53 V92', 'none', 2.5), e(77, 72, 9, 12, CREAM, 3), dot(74, 67, 1.8, SKY), dot(80, 74, 2, SKY), dot(74, 78, 1.5, SKY),
  ),
  'ram-dass': hand(
    0.95, [50, 88],
    c(35, 27, 16, WOOD), c(66, 25, 16, '#dca667'), c(51, 21, 13, WOOD, 3.5), dot(28, 21, 3, DARK), dot(38, 18, 2.5, DARK), dot(52, 15, 2.5, DARK), dot(64, 16, 2.5, DARK), dot(74, 24, 3, DARK), dot(54, 25, 2.5, DARK),
    p('M16 34 L25 39 L33 33 L42 39 L50 33 L59 39 L67 33 L76 39 L84 33 L81 92 L19 92Z', '#d6a673'), p('M28 47 L26 91 M72 47 L74 83', 'none', 2.5, BROWN), g('translate(50 66) scale(1.3)', p(HEART, PINK, 2.8)),
  ),
  ramakrishna: hand(
    0.95, [50, 86],
    c(24, 47, 13, GOLD), c(76, 47, 13, GOLD), c(50, 47, 14, CREAM), c(37, 31, 13, ORANGE), c(63, 31, 13, PINK), c(50, 18, 11, GOLD),
    dot(46, 15, 1.8, BROWN), dot(53, 20, 1.8, BROWN), dot(33, 28, 2, CREAM), dot(41, 32, 2, CREAM), dot(60, 27, 2, CREAM), dot(67, 32, 2, CREAM), dot(20, 44, 1.8, BROWN), dot(78, 44, 1.8, BROWN),
    p('M8 53 Q50 58 92 53 Q89 80 65 86 L66 92 H34 L35 86 Q11 80 8 53Z', VIOLET), p('M16 66 L25 72 L34 67 L43 74 L52 68 L61 74 L70 67 L82 70', 'none', 3, GOLD),
  ),
  'ramana-maharshi': hand(
    1.05, [50, 84],
    p('M66 58 Q58 28 72 20 Q88 22 85 60Z', VIOLET), p('M66 22 Q73 14 82 22 Q80 30 74 26 Q68 31 66 22Z M74 17 V9', GREEN, 3),
    p('M12 38 L46 60 L38 67 Q20 56 12 38Z', ORANGE, 3.5), p('M13 38 Q6 32 9 27 M13 38 Q12 28 17 24', 'none', 4, GREEN),
    c(37, 34, 11, GREEN, 3.5), c(52, 28, 11, GREEN, 3.5), c(59, 40, 9, GREEN, 3.5), p('M40 42 L56 44 L54 62 H43Z', '#a9cf86', 3.5), c(28, 58, 11, RED, 3.5), c(62, 60, 10, RED, 3.5),
    p('M7 63 L93 62 L85 86 L15 87Z', WOOD), p('M14 74 H87', 'none', 2.5, DARK),
  ),
  'ramesh-balsekar': hand(
    1, [50, 80],
    p('M17 12 Q18 8 23 8 L77 8 Q82 8 83 12 L87 48 H13Z', BROWN), p('M25 16 L75 16 L79 43 H21Z', GOLD, 3), p('M23 32 H77', 'none', 2.5, ORANGE),
    p('M13 48 H87 L94 64 H6Z', BROWN), p('M20 53 H80 L84 61 H16Z', DARK, 2.5), p('M6 64 H94 L91 90 Q90 92 87 92 H13 Q10 92 9 90Z', BROWN),
    p('M38 74 Q38 86 50 86 Q62 86 62 74', 'none', 10), p('M38 74 Q38 86 50 86 Q62 86 62 74', 'none', 4, WOOD), p('M19 62 h9 v10 h-9Z M72 62 h9 v10 h-9Z', GOLD, 2.5),
    p('M45 26 q-8 -7 -8 0 q1 5 8 1 q7 5 9 -1 q-1 -7 -9 0Z', CREAM, 2.5),
  ),
  'raven-rise': floor(
    1.8,
    g(
      'translate(0.2 -1.9) scale(0.994)',
      p('M11 93 V30 M34 93 V30', 'none', 9), p('M11 91 V30 M34 91 V30', 'none', 3.5, GREY), p('M12 81 H33 M12 69 H33 M12 57 H33 M12 45 H33', 'none', 4.5), p('M8 28 V11 H34 V28', 'none', 4),
      p('M7 27 L60 27 Q80 28 93 20 L93 27 Q80 36 60 35 L7 35Z', SKY), p('M77 41 q7 5 14 -2 M80 49 q6 3 10 -1', 'none', 3, GOLD),
      p('M44 85 Q51 77 58 84 T72 84 T86 83 L93 82 V93 H44Z', BLUE),
    ),
  ),
  'richard-lang': hand(
    0.95, [30, 72],
    p('M10 66 L58 24 L76 46 L28 89 Q14 86 10 66Z', WOOD), p('M14 63 L46 71 M26 53 L58 61 M38 42 L68 51', 'none', 2.5, DARK),
    g('rotate(-41 69 33)', e(69, 33, 13, 23, GOLD), e(69, 33, 8, 17, SKY, 3), p('M66 40 L71 25', 'none', 3, CREAM)),
  ),
  'rick-archer': floor(
    1.5,
    p('M62 60 H70 Q76 60 76 68 V74 Q77 82 84 80 Q90 78 87 66 L82 46', 'none', 4.5),
    p('M16 88 L15 16 Q15 8 24 8 L55 8 Q63 8 63 16 L63 88Z', RED), p('M10 87 H69 V93 H10Z', SLATE), p('M23 17 H55 V38 H23Z', CREAM, 3), p('M30 32 L39 22 L48 32', 'none', 3, RED), p('M39 48 q-13 15 0 19 q13 -4 0 -19Z', GOLD, 3),
    p('M76 34 L88 32 L90 50 L80 52Z', SLATE, 3), c(81, 23, 12, GREY, 3.5), p('M72 19 L90 27 M74 28 L88 17', 'none', 2.2),
  ),
  'robert-adams': hand(
    0.85, [50, 86],
    p('M16 9 L83 11 L84 90 L18 92 Q13 50 16 9Z', CREAM), p('M16 9 L83 11 V29 L16 28Z', TEAL), word(50, 25, 15, 44, 'DOCTOR', CREAM), word(50, 57, 27, 48, 'REST'),
    p('M28 67 q5 -4 9 0 t9 0 t9 0 t9 0', 'none', 3, SLATE), p('M46 82 q5 -10 7 0 q3 -12 7 -2 q5 -7 8 0 l6 -4', 'none', 3, BLUE),
  ),
  rumi: hand(
    0.8, [50, 14],
    p('M46 26 V11 Q50 7 54 11 V26Z', WOOD), p('M12 40 Q14 26 50 25 Q86 26 88 40 Q84 62 56 76 L50 88 L44 76 Q16 62 12 40Z', PINK),
    p('M12 40 Q50 55 88 40 Q87 48 82 54 Q50 67 18 54 Q13 48 12 40Z', GOLD, 3), p('M31 68 Q50 75 69 68', 'none', 3), p('M27 85 Q34 91 42 91 M73 85 Q66 91 58 91 M7 58 Q9 66 15 71 M93 58 Q91 66 85 71', 'none', 3.5, SKY),
  ),
  'rupert-spira': hand(
    0.95, [50, 88],
    e(50, 32, 42, 13, '#2f6f78'), p('M8 32 Q50 58 92 32 Q90 74 66 84 L66 92 H34 L34 84 Q10 74 8 32Z', CREAM),
    p('M17 48 q4 5 8 3 t8 4 t9 2 t9 0 t9 -1 t9 -3 t8 -3 t6 -3 M22 60 q4 5 8 3 t8 3 t8 1 t8 0 t8 -1 t8 -3 t7 -4 M31 73 q4 4 7 2 t8 2 t8 0 t8 -1 t8 -4', 'none', 2.8, BLUE),
  ),
  'ryan-burton': hand(
    1, [50, 86],
    p('M7 26 L50 32 L93 26 L93 87 L50 92 L7 87Z', BLUE), p('M50 30 Q32 14 12 20 V79 Q34 74 50 86Z', CREAM), p('M50 30 Q68 14 88 20 V79 Q66 74 50 86Z', CREAM), p('M50 30 V86', 'none', 3),
    word(69, 60, 34, 14, '1', RED), p('M20 33 Q32 31 42 38 M20 45 Q32 43 42 50 M20 57 Q30 55 38 60', 'none', 3, GREY),
  ),
  'sailor-bob-adamson': hand(
    0.9, [50, 81],
    g(
      'translate(2.8 0) scale(0.942)',
      g('translate(7.500 9) scale(.85)',
      ...([[-30, SKY], [-10, ROSE], [10, GOLD], [30, CREAM]] as const).map(([a, f]) => g(`rotate(${a} 50 98)`, p('M33 22 Q33 18 37 18 L63 18 Q67 18 67 22 V76 Q67 80 63 80 H37 Q33 80 33 76Z', f))),
      g('rotate(30 50 98)', g('translate(50 50) scale(1.4)', p(HEART, RED, 0)), g('translate(41 28) scale(.45)', p(HEART, RED, 0))),
      g('rotate(-30 50 98) translate(41 29)', dot(0, 0, 3)), g('rotate(-10 50 98) translate(41 29)', dot(0, 0, 3, RED)), g('rotate(10 50 98) translate(41 29)', dot(0, 0, 3)),
    ),
  ),
  ),
  'sam-harris': hand(
    0.8, [50, 86],
    p('M30 7 L70 8 Q78 8 78 16 L78 84 Q78 93 70 93 L30 92 Q22 92 22 84 V16 Q22 7 30 7Z', SLATE), p('M28 19 H72 V79 H28Z', SKY, 3), p('M44 13 H56', 'none', 3), dot(50, 86, 3, CREAM),
    p('M36 31 H64 Q68 31 68 35 V60 Q68 64 64 64 H36 Q32 64 32 60 V35 Q32 31 36 31Z', ORANGE, 3), c(50, 47.500, 10, GOLD, 3), p('M38 72 h1 M50 72 h1 M62 72 h1', 'none', 5),
  ),
  'satish-kumar': hand(
    0.95, [50, 88],
    ...([[8, 12, GREEN], [52, 9, PINK], [10, 52, GOLD], [53, 51, BLUE]] as const).map(([x, y, f]) => g(`translate(${x} ${y})`, p('M1 1 L38 0 L39 39 L0 40Z', f), p('M1 1 L38 0 L38 9 L1 10Z', CREAM, 3), p('M9 20 H27 Q28 34 18 34 Q9 34 9 20Z', CREAM, 2.5), p('M27 23 q7 0 0 6', 'none', 2.5))),
  ),
  'seung-sahn': floor(
    1.3,
    p('M12 14 Q12 8 18 8 L82 8 Q88 8 88 14 L88 89 L12 90Z', CREAM), p('M20 91 v2 M80 91 v2', 'none', 6), p('M12 27 H88', 'none', 3), c(74, 18, 5, ORANGE, 3), p('M21 14 h20 v8 h-20Z', SKY, 2.5), dot(56, 18, 3, TEAL),
    c(50, 58, 26, GREY), c(50, 58, 19, SKY, 3), p('M32 60 Q40 52 49 60 T68 59 Q66 76 50 76 Q34 75 32 60Z', BLUE, 0), p('M42 56 l9 -5 l8 7 l-7 8 l-9 -2Z', PINK, 2.5), c(41, 49, 2.5, CREAM, 2),
  ),
  'shams-tabrizi': hand(
    0.95, [80, 60],
    p('M16 58 Q14 70 24 70 L85 68 V54 H20Z', CREAM), p('M14 60 L14 16 Q14 8 24 8 L86 9 L86 55 L25 56 Q14 57 15 65', BLUE), p('M27 9 V55', 'none', 3), p('M16 64 Q17 71 26 71 H87', 'none', 4), p('M56 20 q-13 16 0 20 q13 -4 0 -20Z', SKY, 3),
    p('M27 76 q-8 11 0 15 q8 -4 0 -15Z M50 74 q-7 9 0 12 q7 -3 0 -12Z M72 76 q-8 11 0 15 q8 -4 0 -15Z', SKY, 3),
  ),
  shankara: floor(
    1.4,
    p('M26 78 V92 H36 L38 80 M62 78 V92 H72 L73 76', GREEN), p('M8 63 L13 52 L52 53 Q76 50 80 62 Q88 58 85 44 Q96 50 93 66 Q88 84 66 84 L30 84 Q12 84 8 74 L36 69Z', GREEN),
    p('M46 53 l5 -9 l6 8 l6 -9 l5 9 l6 -7 l4 10', LEAF, 3), p('M9 68 L41 70 L39 77 L14 78Z', RED, 2.5), p('M12 65 l4 7 l4 -7 l4 7 l4 -6 l4 6 l4 -5', CREAM, 2.5),
    c(39, 49, 7.5, CREAM, 3.5), dot(38, 50, 3), p('M12 55 v1', 'none', 4), p('M46 76 Q58 80 72 73', 'none', 3, GOLD),
    p('M13 74 Q8 82 12 90 L18 85 L23 91 L28 84 L33 87 L31 74Z', ORANGE, 3),
  ),
  'shinzen-young': hand(
    0.95, [50, 13],
    p('M15 44 Q14 10 50 10 Q86 10 85 44', 'none', 4.5), 
    p('M22 30 L38 25 L45 42 L27 48Z M47 24 L64 27 L60 45 L43 43Z M66 32 L81 35 L76 50 L60 46Z', '#d8f2fb', 3), p('M28 33 l7 -2 M51 29 l7 1', 'none', 2.5, BLUE),
    p('M12 44 Q50 54 88 44 L79 90 Q50 95 21 90Z', BLUE), p('M17 62 Q50 71 84 62', 'none', 3, SKY), p('M26 73 q5 8 0 9 q-5 -1 0 -9Z M72 70 q5 8 0 9 q-5 -1 0 -9Z', SKY, 2.5),
  ),
  'shodo-harada': hand(
    1.5, [50, 32],
    p('M50 11 q-7 -5 0 -5 q7 0 0 5', 'none', 3), p('M43 12 H57 L60 48 H40Z', RED), p('M44 21 H57 M42 40 H59', 'none', 3, GOLD), p('M36 47 H64 V58 H36Z', GOLD),
    p('M36 58 L64 58 Q75 74 62 84 Q54 88 50 94 Q46 88 38 84 Q25 74 36 58Z', CREAM), p('M29 73 Q36 78 42 73 Q50 79 58 73 Q64 78 71 73 Q72 80 62 84 Q54 88 50 94 Q46 88 38 84 Q28 80 29 73Z', INK, 2), p('M44 62 V69 M55 62 V69', 'none', 2.5, GREY),
  ),
  'shunryu-suzuki': hand(
    0.95, [35, 76],
    g(
      'translate(0 2.7) scale(0.994)',
      p('M12 82 Q4 72 16 64 Q46 54 50 24 Q52 8 67 9 Q82 11 80 29 Q74 78 30 90 Q18 92 12 82Z', GREEN), p('M68 9 Q68 3 76 6', 'none', 4.5, LEAF),
      p('M24 73 Q56 62 63 24 M34 80 Q66 66 72 32', 'none', 3, '#b9dc8f'), dot(45, 65, 2, LEAF), dot(59, 47, 2, LEAF), dot(68, 21, 2, LEAF), dot(22, 81, 2, LEAF), dot(53, 71, 2, LEAF), dot(66, 52, 2, LEAF),
    ),
  ),
  'siddharameshwar-maharaj': hand(
    1, [16, 86],
    p('M27 75 Q18 66 26 56 L33 58 L30 48 Q36 34 47 26 L52 31 L53 21 Q70 9 91 9 Q93 28 82 42 L73 42 L77 49 Q70 60 60 66 L53 61 L54 70 Q40 80 27 75Z', CREAM),
    p('M91 9 Q93 28 82 42 L73 42 L64 34 L60 17 Q74 9 91 9Z', PINK, 3), p('M9 93 Q34 60 78 22', 'none', 4), p('M37 62 L36 54 M39 60 L48 61 M50 48 L49 38 M53 46 L63 48', 'none', 2.5, SLATE),
  ),
  'sri-vasudeva': over(
    1.2,
    p('M50 13 Q55 34 62 38 Q70 41 88 42 Q71 54 67 61 Q67 70 74 87 Q57 76 50 76 Q43 76 26 87 Q33 70 33 61 Q29 54 12 42 Q30 41 38 38 Q45 34 50 13Z', BLUE),
    p('M50 32 Q52 46 66 49 Q57 56 60 69 Q50 62 40 69 Q43 56 34 49 Q48 46 50 32Z', SKY, 0), p('M20 17 l6 7 M80 17 l-6 7 M8 65 l8 -3 M92 65 l-8 -3 M50 88 v5', 'none', 4, GOLD),
  ),
  'suzanne-chang': hand(
    1.1, [50, 88],
    p('M46 66 H55 L54 93 H46Z', WOOD), p('M7 19 L92 13 L93 69 L9 74Z', WOOD), p('M15 27 L84 22 L85 61 L16 66Z', CREAM, 3),
    p('M15 27 L7 19 M84 22 L92 13 M85 61 L93 69 M16 66 L9 74', 'none', 2.5), g('rotate(-4 50 44)', word(50, 42, 18, 60, 'SPIRITUAL'), word(50, 60, 18, 54, 'TEACHER', RED)),
  ),
  'swami-sarvapriyananda': hand(
    1, [24, 78],
    p('M39 44 Q28 26 34 14 M42 44 Q46 28 56 22 M37 47 Q22 40 14 28', 'none', 7, LEAF), p('M29 46 Q38 38 50 46 Q51 60 22 92 Q12 94 13 84 Q18 58 29 46Z', ORANGE), p('M27 56 l9 3 M36 66 l-8 -2 M20 73 l7 2', 'none', 2.5),
    g('rotate(-14 70 58)', p('M46 58 Q46 50 56 50 L80 52 L88 42 L94 43 L90 62 Q74 69 54 66 Q46 65 46 58Z', SKY, 3.5), p('M66 58 L82 76 L73 77 L56 60Z', RED, 3), p('M66 51 L76 36 L69 36 L58 50Z', RED, 3), dot(54, 56, 2.2), dot(80, 57, 2)),
  ),
  'taizan-maezumi': floor(
    1.1,
    p('M24 40 q-6 -12 4 -16 M38 38 q2 -14 12 -12 M58 39 q-4 -12 6 -17 M72 41 q3 -11 12 -10', 'none', 3, GOLD),
    p('M9 58 Q10 43 28 41 Q50 36 74 41 Q91 44 91 59 Q95 90 74 92 Q50 95 25 92 Q5 89 9 58Z', VIOLET), p('M14 54 Q50 67 87 54', 'none', 3),
    p('M50 74 Q61 76 59 84 Q50 89 41 84 Q39 76 50 74Z', INK, 0), dot(38, 74, 3.6), dot(45.5, 69, 3.8), dot(54.5, 69, 3.8), dot(62, 74, 3.6),
    p('M18 70 q7 -7 11 1 M22 84 q4 -8 11 -3 M70 70 q8 -4 10 4 M72 86 q2 -8 9 -8 M30 49 q4 -5 9 -1 M61 48 q5 -5 9 1', 'none', 3, GOLD),
  ),
  'teresa-of-avila': hand(
    0.9, [42, 74],
    p('M34 24 H52 V38 Q68 44 67 60 L66 91 Q43 95 20 91 L19 60 Q18 44 34 38Z', SKY), p('M20 60 Q32 54 43 60 T67 60 L66 91 Q43 95 20 91Z', BLUE, 3), p('M31 12 H55 V25 H31Z', GOLD),
    p('M43 60 V84 M34 68 H52', 'none', 11), p('M43 60 V84 M34 68 H52', 'none', 5, CREAM),
    p('M66 24 Q68 12 78 10 Q83 20 66 24Z M74 40 Q80 28 90 31 Q91 42 74 40Z', SKY, 3),
  ),
  'thich-nhat-hanh': floor(
    1.5,
    c(18, 86, 7, GOLD, 3.5), c(82, 86, 7, GOLD, 3.5), p('M14 24 H86 V70 H14Z', SKY),
    p('M16 69 Q15 56 24 56 Q28 46 37 52 Q44 42 53 50 Q62 43 68 53 Q80 50 84 69Z', CREAM, 3), p('M27 63 q4 -5 7 0 M44 59 q4 -5 7 0 M61 63 q4 -5 7 0', 'none', 2.5, ORANGE),
    p('M38 26 H62 L58 38 H42Z', GREY, 3), c(28, 41, 4.5, CREAM, 2.5), c(70, 38, 4.5, CREAM, 2.5), c(60, 45, 3.5, CREAM, 2.5),
    p('M8 24 Q14 8 50 7 Q86 8 92 24Z', RED), p('M35 23 Q37 12 43 8 M65 23 Q63 12 57 8', 'none', 3.5, CREAM), p('M12 69 H88 V86 H12Z', RED), word(50, 83, 14, 46, 'POPCORN', CREAM),
    p('M28 87 V93 M72 87 V93', 'none', 6),
  ),
  'thomas-metzinger': hand(
    1.05, [50, 88],
    p('M24 26 H84 L88 82 H24Z', CREAM), p('M34 35 H84 M34 43 H80 M34 51 H85 M34 59 H81 M34 67 H86 M34 75 H82', 'none', 2.5, GREY),
    p('M24 27 L36 8 L92 9 L87 28Z', TEAL), p('M45 15 L80 16 L78 21 L42 20Z', GOLD, 2.5),
    p('M24 27 Q8 28 8 55 Q8 91 24 92 L92 92 L92 82 L26 81 Q32 55 24 27Z', TEAL), p('M13 45 Q19 48 27 46 M13 68 Q19 71 27 69', 'none', 3.5, GOLD), p('M70 28 V48 l5 -5 l5 5 V28Z', RED, 2.5),
  ),
  tilopa: hand(
    0.85, [50, 84],
    g('rotate(20 50 50)', p('M35 13 Q50 1 64 14 Q73 30 64 50 Q62 60 66 74 Q66 93 50 94 Q34 93 34 74 Q38 60 34 48 Q27 28 35 13Z', WOOD), p('M42 15 Q50 9 58 16 M42 84 Q50 90 58 84', 'none', 2.5, DARK), p('M50 21 Q38 33 33 50 M50 21 Q62 33 66 50', 'none', 11), p('M50 21 Q38 33 33 50 M50 21 Q62 33 66 50', 'none', 5, RED), c(50, 21, 4, GOLD, 2.5)),
  ),
  'tim-cliss': floor(
    1.4,
    p('M22 8 L78 7 L80 92 L20 93Z', BROWN), p('M20 91 H80', 'none', 4), c(50, 28, 11, SLATE), c(50, 28, 3.5, GREY, 2), c(50, 64, 21, SLATE), c(50, 64, 13, '#3b364b', 2.5), c(50, 64, 5, GREY, 2.5),
    p('M23 10 Q31 14 39 9 M23 10 Q27 18 24 28 M23 10 L34 21 M31 11 Q31 18 24 20', 'none', 2, CREAM), p('M80 84 Q93 84 90 72 Q85 62 89 54', 'none', 4), p('M84 43 H94 V54 H84Z', GOLD, 3), p('M87 42 v-5 M91 42 v-5', 'none', 2.5, GREY),
  ),
  'toni-packer': hand(
    0.95, [76, 80],
    p('M7 27 L63 20 L66 42 Q48 38 43 51 L10 55Z', GOLD), g('rotate(-7 34 40)', word(33, 45, 19, 38, 'HERO', RED)), p('M66 42 Q48 38 43 51 Q55 60 66 42Z', CREAM, 3),
    p('M41 60 L63 39 L74 52 L54 72Z', GREY), p('M42 61 L53 72', 'none', 3, CREAM), p('M61 57 L70 49 L91 77 Q93 90 80 90Z', VIOLET), p('M73 64 L82 77', 'none', 3, LILAC),
  ),
  'tony-parsons': hand(
    1.5, [66, 27],
    rod('M74 10 L40 80', GREY, 3.5), p('M74 9 L62 34', 'none', 10), p('M74 9 L62 34', 'none', 4, RED), p('M45 73 L37 92 L14 92 Q7 86 14 80 Q26 80 36 70Z', SLATE), p('M18 86 H32', 'none', 2.5, GREY),
    c(73, 83, 10, CREAM), dot(70, 80, 1.5, GREY), dot(76, 80, 1.5, GREY), dot(73, 86, 1.5, GREY), p('M55 70 l5 3 M54 80 h4', 'none', 3, GOLD),
  ),
  'tulku-urgyen': hand(
    0.8, [50, 88],
    steam(42, 32), steam(60, 32), e(50, 82, 40, 9, GOLD), p('M16 40 Q50 46 84 40 Q82 70 62 78 L62 83 H38 V78 Q18 70 16 40Z', CREAM), e(50, 40, 34, 7, BROWN, 3.5),
    p('M22 57 q7 -7 14 0 t14 0 t14 0 t13 0', 'none', 3.5, BLUE), p('M34 69 H66', 'none', 3, RED),
  ),
  'ug-krishnamurti': floor(
    1.3,
    p('M50 28 L34 8 M50 28 L70 9', 'none', 4), p('M24 82 L17 93 M76 82 L83 93', 'none', 6), p('M9 28 L91 27 L92 84 L8 85Z', BROWN), p('M17 36 Q43 33 68 36 Q71 57 68 77 Q43 80 17 77 Q14 57 17 36Z', CREAM, 3.5),
    p('M18 43 H67 M17 50 H68 M17 57 H68 M17 64 H68 M18 71 H67', 'none', 2.5, GREY), p('M23 48 l8 8 l7 -11 l8 21 l8 -16 l8 9', 'none', 4), c(80, 42, 5, GOLD, 3), c(80, 57, 5, GOLD, 3), p('M76 69 H85 M76 75 H85', 'none', 2.5),
  ),
  'violet-synergy': hand(
    1.2, [68, 70],
    rod('M44 42 L84 86', WOOD, 7), g('rotate(-42 31 29)', e(31, 29, 18, 24, WOOD), e(31, 28, 11, 16, BROWN, 3)), p('M30 22 q5 0 7 5', 'none', 3, GOLD),
    p('M62 18 V36 M62 18 L78 14 V31', 'none', 3.5, LILAC), e(58, 37, 5, 4, LILAC, 0), e(74, 32, 5, 4, LILAC, 0),
  ),
  vivekananda: hand(
    0.9, [50, 78],
    p('M28 46 L72 46 L51 93Z', GOLD), p('M36 60 L58 77 M46 48 L64 62 M64 60 L43 77 M54 48 L36 61', 'none', 2.5, ORANGE),
    p('M24 48 Q16 40 25 33 Q24 10 50 9 Q76 10 75 33 Q84 40 76 48 Q70 54 65 48 Q61 62 55 50 Q48 54 43 49 Q33 55 24 48Z', DARK), p('M35 26 Q38 18 46 17', 'none', 4, WOOD), p('M58 21 l4 3 M64 33 l1 4 M48 32 l5 -1', 'none', 3, PINK),
  ),
  'wayne-liquorman': hand(
    0.9, [14, 70],
    p('M7 28 Q28 20 50 28 T93 27 L92 72 Q71 80 50 72 T8 74Z', GREEN), p('M15 36 Q32 30 50 36 T85 35 L84 65 Q67 71 50 65 T16 67Z', '#cfe3b4', 2.5), c(50, 50, 13, CREAM, 3), word(50, 58, 22, 10, '$', LEAF), word(24, 56, 17, 6, '1'), word(76, 56, 17, 6, '1'),
  ),
  'yasutani-hakuun': hand(
    0.8, [50, 13],
    ...Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI / 2 + ((i + 1) * Math.PI * 2) / 12;
      return c(Math.round(50 + 26 * Math.cos(a)), Math.round(36 + 23 * Math.sin(a)), 6, WOOD, 3);
    }),
    p('M50 72 V82', 'none', 4), p('M45 79 H55 L60 93 H40Z', RED, 3), c(50, 63, 14, BROWN), p('M42 60 Q44 54 50 53', 'none', 3.5, WOOD),
  ),
  zhuangzi: floor(
    1.3,
    p('M8 86 Q12 76 30 78 Q60 72 82 78 Q95 80 93 88 Q86 93 50 93 Q12 93 8 86Z', DARK), p('M72 62 Q74 44 84 42 Q95 44 93 56 Q91 68 76 74Z', GREEN), dot(86, 51, 2.8), p('M83 60 Q88 61 91 57', 'none', 2.5),
    p('M24 70 L20 82 H34 L37 72 M60 72 L63 82 H75 L73 70 M14 70 L7 76 L18 76', GREEN, 3.5), p('M12 70 Q12 34 45 33 Q77 35 78 70 Q46 79 12 70Z', ORANGE),
    p('M33 48 L45 42 L57 48 L56 61 L45 66 L34 61Z', GOLD, 3), p('M33 48 L22 46 M57 48 L68 46 M34 61 L25 72 M56 61 L65 72 M45 42 V34', 'none', 2.5), p('M18 85 Q30 89 40 84 M58 87 Q70 90 80 85', 'none', 3, WOOD), c(24, 28, 3, DARK, 2), c(82, 30, 3, DARK, 2),
  ),
  'zubin-damania': hand(
    1, [70, 82],
    p('M14 10 Q8 38 27 44 Q46 38 41 10 M27 44 V68 Q28 88 42 86 Q52 84 50 70', 'none', 10), p('M14 10 Q8 38 27 44 Q46 38 41 10 M27 44 V68 Q28 88 42 86 Q52 84 50 70', 'none', 4.5, BLUE), c(50, 64, 9, GREY), c(50, 64, 3.5, CREAM, 2),
    p('M65 42 L82 40 L77 91 L68 91Z', SLATE), c(73, 27, 17, GREY), p('M60 19 L83 38 M69 12 L89 28 M62 36 L84 15 M57 29 L73 12', 'none', 2.2), p('M62 43 L85 41', 'none', 7), p('M63 43 L84 41', 'none', 2.5, GOLD), dot(73, 55, 2.5, RED),
  ),
};
