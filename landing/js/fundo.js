// Fundo animado da abertura.
//
// O lado esquerdo é da Luciane e o direito é do João Paulo. Cada lado sorteia um elemento
// da sua lista ao abrir a página e sorteia outro a cada clique na abertura (ou no botão).
//
// Um elemento é uma função que recebe o tamanho do lado (W, H) e devolve:
//   passo(dt, p)   avança a animação; p = { x, y, vx, vy } é o ponteiro, suavizado
//   desenha(c)     desenha no contexto 2D, já limpo
// Para criar um novo, escreva a função e ponha na lista ELEMENTOS do arquivo do lado.
import { ELEMENTOS as LUCIANE } from "./elementos-luciane.js";
import { ELEMENTOS as JOAO } from "./elementos-joao.js";

const ESPERA_SEM_MOUSE = 2;   // segundos parado até o desenho passear sozinho
const TROCA_MS = 320;         // igual à transição de opacidade do CSS
const abertura = document.getElementById("abertura");
const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");

// Percorre a lista embaralhada antes de repetir, sem o mesmo elemento duas vezes seguidas.
function sorteador(lista) {
  let fila = [], ultimo = null;
  return () => {
    if (!fila.length) {
      fila = lista.slice();
      for (let i = fila.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [fila[i], fila[j]] = [fila[j], fila[i]];
      }
      if (fila[fila.length - 1] === ultimo) fila.unshift(fila.pop());
    }
    return (ultimo = fila.pop());
  };
}

class Lado {
  constructor(id, lista, esquerda) {
    this.tela = document.getElementById(id);
    this.c = this.tela.getContext("2d");
    this.esquerda = esquerda;
    this.sorteia = sorteador(lista);
    this.criar = this.sorteia();
    this.t = Math.random() * 100;
    this.parado = 99;
    this.alvo = null;
    this.trocando = 0;
  }

  mede() {
    const W = this.tela.clientWidth, H = this.tela.clientHeight;
    if (!W || !H || (W === this.W && H === this.H)) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    this.W = W; this.H = H;
    this.tela.width = Math.round(W * d); this.tela.height = Math.round(H * d);
    this.c.setTransform(d, 0, 0, d, 0, 0);
    // Some do lado de fora para o meio, onde os dois desenhos se encontram.
    const g = this.c.createLinearGradient(this.esquerda ? W : 0, 0, this.esquerda ? W * .45 : W * .55, 0);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
    this.mascara = g;
    this.monta();
  }

  monta() {
    const g = this.passeio();
    this.p = { x: g.x, y: g.y, vx: 0, vy: 0 };
    this.elemento = this.criar(this.W, this.H);
    this.nome = this.criar.name;
    this.tela.dataset.elemento = this.nome;
    for (let i = 0; i < 100; i++) this.passo(1 / 30); // já aparece formado
    this.desenha();
  }

  // Caminho do ponteiro quando não há mouse (celular, ou mouse no outro lado).
  passeio() {
    const t = this.t, cx = this.esquerda ? .38 : .62;
    return {
      x: this.W * (cx + .3 * Math.sin(t * .43) * Math.cos(t * .11)),
      y: this.H * (.5 + .4 * Math.sin(t * .61 + 1)),
    };
  }

  aponta(x, y) {
    const r = this.tela.getBoundingClientRect();
    x -= r.left; y -= r.top;
    if (x < 0 || x > r.width || y < 0 || y > r.height) return;
    this.alvo = { x, y }; this.parado = 0;
  }

  passo(dt) {
    this.t += dt; this.parado += dt;
    const sozinho = this.parado > ESPERA_SEM_MOUSE || !this.alvo;
    const a = sozinho ? this.passeio() : this.alvo, p = this.p;
    const k = 1 - Math.exp(-dt * (sozinho ? 2.5 : 14));
    const dx = (a.x - p.x) * k, dy = (a.y - p.y) * k;
    p.x += dx; p.y += dy; p.vx = dx / dt; p.vy = dy / dt;
    this.elemento.passo(dt, p);
  }

  desenha() {
    const c = this.c;
    c.clearRect(0, 0, this.W, this.H);
    c.save(); this.elemento.desenha(c); c.restore();
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = this.mascara; c.fillRect(0, 0, this.W, this.H);
    c.globalCompositeOperation = "source-over";
  }

  troca() {
    this.criar = this.sorteia();
    clearTimeout(this.trocando);
    this.tela.classList.remove("visivel");
    this.trocando = setTimeout(() => {
      this.monta();
      this.tela.classList.add("visivel");
    }, semMovimento.matches ? 0 : TROCA_MS);
  }
}

const lados = [new Lado("lado-luciane", LUCIANE, true), new Lado("lado-joao", JOAO, false)];

let quadro = 0, antes = 0, naTela = true;
function anima(agora) {
  const dt = Math.min((agora - antes) / 1000, .05); antes = agora;
  if (dt > 0) for (const l of lados) { l.passo(dt); l.desenha(); }
  quadro = requestAnimationFrame(anima);
}
function liga() {
  cancelAnimationFrame(quadro);
  if (naTela && !semMovimento.matches) { antes = performance.now(); quadro = requestAnimationFrame(anima); }
}

for (const l of lados) { l.mede(); l.tela.classList.add("visivel"); }
new ResizeObserver(() => lados.forEach((l) => l.mede())).observe(abertura);
new IntersectionObserver((e) => { naTela = e[e.length - 1].isIntersecting; liga(); }).observe(abertura);
semMovimento.addEventListener("change", liga);
addEventListener("pointermove", (e) => lados.forEach((l) => l.aponta(e.clientX, e.clientY)), { passive: true });
abertura.addEventListener("click", (e) => { if (!e.target.closest("a")) lados.forEach((l) => l.troca()); });
