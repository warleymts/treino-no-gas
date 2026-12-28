// Estado do app + ações. As telas leem de E e chamam as ações; cada ação grava localmente e sincroniza na nuvem.
import * as db from './db.js';
import * as L from './logica.js';
import * as N from './nuvem.js';
import * as NOTIF from './notificacoes.js';
import { EXERCICIOS } from './dados/exercicios.js';

const PADRAO = { meta: null, som: true, vibra: true, tela: true, tema: 'auto', instalarVisto: false };
const CORPO_PADRAO = { alturaCm: null, metaKg: null };
const PERFIL_PADRAO = { nome: '', foto: '', fotoCustom: false, codigoAmigo: '' };
const NOTIFS_PADRAO = { amigos: true, descanso: true, lembrete: { ativo: false, hora: '18:00', dias: [] }, bannerDispensado: false };

export const E = {
  pronto: false, guarda: true, hoje: L.iso(new Date()),
  plano: L.fichaVazia(), ajustes: { ...PADRAO }, regs: {}, meus: {}, sessoes: [], fotos: new Map(),
  corpo: { ...CORPO_PADRAO }, pesagens: [],
  perfil: { ...PERFIL_PADRAO }, amigos: [], bloqueados: [],
  notifs: { ...NOTIFS_PADRAO, lembrete: { ...NOTIFS_PADRAO.lembrete } },
  conta: null,
  nuvem: { ativo: false, estado: 'desconectado', erro: '', bloqueadoPopup: false },
  social: { perfis: {}, pagosPorUid: {}, reacoes: {}, convitePendente: null },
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
export function marcaVersaoNova() {
  if (E.versaoNova) return;
  E.versaoNova = true;
  muda();
  avisa('Tem versão nova do No Gás!', { nome: 'Atualizar', faz: () => location.reload() });
}
export async function checaAtualizacao(forca = false) {
  if (!('serviceWorker' in navigator)) return false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    await reg.update().catch(() => {});
    const alvo = reg.active || navigator.serviceWorker.controller;
    alvo?.postMessage({ tipo: 'conferir', forca });
    return true;
  } catch { return false; }
}
const falhou = e => { console.error(e); avisa(e?.name === 'QuotaExceededError' ? 'O celular está sem espaço: isso não foi salvo.' : 'Não consegui salvar. Tente de novo.'); };

/* ---------- perfil editável (nome e foto) ---------- */
export const nomePerfil = () => (E.perfil.nome || E.conta?.nome || '').trim();
export const fotoPerfil = () => (E.perfil.fotoCustom ? (E.perfil.foto || '') : (E.conta?.foto || ''));

/** Comprime e recorta foto de perfil em quadrado 160x160 para sincronizar leve no Firestore */
export async function processaFotoPerfil(arquivo) {
  const u = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    await new Promise((ok, erro) => { img.onload = ok; img.onerror = () => erro(new Error('imagem inválida')); img.src = u; });
    const tam = 160;
    const c = document.createElement('canvas'); c.width = tam; c.height = tam;
    const ctx = c.getContext('2d');
    const lado = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = Math.floor((img.naturalWidth - lado) / 2);
    const sy = Math.floor((img.naturalHeight - lado) / 2);
    ctx.drawImage(img, sx, sy, lado, lado, 0, 0, tam, tam);
    let dataUrl = c.toDataURL('image/jpeg', 0.72);
    if (dataUrl.length > 26000) dataUrl = c.toDataURL('image/jpeg', 0.52);
    if (dataUrl.length > 30000) {
      const c2 = document.createElement('canvas'); c2.width = 120; c2.height = 120;
      c2.getContext('2d').drawImage(c, 0, 0, 120, 120);
      dataUrl = c2.toDataURL('image/jpeg', 0.55);
    }
    return dataUrl;
  } catch (e) {
    console.error(e);
    avisa('Não consegui usar essa imagem. Tente outra foto.');
    return null;
  } finally {
    URL.revokeObjectURL(u);
  }
}

export function salvaPerfil({ nome, foto, fotoCustom }) {
  E.perfil = {
    ...E.perfil,
    nome: String(nome ?? '').trim().slice(0, 60),
    foto: fotoCustom ? String(foto ?? '') : '',
    fotoCustom: Boolean(fotoCustom),
  };
  guardaKV('perfil');
  agendaSocialNuvem();
  muda();
  avisa('Perfil atualizado');
}

/* ---------- gravação local + nuvem ---------- */
let timerConfig = 0;
function agendaConfigNuvem() {
  if (!E.conta) return;
  clearTimeout(timerConfig);
  timerConfig = setTimeout(() => { timerConfig = 0; N.salvaConfigNuvem(E); }, 350);
}
async function salvaConfigAgora() {
  clearTimeout(timerConfig);
  timerConfig = 0;
  if (!E.conta) return;
  await N.salvaConfigNuvem(E);
}

let timerSocial = 0;
export function agendaSocialNuvem() {
  if (!E.conta) return;
  clearTimeout(timerSocial);
  timerSocial = setTimeout(() => N.publicaSocialNuvem(E, meta(), E.hoje), 450);
}

const guardaKV = (k, sincroniza = true) => {
  db.grava('kv', E[k], k).catch(falhou);
  if (sincroniza && ['plano', 'ajustes', 'regs', 'meus', 'corpo', 'perfil', 'amigos', 'bloqueados'].includes(k)) agendaConfigNuvem();
};
export const guardaSessao = s => {
  s.updatedAt = Date.now();
  db.grava('sessoes', s, undefined).catch(falhou);
  N.salvaSessaoNuvem(s);
};
const guardaPesagens = () => db.grava('kv', E.pesagens, 'pesagens').catch(falhou);

function reiniciaAssinaturaSocial() {
  if (!E.conta) {
    E.social.perfis = {};
    E.social.pagosPorUid = {};
    E.social.reacoes = {};
    return;
  }
  // Remove amigos que saíram da lista do cache local
  const validos = new Set([E.conta.uid, ...E.amigos]);
  for (const id of Object.keys(E.social.perfis)) if (!validos.has(id)) delete E.social.perfis[id];
  for (const id of Object.keys(E.social.pagosPorUid)) if (!validos.has(id)) delete E.social.pagosPorUid[id];
  N.assinaSocialNuvem(E.amigos, {
    aoPerfil: (id, dado) => { E.social.perfis[id] = dado; muda(); },
    aoPagosUsuario: (id, lista) => { E.social.pagosPorUid[id] = lista; muda(); },
    aoReacoes: (chave, lista) => { E.social.reacoes[chave] = lista; muda(); },
  });
}

export async function carrega() {
  E.guarda = await db.abre();
  try {
    const [plano, ajustes, regs, meus, descanso, corpo, pesagens, perfil, amigos, bloqueados, notifs, sessoes, fotos] = await Promise.all([
      db.le('kv', 'plano'), db.le('kv', 'ajustes'), db.le('kv', 'regs'), db.le('kv', 'meus'),
      db.le('kv', 'descanso'), db.le('kv', 'corpo'), db.le('kv', 'pesagens'),
      db.le('kv', 'perfil'), db.le('kv', 'amigos'), db.le('kv', 'bloqueados'), db.le('kv', 'notifs'),
      db.todos('sessoes'), db.chaves('fotos'),
    ]);
    if (plano) E.plano = plano;
    E.ajustes = { ...PADRAO, ...ajustes };
    E.regs = regs ?? {}; E.meus = meus ?? {};
    E.corpo = { ...CORPO_PADRAO, ...corpo };
    E.pesagens = Array.isArray(pesagens) ? pesagens : [];
    E.perfil = { ...PERFIL_PADRAO, ...perfil };
    E.amigos = Array.isArray(amigos) ? amigos : [];
    E.bloqueados = Array.isArray(bloqueados) ? bloqueados : [];
    E.notifs = {
      ...NOTIFS_PADRAO,
      ...(notifs && typeof notifs === 'object' ? notifs : {}),
      lembrete: { ...NOTIFS_PADRAO.lembrete, ...(notifs?.lembrete && typeof notifs.lembrete === 'object' ? notifs.lembrete : {}) },
    };
    E.sessoes = sessoes ?? [];
    E.fotos = new Map((fotos ?? []).map(k => [k, null]));
    if (descanso && Date.now() - descanso.ate < 6e5) E.descanso = descanso;
  } catch (e) { falhou(e); }
  E.pronto = true;
  viraDia();
  sincronizaNotificacoes();
}

/* ---------- notificações push e lembrete de treino ---------- */
export function diasLembreteEfetivos() {
  const custom = E.notifs.lembrete?.dias;
  if (Array.isArray(custom) && custom.length) return custom;
  const daFicha = E.plano.dias.map((d, i) => (d.itens.length ? i : -1)).filter(i => i >= 0);
  return daFicha.length ? daFicha : [0, 2, 4];
}

function payloadNotifs() {
  return {
    prefs: {
      amigos: E.notifs.amigos !== false,
      descanso: E.notifs.descanso !== false,
      lembrete: Boolean(E.notifs.lembrete?.ativo),
    },
    lembrete: {
      ativo: Boolean(E.notifs.lembrete?.ativo),
      hora: E.notifs.lembrete?.hora || '18:00',
      dias: diasLembreteEfetivos(),
      tzOffsetMin: new Date().getTimezoneOffset(),
    },
  };
}

export function sincronizaNotificacoes() {
  NOTIF.sincronizaEstadoPush({ ...payloadNotifs(), logado: Boolean(E.conta) });
}

export async function ativarNotificacoes() {
  const r = await NOTIF.ativarPush({ ...payloadNotifs(), logado: Boolean(E.conta) });
  if (r.ok) {
    E.notifs.bannerDispensado = false;
    db.grava('kv', E.notifs, 'notifs').catch(falhou);
    avisa('Notificações ativadas neste aparelho!');
  } else if (r.erro) {
    avisa(r.erro);
  }
  muda();
  return r;
}

export async function desativarNotificacoes() {
  await NOTIF.desativarPush();
  avisa('Notificações desativadas neste aparelho');
  muda();
}

export async function testarNotificacoes() {
  const r = await NOTIF.testarPush();
  if (r.ok) avisa('Notificação de teste enviada!');
  else avisa(r.erro || 'Não consegui enviar o teste agora.');
  return r;
}

export function mudaNotif(patch) {
  E.notifs = { ...E.notifs, ...patch };
  db.grava('kv', E.notifs, 'notifs').catch(falhou);
  NOTIF.atualizaPreferenciasPush(payloadNotifs());
  muda();
}

export function mudaLembrete(patch) {
  E.notifs = { ...E.notifs, lembrete: { ...E.notifs.lembrete, ...patch } };
  db.grava('kv', E.notifs, 'notifs').catch(falhou);
  NOTIF.atualizaPreferenciasPush(payloadNotifs());
  muda();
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
        if (!conta) reiniciaAssinaturaSocial();
        muda();
      },
      aoEstado: estado => { E.nuvem.estado = estado; E.nuvem.erro = ''; muda(); },
      aoErro: erro => { E.nuvem.estado = 'erro'; E.nuvem.erro = erro; muda(); },
      pegaLocal: () => ({
        plano: E.plano, ajustes: E.ajustes, regs: E.regs, meus: E.meus,
        corpo: E.corpo, perfil: E.perfil, amigos: E.amigos, bloqueados: E.bloqueados,
        sessoes: E.sessoes, pesagens: E.pesagens,
      }),
      aplicaConfig: cfg => {
        let amigosMudou = false;
        if (cfg.plano) { E.plano = cfg.plano; guardaKV('plano', false); }
        if (cfg.ajustes) { E.ajustes = { ...PADRAO, ...cfg.ajustes }; guardaKV('ajustes', false); aoTema?.(); }
        if (cfg.regs) { E.regs = cfg.regs; guardaKV('regs', false); }
        if (cfg.meus) { E.meus = cfg.meus; guardaKV('meus', false); }
        if (cfg.corpo) { E.corpo = { ...CORPO_PADRAO, ...cfg.corpo }; guardaKV('corpo', false); }
        if (cfg.perfil) { E.perfil = { ...PERFIL_PADRAO, ...E.perfil, ...cfg.perfil }; guardaKV('perfil', false); }
        if (Array.isArray(cfg.amigos)) {
          const antes = E.amigos.join(',');
          E.amigos = cfg.amigos;
          guardaKV('amigos', false);
          amigosMudou = E.amigos.join(',') !== antes;
        }
        if (Array.isArray(cfg.bloqueados)) {
          E.bloqueados = cfg.bloqueados;
          guardaKV('bloqueados', false);
        }
        if (amigosMudou && E.conta) reiniciaAssinaturaSocial();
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
      aoPosLogin: async () => {
        await N.publicaSocialNuvem(E, meta(), E.hoje);
        const pend = E.social.convitePendente;
        if (pend) {
          E.social.convitePendente = null;
          await adicionaAmigoPorCodigo(pend);
        }
        reiniciaAssinaturaSocial();
        sincronizaNotificacoes();
      },
      aoChegadas: lista => { processaChegadas(lista); },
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
  reiniciaAssinaturaSocial();
  avisa('Você saiu da conta. Seus dados continuam neste aparelho.');
}

export const urlParaAbrir = N.urlStandalone;
export const emIframe = N.emIframe;

/* ---------- amigos e placar ---------- */
let processandoChegadas = false;
async function processaChegadas(lista = []) {
  if (!E.conta || !Array.isArray(lista) || !lista.length || processandoChegadas) return;
  processandoChegadas = true;
  try {
    const novosNomes = [];
    const consumir = [];
    for (const item of lista) {
      const fromUid = String(item?.uid ?? '').trim();
      if (!fromUid || fromUid === E.conta.uid) continue;
      consumir.push(fromUid);
      if (E.bloqueados.includes(fromUid) || E.amigos.includes(fromUid) || E.amigos.length >= 50) continue;
      E.amigos = [...E.amigos, fromUid];
      const nome = String(item?.nome ?? '').trim() || 'Amigo';
      if (!E.social.perfis[fromUid]) {
        E.social.perfis[fromUid] = { uid: fromUid, nome, foto: '', meta: 0, semanaId: '', semanaDias: 0, mesId: '', mesDias: 0, mesAntId: '', mesAntDias: 0, sequencia: 0 };
      }
      novosNomes.push(nome);
    }
    if (novosNomes.length) {
      db.grava('kv', E.amigos, 'amigos').catch(falhou);
      await salvaConfigAgora();
      reiniciaAssinaturaSocial();
      muda();
      avisa(novosNomes.length === 1
        ? `${novosNomes[0]} entrou no seu Placar pelo seu convite!`
        : `${novosNomes.length} amigos entraram no seu Placar pelo seu convite!`);
    }
    for (const fromUid of consumir) await N.consomeChegadaAmigo(fromUid);
  } finally {
    processandoChegadas = false;
  }
}

export function defineConvitePendente(cod) {
  const limpo = L.normalizaCodigoAmigo(cod);
  if (!limpo) return;
  E.social.convitePendente = limpo;
  if (E.conta) {
    E.social.convitePendente = null;
    adicionaAmigoPorCodigo(limpo);
    return;
  }
  muda();
}

export async function adicionaAmigoPorCodigo(codigoBruto) {
  const limpo = L.extraiCodigoDeTexto(codigoBruto);
  if (!E.conta) {
    defineConvitePendente(limpo || codigoBruto);
    return { erro: 'Entre com sua conta Google para adicionar amigos.' };
  }
  const r = await N.buscaAmigoPorCodigo(limpo || codigoBruto);
  if (r.erro) return r;
  const cod = L.normalizaCodigoAmigo(limpo || codigoBruto);
  // Desbloqueia caso o usuário esteja adicionando explicitamente alguém removido antes
  if (E.bloqueados.includes(r.uid)) {
    E.bloqueados = E.bloqueados.filter(id => id !== r.uid);
    db.grava('kv', E.bloqueados, 'bloqueados').catch(falhou);
  }
  // Envia handshake em mão dupla (também reconecta caso o amigo já estivesse só de um lado)
  const notificou = await N.enviaChegadaAmigo({ targetUid: r.uid, codigo: cod, meuNome: nomePerfil() });
  if (notificou) NOTIF.notificaEventoSocial('chegada', { targetUid: r.uid });
  if (E.amigos.includes(r.uid)) {
    await salvaConfigAgora();
    avisa(notificou
      ? `${r.perfil?.nome || 'Esse amigo'} já está na sua lista (e agora também te vê no Placar dele!)`
      : `${r.perfil?.nome || 'Esse amigo'} já está na sua lista`);
    return { ok: true, jaTinha: true, perfil: r.perfil };
  }
  if (E.amigos.length >= 50) return { erro: 'Você já chegou ao limite de 50 amigos na lista.' };
  E.amigos = [...E.amigos, r.uid];
  if (r.perfil) E.social.perfis[r.uid] = r.perfil;
  db.grava('kv', E.amigos, 'amigos').catch(falhou);
  await salvaConfigAgora();
  N.publicaSocialNuvem(E, meta(), E.hoje);
  reiniciaAssinaturaSocial();
  muda();
  const noNavegador = typeof matchMedia === 'function' && navigator.standalone !== true && !matchMedia('(display-mode: standalone)').matches;
  avisa(noNavegador
    ? `${r.perfil?.nome || 'Amigo'} entrou no seu Placar! Já sincroniza no app da Tela de Início.`
    : `${r.perfil?.nome || 'Amigo'} entrou no seu Placar!`);
  return { ok: true, perfil: r.perfil };
}

export function removeAmigo(friendUid) {
  const nome = E.social.perfis[friendUid]?.nome || 'Amigo';
  const jaBloqueado = E.bloqueados.includes(friendUid);
  E.amigos = E.amigos.filter(id => id !== friendUid);
  if (!jaBloqueado) {
    E.bloqueados = [...E.bloqueados, friendUid].slice(-200);
    db.grava('kv', E.bloqueados, 'bloqueados').catch(falhou);
  }
  db.grava('kv', E.amigos, 'amigos').catch(falhou);
  salvaConfigAgora();
  reiniciaAssinaturaSocial();
  avisa(`${nome} saiu da sua lista`, {
    nome: 'Desfazer',
    faz() {
      if (!E.amigos.includes(friendUid)) {
        E.amigos = [...E.amigos, friendUid];
        if (!jaBloqueado) {
          E.bloqueados = E.bloqueados.filter(id => id !== friendUid);
          db.grava('kv', E.bloqueados, 'bloqueados').catch(falhou);
        }
        db.grava('kv', E.amigos, 'amigos').catch(falhou);
        salvaConfigAgora();
        reiniciaAssinaturaSocial();
        muda();
      }
    },
  });
}

export function perfisDoPlacar() {
  if (!E.conta) return [];
  const meuResumo = L.resumoSocial(E.sessoes, meta(), E.hoje);
  const eu = {
    ...(E.social.perfis[E.conta.uid] ?? {}),
    uid: E.conta.uid,
    nome: nomePerfil() || 'Você',
    foto: fotoPerfil(),
    codigo: E.perfil.codigoAmigo || '',
    ...meuResumo,
    souEu: true,
  };
  const amigos = E.amigos.map(id => {
    const p = E.social.perfis[id];
    return p ? { ...p, uid: id, souEu: false } : { uid: id, nome: 'Amigo', foto: '', meta: 0, semanaId: '', semanaDias: 0, mesId: '', mesDias: 0, mesAntId: '', mesAntDias: 0, sequencia: 0, souEu: false };
  });
  return [eu, ...amigos];
}

export function muralPagos() {
  if (!E.conta) return [];
  const mapaPerfis = new Map(perfisDoPlacar().map(p => [p.uid, p]));
  const todos = [];
  for (const [ownerUid, lista] of Object.entries(E.social.pagosPorUid)) {
    if (!mapaPerfis.has(ownerUid)) continue;
    const autor = mapaPerfis.get(ownerUid);
    for (const p of lista ?? []) {
      const chave = `${ownerUid}/${p.id}`;
      const reacoes = E.social.reacoes[chave] ?? [];
      todos.push({
        ...p,
        ownerUid,
        chave,
        autorNome: autor?.nome || 'Amigo',
        autorFoto: autor?.foto || '',
        souEu: ownerUid === E.conta.uid,
        reacoes,
        euDeiGas: reacoes.some(r => r.uid === E.conta.uid),
      });
    }
  }
  return todos.sort((a, b) => (b.fimEm || 0) - (a.fimEm || 0)).slice(0, 20);
}

export async function alternaReacaoGas(ownerUid, sessaoId, treinoNome = '') {
  if (!E.conta) return false;
  const chave = `${ownerUid}/${sessaoId}`;
  const atual = E.social.reacoes[chave] ?? [];
  const jaDeu = atual.some(r => r.uid === E.conta.uid);
  // Atualização otimista imediata
  E.social.reacoes[chave] = jaDeu
    ? atual.filter(r => r.uid !== E.conta.uid)
    : [...atual, { uid: E.conta.uid, nome: nomePerfil() || 'Você', tipo: 'gas', em: Date.now() }];
  muda();
  const ok = await N.alternaReacaoNuvem({ ownerUid, sessaoId, jaDeu, meuNome: nomePerfil() });
  if (!ok) {
    E.social.reacoes[chave] = atual;
    muda();
  } else if (!jaDeu && ownerUid !== E.conta.uid) {
    NOTIF.notificaEventoSocial('gas', { targetUid: ownerUid, treinoNome });
  }
  return !jaDeu;
}

/** Vira o dia com o app aberto e fecha treino esquecido em outro dia */
export function viraDia() {
  E.hoje = L.iso(new Date());
  let fechou = false;
  for (const s of L.esquecidas(E.sessoes, E.hoje, Date.now())) { s.fim = L.ultimoToque(s); guardaSessao(s); fechou = true; }
  if (fechou) agendaSocialNuvem();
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
    nome: (d ? L.nomeDoDia(d, E.meus) : 'Treino livre') || 'Treino',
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
  agendaSocialNuvem();
  paraDescanso();
  avisa(texto, { nome: 'Desfazer', faz() { E.sessoes.push(s); guardaSessao(s); agendaSocialNuvem(); muda(); } });
}
export function conclui(s) {
  s.fim = Date.now();
  guardaSessao(s);
  agendaSocialNuvem();
  paraDescanso();
  if (E.conta && E.amigos.length) {
    NOTIF.notificaEventoSocial('pago', {
      treinoNome: s.nome || 'Treino',
      duracaoMin: L.duracaoSessaoMin(s, E.meus),
      recordes: L.recordes(s, E.sessoes, E.meus).length,
    });
  }
}
export function reabre(s) { s.fim = null; guardaSessao(s); agendaSocialNuvem(); muda(); }
export function registraDia(dia, diaFicha = null) {
  const idx = diaFicha ?? L.diaDaSemana(dia);
  const d = E.plano.dias[idx], t = L.deIso(dia).getTime();
  const s = {
    id: uid(), dia, inicio: t, fim: t, manual: true, diaFicha: null,
    nome: L.nomeDoDia(d, E.meus) || 'Treino',
    itens: [],
    updatedAt: Date.now(),
  };
  E.sessoes.push(s); guardaSessao(s); agendaSocialNuvem();
  avisa(`Treino de ${L.dataCurta(dia)} marcado`, {
    nome: 'Desfazer',
    faz() { E.sessoes = E.sessoes.filter(x => x !== s); db.apaga('sessoes', s.id).catch(falhou); N.apagaSessaoNuvem(s.id); agendaSocialNuvem(); muda(); },
  });
  return s;
}

/* ---------- séries ---------- */
export function fazSerie(s, it, v, ultimaDoTreino, comDescanso = true) {
  it.series.push({ ...v, em: Date.now() });
  if (s.manual) s.manual = false;
  guardaSessao(s);
  if (s.fim != null) agendaSocialNuvem();
  if (comDescanso) {
    if (it.alvo.desc > 0 && !ultimaDoTreino) comecaDescanso(it.alvo.desc, ex(it.ex).nome); else paraDescanso();
  } else {
    muda();
  }
}
export function mudaSerie(s, it, i, v) { it.series[i] = { ...it.series[i], ...v }; guardaSessao(s); if (s.fim != null) agendaSocialNuvem(); muda(); }
export function tiraSerie(s, it, i) {
  const [x] = it.series.splice(i, 1); guardaSessao(s);
  if (s.fim != null) agendaSocialNuvem();
  avisa('Série apagada', { nome: 'Desfazer', faz() { it.series.splice(i, 0, x); guardaSessao(s); if (s.fim != null) agendaSocialNuvem(); muda(); } });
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
export function comecaDescanso(seg, exercicio = '') {
  const pushId = NOTIF.agendaPushDescanso({ seg, exercicio, ativo: E.notifs.descanso !== false });
  E.descanso = { ate: Date.now() + seg * 1000, total: seg, tocou: false, ex: exercicio, pushId };
  guardaKV('descanso', false);
  muda();
}
export function mexeDescanso(d) {
  const r = E.descanso; if (!r) return;
  r.ate = Math.max(Date.now(), r.ate + d * 1000);
  r.total = Math.max(r.total, (r.ate - Date.now()) / 1000);
  r.tocou = false;
  const faltaSeg = Math.ceil((r.ate - Date.now()) / 1000);
  if (faltaSeg >= 3) r.pushId = NOTIF.agendaPushDescanso({ seg: faltaSeg, exercicio: r.ex || '', ativo: E.notifs.descanso !== false });
  else { NOTIF.cancelaPushDescanso(r.pushId); r.pushId = ''; }
  guardaKV('descanso', false);
  muda();
}
export function paraDescanso() {
  if (E.descanso) {
    NOTIF.cancelaPushDescanso(E.descanso.pushId);
    E.descanso = null;
    guardaKV('descanso', false);
  }
  muda();
}

/* ---------- ficha ---------- */
export const guardaPlano = () => { guardaKV('plano'); agendaSocialNuvem(); pedeGuardar(); muda(); };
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
export function ajusta(k, v) { E.ajustes[k] = v; guardaKV('ajustes'); if (k === 'meta') agendaSocialNuvem(); muda(); }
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
    corpo: E.corpo, pesagens: E.pesagens, perfil: E.perfil, amigos: E.amigos,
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
    perfil: { ...PERFIL_PADRAO, ...E.perfil, ...(j.perfil ?? {}) },
    amigos: Array.isArray(j.amigos) ? j.amigos : E.amigos,
    descanso: null,
  };
  const fotos = j.fotos.map(f => ({ ex: f.ex, tipo: f.tipo, em: f.em ?? 0, buf: deB64(f.b64), mini: deB64(f.mini ?? f.b64) }));
  await db.substitui({ kv, sessoes: j.sessoes, fotos });
  for (const id of E.fotos.keys()) esquece(id);
  Object.assign(E, kv, { sessoes: j.sessoes, fotos: new Map(fotos.map(f => [f.ex, f.em])) });
  N.substituiTudoNuvem(E);
  agendaSocialNuvem();
  viraDia();
}
export async function apagaTudo() {
  await db.substitui({ kv: {}, sessoes: [], fotos: [] });
  for (const id of E.fotos.keys()) esquece(id);
  Object.assign(E, {
    plano: L.fichaVazia(), ajustes: { ...PADRAO }, regs: {}, meus: {},
    corpo: { ...CORPO_PADRAO }, pesagens: [],
    perfil: { ...PERFIL_PADRAO, codigoAmigo: E.perfil.codigoAmigo },
    amigos: [], sessoes: [], fotos: new Map(), descanso: null,
  });
  N.substituiTudoNuvem(E);
  agendaSocialNuvem();
  reiniciaAssinaturaSocial();
  muda();
}
