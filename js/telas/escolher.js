// Seletor de exercícios: usado na ficha, no treino do dia e na troca de máquina ocupada.
import { html, useState, useMemo } from '../vendor/preact-htm.js';
import { E, catalogo, ex as acha, criaExercicio, uid } from '../estado.js';
import { abreFolha, fechaFolha } from '../nav.js';
import { busca, parecidos } from '../logica.js';
import { GRUPOS, EQUIPS, TIPOS } from '../dados/exercicios.js';
import { Folha, Ico, Mini, Opcoes } from '../pecas.js';

export const Filtro = ({ grupo, poe, extra }) => html`<div class="filtro" role="group" aria-label="Músculo">
  <button type="button" aria-pressed=${!grupo} onClick=${() => poe('')}>Todos</button>
  ${extra}
  ${Object.entries(GRUPOS).map(([g, n]) => html`<button key=${g} type="button" aria-pressed=${grupo === g} onClick=${() => poe(grupo === g ? '' : g)}>${n}</button>`)}
</div>`;
export const CampoBusca = ({ valor, poe }) => html`<label class="busca"><${Ico} n="busca"/><input type="search" placeholder="Nome, apelido ou músculo" aria-label="Buscar exercício" autocomplete="off" autocorrect="off" enterkeyhint="search" value=${valor} onInput=${ev => poe(ev.target.value)} onKeydown=${ev => { if (ev.key === 'Enter') ev.target.blur(); }}/></label>`;

/** Devolve lista de ids escolhidos (ou um id, no modo troca) */
export function Escolher({ titulo, jaTem = [], troca, acao = 'Adicionar' }) {
  const [texto, poeTexto] = useState(''), [grupo, poeGrupo] = useState(''), [sel, poeSel] = useState([]);
  const lista = useMemo(() => {
    let l = troca && !texto && !grupo ? parecidos(acha(troca), catalogo()) : catalogo().filter(e => e.id !== troca);
    if (grupo) l = l.filter(e => e.grupo === grupo);
    return busca(l, texto, GRUPOS);
  }, [texto, grupo, E.meus, Object.keys(E.meus).length]);
  const clica = id => troca ? fechaFolha(id) : poeSel(sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]);
  const novo = async () => { const id = await abreFolha(NovoExercicio, { nome: texto, grupo }); if (id) troca ? fechaFolha(id) : poeSel(s => [...s, id]); };
  return html`<${Folha} titulo=${titulo} alta pe=${!troca && html`<button type="button" class="bt gas" disabled=${!sel.length} onClick=${() => fechaFolha(sel)}>${sel.length ? `${acao} ${sel.length} ${sel.length > 1 ? 'exercícios' : 'exercício'}` : 'Toque nos exercícios que quer'}</button>`}>
    <div class="topo-escolha"><${CampoBusca} valor=${texto} poe=${poeTexto}/><${Filtro} grupo=${grupo} poe=${poeGrupo}/></div>
    ${troca && !texto && !grupo && html`<p class="nota">Estes trabalham o mesmo músculo.</p>`}
    <div class="parede tres">${lista.map(e => { const i = sel.indexOf(e.id); return html`<button key=${e.id} type="button" class="azulejo" aria-pressed=${troca ? undefined : i >= 0} onClick=${() => clica(e.id)}>
      <${Mini} id=${e.id}/><span class="nome">${e.nome}</span>${i >= 0 ? html`<b class="ordem">${i + 1}</b>` : jaTem.includes(e.id) && html`<small class="tem">já está</small>`}</button>`; })}
      <button type="button" class="azulejo criar" onClick=${novo}><${Ico} n="mais" t=${32}/><span class="nome">${texto && !lista.length ? `Criar “${texto}”` : 'Criar exercício'}</span></button>
    </div>
  </${Folha}>`;
}

export function NovoExercicio({ nome = '', grupo = '', id }) {
  const atual = id && E.meus[id];
  const [d, poe] = useState(atual ?? { nome, grupo: grupo || 'peito', equip: 'm', tipo: 'c' }), [erro, deuErro] = useState('');
  const salva = ev => {
    ev.preventDefault();
    if (!d.nome.trim()) return deuErro('Dê um nome para o exercício.');
    const e = { semDesenho: true, quadros: 0, ajuda: [], outros: [], dicas: [], ...d, nome: d.nome.trim(), id: id ?? 'meu-' + uid(), meu: true };
    criaExercicio(e); fechaFolha(e.id);
  };
  return html`<${Folha} titulo=${id ? 'Editar exercício' : 'Criar exercício'}><form onSubmit=${salva} class="form">
    <label class="campo"><span>Nome</span><input value=${d.nome} maxlength="60" onInput=${ev => { poe({ ...d, nome: ev.target.value }); deuErro(''); }} placeholder="Como está escrito na máquina" aria-invalid=${!!erro}/>${erro && html`<small class="erro" role="alert">${erro}</small>`}</label>
    <label class="campo"><span>Músculo principal</span><select value=${d.grupo} onChange=${ev => poe({ ...d, grupo: ev.target.value, tipo: ev.target.value === 'cardio' ? 'a' : d.tipo === 'a' ? 'c' : d.tipo })}>${Object.entries(GRUPOS).map(([g, n]) => html`<option key=${g} value=${g} selected=${g === d.grupo}>${n}</option>`)}</select></label>
    <div class="campo"><span>Aparelho</span><${Opcoes} rotulo="Aparelho" opcoes=${Object.entries(EQUIPS)} valor=${d.equip} aoMudar=${equip => poe({ ...d, equip })}/></div>
    <div class="campo"><span>O que anotar</span><${Opcoes} rotulo="O que anotar" opcoes=${Object.entries(TIPOS)} valor=${d.tipo} aoMudar=${tipo => poe({ ...d, tipo })}/></div>
    <p class="nota">Depois é só tirar a foto da máquina.</p>
    <button class="bt gas">${id ? 'Salvar' : 'Criar exercício'}</button>
  </form></${Folha}>`;
}
