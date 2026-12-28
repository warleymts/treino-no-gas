// Máquinas: catálogo com boneco, foto da sua academia, 1RM estimado e evolução de cada uma.
import { html, useState } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, voltar, trocaRota } from '../nav.js';
import { Ico, Mini, Foto, Boneco, EspacoFoto } from '../pecas.js';
import { GRUPOS, EQUIPS } from '../dados/exercicios.js';
import { Filtro, CampoBusca, NovoExercicio } from './escolher.js';
import { EscolheDia } from './ficha.js';
import { Regulagem } from './treino.js';
import { Linha } from '../graficos.js';
const { E } = A;
let filtro = { texto: '', grupo: '', so: '' };

export function Maquinas() {
  const [f, poeF] = useState(filtro), poe = x => { filtro = { ...f, ...x }; poeF(filtro); };
  const naFicha = new Set(E.plano.dias.flatMap(d => d.itens.map(i => i.ex)));
  let l = A.catalogo();
  if (f.so === 'ficha') l = l.filter(e => naFicha.has(e.id));
  if (f.so === 'semfoto') l = l.filter(e => e.tipo !== 'a' && e.equip !== 'c' && !E.fotos.has(e.id) && (!naFicha.size || naFicha.has(e.id)));
  if (f.grupo) l = l.filter(e => e.grupo === f.grupo);
  l = L.busca(l, f.texto, GRUPOS);
  const blocos = f.texto ? [['', l]] : Object.keys(GRUPOS).map(g => [GRUPOS[g], l.filter(e => e.grupo === g)]).filter(b => b[1].length);
  const so = (v, t) => html`<button key=${v} type="button" class="especial" aria-pressed=${f.so === v} onClick=${() => poe({ so: f.so === v ? '' : v })}>${t}</button>`;
  return html`<section class="tela-maquinas">
    <div class="placa"><h1>Máquinas</h1><${CampoBusca} valor=${f.texto} poe=${texto => poe({ texto })}/></div>
    <${Filtro} grupo=${f.grupo} poe=${grupo => poe({ grupo })} extra=${html`${so('ficha', 'Na minha ficha')}${so('semfoto', 'Falta foto')}`}/>
    ${blocos.map(([nome, es]) => html`<div key=${nome || 'busca'} class="bloco" style=${`--linhas:${Math.ceil(es.length / 3)}`}>${nome && html`<h2>${nome}</h2>`}<div class="parede tres">${es.map(e => html`<a key=${e.id} class="azulejo" href=${'#maquina-' + e.id}><${Mini} id=${e.id}/><span class="nome">${e.nome}</span>${E.fotos.has(e.id) && !e.semDesenho && html`<${Foto} id=${e.id} mini classe="selo-foto"/>`}</a>`)}</div></div>`)}
    ${!l.length && html`<div class="placa"><p>${f.so === 'semfoto' ? 'Todas as máquinas da sua ficha já têm foto.' : 'Nada com esse nome por aqui.'}</p></div>`}
    <div class="placa"><button type="button" class="bt linha" onClick=${async () => { const id = await abreFolha(NovoExercicio, { nome: f.texto, grupo: f.grupo }); if (id) location.hash = 'maquina-' + id; }}><${Ico} n="mais"/>Criar exercício</button></div>
  </section>`;
}

export function Maquina({ arg }) {
  const e = A.ex(arg), { pontos, comCarga } = L.evolucao(E.sessoes, e), hist = L.ordenadas(E.sessoes).filter(s => s.itens.some(i => i.ex === arg && i.series.length)).reverse();
  const poe = async () => { const d = await abreFolha(EscolheDia, { titulo: 'Pôr em qual dia?' }); if (d != null) A.trocaPlano(p => p.dias[d].itens.push(L.itemNovo(e, A.uid())), `${e.nome} entrou em ${L.DIAS[d].toLowerCase()}`); };
  const dias = E.plano.dias.flatMap((d, i) => d.itens.some(x => x.ex === arg) ? [L.DIAS[i].toLowerCase()] : []);
  const todasSeries = hist.flatMap(s => s.itens.filter(i => i.ex === arg).flatMap(i => i.series));
  const melhorMarca = pontos.length ? Math.max(...pontos.map(p => p.v)) : null;
  const melhorRm = Math.max(0, ...todasSeries.map(x => L.umRm(x.kg, x.reps) || 0));

  return html`<section class="tela-maquina">
    <header class="barra"><button type="button" class="so-ico" aria-label="Voltar" onClick=${() => voltar('maquinas')}><${Ico} n="volta"/></button><b>${GRUPOS[e.grupo] ?? ''}</b>${e.meu ? html`<button type="button" class="so-ico" aria-label="Editar exercício" onClick=${() => abreFolha(NovoExercicio, { id: arg })}><${Ico} n="lapis"/></button>` : html`<i></i>`}</header>
    <div class="quadro grande"><${Boneco} id=${arg}/><${EspacoFoto} id=${arg}/></div>
    <div class="placa cabeca-ex"><h1>${e.nome}</h1>${e.outros.length > 0 && html`<p class="nota">Também chamado de ${e.outros.join(', ')}.</p>`}
      <p>${EQUIPS[e.equip]}${e.ajuda.length ? `. Também trabalha ${e.ajuda.map(g => GRUPOS[g].toLowerCase()).join(' e ')}` : ''}.</p><${Regulagem} key=${arg} id=${arg}/></div>
    ${e.dicas.length > 0 && html`<div class="placa como"><h2>Como fazer</h2><ul>${e.dicas.map(d => html`<li key=${d}>${d}</li>`)}</ul></div>`}
    ${melhorMarca != null && html`<div class="numeros" style="grid-template-columns:repeat(${melhorRm > 0 ? 2 : 1},1fr)">
      <div class="placa"><b>${L.mostra(melhorMarca, 1)}</b><span>melhor marca (${L.unidade(e, comCarga)})</span></div>
      ${melhorRm > 0 && html`<div class="placa"><b>${L.mostra(melhorRm, 0)}</b><span>1RM estimado (kg)</span></div>`}
    </div>`}
    <div class="placa"><h2>Sua evolução</h2>${pontos.length ? html`<${Linha} key=${arg} pontos=${pontos.slice(-40)} un=${L.unidade(e, comCarga)} nome=${e.nome}/>` : html`<p class="nota">Aparece aqui depois do primeiro treino com ela.</p>`}</div>
    ${hist.length > 0 && html`<div class="placa historico"><h2>Últimos treinos</h2><ul>${hist.slice(0, 8).map(s => html`<li key=${s.id}><span>${L.dataCurta(s.dia)}</span><b>${L.resumoSeries(s.itens.filter(i => i.ex === arg).flatMap(i => i.series), e)}</b></li>`)}</ul></div>`}
    <div class="placa acoes">${dias.length > 0 && html`<p class="nota">Está na ficha de ${dias.join(' e ')}.</p>`}<button type="button" class="bt linha" onClick=${poe}><${Ico} n="mais"/>Pôr na ficha</button>
      ${e.meu && html`<button type="button" class="bt perigo" onClick=${() => { trocaRota('maquinas'); A.apagaExercicio(arg); }}><${Ico} n="lixo"/>Apagar exercício</button>`}</div>
  </section>`;
}
