import { html, render, useState, useLayoutEffect } from './vendor/preact-htm.js';
import { E, assina, carrega, viraDia, sessaoDeHoje, fechaAviso, avisa } from './estado.js';
import { rota, folhas, ligaNav } from './nav.js';
import { aplicaTema, telaAcesa, destravaSom, DESENHOS } from './aparelho.js';
import { Ico, Chama } from './pecas.js';
import { Hoje } from './telas/hoje.js';
import { Treino, Descanso } from './telas/treino.js';
import { Ficha } from './telas/ficha.js';
import { Maquinas, Maquina } from './telas/maquinas.js';
import { Painel } from './telas/painel.js';
import { Ajustes } from './telas/ajustes.js';

const TELAS = { hoje: Hoje, treino: Treino, ficha: Ficha, maquinas: Maquinas, maquina: Maquina, painel: Painel, ajustes: Ajustes };
const ABAS = [['hoje', 'Hoje'], ['ficha', 'Ficha'], ['maquinas', 'Máquinas'], ['painel', 'Painel']];

function App() {
  const [, bate] = useState(0);
  useLayoutEffect(() => assina(() => bate(x => x + 1)), []); // antes dos efeitos das telas, que já podem mudar o estado
  if (!E.pronto) return null;
  const r = rota(), nome = TELAS[r.nome] ? r.nome : 'hoje', Tela = TELAS[nome], raiz = ABAS.some(a => a[0] === nome);
  const s = sessaoDeHoje();
  telaAcesa(E.ajustes.tela && !!s && s.fim == null);
  return html`<div class=${'app em-' + nome}>
    ${raiz && html`<header class="topo"><a class="marca" href="#hoje"><${Chama} t=${26}/>No Gás</a><a class="so-ico" href="#ajustes" aria-label="Ajustes"><${Ico} n="ajustes"/></a></header>`}
    ${!E.guarda && raiz && html`<p class="faixa-aviso" role="alert">Este navegador não está guardando os dados. Eles somem quando você fechar.</p>`}
    <main><${Tela} arg=${r.arg}/></main>
    ${nome !== 'treino' && html`<div class="rodape"><${Descanso}/><nav class="abas" aria-label="Principal">${ABAS.map(([id, t]) => { const aqui = id === nome || (id === 'maquinas' && nome === 'maquina'); return html`<a key=${id} href=${'#' + id} aria-current=${aqui ? 'page' : undefined}><${Ico} n=${id} t=${26}/><span>${t}</span></a>`; })}</nav></div>`}
    <div class="avisos" role="status">${E.aviso && html`<div class="aviso" key=${E.aviso.id} onClick=${fechaAviso}><span>${E.aviso.texto}</span>${E.aviso.acao && html`<button type="button" onClick=${ev => { ev.stopPropagation(); const f = E.aviso.acao.faz; fechaAviso(); f(); }}>${E.aviso.acao.nome}</button>`}</div>`}</div>
    ${folhas.map(f => html`<${f.Tela} key=${f.id} ...${f.props}/>`)}
  </div>`;
}

/* funciona sem internet: guarda o app e, com calma, todos os desenhos */
async function semInternet() {
  if (!('serviceWorker' in navigator) || !isSecureContext || window.top !== window) return;
  try {
    await navigator.serviceWorker.register('sw.js');
    const reg = await navigator.serviceWorker.ready;
    const guarda = () => reg.active?.postMessage({ guarda: DESENHOS });
    setTimeout(guarda, 3000); addEventListener('online', guarda); // caiu no meio: continua quando a internet volta
  } catch (e) { console.warn('Sem modo offline:', e); }
}

navigator.serviceWorker?.addEventListener('message', ev => { if (ev.data === 'versao-nova') avisa('Tem versão nova do app', { nome: 'Atualizar', faz: () => location.reload() }); });
document.addEventListener('touchstart', () => {}, { passive: true }); // liga o :active no iPhone
document.addEventListener('pointerdown', () => { if (E.descanso) destravaSom(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && E.pronto) viraDia(); });
setInterval(() => { if (document.visibilityState === 'visible' && E.pronto) viraDia(); }, 60000);

await carrega();
aplicaTema();
ligaNav();
const alvo = document.getElementById('app');
alvo.replaceChildren();
render(html`<${App}/>`, alvo);
semInternet();
