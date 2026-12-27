// O que depende do aparelho: instalação, som, vibração, tela acesa, tema.
import { E, muda } from './estado.js';
import { EXERCICIOS } from './dados/exercicios.js';

export const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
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

/* bipe: precisa ser destravado num toque; mistura com a música sem parar ela */
let som = null;
export function destravaSom() {
  if (!E.ajustes.som) return;
  try { som ??= new (window.AudioContext || window.webkitAudioContext)(); if (som.state !== 'running') som.resume().catch(() => {}); } catch { som = null; }
}
function bipe(quando, tom, dura) {
  const o = som.createOscillator(), g = som.createGain(), t = som.currentTime + quando;
  o.type = 'triangle'; o.frequency.value = tom;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .015); g.gain.setValueAtTime(.5, t + dura - .05); g.gain.linearRampToValueAtTime(0, t + dura);
  o.connect(g).connect(som.destination); o.start(t); o.stop(t + dura);
}
export function toca() {
  if (E.ajustes.vibra && temVibra) navigator.vibrate([180, 90, 180, 90, 320]);
  if (E.ajustes.som && som?.state === 'running') { bipe(0, 880, .16); bipe(.24, 880, .16); bipe(.48, 1175, .34); }
}
export const toque = () => { if (E.ajustes.vibra && temVibra) navigator.vibrate(12); };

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
