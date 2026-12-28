// Execução: boneco e foto da máquina lado a lado, séries, cronômetro geral, anilhas e descanso.
import { html, useState, useEffect, useRef } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha, vai, voltar, trocaRota } from '../nav.js';
import { destravaSom, toque, toca, somUi } from '../aparelho.js';
import { notificaLocalDescanso } from '../notificacoes.js';
import { Folha, Ico, Mini, Boneco, EspacoFoto, Passo, FolhaAnilhas } from '../pecas.js';
import { Escolher } from './escolher.js';
import { proximo } from './hoje.js';
const { E } = A;

/** Descanso: fica no rodapé do treino e em cima das abas nas outras telas */
export function Descanso() {
  const [, bate] = useState(0), r = E.descanso;
  useEffect(() => {
    if (!r) return;
    const t = setInterval(() => {
      if (!r.tocou && Date.now() >= r.ate) {
        r.tocou = true;
        if (Date.now() - r.ate < 3000) toca();
        if (E.notifs?.descanso !== false) notificaLocalDescanso(r.ex || '');
      }
      bate(x => x + 1);
    }, 200);
    return () => clearInterval(t);
  }, [r]);
  if (!r) return null;
  const falta = (r.ate - Date.now()) / 1000, acabou = falta <= 0;
  return html`<div class=${'descanso ' + (acabou ? 'acabou' : '')} style=${`--resta:${acabou ? 1 : Math.max(0, falta / r.total)}`}>
    ${acabou ? html`<p role="alert"><b>Bora!</b> <span>Passou ${L.relogio(-falta)}</span></p><button type="button" onClick=${A.paraDescanso}>Fechar</button>` : html`
    <button type="button" aria-label="Tirar 15 segundos" onClick=${() => { somUi('passoMenos'); A.mexeDescanso(-15); }}>−15</button>
    <p role="timer" aria-label=${`Descanso, faltam ${Math.ceil(falta)} segundos`}><b>${L.relogio(Math.ceil(falta))}</b></p>
    <button type="button" aria-label="Pôr 15 segundos" onClick=${() => { somUi('passoMais'); A.mexeDescanso(15); }}>+15</button>
    <button type="button" onClick=${() => { somUi('fecha'); A.paraDescanso(); }}>Pular</button>`}
  </div>`;
}

export function Treino({ arg }) {
  const s = A.sessaoDeHoje(), i = Number(arg) - 1, it = s?.fim == null ? s?.itens[i] : null;
  useEffect(() => { if (!it) trocaRota('hoje'); }, [it]);
  return it ? html`<${Execucao} key=${it.k} s=${s} it=${it} i=${i}/>` : null;
}

function Execucao({ s, it, i }) {
  const e = A.ex(it.ex), ultima = L.ultimaVez(E.sessoes, it.ex, s.id), pronto = L.completo(it), n = it.series.length;
  const [edita, editar] = useState(null), [mais, querMais] = useState(false);
  const [v, poe] = useState(() => L.sugestao(it, e, ultima));
  const [segura, segurar] = useState(null);
  const [agora, bateAgora] = useState(() => Date.now());
  const navRef = useRef();

  useEffect(() => { poe(edita != null ? { ...it.series[edita] } : L.sugestao(it, e, ultima)); }, [n, edita]);
  useEffect(() => { const t = setInterval(() => bateAgora(Date.now()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { navRef.current?.querySelector('a.aqui')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [i]);

  const prox = proximo(s, i), fim = prox < 0 || (prox === i && s.itens.every((x, k) => k === i || L.completo(x)));
  const totais = Math.max(it.alvo.series, n + (mais ? 1 : 0));
  const anota = extra => {
    destravaSom(); toque(); document.activeElement?.blur();
    const val = { ...v, ...extra };
    if (edita != null) { somUi('salva'); A.mudaSerie(s, it, edita, val); editar(null); return; }
    const fechaEx = n + 1 >= it.alvo.series;
    somUi(fechaEx ? 'exercicio' : 'serie');
    const ultimaSerie = fechaEx && s.itens.every(x => x === it || L.completo(x));
    A.fazSerie(s, it, val, ultimaSerie); querMais(false);
  };
  const menu = async () => {
    const o = await abreFolha(Menu, { e, s, it }); if (!o) return;
    if (o === 'trocar') { const id = await abreFolha(Escolher, { titulo: 'Trocar por', troca: it.ex }); if (id) { somUi('salva'); const k = A.trocaNoTreino(s, it, id); if (k !== i) vai('treino-' + (k + 1)); } }
    if (o === 'anilhas') abreFolha(FolhaAnilhas, { kgInicial: v.kg || 40 });
    if (o === 'tirar') { somUi('apaga'); A.tiraDoTreino(s, it); trocaRota('hoje'); }
    if (o === 'maquina') vai('maquina-' + it.ex);
  };
  const anotando = !pronto || mais || edita != null;
  const alvoN = edita ?? n, nomeSerie = k => totais > 1 ? `${k + 1}ª${totais < 4 ? ' série' : ''}` : e.tipo === 'a' ? 'Cardio' : 'Série';
  const melhorUltimaRm = ultima ? Math.max(0, ...ultima.series.map(x => L.umRm(x.kg, x.reps) || 0)) : 0;
  const decorridoMin = Math.max(1, Math.round((agora - s.inicio) / 6e4));
  const colsSeries = totais > 4 ? Math.ceil(totais / 2) : totais;

  return html`<section class="execucao">
    <header class="barra"><button type="button" class="so-ico" aria-label="Voltar para a lista" onClick=${() => voltar('hoje')}><${Ico} n="volta"/></button>
      <nav ref=${navRef} class="canoh" aria-label=${`Exercícios do treino (${i + 1} de ${s.itens.length})`}>${s.itens.map((x, k) => html`<a key=${x.k} class=${k === i ? 'aqui' : ''} aria-current=${k === i ? 'step' : undefined} href=${'#treino-' + (k + 1)} onClick=${ev => { ev.preventDefault(); trocaRota('treino-' + (k + 1)); }} aria-label=${`${k + 1}. ${A.ex(x.ex).nome}`}><i style=${`transform:scaleX(${Math.min(1, x.series.length / x.alvo.series)})`}></i></a>`)}</nav>
      <button type="button" class="so-ico" aria-label="Mais opções" onClick=${menu}><${Ico} n="pontos"/></button></header>
    <div class="quadro"><${Boneco} id=${it.ex}/><${EspacoFoto} id=${it.ex}/></div>
    <div class="placa cabeca-ex">
      <div class="meta-treino-linha">
        <span class="nota">Exercício ${i + 1} de ${s.itens.length}</span>
        <span class="crono-treino" aria-label=${`Tempo de treino: ${L.duracao(decorridoMin)}`}><${Ico} n="relogio" t=${16}/>${L.duracao(decorridoMin)}</span>
      </div>
      <h1>${e.nome}</h1>
      <p>${L.textoAlvo(it.alvo, e)}${it.alvo.desc ? `, descanso de ${L.relogio(it.alvo.desc)}` : ''}</p>
      ${it.alvo.obs && html`<p class="obs">${it.alvo.obs}</p>`}
      <${Regulagem} id=${it.ex}/>
    </div>
    <ol class="series" style=${`--n:${colsSeries}`}>${Array.from({ length: totais }, (_, k) => { const x = it.series[k], aqui = k === alvoN && anotando; return html`<li key=${k} class=${`${x ? 'feita' : ''} ${aqui ? 'atual' : ''}`}>${x
      ? html`<button type="button" class="cel" aria-pressed=${edita === k} aria-label=${`Corrigir ${k + 1}ª série: ${L.textoSerie(x, e)}`} onClick=${() => editar(edita === k ? null : k)}><span>${nomeSerie(k)}<${Ico} n=${edita === k ? 'lapis' : 'ok'} t=${16}/></span><b>${L.textoSerie(x, e)}</b></button>`
      : html`<div class="cel"><span>${nomeSerie(k)}</span><i>${aqui ? 'Agora' : ''}</i></div>`}</li>`; })}</ol>
    ${ultima && html`<p class="placa ultima"><span>Última vez, ${L.dataCurta(ultima.dia)}: <b>${L.resumoSeries(ultima.series, e)}</b></span>${melhorUltimaRm > 0 && html`<span class="rm-chip">1RM ~${L.mostra(melhorUltimaRm, 0)} kg</span>`}</p>`}
    ${!n && L.podeSubir(ultima) && html`<p class="placa dica-carga"><${Ico} n="grafico" t=${20}/>Você fechou todas as séries da última vez. Se ficou leve, suba um pouco a carga.</p>`}
    <div class="placa como"><h2>Como fazer</h2>${e.dicas.length ? html`<ul>${e.dicas.map(d => html`<li key=${d}>${d}</li>`)}</ul>` : html`<p class="nota">Exercício criado por você.</p>`}</div>
    <footer class="comando">
      ${segura ? html`<${Segura} seg=${segura} acaba=${seg => { segurar(null); if (seg) anota({ seg }); }}/>` : html`<${Descanso}/>
      ${anotando ? html`
        ${e.tipo !== 'a' && e.tipo !== 't' && html`<div class="atalho-anilhas"><button type="button" onClick=${() => abreFolha(FolhaAnilhas, { kgInicial: v.kg || 40 })}><${Ico} n="anilha" t=${16}/>Anilhas por lado</button></div>`}
        <div class="passos-valor">
          ${e.tipo === 'a' ? html`<${Passo} rotulo="minutos" un="min" min=${1} max=${600} passo=${5} valor=${v.min} aoMudar=${min => poe({ ...v, min })}/><${Passo} rotulo="quilômetros" un="km" passo=${.5} valor=${v.km} aoMudar=${km => poe({ ...v, km })}/>`
      : e.tipo === 't' ? html`<${Passo} rotulo="segundos" un="s" min=${5} max=${900} passo=${5} valor=${v.seg} aoMudar=${seg => poe({ ...v, seg })}/>`
      : html`<${Passo} rotulo=${e.tipo === 'r' ? 'carga extra em quilos' : 'carga em quilos'} un="kg" vazio=${e.tipo === 'r' ? 'extra' : '–'} passo=${(kg, d) => L.passoKg(e.equip, d < 0 && kg ? kg - .01 : kg)} valor=${v.kg} aoMudar=${kg => poe({ ...v, kg })}/><${Passo} rotulo="repetições" un="rep." min=${1} max=${300} valor=${v.reps} aoMudar=${reps => poe({ ...v, reps })}/>`}
        </div>
        <div class="linha-bt">
          ${edita != null && html`<button type="button" class="bt perigo" onClick=${() => { somUi('apaga'); const k = edita; editar(null); A.tiraSerie(s, it, k); }}><${Ico} n="lixo"/>Apagar</button>`}
          ${e.tipo === 't' && edita == null ? html`<button type="button" class="bt gas grande" onClick=${() => { destravaSom(); somUi('pip'); A.paraDescanso(); segurar(v.seg); }}><${Ico} n="toca" cheio/>Segurar ${v.seg} s</button><button type="button" class="bt linha estreito" onClick=${() => anota()}>Já fiz</button>`
      : html`<button type="button" class="bt gas grande" onClick=${() => anota()}><${Ico} n="ok"/>${edita != null ? `Salvar ${edita + 1}ª série` : it.alvo.series === 1 && !n ? 'Feito' : `${n + 1}ª série feita`}</button>`}
        </div>` : html`<div class="linha-bt">
          ${fim ? html`<button type="button" class="bt gas grande" onClick=${() => { somUi('conclui'); A.conclui(s); trocaRota('hoje'); }}><${Ico} n="ok"/>Concluir treino</button>`
      : html`<button type="button" class="bt gas grande proximo" onClick=${() => trocaRota('treino-' + (prox + 1))}><${Mini} id=${s.itens[prox].ex}/><span><small>Próximo</small>${A.ex(s.itens[prox].ex).nome}</span><${Ico} n="segue"/></button>`}
          <button type="button" class="bt linha estreito" onClick=${() => querMais(true)} aria-label="Fazer mais uma série"><${Ico} n="mais"/>série</button></div>`}`}
    </footer>
  </section>`;
}

/** Contagem para exercício parado (prancha) */
function Segura({ seg, acaba }) {
  const [ini] = useState(() => Date.now()), [agora, bate] = useState(Date.now()), fim = useRef(false), passoRef = useRef(3);
  const passou = (agora - ini) / 1000 - 3, falta = seg - Math.max(0, passou);
  useEffect(() => { const t = setInterval(() => bate(Date.now()), 100); return () => clearInterval(t); }, []);
  const pre = passou < 0, cont = pre ? Math.ceil(-passou) : 0;
  useEffect(() => {
    if (cont !== passoRef.current) {
      passoRef.current = cont;
      if (cont > 0) somUi('pip'); else somUi('vai');
    }
  }, [cont]);
  useEffect(() => { if (falta <= 0 && !fim.current) { fim.current = true; toca(); acaba(seg); } }, [falta <= 0]);
  return html`<div class=${'segura ' + (pre ? 'pre' : '')} style=${`--resta:${pre ? 1 : falta / seg}`}><p role="timer"><small>${pre ? 'Prepare' : 'Segura!'}</small><b>${pre ? cont : L.relogio(Math.ceil(falta))}</b></p>
    <button type="button" class="bt linha" onClick=${() => acaba(passou >= 3 ? Math.round(passou) : 0)}>${passou >= 3 ? 'Parar aqui' : 'Cancelar'}</button></div>`;
}
export function Regulagem({ id }) {
  const [t, poe] = useState(E.regs[id] ?? '');
  return html`<label class="regulagem"><span>Regulagem</span><input value=${t} maxlength="80" enterkeyhint="done" autocomplete="off" placeholder="Ex.: banco no 4" onInput=${ev => { poe(ev.target.value); A.anotaReg(id, ev.target.value); }} onKeydown=${ev => { if (ev.key === 'Enter') ev.target.blur(); }}/></label>`;
}
const Menu = ({ e }) => html`<${Folha} titulo=${e.nome}><div class="lista">
  <button type="button" class="linha-dia" onClick=${() => fechaFolha('trocar')}><b><${Ico} n="troca"/></b><span>Trocar só hoje<small>Máquina ocupada? Escolha outra do mesmo músculo</small></span></button>
  ${e.tipo !== 'a' && e.tipo !== 't' && html`<button type="button" class="linha-dia" onClick=${() => fechaFolha('anilhas')}><b><${Ico} n="anilha"/></b><span>Calculadora de anilhas<small>Veja quantos quilos pôr de cada lado</small></span></button>`}
  <button type="button" class="linha-dia" onClick=${() => fechaFolha('maquina')}><b><${Ico} n="grafico"/></b><span>Ver evolução e foto<small>Tudo o que você já fez nela</small></span></button>
  <button type="button" class="linha-dia" onClick=${() => fechaFolha('tirar')}><b><${Ico} n="lixo"/></b><span>Tirar do treino de hoje<small>A ficha da semana não muda</small></span></button>
</div></${Folha}>`;
