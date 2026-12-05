// Quem está na turma: escolhe a fonte da lista e casa os nomes do Tecnofit com o cadastro. Sem DOM (navegador e Node).
// Ordem das fontes: dia passado: lousa > check-in final > prévia; hoje e futuro: check-in final > prévia;
// por último, o que estiver em `semCheckin` (js/config.js; hoje nada).

export const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
export const nomeExibicao = (a) => a.nome_exibicao || (a.apelido ? `${a.nome} (${a.apelido})` : a.nome);

const primeiroUltimo = (n) => { const p = norm(n).split(" "); return p.length > 1 ? `${p[0]} ${p[p.length - 1]}` : ""; };
const por = (mapa, chave, a) => { if (chave && !mapa.get(chave)?.includes(a)) mapa.set(chave, [...(mapa.get(chave) || []), a]); };

export function indiceNomes(alunos) {
  const i = { completo: new Map(), pontas: new Map(), outros: new Map() };
  for (const a of alunos || []) {
    por(i.completo, norm(a.nome_completo), a);
    por(i.pontas, primeiroUltimo(a.nome_completo), a);
    for (const n of [a.nome_exibicao, a.nome, a.apelido, ...(a.nomes_busca || [])]) por(i.outros, norm(n), a);
  }
  return i;
}

// id do aluno, ou null quando não dá para ter certeza (perfil privado, sem cadastro, nome ambíguo).
export function casarNome(i, nome, turma) {
  const limpo = String(nome || "").replace(/\s*\(\d+\)\s*$/, ""); // "Perfil Privado (2)": sufixo do coletor
  const n = norm(limpo);
  if (!n || n === "perfil privado") return null;
  // Mesmo nome completo em mais de um cadastro = cadastro repetido da mesma pessoa: o desta turma, senão o que tem turma.
  const c = i.completo.get(n);
  if (c) return (c.find((a) => a.turma_habitual === turma) || c.find((a) => a.turma_habitual) || c[0]).id;
  for (const ls of [i.pontas.get(primeiroUltimo(limpo)), i.outros.get(n)]) if (ls?.length === 1) return ls[0].id;
  return null;
}

// Melhor leitura de check-in: final > prévia, e a mais recente.
export function leituraCheckin(checkins, data, turma) {
  const ls = (checkins?.aulas || []).filter((a) => a.data === data && a.turma === turma);
  ls.sort((a, b) => (a.leitura === "final") - (b.leitura === "final") || String(a.lida_em || "").localeCompare(String(b.lida_em || "")));
  return ls[ls.length - 1] || null;
}

// { fonte: "final" | "previa" | "lousa" | "estimativa" | null, itens: [{aluno, …} | {semCadastro, nome}] }
export function montarTurma({ dados, checkins, nomes, data, turma, hoje = null, semCheckin = [] }) {
  const base = (dados.aulas || []).find((a) => a.data === data && a.turma === turma);
  const porId = Object.fromEntries((base?.alunos || []).map((e) => [e.aluno, e]));
  const existe = new Set((dados.alunos || []).map((a) => a.id));
  const lousa = hoje && data < hoje ? (base?.alunos || []).filter((e) => existe.has(e.aluno)) : [];
  if (lousa.length) return { fonte: "lousa", itens: lousa };
  const ck = leituraCheckin(checkins, data, turma);
  if (ck) {
    const ja = new Set();
    const itens = [];
    for (const x of ck.alunos || []) {
      const id = x.aluno && existe.has(x.aluno) ? x.aluno : casarNome(nomes, x.nome, turma);
      if (id && !ja.has(id)) { ja.add(id); itens.push({ ...(porId[id] || {}), aluno: id }); }
      else itens.push({ semCadastro: true, nome: x.nome }); // nunca some: perfil privado, sem cadastro ou nome repetido
    }
    return { fonte: ck.leitura === "final" ? "final" : "previa", itens };
  }
  if (!semCheckin.includes("estimativa")) return { fonte: null, itens: [] };
  const semana = new Date(data + "T12:00:00").getDay();
  if (semana === 0 || semana === 6) return { fonte: null, itens: [] }; // turma_habitual é a de segunda a sexta
  const itens = (dados.alunos || []).filter((a) => a.turma_habitual === turma && !/^EX\d+$/.test(a.id)).map((a) => ({ aluno: a.id }));
  return { fonte: itens.length ? "estimativa" : null, itens };
}

// dias[data].fichas completo: as fichas de `dados` mais `presencas: [{turma, fonte}]` de cada aluno listado no dia.
export function fichasDoDia({ dados, checkins, nomes, data, turmas, hoje, semCheckin }) {
  const guardadas = (dados.dias || []).find((x) => x.data === data)?.fichas || {};
  const fichas = Object.fromEntries(Object.entries(guardadas).map(([id, f]) => [id, { ...f, presencas: [] }]));
  for (const turma of turmas) {
    const { fonte, itens } = montarTurma({ dados, checkins, nomes, data, turma, hoje, semCheckin });
    for (const e of itens) if (e.aluno) (fichas[e.aluno] ||= { presencas: [] }).presencas.push({ turma, fonte });
  }
  return fichas;
}
