// Hoje: check-in abre o registro, o gás desce pelo cano e a ficha do dia aparece.
import { html, useState, useEffect } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, fechaFolha, vai } from '../nav.js';
import { destravaSom, toque, somUi, iphone, android, instalado, convite, instala } from '../aparelho.js';
import { Folha, Ico, Mini, Foto, Registro, Boca, Chama, Manometro, BotaoGoogle, FolhaSaudeTreino, linkDoApp, copiaTexto, confirma } from '../pecas.js';
import { Escolher } from './escolher.js';
import { MODELOS } from '../dados/modelos.js';
const { E } = A;

/* pedaço do cano que passa pela calha da esquerda */
const Cano = ({ cheio, atraso = 0, children, classe = '' }) => html`<div class=${'calha ' + classe} aria-hidden=${children ? undefined : true}><span class=${'cano ' + (cheio ? 'cheio' : '')}><i style=${atraso ? `transition-delay:${atraso}ms` : ''}></i></span>${children}</div>`;

let dispensouGoogle = false;

export function Hoje() {
  const s = A.sessaoDeHoje();
  if (s) return s.fim == null ? html`<${Andamento} s=${s}/>` : html`<${Pago} s=${s}/>`;
  return A.diasComFicha() ? html`<${Trancado}/>` : html`<${Comeco}/>`;
}
const Ponteiro = () => A.meta() > 0 && html`<a href="#painel" class="ponteiro" aria-label="Ver painel"><${Manometro} n=${L.treinosNaSemana(E.sessoes, E.hoje)} meta=${A.meta()}/><small>na semana</small></a>`;

const Saudacao = () => {
  const nome = A.nomePerfil();
  return nome ? html`<p class="saudacao"><${Chama} t=${16}/><span>${L.saudacao(nome)}</span></p>` : null;
};

/** Card compacto no Hoje para entrar com Google sem bloquear o uso imediato */
function ConviteGoogle() {
  const [oculto, ocultar] = useState(dispensouGoogle);
  if (!E.nuvem.ativo || E.conta || oculto) return null;
  return html`
    <${Cano}/>
    <div class="placa faixa-google">
      <div class="faixa-google-topo">
        <span class="txt"><b>Entre com Google</b><small>Personalize nome e foto, dispute no Placar com amigos e salve tudo na nuvem.</small></span>
        <button type="button" class="so-ico" aria-label="Dispensar convite" onClick=${() => { dispensouGoogle = true; ocultar(true); }}><${Ico} n="x" t=${18}/></button>
      </div>
      <${BotaoGoogle} classe="bt linha compacto"/>
    </div>`;
}

/** Resumo discreto do Placar semanal no Hoje (só quando há amigos na lista) */
function ResumoPlacar({ cheio }) {
  if (!E.conta || !E.amigos.length) return null;
  const rank = L.rankingSemanal(A.perfisDoPlacar(), E.hoje);
  const pos = rank.findIndex(p => p.souEu) + 1;
  const eu = rank[pos - 1];
  const lider = rank[0];
  if (!eu) return null;
  const detalhe = pos === 1 && eu.semanaDias > 0
    ? 'Você lidera o placar desta semana!'
    : lider && lider.semanaDias > eu.semanaDias
      ? `Falta ${lider.semanaDias - eu.semanaDias} ${lider.semanaDias - eu.semanaDias === 1 ? 'treino' : 'treinos'} para alcançar o topo`
      : 'Veja quem treinou nesta semana';
  return html`
    <${Cano} cheio=${cheio}/>
    <a class="placa faixa-peso" href="#placar">
      <${Ico} n="trofeu" t=${24}/>
      <span class="txt"><b>Placar: ${pos}º de ${rank.length} nesta semana</b><small>${detalhe}</small></span>
      <${Ico} n="segue" t=${20}/>
    </a>`;
}

/* ---------- antes do check-in ---------- */
function Trancado() {
  const hojeI = L.diaDaSemana(E.hoje), [abrindo, abre] = useState(null);
  const dia = abrindo ?? hojeI, d = E.plano.dias[dia], tem = d.itens.length > 0;
  const checkin = i => {
    if (abrindo !== null) return;
    destravaSom(); toque(); somUi('checkin'); abre(i);
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => A.fazCheckin(i), quieto ? 0 : Math.min(1100, 640 + E.plano.dias[i].itens.length * 35));
  };
  const outro = async () => { const i = await abreFolha(OutroDia, { hoje: hojeI }); if (i === 'livre') { destravaSom(); toque(); somUi('checkin'); A.fazCheckin(null); } else if (i != null) checkin(i); };
  if (!tem) return html`<${Descanso} hojeI=${hojeI} outro=${outro}/>`;
  const n = d.itens.length;
  const lemb = { ...E.notifs.lembrete, dias: A.diasLembreteEfetivos() };
  const mostraLembrete = L.lembretePendenteHoje(lemb, E.sessoes, E.hoje);
  return html`<section class="gas-grade">
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><${Saudacao}/>${mostraLembrete && html`<p class="lembrete-chip"><${Ico} n="sino" t=${14}/><span>Lembrete das ${lemb.hora} · hora de abrir o gás!</span></p>`}<p class="quando">${L.dataLonga(E.hoje)}</p><h1>${L.nomeDoDia(d, E.meus)}</h1><p>${n} ${n > 1 ? 'exercícios' : 'exercício'}, uns ${L.estimativa(d.itens, E.meus)} min</p></div><${Ponteiro}/></div>
    <${Cano} cheio=${abrindo !== null} classe="com-registro" atraso=${280}><${Registro} aberto=${abrindo !== null}/></${Cano}>
    <div class="placa acao"><button type="button" class="bt gas grande" disabled=${abrindo !== null} onClick=${() => checkin(hojeI)}>${abrindo !== null ? 'Abrindo o gás' : 'Fazer check-in'}</button></div>
    <${Cano} cheio=${abrindo !== null} atraso=${430}/>
    <div class=${'parede tres trancada ' + (abrindo !== null ? 'abrindo' : '')}>${d.itens.map((it, i) => html`<div key=${it.k} class="azulejo" style=${`--i:${i}`}><${Mini} id=${it.ex}/><span class="nome">${A.ex(it.ex).nome}</span></div>`)}</div>
    <${ResumoPlacar} cheio=${abrindo !== null}/>
    <${ConviteGoogle}/>
    <${Cano} cheio=${abrindo !== null} atraso=${560} classe="fim"/>
    <div class="placa"><p class="tranca"><${Ico} n="cadeado" t=${20}/>O check-in libera a ficha.</p><button type="button" class="bt linha" onClick=${outro}>Treinar outro dia</button></div>
  </section>`;
}
function Descanso({ hojeI, outro }) {
  const prox = [1, 2, 3, 4, 5, 6, 7].map(k => (hojeI + k) % 7).find(i => E.plano.dias[i].itens.length), d = E.plano.dias[prox], quando = (prox - hojeI + 7) % 7;
  return html`<section class="gas-grade">
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><${Saudacao}/><p class="quando">${L.dataLonga(E.hoje)}</p><h1>Hoje é descanso</h1><p>Próximo: ${quando === 1 ? 'amanhã' : L.DIAS[prox].toLowerCase()}, ${L.nomeDoDia(d, E.meus)}.</p></div><${Ponteiro}/></div>
    <${Cano} classe="com-registro"><${Registro}/></${Cano}>
    <div class="placa acao"><button type="button" class="bt gas grande" onClick=${outro}>Treinar mesmo assim</button></div>
    <${ResumoPlacar}/>
    <${ConviteGoogle}/>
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
  const poe = async () => { const ids = await abreFolha(Escolher, { titulo: 'Pôr no treino de hoje', jaTem: s.itens.map(i => i.ex) }); if (ids) { somUi('salva'); A.poeNoTreino(s, ids); } };
  const fecha = async () => { if (prox < 0 || !feitas || await confirma({ titulo: 'Concluir agora?', texto: `Ainda ${s.itens.length - prontos > 1 ? `faltam ${s.itens.length - prontos} exercícios` : 'falta 1 exercício'}. O que você já fez fica guardado.`, sim: 'Concluir treino' })) { somUi('conclui'); A.conclui(s); } };
  return html`<section class=${`gas-grade andamento ${Date.now() - s.inicio < 2500 ? 'recem' : ''}`}>
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><${Saudacao}/><p class="quando">Check-in às ${L.hora(s.inicio)}${Date.now() - s.inicio > 6e4 ? `, há ${L.duracao((Date.now() - s.inicio) / 6e4)}` : ''}</p><h1>${s.nome}</h1><p>${s.itens.length ? `${prontos} de ${s.itens.length} ${s.itens.length > 1 ? 'feitos' : 'feito'}` : 'Escolha os exercícios de hoje'}</p></div><${Ponteiro}/></div>
    <${Cano} cheio classe="com-registro"><${Registro} aberto/></${Cano}>
    <div class="placa acao">${s.itens.length ? html`<button type="button" class="bt gas grande" onClick=${() => { destravaSom(); if (prox < 0) { somUi('conclui'); A.conclui(s); } else vai('treino-' + (prox + 1)); }}>${prox < 0 ? 'Concluir treino' : feitas ? 'Continuar' : 'Começar'}</button>` : html`<button type="button" class="bt gas grande" onClick=${poe}>Escolher exercícios</button>`}</div>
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
      ${!feitas && html`<button type="button" class="bt texto" onClick=${() => { somUi('apaga'); A.apagaSessao(s, 'Check-in desfeito'); }}>Desfazer check-in</button>`}
    </div>
  </section>`;
}

/* ---------- cartão compartilhável "Tá pago!" ---------- */
function desenhaLogoNoGas(ctx, x, y, tam, r = tam * .2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(tam, 0, tam, tam, r);
  ctx.arcTo(tam, tam, 0, tam, r);
  ctx.arcTo(0, tam, 0, 0, r);
  ctx.arcTo(0, 0, tam, 0, r);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  const s = tam / 512;
  ctx.scale(s, s);
  ctx.fillStyle = '#ffc61a';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#1740b0';
  ctx.fill(new Path2D('M0 0h118a118 118 0 0 1-118 118zM512 0v118A118 118 0 0 1 394 0zM512 512H394a118 118 0 0 1 118-118zM0 512V394a118 118 0 0 1 118 118z'));
  ctx.fill(new Path2D('M256 66c22 92 146 146 146 276a146 146 0 0 1-292 0c0-60 27-102 60-138 6 36 21 57 42 69-3-72 9-141 44-207z'));
  ctx.fillStyle = '#ffffff';
  ctx.fill(new Path2D('M256 290c14 42 60 62 60 110a60 60 0 0 1-120 0c0-48 46-68 60-110z'));
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = Math.max(2, tam * .025);
  ctx.stroke();
  ctx.restore();
}

export function desenhaCartaoPago({ s, rec, vol, seq, m, sem, appUrl = linkDoApp() }) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  // Fundo cobalto com grade de azulejo
  ctx.fillStyle = '#101c4f'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // Cano de gás amarelo à esquerda
  ctx.fillStyle = '#ffc61a'; ctx.fillRect(72, 0, 26, H);
  ctx.strokeStyle = '#d5e0ff'; ctx.lineWidth = 4; ctx.strokeRect(72, -4, 26, H + 8);
  // Logo oficial No Gás no topo direito
  desenhaLogoNoGas(ctx, 862, 118, 140, 28);
  // Cabeçalho
  ctx.fillStyle = '#a5b4e0'; ctx.font = '600 34px Gabarito, system-ui, sans-serif';
  ctx.fillText(L.dataLonga(s.dia).toUpperCase(), 146, 168);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 110px Gabarito, system-ui, sans-serif';
  ctx.fillText('Tá pago!', 146, 286);
  ctx.fillStyle = '#ffc61a'; ctx.font = '700 44px Gabarito, system-ui, sans-serif';
  const durTxt = !s.manual && s.fim && s.fim > s.inicio ? L.duracao((s.fim - s.inicio) / 6e4) : '';
  const sub = `${s.nome}${durTxt ? ` · ${durTxt}` : ''}`;
  ctx.fillText(sub.slice(0, 32), 146, 362);
  // Blocos de métricas (estilo placa)
  const feitos = s.itens.filter(i => i.series.length);
  const cards = [
    ['EXERCÍCIOS', String(feitos.length)],
    ['SÉRIES', String(L.seriesFeitas(s))],
    ['VOLUME', vol > 0 ? `${L.mostra(Math.round(vol), 0)} kg` : 'Livre'],
  ];
  cards.forEach(([label, val], idx) => {
    const cx = 146 + idx * 292, cy = 434;
    ctx.fillStyle = '#1b2c70'; ctx.fillRect(cx, cy, 272, 206);
    ctx.strokeStyle = '#45579c'; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, 272, 206);
    ctx.fillStyle = '#a5b4e0'; ctx.font = '700 24px Gabarito, system-ui, sans-serif';
    ctx.fillText(label, cx + 26, cy + 56);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 54px Gabarito, system-ui, sans-serif';
    ctx.fillText(val, cx + 26, cy + 146);
  });
  // Lista dos exercícios principais
  let y = 710;
  ctx.fillStyle = '#a5b4e0'; ctx.font = '700 28px Gabarito, system-ui, sans-serif';
  ctx.fillText('DESTAQUES DO TREINO', 146, y); y += 52;
  for (const it of feitos.slice(0, 5)) {
    const e = A.ex(it.ex);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 34px Gabarito, system-ui, sans-serif';
    ctx.fillText(e.nome.slice(0, 36), 146, y);
    ctx.fillStyle = '#9db9ff'; ctx.font = '600 28px Gabarito, system-ui, sans-serif';
    ctx.fillText(L.resumoSeries(it.series, e).slice(0, 48), 146, y + 36);
    y += 84;
  }
  // Rodapé com logo, meta e endereço do app
  ctx.strokeStyle = 'rgba(157,185,255,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(146, 1172); ctx.lineTo(1002, 1172); ctx.stroke();
  desenhaLogoNoGas(ctx, 146, 1206, 86, 18);
  ctx.fillStyle = '#ffc61a'; ctx.font = '700 30px Gabarito, system-ui, sans-serif';
  const linhaMeta = m > 0 ? `${sem}/${m} na semana${seq > 1 ? ` · ${seq} semanas seguidas` : ''}` : 'Treino registrado';
  ctx.fillText((rec.length ? `${linhaMeta} · ${rec.length} ${rec.length > 1 ? 'recordes' : 'recorde'}!` : linhaMeta).slice(0, 46), 254, 1242);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 36px Gabarito, system-ui, sans-serif';
  const nomeAssin = A.nomePerfil();
  const assinatura = nomeAssin ? `No Gás · ${nomeAssin.split(/\s+/)[0]}` : 'No Gás';
  ctx.fillText(assinatura, 254, 1286);
  const host = appUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (host) {
    ctx.fillStyle = '#9db9ff'; ctx.font = '600 22px Gabarito, system-ui, sans-serif';
    ctx.fillText(host.slice(0, 48), 254, 1318);
  }
  return c;
}

async function compartilhaPago({ s, rec, vol, seq, m, sem }) {
  somUi('salva');
  const appUrl = linkDoApp();
  const duracaoTxt = !s.manual && s.fim && s.fim > s.inicio ? L.duracao((s.fim - s.inicio) / 6e4) : '';
  const msg = L.mensagemPago({
    nome: s.nome, duracaoTxt, series: L.seriesFeitas(s), vol, sem, meta: m, seq, rec: rec.length,
  }, appUrl);
  const c = desenhaCartaoPago({ s, rec, vol, seq, m, sem, appUrl });
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
  if (!blob) return;
  const arq = new File([blob], `no-gas-${s.dia}.png`, { type: 'image/png' });
  const completo = { files: [arq], title: msg.titulo, text: msg.texto };
  if (navigator.canShare?.(completo)) {
    try { await navigator.share(completo); return; } catch (e) { if (e.name === 'AbortError') return; }
  } else if (navigator.canShare?.({ files: [arq] })) {
    await copiaTexto(msg.texto);
    try {
      await navigator.share({ files: [arq], title: msg.titulo });
      A.avisa('Texto com o link do app copiado para colar junto!');
      return;
    } catch (e) { if (e.name === 'AbortError') return; }
  }
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = arq.name; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 3e4);
  const copiou = await copiaTexto(msg.texto);
  A.avisa(copiou ? 'Cartão salvo e texto com o link copiado!' : 'Cartão "Tá pago!" salvo nos downloads');
}

/* ---------- depois ---------- */
function Pago({ s }) {
  const rec = L.recordes(s, E.sessoes, E.meus), vol = L.volume(s), feitos = s.itens.filter(i => i.series.length), seq = L.sequencia(E.sessoes, A.meta(), E.hoje), m = A.meta(), sem = L.treinosNaSemana(E.sessoes, E.hoje);
  return html`<section class="gas-grade pago">
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><${Saudacao}/><p class="quando">${L.dataLonga(s.dia)}</p><h1>Tá pago!</h1><p>${s.nome}${s.manual || !feitos.length ? '' : ` em ${L.duracao((s.fim - s.inicio) / 6e4)}`}.</p></div><${Ponteiro}/></div>
    <${Cano} cheio/>
    <div class="placa saldo">
      ${m > 0 && html`<p><${Chama} t=${22}/>${sem >= m ? html`Meta da semana batida${seq > 1 ? `, ${seq} semanas seguidas` : ''}.` : html`${m - sem > 1 ? `Faltam ${m - sem} treinos` : 'Falta 1 treino'} para a meta da semana.`}</p>`}
      ${rec.map(id => {
        const e = A.ex(id);
        const series = s.itens.filter(i => i.ex === id).flatMap(i => i.series);
        const comCarga = series.some(x => x.kg > 0);
        return html`<p key=${id}><b class="selo">Recorde</b>${e.nome}: ${L.mostra(L.medida(series, e))} ${L.unidade(e, comCarga)}</p>`;
      })}
      ${vol > 0 && html`<p class="nota">${L.seriesFeitas(s)} séries, ${L.mostra(Math.round(vol), 0)} kg levantados no total.</p>`}
      <button type="button" class="bt gas" onClick=${() => compartilhaPago({ s, rec, vol, seq, m, sem })}><${Ico} n="compartilhar"/>Compartilhar “Tá pago!”</button>
      <button type="button" class="bt linha" onClick=${() => abreFolha(FolhaSaudeTreino, { s })}><${Ico} n="coracao"/>${iphone ? 'Salvar no Fitness (iPhone)' : android ? 'Salvar no Saúde (Android)' : 'Salvar no Saúde / Fitness'}</button>
      ${L.pedeCopia(E.sessoes, E.ajustes.copia) && html`<a class="bt linha" href="#ajustes"><${Ico} n="sobe"/>Guardar cópia dos treinos</a>`}
    </div>
    ${feitos.map(it => { const e = A.ex(it.ex); return html`<${Cano} key=${'c' + it.k} cheio><${Boca} acesa=${L.completo(it)} parte=${it.series.length / it.alvo.series}/></${Cano}>
      <a key=${it.k} class="placa exercicio feito" href=${'#maquina-' + it.ex}><${Mini} id=${it.ex}/><span class="txt"><b>${e.nome}</b><small class="hoje-fez">${L.resumoSeries(it.series, e)}</small></span></a>`; })}
    <${ResumoPlacar} cheio/>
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
  const mostraDicaIphone = iphone && !instalado();
  return html`<section class="gas-grade comeco">
    <${Cano} cheio classe="cabeca"/>
    <div class="placa titulo"><div><${Saudacao}/><p class="quando">${L.dataLonga(E.hoje)}</p><h1>Monte sua ficha</h1>
      <p>Escolha os exercícios de cada dia. No dia do treino, o check-in abre o gás e libera a ficha.</p></div></div>
    <${Cano} classe="com-registro"><${Registro}/></${Cano}>
    <div class="placa acao"><a class="bt gas grande" href="#ficha">Montar do zero</a></div>
    <${ConviteGoogle}/>
    <${ResumoPlacar}/>
    ${mostraDicaIphone && html`<${Cano}/><div class="placa"><h2>Instalar no iPhone</h2><p class="nota" style="margin-bottom:10px">Adicione à Tela de Início para abrir como app. Entrando com Google, seus dados sincronizam entre o Safari e o app.</p><${InstalaIphone}/></div>`}
    <${Cano}/>
    <div class="placa"><h2>Ou comece por um modelo</h2><p class="nota">Depois você troca o que quiser. Vale mostrar para quem te orienta na academia.</p></div>
    ${MODELOS.map(m => html`<${Cano} key=${'c' + m.id}/><button key=${m.id} type="button" class="placa modelo" onClick=${() => { vai('ficha-' + A.usaModelo(m)); }}><b class="vezes">${m.dias}×</b><span class="txt"><b>${m.nome}</b><small>${m.resumo}</small></span><${Ico} n="segue"/></button>`)}
    ${convite && html`<${Cano}/><div class="placa"><button type="button" class="bt linha" onClick=${instala}><${Ico} n="instala"/>Instalar no celular</button></div>`}
    <${Cano} classe="fim"/><div class="placa vazia"></div>
  </section>`;
}
