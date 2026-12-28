// Peso e IMC: acompanha o peso corporal, calcula IMC pela OMS e mostra se está na faixa saudável ou acima do peso.
import { html, useState } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha } from '../nav.js';
import { Folha, Ico, Passo, ManometroImc, FolhaSaudePeso } from '../pecas.js';
import { somUi, iphone, android } from '../aparelho.js';
import { Linha } from '../graficos.js';
const { E } = A;

const sinal = d => d > 0 ? `+${L.mostra(d, 1)}` : L.mostra(d, 1);

export function Peso() {
  const ordenadas = L.pesagensOrdenadas(E.pesagens);
  const ultima = ordenadas.at(-1) ?? null;
  const altura = E.corpo.alturaCm;
  const metaKg = E.corpo.metaKg;

  if (!ultima || !altura) {
    return html`<${ComecoPeso} alturaInicial=${altura} pesoInicial=${ultima?.kg ?? null} metaInicial=${metaKg}/>`;
  }

  const valorImc = L.imc(ultima.kg, altura);
  const cls = L.classificaImc(valorImc);
  const faixa = L.faixaSaudavelKg(altura);
  const dist = L.distanciaFaixaKg(ultima.kg, altura);
  const v7 = L.variacaoPeso(ordenadas, 7, E.hoje);
  const v30 = L.variacaoPeso(ordenadas, 30, E.hoje);
  const pontos = L.evolucaoPeso(ordenadas);
  const reversa = [...ordenadas].reverse();
  const distMeta = metaKg != null ? Math.round((ultima.kg - metaKg) * 10) / 10 : null;

  const abrirRegistro = () => abreFolha(RegistraPeso, { kgInicial: ultima.kg });
  const abrirPerfil = () => abreFolha(EditaPerfilCorpo);

  return html`<section class="tela-peso">
    <div class="placa">
      <div class="imc-heroi">
        <${ManometroImc} valor=${valorImc} rotulo=${cls?.rotulo ?? ''}/>
        <div class="imc-heroi-txt">
          <span class=${'selo-estado st-' + (cls?.estado ?? 'ok')}>${cls?.rotulo}</span>
          <h1>${L.mostra(ultima.kg, 1)} kg</h1>
          <p class="nota">${cls?.detalhe}</p>
        </div>
      </div>

      <div class="imc-faixa-barra" aria-hidden="true">
        <span class="z-abaixo"></span><span class="z-normal"></span><span class="z-sobrepeso"></span><span class="z-obesidade"></span>
      </div>
      <div class="imc-legenda" aria-hidden="true"><span>15</span><span>18,5</span><span>25</span><span>30</span><span>40</span></div>

      <p class="imc-destaque" style="margin-top:12px">
        ${dist?.direcao === 'acima'
          ? html`Você está <b>${L.mostra(dist.delta, 1)} kg acima</b> da faixa saudável (${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg para ${L.mostra(altura / 100, 2)} m).`
          : dist?.direcao === 'abaixo'
            ? html`Você está <b>${L.mostra(dist.delta, 1)} kg abaixo</b> da faixa saudável (${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg para ${L.mostra(altura / 100, 2)} m).`
            : html`Dentro da faixa saudável (${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg para ${L.mostra(altura / 100, 2)} m).`}
      </p>
      ${distMeta != null && html`<p class="nota" style="margin-top:4px">${Math.abs(distMeta) < 0.1
        ? html`Você atingiu sua meta de <b>${L.mostra(metaKg, 1)} kg</b>.`
        : distMeta > 0
          ? html`Faltam <b>${L.mostra(distMeta, 1)} kg</b> para sua meta de ${L.mostra(metaKg, 1)} kg.`
          : html`Você está <b>${L.mostra(-distMeta, 1)} kg abaixo</b> da sua meta de ${L.mostra(metaKg, 1)} kg.`}</p>`}

      <button type="button" class="bt gas grande" style="margin-top:14px" onClick=${abrirRegistro}><${Ico} n="mais"/>Registrar peso</button>
      <button type="button" class="bt linha" style="margin-top:8px" onClick=${() => abreFolha(FolhaSaudePeso, { kg: ultima.kg })}><${Ico} n="coracao"/>${iphone ? 'Sincronizar com Saúde (iPhone)' : android ? 'Sincronizar com Saúde (Android)' : 'Sincronizar com Saúde'}</button>
    </div>

    <div class="numeros">
      <div class="placa"><b>${L.mostra(valorImc, 1)}</b><span>IMC atual</span></div>
      <div class="placa"><b>${v7 ? sinal(v7.delta) : '–'}</b><span>kg em 7 dias</span></div>
      <div class="placa"><b>${v30 ? sinal(v30.delta) : '–'}</b><span>kg em 30 dias</span></div>
    </div>

    <div class="placa">
      <h2>Evolução do peso${faixa && html`<small>faixa verde: peso saudável (${L.mostra(faixa.min, 1)}–${L.mostra(faixa.max, 1)} kg)</small>`}</h2>
      ${pontos.length > 0 && html`<${Linha} pontos=${pontos.slice(-60)} un="kg" nome="peso corporal" meta=${metaKg} faixa=${faixa}/>`}
    </div>

    <div class="placa">
      <h2>Altura e meta</h2>
      <p>Altura: <b>${L.mostra(altura / 100, 2)} m</b> (${L.mostra(altura, 0)} cm)${metaKg != null ? html` · Meta: <b>${L.mostra(metaKg, 1)} kg</b>` : ''}</p>
      <p class="nota" style="margin-top:4px">O IMC é uma referência geral da OMS e não separa massa muscular de gordura. Em quem treina musculação, vale acompanhar também desempenho e medidas.</p>
      <button type="button" class="bt linha" style="margin-top:10px" onClick=${abrirPerfil}><${Ico} n="lapis"/>Alterar altura ou meta</button>
    </div>

    <div class="placa">
      <h2>Histórico de pesagens<small>toque em um registro para corrigir ou apagar</small></h2>
      <ul class="pesagem-lista">
        ${reversa.slice(0, 30).map((p, idx) => {
          const ant = reversa[idx + 1];
          const dif = ant ? Math.round((p.kg - ant.kg) * 10) / 10 : null;
          return html`<li key=${p.id}><button type="button" class="pesagem-btn" onClick=${() => abreFolha(RegistraPeso, { pesagem: p })}>
            <span class="txt"><b>${L.dataLonga(p.dia)}</b>${p.obs && html`<small>${p.obs}</small>`}</span>
            <span style="display:flex;align-items:center;gap:8px">
              ${dif != null && dif !== 0 && html`<span class=${'delta-pill ' + (dif < 0 ? 'menos' : 'mais')}>${sinal(dif)} kg</span>`}
              <span class="pesagem-val">${L.mostra(p.kg, 1)} kg</span>
            </span>
          </button></li>`;
        })}
      </ul>
    </div>
  </section>`;
}

function ComecoPeso({ alturaInicial, pesoInicial, metaInicial }) {
  const [altura, poeAltura] = useState(alturaInicial ?? 172);
  const [kg, poeKg] = useState(pesoInicial ?? 75);
  const [metaKg, poeMeta] = useState(metaInicial ?? null);
  const valorImc = L.imc(kg, altura);
  const cls = L.classificaImc(valorImc);
  const faixa = L.faixaSaudavelKg(altura);

  const salva = ev => {
    ev.preventDefault();
    if (!(altura >= 50 && altura <= 260) || !(kg >= 20 && kg <= 400)) return;
    somUi('salva');
    A.ajustaCorpo({ alturaCm: altura, metaKg: metaKg || null });
    if (!pesoInicial || Math.abs(kg - pesoInicial) >= 0.05 || !E.pesagens.length) {
      A.registraPesagem({ dia: E.hoje, kg, obs: '' });
    }
  };

  return html`<section class="tela-peso">
    <div class="placa">
      <div class="imc-heroi">
        <${ManometroImc} valor=${valorImc} rotulo=${cls?.rotulo ?? ''}/>
        <div class="imc-heroi-txt">
          ${cls && html`<span class=${'selo-estado st-' + cls.estado}>${cls.rotulo}</span>`}
          <h1>Acompanhe seu peso</h1>
          <p class="nota">${cls ? `${cls.detalhe}.` : 'Informe sua altura e peso para calcular o IMC.'}</p>
        </div>
      </div>
      ${faixa && html`<p class="nota" style="margin-top:10px">Faixa saudável para ${L.mostra(altura / 100, 2)} m: <b>${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg</b>.</p>`}
    </div>

    <form class="placa form" onSubmit=${salva}>
      <div class="campo"><span>Sua altura</span><${Passo} rotulo="altura em centímetros" un="cm" min=${100} max=${240} passo=${1} valor=${altura} aoMudar=${v => poeAltura(v ?? 170)}/></div>
      <div class="campo"><span>Peso atual</span><${Passo} rotulo="peso atual em quilos" un="kg" min=${25} max=${350} passo=${0.5} valor=${kg} aoMudar=${v => poeKg(v ?? 70)}/></div>
      <div class="campo"><span>Meta de peso (opcional)</span><${Passo} rotulo="meta de peso em quilos" un="kg" min=${0} max=${350} passo=${0.5} valor=${metaKg} vazio="sem meta" aoMudar=${v => poeMeta(v && v >= 20 ? v : null)}/></div>
      <button type="submit" class="bt gas grande"><${Ico} n="ok"/>Salvar e acompanhar</button>
    </form>
  </section>`;
}

export function RegistraPeso({ pesagem = null, kgInicial = 70, obsInicial = '' }) {
  const [kg, poeKg] = useState(pesagem?.kg ?? kgInicial ?? 70);
  const [dia, poeDia] = useState(pesagem?.dia ?? E.hoje);
  const [obs, poeObs] = useState(pesagem?.obs ?? obsInicial);
  const valorImc = L.imc(kg, E.corpo.alturaCm);
  const cls = L.classificaImc(valorImc);

  const salva = ev => {
    ev.preventDefault();
    if (!(kg >= 20 && kg <= 400)) return;
    somUi('salva');
    if (pesagem) A.editaPesagem(pesagem.id, { dia, kg, obs });
    else A.registraPesagem({ dia, kg, obs });
    fechaFolha(true);
  };

  return html`<${Folha} titulo=${pesagem ? 'Editar pesagem' : 'Registrar peso'}>
    <form class="form" onSubmit=${salva}>
      <div class="campo"><span>Peso</span><${Passo} rotulo="peso em quilos" un="kg" min=${20} max=${400} passo=${0.1} valor=${kg} aoMudar=${v => poeKg(v ?? 70)}/></div>
      ${cls && html`<p class=${'selo-estado st-' + cls.estado}>IMC ${L.mostra(valorImc, 1)} · ${cls.rotulo}</p>`}
      <label class="campo"><span>Data</span><input type="date" value=${dia} max=${E.hoje} onInput=${ev => poeDia(ev.target.value || E.hoje)}/></label>
      <label class="campo"><span>Nota (opcional)</span><input value=${obs} maxlength="120" enterkeyhint="done" autocomplete="off" placeholder="Ex.: em jejum, após treino" onInput=${ev => poeObs(ev.target.value)}/></label>
      <button type="submit" class="bt gas grande"><${Ico} n="ok"/>${pesagem ? 'Salvar alteração' : 'Salvar peso'}</button>
      ${pesagem && html`<button type="button" class="bt perigo" onClick=${() => { somUi('apaga'); fechaFolha(); A.apagaPesagem(pesagem); }}><${Ico} n="lixo"/>Apagar pesagem</button>`}
    </form>
  </${Folha}>`;
}

function EditaPerfilCorpo() {
  const [altura, poeAltura] = useState(E.corpo.alturaCm ?? 172);
  const [metaKg, poeMeta] = useState(E.corpo.metaKg ?? null);
  const faixa = L.faixaSaudavelKg(altura);
  const salva = ev => {
    ev.preventDefault();
    somUi('salva');
    A.ajustaCorpo({ alturaCm: altura, metaKg: metaKg && metaKg >= 20 ? metaKg : null });
    A.avisa('Altura e meta atualizadas');
    fechaFolha();
  };
  return html`<${Folha} titulo="Altura e meta">
    <form class="form" onSubmit=${salva}>
      <div class="campo"><span>Altura</span><${Passo} rotulo="altura em centímetros" un="cm" min=${100} max=${240} passo=${1} valor=${altura} aoMudar=${v => poeAltura(v ?? 170)}/></div>
      ${faixa && html`<p class="nota">Faixa saudável (IMC 18,5–24,9): <b>${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg</b>.</p>`}
      <div class="campo"><span>Meta de peso (opcional)</span><${Passo} rotulo="meta de peso em quilos" un="kg" min=${0} max=${350} passo=${0.5} valor=${metaKg} vazio="sem meta" aoMudar=${v => poeMeta(v && v >= 20 ? v : null)}/></div>
      <button type="submit" class="bt gas grande"><${Ico} n="ok"/>Salvar</button>
    </form>
  </${Folha}>`;
}
