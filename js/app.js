import { html, render, useState, useLayoutEffect } from './vendor/preact-htm.js';
import { E, assina, carrega, iniciaConta, viraDia, sessaoDeHoje, fechaAviso, avisa, nomePerfil, fotoPerfil, defineConvitePendente, marcaVersaoNova, checaAtualizacao } from './estado.js';
import { rota, folhas, ligaNav, abreFolha, trocaRota } from './nav.js';
import { aplicaTema, telaAcesa, destravaSom, somUi, android, DESENHOS } from './aparelho.js';
import { Ico, Chama, Avatar, FolhaConta, FolhaCompartilhar } from './pecas.js';
import { saudacao, lePesoDaUrl, leConviteDaUrl } from './logica.js';
import { Hoje } from './telas/hoje.js';
import { Treino, Descanso } from './telas/treino.js';
import { Ficha } from './telas/ficha.js';
import { Maquinas, Maquina } from './telas/maquinas.js';
import { Peso, RegistraPeso } from './telas/peso.js';
import { Placar } from './telas/placar.js';
import { Painel } from './telas/painel.js';
import { Ajustes } from './telas/ajustes.js';

const TELAS = { hoje: Hoje, treino: Treino, ficha: Ficha, maquinas: Maquinas, maquina: Maquina, peso: Peso, placar: Placar, painel: Painel, ajustes: Ajustes };
const ABAS = [['hoje', 'Hoje'], ['ficha', 'Ficha'], ['maquinas', 'Máquinas'], ['placar', 'Placar'], ['painel', 'Painel']];

function App() {
  const [, bate] = useState(0);
  useLayoutEffect(() => assina(() => bate(x => x + 1)), []);
  if (!E.pronto) return null;
  const r = rota(), nome = TELAS[r.nome] ? r.nome : 'hoje', Tela = TELAS[nome], raiz = ABAS.some(a => a[0] === nome);
  const s = sessaoDeHoje();
  telaAcesa(E.ajustes.tela && !!s && s.fim == null);
  const u = E.conta;
  const nomeEx = nomePerfil();
  const fotoEx = fotoPerfil();
  const temPerfilLocal = Boolean(u || nomeEx || fotoEx);
  return html`<div class=${'app em-' + nome}>
    ${raiz && html`<header class="topo">
      <a class="marca" href="#hoje"><${Chama} t=${26}/>No Gás</a>
      <div class="topo-acoes">
        <a class="so-ico" href="#peso" aria-label="Peso e IMC (privado)"><${Ico} n="peso" t=${22}/></a>
        <button type="button" class="so-ico" aria-label="Compartilhar o No Gás" onClick=${() => abreFolha(FolhaCompartilhar)}><${Ico} n="compartilhar" t=${22}/></button>
        ${(E.nuvem.ativo || temPerfilLocal) && html`<button type="button" class="bt-conta" aria-label=${u ? `Perfil de ${nomeEx || u.email}` : 'Entrar com Google ou editar perfil'} onClick=${() => abreFolha(FolhaConta)}>
          ${temPerfilLocal ? html`<${Avatar} nome=${nomeEx || u?.email || 'U'} foto=${fotoEx}/>`
            : html`<${Ico} n="usuario" t=${22}/><span>Entrar</span>`}
        </button>`}
        <a class="so-ico" href="#ajustes" aria-label="Ajustes"><${Ico} n="ajustes"/></a>
      </div>
    </header>`}
    ${E.versaoNova && html`<div class="faixa-atualiza" role="status">
      <span>Tem versão nova do No Gás disponível</span>
      <button type="button" class="bt gas" onClick=${() => location.reload()}>Atualizar agora</button>
    </div>`}
    ${!E.guarda && raiz && html`<p class="faixa-aviso" role="alert">Este navegador não está guardando os dados. Eles somem quando você fechar.</p>`}
    <main><${Tela} arg=${r.arg}/></main>
    ${nome !== 'treino' && html`<div class="rodape"><${Descanso}/><nav class="abas" aria-label="Principal">${ABAS.map(([id, t]) => { const aqui = id === nome || (id === 'maquinas' && nome === 'maquina') || (id === 'painel' && nome === 'peso'); return html`<a key=${id} href=${'#' + id} aria-current=${aqui ? 'page' : undefined}><${Ico} n=${id} t=${24}/><span>${t}</span></a>`; })}</nav></div>`}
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
  const jaTinhaControlador = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (jaTinhaControlador) marcaVersaoNova();
  });
  try {
    await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const reg = await navigator.serviceWorker.ready;
    const guarda = () => reg.active?.postMessage({ guarda: DESENHOS });
    setTimeout(guarda, 3000); addEventListener('online', guarda);
    setTimeout(() => checaAtualizacao(false), 2000);
    addEventListener('online', () => checaAtualizacao(false));
    addEventListener('pageshow', ev => { if (ev.persisted) checaAtualizacao(false); });
  } catch (e) { console.warn('Sem modo offline:', e); }
}

navigator.serviceWorker?.addEventListener('message', ev => {
  if (ev.data === 'versao-nova') marcaVersaoNova();
  if (ev.data?.tipo === 'abre-rota' && typeof ev.data.url === 'string') {
    const limpa = ev.data.url.replace(/^.*#/, '').split('?')[0] || 'hoje';
    trocaRota(limpa);
  }
});
document.addEventListener('touchstart', () => {}, { passive: true });
document.addEventListener('pointerdown', () => { if (E.ajustes.som) destravaSom(); }, { passive: true });
document.addEventListener('click', ev => {
  if (!E.pronto || !E.ajustes.som) return;
  const el = ev.target?.closest?.('button, a[href], summary, label.bt, label.tirar, label.galeria');
  if (!el || el.matches(':disabled,[aria-disabled="true"]')) return;
  if (el.closest('label.chave') || el.closest('.roda-caixa')) return;
  if (el.closest('nav.abas') || el.classList.contains('so-ico')) somUi('aba', { generico: true });
  else somUi('clique', { generico: true });
}, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && E.pronto) {
    viraDia();
    checaAtualizacao(false);
  }
});
setInterval(() => { if (document.visibilityState === 'visible' && E.pronto) viraDia(); }, 60000);
setInterval(() => { if (document.visibilityState === 'visible' && E.pronto) checaAtualizacao(false); }, 180000);

function processaUrlEntrada(search = '', hash = '', { abreFolhaPeso = true } = {}) {
  const kgUrl = lePesoDaUrl(search, hash);
  const conviteUrl = leConviteDaUrl(search, hash);
  if (kgUrl != null) {
    try { history.replaceState(null, '', location.pathname + '#peso'); } catch { /* ok */ }
    trocaRota('peso');
    if (abreFolhaPeso) abreFolha(RegistraPeso, { kgInicial: kgUrl, obsInicial: android ? 'Saúde (Android)' : 'Apple Saúde' });
    return { kgUrl, conviteUrl: null };
  }
  if (conviteUrl) {
    try { history.replaceState(null, '', location.pathname + '#placar'); } catch { /* ok */ }
    trocaRota('placar');
    defineConvitePendente(conviteUrl);
    return { kgUrl: null, conviteUrl };
  }
  return { kgUrl: null, conviteUrl: null };
}

try {
  dizDespertar('Carregando sua ficha…');
  await carrega();
  aplicaTema();
  ligaNav();
  const alvo = document.getElementById('app');
  alvo.replaceChildren();
  render(html`<${App}/>`, alvo);

  const { kgUrl } = processaUrlEntrada(location.search, location.hash, { abreFolhaPeso: false });

  // Android/Chrome PWA instalado (launch_handler: focus-existing): captura links direto na sessão aberta
  if ('launchQueue' in window && typeof window.launchQueue?.setConsumer === 'function') {
    window.launchQueue.setConsumer(params => {
      if (!params?.targetURL) return;
      try {
        const u = new URL(params.targetURL);
        processaUrlEntrada(u.search, u.hash, { abreFolhaPeso: true });
      } catch { /* url inválida */ }
    });
  }
  addEventListener('hashchange', () => {
    const conv = leConviteDaUrl('', location.hash);
    if (conv) processaUrlEntrada('', location.hash, { abreFolhaPeso: false });
  });

  dizDespertar('Conectando sua conta…');
  await Promise.race([
    iniciaConta(aplicaTema).catch(() => {}),
    new Promise(ok => setTimeout(ok, 550)),
  ]);
  const nomeSaudacao = nomePerfil();
  if (nomeSaudacao) dizDespertar(`${saudacao(nomeSaudacao)}!`);
  else dizDespertar('Tudo pronto para treinar');
  if (kgUrl != null) abreFolha(RegistraPeso, { kgInicial: kgUrl, obsInicial: android ? 'Saúde (Android)' : 'Apple Saúde' });
} catch (e) {
  console.error('Erro na abertura:', e);
} finally {
  encerraDespertar();
  semInternet();
}
