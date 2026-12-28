// Placar entre amigos: Placar da semana ("Quem tá no gás?"), Campeão do mês (pódio), Mural "Tá pago!" com 🔥 e lista personalizada de amigos.
import { html, useState, useEffect } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha } from '../nav.js';
import { somUi, toque, instalado, iphone } from '../aparelho.js';
import { PUSH, assinaPush, suportaPush, precisaInstalarNoIphone } from '../notificacoes.js';
import { Folha, Ico, Chama, Avatar, BotaoGoogle, FolhaEditarPerfil, linkDoApp, copiaTexto } from '../pecas.js';
const { E } = A;

const MES_CURTO = isoMes => {
  const m = Number(String(isoMes || '').slice(5, 7)) - 1;
  return L.MESES[m] ?? '';
};

export function Placar() {
  const [, batePush] = useState(0);
  useEffect(() => assinaPush(() => batePush(x => x + 1)), []);

  const u = E.conta;
  if (!u) return html`<${PlacarDesconectado}/>`;

  const perfis = A.perfisDoPlacar();
  const semanal = L.rankingSemanal(perfis, E.hoje);
  const mensal = L.rankingMensal(perfis, E.hoje);
  const mural = A.muralPagos();
  const cod = E.perfil.codigoAmigo;
  const minhaPos = semanal.findIndex(p => p.souEu) + 1;
  const euSem = semanal.find(p => p.souEu);
  const nomeMes = MES_CURTO(mensal.mesAtual);
  const nomeMesAnt = MES_CURTO(mensal.mesAnterior);
  const mostraBannerPush = !PUSH.inscrito && !E.notifs.bannerDispensado && (suportaPush() || precisaInstalarNoIphone());

  const compartilharConvite = async () => {
    if (!cod) return;
    somUi('salva');
    const m = L.mensagemConviteAmigo(cod, linkDoApp(), A.nomePerfil());
    if (navigator.share) {
      try { await navigator.share({ title: m.titulo, text: m.texto, url: m.link }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const ok = await copiaTexto(m.completo);
    A.avisa(ok ? 'Convite e link copiados!' : `Seu código é ${cod}`);
  };

  const reage = async item => {
    toque();
    const ativou = await A.alternaReacaoGas(item.ownerUid, item.id, item.nome);
    somUi(ativou ? 'gas' : 'clique');
  };

  // Ordem visual do pódio: 2º (esquerda), 1º (centro alto), 3º (direita)
  const top3 = mensal.podio.slice(0, 3);
  const ordemPodio = top3.length >= 2
    ? [top3[1] && { p: top3[1], pos: 2 }, top3[0] && { p: top3[0], pos: 1 }, top3[2] && { p: top3[2], pos: 3 }].filter(Boolean)
    : top3.map((p, i) => ({ p, pos: i + 1 }));

  return html`<section class="tela-placar">
    <div class="placa placar-heroi">
      <div class="placar-eu">
        <button type="button" class="perfil-atalho" aria-label="Editar seu nome e foto" onClick=${() => abreFolha(FolhaEditarPerfil)}>
          <${Avatar} nome=${A.nomePerfil() || u.email} foto=${A.fotoPerfil()} classe="grande"/>
          <span class="perfil-lapis" aria-hidden="true"><${Ico} n="lapis" t=${13}/></span>
        </button>
        <div class="txt">
          <p class="quando">Sua lista · ${perfis.length} ${perfis.length === 1 ? 'pessoa' : 'pessoas'}</p>
          <h1>${E.amigos.length ? `${minhaPos}º na semana` : 'Placar entre amigos'}</h1>
          <p class="nota">${euSem?.bateuMeta
            ? `Meta batida (${euSem.semanaDias}/${euSem.meta}) nesta semana!`
            : euSem?.meta > 0
              ? `${euSem.semanaDias} de ${euSem.meta} treinos nesta semana.`
              : `${euSem?.semanaDias || 0} ${euSem?.semanaDias === 1 ? 'treino' : 'treinos'} nesta semana.`}</p>
        </div>
      </div>

      ${cod && html`<div class="codigo-faixa">
        <span>Seu código: <b>${cod}</b></span>
        <button type="button" class="bt-chip" onClick=${async () => { somUi('salva'); await copiaTexto(cod); A.avisa(`Código ${cod} copiado`); }}>Copiar</button>
      </div>`}

      <div class="linha-bt">
        <button type="button" class="bt gas compacto" disabled=${!cod} onClick=${compartilharConvite}><${Ico} n="compartilhar" t=${18}/>Convidar amigo</button>
        <button type="button" class="bt linha compacto" onClick=${() => abreFolha(FolhaAdicionarAmigo)}><${Ico} n="mais" t=${18}/>Pôr código</button>
      </div>
      ${E.amigos.length > 0 && html`<button type="button" class="bt texto compacto" style="margin-top:4px" onClick=${() => abreFolha(FolhaListaAmigos)}>Gerenciar minha lista (${E.amigos.length})</button>`}
    </div>

    ${mostraBannerPush && html`<div class="notif-banner">
      <${Ico} n="sino" t=${22}/>
      <div class="txt">
        <b>Ative notificações do Placar</b>
        <small>${precisaInstalarNoIphone() ? 'No iPhone, salve na Tela de Início para receber 🔥 e treinos pagos.' : 'Receba aviso quando um amigo mandar 🔥 ou pagar o treino.'}</small>
      </div>
      <div class="acoes">
        ${!precisaInstalarNoIphone() && html`<button type="button" class="bt gas" disabled=${PUSH.ocupado} onClick=${async () => { const r = await A.ativarNotificacoes(); somUi(r.ok ? 'salva' : 'apaga'); }}>${PUSH.ocupado ? '…' : 'Ativar'}</button>`}
        <button type="button" class="so-ico" aria-label="Dispensar aviso de notificações" onClick=${() => A.mudaNotif({ bannerDispensado: true })}><${Ico} n="x" t=${18}/></button>
      </div>
    </div>`}

    ${!E.amigos.length && html`<div class="placa placar-vazio">
      <h2>Monte sua turma de treino</h2>
      <p>Convide amigos pelo WhatsApp ou digite o código deles. Seu peso e IMC nunca aparecem para ninguém — só constância, metas e os treinos pagos.</p>
    </div>`}

    <div class="placa">
      <div class="bloco-topo">
        <h2>Placar da semana<small>quem tá no gás nesta semana</small></h2>
      </div>
      <ol class="ranking-lista">
        ${semanal.map((p, idx) => html`<li key=${p.uid} class=${`rank-item ${p.souEu ? 'eu' : ''} ${p.bateuMeta ? 'meta-ok' : ''}`}>
          <span class=${'rank-pos p' + (idx + 1)}>${idx + 1}º</span>
          <${Avatar} nome=${p.nome} foto=${p.foto}/>
          <div class="txt">
            <b>${p.nome}${p.souEu && html`<em class="tag-eu">Você</em>`}</b>
            <div class="rank-barra" aria-hidden="true"><i style=${`width:${Math.round(p.pctMeta * 100)}%`}></i></div>
            <small>${p.meta > 0 ? `${p.semanaDias}/${p.meta} da meta` : `${p.semanaDias} ${p.semanaDias === 1 ? 'treino' : 'treinos'}`}${p.sequenciaAtiva > 1 ? ` · ${p.sequenciaAtiva} sem. seguidas` : ''}</small>
          </div>
          <div class="rank-score">
            ${p.bateuMeta && html`<${Chama} t=${20}/>`}
            <b>${p.semanaDias}</b>
          </div>
        </li>`)}
      </ol>
    </div>

    <div class="placa">
      <h2>Campeão de ${nomeMes.toLowerCase()}<small>dias treinados no mês</small></h2>
      <div class="podio">
        ${ordemPodio.map(({ p, pos }) => html`<div key=${p.uid} class=${`podio-col pos${pos} ${p.souEu ? 'eu' : ''}`}>
          <div class="podio-avatar">
            ${pos === 1 && p.mesDias > 0 && html`<span class="podio-coroa" aria-hidden="true"><${Chama} t=${18}/></span>`}
            <${Avatar} nome=${p.nome} foto=${p.foto} classe=${pos === 1 ? 'grande' : ''}/>
          </div>
          <b class="podio-nome">${(p.nome || 'Amigo').split(/\s+/)[0]}</b>
          <div class="podio-degrau">
            <span class="podio-pos">${pos}º</span>
            <strong>${p.mesDias}</strong>
            <small>${p.mesDias === 1 ? 'dia' : 'dias'}</small>
          </div>
        </div>`)}
      </div>
      ${mensal.podio.length > 3 && html`<ol class="ranking-lista compacto" start="4">
        ${mensal.podio.slice(3).map((p, idx) => html`<li key=${p.uid} class=${`rank-item ${p.souEu ? 'eu' : ''}`}>
          <span class="rank-pos">${idx + 4}º</span>
          <${Avatar} nome=${p.nome} foto=${p.foto}/>
          <div class="txt"><b>${p.nome}${p.souEu && html`<em class="tag-eu">Você</em>`}</b></div>
          <div class="rank-score"><b>${p.mesDias}</b><small>${p.mesDias === 1 ? 'dia' : 'dias'}</small></div>
        </li>`)}
      </ol>`}
      ${mensal.campeaoAnterior && html`<p class="campeao-ant"><${Ico} n="trofeu" t=${18}/><span>Campeão de ${nomeMesAnt.toLowerCase()}: <b>${mensal.campeaoAnterior.nome}</b> (${mensal.campeaoAnterior.mesAntDias} ${mensal.campeaoAnterior.mesAntDias === 1 ? 'dia' : 'dias'})</span></p>`}
    </div>

    <div class="placa">
      <h2>Mural “Tá pago!”<small>últimos treinos da turma</small></h2>
      ${mural.length ? html`<ul class="mural-pagos">
        ${mural.map(item => html`<li key=${item.chave} class="pago-card">
          <div class="pago-topo">
            <${Avatar} nome=${item.autorNome} foto=${item.autorFoto}/>
            <div class="txt">
              <b>${item.autorNome}${item.souEu && html`<em class="tag-eu">Você</em>`}</b>
              <small>${L.tempoRelativo(item.fimEm)}</small>
            </div>
            ${item.recordes > 0 && html`<span class="selo">${item.recordes > 1 ? `${item.recordes} recordes` : 'Recorde'}</span>`}
          </div>
          <div class="pago-corpo">
            <strong>${item.nome}</strong>
            <p class="nota">
              ${item.duracaoMin > 0 ? L.duracao(item.duracaoMin) : 'Treino concluído'}
              ${item.series > 0 ? ` · ${item.series} ${item.series === 1 ? 'série' : 'séries'}` : ''}
              ${item.volume > 0 ? ` · ${L.mostra(item.volume, 0)} kg` : ''}
            </p>
          </div>
          <div class="pago-rodape">
            <button type="button" class=${'bt-gas-reacao' + (item.euDeiGas ? ' ativo' : '')} aria-pressed=${item.euDeiGas} onClick=${() => reage(item)}>
              <${Chama} t=${16}/>
              <span>${item.euDeiGas ? 'No gás!' : 'Dar gás'}</span>
              ${item.reacoes.length > 0 && html`<b>${item.reacoes.length}</b>`}
            </button>
            ${item.reacoes.length > 0 && html`<span class="reacoes-nomes">${item.reacoes.slice(0, 3).map(r => (r.nome || 'Amigo').split(/\s+/)[0]).join(', ')}${item.reacoes.length > 3 ? ` +${item.reacoes.length - 3}` : ''}</span>`}
          </div>
        </li>`)}
      </ul>` : html`<p class="nota" style="margin-top:8px">Assim que você ou alguém da sua lista concluir um treino, o “Tá pago!” aparece aqui para a turma mandar fogo.</p>`}
    </div>
  </section>`;
}

function PlacarDesconectado() {
  const [copiado, foiCopiado] = useState(false);
  const convite = E.social.convitePendente;
  const noNavegador = !instalado();

  const copiarConvite = async () => {
    if (!convite) return;
    somUi('salva');
    const ok = await copiaTexto(convite);
    foiCopiado(ok);
    A.avisa(ok ? `Código ${convite} copiado! Abra o app na Tela de Início.` : `Código: ${convite}`);
  };

  return html`<section class="tela-placar">
    ${convite && html`<div class="placa convite-recebido">
      <p class="quando">Convite para o Placar</p>
      <h1>Você recebeu um convite!</h1>
      <div class="codigo-grande" aria-label=${`Código do convite ${convite}`}>${convite}</div>
      ${noNavegador ? html`
        <p class="nota">${iphone
          ? 'No iPhone, links abrem no Safari por limite do sistema. Se você já usa o No Gás salvo na Tela de Início, copie o código e cole lá — ou entre aqui com Google que sincroniza nos dois.'
          : 'Se você já instalou o No Gás na Tela de Início, copie o código para colar lá — ou entre aqui com Google que já sincroniza na sua conta.'}</p>
        <button type="button" class="bt gas grande" onClick=${copiarConvite}>
          <${Ico} n=${copiado ? 'ok' : 'compartilhar'} t=${20}/>
          ${copiado ? `Código ${convite} copiado!` : `Copiar código ${convite}`}
        </button>
        ${copiado && html`<p class="passo-copiado">Agora abra o ícone do <b>No Gás</b> na sua Tela de Início → aba <b>Placar</b> → <b>+ Pôr código</b> → <b>Colar</b>.</p>`}
        ${E.nuvem.ativo && html`<${BotaoGoogle} classe="bt linha grande" texto="Ou aceitar aqui com Google"/>`}
      ` : html`
        <p class="nota">Entre com sua conta Google para aceitar o convite e ver o ranking com seu amigo.</p>
        ${E.nuvem.ativo
          ? html`<${BotaoGoogle} classe="bt gas grande" texto="Entrar com Google e aceitar"/>`
          : html`<p class="nota">Conecte-se à internet para aceitar o convite.</p>`}
      `}
    </div>`}

    <div class="placa placar-convite">
      <div class="placar-icone"><${Ico} n="trofeu" t=${36}/></div>
      ${convite ? html`<h2>Como funciona o Placar</h2>` : html`<h1>Dispute constância com seus amigos</h1>`}
      <p>Entre com sua conta Google para montar sua lista personalizada de amigos:</p>
      <ul class="beneficios-placar">
        <li><b>Placar da semana:</b> quem tá no gás e batendo a própria meta.</li>
        <li><b>Campeão do mês:</b> pódio com dias treinados no mês.</li>
        <li><b>Mural “Tá pago!”:</b> veja os treinos da turma e mande 🔥 em 1 toque.</li>
        <li><b>100% privado no peso:</b> seu peso e IMC nunca são compartilhados.</li>
      </ul>
      ${!convite && (E.nuvem.ativo
        ? html`<${BotaoGoogle} classe="bt gas grande" texto="Entrar com Google e participar"/>`
        : html`<p class="nota">Conecte-se à internet para ativar o Placar entre amigos.</p>`)}
    </div>
  </section>`;
}

export function FolhaAdicionarAmigo({ codigoInicial = '' }) {
  const [cod, poeCod] = useState(codigoInicial);
  const [erro, deuErro] = useState('');
  const [indo, vai] = useState(false);

  const trataEntrada = valor => {
    deuErro('');
    const limpo = valor.length > 10 || /amigo=|gas-/i.test(valor) ? L.extraiCodigoDeTexto(valor) : '';
    poeCod(limpo || valor.toUpperCase().slice(0, 16));
  };

  const colarDoClipboard = async () => {
    deuErro('');
    if (!navigator.clipboard?.readText) return deuErro('Toque e segure no campo acima para colar o código.');
    try {
      const txt = await navigator.clipboard.readText();
      const extraido = L.extraiCodigoDeTexto(txt);
      if (!extraido) return deuErro('Nenhum código GAS-XXXXX encontrado na área de transferência.');
      somUi('salva');
      poeCod(extraido);
    } catch {
      deuErro('Toque e segure no campo acima para colar o código.');
    }
  };

  const adiciona = async ev => {
    ev.preventDefault();
    deuErro('');
    const limpo = L.extraiCodigoDeTexto(cod);
    if (!limpo) return deuErro('Digite ou cole um código válido (ex.: GAS-7K2MP).');
    poeCod(limpo);
    vai(true);
    const r = await A.adicionaAmigoPorCodigo(limpo);
    vai(false);
    if (r.erro) { somUi('apaga'); deuErro(r.erro); return; }
    somUi('salva');
    fechaFolha(true);
  };

  const meuCod = E.perfil.codigoAmigo;
  const linkZap = meuCod ? `https://wa.me/?text=${encodeURIComponent(L.mensagemConviteAmigo(meuCod, linkDoApp(), A.nomePerfil()).completo)}` : '';

  return html`<${Folha} titulo="Adicionar amigo">
    <form class="form" onSubmit=${adiciona}>
      <label class="campo">
        <span>Código ou mensagem de convite</span>
        <div class="campo-com-acao">
          <input value=${cod} autocomplete="off" autocapitalize="characters" enterkeyhint="go" placeholder="Ex.: GAS-7K2MP" onInput=${ev => trataEntrada(ev.target.value)}/>
          <button type="button" class="bt linha compacto" onClick=${colarDoClipboard}>Colar</button>
        </div>
      </label>
      ${erro && html`<p class="erro" role="alert">${erro}</p>`}
      <button type="submit" class="bt gas grande" disabled=${indo}><${Ico} n="mais"/>${indo ? 'Procurando…' : 'Adicionar ao meu Placar'}</button>
    </form>
    ${meuCod && html`<div class="guia-bloco">
      <p class="nota">Ou mande seu código <b>${meuCod}</b> para um amigo entrar na sua lista:</p>
      <a class="bt linha compacto" href=${linkZap} target="_blank" rel="noopener noreferrer">Enviar convite no WhatsApp</a>
    </div>`}
  </${Folha}>`;
}

function FolhaListaAmigos() {
  const amigos = E.amigos.map(uid => ({
    uid,
    nome: E.social.perfis[uid]?.nome || 'Amigo',
    foto: E.social.perfis[uid]?.foto || '',
  }));
  return html`<${Folha} titulo="Sua lista de amigos">
    ${amigos.length ? html`<ul class="lista-amigos-gerencia">
      ${amigos.map(a => html`<li key=${a.uid}>
        <${Avatar} nome=${a.nome} foto=${a.foto}/>
        <div class="txt"><b>${a.nome}</b></div>
        <button type="button" class="so-ico perigo" aria-label=${`Remover ${a.nome}`} onClick=${() => { somUi('apaga'); A.removeAmigo(a.uid); }}><${Ico} n="lixo" t=${20}/></button>
      </li>`)}
    </ul>` : html`<p class="nota">Nenhum amigo adicionado ainda.</p>`}
    <button type="button" class="bt gas" onClick=${() => { fechaFolha(); abreFolha(FolhaAdicionarAmigo); }}><${Ico} n="mais"/>Adicionar amigo por código</button>
  </${Folha}>`;
}
