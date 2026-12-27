// Regras do app, sem tela e sem banco: tudo aqui é testável com `node --test`.
import { POR_ID, GRUPOS_CURTOS } from './dados/exercicios.js';

/* ---------- datas (sempre no fuso do aparelho) ---------- */
const p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const somaDias = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
/** 0 = segunda ... 6 = domingo */
export const diaDaSemana = s => (deIso(s).getDay() + 6) % 7;
export const segundaDe = s => somaDias(s, -diaDaSemana(s));
export const diasEntre = (a, b) => Math.round((deIso(b) - deIso(a)) / 864e5);

export const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
export const DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const dataLonga = s => { const d = deIso(s); return `${DIAS[diaDaSemana(s)]}, ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`; };
export const dataCurta = s => { const d = deIso(s); return `${d.getDate()}/${d.getMonth() + 1}`; };
export const hora = ts => { const d = new Date(ts); return `${d.getHours()}:${p2(d.getMinutes())}`; };

/** Semanas do mês (segunda a domingo); null fora do mês. mes: 0 a 11 */
export function gradeDoMes(ano, mes) {
  const n = new Date(ano, mes + 1, 0).getDate();
  const vazio = (new Date(ano, mes, 1, 12).getDay() + 6) % 7;
  const c = Array(vazio).fill(null);
  for (let d = 1; d <= n; d++) c.push(`${ano}-${p2(mes + 1)}-${p2(d)}`);
  while (c.length % 7) c.push(null);
  return c;
}

/* ---------- números ---------- */
/** "12,5" ou "12.5" -> 12.5; vazio ou inválido -> null */
export function num(t) {
  if (typeof t === 'number') return Number.isFinite(t) ? t : null;
  const s = String(t ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n < 1e5 ? n : null;
}
export const mostra = (n, casas = 2) => n == null ? '' : n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
export const relogio = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${p2(s % 60)}`; };
export const duracao = min => {
  min = Math.max(1, Math.round(min));
  return min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`;
};
/** "10-12", "10 a 12", "12" -> [10, 12] */
export function faixa(t) {
  const n = String(t ?? '').match(/\d+/g);
  if (!n) return null;
  const a = Number(n[0]), b = Number(n[1] ?? n[0]);
  return [Math.min(a, b), Math.max(a, b)];
}
export const passoKg = (equip, kg) => equip === 'h' ? (kg != null && kg >= 10 ? 2 : 1) : equip === 'm' ? 5 : equip === 'p' ? 2.5 : 2;

/* ---------- exercícios ---------- */
export const acha = (id, meus = {}) => POR_ID.get(id) ?? meus[id] ?? { id, nome: 'Exercício apagado', grupo: '', equip: 'm', tipo: 'c', semDesenho: true, quadros: 0, ajuda: [], outros: [], dicas: [] };
export const simples = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Busca por palavras soltas, sem acento, no nome, apelidos e músculo */
export function busca(lista, texto, grupos) {
  const ps = simples(texto).split(' ').filter(Boolean);
  if (!ps.length) return lista;
  const nota = e => {
    const nome = simples(e.nome), tudo = `${nome} ${simples(e.outros.join(' '))} ${simples(grupos[e.grupo])}`;
    if (!ps.every(p => tudo.includes(p))) return -1;
    return (nome.startsWith(ps[0]) ? 4 : 0) + (ps.every(p => nome.includes(p)) ? 2 : 0);
  };
  return lista.map((e, i) => [nota(e), i, e]).filter(x => x[0] >= 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[2]);
}
/** Trocas possíveis quando a máquina está ocupada: mesmo músculo, mesmo tipo primeiro */
export const parecidos = (ex, lista) => lista.filter(e => e.id !== ex.id && e.grupo === ex.grupo)
  .sort((a, b) => (b.tipo === ex.tipo) - (a.tipo === ex.tipo) || (b.equip === ex.equip) - (a.equip === ex.equip));

/* ---------- ficha ---------- */
export const fichaVazia = () => ({ dias: Array.from({ length: 7 }, () => ({ nome: '', itens: [] })) });
export function itemNovo(ex, k, extra = {}) {
  const base = { k, ex: ex.id, series: 3, desc: 60, obs: '' };
  if (ex.tipo === 'a') return { ...base, series: 1, desc: 0, min: 20, ...extra };
  if (ex.tipo === 't') return { ...base, seg: 30, ...extra };
  return { ...base, reps: ex.tipo === 'r' ? '12' : '10-12', kg: null, ...extra };
}
/** Nome automático do dia pelos músculos: "Peito e tríceps" */
export function nomeSugerido(itens, meus) {
  const cont = new Map();
  for (const i of itens) { const g = GRUPOS_CURTOS[acha(i.ex, meus).grupo]; if (g) cont.set(g, (cont.get(g) ?? 0) + 1); }
  if (!cont.size) return '';
  const so = [...cont.keys()].filter(g => g !== 'cardio' && g !== 'abdômen' && g !== 'panturrilha');
  const gs = so.length ? so : [...cont.keys()];
  if (gs.length > 3) return 'Corpo todo';
  const t = gs.length > 1 ? `${gs.slice(0, -1).join(', ')} e ${gs.at(-1)}` : gs[0];
  return t[0].toUpperCase() + t.slice(1);
}
export const nomeDoDia = (dia, meus) => dia.nome.trim() || nomeSugerido(dia.itens, meus);
/** Texto curto da meta: "3 × 10 a 12", "3 × 30 s", "20 min" */
export function textoAlvo(it, ex) {
  if (ex.tipo === 'a') return `${it.min ?? 20} min`;
  if (ex.tipo === 't') return `${it.series} × ${it.seg ?? 30} s`;
  const f = faixa(it.reps);
  return `${it.series} × ${f ? (f[0] === f[1] ? f[0] : `${f[0]} a ${f[1]}`) : (it.reps || '12')}`;
}
/** Tempo previsto em minutos: execução + descanso + troca de aparelho */
export function estimativa(itens, meus) {
  let s = 0;
  for (const it of itens) {
    const ex = acha(it.ex, meus);
    if (ex.tipo === 'a') { s += (it.min ?? 20) * 60 + 60; continue; }
    s += it.series * ((ex.tipo === 't' ? it.seg ?? 30 : 40) + (it.desc ?? 60)) + 60;
  }
  return Math.max(5, Math.round(s / 60 / 5) * 5);
}

/* ---------- treinos feitos ---------- */
export const seriesFeitas = s => s.itens.reduce((n, i) => n + i.series.length, 0);
export const completo = it => it.series.length >= it.alvo.series;
export const ordenadas = ss => [...ss].sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : a.inicio - b.inicio);
export const ultimoToque = s => Math.max(s.inicio, s.fim ?? 0, ...s.itens.flatMap(i => i.series.map(x => x.em ?? 0)));
/** Treino em aberto que ainda vale: do dia, ou virando a meia-noite (até 5 h parado) */
export function emAberto(ss, hoje, agora) {
  return ss.find(s => s.fim == null && !s.manual && (s.dia === hoje || agora - ultimoToque(s) < 5 * 36e5)) ?? null;
}
/** Treinos esquecidos abertos em outro dia: fecha na hora da última série */
export const esquecidas = (ss, hoje, agora) => ss.filter(s => s.fim == null && !s.manual && s !== emAberto(ss, hoje, agora));

/** Última vez que fez o exercício (fora a sessão atual) */
export function ultimaVez(ss, ex, foraDe) {
  const o = ordenadas(ss);
  for (let i = o.length - 1; i >= 0; i--) {
    if (o[i].id === foraDe) continue;
    const it = o[i].itens.find(x => x.ex === ex && x.series.length);
    if (it) return { dia: o[i].dia, series: it.series, alvo: it.alvo };
  }
  return null;
}
/** Valores que já vêm preenchidos na próxima série */
export function sugestao(it, ex, ultima) {
  const n = it.series.length, feita = it.series.at(-1), antes = ultima?.series[Math.min(n, (ultima?.series.length ?? 1) - 1)];
  const f = faixa(it.alvo.reps);
  if (ex.tipo === 'a') return { min: it.alvo.min ?? 20, km: null };
  if (ex.tipo === 't') return { seg: feita?.seg ?? antes?.seg ?? it.alvo.seg ?? 30 };
  return { kg: feita?.kg ?? antes?.kg ?? it.alvo.kg ?? null, reps: antes?.reps ?? f?.[1] ?? feita?.reps ?? 12 };
}
export function textoSerie(x, ex) {
  if (ex.tipo === 'a') return [x.min != null && `${mostra(x.min)} min`, x.km && `${mostra(x.km)} km`].filter(Boolean).join(', ');
  if (ex.tipo === 't') return `${x.seg} s`;
  return x.kg ? `${mostra(x.kg)} kg × ${x.reps}` : `${x.reps} rep.`;
}
/** Junta séries iguais: "3 séries de 40 kg × 12" vira "40 kg × 12, 12, 10" */
export function resumoSeries(ss, ex) {
  if (ex.tipo === 'a' || ex.tipo === 't') return ss.map(x => textoSerie(x, ex)).join(', ');
  const g = [];
  for (const x of ss) { const u = g.at(-1); if (u && (u.kg || 0) === (x.kg || 0)) u.r.push(x.reps); else g.push({ kg: x.kg, r: [x.reps] }); }
  return g.map(u => u.kg ? `${mostra(u.kg)} kg × ${u.r.join(', ')}` : `${u.r.join(', ')} rep.`).join('; ');
}
/** Fechou todas as séries no topo da faixa na última vez? Então dá para pensar em subir a carga */
export function podeSubir(ultima) {
  const f = faixa(ultima?.alvo?.reps);
  return !!f && ultima.series.length >= (ultima.alvo.series ?? 1) && ultima.series.every(x => x.kg > 0 && x.reps >= f[1]);
}
export const volume = s => s.itens.reduce((t, i) => t + i.series.reduce((v, x) => v + (x.kg || 0) * (x.reps || 0), 0), 0);
/** Medida de evolução: carga máxima, ou repetições, segundos, minutos */
export function medida(series, ex) {
  const m = k => Math.max(0, ...series.map(x => x[k] || 0));
  if (ex.tipo === 'a') return series.reduce((t, x) => t + (x.min || 0), 0);
  if (ex.tipo === 't') return m('seg');
  return m('kg') || (ex.tipo === 'r' ? m('reps') : 0);
}
export const unidade = (ex, comCarga = true) => ex.tipo === 'a' ? 'min' : ex.tipo === 't' ? 's' : ex.tipo === 'r' && !comCarga ? 'rep.' : 'kg';
export function evolucao(ss, ex) {
  const c = ordenadas(ss).flatMap(s => { const x = s.itens.filter(i => i.ex === ex.id).flatMap(i => i.series); return x.length ? [{ dia: s.dia, series: x }] : []; });
  const comCarga = c.some(p => p.series.some(x => x.kg > 0));
  const usa = ex.tipo === 'r' && !comCarga ? 'reps' : null;
  return { comCarga, pontos: c.map(p => ({ dia: p.dia, v: usa ? Math.max(...p.series.map(x => x.reps || 0)) : ex.tipo === 'r' ? Math.max(...p.series.map(x => x.kg || 0)) : medida(p.series, ex) })).filter(p => p.v > 0) };
}
/** Exercícios em que a sessão bateu a maior carga anterior (precisa ter histórico) */
export function recordes(s, ss, meus) {
  const antes = ss.filter(o => o.id !== s.id && (o.dia < s.dia || (o.dia === s.dia && o.inicio < s.inicio)));
  return s.itens.filter(i => {
    const ex = acha(i.ex, meus);
    if (ex.tipo !== 'c' || !i.series.length) return false;
    const m = Math.max(0, ...antes.flatMap(o => o.itens.filter(x => x.ex === i.ex).flatMap(x => x.series.map(y => y.kg || 0))));
    return m > 0 && Math.max(...i.series.map(x => x.kg || 0)) > m;
  }).map(i => i.ex);
}

/* ---------- painel ---------- */
export const diasTreinados = ss => new Set(ss.map(s => s.dia));
export function treinosNaSemana(ss, dia) {
  const a = segundaDe(dia), b = somaDias(a, 6);
  return [...diasTreinados(ss)].filter(d => d >= a && d <= b).length;
}
/** Semanas seguidas batendo a meta. A semana atual só soma quando fecha; antes disso não quebra. */
export function sequencia(ss, meta, hoje) {
  if (!meta) return 0;
  const cont = new Map();
  for (const d of diasTreinados(ss)) { const k = segundaDe(d); cont.set(k, (cont.get(k) ?? 0) + 1); }
  let k = segundaDe(hoje), n = 0;
  if ((cont.get(k) ?? 0) >= meta) n++;
  for (k = somaDias(k, -7); (cont.get(k) ?? 0) >= meta; k = somaDias(k, -7)) n++;
  return n;
}
/** Dias em que a meta da semana foi batida: no máximo um azulejo amarelo por linha do mural */
export function diasDeMeta(ss, meta) {
  const cont = new Map(), r = new Set();
  for (const d of [...diasTreinados(ss)].sort()) { const k = segundaDe(d), n = (cont.get(k) ?? 0) + 1; cont.set(k, n); if (n === meta) r.add(d); }
  return r;
}
/** Quantas semanas do ano bateram a meta (a semana conta no ano da sua quinta-feira) */
export const semanasNaMeta = (ss, meta, ano) => [...diasDeMeta(ss, meta)].filter(d => somaDias(segundaDe(d), 3).startsWith(ano + '-')).length;
export function porSemana(ss, hoje, n = 12) {
  const d = diasTreinados(ss), r = [];
  for (let i = n - 1; i >= 0; i--) {
    const a = somaDias(segundaDe(hoje), -7 * i), b = somaDias(a, 6);
    r.push({ semana: a, n: [...d].filter(x => x >= a && x <= b).length });
  }
  return r;
}
export function seriesPorGrupo(ss, de, ate, meus) {
  const m = new Map();
  for (const s of ss) if (s.dia >= de && s.dia <= ate) for (const i of s.itens) {
    const ex = acha(i.ex, meus);
    if (ex.tipo === 'a' || !ex.grupo || !i.series.length) continue;
    m.set(ex.grupo, (m.get(ex.grupo) ?? 0) + i.series.length);
  }
  return [...m].map(([grupo, n]) => ({ grupo, n })).sort((a, b) => b.n - a.n);
}
export function duracaoMedia(ss) {
  const t = ss.filter(s => !s.manual && s.fim && seriesFeitas(s) > 0).map(s => (s.fim - s.inicio) / 6e4).filter(m => m >= 3 && m <= 300);
  return t.length ? t.reduce((a, b) => a + b, 0) / t.length : null;
}
/** Exercícios já feitos, do mais frequente para o menos */
export function maisFeitos(ss) {
  const m = new Map();
  for (const s of ss) for (const i of s.itens) if (i.series.length) m.set(i.ex, (m.get(i.ex) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}

/* ---------- backup ---------- */
/** Lembra da cópia a cada 12 treinos sem guardar (perto de um mês) */
export const pedeCopia = (ss, ultima) => ss.filter(s => s.inicio > (ultima ?? 0)).length >= 12;
export function confereBackup(j) {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(j) || j.app !== 'no-gas') return 'Este arquivo não é uma cópia do No Gás.';
  if (!(j.versao >= 1 && j.versao <= 1)) return 'Esta cópia é de uma versão mais nova do app. Atualize o app e tente de novo.';
  if (!obj(j.plano) || !Array.isArray(j.plano.dias) || j.plano.dias.length !== 7 || !j.plano.dias.every(d => obj(d) && typeof d.nome === 'string' && Array.isArray(d.itens) && d.itens.every(i => obj(i) && typeof i.ex === 'string' && typeof i.k === 'string'))) return 'A cópia está incompleta: a ficha não abriu.';
  const serie = x => obj(x) && ['kg', 'reps', 'seg', 'min', 'km', 'em'].every(k => x[k] == null || Number.isFinite(x[k]));
  if (!Array.isArray(j.sessoes) || !j.sessoes.every(s => obj(s) && typeof s.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(s.dia) && Number.isFinite(s.inicio) && Array.isArray(s.itens) && s.itens.every(i => obj(i) && typeof i.ex === 'string' && obj(i.alvo) && Array.isArray(i.series) && i.series.every(serie)))) return 'A cópia está incompleta: o histórico não abriu.';
  if (!Array.isArray(j.fotos) || !j.fotos.every(f => obj(f) && typeof f.ex === 'string' && typeof f.b64 === 'string' && /^image\/(jpeg|png|webp)$/.test(f.tipo))) return 'A cópia está incompleta: as fotos não abriram.';
  return null;
}
