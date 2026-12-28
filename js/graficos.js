// Gráficos do painel e do peso: eixo único, leitura por toque/teclado, faixa saudável opcional e tabela equivalente.
import { html, useState, useEffect, useRef } from './vendor/preact-htm.js';
import { dataCurta, mostra } from './logica.js';

function useLargura() {
  const r = useRef(), [w, poe] = useState(340);
  useEffect(() => { const o = new ResizeObserver(([e]) => poe(Math.max(240, Math.round(e.contentRect.width)))); o.observe(r.current); return () => o.disconnect(); }, []);
  return [r, w];
}
const Tabela = ({ cab, linhas }) => html`<details class="tabela"><summary>Ver em tabela</summary><table><thead><tr>${cab.map(c => html`<th key=${c} scope="col">${c}</th>`)}</tr></thead><tbody>${linhas.map((l, i) => html`<tr key=${i}>${l.map((c, k) => html`<td key=${k}>${c}</td>`)}</tr>`)}</tbody></table></details>`;
const treinos = n => `${n} ${n === 1 ? 'treino' : 'treinos'}`;

export function Colunas({ dados, meta }) {
  const [r, w] = useLargura(), [sel, poe] = useState(null), H = 150, E = 20, B = 22, T = 18, topo = Math.max(meta || 0, 4, ...dados.map(d => d.n)), passo = (w - E) / dados.length, l = Math.min(24, passo * .66);
  const y = v => T + (H - T - B) * (1 - v / topo), d = sel == null ? null : dados[sel], marcas = topo > 5 ? [0, Math.round(topo / 2), topo] : [0, topo];
  const tecla = ev => {
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); poe(s => Math.max(0, (s ?? dados.length) - 1)); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); poe(s => Math.min(dados.length - 1, (s ?? -1) + 1)); }
  };
  return html`<div ref=${r} class="grafico"><p class="leitura" aria-live="polite">${d ? html`<b>${treinos(d.n)}</b> na semana de ${dataCurta(d.semana)}` : 'Toque em uma semana para ver'}</p>
    <svg width=${w} height=${H} viewBox=${`0 0 ${w} ${H}`} role="img" tabindex="0" onKeydown=${tecla} aria-label=${`Treinos por semana, últimas ${dados.length} semanas. Use as setas para navegar`}>
      ${marcas.map(v => html`<g key=${v}><path class="grade" d=${`M${E} ${y(v)}H${w}`}/><text class="tique" x=${E - 6} y=${y(v) + 4} text-anchor="end">${v}</text></g>`)}
      ${dados.map((d, i) => { const x = E + passo * i + (passo - l) / 2, a = y(0) - y(d.n), rr = Math.min(4, a); return html`<g key=${d.semana}>
        ${d.n > 0 && html`<path class=${`coluna ${sel != null && sel !== i ? 'outra' : ''}`} d=${`M${x} ${y(0)}V${y(d.n) + rr}q0 ${-rr} ${rr} ${-rr}H${x + l - rr}q${rr} 0 ${rr} ${rr}V${y(0)}Z`}/>`}
        ${(dados.length - 1 - i) % 3 === 0 && html`<text class="tique" x=${x + l / 2} y=${H - 6} text-anchor="middle">${i === dados.length - 1 ? 'agora' : dataCurta(d.semana)}</text>`}
        <rect x=${E + passo * i} y="0" width=${passo} height=${H} fill="transparent" onPointerenter=${ev => ev.pointerType === 'mouse' && poe(i)} onPointerleave=${ev => ev.pointerType === 'mouse' && poe(null)} onClick=${() => poe(i)}/></g>`; })}
      ${meta > 0 && html`<g class="meta"><path d=${`M${E} ${y(meta)}H${w}`}/><text x=${E + 4} y=${y(meta) - 5}>meta ${meta}</text></g>`}
    </svg><${Tabela} cab=${['Semana de', 'Treinos']} linhas=${dados.map(d => [dataCurta(d.semana), d.n])}/></div>`;
}

export function Linha({ pontos, un, nome, meta = null, faixa = null }) {
  const [r, w] = useLargura(), [sel, poe] = useState(null), H = 176, E = 42, D = 14, B = 22, T = 16, vs = pontos.map(p => p.v);
  const extras = [...vs, ...(meta != null ? [meta] : []), ...(faixa ? [faixa.min, faixa.max] : [])];
  let min = Math.min(...extras), max = Math.max(...extras);
  const folga = Math.max((max - min) * .2, max * .04, 1);
  min = Math.max(0, min - folga); max += folga;
  const x = i => pontos.length === 1 ? (E + w - D) / 2 : E + (w - E - D) * i / (pontos.length - 1), y = v => T + (H - T - B) * (1 - (v - min) / (max - min));
  const k = Math.min(sel ?? pontos.length - 1, pontos.length - 1), p = pontos[k];
  const perto = ev => { const b = ev.currentTarget.getBoundingClientRect(), px = ev.clientX - b.left; poe(pontos.reduce((m, _, i) => Math.abs(x(i) - px) < Math.abs(x(m) - px) ? i : m, 0)); };
  const tecla = ev => {
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); poe(Math.max(0, k - 1)); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); poe(Math.min(pontos.length - 1, k + 1)); }
  };
  const marcas = [Math.min(...vs), Math.max(...vs)].filter((v, i, a) => a.indexOf(v) === i), cada = Math.ceil(pontos.length / 4);
  return html`<div ref=${r} class="grafico"><p class="leitura" aria-live="polite"><b>${mostra(p.v, 1)} ${un}</b> em ${dataCurta(p.dia)}</p>
    <svg width=${w} height=${H} viewBox=${`0 0 ${w} ${H}`} role="img" tabindex="0" onKeydown=${tecla} aria-label=${`Evolução de ${nome}, de ${mostra(vs[0], 1)} a ${mostra(vs.at(-1), 1)} ${un}. Use as setas para navegar`} onPointerdown=${perto} onPointermove=${ev => (ev.pointerType === 'mouse' || ev.buttons) && perto(ev)}>
      ${faixa && html`<rect class="faixa-saudavel" x=${E} y=${y(faixa.max)} width=${w - E} height=${Math.max(2, y(faixa.min) - y(faixa.max))}/>`}
      ${marcas.map(v => html`<g key=${v}><path class="grade" d=${`M${E} ${y(v)}H${w}`}/><text class="tique" x=${E - 6} y=${y(v) + 4} text-anchor="end">${mostra(v, 1)}</text></g>`)}
      ${meta != null && html`<g class="meta"><path d=${`M${E} ${y(meta)}H${w}`}/><text x=${E + 4} y=${Math.max(T + 10, y(meta) - 5)}>meta ${mostra(meta, 1)} ${un}</text></g>`}
      ${pontos.map((q, i) => (pontos.length - 1 - i) % cada === 0 && html`<text key=${i} class="tique" x=${x(i)} y=${H - 6} text-anchor=${i === pontos.length - 1 && pontos.length > 1 ? 'end' : 'middle'}>${dataCurta(q.dia)}</text>`)}
      <path class="mira" d=${`M${x(k)} ${T}V${H - B}`}/><path class="linha" d=${'M' + pontos.map((q, i) => `${x(i).toFixed(1)} ${y(q.v).toFixed(1)}`).join('L')}/>
      ${pontos.length <= 24 && pontos.map((q, i) => html`<circle key=${i} class="ponto" cx=${x(i)} cy=${y(q.v)} r="4"/>`)}<circle class="ponto escolhido" cx=${x(k)} cy=${y(p.v)} r="6"/>
    </svg><${Tabela} cab=${['Dia', un]} linhas=${[...pontos].reverse().map(q => [dataCurta(q.dia), mostra(q.v, 1)])}/></div>`;
}

export const Barras = ({ dados }) => { const m = Math.max(...dados.map(d => d.n)); return html`<ul class="barras">${dados.map(d => html`<li key=${d.nome}><span>${d.nome}</span><i><b style=${`width:${d.n / m * 100}%`}></b></i><span class="v">${d.n}</span></li>`)}</ul>`; };
