// O que depende do aparelho: instalação, som, vibração, tela acesa, tema.
import { E, muda } from './estado.js';
import { detectaPlataforma } from './logica.js';
import { EXERCICIOS } from './dados/exercicios.js';

export const plataforma = detectaPlataforma(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
export const iphone = plataforma === 'ios';
export const android = plataforma === 'android';
export const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
export const temVibra = 'vibrate' in navigator;
export const temTela = 'wakeLock' in navigator;

/* instalação no Android/computador; no iPhone é pelo menu Compartilhar */
export let convite = null;
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); convite = ev; muda(); });
addEventListener('appinstalled', () => { convite = null; muda(); });
export async function instala() { const c = convite; convite = null; await c?.prompt(); muda(); }

/* arquivos dos bonecos, guardados no aparelho para o app funcionar sem internet */
export const DESENHOS = EXERCICIOS.filter(e => !e.semDesenho).flatMap(e => [`desenhos/mini/${e.id}.webp`, `desenhos/${e.id}.svg`]);
/** Quantos desenhos já estão guardados; null se o app não está em modo sem internet */
export async function guardados() {
  if (!navigator.serviceWorker?.controller || !('caches' in window)) return null;
  return (await (await caches.open('desenhos')).keys()).length;
}

/* sons de interação + descanso: Web Audio em sessão 'ambient' (respeita o silencioso do iPhone e não pausa música) */
let som = null, ruido = null, ultimoSomEm = 0;

function garanteSessaoAmbiente() {
  if ('audioSession' in navigator) {
    try { navigator.audioSession.type = 'ambient'; } catch { /* iOS <17 ou não suportado */ }
  }
}
garanteSessaoAmbiente();

export function destravaSom() {
  if (!E.ajustes.som) return null;
  garanteSessaoAmbiente();
  try {
    som ??= new (window.AudioContext || window.webkitAudioContext)();
    if (som.state !== 'running') som.resume().catch(() => {});
  } catch { som = null; }
  return som;
}

function nota(ctx, { quando = 0, de, ate = de, dura = .05, ganho = .08, tipo = 'sine' }) {
  const t = ctx.currentTime + quando;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(Math.max(40, de), t);
  if (ate !== de) o.frequency.exponentialRampToValueAtTime(Math.max(40, ate), t + dura);
  const ataque = Math.min(.012, dura * .25);
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(ganho, t + ataque);
  g.gain.exponentialRampToValueAtTime(.0001, t + dura);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dura + .01);
}

function sopro(ctx, { quando = 0, dura = .09, de = 1200, ate = 2600, ganho = .04 }) {
  if (!ruido || ruido.sampleRate !== ctx.sampleRate) {
    const n = Math.floor(ctx.sampleRate * .14);
    ruido = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + quando;
  const src = ctx.createBufferSource();
  src.buffer = ruido;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.Q.value = 1.6;
  filtro.frequency.setValueAtTime(de, t);
  filtro.frequency.exponentialRampToValueAtTime(ate, t + dura);
  const g = ctx.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(ganho, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + dura);
  src.connect(filtro).connect(g).connect(ctx.destination);
  src.start(t);
  src.stop(t + dura + .01);
}

const EFEITOS = {
  clique: c => nota(c, { de: 620, ate: 310, dura: .028, ganho: .065 }),
  aba: c => nota(c, { de: 520, ate: 360, dura: .034, ganho: .06, tipo: 'triangle' }),
  passoMais: c => nota(c, { de: 560, ate: 760, dura: .028, ganho: .065, tipo: 'triangle' }),
  passoMenos: c => nota(c, { de: 500, ate: 350, dura: .028, ganho: .065, tipo: 'triangle' }),
  liga: c => { nota(c, { de: 460, ate: 620, dura: .032, ganho: .075 }); nota(c, { quando: .028, de: 780, ate: 840, dura: .048, ganho: .075 }); },
  desliga: c => nota(c, { de: 580, ate: 360, dura: .045, ganho: .065 }),
  folha: c => nota(c, { de: 340, ate: 520, dura: .055, ganho: .05 }),
  fecha: c => nota(c, { de: 440, ate: 290, dura: .045, ganho: .045 }),
  checkin: c => {
    sopro(c, { dura: .095, de: 1200, ate: 2600, ganho: .042 });
    nota(c, { quando: .035, de: 440, dura: .11, ganho: .11, tipo: 'triangle' });
    nota(c, { quando: .105, de: 659, dura: .12, ganho: .12, tipo: 'triangle' });
    nota(c, { quando: .18, de: 880, dura: .2, ganho: .13, tipo: 'triangle' });
  },
  serie: c => {
    nota(c, { de: 587, dura: .09, ganho: .12, tipo: 'triangle' });
    nota(c, { quando: .065, de: 880, dura: .14, ganho: .13, tipo: 'triangle' });
  },
  exercicio: c => {
    nota(c, { de: 587, dura: .085, ganho: .12, tipo: 'triangle' });
    nota(c, { quando: .06, de: 880, dura: .1, ganho: .13, tipo: 'triangle' });
    nota(c, { quando: .125, de: 1175, dura: .19, ganho: .14, tipo: 'triangle' });
  },
  conclui: c => {
    nota(c, { de: 523, dura: .11, ganho: .13, tipo: 'triangle' });
    nota(c, { quando: .07, de: 659, dura: .12, ganho: .14, tipo: 'triangle' });
    nota(c, { quando: .14, de: 784, dura: .14, ganho: .15, tipo: 'triangle' });
    nota(c, { quando: .215, de: 1046, dura: .26, ganho: .16, tipo: 'triangle' });
  },
  salva: c => {
    nota(c, { de: 523, dura: .075, ganho: .095 });
    nota(c, { quando: .055, de: 784, dura: .12, ganho: .105 });
  },
  apaga: c => nota(c, { de: 410, ate: 240, dura: .085, ganho: .075 }),
  pip: c => nota(c, { de: 660, dura: .065, ganho: .13, tipo: 'triangle' }),
  vai: c => nota(c, { de: 990, dura: .13, ganho: .16, tipo: 'triangle' }),
  roda: c => {
    sopro(c, { dura: .012, de: 2400, ate: 1800, ganho: .035 });
    nota(c, { de: 920, ate: 430, dura: .015, ganho: .042, tipo: 'sine' });
  },
  gas: c => {
    sopro(c, { dura: .06, de: 1500, ate: 2900, ganho: .035 });
    nota(c, { quando: .02, de: 659, ate: 988, dura: .11, ganho: .11, tipo: 'triangle' });
  },
};

export const EFEITOS_SOM = Object.keys(EFEITOS);

/** Toca um som curto de interação quando o som está ligado (e o celular não está no silencioso) */
export function somUi(tipo = 'clique', { soSePronto = false, generico = false } = {}) {
  if (!E.ajustes.som || document.visibilityState === 'hidden') return false;
  const fn = EFEITOS[tipo];
  if (!fn) return false;
  const agora = performance.now();
  if (generico && agora - ultimoSomEm < 90) return false;
  const rapido = tipo === 'passoMais' || tipo === 'passoMenos' || tipo === 'roda';
  if (!generico && !rapido && agora - ultimoSomEm < 25) return false;
  if (tipo === 'roda' && agora - ultimoSomEm < 26) return false;
  const ctx = soSePronto ? som : destravaSom();
  if (!ctx) return false;
  if (soSePronto && ctx.state !== 'running') return false;
  ultimoSomEm = agora;
  if (ctx.state === 'running') {
    try { fn(ctx); } catch { /* ok */ }
    return true;
  }
  const t0 = agora;
  ctx.resume().then(() => {
    if (ctx.state === 'running' && performance.now() - t0 < 250) {
      try { fn(ctx); } catch { /* ok */ }
    }
  }).catch(() => {});
  return true;
}

function bipe(quando, tom, dura) {
  const o = som.createOscillator(), g = som.createGain(), t = som.currentTime + quando;
  o.type = 'triangle'; o.frequency.value = tom;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.45, t + .015); g.gain.setValueAtTime(.45, t + dura - .05); g.gain.linearRampToValueAtTime(.0001, t + dura);
  o.connect(g).connect(som.destination); o.start(t); o.stop(t + dura + .01);
}
export function toca() {
  if (E.ajustes.vibra && temVibra) navigator.vibrate([180, 90, 180, 90, 320]);
  if (E.ajustes.som && som?.state === 'running') { bipe(0, 880, .16); bipe(.24, 880, .16); bipe(.48, 1175, .34); }
}
export const toque = () => { if (E.ajustes.vibra && temVibra) navigator.vibrate(12); };
export const toqueRoda = () => { if (E.ajustes.vibra && temVibra) navigator.vibrate(6); };

/* iOS 26: quando o teclado fecha, as barras de baixo podem ficar deslocadas até a próxima rolagem (WebKit 297779 e 300523).
   Rolar 1 px e voltar faz o Safari recalcular; não dá para ver. */
if (iphone) {
  let t = 0;
  addEventListener('focusout', () => { clearTimeout(t); t = setTimeout(() => { if (document.activeElement?.matches('input, select')) return; const y = scrollY; scrollTo(0, y ? y - 1 : 1); scrollTo(0, y); }, 350); });
}

/* tela acesa durante o treino */
let trava = null, quer = false;
async function aplica() {
  if (!temTela) return;
  if (quer && !trava && document.visibilityState === 'visible') {
    try { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); if (!quer) trava?.release(); } catch { trava = null; }
  } else if (!quer && trava) trava.release().catch(() => {});
}
export function telaAcesa(sim) { if (sim !== quer) { quer = sim; aplica(); } }
document.addEventListener('visibilitychange', aplica);

export function aplicaTema() {
  const t = E.ajustes.tema, r = document.documentElement;
  if (t === 'auto') delete r.dataset.tema; else r.dataset.tema = t;
  // a barra de status do iPhone segue esta cor
  for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = (t === 'auto' ? m.media.includes('dark') : t === 'escuro') ? '#101c4f' : '#ffffff';
}
