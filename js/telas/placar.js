// Placar entre amigos: Placar da semana ("Quem tá no gás?"), Campeão do mês (pódio), Mural "Tá pago!" com 🔥 e lista personalizada de amigos.
import { html, useState } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha } from '../nav.js';
import { somUi, toque } from '../aparelho.js';
import { Folha, Ico, Chama, Avatar, BotaoGoogle, FolhaEditarPerfil, linkDoApp, copiaTexto } from '../pecas.js';
const { E } = A;

const MES_CURTO = isoMes => {
  const m = Number(String(isoMes || '').slice(5, 7)) - 1;
  return L.MESES[m] ?? '';
};

export function Placar() {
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
    const ativou = await A.alternaReacaoGas(item.ownerUid, item.id);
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
          <div class="rank-score"><b>${p.mesDias}</b><small>dias</small></div>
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
  return html`<section class="tela-placar">
    <div class="placa placar-convite">
      <div class="placar-icone"><${Ico} n="trofeu" t=${36}/></div>
      <h1>Dispute constância com seus amigos</h1>
      <p>Entre com sua conta Google para montar sua lista personalizada de amigos:</p>
      <ul class="beneficios-placar">
        <li><b>Placar da semana:</b> quem tá no gás e batendo a própria meta.</li>
        <li><b>Campeão do mês:</b> pódio com dias treinados no mês.</li>
        <li><b>Mural “Tá pago!”:</b> veja os treinos da turma e mande 🔥 em 1 toque.</li>
        <li><b>100% privado no peso:</b> seu peso e IMC nunca são compartilhados.</li>
      </ul>
      ${E.social.convitePendente && html`<p class="selo-estado st-ok" style="margin-bottom:12px">Convite pronto: código ${E.social.convitePendente}</p>`}
      ${E.nuvem.ativo
        ? html`<${BotaoGoogle} classe="bt gas grande" texto="Entrar com Google e participar"/>`
        : html`<p class="nota">Conecte-se à internet para ativar o Placar entre amigos.</p>`}
    </div>
  </section>`;
}

export function FolhaAdicionarAmigo({ codigoInicial = '' }) {
  const [cod, poeCod] = useState(codigoInicial);
  const [erro, deuErro] = useState('');
  const [indo, vai] = useState(false);

  const adiciona = async ev => {
    ev.preventDefault();
    deuErro('');
    const limpo = L.normalizaCodigoAmigo(cod);
    if (!limpo) return deuErro('Digite um código válido (ex.: GAS-7K2MP).');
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
        <span>Código do amigo</span>
        <input value=${cod} maxlength="16" autocomplete="off" autocapitalize="characters" enterkeyhint="go" placeholder="Ex.: GAS-7K2MP" onInput=${ev => { poeCod(ev.target.value.toUpperCase()); deuErro(''); }}/>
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
    codigo: E.social.perfis[uid]?.codigo || '',
  }));
  return html`<${Folha} titulo="Sua lista de amigos">
    ${amigos.length ? html`<ul class="lista-amigos-gerencia">
      ${amigos.map(a => html`<li key=${a.uid}>
        <${Avatar} nome=${a.nome} foto=${a.foto}/>
        <div class="txt"><b>${a.nome}</b>${a.codigo && html`<small>${a.codigo}</small>`}</div>
        <button type="button" class="so-ico perigo" aria-label=${`Remover ${a.nome}`} onClick=${() => { somUi('apaga'); A.removeAmigo(a.uid); }}><${Ico} n="lixo" t=${20}/></button>
      </li>`)}
    </ul>` : html`<p class="nota">Nenhum amigo adicionado ainda.</p>`}
    <button type="button" class="bt gas" onClick=${() => { fechaFolha(); abreFolha(FolhaAdicionarAmigo); }}><${Ico} n="mais"/>Adicionar amigo por código</button>
  </${Folha}>`;
}
