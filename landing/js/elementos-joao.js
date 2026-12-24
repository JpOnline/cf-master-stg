import { TAU, limita, entre, escolhe, perto } from "./util.js";

// Os puzzles: peças que se encaixam por onde o ponteiro passa e depois se desfazem.
function pecas(W, H) {
  const E = 24, R = 3, vivas = new Map();
  const acaso = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  return {
    passo(dt, p) {
      const ci = Math.floor(p.x / E), cj = Math.floor(p.y / E);
      for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) {
        const d = Math.hypot((i + .5) * E - p.x, (j + .5) * E - p.y) / (E * R), h = acaso(i, j);
        if (d < 1 && h > d * .95) {
          const k = i + "," + j, q = vivas.get(k) || { i, j, h: acaso(j, i), v: 0 };
          q.dura = .35 + h * .9; vivas.set(k, q);
        }
      }
      for (const [k, q] of vivas) {
        q.dura -= dt;
        const sobe = q.dura > 0;
        q.v += ((sobe ? 1 : 0) - q.v) * Math.min(1, dt * (sobe ? 9 : 2.2));
        if (!sobe && q.v < .01) vivas.delete(k);
      }
    },
    desenha(c) {
      c.fillStyle = "#101418"; c.globalAlpha = .34;
      for (let x = E / 2; x < W; x += E) for (let y = E / 2; y < H; y += E) c.fillRect(x - 1.25, y - 1.25, 2.5, 2.5);
      for (const q of vivas.values()) {
        const s = q.v * (E - 1.5), x = (q.i + .5) * E - s / 2, y = (q.j + .5) * E - s / 2;
        c.clearRect(x, y, s, s);
        c.globalAlpha = Math.min(1, q.v * 1.3) * (.45 + .55 * q.h);
        c.fillStyle = "#ff7a45"; c.fillRect(x, y, s, s);
      }
    },
  };
}

// O software: caracteres que se embaralham e acendem perto do ponteiro.
function codigo(W, H) {
  const X = 19, Y = 25, sinais = "01010101{}[]()<>/;=+*#&|", grade = [];
  for (let x = X / 2; x < W + X; x += X) for (let y = Y / 2; y < H + Y; y += Y)
    grade.push({ x, y, s: escolhe(sinais), e: 0, r: entre(0, .1), g: Math.random() });
  return {
    passo(dt, p) {
      for (const q of grade) {
        const v = perto(q.x, q.y, p, 105) * (.55 + .45 * q.g);
        q.e = Math.max(v, q.e - dt * .55);
        if (v > .16 || Math.random() < dt * .02) { q.r -= dt; if (q.r < 0) { q.s = escolhe(sinais); q.r = entre(.05, .22); } }
      }
    },
    desenha(c) {
      c.font = "500 15px ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', monospace";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = "#101418"; c.globalAlpha = .2;
      for (const q of grade) if (q.e < .12) c.fillText(q.s, q.x, q.y);
      c.fillStyle = "#5146d8";
      for (const q of grade) if (q.e >= .12) { c.globalAlpha = limita(.2 + q.e, 0, 1); c.fillText(q.s, q.x, q.y); }
    },
  };
}

// O pensamento: uma rede de ideias; a que o ponteiro acende se espalha pelas vizinhas.
function ideias(W, H) {
  const E = 66, nos = [], fios = [];
  for (let i = 0; i * E < W + E; i++) for (let j = 0; j * E < H + E; j++)
    nos.push({ bx: i * E + entre(-22, 22), by: j * E + entre(-22, 22), f: entre(0, TAU), v: entre(.3, .7), a: 0, viz: [] });
  nos.forEach((a, i) => nos.forEach((b, j) => {
    if (j > i && Math.hypot(a.bx - b.bx, a.by - b.by) < E * 1.32 && Math.random() < .8) { fios.push([a, b]); a.viz.push(b); b.viz.push(a); }
  }));
  let t = 0;
  return {
    passo(dt, p) {
      t += dt;
      for (const n of nos) {
        n.x = n.bx + 7 * Math.sin(t * n.v + n.f); n.y = n.by + 7 * Math.cos(t * n.v * 1.2 + n.f);
        let m = 0; for (const v of n.viz) if (v.a > m) m = v.a;
        n.alvo = Math.max(perto(n.x, n.y, p, 62), m * .84 - .06);
      }
      for (const n of nos) n.a += (n.alvo - n.a) * Math.min(1, dt * (n.alvo > n.a ? 8 : 1.6));
    },
    desenha(c) {
      for (const [a, b] of fios) {
        const f = Math.max(0, Math.min(a.a, b.a));
        c.strokeStyle = f > .05 ? "#2456d6" : "#101418";
        c.globalAlpha = .13 + .75 * f; c.lineWidth = 1 + 1.6 * f;
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
      for (const n of nos) {
        const r = 2.3 + 7 * Math.max(0, n.a);
        c.globalAlpha = 1; c.fillStyle = "#fff"; c.beginPath(); c.arc(n.x, n.y, r + 1.5, 0, TAU); c.fill();
        c.globalAlpha = .4 + .6 * Math.min(1, n.a * 1.6); c.fillStyle = n.a > .05 ? "#2456d6" : "#101418";
        c.beginPath(); c.arc(n.x, n.y, r, 0, TAU); c.fill();
      }
    },
  };
}

// Achar a solução: um labirinto que se resolve até onde o ponteiro está.
function labirinto(W, H) {
  const E = 30, C = Math.ceil(W / E), L = Math.ceil(H / E), n = C * L;
  const pai = new Int32Array(n).fill(-1), fundo = new Int32Array(n), visto = new Uint8Array(n);
  const raiz = C - 1 + C * Math.floor(L / 2), pilha = [raiz];
  visto[raiz] = 1;
  while (pilha.length) {
    // Quase sempre continua de uma casa qualquer, para os caminhos saírem curtos e diretos.
    const k = Math.random() < .65 ? Math.floor(Math.random() * pilha.length) : pilha.length - 1;
    const a = pilha[k], x = a % C, y = (a - x) / C, op = [];
    if (x > 0 && !visto[a - 1]) op.push(a - 1);
    if (x < C - 1 && !visto[a + 1]) op.push(a + 1);
    if (y > 0 && !visto[a - C]) op.push(a - C);
    if (y < L - 1 && !visto[a + C]) op.push(a + C);
    if (!op.length) { pilha.splice(k, 1); continue; }
    const b = escolhe(op); visto[b] = 1; pai[b] = a; fundo[b] = fundo[a] + 1; pilha.push(b);
  }
  const paredes = new Path2D(), liga = (a, b) => pai[a] === b || pai[b] === a;
  for (let a = 0; a < n; a++) {
    const x = a % C, y = (a - x) / C;
    if (x < C - 1 && !liga(a, a + 1)) { paredes.moveTo((x + 1) * E, y * E); paredes.lineTo((x + 1) * E, (y + 1) * E); }
    if (y < L - 1 && !liga(a, a + C)) { paredes.moveTo(x * E, (y + 1) * E); paredes.lineTo((x + 1) * E, (y + 1) * E); }
  }
  const px = (a) => (a % C + .5) * E, py = (a) => (Math.floor(a / C) + .5) * E;
  const caminho = [raiz];          // da entrada até a ponta
  let conta = 0, cx = px(raiz), cy = py(raiz);
  return {
    passo(dt, p) {
      const alvo = limita(Math.floor(p.x / E), 0, C - 1) + C * limita(Math.floor(p.y / E), 0, L - 1);
      // O labirinto não tem voltas: há um único caminho da entrada até cada casa.
      const rota = []; for (let a = alvo; a >= 0; a = pai[a]) rota.push(a);
      rota.reverse();
      let igual = 0; while (igual < rota.length && igual < caminho.length && rota[igual] === caminho[igual]) igual++;
      const falta = caminho.length - igual + rota.length - igual;
      conta = Math.min(conta + dt * Math.max(26, falta * 2.6), falta);
      for (; conta >= 1; conta--) {
        if (caminho.length > igual) caminho.pop();
        else if (rota.length > igual) { caminho.push(rota[igual]); igual++; }
      }
      const fim = caminho[caminho.length - 1], k = 1 - Math.exp(-dt * 22);
      cx += (px(fim) - cx) * k; cy += (py(fim) - cy) * k;
    },
    desenha(c) {
      c.lineCap = c.lineJoin = "round";
      c.strokeStyle = "#101418"; c.globalAlpha = .24; c.lineWidth = 1.3; c.stroke(paredes);
      c.globalAlpha = 1; c.strokeStyle = c.fillStyle = "#f2a516"; c.lineWidth = 5;
      c.beginPath(); c.moveTo(W + E, py(raiz)); for (let i = 0; i < caminho.length - 1; i++) c.lineTo(px(caminho[i]), py(caminho[i]));
      c.lineTo(cx, cy); c.stroke();
      c.beginPath(); c.arc(cx, cy, 8, 0, TAU); c.fill();
    },
  };
}

// A meditação: anéis que respiram devagar em volta de um ponto de atenção.
function respiracao(W, H) {
  const n = 20, aneis = Array.from({ length: n }, () => null);
  let t = 0;
  return {
    passo(dt, p) {
      t += dt;
      aneis.forEach((a, i) => {
        const g = i ? aneis[i - 1] : p;
        if (!a) { aneis[i] = { x: p.x, y: p.y }; return; }
        const k = 1 - Math.exp(-dt * (i ? 13 : 7));
        a.x += (g.x - a.x) * k; a.y += (g.y - a.y) * k;
      });
    },
    desenha(c) {
      const ar = .5 - .5 * Math.cos(t * TAU / 9); // 9 s por respiração
      const passo = Math.max(W, H) / n * (.62 + .32 * ar);
      c.strokeStyle = "#7565d6";
      aneis.forEach((a, i) => {
        c.globalAlpha = (.85 - .6 * i / n); c.lineWidth = 2.6 - 1.5 * i / n;
        c.beginPath(); c.arc(a.x, a.y, 9 + 5 * ar + i * passo, 0, TAU); c.stroke();
      });
      c.globalAlpha = 1; c.fillStyle = "#7565d6";
      c.beginPath(); c.arc(aneis[0].x, aneis[0].y, 4 + 3 * ar, 0, TAU); c.fill();
    },
  };
}

// Como as coisas funcionam: engrenagens que giram juntas; o movimento do ponteiro dá corda.
function engrenagens(W, H) {
  const M = 7.5, tipos = [12, 15, 18, 22, 27, 33], lista = [];
  const raio = (z) => z * M / 2;
  const cria = (x, y, z, ang, sentido) => {
    const r = raio(z), forma = new Path2D(), passo = TAU / z;
    for (let i = 0; i < z; i++) for (const [f, h] of [[-.27, -1.1], [-.13, .9], [.13, .9], [.27, -1.1]]) {
      const a = (i + f) * passo, q = r + h * M * .5;
      forma.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    forma.closePath();
    const furo = new Path2D(); furo.arc(0, 0, Math.max(5, r * .16), 0, TAU);
    if (z > 15) { // recortes entre os raios
      const nr = z > 25 ? 6 : 5, r1 = r * .3, r2 = r - M * 1.7;
      for (let i = 0; i < nr; i++) {
        const a = i / nr * TAU, d1 = .16 * r / r1 * .55, d2 = .16 * r / r2 * .55, b = a + TAU / nr;
        furo.moveTo(Math.cos(a + d1) * r1, Math.sin(a + d1) * r1);
        furo.arc(0, 0, r1, a + d1, b - d1); furo.arc(0, 0, r2, b - d2, a + d2, true); furo.closePath();
      }
    }
    lista.push({ x, y, z, r, ang, sentido, forma, furo, q: 0 });
  };
  cria(W * .62, H * .5, 27, 0, 1);
  for (let i = 0; i < 2600 && lista.length < 46; i++) {
    const a = escolhe(lista), z = escolhe(tipos), r = raio(z), f = entre(0, TAU), d = a.r + r;
    const x = a.x + Math.cos(f) * d, y = a.y + Math.sin(f) * d;
    if (x < -r * .6 || x > W + r * .6 || y < -r * .6 || y > H + r * .6) continue;
    if (lista.some((b) => b !== a && Math.hypot(b.x - x, b.y - y) < b.r + r + M * 1.3)) continue;
    // Gira a nova para o dente dela cair no vão da outra.
    const fa = (f - a.ang) * a.z / TAU;
    cria(x, y, z, f + Math.PI - (.5 - fa) * TAU / z, -a.sentido);
  }
  let v = 14, ponta = { x: 0, y: 0 };
  return {
    passo(dt, p) {
      v += (14 + limita(Math.hypot(p.vx, p.vy) * .16, 0, 150) - v) * Math.min(1, dt * 1.6);
      for (const g of lista) {
        g.ang += g.sentido * v * dt / g.r;
        g.q += (perto(g.x, g.y, p, 130) - g.q) * Math.min(1, dt * 5);
      }
      ponta = p;
    },
    desenha(c) {
      c.lineJoin = "round";
      for (const g of lista) {
        c.save(); c.translate(g.x, g.y); c.rotate(g.ang);
        const tudo = new Path2D(g.forma); tudo.addPath(g.furo);
        c.fillStyle = "#12908a"; c.globalAlpha = .04 + .56 * g.q; c.fill(tudo, "evenodd");
        c.strokeStyle = g.q > .3 ? "#0c6f6a" : "#101418"; c.globalAlpha = .42 + .4 * g.q; c.lineWidth = 1.3; c.stroke(tudo);
        c.restore();
      }
    },
  };
}

export const ELEMENTOS = [pecas, codigo, ideias, labirinto, respiracao, engrenagens];
