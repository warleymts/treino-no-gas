// Peso e IMC: acompanhamento privado de peso corporal, faixa saudável OMS, evolução e seletor em roda estilo iPhone.
import { html, useState } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha, voltar } from '../nav.js';
import { Folha, Ico, Chave, SeletorPeso, SeletorAltura, ManometroImc, FolhaSaudePeso } from '../pecas.js';
import { somUi, iphone, android } from '../aparelho.js';
import { Linha } from '../graficos.js';
const { E } = A;

export function Peso() {
  const ordenadas = L.pesagensOrdenadas(E.pesagens);
  const ultima = ordenadas.at(-1) ?? null;
  const alturaCm = E.corpo.alturaCm;
  const metaKg = E.corpo.metaKg;

  if (!alturaCm || !ultima) {
    return html`<${ComecoPeso} alturaInicial=${alturaCm} pesoInicial=${ultima?.kg} metaInicial=${metaKg}/>`;
  }

  const valorImc = L.imc(ultima.kg, alturaCm);
  const cls = L.classificaImc(valorImc);
  const faixa = L.faixaSaudavelKg(alturaCm);
  const dist = L.distanciaFaixaKg(ultima.kg, alturaCm);
  const v7 = L.variacaoPeso(ordenadas, 7, E.hoje);
  const v30 = L.variacaoPeso(ordenadas, 30, E.hoje);
  const pontos = L.evolucaoPeso(ordenadas);
  const distMeta = metaKg ? Math.round((ultima.kg - metaKg) * 10) / 10 : null;

  const abrirRegistro = () => abreFolha(RegistraPeso, { kgInicial: ultima.kg });

  return html`<section class="tela-peso">
    <header class="barra"><button type="button" class="so-ico" aria-label="Voltar" onClick=${() => voltar('hoje')}><${Ico} n="volta"/></button><h1>Peso e IMC</h1><i></i></header>
    <div class="placa peso-topo">
      <div class="imc-heroi">
        <${ManometroImc} valor=${valorImc} rotulo=${cls?.rotulo ?? ''}/>
        <div class="imc-heroi-txt">
          ${cls && html`<span class=${'selo-estado st-' + cls.estado}>${cls.rotulo}</span>`}
          <h2>${L.mostra(ultima.kg, 1)} kg</h2>
          <p class="nota">${cls?.detalhe}</p>
        </div>
      </div>

      <div class="faixa-barra" aria-hidden="true">
        <span class="seg abaixo" title="Abaixo do peso"></span>
        <span class="seg normal" title="Peso saudável"></span>
        <span class="seg sobrepeso" title="Sobrepeso"></span>
        <span class="seg obesidade" title="Obesidade"></span>
      </div>
      <div class="faixa-legenda" aria-hidden="true"><span>15</span><span>18,5</span><span>25</span><span>30</span><span>40</span></div>

      ${dist && faixa && html`<p class="peso-veredito">
        ${dist.direcao === 'dentro'
          ? html`Você está <b>dentro da faixa saudável</b> para ${L.mostra(alturaCm / 100, 2)} m (${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg).`
          : dist.direcao === 'acima'
            ? html`Você está <b>${L.mostra(dist.delta, 1)} kg acima</b> da faixa saudável (${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg para ${L.mostra(alturaCm / 100, 2)} m).`
            : html`Você está <b>${L.mostra(dist.delta, 1)} kg abaixo</b> da faixa saudável (${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg para ${L.mostra(alturaCm / 100, 2)} m).`}
      </p>`}

      ${distMeta != null && html`<p class="nota" style="margin-top:6px">${Math.abs(distMeta) < 0.1
        ? html`Você atingiu sua meta de <b>${L.mostra(metaKg, 1)} kg</b>!`
        : distMeta > 0
          ? html`Faltam <b>${L.mostra(distMeta, 1)} kg</b> para sua meta de ${L.mostra(metaKg, 1)} kg.`
          : html`Você está <b>${L.mostra(-distMeta, 1)} kg abaixo</b> da sua meta de ${L.mostra(metaKg, 1)} kg.`}</p>`}

      <button type="button" class="bt gas grande" style="margin-top:14px" onClick=${abrirRegistro}><${Ico} n="mais"/>Registrar peso</button>
      <button type="button" class="bt linha" style="margin-top:8px" onClick=${() => abreFolha(FolhaSaudePeso, { kg: ultima.kg })}><${Ico} n="coracao"/>${iphone ? 'Sincronizar com Saúde (iPhone)' : android ? 'Sincronizar com Saúde (Android)' : 'Sincronizar com Saúde'}</button>
    </div>

    <div class="numeros">
      <div class="placa"><b>${valorImc != null ? L.mostra(valorImc, 1) : '–'}</b><span>IMC atual</span></div>
      <div class="placa"><b>${v7 ? `${v7.delta > 0 ? '+' : ''}${L.mostra(v7.delta, 1)}` : '–'}</b><span>kg em 7 dias</span></div>
      <div class="placa"><b>${v30 ? `${v30.delta > 0 ? '+' : ''}${L.mostra(v30.delta, 1)}` : '–'}</b><span>kg em 30 dias</span></div>
    </div>

    <div class="placa">
      <h2>Evolução do peso${faixa && html`<small>faixa verde: peso saudável (${L.mostra(faixa.min, 1)}–${L.mostra(faixa.max, 1)} kg)</small>`}</h2>
      <${Linha} pontos=${pontos.slice(-60)} un="kg" nome="peso corporal" faixa=${faixa} meta=${metaKg}/>
    </div>

    <div class="placa">
      <h2>Altura e meta</h2>
      <p>Altura: <b>${L.mostra(alturaCm / 100, 2)} m</b> (${alturaCm} cm)${metaKg ? html` · Meta: <b>${L.mostra(metaKg, 1)} kg</b>` : ''}</p>
      <p class="nota" style="margin-top:6px">Dados 100% privados: seu peso e IMC nunca aparecem no Placar com amigos. O IMC é uma referência geral da OMS e não separa massa muscular de gordura.</p>
      <button type="button" class="bt linha compacto" style="margin-top:10px" onClick=${() => abreFolha(EditaPerfilCorpo)}><${Ico} n="lapis" t=${18}/>Alterar altura ou meta</button>
    </div>

    <div class="placa">
      <h2>Histórico de pesagens<small>toque em um registro para corrigir ou apagar</small></h2>
      <div class="hist-peso">
        ${[...ordenadas].reverse().map((p, idx, arr) => {
          const ant = arr[idx + 1];
          const diff = ant ? Math.round((p.kg - ant.kg) * 10) / 10 : null;
          return html`<button key=${p.id} type="button" onClick=${() => abreFolha(RegistraPeso, { pesagem: p })}>
            <span class="txt"><b>${L.dataLonga(p.dia)}</b>${p.obs && html`<small>${p.obs}</small>`}</span>
            <span class="val">
              ${diff != null && diff !== 0 && html`<em class=${diff < 0 ? 'caiu' : 'subiu'}>${diff > 0 ? '+' : ''}${L.mostra(diff, 1)} kg</em>`}
              <b>${L.mostra(p.kg, 1)} kg</b>
            </span>
          </button>`;
        })}
      </div>
    </div>
  </section>`;
}

function ComecoPeso({ alturaInicial, pesoInicial, metaInicial }) {
  const [altura, poeAltura] = useState(alturaInicial ?? 172);
  const [kg, poeKg] = useState(pesoInicial ?? 75);
  const [querMeta, poeQuerMeta] = useState(Boolean(metaInicial));
  const [metaKg, poeMeta] = useState(metaInicial ?? 72);
  const valorImc = L.imc(kg, altura);
  const cls = L.classificaImc(valorImc);
  const faixa = L.faixaSaudavelKg(altura);

  const salva = ev => {
    ev.preventDefault();
    if (!(altura >= 50 && altura <= 260) || !(kg >= 20 && kg <= 400)) return;
    somUi('salva');
    A.ajustaCorpo({ alturaCm: altura, metaKg: querMeta ? metaKg : null });
    if (!pesoInicial || Math.abs(kg - pesoInicial) >= 0.05 || !E.pesagens.length) {
      A.registraPesagem({ dia: E.hoje, kg, obs: '' });
    }
  };

  return html`<section class="tela-peso">
    <header class="barra"><button type="button" class="so-ico" aria-label="Voltar" onClick=${() => voltar('hoje')}><${Ico} n="volta"/></button><h1>Peso e IMC</h1><i></i></header>
    <div class="placa">
      <div class="imc-heroi">
        <${ManometroImc} valor=${valorImc} rotulo=${cls?.rotulo ?? ''}/>
        <div class="imc-heroi-txt">
          ${cls && html`<span class=${'selo-estado st-' + cls.estado}>${cls.rotulo}</span>`}
          <h2>Acompanhe seu peso</h2>
          <p class="nota">${cls ? `${cls.detalhe}.` : 'Arraste as rodas abaixo para definir altura e peso.'}</p>
        </div>
      </div>
      ${faixa && html`<p class="nota" style="margin-top:10px">Faixa saudável para ${L.mostra(altura / 100, 2)} m: <b>${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg</b>. Só você vê estes dados.</p>`}
    </div>

    <form class="placa form" onSubmit=${salva}>
      <${SeletorAltura} rotulo="Sua altura" valor=${altura} aoMudar=${poeAltura}/>
      <${SeletorPeso} rotulo="Peso atual" valor=${kg} aoMudar=${poeKg}/>
      <${Chave} rotulo="Definir meta de peso" nota="Opcional — aparece como linha guia no gráfico" ligado=${querMeta} aoMudar=${poeQuerMeta}/>
      ${querMeta && html`<${SeletorPeso} rotulo="Meta de peso" valor=${metaKg} aoMudar=${poeMeta}/>`}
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
      <${SeletorPeso} rotulo="Peso" valor=${kg} aoMudar=${poeKg}/>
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
  const [querMeta, poeQuerMeta] = useState(Boolean(E.corpo.metaKg));
  const [metaKg, poeMeta] = useState(E.corpo.metaKg ?? 72);
  const faixa = L.faixaSaudavelKg(altura);
  const salva = ev => {
    ev.preventDefault();
    somUi('salva');
    A.ajustaCorpo({ alturaCm: altura, metaKg: querMeta ? metaKg : null });
    A.avisa('Altura e meta atualizadas');
    fechaFolha();
  };
  return html`<${Folha} titulo="Altura e meta" alta>
    <form class="form" onSubmit=${salva}>
      <${SeletorAltura} rotulo="Altura" valor=${altura} aoMudar=${poeAltura}/>
      ${faixa && html`<p class="nota">Faixa saudável (IMC 18,5–24,9): <b>${L.mostra(faixa.min, 1)} a ${L.mostra(faixa.max, 1)} kg</b>.</p>`}
      <${Chave} rotulo="Definir meta de peso" ligado=${querMeta} aoMudar=${poeQuerMeta}/>
      ${querMeta && html`<${SeletorPeso} rotulo="Meta de peso" valor=${metaKg} aoMudar=${poeMeta}/>`}
      <button type="submit" class="bt gas grande"><${Ico} n="ok"/>Salvar</button>
    </form>
  </${Folha}>`;
}
