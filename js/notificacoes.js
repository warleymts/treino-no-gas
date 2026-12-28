// Módulo cliente de notificações Web Push (iPhone PWA na Tela de Início + Android Chrome) e alerta local de descanso.
import { pegaIdToken } from './nuvem.js';
import { detectaPlataforma } from './logica.js';

const plat = typeof navigator !== 'undefined' ? detectaPlataforma(navigator.userAgent, navigator.platform, navigator.maxTouchPoints) : 'outro';
const iphone = plat === 'ios';
const android = plat === 'android';
const instalado = () => typeof navigator !== 'undefined' && (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches);

const PUSH_API_PADRAO = 'https://treino-no-gas-ywfp6r2yqq-ue.a.run.app';

function apiBase() {
  const h = location.hostname;
  if (h === 'localhost' || h === '127.0.0.1' || h.endsWith('.run.app') || h.endsWith('.cloud.run')) return '';
  return PUSH_API_PADRAO;
}

export const suportaNotificacao = () => typeof window !== 'undefined' && 'Notification' in window;
export const suportaPush = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && suportaNotificacao();
export const precisaInstalarNoIphone = () => iphone && !instalado();

export const PUSH = {
  permissao: suportaNotificacao() ? Notification.permission : 'unsupported',
  inscrito: false,
  endpoint: '',
  ocupado: false,
  erro: '',
};

const ouvintes = new Set();
export const assinaPush = f => { ouvintes.add(f); return () => ouvintes.delete(f); };
const avisaMudanca = () => { for (const f of ouvintes) f(); };

function base64UrlParaUint8(base64String) {
  const pad = '='.repeat((4 - (base64String.length % 4)) % 4);
  const b64 = (base64String + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function chamaApi(caminho, { metodo = 'POST', corpo = null, exigeAuth = true, keepalive = false } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (exigeAuth) {
    const token = await pegaIdToken();
    if (!token) return { ok: false, semAuth: true, erro: 'Entre com sua conta Google para usar notificações push.' };
    headers.authorization = `Bearer ${token}`;
  }
  const r = await fetch(`${apiBase()}${caminho}`, {
    method: metodo,
    headers,
    body: corpo ? JSON.stringify(corpo) : undefined,
    keepalive,
  });
  let dado = {};
  try { dado = await r.json(); } catch { /* ok */ }
  if (!r.ok) return { ok: false, status: r.status, erro: dado.erro || `Erro ${r.status}` };
  return { ok: true, ...dado };
}

async function garanteSw() {
  if (!('serviceWorker' in navigator)) return null;
  let reg = await navigator.serviceWorker.getRegistration();
  if (!reg) reg = await navigator.serviceWorker.register('sw.js');
  return navigator.serviceWorker.ready;
}

/** Verifica silenciosamente o estado atual da permissão e inscrição (sem pedir permissão) */
export async function sincronizaEstadoPush({ prefs, lembrete, logado = false } = {}) {
  PUSH.permissao = suportaNotificacao() ? Notification.permission : 'unsupported';
  if (!suportaPush()) {
    PUSH.inscrito = false;
    PUSH.endpoint = '';
    avisaMudanca();
    return;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    PUSH.inscrito = Boolean(sub);
    PUSH.endpoint = sub?.endpoint || '';
    avisaMudanca();
    if (sub && logado) {
      await chamaApi('/api/push/inscrever', {
        corpo: {
          subscription: sub.toJSON(),
          plataforma: iphone ? 'ios' : android ? 'android' : 'web',
          prefs,
          lembrete,
        },
      }).catch(() => {});
    }
  } catch {
    avisaMudanca();
  }
}

/** Pede permissão (em resposta a toque do usuário), inscreve no Web Push e salva no Cloud Run */
export async function ativarPush({ prefs, lembrete, logado = false } = {}) {
  PUSH.erro = '';
  if (precisaInstalarNoIphone()) {
    PUSH.erro = 'No iPhone, primeiro adicione o No Gás à Tela de Início (Compartilhar → Adicionar à Tela de Início) e abra pelo ícone novo.';
    avisaMudanca();
    return { ok: false, erro: PUSH.erro };
  }
  if (!suportaPush()) {
    PUSH.erro = 'Este navegador não suporta notificações push.';
    avisaMudanca();
    return { ok: false, erro: PUSH.erro };
  }
  if (!logado) {
    PUSH.erro = 'Entre com sua conta Google primeiro para vincular as notificações à sua conta.';
    avisaMudanca();
    return { ok: false, erro: PUSH.erro };
  }
  PUSH.ocupado = true;
  avisaMudanca();
  try {
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    PUSH.permissao = perm;
    if (perm !== 'granted') {
      PUSH.erro = perm === 'denied'
        ? 'Notificações bloqueadas neste aparelho. Libere em Ajustes do navegador/sistema.'
        : 'Permissão de notificação não foi aceita.';
      return { ok: false, erro: PUSH.erro };
    }
    const chave = await chamaApi('/api/push/chave', { metodo: 'GET', exigeAuth: false });
    if (!chave.ok || !chave.publicKey) {
      PUSH.erro = chave.erro || 'Servidor de notificações indisponível agora.';
      return { ok: false, erro: PUSH.erro };
    }
    const reg = await garanteSw();
    if (!reg) {
      PUSH.erro = 'Service Worker indisponível neste navegador.';
      return { ok: false, erro: PUSH.erro };
    }
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlParaUint8(chave.publicKey),
      });
    }
    const res = await chamaApi('/api/push/inscrever', {
      corpo: {
        subscription: sub.toJSON(),
        plataforma: iphone ? 'ios' : android ? 'android' : 'web',
        prefs,
        lembrete,
      },
    });
    if (!res.ok) {
      PUSH.erro = res.erro || 'Não consegui registrar este aparelho.';
      return { ok: false, erro: PUSH.erro };
    }
    PUSH.inscrito = true;
    PUSH.endpoint = sub.endpoint;
    return { ok: true };
  } catch (e) {
    PUSH.erro = 'Não consegui ativar notificações agora. Tente novamente.';
    console.warn('Falha ao ativar push:', e);
    return { ok: false, erro: PUSH.erro };
  } finally {
    PUSH.ocupado = false;
    avisaMudanca();
  }
}

/** Desativa notificações push neste aparelho */
export async function desativarPush() {
  PUSH.ocupado = true;
  PUSH.erro = '';
  avisaMudanca();
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    const sub = reg ? await reg.pushManager?.getSubscription?.() : null;
    const ep = sub?.endpoint || PUSH.endpoint;
    if (ep) await chamaApi('/api/push/desinscrever', { corpo: { endpoint: ep } }).catch(() => {});
    if (sub) await sub.unsubscribe().catch(() => {});
    PUSH.inscrito = false;
    PUSH.endpoint = '';
    return { ok: true };
  } finally {
    PUSH.ocupado = false;
    avisaMudanca();
  }
}

/** Atualiza preferências de push no servidor sem precisar reinscrever */
export async function atualizaPreferenciasPush({ prefs, lembrete }) {
  if (!PUSH.inscrito) return;
  await chamaApi('/api/push/preferencias', { corpo: { prefs, lembrete } }).catch(() => {});
}

/** Envia uma notificação push de teste para este aparelho */
export async function testarPush() {
  if (!PUSH.inscrito) return { ok: false, erro: 'Ative as notificações primeiro.' };
  return chamaApi('/api/push/teste', { corpo: { endpoint: PUSH.endpoint } });
}

/** Dispara notificação social em segundo plano para amigos ('gas' | 'pago' | 'chegada') */
export function notificaEventoSocial(tipo, dados = {}) {
  chamaApi('/api/push/evento', { corpo: { tipo, ...dados }, keepalive: true }).catch(() => {});
}

/** Agenda push no servidor para o fim do descanso (funciona mesmo saindo do app ou com tela bloqueada) */
let ultimoDescansoId = '';
export function agendaPushDescanso({ seg, exercicio = '', ativo = true } = {}) {
  if (!ativo || !PUSH.inscrito) return '';
  const s = Math.round(Number(seg) || 0);
  if (s < 3 || s > 240) return '';
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  ultimoDescansoId = id;
  chamaApi('/api/push/descanso', { corpo: { seg: s, id, exercicio }, keepalive: true }).catch(() => {});
  return id;
}

/** Cancela o push de descanso agendado (quando pula, termina antes ou reajusta) */
export function cancelaPushDescanso(id = ultimoDescansoId) {
  if (!id && !ultimoDescansoId) return;
  const alvo = id || ultimoDescansoId;
  ultimoDescansoId = '';
  if (!PUSH.inscrito) return;
  chamaApi('/api/push/descanso/cancelar', { corpo: { id: alvo }, keepalive: true }).catch(() => {});
}

/** Fallback local: mostra notificação via Service Worker quando o cronômetro local zera com a aba oculta */
export async function notificaLocalDescanso(exercicio = '') {
  if (!suportaNotificacao() || Notification.permission !== 'granted') return;
  if (document.visibilityState === 'visible') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (reg?.showNotification) {
      await reg.showNotification('⏱️ Descanso acabou!', {
        body: exercicio ? `Bora pra próxima série de ${exercicio}!` : 'Bora pra próxima série!',
        icon: 'icones/icone-192.png',
        badge: 'icones/icone-192.png',
        tag: 'no-gas-descanso',
        renotify: true,
        vibrate: [140, 60, 140],
        data: { url: '#hoje' },
      });
    }
  } catch { /* fallback silencioso */ }
}
