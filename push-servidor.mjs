// API de notificações Web Push (VAPID) no Cloud Run com Firebase Admin SDK.
// - Chaves VAPID geradas automaticamente e guardadas apenas em _sistema/vapid no Firestore (negado a clientes nas rules).
// - Inscrições de aparelhos guardadas apenas em _push_inscricoes/{uid}/aparelhos/{id} (negado a clientes nas rules).
// - Todas as rotas de escrita/disparo exigem ID Token válido do Firebase Auth verificado via Admin SDK.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { generateVAPIDKeys, setVapidDetails, sendNotification } from 'web-push';

const RAIZ = resolve(new URL('.', import.meta.url).pathname);
const MAX_CORPO = 16384;
const MAX_APARELHOS = 6;
const VAPID_SUBJECT = 'https://treino-no-gas-ywfp6r2yqq-ue.a.run.app';

const ORIGENS_FIXAS = new Set([
  'https://treino-no-gas-ywfp6r2yqq-ue.a.run.app',
  'https://treino-no-gas-854279566169.us-east1.run.app',
  'https://warleymts.github.io',
]);

const PUSH_HOST_OK = /^(web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|android\.googleapis\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9-]+\.push\.samsungosp\.com)$/i;

/** Valida se uma origem CORS é permitida para a API de push */
export function origemPermitida(origin) {
  if (!origin || typeof origin !== 'string') return '';
  if (ORIGENS_FIXAS.has(origin)) return origin;
  if (/^https:\/\/[a-z0-9-]+\.cloud\.run$/i.test(origin)) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return origin;
  return '';
}

/** Valida endpoint Web Push contra SSRF (somente serviços oficiais HTTPS de navegadores) */
export function endpointValido(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length < 16 || endpoint.length > 2048) return false;
  try {
    const u = new URL(endpoint);
    if (u.protocol !== 'https:') return false;
    return PUSH_HOST_OK.test(u.hostname);
  } catch {
    return false;
  }
}

/** Valida chaves base64url de uma PushSubscription */
export function inscricaoValida(sub) {
  if (!sub || typeof sub !== 'object') return false;
  if (!endpointValido(sub.endpoint)) return false;
  const p256dh = sub.keys?.p256dh;
  const auth = sub.keys?.auth;
  const b64u = /^[A-Za-z0-9_-]+={0,2}$/;
  return typeof p256dh === 'string' && p256dh.length >= 16 && p256dh.length <= 256 && b64u.test(p256dh)
    && typeof auth === 'string' && auth.length >= 12 && auth.length <= 128 && b64u.test(auth);
}

/** Normaliza preferências de notificação do usuário */
export function normalizaPrefs(p = {}) {
  return {
    amigos: p?.amigos !== false,
    descanso: p?.descanso !== false,
    lembrete: p?.lembrete !== false,
  };
}

/** Normaliza configuração de lembrete diário de treino */
export function normalizaLembrete(l = {}) {
  const hora = typeof l?.hora === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(l.hora) ? l.hora : '18:00';
  const dias = Array.isArray(l?.dias)
    ? [...new Set(l.dias.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort()
    : [];
  const tz = Number.isFinite(l?.tzOffsetMin) && Math.abs(l.tzOffsetMin) <= 840 ? Math.round(l.tzOffsetMin) : 180;
  return { ativo: Boolean(l?.ativo), hora, dias, tzOffsetMin: tz };
}

/** Monta payload padronizado de notificação social */
export function montaMensagemEvento(tipo, { nome = 'Amigo', treinoNome = '', duracaoMin = 0, recordes = 0, callerUid = '' } = {}) {
  const quem = String(nome || 'Amigo').trim().slice(0, 40) || 'Amigo';
  const treino = String(treinoNome || '').trim().slice(0, 60);
  if (tipo === 'gas') {
    return {
      title: `🔥 ${quem} deu gás no seu treino!`,
      body: treino ? `No treino ${treino}. Abra o Placar!` : 'Abra o Placar para ver quem mandou fogo!',
      url: '#placar',
      tag: `no-gas-fogo-${callerUid.slice(0, 12)}`,
      renotify: true,
    };
  }
  if (tipo === 'pago') {
    const min = Number.isFinite(duracaoMin) && duracaoMin > 0 ? Math.min(360, Math.round(duracaoMin)) : 0;
    const rec = Number.isFinite(recordes) && recordes > 0 ? Math.min(40, Math.round(recordes)) : 0;
    const partes = [treino || 'Treino concluído', min ? `${min} min` : '', rec ? (rec === 1 ? 'Novo recorde!' : `${rec} recordes!`) : ''].filter(Boolean);
    return {
      title: `💪 ${quem} pagou o treino!`,
      body: `${partes.join(' · ')}. Mande 🔥 no Placar!`,
      url: '#placar',
      tag: `no-gas-pago-${callerUid.slice(0, 12)}`,
      renotify: true,
    };
  }
  if (tipo === 'chegada') {
    return {
      title: `🏆 ${quem} entrou no seu Placar!`,
      body: 'A disputa da semana ficou melhor. Confira o ranking!',
      url: '#placar',
      tag: `no-gas-chegada-${callerUid.slice(0, 12)}`,
      renotify: true,
    };
  }
  return null;
}

/* ---------- Firebase Admin + VAPID lazy init ---------- */
let adminReady = null;
let vapidCache = null;

async function garanteAdmin() {
  if (adminReady) return adminReady;
  adminReady = (async () => {
    const raw = await readFile(join(RAIZ, 'firebase-applet-config.json'), 'utf8');
    const cfg = JSON.parse(raw);
    const app = getApps().length ? getApps()[0] : initializeApp({ projectId: cfg.projectId });
    const auth = getAuth(app);
    const db = cfg.firestoreDatabaseId ? getFirestore(app, cfg.firestoreDatabaseId) : getFirestore(app);
    return { app, auth, db, cfg };
  })().catch(err => {
    adminReady = null;
    throw err;
  });
  return adminReady;
}

async function garanteVapid() {
  if (vapidCache) return vapidCache;
  const { db } = await garanteAdmin();
  const ref = db.doc('_sistema/vapid');
  const snap = await ref.get();
  if (snap.exists && snap.data()?.publicKey && snap.data()?.privateKey) {
    const d = snap.data();
    setVapidDetails(d.subject || VAPID_SUBJECT, d.publicKey, d.privateKey);
    vapidCache = { publicKey: d.publicKey, subject: d.subject || VAPID_SUBJECT };
    return vapidCache;
  }
  const par = generateVAPIDKeys();
  try {
    await ref.create({
      publicKey: par.publicKey,
      privateKey: par.privateKey,
      subject: VAPID_SUBJECT,
      createdAt: Date.now(),
    });
    setVapidDetails(VAPID_SUBJECT, par.publicKey, par.privateKey);
    vapidCache = { publicKey: par.publicKey, subject: VAPID_SUBJECT };
    return vapidCache;
  } catch (e) {
    // Corrida rara entre instâncias frias: lê o par já criado
    const again = await ref.get();
    if (again.exists && again.data()?.publicKey && again.data()?.privateKey) {
      const d = again.data();
      setVapidDetails(d.subject || VAPID_SUBJECT, d.publicKey, d.privateKey);
      vapidCache = { publicKey: d.publicKey, subject: d.subject || VAPID_SUBJECT };
      return vapidCache;
    }
    throw e;
  }
}

/* ---------- utilitários HTTP + anti-spam + timers ---------- */
const cooldowns = new Map();
const descansosAtivos = new Map(); // uid -> { id, timer, finishRes }

function emCooldown(chave, ms) {
  const agora = Date.now();
  const ate = cooldowns.get(chave) || 0;
  if (agora < ate) return true;
  cooldowns.set(chave, agora + ms);
  if (cooldowns.size > 500) {
    for (const [k, v] of cooldowns.entries()) if (v <= agora) cooldowns.delete(k);
  }
  return false;
}

function hashEndpoint(endpoint) {
  return createHash('sha256').update(endpoint).digest('hex').slice(0, 24);
}

function headersCors(req) {
  const allow = origemPermitida(req.headers.origin);
  const h = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  };
  if (allow) {
    h['access-control-allow-origin'] = allow;
    h['vary'] = 'Origin';
    h['access-control-allow-methods'] = 'GET, POST, OPTIONS';
    h['access-control-allow-headers'] = 'Content-Type, Authorization';
  }
  return h;
}

function responde(req, res, status, corpo) {
  if (res.writableEnded) return;
  res.writeHead(status, headersCors(req));
  res.end(JSON.stringify(corpo));
}

function leJson(req) {
  return new Promise((resolveFn, rejectFn) => {
    let total = 0;
    const partes = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_CORPO) {
        rejectFn(Object.assign(new Error('Corpo muito grande'), { status: 413 }));
        req.destroy();
        return;
      }
      partes.push(chunk);
    });
    req.on('end', () => {
      if (!partes.length) return resolveFn({});
      try { resolveFn(JSON.parse(Buffer.concat(partes).toString('utf8'))); }
      catch { rejectFn(Object.assign(new Error('JSON inválido'), { status: 400 })); }
    });
    req.on('error', rejectFn);
  });
}

async function autentica(req) {
  const h = String(req.headers.authorization || '');
  const m = h.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  if (!m) throw Object.assign(new Error('Autenticação necessária.'), { status: 401 });
  const { auth } = await garanteAdmin();
  try {
    return await auth.verifyIdToken(m[1]);
  } catch {
    throw Object.assign(new Error('Sessão expirada. Entre novamente com Google.'), { status: 401 });
  }
}

/** Envia uma notificação Web Push para todos os aparelhos ativos de um usuário (limpando endpoints expirados) */
async function enviaParaUsuario(uid, payload, { filtroPref = null, apenasEndpoint = null, urgency = 'normal', ttl = 3600 } = {}) {
  const { db } = await garanteAdmin();
  await garanteVapid();
  const rootSnap = await db.doc(`_push_inscricoes/${uid}`).get();
  if (filtroPref && rootSnap.exists && rootSnap.data()?.prefs?.[filtroPref] === false) {
    return { enviados: 0, removidos: 0, bloqueadoPorPref: true };
  }
  const snap = await db.collection(`_push_inscricoes/${uid}/aparelhos`).get();
  if (snap.empty) return { enviados: 0, removidos: 0 };

  const corpo = JSON.stringify(payload);
  let enviados = 0, removidos = 0;
  await Promise.all(snap.docs.map(async docSnap => {
    const d = docSnap.data();
    if (!inscricaoValida(d)) return;
    if (apenasEndpoint && d.endpoint !== apenasEndpoint) return;
    try {
      await sendNotification(
        { endpoint: d.endpoint, keys: d.keys },
        corpo,
        { TTL: ttl, urgency }
      );
      enviados++;
    } catch (err) {
      const code = Number(err?.statusCode || 0);
      if (code === 404 || code === 410) {
        removidos++;
        await docSnap.ref.delete().catch(() => {});
      } else {
        console.warn(`Push falhou (${code || err?.message}) para ${uid.slice(0, 6)}:`, err?.body || err?.message);
      }
    }
  }));
  return { enviados, removidos };
}

async function nomeDoUsuario(db, uid) {
  const p = await db.doc(`perfis/${uid}`).get();
  if (p.exists && typeof p.data()?.nome === 'string' && p.data().nome.trim()) return p.data().nome.trim();
  const u = await db.doc(`users/${uid}`).get();
  if (u.exists && typeof u.data()?.displayName === 'string' && u.data().displayName.trim()) return u.data().displayName.trim();
  return 'Amigo';
}

function cancelaDescansoUsuario(uid, idEsperado = null) {
  const atual = descansosAtivos.get(uid);
  if (!atual) return false;
  if (idEsperado && atual.id !== idEsperado) return false;
  clearTimeout(atual.timer);
  descansosAtivos.delete(uid);
  try { atual.finishRes?.({ ok: true, enviado: false, cancelado: true }); } catch { /* ok */ }
  return true;
}

/* ---------- roteador /api/push/* ---------- */
export async function trataApiPush(req, res, pathname) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, headersCors(req));
    res.end();
    return true;
  }

  try {
    if (pathname === '/api/push/chave' && req.method === 'GET') {
      const { publicKey } = await garanteVapid();
      responde(req, res, 200, { ok: true, publicKey });
      return true;
    }

    if (req.method !== 'POST') {
      responde(req, res, 405, { ok: false, erro: 'Método não permitido.' });
      return true;
    }

    const decoded = await autentica(req);
    const uid = decoded.uid;
    const body = await leJson(req);
    const { db } = await garanteAdmin();

    if (pathname === '/api/push/inscrever') {
      if (!inscricaoValida(body.subscription)) {
        responde(req, res, 400, { ok: false, erro: 'Inscrição de notificação inválida.' });
        return true;
      }
      const prefs = normalizaPrefs(body.prefs);
      const lembrete = normalizaLembrete(body.lembrete);
      const agora = Date.now();
      const docId = hashEndpoint(body.subscription.endpoint);
      const rootRef = db.doc(`_push_inscricoes/${uid}`);
      const colRef = db.collection(`_push_inscricoes/${uid}/aparelhos`);

      await Promise.all([
        rootRef.set({ prefs, lembrete, atualizadoEm: agora }, { merge: true }),
        colRef.doc(docId).set({
          endpoint: body.subscription.endpoint,
          keys: { p256dh: body.subscription.keys.p256dh, auth: body.subscription.keys.auth },
          plataforma: String(body.plataforma || 'web').slice(0, 20),
          atualizadoEm: agora,
        }),
      ]);

      // Mantém no máximo MAX_APARELHOS aparelhos mais recentes
      const todos = await colRef.get();
      if (todos.size > MAX_APARELHOS) {
        const velhos = todos.docs
          .sort((a, b) => (a.data().atualizadoEm || 0) - (b.data().atualizadoEm || 0))
          .slice(0, todos.size - MAX_APARELHOS);
        await Promise.all(velhos.map(d => d.ref.delete().catch(() => {})));
      }
      responde(req, res, 200, { ok: true });
      return true;
    }

    if (pathname === '/api/push/preferencias') {
      const patch = { atualizadoEm: Date.now() };
      if (body.prefs) patch.prefs = normalizaPrefs(body.prefs);
      if (body.lembrete) patch.lembrete = normalizaLembrete(body.lembrete);
      await db.doc(`_push_inscricoes/${uid}`).set(patch, { merge: true });
      responde(req, res, 200, { ok: true });
      return true;
    }

    if (pathname === '/api/push/desinscrever') {
      const colRef = db.collection(`_push_inscricoes/${uid}/aparelhos`);
      if (body.todos) {
        const snap = await colRef.get();
        await Promise.all(snap.docs.map(d => d.ref.delete().catch(() => {})));
      } else if (typeof body.endpoint === 'string' && body.endpoint) {
        await colRef.doc(hashEndpoint(body.endpoint)).delete().catch(() => {});
      }
      cancelaDescansoUsuario(uid);
      responde(req, res, 200, { ok: true });
      return true;
    }

    if (pathname === '/api/push/teste') {
      if (emCooldown(`teste:${uid}`, 5000)) {
        responde(req, res, 429, { ok: false, erro: 'Aguarde alguns segundos antes de testar de novo.' });
        return true;
      }
      const r = await enviaParaUsuario(uid, {
        title: '🔥 No Gás conectado!',
        body: 'Suas notificações estão ativas. Você recebe avisos dos amigos e do descanso mesmo com a tela bloqueada.',
        url: '#ajustes',
        tag: 'no-gas-teste',
        renotify: true,
      }, { apenasEndpoint: endpointValido(body.endpoint) ? body.endpoint : null, urgency: 'high', ttl: 300 });
      responde(req, res, 200, { ok: r.enviados > 0, ...r });
      return true;
    }

    if (pathname === '/api/push/evento') {
      const tipo = String(body.tipo || '');
      if (!['gas', 'pago', 'chegada'].includes(tipo)) {
        responde(req, res, 400, { ok: false, erro: 'Tipo de evento inválido.' });
        return true;
      }
      const meuNome = await nomeDoUsuario(db, uid);

      if (tipo === 'gas' || tipo === 'chegada') {
        const targetUid = String(body.targetUid || '').trim();
        if (!targetUid || targetUid === uid || targetUid.length > 128) {
          responde(req, res, 400, { ok: false, erro: 'Destinatário inválido.' });
          return true;
        }
        const cdMs = tipo === 'gas' ? 20000 : 60000;
        if (emCooldown(`${tipo}:${uid}:${targetUid}`, cdMs)) {
          responde(req, res, 200, { ok: true, enviados: 0, limitado: true });
          return true;
        }
        const targetSnap = await db.doc(`users/${targetUid}`).get();
        const td = targetSnap.exists ? targetSnap.data() : {};
        const amigosTarget = Array.isArray(td.amigos) ? td.amigos : [];
        const bloqueadosTarget = Array.isArray(td.bloqueados) ? td.bloqueados : [];
        if (bloqueadosTarget.includes(uid)) {
          responde(req, res, 200, { ok: true, enviados: 0 });
          return true;
        }
        let autorizado = amigosTarget.includes(uid);
        if (!autorizado) {
          const chSnap = await db.doc(`perfis/${targetUid}/chegadas/${uid}`).get();
          autorizado = chSnap.exists;
        }
        if (!autorizado) {
          responde(req, res, 403, { ok: false, erro: 'Sem permissão para notificar este usuário.' });
          return true;
        }
        const msg = montaMensagemEvento(tipo, { nome: meuNome, treinoNome: body.treinoNome, callerUid: uid });
        const r = await enviaParaUsuario(targetUid, msg, { filtroPref: 'amigos', urgency: 'high', ttl: 86400 });
        responde(req, res, 200, { ok: true, ...r });
        return true;
      }

      if (tipo === 'pago') {
        if (emCooldown(`pago:${uid}`, 120000)) {
          responde(req, res, 200, { ok: true, enviados: 0, limitado: true });
          return true;
        }
        const meuSnap = await db.doc(`users/${uid}`).get();
        const meusAmigos = Array.isArray(meuSnap.data()?.amigos) ? meuSnap.data().amigos.slice(0, 50) : [];
        if (!meusAmigos.length) {
          responde(req, res, 200, { ok: true, enviados: 0 });
          return true;
        }
        const msg = montaMensagemEvento('pago', {
          nome: meuNome,
          treinoNome: body.treinoNome,
          duracaoMin: Number(body.duracaoMin) || 0,
          recordes: Number(body.recordes) || 0,
          callerUid: uid,
        });
        let total = 0;
        await Promise.all(meusAmigos.map(async friendUid => {
          if (!friendUid || friendUid === uid) return;
          const fSnap = await db.doc(`users/${friendUid}`).get();
          const fd = fSnap.exists ? fSnap.data() : {};
          const bloqueados = Array.isArray(fd.bloqueados) ? fd.bloqueados : [];
          const amigosDoAmigo = Array.isArray(fd.amigos) ? fd.amigos : [];
          if (bloqueados.includes(uid) || !amigosDoAmigo.includes(uid)) return;
          const r = await enviaParaUsuario(friendUid, msg, { filtroPref: 'amigos', urgency: 'normal', ttl: 86400 });
          total += r.enviados;
        }));
        responde(req, res, 200, { ok: true, enviados: total });
        return true;
      }
    }

    if (pathname === '/api/push/descanso/cancelar') {
      const cancelado = cancelaDescansoUsuario(uid, typeof body.id === 'string' ? body.id : null);
      responde(req, res, 200, { ok: true, cancelado });
      return true;
    }

    if (pathname === '/api/push/descanso') {
      const seg = Math.round(Number(body.seg) || 0);
      if (seg < 3 || seg > 240) {
        responde(req, res, 400, { ok: false, erro: 'Duração de descanso fora do intervalo (3 a 240 s).' });
        return true;
      }
      // Checa rapidamente se o usuário tem descanso ativo e algum aparelho inscrito antes de segurar o timer
      const rootSnap = await db.doc(`_push_inscricoes/${uid}`).get();
      if (rootSnap.exists && rootSnap.data()?.prefs?.descanso === false) {
        responde(req, res, 200, { ok: true, agendado: false });
        return true;
      }
      const apSnap = await db.collection(`_push_inscricoes/${uid}/aparelhos`).limit(1).get();
      if (apSnap.empty) {
        responde(req, res, 200, { ok: true, agendado: false });
        return true;
      }

      const id = String(body.id || Date.now()).slice(0, 64);
      const exercicio = String(body.exercicio || '').trim().slice(0, 60);
      cancelaDescansoUsuario(uid);

      // Mantém a requisição aberta pelo tempo do descanso para o Cloud Run manter a CPU alocada
      // mesmo se o celular bloquear ou o usuário trocar para WhatsApp/Spotify.
      const finishRes = payload => responde(req, res, 200, payload);
      const timer = setTimeout(async () => {
        if (descansosAtivos.get(uid)?.id === id) descansosAtivos.delete(uid);
        try {
          const r = await enviaParaUsuario(uid, {
            title: '⏱️ Descanso acabou!',
            body: exercicio ? `Bora pra próxima série de ${exercicio}!` : 'Bora pra próxima série!',
            url: '#hoje',
            tag: 'no-gas-descanso',
            renotify: true,
          }, { filtroPref: 'descanso', urgency: 'high', ttl: 90 });
          finishRes({ ok: true, enviado: r.enviados > 0, ...r });
        } catch (err) {
          console.error('Erro ao enviar push de descanso:', err);
          finishRes({ ok: false, erro: 'Falha ao enviar push de descanso.' });
        }
      }, seg * 1000);

      descansosAtivos.set(uid, { id, timer, finishRes });
      return true;
    }

    responde(req, res, 404, { ok: false, erro: 'Rota não encontrada.' });
    return true;
  } catch (err) {
    const status = Number(err?.status) || 500;
    if (status >= 500) console.error(`Erro em ${pathname}:`, err);
    responde(req, res, status, { ok: false, erro: status < 500 ? err.message : 'Erro interno no serviço de notificações.' });
    return true;
  }
}
