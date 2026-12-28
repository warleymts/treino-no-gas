// Estado do app + ações. As telas leem de E e chamam as ações; cada ação grava localmente e sincroniza na nuvem.
import * as db from './db.js';
import * as L from './logica.js';
import * as N from './nuvem.js';
import { EXERCICIOS } from './dados/exercicios.js';

const PADRAO = { meta: null, som: true, vibra: true, tela: true, tema: 'auto', instalarVisto: false };
const CORPO_PADRAO = { alturaCm: null, metaKg: null };

export const E = {
  pronto: false, guarda: true, hoje: L.iso(new Date()),
  plano: L.fichaVazia(), ajustes: { ...PADRAO }, regs: {}, meus: {}, sessoes: [], fotos: new Map(),
  corpo: { ...CORPO_PADRAO }, pesagens: [],
  conta: null,
  nuvem: { ativo: false, estado: 'desconectado', erro: '', bloqueadoPopup: false },
  descanso: null, segura: null, aviso: null, versaoNova: false,
};

const ouvintes = new Set();
export const assina = f => { ouvintes.add(f); return () => ouvintes.delete(f); };
export const muda = () => { for (const f of ouvintes) f(); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- avisos (com desfazer) ---------- */
let sumir = 0;
export function avisa(texto, acao) {
  clearTimeout(sumir);
  E.aviso = { texto, acao, id: uid() };
  sumir = setTimeout(() => { E.aviso = null; muda(); }, acao ? 7000 : 4000);
  muda();
}
export const fechaAviso = () => { clearTimeout(sumir); E.aviso = null; muda(); };
const falhou = e => { console.error(e); avisa(e?.name === 'QuotaExceededError' ? 'O celular está sem espaço: isso não foi salvo.' : 'Não consegui salvar. Tente de novo.'); };

/* ---------- gravação local + nuvem ---------- */
let timerConfig = 0;
function agendaConfigNuvem() {
  if (!E.conta) return;
  clearTimeout(timerConfig);
  timerConfig = setTimeout(() => N.salvaConfigNuvem(E), 350);
}

const guardaKV = (k, sincroniza = true) => {
  db.grava('kv', E[k], k).catch(falhou);
  if (sincroniza && ['plano', 'ajustes', 'regs', 'meus', 'corpo'].includes(k)) agendaConfigNuvem();
};
export const guardaSessao = s => {
  s.updatedAt = Date.now();
  db.grava('sessoes', s, undefined).catch(falhou);
  N.salvaSessaoNuvem(s);
};
const guardaPesagens = () => db.grava('kv', E.pesagens, 'pesagens').catch(falhou);

export async function carrega() {
  E.guarda = await db.abre();
  try {
    const [plano, ajustes, regs, meus, descanso, corpo, pesagens, sessoes, fotos] = await Promise.all([
      db.le('kv', 'plano'), db.le('kv', 'ajustes'), db.le('kv', 'regs'), db.le('kv', 'meus'),
      db.le('kv', 'descanso'), db.le('kv', 'corpo'), db.le('kv', 'pesagens'),
      db.todos('sessoes'), db.chaves('fotos'),
    ]);
    if (plano) E.plano = plano;
    E.ajustes = { ...PADRAO, ...ajustes };
    E.regs = regs ?? {}; E.meus = meus ?? {};
    E.corpo = { ...CORPO_PADRAO, ...corpo };
    E.pesagens = Array.isArray(pesagens) ? pesagens : [];
    E.sessoes = sessoes ?? [];
    E.fotos = new Map((fotos ?? []).map(k => [k, null]));
    if (descanso && Date.now() - descanso.ate < 6e5) E.descanso = descanso;
  } catch (e) { falhou(e); }
  E.pronto = true;
  viraDia();
}

/** Inicia conexão com Firebase Auth / Firestore sem travar o uso offline */
export function iniciaConta(aoTema) {
  return new Promise(resolve => {
    let resolveu = false;
    const termina = () => { if (!resolveu) { resolveu = true; resolve(); } };
    const t = setTimeout(termina, 1800);
    N.iniciaNuvem({
      aoPronto: () => { clearTimeout(t); E.nuvem.ativo = true; muda(); termina(); },
      aoConta: conta => {
        E.conta = conta;
        E.nuvem.erro = '';
        E.nuvem.bloqueadoPopup = false;
        E.nuvem.estado = conta ? 'sincronizando' : 'desconectado';
        muda();
      },
      aoEstado: estado => { E.nuvem.estado = estado; E.nuvem.erro = ''; muda(); },
      aoErro: erro => { E.nuvem.estado = 'erro'; E.nuvem.erro = erro; muda(); },
      pegaLocal: () => ({ plano: E.plano, ajustes: E.ajustes, regs: E.regs, meus: E.meus, corpo: E.corpo, sessoes: E.sessoes, pesagens: E.pesagens }),
      aplicaConfig: cfg => {
        if (cfg.plano) { E.plano = cfg.plano; guardaKV('plano', false); }
        if (cfg.ajustes) { E.ajustes = { ...PADRAO, ...cfg.ajustes }; guardaKV('ajustes', false); aoTema?.(); }
        if (cfg.regs) { E.regs = cfg.regs; guardaKV('regs', false); }
        if (cfg.meus) { E.meus = cfg.meus; guardaKV('meus', false); }
        if (cfg.corpo) { E.corpo = { ...CORPO_PADRAO, ...cfg.corpo }; guardaKV('corpo', false); }
        muda();
      },
      mesclaSessoes: lista => {
        const m = new Map(E.sessoes.map(s => [s.id, s]));
        for (const s of lista) {
          const cur = m.get(s.id);
          if (!cur || (s.updatedAt ?? 0) >= (cur.updatedAt ?? 0)) {
            m.set(s.id, s);
            db.grava('sessoes', s, undefined).catch(falhou);
          }
        }
        E.sessoes = [...m.values()];
        muda();
      },
      substituiSessoes: lista => {
        const antigos = new Set(E.sessoes.map(s => s.id));
        const novos = new Set(lista.map(s => s.id));
        for (const id of antigos) if (!novos.has(id)) db.apaga('sessoes', id).catch(falhou);
        for (const s of lista) db.grava('sessoes', s, undefined).catch(falhou);
        E.sessoes = lista;
        muda();
      },
      mesclaPesagens: lista => {
        const m = new Map(E.pesagens.map(p => [p.id, p]));
        for (const p of lista) {
          const cur = m.get(p.id);
          if (!cur || (p.updatedAt ?? 0) >= (cur.updatedAt ?? 0)) m.set(p.id, p);
        }
        E.pesagens = [...m.values()];
        guardaPesagens();
        muda();
      },
      substituiPesagens: lista => {
        E.pesagens = lista;
        guardaPesagens();
        muda();
      },
    }).then(ok => {
      if (!ok) { clearTimeout(t); E.nuvem.ativo = false; termina(); }
    }).catch(() => {
      clearTimeout(t); E.nuvem.ativo = false; termina();
    });
  });
}

export async function entrarComGoogle() {
  E.nuvem.erro = '';
  E.nuvem.bloqueadoPopup = false;
  muda();
  const r = await N.entrarGoogle();
  if (r.erro) {
    E.nuvem.erro = r.erro;
    E.nuvem.bloqueadoPopup = Boolean(r.bloqueadoPopup);
    muda();
    avisa(r.erro);
    return false;
  }
  if (r.ok) avisa('Conta Google conectada');
  return true;
}

export async function sairDaConta() {
  await N.sairGoogle();
  E.conta = null;
  E.nuvem.estado = 'desconectado';
  E.nuvem.erro = '';
  avisa('Você saiu da conta. Seus dados continuam neste aparelho.');
}

export const urlParaAbrir = N.urlStandalone;
export const emIframe = N.emIframe;

/** Vira o dia com o app aberto e fecha treino esquecido em outro dia */
export function viraDia() {
  E.hoje = L.iso(new Date());
  for (const s of L.esquecidas(E.sessoes, E.hoje, Date.now())) { s.fim = L.ultimoToque(s); guardaSessao(s); }
  muda();
}
let pediu = false;
export function pedeGuardar() { if (!pediu) { pediu = true; navigator.storage?.persist?.().catch(() => {}); } }

/* ---------- consultas ---------- */
export const ex = id => L.acha(id, E.meus);
export const catalogo = () => [...Object.values(E.meus), ...EXERCICIOS];
export const diasComFicha = () => E.plano.dias.filter(d => d.itens.length).length;
export const meta = () => E.ajustes.meta ?? diasComFicha();
/** Treino de hoje: o que está em aberto ou o último concluído no dia */
export function sessaoDeHoje() {
  return L.emAberto(E.sessoes, E.hoje, Date.now()) ?? L.ordenadas(E.sessoes.filter(s => s.dia === E.hoje)).at(-1) ?? null;
}

/* ---------- peso e IMC ---------- */
export function ajustaCorpo(patch) {
  E.corpo = { ...E.corpo, ...patch };
  guardaKV('corpo');
  pedeGuardar();
  muda();
}
export function registraPesagem({ dia, kg, obs = '' }) {
  const agora = Date.now();
  const p = { id: uid(), dia: dia || E.hoje, kg: Math.round(kg * 10) / 10, obs: obs.trim().slice(0, 120), criadoEm: agora, updatedAt: agora };
  E.pesagens = [...E.pesagens, p];
  guardaPesagens();
  N.salvaPesagemNuvem(p);
  pedeGuardar();
  avisa(`Peso registrado: ${L.mostra(p.kg, 1)} kg`);
  return p;
}
export function editaPesagem(id, patch) {
  const p = E.pesagens.find(x => x.id === id);
  if (!p) return;
  if (patch.dia) p.dia = patch.dia;
  if (patch.kg != null) p.kg = Math.round(patch.kg * 10) / 10;
  if (patch.obs != null) p.obs = patch.obs.trim().slice(0, 120);
  p.updatedAt = Date.now();
  guardaPesagens();
  N.salvaPesagemNuvem(p);
  muda();
}
export function apagaPesagem(p) {
  E.pesagens = E.pesagens.filter(x => x.id !== p.id);
  guardaPesagens();
  N.apagaPesagemNuvem(p.id);
  avisa('Pesagem apagada', {
    nome: 'Desfazer',
    faz() {
      E.pesagens = [...E.pesagens, p];
      guardaPesagens();
      N.salvaPesagemNuvem(p);
      muda();
    },
  });
}

/* ---------- check-in ---------- */
export function fazCheckin(dia) {
  const d = dia == null ? null : E.plano.dias[dia];
  const s = {
    id: uid(), dia: E.hoje, inicio: Date.now(), fim: null, manual: false, diaFicha: dia,
    nome: d ? L.nomeDoDia(d, E.meus) : 'Treino livre',
    itens: d ? d.itens.map(paraTreino) : [],
    updatedAt: Date.now(),
  };
  E.sessoes.push(s); guardaSessao(s); pedeGuardar(); muda();
  return s;
}
const paraTreino = ({ k, ex, ...alvo }) => ({ k, ex, alvo: { ...alvo }, series: [] });
export function apagaSessao(s, texto) {
  E.sessoes = E.sessoes.filter(x => x !== s);
  db.apaga('sessoes', s.id).catch(falhou);
  N.apagaSessaoNuvem(s.id);
  paraDescanso();
  avisa(texto, { nome: 'Desfazer', faz() { E.sessoes.push(s); guardaSessao(s); muda(); } });
}
export function conclui(s) { s.fim = Date.now(); guardaSessao(s); paraDescanso(); }
export function reabre(s) { s.fim = null; guardaSessao(s); muda(); }
export function registraDia(dia, diaFicha = null) {
  const idx = diaFicha ?? L.diaDaSemana(dia);
  const d = E.plano.dias[idx], t = L.deIso(dia).getTime();
  const s = {
    id: uid(), dia, inicio: t, fim: t, manual: true, diaFicha: null,
    nome: L.nomeDoDia(d, E.meus) || 'Treino',
    itens: [],
    updatedAt: Date.now(),
  };
  E.sessoes.push(s); guardaSessao(s);
  avisa(`Treino de ${L.dataCurta(dia)} marcado`, {
    nome: 'Desfazer',
    faz() { E.sessoes = E.sessoes.filter(x => x !== s); db.apaga('sessoes', s.id).catch(falhou); N.apagaSessaoNuvem(s.id); muda(); },
  });
  return s;
}

/* ---------- séries ---------- */
export function fazSerie(s, it, v, ultimaDoTreino, comDescanso = true) {
  it.series.push({ ...v, em: Date.now() });
  if (s.manual) s.manual = false;
  guardaSessao(s);
  if (comDescanso) {
    if (it.alvo.desc > 0 && !ultimaDoTreino) comecaDescanso(it.alvo.desc); else paraDescanso();
  } else {
    muda();
  }
}
export function mudaSerie(s, it, i, v) { it.series[i] = { ...it.series[i], ...v }; guardaSessao(s); muda(); }
export function tiraSerie(s, it, i) {
  const [x] = it.series.splice(i, 1); guardaSessao(s);
  avisa('Série apagada', { nome: 'Desfazer', faz() { it.series.splice(i, 0, x); guardaSessao(s); muda(); } });
}
export function poeNoTreino(s, ids) { for (const id of ids) s.itens.push(paraTreino(L.itemNovo(ex(id), uid()))); guardaSessao(s); muda(); }
export function trocaNoTreino(s, it, id) {
  const i = s.itens.indexOf(it), velho = ex(it.ex), novo = ex(id);
  const alvo = velho.tipo === novo.tipo ? { ...it.alvo, kg: null, obs: '' } : paraTreino(L.itemNovo(novo, it.k)).alvo;
  const n = { k: uid(), ex: id, alvo, series: [] };
  if (it.series.length) { const antes = it.alvo.series; it.alvo.series = it.series.length; s.itens.splice(i + 1, 0, n); n.alvo.series = Math.max(1, antes - it.series.length); }
  else s.itens[i] = n;
  guardaSessao(s); muda();
  return s.itens.indexOf(n);
}
export function tiraDoTreino(s, it) {
  const i = s.itens.indexOf(it); s.itens.splice(i, 1); guardaSessao(s);
  avisa(`${ex(it.ex).nome} saiu do treino de hoje`, { nome: 'Desfazer', faz() { s.itens.splice(i, 0, it); guardaSessao(s); muda(); } });
}

/* ---------- descanso e tempo parado ---------- */
export function comecaDescanso(seg) { E.descanso = { ate: Date.now() + seg * 1000, total: seg, tocou: false }; guardaKV('descanso', false); muda(); }
export function mexeDescanso(d) {
  const r = E.descanso; if (!r) return;
  r.ate = Math.max(Date.now(), r.ate + d * 1000); r.total = Math.max(r.total, (r.ate - Date.now()) / 1000); r.tocou = false; guardaKV('descanso', false); muda();
}
export function paraDescanso() { if (E.descanso) { E.descanso = null; guardaKV('descanso', false); } muda(); }

/* ---------- ficha ---------- */
export const guardaPlano = () => { guardaKV('plano'); pedeGuardar(); muda(); };
export function trocaPlano(f, texto) {
  const antes = structuredClone(E.plano); f(E.plano); guardaPlano();
  if (texto) avisa(texto, { nome: 'Desfazer', faz() { E.plano = antes; guardaPlano(); } });
}
export const poeNaFicha = (dia, ids) => trocaPlano(p => p.dias[dia].itens.push(...ids.map(id => L.itemNovo(ex(id), uid()))));
/** Aplica o modelo e devolve o primeiro dia com treino (1 = segunda) */
export function usaModelo(m) {
  trocaPlano(p => {
    p.dias = L.fichaVazia().dias;
    for (const [d, [nome, itens]] of Object.entries(m.plano)) {
      p.dias[d] = { nome, itens: itens.map(i => { const [id, extra] = Array.isArray(i) ? i : [i]; return L.itemNovo(ex(id), uid(), extra); }) };
    }
  }, `Ficha montada: ${m.nome}`);
  return Math.min(...Object.keys(m.plano).map(Number)) + 1;
}

/* ---------- ajustes, regulagem, exercícios próprios ---------- */
export function ajusta(k, v) { E.ajustes[k] = v; guardaKV('ajustes'); muda(); }
export function anotaReg(id, t) { t = t.trim(); if (t) E.regs[id] = t; else delete E.regs[id]; guardaKV('regs'); muda(); }
export function criaExercicio(d) { E.meus[d.id] = d; guardaKV('meus'); muda(); }
export function apagaExercicio(id) {
  const e = E.meus[id], plano = structuredClone(E.plano);
  delete E.meus[id]; for (const d of E.plano.dias) d.itens = d.itens.filter(i => i.ex !== id);
  guardaKV('meus'); guardaKV('plano');
  avisa(`${e.nome} foi apagado`, { nome: 'Desfazer', faz() { E.meus[id] = e; E.plano = plano; guardaKV('meus'); guardaKV('plano'); muda(); } });
}

/* ---------- fotos ---------- */
const urls = new Map();
/** URL da foto; mini = versão pequena para listas */
export function urlFoto(id, mini) {
  const k = (mini ? 'm:' : 'g:') + id;
  if (!urls.has(k)) urls.set(k, db.le('fotos', id).then(f => f ? URL.createObjectURL(new Blob([mini ? f.mini : f.buf], { type: f.tipo })) : null).catch(() => null));
  return urls.get(k);
}
const esquece = id => { for (const p of ['m:', 'g:']) { urls.get(p + id)?.then(u => u && URL.revokeObjectURL(u)); urls.delete(p + id); } };
async function encolhe(img, lado, q) {
  const e = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * e)); c.height = Math.max(1, Math.round(img.naturalHeight * e));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
  if (!b) throw new Error('canvas vazio');
  return b.arrayBuffer();
}
/** Reduz a foto no próprio aparelho; o canvas também descarta local e data gravados pela câmera */
export async function poeFoto(id, arquivo) {
  const u = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    await new Promise((ok, erro) => { img.onload = ok; img.onerror = () => erro(new Error('imagem inválida')); img.src = u; });
    const f = { ex: id, tipo: 'image/jpeg', buf: await encolhe(img, 1080, .8), mini: await encolhe(img, 260, .75), em: Date.now() };
    await db.grava('fotos', f); esquece(id); E.fotos.set(id, f.em); pedeGuardar(); muda();
    return true;
  } catch (e) {
    console.error(e);
    avisa(e?.name === 'QuotaExceededError' ? 'O celular está sem espaço para a foto.' : 'Não consegui abrir essa imagem. Tente outra foto.');
    return false;
  } finally { URL.revokeObjectURL(u); }
}
export async function tiraFoto(id) {
  const f = await db.le('fotos', id); await db.apaga('fotos', id).catch(falhou); esquece(id); E.fotos.delete(id);
  avisa('Foto apagada', { nome: 'Desfazer', async faz() { await db.grava('fotos', f); E.fotos.set(id, Date.now()); muda(); } });
}

/* ---------- backup ---------- */
const paraB64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer;
export async function montaBackup() {
  const fotos = (await db.todos('fotos')).map(f => ({ ex: f.ex, tipo: f.tipo, em: f.em, b64: paraB64(f.buf), mini: paraB64(f.mini) }));
  return new File([JSON.stringify({
    app: 'no-gas', versao: 2, em: new Date().toISOString(),
    plano: E.plano, ajustes: E.ajustes, regs: E.regs, meus: E.meus,
    corpo: E.corpo, pesagens: E.pesagens,
    sessoes: E.sessoes, fotos,
  })], `no-gas-${E.hoje}.json`, { type: 'application/json' });
}
export async function leBackup(arquivo) {
  let j; try { j = JSON.parse(await arquivo.text()); } catch { return { erro: 'Este arquivo não é uma cópia do No Gás.' }; }
  const erro = L.confereBackup(j);
  return erro ? { erro } : { j };
}
export async function aplicaBackup(j) {
  const kv = {
    plano: j.plano, ajustes: { ...PADRAO, ...j.ajustes }, regs: j.regs ?? {}, meus: j.meus ?? {},
    corpo: { ...CORPO_PADRAO, ...j.corpo }, pesagens: Array.isArray(j.pesagens) ? j.pesagens : [],
    descanso: null,
  };
  const fotos = j.fotos.map(f => ({ ex: f.ex, tipo: f.tipo, em: f.em ?? 0, buf: deB64(f.b64), mini: deB64(f.mini ?? f.b64) }));
  await db.substitui({ kv, sessoes: j.sessoes, fotos });
  for (const id of E.fotos.keys()) esquece(id);
  Object.assign(E, kv, { sessoes: j.sessoes, fotos: new Map(fotos.map(f => [f.ex, f.em])) });
  N.substituiTudoNuvem(E);
  viraDia();
}
export async function apagaTudo() {
  await db.substitui({ kv: {}, sessoes: [], fotos: [] });
  for (const id of E.fotos.keys()) esquece(id);
  Object.assign(E, {
    plano: L.fichaVazia(), ajustes: { ...PADRAO }, regs: {}, meus: {},
    corpo: { ...CORPO_PADRAO }, pesagens: [], sessoes: [], fotos: new Map(), descanso: null,
  });
  N.substituiTudoNuvem(E);
  muda();
}
