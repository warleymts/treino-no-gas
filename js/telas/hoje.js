// Hoje: check-in abre o registro, o gás desce pelo cano e a ficha do dia aparece.
import { html, useState, useEffect } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha, vai } from '../nav.js';
import { destravaSom, toque, iphone, instalado, convite, instala } from '../aparelho.js';
import { Folha, Ico, Mini, Foto, Registro, Boca, Chama, Manometro, confirma } from '../pecas.js';
import { Escolher } from './escolher.js';
import { MODELOS } from '../dados/modelos.js';
const { E } = A;

/* pedaço do cano que passa pela calha da esquerda */
const Cano = ({ cheio, atraso = 0, children, classe = '' }) => html`<div class=${'calha ' + classe} aria-hidden=${children ? undefined : true}><span class=${'cano ' + (cheio ? 'cheio' : '')}><i style=${atraso ? `transition-delay:${atraso}ms` : ''}></i></span>${children}</div>`;

export function Hoje() {
  const s = A.sessaoDeHoje();
  if (s) return s.fim == null ? html`<${Andamento} s=${s}/>` : html`<${Pago} s=${s}/>`;
  return A.diasComFicha() ? html`<${Trancado}/>` : html`<${Comeco}/>`;
}
const Ponteiro = () => A.meta() > 0 && html`<a href="#painel" class="ponteiro" aria-label="Ver painel"><${Manometro} n=${L.treinosNaSemana(E.sessoes, E.hoje)} meta=${A.meta()}/><small>na semana</small></a>`;

/* ---------- antes do check-in ---------- */
function Trancado() {
  const hojeI = L.diaDaSemana(E.hoje), [abrindo, abre] = useState(null);
  const dia = abrindo ?? hojeI, d = E.plano.dias[dia], tem = d.itens.length > 0;
  const checkin = i => {
    if (abrindo !== null) return;
    destravaSom(); toque(); abre(i);
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => A.fazCheckin(i), quieto ? 0 : Math.min(1100, 640 + E.plano.dias[i].itens.length * 35)); // espera a última figura se pintar
  };
  const outro = async () => { const i = await abreFolha(OutroDia, { hoje: hojeI }); if (i === 'livre') { destravaSom(); A.fazCheckin(null); } else if (i != null) checkin(i); };
  if (!tem) return html`<${Descanso} hojeI=${hojeI} outro=${outro}/>`;
  const n = d.itens.length;
  return html`<section class="gas-grade">
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><p class="quando">${L.dataLonga(E.hoje)}</p><h1>${L.nomeDoDia(d, E.meus)}</h1><p>${n} ${n > 1 ? 'exercícios' : 'exercício'}, uns ${L.estimativa(d.itens, E.meus)} min</p></div><${Ponteiro}/></div>
    <${Cano} cheio=${abrindo !== null} classe="com-registro" atraso=${280}><${Registro} aberto=${abrindo !== null}/></${Cano}>
    <div class="placa acao"><button type="button" class="bt gas grande" disabled=${abrindo !== null} onClick=${() => checkin(hojeI)}>${abrindo !== null ? 'Abrindo o gás' : 'Fazer check-in'}</button></div>
    <${Cano} cheio=${abrindo !== null} atraso=${430}/>
    <div class=${'parede tres trancada ' + (abrindo !== null ? 'abrindo' : '')}>${d.itens.map((it, i) => html`<div key=${it.k} class="azulejo" style=${`--i:${i}`}><${Mini} id=${it.ex}/></div>`)}</div>
    <${Cano} cheio=${abrindo !== null} atraso=${560} classe="fim"/>
    <div class="placa"><p class="tranca"><${Ico} n="cadeado" t=${20}/>O check-in libera a ficha.</p><button type="button" class="bt linha" onClick=${outro}>Treinar outro dia</button></div>
  </section>`;
}
function Descanso({ hojeI, outro }) {
  const prox = [1, 2, 3, 4, 5, 6, 7].map(k => (hojeI + k) % 7).find(i => E.plano.dias[i].itens.length), d = E.plano.dias[prox], quando = (prox - hojeI + 7) % 7;
  return html`<section class="gas-grade">
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><p class="quando">${L.dataLonga(E.hoje)}</p><h1>Hoje é descanso</h1><p>Próximo: ${quando === 1 ? 'amanhã' : L.DIAS[prox].toLowerCase()}, ${L.nomeDoDia(d, E.meus)}.</p></div><${Ponteiro}/></div>
    <${Cano} classe="com-registro"><${Registro}/></${Cano}>
    <div class="placa acao"><button type="button" class="bt gas grande" onClick=${outro}>Treinar mesmo assim</button></div>
    <${Cano} classe="fim"/>
    <div class="placa"><a class="bt linha" href=${'#ficha-' + (hojeI + 1)}>Montar a ficha de ${L.DIAS[hojeI].toLowerCase()}</a></div>
  </section>`;
}
function OutroDia({ hoje }) {
  return html`<${Folha} titulo="Qual treino você vai fazer?"><div class="lista">
    ${E.plano.dias.map((d, i) => d.itens.length > 0 && i !== hoje && html`<button key=${i} type="button" class="linha-dia" onClick=${() => fechaFolha(i)}><b>${L.DIAS_CURTOS[i]}</b><span>${L.nomeDoDia(d, E.meus)}<small>${d.itens.length} ${d.itens.length > 1 ? 'exercícios' : 'exercício'}</small></span><${Ico} n="segue"/></button>`)}
    <button type="button" class="linha-dia" onClick=${() => fechaFolha('livre')}><b><${Ico} n="mais"/></b><span>Treino livre<small>Faz o check-in e escolhe os exercícios na hora</small></span><${Ico} n="segue"/></button>
  </div></${Folha}>`;
}

/* ---------- durante o treino ---------- */
export const proximo = (s, depoisDe = -1) => { const a = s.itens.findIndex((it, i) => i > depoisDe && !L.completo(it)); return a >= 0 ? a : s.itens.findIndex(it => !L.completo(it)); };
function Andamento({ s }) {
  const prox = proximo(s), feitas = L.seriesFeitas(s), prontos = s.itens.filter(L.completo).length;
  const [, bate] = useState(0);
  useEffect(() => { const t = setInterval(() => bate(x => x + 1), 30000); return () => clearInterval(t); }, []);
  const poe = async () => { const ids = await abreFolha(Escolher, { titulo: 'Pôr no treino de hoje', jaTem: s.itens.map(i => i.ex) }); if (ids) A.poeNoTreino(s, ids); };
  const fecha = async () => { if (prox < 0 || !feitas || await confirma({ titulo: 'Concluir agora?', texto: `Ainda ${s.itens.length - prontos > 1 ? `faltam ${s.itens.length - prontos} exercícios` : 'falta 1 exercício'}. O que você já fez fica guardado.`, sim: 'Concluir treino' })) A.conclui(s); };
  return html`<section class=${`gas-grade andamento ${Date.now() - s.inicio < 2500 ? 'recem' : ''}`}>
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><p class="quando">Check-in às ${L.hora(s.inicio)}${Date.now() - s.inicio > 6e4 ? `, há ${L.duracao((Date.now() - s.inicio) / 6e4)}` : ''}</p><h1>${s.nome}</h1><p>${s.itens.length ? `${prontos} de ${s.itens.length} ${s.itens.length > 1 ? 'feitos' : 'feito'}` : 'Escolha os exercícios de hoje'}</p></div><${Ponteiro}/></div>
    <${Cano} cheio classe="com-registro"><${Registro} aberto/></${Cano}>
    <div class="placa acao">${s.itens.length ? html`<button type="button" class="bt gas grande" onClick=${() => { destravaSom(); prox < 0 ? A.conclui(s) : vai('treino-' + (prox + 1)); }}>${prox < 0 ? 'Concluir treino' : feitas ? 'Continuar' : 'Começar'}</button>` : html`<button type="button" class="bt gas grande" onClick=${poe}>Escolher exercícios</button>`}</div>
    ${s.itens.map((it, i) => { const e = A.ex(it.ex), ok = L.completo(it), u = L.ultimaVez(E.sessoes, it.ex, s.id); return html`
      <${Cano} key=${'c' + it.k} cheio=${prox < 0 || i <= prox}><${Boca} acesa=${ok} parte=${it.series.length / it.alvo.series} agora=${i === prox}/></${Cano}>
      <a key=${it.k} class=${`placa exercicio ${ok ? 'feito' : ''}`} href=${'#treino-' + (i + 1)} aria-label=${`${e.nome}, ${it.series.length} de ${it.alvo.series} séries feitas`} onClick=${destravaSom}>
        <${Mini} id=${it.ex}/>
        <span class="txt"><b>${e.nome}</b><span>${L.textoAlvo(it.alvo, e)}</span>${it.series.length ? html`<small class="hoje-fez">${L.resumoSeries(it.series, e)}</small>` : u && html`<small>Última: ${L.resumoSeries(u.series.slice(0, 3), e)}</small>`}</span>
        ${E.fotos.has(it.ex) && !e.semDesenho && html`<${Foto} id=${it.ex} mini classe="lado"/>`}
      </a>`; })}
    <${Cano} cheio=${prox < 0 && s.itens.length > 0} classe="fim"/>
    <div class="placa pe-treino">
      ${s.itens.length > 0 && html`<button type="button" class="bt linha" onClick=${poe}><${Ico} n="mais"/>Pôr exercício só hoje</button>`}
      ${prox >= 0 && feitas > 0 && html`<button type="button" class="bt linha" onClick=${fecha}><${Ico} n="ok"/>Concluir treino</button>`}
      ${!feitas && html`<button type="button" class="bt texto" onClick=${() => A.apagaSessao(s, 'Check-in desfeito')}>Desfazer check-in</button>`}
    </div>
  </section>`;
}

/* ---------- depois ---------- */
function Pago({ s }) {
  const rec = L.recordes(s, E.sessoes, E.meus), vol = L.volume(s), feitos = s.itens.filter(i => i.series.length), seq = L.sequencia(E.sessoes, A.meta(), E.hoje), m = A.meta(), sem = L.treinosNaSemana(E.sessoes, E.hoje);
  return html`<section class="gas-grade pago">
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><p class="quando">${L.dataLonga(s.dia)}</p><h1>Tá pago!</h1><p>${s.nome}${s.manual || !feitos.length ? '' : ` em ${L.duracao((s.fim - s.inicio) / 6e4)}`}.</p></div><${Ponteiro}/></div>
    <${Cano} cheio/>
    <div class="placa saldo">
      ${m > 0 && html`<p><${Chama} t=${22}/>${sem >= m ? html`Meta da semana batida${seq > 1 ? `, ${seq} semanas seguidas` : ''}.` : html`${m - sem > 1 ? `Faltam ${m - sem} treinos` : 'Falta 1 treino'} para a meta da semana.`}</p>`}
      ${rec.map(id => html`<p key=${id}><b class="selo">Recorde</b>${A.ex(id).nome}: ${L.mostra(L.medida(s.itens.filter(i => i.ex === id).flatMap(i => i.series), A.ex(id)))} kg</p>`)}
      ${vol > 0 && html`<p class="nota">${L.seriesFeitas(s)} séries, ${L.mostra(Math.round(vol), 0)} kg levantados no total.</p>`}
      ${L.pedeCopia(E.sessoes, E.ajustes.copia) && html`<a class="bt linha" href="#ajustes"><${Ico} n="sobe"/>Guardar cópia dos treinos</a>`}
    </div>
    ${feitos.map(it => { const e = A.ex(it.ex); return html`<${Cano} key=${'c' + it.k} cheio><${Boca} acesa=${L.completo(it)} parte=${it.series.length / it.alvo.series}/></${Cano}>
      <a key=${it.k} class="placa exercicio feito" href=${'#maquina-' + it.ex}><${Mini} id=${it.ex}/><span class="txt"><b>${e.nome}</b><small class="hoje-fez">${L.resumoSeries(it.series, e)}</small></span></a>`; })}
    <${Cano} cheio classe="fim"/>
    <div class="placa"><button type="button" class="bt linha" onClick=${() => A.reabre(s)}>Reabrir treino</button><a class="bt texto" href="#painel">Ver painel</a></div>
  </section>`;
}

/* ---------- primeira vez ---------- */
export function InstalaIphone() {
  return html`<ol class="passos">
    <li>No Safari, toque em <span class="junto"><b>Compartilhar</b> <span class="tecla"><${Ico} n="sobe" t=${20}/></span>.</span> Se não achar, toque antes em <span class="junto"><span class="tecla"><${Ico} n="pontos" t=${20}/></span>.</span></li>
    <li>Escolha <b>Adicionar à Tela de</b> <span class="junto"><b>Início</b> <span class="tecla"><${Ico} n="mais" t=${20}/></span>.</span> Pode estar em “Ver mais”.</li>
    <li>Deixe ligado <b>Abrir como app web</b> e toque em <b>Adicionar</b>. Depois, abra o <b>No Gás</b> pelo ícone.</li>
  </ol>`;
}
function Comeco() {
  const falta = E.hoje < '2027-01-01' ? L.diasEntre(E.hoje, '2027-01-01') : 0, [pula, pular] = useState(false);
  const noNavegador = iphone && !instalado() && !pula;
  return html`<section class="gas-grade comeco">
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><p class="quando">${falta ? `${falta > 1 ? `Faltam ${falta} dias` : 'Falta 1 dia'} para 2027` : L.dataLonga(E.hoje)}</p><h1>${noNavegador ? 'Primeiro, instale no iPhone' : 'Monte sua ficha'}</h1>
      <p>${noNavegador ? 'O app instalado guarda os dados separado do Safari. Instale antes de montar a ficha, para não ter que montar duas vezes.' : 'Escolha os exercícios de cada dia. No dia do treino, o check-in abre o gás e libera a ficha.'}</p></div></div>
    ${noNavegador ? html`<${Cano} cheio/><div class="placa"><${InstalaIphone}/></div>
    <${Cano} classe="com-registro"><${Registro}/></${Cano}><div class="placa acao"><button type="button" class="bt linha" onClick=${() => pular(true)}>Só quero testar aqui</button></div>` : html`
    <${Cano} classe="com-registro"><${Registro}/></${Cano}>
    <div class="placa acao"><a class="bt gas grande" href="#ficha">Montar do zero</a></div>
    <${Cano}/>
    <div class="placa"><h2>Ou comece por um modelo</h2><p class="nota">Depois você troca o que quiser. Vale mostrar para quem te orienta na academia.</p></div>
    ${MODELOS.map(m => html`<${Cano} key=${'c' + m.id}/><button key=${m.id} type="button" class="placa modelo" onClick=${() => { vai('ficha-' + A.usaModelo(m)); }}><b class="vezes">${m.dias}×</b><span class="txt"><b>${m.nome}</b><small>${m.resumo}</small></span><${Ico} n="segue"/></button>`)}
    ${convite && html`<${Cano}/><div class="placa"><button type="button" class="bt linha" onClick=${instala}><${Ico} n="instala"/>Instalar no celular</button></div>`}`}
    <${Cano} classe="fim"/><div class="placa vazia"></div>
  </section>`;
}
