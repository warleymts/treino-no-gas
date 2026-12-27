// Painel: o mural do mês é a estrela. Cada treino pinta um azulejo.
import { html, useState } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha } from '../nav.js';
import { Folha, Ico, Mini, Ladrilho, Manometro } from '../pecas.js';
import { Colunas, Linha, Barras } from '../graficos.js';
import { GRUPOS } from '../dados/exercicios.js';
const { E } = A;
let visto = null;

export function Painel() {
  const [mes, poeMes] = useState(visto ?? (!E.sessoes.length && E.hoje < '2027-01-01' ? '2027-01' : E.hoje.slice(0, 7))), [exSel, poeEx] = useState(''), [ano, m] = [Number(mes.slice(0, 4)), Number(mes.slice(5)) - 1];
  const vaiMes = k => { const d = new Date(ano, m + k, 1, 12); visto = L.iso(d).slice(0, 7); poeMes(visto); };
  const porDia = new Map(); for (const s of E.sessoes) porDia.set(s.dia, [...porDia.get(s.dia) ?? [], s]);
  const doMes = [...porDia.keys()].filter(d => d.startsWith(mes)).length, doAno = [...porDia.keys()].filter(d => d.startsWith(ano + '-')).length;
  const meta = A.meta(), ouro = L.diasDeMeta(E.sessoes, meta), nMeta = L.semanasNaMeta(E.sessoes, meta, ano), dur = L.duracaoMedia(E.sessoes.filter(s => s.dia > L.somaDias(E.hoje, -60)));
  const feitos = L.maisFeitos(E.sessoes), ex = A.ex(feitos.includes(exSel) ? exSel : feitos[0] ?? ''), evo = feitos.length ? L.evolucao(E.sessoes, ex) : null;
  const musc = L.seriesPorGrupo(E.sessoes, L.somaDias(E.hoje, -27), E.hoje, E.meus), primeiro = L.ordenadas(E.sessoes)[0]?.dia ?? E.hoje;
  const antes = mes > primeiro.slice(0, 7) || mes > E.hoje.slice(0, 7), temAno = a => a >= Number(primeiro.slice(0, 4)) && a <= Math.max(2027, Number(E.hoje.slice(0, 4)));
  return html`<section class="tela-painel">
    <header class="placa mes"><button type="button" class="so-ico" aria-label="Mês anterior" disabled=${!antes} onClick=${() => vaiMes(-1)}><${Ico} n="volta"/></button><h1>${L.MESES[m]}<small>${ano}</small></h1><button type="button" class="so-ico" aria-label="Próximo mês" disabled=${!temAno(m === 11 ? ano + 1 : ano)} onClick=${() => vaiMes(1)}><${Ico} n="segue"/></button></header>
    <div class="mural" role="grid" aria-label=${`Treinos de ${L.MESES[m].toLowerCase()} de ${ano}`}>
      ${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => html`<b key=${'d' + i} aria-label=${L.DIAS[i]}>${d}</b>`)}
      ${L.gradeDoMes(ano, m).map((d, i) => { if (!d) return html`<i key=${'v' + i} class="fora"></i>`; const t = porDia.get(d), n = Number(d.slice(8)), cl = `dia ${d === E.hoje ? 'hoje' : ''} ${t ? 'pintado' : ''}`;
        return d > E.hoje ? html`<span key=${d} class=${cl + ' futuro'}>${n}</span>` : html`<button key=${d} type="button" class=${cl} aria-label=${`${L.dataLonga(d)}: ${t ? t.map(s => s.nome).join(' e ') + (ouro.has(d) ? ', meta da semana batida' : '') : 'sem treino'}`} onClick=${() => abreFolha(Dia, { dia: d })}>${t ? html`<${Ladrilho} mes=${m} ouro=${ouro.has(d)}/>` : n}</button>`; })}
    </div>
    <div class="placa legenda"><p>${doMes ? html`<b>${doMes} ${doMes > 1 ? 'treinos' : 'treino'}</b> no mês.` : 'Cada treino pinta um azulejo.'} ${ouro.size > 0 ? 'Amarelo é o dia em que você bateu a meta da semana.' : ''}</p><p class="nota">Esqueceu o check-in? Toque no dia para marcar.</p></div>
    <div class="numeros">
      <div class="placa"><${Manometro} n=${L.treinosNaSemana(E.sessoes, E.hoje)} meta=${Math.max(1, meta)} t=${72}/><span>nesta semana</span></div>
      <div class="placa"><b>${nMeta}</b><span>${nMeta === 1 ? 'semana' : 'semanas'} na meta em ${ano}</span></div>
      <div class="placa"><b>${dur ? Math.round(dur) : '–'}</b><span>minutos por treino</span></div>
    </div>
    <div class="placa ano"><h2>${ano}<small>${doAno} ${doAno === 1 ? 'treino' : 'treinos'} no ano</small></h2><div class="meses">${L.MESES.map((n, k) => html`<button key=${n} type="button" aria-pressed=${k === m} aria-label=${`Ver ${n.toLowerCase()}`} onClick=${() => { visto = `${ano}-${String(k + 1).padStart(2, '0')}`; poeMes(visto); scrollTo({ top: 0, behavior: 'smooth' }); }}><span>${n.slice(0, 3)}</span><i class="mini-mes">${L.gradeDoMes(ano, k).map((d, i) => html`<u key=${i} class=${!d ? 'fora' : ouro.has(d) ? 'sim ouro' : porDia.has(d) ? 'sim' : ''}></u>`)}</i></button>`)}</div></div>
    ${E.sessoes.length > 0 && html`<div class="placa"><h2>Treinos por semana</h2><${Colunas} dados=${L.porSemana(E.sessoes, E.hoje)} meta=${meta}/></div>`}
    ${evo && html`<div class="placa"><h2>Evolução</h2><label class="campo"><span class="oculto">Exercício</span><select value=${ex.id} onChange=${ev => poeEx(ev.target.value)}>${feitos.map(id => html`<option key=${id} value=${id} selected=${id === ex.id}>${A.ex(id).nome}</option>`)}</select></label>
      ${evo.pontos.length ? html`<${Linha} key=${ex.id} pontos=${evo.pontos.slice(-40)} un=${L.unidade(ex, evo.comCarga)} nome=${ex.nome}/>` : html`<p class="nota">Sem carga anotada ainda.</p>`}</div>`}
    ${musc.length > 0 && html`<div class="placa"><h2>Séries por músculo<small>últimas 4 semanas</small></h2><${Barras} dados=${musc.map(x => ({ nome: GRUPOS[x.grupo], n: x.n }))}/></div>`}
  </section>`;
}

function Dia({ dia }) {
  const ss = L.ordenadas(E.sessoes.filter(s => s.dia === dia));
  if (!ss.length) return html`<${Folha} titulo=${L.dataLonga(dia)}><p>Nenhum treino marcado neste dia.</p><button type="button" class="bt gas" onClick=${() => { fechaFolha(); A.registraDia(dia); }}><${Ico} n="ok"/>Marcar que treinei</button></${Folha}>`;
  return html`<${Folha} titulo=${L.dataLonga(dia)}>${ss.map(s => { const f = s.itens.filter(i => i.series.length), rec = L.recordes(s, E.sessoes, E.meus); return html`<article key=${s.id} class="dia-treino"><h3>${s.nome}</h3><p class="nota">${s.manual ? 'Marcado depois, sem séries.' : `Check-in às ${L.hora(s.inicio)}${s.fim && f.length ? `, ${L.duracao((s.fim - s.inicio) / 6e4)}` : ''}.`}</p>
    ${f.length > 0 && html`<ul class="fez">${f.map(i => html`<li key=${i.k}><${Mini} id=${i.ex}/><span><b>${A.ex(i.ex).nome}</b><small>${L.resumoSeries(i.series, A.ex(i.ex))}</small></span>${rec.includes(i.ex) && html`<em class="selo">Recorde</em>`}</li>`)}</ul>`}
    <button type="button" class="bt perigo" onClick=${() => { fechaFolha(); A.apagaSessao(s, 'Treino apagado'); }}><${Ico} n="lixo"/>Apagar treino</button></article>`; })}</${Folha}>`;
}
