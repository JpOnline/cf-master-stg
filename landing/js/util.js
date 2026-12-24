export const TAU = Math.PI * 2;
export const limita = (v, a, b) => Math.max(a, Math.min(b, v));
export const suave = (v) => { v = limita(v, 0, 1); return v * v * (3 - 2 * v); };
export const entre = (a, b) => a + Math.random() * (b - a);
export const escolhe = (l) => l[Math.floor(Math.random() * l.length)];
// 1 em cima do ponteiro, caindo suave até perto de 0 a uma distância de uns 2 raios.
export const perto = (x, y, p, raio) => Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (raio * raio));
// Diferença entre dois ângulos, sempre pelo lado mais curto.
export const giro = (de, para) => Math.atan2(Math.sin(para - de), Math.cos(para - de));
