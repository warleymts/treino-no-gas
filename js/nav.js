// Rotas por # e folhas (janelas) que fecham com o botão voltar do Android.
import { muda } from './estado.js';

export const rota = () => {
  const bruto = decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'hoje';
  const h = bruto.split('?')[0] || 'hoje';
  const [, nome, arg] = h.match(/^([a-z]+)(?:-(.+))?$/) ?? [, 'hoje'];
  return { nome, arg, chave: h };
};
export const vai = h => { if (location.hash !== '#' + h) location.hash = h; };
export const trocaRota = h => { try { history.replaceState(null, '', '#' + h); } catch { location.hash = h; } chegou(); };

export const folhas = [];
let n = 0;
/** Abre uma folha e devolve uma promessa com o valor passado a fechaFolha */
export function abreFolha(Tela, props = {}) {
  return new Promise(ok => {
    folhas.push({ Tela, props, ok, id: ++n, valor: undefined });
    try { history.pushState({ folha: folhas.length }, ''); } catch { /* sem histórico: fecha direto */ }
    muda();
  });
}
export function fechaFolha(valor) {
  const f = folhas.at(-1);
  if (!f || f.saindo) return;
  f.valor = valor; f.saindo = true;
  const resta = folhas.length - 1;
  if (history.state?.folha !== folhas.length) return tira(resta);
  history.back();
  setTimeout(() => { if (folhas.includes(f)) tira(resta); }, 500); // se o navegador não avisar que voltou
}
function tira(qtd) { while (folhas.length > qtd) { const f = folhas.pop(); f.ok(f.valor); } muda(); }

/* rolagem: volta para onde estava ao voltar, começa do topo ao avançar */
const trilha = [], alturas = new Map();
let atual = null;
function chegou() {
  const r = rota().chave;
  if (r === atual) return;
  if (atual !== null) alturas.set(atual, scrollY);
  const voltou = trilha.at(-2) === r;
  if (voltou) trilha.pop(); else trilha.push(r);
  atual = r; muda();
  requestAnimationFrame(() => scrollTo(0, voltou ? alturas.get(r) ?? 0 : 0));
}
export function ligaNav() {
  history.scrollRestoration = 'manual';
  if (history.state?.folha) try { history.replaceState(null, ''); } catch { /* ok */ }
  addEventListener('popstate', () => tira(history.state?.folha ?? 0));
  addEventListener('hashchange', chegou);
  chegou();
}
/** Voltar da tela: usa o histórico quando veio de dentro do app */
export const voltar = h => trilha.length > 1 ? history.back() : trocaRota(h);
