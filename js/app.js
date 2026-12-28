import { html, render, useState, useLayoutEffect } from './vendor/preact-htm.js';
import { E, assina, carrega, iniciaConta, viraDia, sessaoDeHoje, fechaAviso, avisa } from './estado.js';
import { rota, folhas, ligaNav, abreFolha, trocaRota } from './nav.js';
import { aplicaTema, telaAcesa, destravaSom, somUi, android, DESENHOS } from './aparelho.js';
import { Ico, Chama, FolhaConta, FolhaCompartilhar } from './pecas.js';
import { saudacao, lePesoDaUrl } from './logica.js';
import { Hoje } from './telas/hoje.js';
import { Treino, Descanso } from './telas/treino.js';
import { Ficha } from './telas/ficha.js';
import { Maquinas, Maquina } from './telas/maquinas.js';
import { Peso, RegistraPeso } from './telas/peso.js';
import { Painel } from './telas/painel.js';
import { Ajustes } from './telas/ajustes.js';

const TELAS = { hoje: Hoje, treino: Treino, ficha: Ficha, maquinas: Maquinas, maquina: Maquina, peso: Peso, painel: Painel, ajustes: Ajustes };
const ABAS = [['hoje', 'Hoje'], ['ficha', 'Ficha'], ['maquinas', 'Máquinas'], ['peso', 'Peso'], ['painel', 'Painel']];

function App() {
  const [, bate] = useState(0);
  useLayoutEffect(() => assina(() => bate(x => x + 1)), []);
  if (!E.pronto) return null;
  const r = rota(), nome = TELAS[r.nome] ? r.nome : 'hoje', Tela = TELAS[nome], raiz = ABAS.some(a => a[0] === nome);
  const s = sessaoDeHoje();
  telaAcesa(E.ajustes.tela && !!s && s.fim == null);
  const u = E.conta;
  return html`<div class=${'app em-' + nome}>
    ${raiz && html`<header class="topo">
      <a class="marca" href="#hoje"><${Chama} t=${26}/>No Gás</a>
      <div class="topo-acoes">
        <button type="button" class="so-ico" aria-label="Compartilhar o No Gás" onClick=${() => abreFolha(FolhaCompartilhar)}><${Ico} n="compartilhar" t=${22}/></button>
        ${E.nuvem.ativo && html`<button type="button" class="bt-conta" aria-label=${u ? `Conta de ${u.nome || u.email}` : 'Entrar com Google'} onClick=${() => abreFolha(FolhaConta)}>
          ${u ? (u.foto ? html`<img class="avatar" src=${u.foto} alt="" referrerpolicy="no-referrer"/>` : html`<span class="avatar" aria-hidden="true">${(u.nome || u.email || 'U')[0].toUpperCase()}</span>`)
            : html`<${Ico} n="usuario" t=${22}/><span>Entrar</span>`}
        </button>`}
        <a class="so-ico" href="#ajustes" aria-label="Ajustes"><${Ico} n="ajustes"/></a>
      </div>
    </header>`}
    ${!E.guarda && raiz && html`<p class="faixa-aviso" role="alert">Este navegador não está guardando os dados. Eles somem quando você fechar.</p>`}
    <main><${Tela} arg=${r.arg}/></main>
    ${nome !== 'treino' && html`<div class="rodape"><${Descanso}/><nav class="abas" aria-label="Principal">${ABAS.map(([id, t]) => { const aqui = id === nome || (id === 'maquinas' && nome === 'maquina'); return html`<a key=${id} href=${'#' + id} aria-current=${aqui ? 'page' : undefined}><${Ico} n=${id} t=${24}/><span>${t}</span></a>`; })}</nav></div>`}
    <div class="avisos" role="status" aria-live="polite">${E.aviso && html`<div class="aviso" key=${E.aviso.id}>
      <span>${E.aviso.texto}</span>
      ${E.aviso.acao && html`<button type="button" onClick=${() => { const f = E.aviso.acao.faz; fechaAviso(); f(); }}>${E.aviso.acao.nome}</button>`}
      <button type="button" class="fecha-aviso" aria-label="Fechar aviso" onClick=${fechaAviso}><${Ico} n="x" t=${18}/></button>
    </div>`}</div>
    ${folhas.map(f => html`<${f.Tela} key=${f.id} ...${f.props}/>`)}
  </div>`;
}

function dizDespertar(texto) {
  const el = document.getElementById('despertar-estado');
  if (el) el.textContent = texto;
}

function encerraDespertar() {
  const tela = document.getElementById('despertar');
  if (!tela) return;
  tela.dataset.pronto = '1';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const decorrido = performance.now() - (window.__inicioNoGas ?? 0);
  const espera = quieto ? 0 : Math.max(0, 620 - decorrido);
  setTimeout(() => {
    tela.classList.add('saindo');
    setTimeout(() => tela.remove(), quieto ? 0 : 420);
  }, espera);
}

/* funciona sem internet: guarda o app e, com calma, todos os desenhos */
async function semInternet() {
  if (!('serviceWorker' in navigator) || !isSecureContext || window.top !== window) return;
  try {
    await navigator.serviceWorker.register('sw.js');
    const reg = await navigator.serviceWorker.ready;
    const guarda = () => reg.active?.postMessage({ guarda: DESENHOS });
    setTimeout(guarda, 3000); addEventListener('online', guarda);
  } catch (e) { console.warn('Sem modo offline:', e); }
}

navigator.serviceWorker?.addEventListener('message', ev => { if (ev.data === 'versao-nova') avisa('Tem versão nova do app', { nome: 'Atualizar', faz: () => location.reload() }); });
document.addEventListener('touchstart', () => {}, { passive: true });
document.addEventListener('pointerdown', () => { if (E.ajustes.som) destravaSom(); }, { passive: true });
document.addEventListener('click', ev => {
  if (!E.pronto || !E.ajustes.som) return;
  const el = ev.target?.closest?.('button, a[href], summary, label.bt, label.tirar, label.galeria');
  if (!el || el.matches(':disabled,[aria-disabled="true"]')) return;
  if (el.closest('label.chave')) return;
  if (el.closest('nav.abas') || el.classList.contains('so-ico')) somUi('aba', { generico: true });
  else somUi('clique', { generico: true });
}, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && E.pronto) viraDia(); });
setInterval(() => { if (document.visibilityState === 'visible' && E.pronto) viraDia(); }, 60000);

try {
  dizDespertar('Carregando sua ficha…');
  await carrega();
  aplicaTema();
  ligaNav();
  const alvo = document.getElementById('app');
  alvo.replaceChildren();
  render(html`<${App}/>`, alvo);

  const kgUrl = lePesoDaUrl(location.search, location.hash);
  if (kgUrl != null) {
    try { history.replaceState(null, '', location.pathname + '#peso'); } catch { /* ok */ }
    trocaRota('peso');
  }

  dizDespertar('Conectando sua conta…');
  await Promise.race([
    iniciaConta(aplicaTema).catch(() => {}),
    new Promise(ok => setTimeout(ok, 550)),
  ]);
  if (E.conta?.nome) dizDespertar(`${saudacao(E.conta.nome)}!`);
  else dizDespertar('Tudo pronto para treinar');
  if (kgUrl != null) abreFolha(RegistraPeso, { kgInicial: kgUrl, obsInicial: android ? 'Saúde (Android)' : 'Apple Saúde' });
} catch (e) {
  console.error('Erro na abertura:', e);
} finally {
  encerraDespertar();
  semInternet();
}
