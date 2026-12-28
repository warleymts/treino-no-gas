// Ficha: montar o treino de cada dia da semana.
import { html, useState, useRef } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha, trocaRota } from '../nav.js';
import { somUi } from '../aparelho.js';
import { Folha, Ico, Mini, Foto, Boneco, EspacoFoto, Passo } from '../pecas.js';
import { Escolher } from './escolher.js';
import { Regulagem } from './treino.js';
import { MODELOS } from '../dados/modelos.js';
const { E } = A;

export function Ficha({ arg }) {
  const dia = arg >= 1 && arg <= 7 ? arg - 1 : L.diaDaSemana(E.hoje), d = E.plano.dias[dia], n = d.itens.length, vazia = !A.diasComFicha();
  const poe = async () => { const ids = await abreFolha(Escolher, { titulo: `Exercícios de ${L.DIAS[dia].toLowerCase()}`, jaTem: d.itens.map(i => i.ex) }); if (ids) { somUi('salva'); A.poeNaFicha(dia, ids); } };
  const modelo = async () => { const m = await abreFolha(Modelos); if (m) { somUi('salva'); const d = A.usaModelo(m); if (!E.plano.dias[dia].itens.length) trocaRota('ficha-' + d); } };
  const copia = async de => {
    const para = await abreFolha(EscolheDia, { titulo: de ? 'Copiar para qual dia?' : 'Copiar de qual dia?', fora: dia, soCheios: !de }); if (para == null) return;
    const [o, c] = de ? [dia, para] : [para, dia];
    somUi('salva');
    A.trocaPlano(p => { p.dias[c] = { nome: p.dias[o].nome, itens: p.dias[o].itens.map(i => ({ ...i, k: A.uid() })) }; }, `${L.DIAS[c]} ficou igual a ${L.DIAS[o].toLowerCase()}`);
  };
  return html`<section class="tela-ficha">
    <nav class="semana" aria-label="Dias da semana">${E.plano.dias.map((x, i) => html`<button key=${i} type="button" aria-pressed=${i === dia} aria-label=${`${L.DIAS[i]}, ${x.itens.length || 'sem'} exercícios`} onClick=${() => trocaRota('ficha-' + (i + 1))}><b>${L.DIAS_CURTOS[i]}</b><small>${x.itens.length || 'livre'}</small></button>`)}</nav>
    <div class="placa nome-dia"><h1>${L.DIAS[dia]}</h1>
      ${n > 0 && html`<label class="campo"><span>Nome do treino</span><input key=${dia} value=${d.nome} maxlength="40" enterkeyhint="done" autocomplete="off" placeholder=${L.nomeSugerido(d.itens, E.meus)} onInput=${ev => { d.nome = ev.target.value; A.guardaPlano(); }} onKeydown=${ev => { if (ev.key === 'Enter') ev.target.blur(); }}/></label><p class="nota">${n} ${n > 1 ? 'exercícios' : 'exercício'}, uns ${L.estimativa(d.itens, E.meus)} min. Toque em um para mudar séries, carga e descanso.</p>`}
      ${!n && html`<p>${vazia ? 'Comece por aqui: escolha os exercícios que você faz neste dia.' : 'Dia livre. Deixe assim para descansar ou monte um treino.'}</p>`}
    </div>
    ${n > 0 && html`<${Ordenavel} key=${dia} itens=${d.itens} aoMover=${(de, para) => { d.itens.splice(para, 0, ...d.itens.splice(de, 1)); A.guardaPlano(); }} linha=${it => { const e = A.ex(it.ex); return html`<button type="button" class="abre" onClick=${() => abreFolha(EditaItem, { dia, k: it.k })}>
        <${Mini} id=${it.ex}/><span class="txt"><b>${e.nome}</b><span>${L.textoAlvo(it, e)}${it.kg ? `, ${L.mostra(it.kg)} kg` : ''}</span>${it.obs.trim() && html`<small>${it.obs}</small>`}</span>${E.fotos.has(it.ex) && !e.semDesenho && html`<${Foto} id=${it.ex} mini classe="lado"/>`}</button>`; }} nome=${it => A.ex(it.ex).nome}/>`}
    <div class="placa acoes">
      <button type="button" class="bt gas grande" onClick=${poe}><${Ico} n="mais"/>${n ? 'Pôr mais exercícios' : 'Escolher exercícios'}</button>
      ${n > 0 && html`<button type="button" class="bt linha" onClick=${() => copia(true)}><${Ico} n="copia"/>Copiar para outro dia</button>`}
      ${!n && !vazia && html`<button type="button" class="bt linha" onClick=${() => copia(false)}><${Ico} n="copia"/>Copiar de outro dia</button>`}
      <button type="button" class="bt linha" onClick=${modelo}><${Ico} n="ficha"/>${vazia ? 'Começar por um modelo' : 'Trocar a semana por um modelo'}</button>
      ${n > 0 && html`<button type="button" class="bt perigo" onClick=${() => { somUi('apaga'); A.trocaPlano(p => { p.dias[dia] = { nome: '', itens: [] }; }, `${L.DIAS[dia]} ficou livre`); }}><${Ico} n="lixo"/>Limpar ${L.DIAS[dia].toLowerCase()}</button>`}
    </div>
  </section>`;
}

const Modelos = () => html`<${Folha} titulo="Modelos de ficha"><p class="nota">O modelo troca a semana inteira. Dá para desfazer logo depois. Vale mostrar para quem te orienta na academia.</p>
  <div class="lista">${MODELOS.map(m => html`<button key=${m.id} type="button" class="linha-dia" onClick=${() => fechaFolha(m)}><b>${m.dias}×</b><span>${m.nome}<small>${m.resumo}</small></span><${Ico} n="segue"/></button>`)}</div></${Folha}>`;
export const EscolheDia = ({ titulo, fora, soCheios }) => html`<${Folha} titulo=${titulo}><div class="lista">${E.plano.dias.map((d, i) => i !== fora && (!soCheios || d.itens.length > 0) && html`<button key=${i} type="button" class="linha-dia" onClick=${() => fechaFolha(i)}><b>${L.DIAS_CURTOS[i]}</b><span>${d.itens.length ? L.nomeDoDia(d, E.meus) : 'Livre'}<small>${d.itens.length ? `${d.itens.length} ${d.itens.length > 1 ? 'exercícios' : 'exercício'}` : 'Sem ficha'}</small></span><${Ico} n="segue"/></button>`)}</div></${Folha}>`;

function EditaItem({ dia, k }) {
  const d = E.plano.dias[dia], it = d.itens.find(x => x.k === k), e = it && A.ex(it.ex);
  if (!it) return null;
  const poe = (c, v) => { it[c] = v; A.guardaPlano(); }, f = L.faixa(it.reps) ?? [10, 12];
  const reps = (a, b) => poe('reps', a === b ? String(a) : `${a}-${b}`);
  const troca = async () => {
    const id = await abreFolha(Escolher, { titulo: 'Trocar por', troca: it.ex });
    if (!id) return;
    const novo = A.ex(id), mesmo = novo.tipo === e.tipo;
    A.trocaPlano(p => {
      const lista = p.dias[dia].itens, idx = lista.findIndex(x => x.k === k);
      if (idx >= 0) lista[idx] = mesmo ? { ...lista[idx], ex: id, kg: null } : L.itemNovo(novo, k);
    }, `${e.nome} trocado por ${novo.nome}`);
  };
  const tira = () => { fechaFolha(); A.trocaPlano(p => { p.dias[dia].itens = p.dias[dia].itens.filter(x => x.k !== k); }, `${e.nome} saiu de ${L.DIAS[dia].toLowerCase()}`); };
  const campo = (nome, c) => html`<div class="campo"><span>${nome}</span>${c}</div>`;
  return html`<${Folha} titulo=${e.nome} alta pe=${html`<button type="button" class="bt gas" onClick=${() => fechaFolha()}>Pronto</button>`}>
    <div class="quadro"><${Boneco} id=${it.ex}/><${EspacoFoto} id=${it.ex}/></div>
    <div class="grade2">
      ${e.tipo === 'a' ? campo('Tempo', html`<${Passo} rotulo="minutos" un="min" min=${1} max=${600} passo=${5} valor=${it.min} aoMudar=${v => poe('min', v)}/>`) : html`
        ${campo('Séries', html`<${Passo} rotulo="séries" min=${1} max=${12} valor=${it.series} aoMudar=${v => poe('series', v)}/>`)}
        ${campo('Descanso', html`<${Passo} rotulo="descanso em segundos" un="s" max=${600} passo=${15} valor=${it.desc} aoMudar=${v => poe('desc', v ?? 0)}/>`)}
        ${e.tipo === 't' ? campo('Segurar por', html`<${Passo} rotulo="segundos" un="s" min=${5} max=${900} passo=${5} valor=${it.seg} aoMudar=${v => poe('seg', v)}/>`) : html`
          ${campo('Repetições, de', html`<${Passo} noFim rotulo="mínimo de repetições" min=${1} max=${100} valor=${f[0]} aoMudar=${v => reps(v, Math.max(v, f[1]))}/>`)}
          ${campo('até', html`<${Passo} noFim rotulo="máximo de repetições" min=${1} max=${100} valor=${f[1]} aoMudar=${v => reps(Math.min(v, f[0]), v)}/>`)}
          ${campo(e.tipo === 'r' ? 'Carga extra' : 'Carga para começar', html`<${Passo} rotulo="carga em quilos" un="kg" passo=${(kg, s) => L.passoKg(e.equip, s < 0 && kg ? kg - .01 : kg)} valor=${it.kg} aoMudar=${v => poe('kg', v || null)}/>`)}`}`}
    </div>
    <label class="campo"><span>Observação</span><input value=${it.obs} maxlength="120" enterkeyhint="done" autocomplete="off" placeholder="Ex.: última série até a falha" onInput=${ev => poe('obs', ev.target.value)} onKeydown=${ev => { if (ev.key === 'Enter') ev.target.blur(); }}/></label>
    <${Regulagem} id=${it.ex}/>
    <div class="linha-bt"><button type="button" class="bt linha" onClick=${troca}><${Ico} n="troca"/>Trocar</button><button type="button" class="bt perigo" onClick=${tira}><${Ico} n="lixo"/>Tirar da ficha</button></div>
  </${Folha}>`;
}

/** Lista que reordena arrastando pela alça (ou com as setas do teclado) */
function Ordenavel({ itens, linha, nome, aoMover }) {
  const lista = useRef(), [a, poe] = useState(null), g = useRef(null);
  const pega = i => ev => {
    if (ev.button) return;
    ev.preventDefault(); ev.currentTarget.setPointerCapture(ev.pointerId);
    g.current = { y: ev.clientY, topo: scrollY, r: [...lista.current.children].map(c => { const b = c.getBoundingClientRect(); return { t: b.top, h: b.height }; }) };
    poe({ i, para: i, dy: 0 });
  };
  const move = ev => {
    if (!a) return;
    const { r } = g.current, dy = ev.clientY - g.current.y + scrollY - g.current.topo, meio = r[a.i].t + r[a.i].h / 2 + dy;
    let para = a.i;
    while (para < r.length - 1 && meio > r[para + 1].t + r[para + 1].h / 2) para++;
    while (para > 0 && meio < r[para - 1].t + r[para - 1].h / 2) para--;
    if (ev.clientY < 110) scrollBy(0, -10); else if (ev.clientY > innerHeight - 130) scrollBy(0, 10);
    poe({ ...a, dy, para });
  };
  const solta = () => { if (!a) return; const { i, para } = a; poe(null); if (i !== para) aoMover(i, para); };
  const tecla = i => ev => { const d = ev.key === 'ArrowUp' ? -1 : ev.key === 'ArrowDown' ? 1 : 0; if (!d || i + d < 0 || i + d >= itens.length) return; ev.preventDefault(); aoMover(i, i + d); const alvo = ev.currentTarget.closest('ol'); requestAnimationFrame(() => alvo.children[i + d]?.querySelector('.pega').focus()); };
  const estilo = i => { if (!a) return ''; if (i === a.i) return `transform:translateY(${a.dy}px)`; const h = g.current.r[a.i].h + 3; return i > a.i && i <= a.para ? `transform:translateY(${-h}px)` : i < a.i && i >= a.para ? `transform:translateY(${h}px)` : ''; };
  return html`<ol ref=${lista} class=${'ordenavel ' + (a ? 'arrastando' : '')}>${itens.map((it, i) => html`<li key=${it.k} class=${`placa ${a?.i === i ? 'na-mao' : ''}`} style=${estilo(i)}>${linha(it)}
    <button type="button" class="pega" aria-label=${`Mudar ${nome(it)} de lugar. Posição ${i + 1} de ${itens.length}. Use as setas para cima e para baixo`} onPointerdown=${pega(i)} onPointermove=${move} onPointerup=${solta} onPointercancel=${solta} onKeydown=${tecla(i)}><${Ico} n="pega"/></button></li>`)}</ol>`;
}
