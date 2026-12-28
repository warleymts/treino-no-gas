// Painel: mural do mês, recordes pessoais, histórico filtrável, evolução e edição de dias passados.
import { html, useState } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha } from '../nav.js';
import { Folha, Ico, Mini, Ladrilho, Manometro, Passo } from '../pecas.js';
import { Colunas, Linha, Barras } from '../graficos.js';
import { Escolher } from './escolher.js';
import { GRUPOS } from '../dados/exercicios.js';
const { E } = A;
let visto = null;

export function Painel() {
  const [mes, poeMes] = useState(visto ?? E.hoje.slice(0, 7)), [exSel, poeEx] = useState(''), [buscaHist, poeBuscaHist] = useState('');
  const [ano, m] = [Number(mes.slice(0, 4)), Number(mes.slice(5)) - 1];
  const vaiMes = k => { const d = new Date(ano, m + k, 1, 12); visto = L.iso(d).slice(0, 7); poeMes(visto); };
  const porDia = new Map(); for (const s of E.sessoes) porDia.set(s.dia, [...porDia.get(s.dia) ?? [], s]);
  const doMes = [...porDia.keys()].filter(d => d.startsWith(mes)).length, doAno = [...porDia.keys()].filter(d => d.startsWith(ano + '-')).length;
  const meta = A.meta(), ouro = L.diasDeMeta(E.sessoes, meta), nMeta = L.semanasNaMeta(E.sessoes, meta, ano), dur = L.duracaoMedia(E.sessoes.filter(s => s.dia >= L.somaDias(E.hoje, -60)));
  const feitos = L.maisFeitos(E.sessoes), ex = A.ex(feitos.includes(exSel) ? exSel : feitos[0] ?? ''), evo = feitos.length ? L.evolucao(E.sessoes, ex) : null;
  const musc = L.seriesPorGrupo(E.sessoes, L.somaDias(E.hoje, -27), E.hoje, E.meus), primeiro = L.ordenadas(E.sessoes)[0]?.dia ?? E.hoje;
  const prs = L.melhoresRecordes(E.sessoes, E.meus);
  const anoAtual = Number(E.hoje.slice(0, 4));
  const antes = mes > primeiro.slice(0, 7) || mes > E.hoje.slice(0, 7);
  const temAno = a => a >= Number(primeiro.slice(0, 4)) && a <= anoAtual;

  const ultimaPesagem = L.pesagensOrdenadas(E.pesagens).at(-1);
  const imcAtual = ultimaPesagem ? L.imc(ultimaPesagem.kg, E.corpo.alturaCm) : null;
  const clsImc = L.classificaImc(imcAtual);

  const historicoFiltrado = L.ordenadas(E.sessoes).reverse().filter(s => {
    const q = L.simples(buscaHist);
    if (!q) return true;
    const texto = L.simples(`${s.nome} ${L.dataLonga(s.dia)} ${s.itens.map(i => A.ex(i.ex).nome).join(' ')}`);
    return texto.includes(q);
  });

  return html`<section class="tela-painel">
    <header class="placa mes"><button type="button" class="so-ico" aria-label="Mês anterior" disabled=${!antes} onClick=${() => vaiMes(-1)}><${Ico} n="volta"/></button><h1>${L.MESES[m]}<small>${ano}</small></h1><button type="button" class="so-ico" aria-label="Próximo mês" disabled=${!temAno(m === 11 ? ano + 1 : ano)} onClick=${() => vaiMes(1)}><${Ico} n="segue"/></button></header>
    <div class="mural" role="grid" aria-label=${`Treinos de ${L.MESES[m].toLowerCase()} de ${ano}`}>
      ${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => html`<b key=${'d' + i} aria-label=${L.DIAS[i]}>${d}</b>`)}
      ${L.gradeDoMes(ano, m).map((d, i) => { if (!d) return html`<i key=${'v' + i} class="fora"></i>`; const t = porDia.get(d), n = Number(d.slice(8)), cl = `dia ${d === E.hoje ? 'hoje' : ''} ${t ? 'pintado' : ''}`;
        return d > E.hoje ? html`<span key=${d} class=${cl + ' futuro'}>${n}</span>` : html`<button key=${d} type="button" class=${cl} aria-label=${`${L.dataLonga(d)}: ${t ? t.map(s => s.nome).join(' e ') + (ouro.has(d) ? ', meta da semana batida' : '') : 'sem treino'}`} onClick=${() => abreFolha(Dia, { dia: d })}>${t ? html`<${Ladrilho} mes=${m} ouro=${ouro.has(d)}/>` : n}</button>`; })}
    </div>
    <div class="placa legenda"><p>${doMes ? html`<b>${doMes} ${doMes > 1 ? 'treinos' : 'treino'}</b> no mês.` : 'Cada treino pinta um azulejo.'} ${ouro.size > 0 ? 'Amarelo é o dia em que você bateu a meta da semana.' : ''}</p><p class="nota">Esqueceu o check-in ou quer corrigir um treino? Toque no dia.</p></div>
    <div class="numeros">
      <div class="placa"><${Manometro} n=${L.treinosNaSemana(E.sessoes, E.hoje)} meta=${meta} t=${72}/><span>nesta semana</span></div>
      <div class="placa"><b>${nMeta}</b><span>${nMeta === 1 ? 'semana' : 'semanas'} na meta em ${ano}</span></div>
      <div class="placa"><b>${dur ? Math.round(dur) : '–'}</b><span>minutos por treino</span></div>
    </div>
    ${ultimaPesagem && clsImc && html`<a class="placa faixa-peso" href="#peso">
      <${Ico} n="peso" t=${24}/>
      <span class="txt"><b>Peso: ${L.mostra(ultimaPesagem.kg, 1)} kg · IMC ${L.mostra(imcAtual, 1)}</b><small>${clsImc.detalhe}</small></span>
      <span class=${'selo-estado st-' + clsImc.estado}>${clsImc.rotulo}</span>
    </a>`}
    <div class="placa ano"><h2>${ano}<small>${doAno} ${doAno === 1 ? 'treino' : 'treinos'} no ano</small></h2><div class="meses">${L.MESES.map((n, k) => html`<button key=${n} type="button" aria-pressed=${k === m} aria-label=${`Ver ${n.toLowerCase()}`} onClick=${() => { visto = `${ano}-${String(k + 1).padStart(2, '0')}`; poeMes(visto); scrollTo({ top: 0, behavior: 'smooth' }); }}><span>${n.slice(0, 3)}</span><i class="mini-mes">${L.gradeDoMes(ano, k).map((d, i) => html`<u key=${i} class=${!d ? 'fora' : ouro.has(d) ? 'sim ouro' : porDia.has(d) ? 'sim' : ''}></u>`)}</i></button>`)}</div></div>
    ${E.sessoes.length > 0 && html`<div class="placa"><h2>Treinos por semana</h2><${Colunas} dados=${L.porSemana(E.sessoes, E.hoje)} meta=${meta}/></div>`}
    ${prs.length > 0 && html`<div class="placa"><h2>Recordes pessoais<small>melhor marca registrada e 1RM estimado</small></h2>
      <div class="pr-lista">${prs.slice(0, 8).map(p => html`<a key=${p.ex} href=${'#maquina-' + p.ex}>
        <span class="txt"><b>${p.nome}</b><small>${L.dataCurta(p.dia)}</small></span>
        <span class="pr-val"><b>${L.mostra(p.valor, 1)} ${p.un}</b>${p.umRm && html`<small>1RM ~${L.mostra(p.umRm, 0)} kg</small>`}</span>
      </a>`)}</div>
    </div>`}
    ${evo && html`<div class="placa"><h2>Evolução</h2><label class="campo"><span class="oculto">Exercício</span><select value=${ex.id} onChange=${ev => poeEx(ev.target.value)}>${feitos.map(id => html`<option key=${id} value=${id} selected=${id === ex.id}>${A.ex(id).nome}</option>`)}</select></label>
      ${evo.pontos.length ? html`<${Linha} key=${ex.id} pontos=${evo.pontos.slice(-40)} un=${L.unidade(ex, evo.comCarga)} nome=${ex.nome}/>` : html`<p class="nota">Sem carga anotada ainda.</p>`}</div>`}
    ${musc.length > 0 && html`<div class="placa"><h2>Séries por músculo<small>últimas 4 semanas</small></h2><${Barras} dados=${musc.map(x => ({ nome: GRUPOS[x.grupo], n: x.n }))}/></div>`}
    ${E.sessoes.length > 0 && html`<div class="placa"><h2>Histórico de treinos</h2>
      <label class="busca"><${Ico} n="busca"/><input type="search" value=${buscaHist} placeholder="Buscar por treino ou exercício" aria-label="Buscar no histórico" onInput=${ev => poeBuscaHist(ev.target.value)}/></label>
      ${historicoFiltrado.length ? html`<div class="hist-sessoes">${historicoFiltrado.slice(0, 15).map(s => html`<button key=${s.id} type="button" onClick=${() => abreFolha(Dia, { dia: s.dia })}>
        <span class="txt"><b>${s.nome}</b><small>${L.dataLonga(s.dia)} · ${L.seriesFeitas(s)} ${L.seriesFeitas(s) === 1 ? 'série' : 'séries'}</small></span>
        <${Ico} n="segue" t=${20}/>
      </button>`)}</div>` : html`<p class="nota" style="margin-top:10px">Nenhum treino encontrado para essa busca.</p>`}
    </div>`}
  </section>`;
}

function Dia({ dia }) {
  const ss = L.ordenadas(E.sessoes.filter(s => s.dia === dia));
  const [editandoId, poeEditando] = useState(null);

  if (!ss.length) {
    return html`<${Folha} titulo=${L.dataLonga(dia)}>
      <p>Nenhum treino marcado neste dia.</p>
      <button type="button" class="bt gas" onClick=${() => { A.registraDia(dia); }}><${Ico} n="ok"/>Marcar que treinei</button>
    </${Folha}>`;
  }

  return html`<${Folha} titulo=${L.dataLonga(dia)}>${ss.map(s => {
    const f = s.itens.filter(i => i.series.length), rec = L.recordes(s, E.sessoes, E.meus);
    const editando = editandoId === s.id;
    const poeEx = async () => {
      const ids = await abreFolha(Escolher, { titulo: 'Pôr exercício neste treino', jaTem: s.itens.map(i => i.ex) });
      if (ids) A.poeNoTreino(s, ids);
    };
    return html`<article key=${s.id} class="dia-treino">
      <h3>${s.nome}</h3>
      <p class="nota">${s.manual && !f.length ? 'Marcado depois, sem séries.' : `Check-in às ${L.hora(s.inicio)}${s.fim && f.length ? `, ${L.duracao((s.fim - s.inicio) / 6e4)}` : ''}.`}</p>
      ${!editando && f.length > 0 && html`<ul class="fez">${f.map(i => html`<li key=${i.k}><${Mini} id=${i.ex}/><span><b>${A.ex(i.ex).nome}</b><small>${L.resumoSeries(i.series, A.ex(i.ex))}</small></span>${rec.includes(i.ex) && html`<em class="selo">Recorde</em>`}</li>`)}</ul>`}
      ${editando && html`<div class="form">
        ${s.itens.map(it => html`<${EditaItemPassado} key=${it.k} s=${s} it=${it}/>`)}
        <button type="button" class="bt linha compacto" onClick=${poeEx}><${Ico} n="mais" t=${20}/>Adicionar exercício</button>
      </div>`}
      <div class="linha-bt">
        <button type="button" class="bt linha compacto" onClick=${() => poeEditando(editando ? null : s.id)}><${Ico} n=${editando ? 'ok' : 'lapis'} t=${18}/>${editando ? 'Concluir edição' : 'Editar séries'}</button>
        <button type="button" class="bt perigo compacto" onClick=${() => { fechaFolha(); A.apagaSessao(s, 'Treino apagado'); }}><${Ico} n="lixo" t=${18}/>Apagar</button>
      </div>
    </article>`;
  })}</${Folha}>`;
}

function EditaItemPassado({ s, it }) {
  const e = A.ex(it.ex);
  const addSerie = () => {
    const sug = L.sugestao(it, e, L.ultimaVez(E.sessoes, it.ex, s.id));
    A.fazSerie(s, it, sug, true, false);
  };
  return html`<div class="placa" style="padding:10px;border:1px solid var(--rejunte)">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
      <b>${e.nome}</b>
      <button type="button" class="bt texto compacto estreito" onClick=${addSerie}><${Ico} n="mais" t=${16}/>Série</button>
    </div>
    ${it.series.map((x, idx) => html`<div key=${idx} class="edit-serie-linha">
      ${e.tipo === 'a' ? html`<${Passo} rotulo="minutos" un="min" min=${1} max=${600} passo=${5} valor=${x.min} aoMudar=${min => A.mudaSerie(s, it, idx, { min })}/>`
        : e.tipo === 't' ? html`<${Passo} rotulo="segundos" un="s" min=${5} max=${900} passo=${5} valor=${x.seg} aoMudar=${seg => A.mudaSerie(s, it, idx, { seg })}/>`
          : html`<div class="passos-valor" style="flex:1">
              <${Passo} rotulo="kg" un="kg" passo=${(kg, d) => L.passoKg(e.equip, d < 0 && kg ? kg - .01 : kg)} valor=${x.kg} aoMudar=${kg => A.mudaSerie(s, it, idx, { kg })}/>
              <${Passo} rotulo="rep." un="rep." min=${1} max=${300} valor=${x.reps} aoMudar=${reps => A.mudaSerie(s, it, idx, { reps })}/>
            </div>`}
      <button type="button" class="so-ico" aria-label="Apagar série" onClick=${() => A.tiraSerie(s, it, idx)}><${Ico} n="lixo" t=${18}/></button>
    </div>`)}
    ${!it.series.length && html`<p class="nota">Toque em + Série para registrar.</p>`}
  </div>`;
}
