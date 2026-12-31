import { TAU, limita, suave, entre, escolhe, perto, giro } from "./util.js";

// A natação: linhas de água; o ponteiro solta ondulações.
function agua(W, H) {
  const E = 24, gotas = [];
  let t = entre(0, 50), ux = -99, uy = -99;
  const altura = (x, y) => {
    let o = 0;
    for (const g of gotas) {
      const idade = t - g.t, q = (Math.hypot(x - g.x, (y - g.y) * 1.5) - idade * 150) / 46;
      if (q > -2.6 && q < 2.6) o += 13 * Math.exp(-idade * 1.1 - q * q) * Math.cos(q * 2.6);
    }
    return 7 * Math.sin(x * .0085 + t * .7 + y * .012) + 4 * Math.sin(x * .017 - t * .5 + y * .03)
      + 12 * Math.tanh(o / 12); // limite para as linhas não se cruzarem
  };
  return {
    passo(dt, p) {
      t += dt;
      if (Math.hypot(p.x - ux, p.y - uy) > 46) { ux = p.x; uy = p.y; gotas.push({ x: ux, y: uy, t }); }
      while (gotas.length > 14 || (gotas.length && t - gotas[0].t > 3.2)) gotas.shift();
    },
    desenha(c) {
      c.strokeStyle = "#1b87b8"; c.lineWidth = 1.3; c.globalAlpha = .65;
      c.beginPath();
      for (let y = -E / 2; y < H + E; y += E)
        for (let x = 0; x <= W + 9; x += 9) {
          const yy = y + altura(x, y) * (1 - suave((x / W - .5) / .5));
          x ? c.lineTo(x, yy) : c.moveTo(x, yy);
        }
      c.stroke();
    },
  };
}

// As plantas: um campo de folhas que se abre e cresce em volta do ponteiro.
function folhas(W, H) {
  const E = 46, cores = ["#2f8f57", "#4bab6d", "#7cc48f"], lista = [];
  for (let i = -1; i * E < W + E; i++) for (let j = -1; j * E < H + E; j++)
    lista.push({
      x: (i + (j % 2 ? .5 : 0)) * E + entre(-7, 7), y: j * E + entre(-7, 7),
      a: entre(0, TAU), s: 0, g: entre(.8, 1.2), cor: escolhe(cores), f: entre(0, TAU),
    });
  let t = 0;
  return {
    passo(dt, p) {
      t += dt;
      const k = 1 - Math.exp(-dt * 5);
      for (const f of lista) {
        const q = perto(f.x, f.y, p, 170);
        const vento = -.7 + .55 * Math.sin(f.x * .006 + f.y * .004 + t * .5) + .12 * Math.sin(t * 1.3 + f.f);
        const alvo = vento + giro(vento, Math.atan2(f.y - p.y, f.x - p.x)) * limita(q * 1.8, 0, 1);
        f.a += giro(f.a, alvo) * k;
        f.s += ((.5 + .75 * q) * f.g - f.s) * k;
      }
    },
    desenha(c) {
      for (const f of lista) {
        const L = 40 * f.s, B = L * .3;
        const co = Math.cos(f.a), se = Math.sin(f.a);
        const px = (u, v) => f.x + co * u - se * v, py = (u, v) => f.y + se * u + co * v;
        c.globalAlpha = limita(.12 + f.s * .62, 0, .95);
        c.fillStyle = f.cor;
        c.beginPath(); c.moveTo(f.x, f.y);
        c.bezierCurveTo(px(L * .25, -B * 1.2), py(L * .25, -B * 1.2), px(L * .75, -B), py(L * .75, -B), px(L, 0), py(L, 0));
        c.bezierCurveTo(px(L * .75, B), py(L * .75, B), px(L * .25, B * 1.2), py(L * .25, B * 1.2), f.x, f.y);
        c.fill();
        c.strokeStyle = "#fff"; c.lineWidth = 1.1; c.globalAlpha *= .7;
        c.beginPath(); c.moveTo(px(L * .08, 0), py(L * .08, 0)); c.lineTo(px(L * .8, 0), py(L * .8, 0)); c.stroke();
      }
    },
  };
}

// O mar: um cardume que segue e contorna o ponteiro.
function cardume(W, H) {
  const n = Math.round(limita(W * H / 7500, 26, 90)), cores = ["#0e7c86", "#1b9aa6", "#6cc3c8"];
  const peixes = Array.from({ length: n }, () => ({
    x: entre(0, W), y: entre(0, H), a: entre(0, TAU), v: entre(55, 85),
    s: entre(.7, 1.35), cor: escolhe(cores), f: entre(0, TAU), lado: Math.random() < .5 ? 1 : -1, raio: entre(60, 230),
  }));
  let t = 0;
  return {
    passo(dt, p) {
      t += dt;
      const susto = limita(Math.hypot(p.vx, p.vy) / 900, 0, 1.2);
      for (const a of peixes) {
        // Nada na direção do ponteiro quando longe e em volta dele quando perto.
        const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1;
        const w = limita((d - a.raio) / 90, -1, 1);
        let fx = dx / d * w - dy / d * a.lado * (1 - Math.abs(w)), fy = dy / d * w + dx / d * a.lado * (1 - Math.abs(w));
        for (const b of peixes) if (b !== a) {
          const ex = a.x - b.x, ey = a.y - b.y, e2 = ex * ex + ey * ey;
          if (e2 < 1300 && e2 > .01) { fx += ex / e2 * 26; fy += ey / e2 * 26; }
        }
        fx += .5 * Math.cos(t * .6 + a.f); fy += .35 * Math.sin(t * .8 + a.f);
        a.a += limita(giro(a.a, Math.atan2(fy, fx)), -1, 1) * Math.min(1, dt * 3.4);
        const v = a.v * (1 + susto * 1.4);
        a.f += dt * v * .12;
        a.x += Math.cos(a.a) * v * dt; a.y += Math.sin(a.a) * v * dt;
      }
    },
    desenha(c) {
      for (const a of peixes) {
        c.save(); c.translate(a.x, a.y); c.rotate(a.a); c.scale(a.s, a.s);
        const r = Math.sin(a.f * 1.6) * 5;
        c.globalAlpha = .82; c.fillStyle = a.cor;
        c.beginPath();
        c.moveTo(19, 0); c.quadraticCurveTo(6, -9.5, -11, -1.5 + r * .3); c.lineTo(-21, -7 + r);
        c.quadraticCurveTo(-17, r * .7, -21, 7 + r); c.lineTo(-11, 1.5 + r * .3); c.quadraticCurveTo(6, 9.5, 19, 0);
        c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(11, -2, 1.4, 0, TAU); c.fill();
        c.restore();
      }
    },
  };
}

// A fisiologia do exercício: batimentos que ficam mais fortes perto do ponteiro.
function batimento(W, H) {
  const E = 34, linhas = [];
  for (let y = E / 2; y < H + E; y += E) linhas.push({ y, f: entre(0, 1), v: entre(.9, 1.1) });
  const g = (u, m, l) => Math.exp(-(((u - m) / l) ** 2));
  const onda = (u) => .13 * g(u, .3, .028) - .16 * g(u, .415, .009) + g(u, .44, .0115) - .3 * g(u, .468, .01) + .24 * g(u, .62, .042);
  let t = 0, ritmo = .3, ponta = { x: 0, y: 0 };
  return {
    passo(dt, p) {
      // Quanto mais movimento, mais rápido o coração; depois volta ao repouso.
      ritmo += (.3 + limita(Math.hypot(p.vx, p.vy) / 1400, 0, .55) - ritmo) * Math.min(1, dt * 1.2);
      t += dt * ritmo; ponta = { x: p.x, y: p.y };
    },
    desenha(c) {
      c.strokeStyle = "#d6304a"; c.lineJoin = "round";
      for (const l of linhas) {
        const dy = Math.exp(-(((l.y - ponta.y) / 95) ** 2));
        c.globalAlpha = .3 + .6 * dy; c.lineWidth = 1.2 + .9 * dy;
        c.beginPath();
        for (let x = 0; x <= W + 3; x += 3) {
          const u = (((x / 330 - t * l.v + l.f) % 1) + 1) % 1;
          const forca = 9 + 62 * dy * Math.exp(-(((x - ponta.x) / 260) ** 2));
          const yy = l.y - onda(u) * forca;
          x ? c.lineTo(x, yy) : c.moveTo(x, yy);
        }
        c.stroke();
      }
    },
  };
}

// Iemanjá: flores que desabrocham na água por onde o ponteiro passa.
function flores(W, H) {
  const lista = [], cores = [["#f4a9bd", "#f9ccd8"], ["#ee8fa9", "#f6b7c8"], ["#9cc9e3", "#c8e2f0"]];
  let t = 0, ux = -999, uy = -999;
  const planta = (x, y, vida) => lista.push({
    x, y, vida, t: 0, r: entre(17, 36), a: entre(0, TAU), n: escolhe([6, 7, 8]), g: entre(-.18, .18), cor: escolhe(cores),
  });
  for (let i = 0; i < W * H / 26000; i++) planta(entre(0, W), entre(0, H), entre(6, 16));
  return {
    passo(dt, p) {
      t += dt;
      if (Math.hypot(p.x - ux, p.y - uy) > 62) {
        ux = p.x; uy = p.y; planta(ux + entre(-14, 14), uy + entre(-14, 14), entre(5, 8));
        if (lista.length > 60) lista.shift();
      }
      if (lista.length < W * H / 30000) planta(entre(0, W), entre(0, H), entre(8, 16));
      for (const f of lista) {
        f.t += dt; f.a += f.g * dt;
        f.x += (5 + 5 * Math.sin(f.y * .01 + t * .3)) * dt; f.y += 4 * Math.cos(f.x * .012 + t * .4) * dt;
      }
      for (let i = lista.length; i--;) if (lista[i].t > lista[i].vida) lista.splice(i, 1);
    },
    desenha(c) {
      for (const f of lista) {
        const abre = suave(f.t / 1.1) * suave((f.vida - f.t) / 1.4), r = f.r * (.25 + .75 * abre);
        const anel = f.t / 2.4;
        if (anel < 1) {
          c.globalAlpha = .4 * (1 - anel); c.strokeStyle = "#1b87b8"; c.lineWidth = 1.2;
          c.beginPath(); c.arc(f.x, f.y, f.r * (1 + 2.6 * anel), 0, TAU); c.stroke();
        }
        c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.globalAlpha = Math.min(1, abre * 1.4);
        for (const [cor, tam, vira] of [[f.cor[0], 1, 0], [f.cor[1], .68, .5]]) {
          c.fillStyle = cor;
          for (let i = 0; i < f.n; i++) {
            const a = (i + vira) / f.n * TAU;
            c.beginPath();
            c.ellipse(Math.cos(a) * r * tam * .58, Math.sin(a) * r * tam * .58, r * tam * .5, r * tam * .24 * (.4 + .6 * abre), a, 0, TAU);
            c.fill();
          }
        }
        c.fillStyle = "#f4b942"; c.beginPath(); c.arc(0, 0, r * .17, 0, TAU); c.fill();
        c.restore();
      }
    },
  };
}

// A Bahia: fitas do Bonfim que balançam quando o ponteiro passa.
function fitas(W, H) {
  // Frente e verso de cada fita.
  const cores = [
    ["#f9c75c", "#fbdc9b"], ["#5999d9", "#97c0e8"], ["#61ba89", "#9dd4b5"], ["#f18cae", "#f6b6cb"],
    ["#ea7664", "#f2a99e"], ["#a58cda", "#c7b7e8"], ["#7accd9", "#acdfe8"],
  ], lista = [];
  const E = 25;
  let ultima = -1;
  for (let x = E / 2; x < W + E; x += E) {
    let k; do k = Math.floor(Math.random() * cores.length); while (k === ultima);
    ultima = k;
    lista.push({ x: x + entre(-3, 3), L: H * entre(.45, .97), b: 0, v: 0, cor: cores[k], f: entre(0, TAU) });
  }
  let t = 0;
  return {
    passo(dt, p) {
      t += dt;
      for (const f of lista) {
        const alcance = limita(p.y / f.L, 0, 1);
        const q = p.y < f.L + 30 ? Math.exp(-(((f.x + f.b * alcance ** 1.6 - p.x) / 48) ** 2)) : 0;
        f.v += (p.vx * q * 7 * alcance - f.b * 11 - f.v * 1.7) * dt;
        f.b = limita(f.b + f.v * dt, -H * .3, H * .3);
      }
    },
    desenha(c) {
      const n = 22;
      c.lineCap = "butt";
      for (const f of lista) {
        let ax, ay, al;
        for (let i = 0; i <= n; i++) {
          const s = i / n;
          const x = f.x + f.b * s ** 1.6 + Math.sin(t * .9 + f.f + s * 3.4) * 9 * s;
          const y = f.L * s - Math.abs(f.b) * .22 * s * s;
          const torce = Math.cos(s * 5 + t * .7 + f.f), l = 1.2 + 4 * Math.abs(torce); // a fita vira e afina
          if (i) {
            c.fillStyle = f.cor[torce > 0 ? 0 : 1];
            c.beginPath(); c.moveTo(ax - al, ay); c.lineTo(ax + al, ay); c.lineTo(x + l, y + .6); c.lineTo(x - l, y + .6); c.fill();
          }
          ax = x; ay = y; al = l;
        }
      }
    },
  };
}

export const ELEMENTOS = [agua, folhas, cardume, batimento, flores, fitas];
