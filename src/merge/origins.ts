// Where each kit comes from: the oldest thing people made for the same wish, drawn in stars beside its planet.
// A figure is a few lines on a field of 21 by 21; a point is two characters, across and up, in base 36.
export const ORIGINS: Record<string, string> = {
  board: '7064371b2c695h6i7h8c9kakbcdjeidbhfief7e4d070',
  doc: '322h4jgjihh2f132 5g8f5e5g 8faf cgegdecg dedc 5b7b695b 6967 9ac9989a c9f9 95c4 5475',
  note: '0i5gaffgki 4g4c5b4a3b4c 4a33 8f8897867788 8681 cfcddccbbccd cbc8d7c6b7c8 c6c2 ggg7h6g5f6g7 g5h2',
  sheet: '121ijij212 1djd 5i52 aia2 fif2 3e5f7e5d3e 8gahcgaf8g deffhefdde 3b5c7b5a3b 3455745334 86a7c6a586 84a5c4a384 dbfchbfadb d9fah9f8d9',
  table: '3dheigkfjbk7i6h83725061a0e2f3d 5c59 6c69 7c79 aca9 bcb9 ece9 fcf9 gcg9',
  photo: '242c4c4424 3c2e3h4e3c a0a9 abak 3haah3 34aahg ggg8i8iggg h8g6h3i6h8',
  film: 'kfhjgkficf8e4f2d3a6ba9eagchfjekf 4f1g0c gcj9g6e7 eaf7c5b6 3a573573 6b8875a4',
  motion: 'akai 3faihf3f 5f4a55f5gaff 5573d3f5 a3a0 8381 c3c1 687a6b 7abadceb 7a88 bad8',
  cad: 'd3e6ca8c4a264280b1d3 86bid3 9bcb bibk',
  vector: '0a2663b2g4kb 0a68d8kb 3945 6863 a892 d8d3 h9g4 a8akhbaa aj4baa',
  layout: '212dede121 2d7ijied jij6e1 4acac6464a 8c82',
  pdf: '464agag646 7a8d6g8jcjegcdda 1044j4g010 6183b391 c1e3',
  slide: '050c7c7505 2c2f1h6h5f5c 7a9b9677 36283a4836 9ajij097 f9hch6f9',
  scene: '7jaidjak7j 7j8g4c385380c0f3h8gccgdj 4c7baddbgc 38a6h8',
  html: 'akhhkah3a0330a3hak afeefae6a5665a6eaf akafaaa5a0 hheeaa6633 kafaaa5a0a h3e6aa6e3h',
  design: 'akdggag5d18053487fak akbdga bd9848 98c5g5 c5d1 9880 7fbd',
};
export interface Figure { /** its stars */ P: [number, number][]; /** its lines, from star to star */ S: [number, number][] }
const made = new Map<string, Figure>();
export function figure(id: string): Figure {
  let f = made.get(id); if (f) return f; f = { P: [], S: [] }; for (const s of ORIGINS[id].split(' ')) { let last = -1; for (let i = 0; i < s.length; i += 2) { const x = parseInt(s[i], 36), y = parseInt(s[i + 1], 36); let k = f.P.findIndex((p) => p[0] === x && p[1] === y); if (k < 0) k = f.P.push([x, y]) - 1; if (last >= 0) f.S.push([last, k]); last = k; } } made.set(id, f); return f;
}
