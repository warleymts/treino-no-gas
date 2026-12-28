// Peças de tela reaproveitadas: ícones, boneco, foto, registro, manômetros, ladrilho, controles, conta e anilhas.
import { html, useState, useEffect, useLayoutEffect, useRef } from './vendor/preact-htm.js';
import { E, ex as acha, urlFoto, poeFoto, tiraFoto, entrarComGoogle, sairDaConta, urlParaAbrir, emIframe, avisa, nomePerfil, fotoPerfil, salvaPerfil, processaFotoPerfil } from './estado.js';
import { abreFolha, fechaFolha } from './nav.js';
import { somUi, toqueRoda, plataforma } from './aparelho.js';
import { mostra, num, calculaAnilhas, mensagemCompartilhar, duracaoSessaoMin, caloriasEstimadas, urlAtalhoTreino, urlAtalhoPeso, pesagensOrdenadas, URL_CRIAR_ATALHO, URL_HEALTH_CONNECT, urlAppAndroid, geraTcxTreino, geraCsvPesagens } from './logica.js';

/* ---------- ícones (traço de 2 px, como os desenhos) ---------- */
const TRACOS = {
  hoje: 'M12 3c.8 3.600 5.500 5.800 5.500 11a5.500 5.500 0 0 1-11 0c0-2.200 1-3.800 2.200-5.100.3 1.300.9 2.100 1.700 2.600C10.200 8.400 10.700 5.300 12 3Z',
  ficha: 'M6 4h12v17H6zM9 4V2.800h6V4M9.500 9.500h5M9.500 13h5M9.500 16.500h3',
  maquinas: 'M3 9.500v5M6 7v10M18 7v10M21 9.500v5M6 12h12',
  peso: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM8 10a4 4 0 0 1 8 0M12 10l2-2.5',
  placar: 'M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v5M8.5 19h7',
  amigos: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20a6 6 0 0 1 12 0M17 11.5a2.8 2.8 0 1 0 0-5.6M16.5 19.5h4.5a4.5 4.5 0 0 0-3.5-4.4',
  painel: 'M3.500 3.500h7.500v7.500H3.500zM13 3.500h7.500v7.500H13zM3.500 13h7.500v7.500H3.500zM13 13h7.500v7.500H13zM3.500 11A7.500 7.500 0 0 0 11 3.500M13 20.500A7.500 7.500 0 0 1 20.500 13',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400ZM9 14.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400Z',
  camera: 'M4 7.500h3.500L9 5h6l1.500 2.500H20V19H4zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z',
  galeria: 'M4 5h16v14H4zM4 16l4.500-4.500 4 4L15 13l5 4.500M15 8.200v.1',
  busca: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15.500 15.500 20.500 20.500',
  mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', ok: 'M4.500 12.500 10 18 19.500 6.500', x: 'M6 6l12 12M18 6 6 18',
  volta: 'M15 5l-7 7 7 7', segue: 'M9 5l7 7-7 7', lixo: 'M5 7h14M9 7V4.500h6V7M7 7l.8 13h8.400L17 7M10.500 10.500v6M13.500 10.500v6',
  copia: 'M8 8h12v12H8zM16 8V4H4v12h4', troca: 'M4 9h14l-4-4M20 15H6l4 4', lapis: 'M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3',
  pontos: 'M5 12h.01M12 12h.01M19 12h.01', pega: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  pausa: 'M9 6v12M15 6v12', toca: 'M8 5.500v13l10-6.500z', sobe: 'M12 15V4M7.500 8.500 12 4l4.500 4.500M5 13v7h14v-7', desce: 'M12 4v11M7.500 10.500 12 15l4.500-4.500M5 17v3h14v-3',
  cadeado: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', instala: 'M7 3h10v18H7zM12 7v6M9.500 10.800 12 13.300l2.500-2.500M10.500 18h3', grafico: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  usuario: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0',
  nuvem: 'M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 3.8 3.8 0 0 0 7 18Z',
  compartilhar: 'M12 4v11M7.5 8.5 12 4l4.5 4.5M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5',
  anilha: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  trofeu: 'M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v5M8.5 19h7',
  relogio: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 8v4l3 2',
  sair: 'M9 20H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h4M16 17l5-5-5-5M21 12H9',
  coracao: 'M12 20.5s-7.5-4.6-9.2-9.2C1.6 8 3.8 5 7 5c2 0 3.7 1.1 5 2.8C13.3 6.1 15 5 17 5c3.2 0 5.4 3 4.2 6.3-1.7 4.6-9.2 9.2-9.2 9.2Z',
  sino: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
};
export const Ico = ({ n, t = 24, cheio }) => html`<svg class="ico" width=${t} height=${t} viewBox="0 0 24 24" aria-hidden="true" fill=${cheio ? 'currentColor' : 'none'} stroke="currentColor" stroke-width=${n === 'pontos' || n === 'pega' ? 3 : 2} stroke-linecap="round" stroke-linejoin="round"><path d=${TRACOS[n]} fill-opacity=".18"/></svg>`;

export const LogoGoogle = ({ t = 20 }) => html`<svg class="ico" width=${t} height=${t} viewBox="0 0 24 24" aria-hidden="true">
  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"/>
  <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24Z"/>
  <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1Z"/>
  <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.6-4.9 6.8-4.9Z"/>
</svg>`;

/* ---------- desenhos dos exercícios ---------- */
/** Miniatura: o arquivo é uma máscara, a cor vem do tema */
export function Mini({ id, classe = '' }) {
  const e = acha(id), u = `url(desenhos/mini/${id}.webp)`;
  if (!e.semDesenho) return html`<i class=${'mini ' + classe} style=${`-webkit-mask-image:${u};mask-image:${u}`}></i>`;
  return E.fotos.has(id) ? html`<${Foto} id=${id} mini classe=${'mini-foto ' + classe}/>` : html`<span class=${'mini-sem ' + classe}><${Ico} n="camera" t=${22}/></span>`;
}
const svgs = new Map();
const pegaSVG = id => {
  if (!svgs.has(id)) svgs.set(id, fetch(`desenhos/${id}.svg`).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch(e => { svgs.delete(id); throw e; }));
  return svgs.get(id);
};
const Cantos = () => html`${[0, 90, 180, 270].map(g => html`<svg key=${g} class=${'canto c' + g} viewBox="0 0 22 22" aria-hidden="true"><path d="M2 2c8 .6 12.600 4.600 13.600 12.400C7.800 13.600 2.800 9.600 2 2ZM7 1.600c4.200-1.200 9-.4 12.600 2.600-4.600 1.600-9.200.8-12.600-2.600ZM1.600 7c-1.200 4.200-.4 9 2.600 12.600C5.800 15 5 10.400 1.600 7Z"/></svg>`)}`;
/** Boneco em dois quadros (começo e fim do movimento). Toque pausa. */
export function Boneco({ id, cantos = true }) {
  const e = acha(id), [svg, poe] = useState(null), [erro, deuErro] = useState(false), [parado, para] = useState(false);
  useEffect(() => { let vivo = true; poe(null); deuErro(false); para(false); if (!e.semDesenho) pegaSVG(id).then(t => vivo && poe(t), () => vivo && deuErro(true)); return () => { vivo = false; }; }, [id]);
  if (e.semDesenho) return html`<div class="boneco sem">${cantos && html`<${Cantos}/>`}<p>Este ainda não tem boneco. Tire a foto da máquina para lembrar qual é.</p></div>`;
  const anda = e.quadros > 1;
  return html`<div class=${`boneco ${anda ? 'anda' : ''} ${parado ? 'parado' : ''}`}>
    ${cantos && html`<${Cantos}/>`}
    ${erro ? html`<${Mini} id=${id} classe="grande"/>` : html`<div class="quadros" role="img" aria-label=${`Boneco fazendo ${e.nome}`} dangerouslySetInnerHTML=${{ __html: svg ?? '' }}></div>`}
    ${anda && !erro && html`<button class="pausa" type="button" aria-pressed=${parado} aria-label=${parado ? 'Continuar a animação' : 'Pausar a animação'} onClick=${() => para(!parado)}><span class="pausa-selo"><${Ico} n=${parado ? 'toca' : 'pausa'} t=${16}/></span></button>`}
  </div>`;
}

/* ---------- foto da máquina ---------- */
export function Foto({ id, mini, classe = '' }) {
  const [u, poe] = useState(null), v = E.fotos.get(id);
  useEffect(() => { let vivo = true; urlFoto(id, mini).then(x => vivo && poe(x)); return () => { vivo = false; }; }, [id, mini, v]);
  return u ? html`<img class=${'foto ' + classe} src=${u} alt=${`Foto da máquina: ${acha(id).nome}`} decoding="async"/>` : html`<span class=${'foto ' + classe}></span>`;
}
const recebe = (id, depois) => async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f && await poeFoto(id, f)) depois?.(); };
/** Espaço da foto: vazio abre a câmera, com foto abre grande */
export function EspacoFoto({ id, classe = '' }) {
  const e = acha(id);
  if (E.fotos.has(id)) return html`<button type="button" class=${'espaco-foto ' + classe} aria-label=${`Ver foto da máquina: ${e.nome}`} onClick=${() => abreFolha(FolhaFoto, { id })}><${Foto} id=${id}/></button>`;
  return html`<div class=${'espaco-foto vazio ' + classe}>
    <label class="tirar"><${Ico} n="camera" t=${28}/><span>Tirar foto da máquina</span><input type="file" accept="image/*" capture="environment" onChange=${recebe(id)}/></label>
    <label class="galeria">Usar da galeria<input type="file" accept="image/*" onChange=${recebe(id)}/></label>
  </div>`;
}
function FolhaFoto({ id }) {
  const e = acha(id);
  return html`<${Folha} titulo=${e.nome}>
    <${Foto} id=${id} classe="cheia"/>
    <div class="linha-bt">
      <label class="bt linha"><${Ico} n="camera"/>Tirar outra<input type="file" accept="image/*" capture="environment" onChange=${recebe(id)}/></label>
      <label class="bt linha"><${Ico} n="galeria"/>Da galeria<input type="file" accept="image/*" onChange=${recebe(id)}/></label>
    </div>
    <button type="button" class="bt perigo" onClick=${async () => { somUi('apaga'); fechaFolha(); await tiraFoto(id); }}><${Ico} n="lixo"/>Apagar foto</button>
  </${Folha}>`;
}

/* ---------- janelas ---------- */
export function Folha({ titulo, alta, children, pe, classe = '' }) {
  const r = useRef();
  useLayoutEffect(() => {
    const d = r.current;
    if (!d.open) {
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      somUi('folha', { soSePronto: true });
    }
    return () => { if (d.open) d.close?.(); };
  }, []);
  return html`<dialog ref=${r} class=${`folha ${alta ? 'alta' : ''} ${classe}`} aria-label=${titulo} onCancel=${ev => { if (ev.target === r.current) { ev.preventDefault(); somUi('fecha'); fechaFolha(); } }} onClose=${ev => { if (ev.target === r.current) fechaFolha(); }} onClick=${ev => { if (ev.target === r.current) { somUi('fecha'); fechaFolha(); } }}>
    <div class="folha-dentro">
      <header><h2 tabindex="-1" autofocus>${titulo}</h2><button type="button" class="so-ico" aria-label="Fechar" onClick=${() => { somUi('fecha'); fechaFolha(); }}><${Ico} n="x"/></button></header>
      <div class="folha-corpo">${children}</div>
      ${pe && html`<footer>${pe}</footer>`}
    </div>
  </dialog>`;
}
export function Confirma({ titulo, texto, sim, perigo }) {
  return html`<${Folha} titulo=${titulo}><p>${texto}</p><button type="button" class=${'bt ' + (perigo ? 'perigo-cheio' : 'gas')} onClick=${() => { somUi(perigo ? 'apaga' : 'salva'); fechaFolha(true); }}>${sim}</button><button type="button" class="bt linha" onClick=${() => { somUi('fecha'); fechaFolha(); }}>Cancelar</button></${Folha}>`;
}
export const confirma = p => abreFolha(Confirma, p);

/* ---------- conta Google ---------- */
export function BotaoGoogle({ texto = 'Entrar com Google', classe = 'bt linha', aoEntrar }) {
  const [indo, vai] = useState(false);
  const mostraLink = E.nuvem.bloqueadoPopup || emIframe();
  const entra = async () => {
    vai(true);
    const ok = await entrarComGoogle();
    vai(false);
    if (ok) { somUi('salva'); aoEntrar?.(); }
  };
  return html`<div class="google-bloco">
    <button type="button" class=${classe + ' bt-google'} disabled=${indo} onClick=${entra}><${LogoGoogle}/><span>${indo ? 'Abrindo Google…' : texto}</span></button>
    ${mostraLink && html`<a class="bt texto" href=${urlParaAbrir()} target="_blank" rel="noopener noreferrer">Abrir no navegador para entrar</a>`}
  </div>`;
}

export function Avatar({ nome = '', foto = '', classe = '' }) {
  const inicial = (String(nome || 'U').trim()[0] || 'U').toUpperCase();
  return foto
    ? html`<img class=${'avatar ' + classe} src=${foto} alt="" referrerpolicy="no-referrer"/>`
    : html`<span class=${'avatar inicial ' + classe} aria-hidden="true">${inicial}</span>`;
}

export function FolhaEditarPerfil() {
  const [nome, poeNome] = useState(() => nomePerfil());
  const [foto, poeFotoLocal] = useState(() => fotoPerfil());
  const [fotoCustom, poeFotoCustom] = useState(() => Boolean(E.perfil.fotoCustom));
  const [processando, poeProc] = useState(false);

  const escolheFoto = async ev => {
    const arq = ev.target.files?.[0];
    ev.target.value = '';
    if (!arq) return;
    poeProc(true);
    const dataUrl = await processaFotoPerfil(arq);
    poeProc(false);
    if (dataUrl) {
      somUi('salva');
      poeFotoLocal(dataUrl);
      poeFotoCustom(true);
    }
  };

  const usaGoogle = () => {
    somUi('clique');
    poeFotoLocal(E.conta?.fotoGoogle || E.conta?.foto || '');
    poeFotoCustom(false);
  };

  const usaIniciais = () => {
    somUi('clique');
    poeFotoLocal('');
    poeFotoCustom(true);
  };

  const salva = ev => {
    ev.preventDefault();
    somUi('salva');
    salvaPerfil({ nome, foto: fotoCustom ? foto : '', fotoCustom });
    fechaFolha(true);
  };

  const temFotoGoogle = Boolean(E.conta?.fotoGoogle || E.conta?.foto);

  return html`<${Folha} titulo="Editar perfil">
    <form class="form" onSubmit=${salva}>
      <div class="perfil-foto-edita">
        <${Avatar} nome=${nome || E.conta?.email || 'U'} foto=${foto} classe="extra"/>
        <div class="linha-bt">
          <label class="bt linha compacto"><${Ico} n="camera" t=${18}/>Tirar foto<input type="file" accept="image/*" capture="user" onChange=${escolheFoto}/></label>
          <label class="bt linha compacto"><${Ico} n="galeria" t=${18}/>Galeria<input type="file" accept="image/*" onChange=${escolheFoto}/></label>
        </div>
        ${processando && html`<p class="nota" role="status">Ajustando foto…</p>`}
        <div class="perfil-foto-acoes">
          ${temFotoGoogle && fotoCustom && html`<button type="button" class="bt texto compacto" onClick=${usaGoogle}>Voltar à foto do Google</button>`}
          ${foto && html`<button type="button" class="bt texto compacto" onClick=${usaIniciais}>Usar só iniciais</button>`}
        </div>
      </div>
      <label class="campo">
        <span>Nome ou apelido</span>
        <input value=${nome} maxlength="40" enterkeyhint="done" autocomplete="nickname" placeholder="Como quer aparecer no app e no Placar" onInput=${ev => poeNome(ev.target.value)}/>
      </label>
      <p class="nota">Seu nome e foto aparecem na saudação, no cartão “Tá pago!” e no Placar com seus amigos.</p>
      <button type="submit" class="bt gas grande" disabled=${processando}><${Ico} n="ok"/>Salvar perfil</button>
    </form>
  </${Folha}>`;
}

export function FolhaConta() {
  const u = E.conta;
  const nome = nomePerfil() || 'Conta Google';
  const foto = fotoPerfil();
  const cod = E.perfil.codigoAmigo;
  const rotuloEstado = E.nuvem.estado === 'sincronizado' ? 'Sincronizado na nuvem' : E.nuvem.estado === 'sincronizando' ? 'Sincronizando…' : E.nuvem.estado === 'erro' ? 'Sem sincronizar agora' : 'Apenas neste aparelho';
  return html`<${Folha} titulo=${u ? 'Seu perfil e conta' : 'Sincronizar com Google'}>
    ${u ? html`
      <div class="conta-cabeca">
        <${Avatar} nome=${nome || u.email} foto=${foto} classe="grande"/>
        <div class="txt"><b>${nome}</b><small>${u.email}</small></div>
      </div>
      <p class="selo-estado st-ok"><${Ico} n="nuvem" t=${18}/><span>${rotuloEstado}</span></p>
      ${cod && html`<div class="codigo-faixa">
        <span>Seu código de amigo: <b>${cod}</b></span>
        <button type="button" class="bt-chip" onClick=${async () => { somUi('salva'); await copiaTexto(cod); avisa(`Código ${cod} copiado`); }}>Copiar</button>
      </div>`}
      <button type="button" class="bt gas" onClick=${() => abreFolha(FolhaEditarPerfil)}><${Ico} n="lapis"/>Editar nome e foto</button>
      <p class="nota">Sua ficha, treinos, regulagens e pesagens ficam salvos na sua conta. Seu peso e IMC continuam privados (nunca aparecem no Placar).</p>
      ${E.nuvem.erro && html`<p class="erro" role="alert">${E.nuvem.erro}</p>`}
      <button type="button" class="bt perigo" onClick=${async () => { somUi('apaga'); fechaFolha(); await sairDaConta(); }}><${Ico} n="sair"/>Sair da conta</button>
    ` : html`
      <p>Entre com sua conta Google para personalizar nome e foto, disputar no Placar com amigos e sincronizar ficha, treinos e peso entre dispositivos.</p>
      <p class="nota">Seus dados atuais deste aparelho são enviados automaticamente no primeiro login.</p>
      <${BotaoGoogle} classe="bt gas grande" aoEntrar=${() => fechaFolha()}/>
      <button type="button" class="bt linha" onClick=${() => abreFolha(FolhaEditarPerfil)}><${Ico} n="lapis"/>Mudar nome e foto neste aparelho</button>
    `}
  </${Folha}>`;
}

/* ---------- compartilhar aplicativo ---------- */
export function linkDoApp() {
  try {
    const u = new URL(window.location.href);
    u.hash = '';
    u.search = '';
    return u.toString();
  } catch {
    return 'https://treino-no-gas-ywfp6r2yqq-ue.a.run.app/';
  }
}

export async function copiaTexto(texto) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(texto); return true; } catch { /* fallback abaixo */ }
  }
  const ta = document.createElement('textarea');
  ta.value = texto;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

export function FolhaCompartilhar() {
  const m = mensagemCompartilhar(linkDoApp());
  const compartilhar = async () => {
    somUi('salva');
    if (navigator.share) {
      try {
        await navigator.share({ title: m.titulo, text: m.texto, url: m.url });
        fechaFolha();
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const ok = await copiaTexto(m.completo);
    avisa(ok ? 'Mensagem e link copiados!' : 'Não consegui copiar. Copie o texto abaixo.');
    if (ok) fechaFolha();
  };
  const copiar = async () => {
    somUi('salva');
    const ok = await copiaTexto(m.completo);
    avisa(ok ? 'Mensagem e link copiados!' : 'Não consegui copiar agora.');
    if (ok) fechaFolha();
  };
  const linkZap = `https://wa.me/?text=${encodeURIComponent(m.completo)}`;
  return html`<${Folha} titulo="Compartilhar o No Gás">
    <p class="nota">Envie o aplicativo para amigos já com uma explicação pronta e o link para abrir no celular:</p>
    <div class="previa-share" aria-label="Prévia da mensagem de compartilhamento">${m.completo}</div>
    <button type="button" class="bt gas grande" onClick=${compartilhar}><${Ico} n="compartilhar"/>Compartilhar agora</button>
    <div class="linha-bt">
      <a class="bt linha compacto" href=${linkZap} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <button type="button" class="bt linha compacto" onClick=${copiar}><${Ico} n="copia" t=${20}/>Copiar tudo</button>
    </div>
  </${Folha}>`;
}

/* ---------- Saúde e Fitness: iPhone (Apple Saúde / Atalhos) + Android (Conexão Saúde / Fit / Samsung) ---------- */
const usaPontoDecimal = () => {
  try { return Intl.NumberFormat().format(1.5).includes('.'); } catch { return false; }
};
const leuAtalho = k => { try { return localStorage.getItem('nogas.atalho.' + k) === '1'; } catch { return false; } };
const marcaAtalho = k => { try { localStorage.setItem('nogas.atalho.' + k, '1'); } catch { /* ok */ } };
const modoPadraoSaude = () => (plataforma === 'android' ? 'android' : 'ios');

const URL_GOOGLE_FIT = urlAppAndroid('com.google.android.apps.fitness');
const URL_SAMSUNG_HEALTH = urlAppAndroid('com.sec.android.app.shealth');

async function entregaArquivo(arq, titulo, avisoOk) {
  somUi('salva');
  if (navigator.canShare?.({ files: [arq] })) {
    try { await navigator.share({ files: [arq], title: titulo }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const u = URL.createObjectURL(arq), a = document.createElement('a');
  a.href = u; a.download = arq.name; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 3e4);
  avisa(avisoOk);
}

function BotaoCriarAtalho({ nome }) {
  return html`<a class="bt linha compacto" href=${URL_CRIAR_ATALHO} onClick=${() => { somUi('salva'); copiaTexto(nome); avisa(`Nome “${nome}” copiado — cole no topo do atalho`); }}><${Ico} n="mais" t=${18}/>Copiar nome e criar no Shortcuts (+)</a>`;
}

function PassosAtalhoTreino() {
  return html`<div class="guia-passos">
    <${BotaoCriarAtalho} nome="No Gas Treino"/>
    <ol class="passos">
      <li>Toque no nome no topo do novo atalho e cole exatamente: <b>No Gas Treino</b> <button type="button" class="bt-chip" onClick=${async () => { somUi('salva'); await copiaTexto('No Gas Treino'); avisa('Nome “No Gas Treino” copiado'); }}>Copiar</button></li>
      <li>Adicione a ação <b>Registrar Treino</b> (<b>Log Workout</b>) e escolha <b>Treino de Força Tradicional</b> (<b>Traditional Strength Training</b>).</li>
      <li>Expanda a setinha <b>(v)</b> da ação e preencha: <b>Date</b> = <b>Current Date</b>, <b>Duration</b> = <b>Shortcut Input</b> (toque nela e mude <b>Type</b> para <b>Number</b>, em <b>minutes</b>), <b>Calories</b> = <b>0</b> e <b>Distance</b> = <b>0</b> <i>(deixar Distance em branco dá erro no iOS!)</i>.</li>
      <li><b>1ª vez:</b> em <b>Settings → Health → Data Access &amp; Devices → Shortcuts</b>, ative <b>Workouts</b>, <b>Active Energy</b> e <b>Walking + Running Distance</b>.</li>
    </ol>
  </div>`;
}

function PassosAtalhoPeso() {
  return html`<div class="guia-passos">
    <${BotaoCriarAtalho} nome="No Gas Peso"/>
    <ol class="passos">
      <li>Toque no nome no topo do novo atalho e cole exatamente: <b>No Gas Peso</b> <button type="button" class="bt-chip" onClick=${async () => { somUi('salva'); await copiaTexto('No Gas Peso'); avisa('Nome “No Gas Peso” copiado'); }}>Copiar</button></li>
      <li>Adicione a ação <b>Registrar Amostra de Saúde</b> (<b>Log Health Sample</b>).</li>
      <li>Em <b>Tipo / Type</b> escolha <b>Peso</b> (<b>Weight</b>); em <b>Valor / Value</b> escolha <b>Entrada do Atalho</b> (<b>Shortcut Input</b>), toque sobre ela e mude <b>Tipo / Type</b> para <b>Número / Number</b> (em <b>kg</b>).</li>
      <li><b>Importante na 1ª vez:</b> toque em <b>▶ (Play)</b> dentro do Shortcuts uma vez para autorizar gravação de Peso no Apple Health.</li>
    </ol>
  </div>`;
}

function PassosImportarPeso() {
  const base = `${linkDoApp()}?kg=`;
  return html`<div class="guia-passos">
    <${BotaoCriarAtalho} nome="Trazer Peso pro No Gas"/>
    <ol class="passos">
      <li>Renomeie o novo atalho para <b>Trazer Peso pro No Gas</b>.</li>
      <li>Adicione <b>Buscar Amostras de Saúde</b> (<b>Find Health Samples</b>) → Tipo/Type: <b>Peso / Weight</b>, Ordenar/Sort by: <b>Data de Início / Start Date</b> (<b>Mais Recente / Latest First</b>), Limite/Limit: <b>1</b>.</li>
      <li>Adicione <b>Abrir URLs</b> (<b>Open URLs</b>) com o link abaixo seguido da variável <b>Amostras de Saúde / Health Samples</b> (toque nela e escolha <b>Valor / Value</b>):
        <div class="previa-share" style="margin-top:6px;padding:8px 10px">${base}</div>
        <button type="button" class="bt linha compacto" style="margin-top:6px" onClick=${async () => { somUi('salva'); await copiaTexto(base); avisa('Link de importação copiado'); }}><${Ico} n="copia" t=${18}/>Copiar link base</button>
      </li>
    </ol>
  </div>`;
}

function GuiaAndroidConexao() {
  const base = `${linkDoApp()}?kg=`;
  return html`<div class="guia-passos">
    <p class="nota">No Android, navegadores ainda não gravam direto na <b>Conexão Saúde (Health Connect)</b>. Você pode usar 2 caminhos rápidos:</p>
    <ol class="passos">
      <li><b>Treino (.tcx):</b> exporte o arquivo <code>.tcx</code> e envie para <b>Strava</b>, <b>Garmin</b> ou <b>Health Sync</b> conectados à <b>Conexão Saúde</b> — eles sincronizam automaticamente com <b>Google Fit</b> e <b>Samsung Health</b>.</li>
      <li><b>Registro direto:</b> toque em <b>Google Fit</b> ou <b>Samsung Health</b> abaixo; o No Gás já copia o resumo (duração/calorias ou peso) e abre o app direto no seu Android.</li>
      <li><b>Puxar peso para o No Gás (opcional):</b> em automações como MacroDroid ou Tasker, abra o link <code>${base}80.2</code> trocando pelo seu peso atual.</li>
    </ol>
  </div>`;
}

export function FolhaSaudeTreino({ s }) {
  const minInicial = duracaoSessaoMin(s, E.meus);
  const [min, poeMin] = useState(minInicial);
  const [modo, poeModo] = useState(modoPadraoSaude);
  const [pronto, poePronto] = useState(() => leuAtalho('treino'));
  const ultimoPeso = pesagensOrdenadas(E.pesagens).at(-1)?.kg ?? 75;
  const soCardio = s?.itens?.length > 0 && s.itens.every(i => acha(i.ex).tipo === 'a');
  const kcal = caloriasEstimadas(min, ultimoPeso, soCardio);
  const href = urlAtalhoTreino(min);
  const resumoTxt = `${s?.nome || 'Treino'} (${soCardio ? 'Cardio' : 'Musculação'}) · ${min} min · ~${kcal} kcal`;

  const exportaTcx = () => {
    const xml = geraTcxTreino({ s, min, kcal, cardio: soCardio, nota: `${resumoTxt} — No Gás` });
    const arq = new File([xml], `no-gas-${s?.dia || E.hoje}.tcx`, { type: 'application/vnd.garmin.tcx+xml' });
    entregaArquivo(arq, `Treino ${s?.nome || 'No Gás'}`, 'Treino .tcx salvo para importar no Strava / Saúde');
  };

  const titulo = modo === 'android' ? 'Salvar no Saúde (Android)' : 'Salvar no Fitness (iPhone)';

  return html`<${Folha} titulo=${titulo}>
    ${plataforma === 'outro' && html`<${Opcoes} rotulo="Tipo de aparelho" opcoes=${[['ios', 'iPhone'], ['android', 'Android']]} valor=${modo} aoMudar=${poeModo}/>`}
    <div class="saude-resumo">
      <div><span>Duração</span><b>${min} min</b></div>
      <div><span>Calorias est.</span><b>~${kcal} kcal</b></div>
      <div><span>Modalidade</span><b>${soCardio ? 'Cardio' : 'Musculação'}</b></div>
    </div>
    <div class="campo"><span>Ajustar duração enviada</span><${Passo} rotulo="minutos do treino" un="min" min=${1} max=${300} passo=${5} valor=${min} aoMudar=${v => poeMin(v ?? minInicial)}/></div>
    ${modo === 'ios' ? html`
      <a class="bt gas grande" href=${href} onClick=${() => { somUi('salva'); marcaAtalho('treino'); poePronto(true); }}><${Ico} n="coracao"/>Enviar para o Apple Fitness</a>
      ${!pronto && html`<p class="nota">Se der erro no Shortcuts, confira os passos abaixo (mude <b>Shortcut Input</b> para <b>Number</b> e libere o Health no 1º Play).</p>`}
      <details class="guia-atalho" open=${!pronto}>
        <summary>${pronto ? 'Ver passos do atalho “No Gas Treino”' : '1ª vez: criar o atalho “No Gas Treino” (20 s)'}</summary>
        <div class="guia-corpo">
          <p class="nota">A Apple não permite que sites criem atalhos ou gravem direto no Saúde; você cria este atalho de 1 ação só uma vez:</p>
          <${PassosAtalhoTreino}/>
        </div>
      </details>
    ` : html`
      <button type="button" class="bt gas grande" onClick=${exportaTcx}><${Ico} n="sobe"/>Exportar treino (.tcx)</button>
      <div class="linha-bt">
        <a class="bt linha compacto" href=${URL_GOOGLE_FIT} onClick=${() => { somUi('salva'); copiaTexto(resumoTxt); avisa('Resumo copiado — abrindo Google Fit'); }}>Google Fit</a>
        <a class="bt linha compacto" href=${URL_SAMSUNG_HEALTH} onClick=${() => { somUi('salva'); copiaTexto(resumoTxt); avisa('Resumo copiado — abrindo Samsung Health'); }}>Samsung Health</a>
      </div>
      <a class="bt linha compacto" href=${URL_HEALTH_CONNECT} onClick=${() => { somUi('clique'); copiaTexto(resumoTxt); }}><${Ico} n="coracao" t=${18}/>Abrir Conexão Saúde (Health Connect)</a>
      <details class="guia-atalho">
        <summary>Como funciona na Conexão Saúde do Android?</summary>
        <div class="guia-corpo"><${GuiaAndroidConexao}/></div>
      </details>
    `}
  </${Folha}>`;
}

export function FolhaSaudePeso({ kg }) {
  const [valor, poeValor] = useState(kg || 75);
  const [modo, poeModo] = useState(modoPadraoSaude);
  const [pronto, poePronto] = useState(() => leuAtalho('peso'));
  const href = urlAtalhoPeso(valor, { ponto: usaPontoDecimal() });
  const pesoTxt = `${mostra(valor, 1)} kg`;

  const exportaCsv = () => {
    const lista = E.pesagens.length ? E.pesagens : [{ dia: E.hoje, kg: valor, obs: '' }];
    const csv = geraCsvPesagens(lista, E.corpo.alturaCm);
    const arq = new File([csv], `no-gas-peso-${E.hoje}.csv`, { type: 'text/csv;charset=utf-8' });
    entregaArquivo(arq, 'Histórico de peso — No Gás', 'Histórico de peso (.csv) salvo');
  };

  const titulo = modo === 'android' ? 'Saúde no Android' : 'Apple Saúde (iPhone)';

  return html`<${Folha} titulo=${titulo}>
    ${plataforma === 'outro' && html`<${Opcoes} rotulo="Tipo de aparelho" opcoes=${[['ios', 'iPhone'], ['android', 'Android']]} valor=${modo} aoMudar=${poeModo}/>`}
    <${SeletorPeso} rotulo="Peso para enviar ao Saúde" valor=${valor} aoMudar=${poeValor}/>
    ${modo === 'ios' ? html`
      <a class="bt gas grande" href=${href} onClick=${() => { somUi('salva'); marcaAtalho('peso'); poePronto(true); }}><${Ico} n="coracao"/>Enviar ${pesoTxt} para o Saúde</a>
      ${!pronto && html`<p class="nota">Se der erro no Shortcuts, confira os passos abaixo (mude <b>Shortcut Input</b> para <b>Number</b> e libere o Health no 1º Play).</p>`}
      <details class="guia-atalho" open=${!pronto}>
        <summary>${pronto ? 'Ver passos do atalho “No Gas Peso”' : '1ª vez: criar o atalho “No Gas Peso” (20 s)'}</summary>
        <div class="guia-corpo">
          <p class="nota">Configure uma única vez no app Atalhos / Shortcuts do iPhone:</p>
          <${PassosAtalhoPeso}/>
        </div>
      </details>
      <details class="guia-atalho">
        <summary>Quer trazer o peso do Saúde pro No Gás?</summary>
        <div class="guia-corpo">
          <p class="nota">Você também pode puxar seu peso mais recente do Apple Saúde direto para o No Gás:</p>
          <${PassosImportarPeso}/>
        </div>
      </details>
    ` : html`
      <a class="bt gas grande" href=${URL_GOOGLE_FIT} onClick=${() => { somUi('salva'); copiaTexto(pesoTxt); avisa(`Peso (${pesoTxt}) copiado — abrindo Google Fit`); }}><${Ico} n="coracao"/>Copiar ${pesoTxt} e abrir Google Fit</a>
      <div class="linha-bt">
        <a class="bt linha compacto" href=${URL_SAMSUNG_HEALTH} onClick=${() => { somUi('salva'); copiaTexto(pesoTxt); avisa(`Peso (${pesoTxt}) copiado — abrindo Samsung Health`); }}>Samsung Health</a>
        <button type="button" class="bt linha compacto" onClick=${exportaCsv}><${Ico} n="sobe" t=${18}/>Exportar CSV</button>
      </div>
      <a class="bt linha compacto" href=${URL_HEALTH_CONNECT} onClick=${() => { somUi('clique'); copiaTexto(pesoTxt); }}><${Ico} n="coracao" t=${18}/>Abrir Conexão Saúde (Health Connect)</a>
      <details class="guia-atalho">
        <summary>Como funciona na Conexão Saúde do Android?</summary>
        <div class="guia-corpo"><${GuiaAndroidConexao}/></div>
      </details>
    `}
  </${Folha}>`;
}

export function FolhaGuiaSaude() {
  const [modo, poeModo] = useState(modoPadraoSaude);
  const ultimoPeso = pesagensOrdenadas(E.pesagens).at(-1)?.kg ?? 75;
  const exportaCsv = () => {
    const lista = E.pesagens.length ? E.pesagens : [{ dia: E.hoje, kg: ultimoPeso, obs: '' }];
    const csv = geraCsvPesagens(lista, E.corpo.alturaCm);
    const arq = new File([csv], `no-gas-peso-${E.hoje}.csv`, { type: 'text/csv;charset=utf-8' });
    entregaArquivo(arq, 'Histórico de peso — No Gás', 'Histórico de peso (.csv) salvo');
  };
  return html`<${Folha} titulo="Saúde e Fitness" alta>
    <${Opcoes} rotulo="Escolher sistema do celular" opcoes=${[['ios', 'iPhone (Apple Saúde)'], ['android', 'Android (Conexão Saúde)']]} valor=${modo} aoMudar=${poeModo}/>
    ${modo === 'ios' ? html`
      <p>O iPhone não permite que sites criem atalhos ou gravem direto no app Saúde. Crie estes atalhos de 1 ação <b>uma única vez</b> no app <b>Atalhos (Shortcuts)</b> — depois, tudo sincroniza em 1 toque.</p>
      <div class="guia-bloco">
        <h3>1. Enviar treinos (No Gas Treino)</h3>
        <${PassosAtalhoTreino}/>
        <a class="bt gas compacto" href=${urlAtalhoTreino(45)} onClick=${() => { somUi('salva'); marcaAtalho('treino'); }}><${Ico} n="coracao" t=${18}/>Testar depois de criar (45 min)</a>
      </div>
      <div class="guia-bloco">
        <h3>2. Enviar peso (No Gas Peso)</h3>
        <${PassosAtalhoPeso}/>
        <a class="bt gas compacto" href=${urlAtalhoPeso(ultimoPeso, { ponto: usaPontoDecimal() })} onClick=${() => { somUi('salva'); marcaAtalho('peso'); }}><${Ico} n="coracao" t=${18}/>Testar depois de criar (${mostra(ultimoPeso, 1)} kg)</a>
      </div>
      <div class="guia-bloco">
        <h3>3. Opcional: puxar peso do Saúde</h3>
        <${PassosImportarPeso}/>
      </div>
    ` : html`
      <p>No Android, o No Gás integra com <b>Conexão Saúde (Health Connect)</b>, <b>Google Fit</b> e <b>Samsung Health</b> via exportação padrão de treinos (<code>.tcx</code>), histórico de peso (<code>.csv</code>) e abertura direta dos apps.</p>
      <div class="guia-bloco">
        <h3>1. Abrir seus apps de saúde</h3>
        <div class="linha-bt">
          <a class="bt linha compacto" href=${URL_GOOGLE_FIT}>Google Fit</a>
          <a class="bt linha compacto" href=${URL_SAMSUNG_HEALTH}>Samsung Health</a>
        </div>
        <a class="bt gas compacto" href=${URL_HEALTH_CONNECT}><${Ico} n="coracao" t=${18}/>Abrir Conexão Saúde (Health Connect)</a>
      </div>
      <div class="guia-bloco">
        <h3>2. Exportar dados e conectar apps</h3>
        <${GuiaAndroidConexao}/>
        <button type="button" class="bt linha compacto" onClick=${exportaCsv}><${Ico} n="sobe" t=${18}/>Exportar histórico de peso (.csv)</button>
      </div>
    `}
  </${Folha}>`;
}

/* ---------- calculadora de anilhas ---------- */
export function FolhaAnilhas({ kgInicial = 40 }) {
  const [total, poeTotal] = useState(kgInicial || 40);
  const [barra, poeBarra] = useState(20);
  const res = calculaAnilhas(total ?? 0, barra);
  return html`<${Folha} titulo="Calculadora de anilhas">
    <div class="campo"><span>Peso total (com barra)</span><${Passo} rotulo="peso total em quilos" un="kg" min=${0} max=${400} passo=${2.5} valor=${total} aoMudar=${v => poeTotal(v ?? 0)}/></div>
    <div class="campo"><span>Peso da barra</span><${Opcoes} rotulo="Peso da barra" opcoes=${[[20, '20 kg'], [15, '15 kg'], [10, '10 kg'], [0, 'Sem barra']]} valor=${barra} aoMudar=${poeBarra}/></div>
    <div class="anilhas-res">
      ${res.menorQueBarra ? html`<p class="nota">O total está abaixo do peso da barra (${barra} kg).</p>` : html`
        <p class="anilhas-lado"><span>Cada lado da barra:</span> <b>${mostra(res.porLado, 2)} kg</b></p>
        ${res.placas.length ? html`
          <div class="barra-visual" aria-hidden="true">
            <span class="barra-eixo"></span>
            ${res.placas.flatMap(p => Array.from({ length: Math.min(p.qtd, 6) }, (_, idx) => html`<i key=${p.kg + '-' + idx} class="disco" style=${`--h:${Math.min(72, 26 + p.kg * 2.2)}px`}>${mostra(p.kg, 2)}</i>`))}
          </div>
          <ul class="anilhas-lista">
            ${res.placas.map(p => html`<li key=${p.kg}><b>${p.qtd}×</b><span>${mostra(p.kg, 2)} kg</span></li>`)}
          </ul>
          ${res.resto > 0 && html`<p class="nota">Sobram ${mostra(res.resto, 2)} kg por lado sem anilha padrão.</p>`}
        ` : html`<p class="nota">${barra > 0 ? 'Só a barra vazia, sem anilhas.' : 'Informe um peso acima de 0 kg.'}</p>`}
      `}
    </div>
  </${Folha}>`;
}

/* ---------- seletor em roda estilo iPhone (arrastar com clique tátil / vibração) ---------- */
const RODA_H = 44;

export function RodaColuna({ itens, valor, aoMudar, rotulo, formata = String, estreita = false }) {
  const ref = useRef(null);
  const idxVal = Math.max(0, itens.indexOf(valor));
  const [ativo, poeAtivo] = useState(idxVal);
  const ult = useRef(idxVal);
  const drag = useRef(null);
  const prontoRef = useRef(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = idxVal * RODA_H;
    ult.current = idxVal;
    poeAtivo(idxVal);
    const t = setTimeout(() => { prontoRef.current = true; }, 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (idxVal !== ult.current && Math.abs(el.scrollTop - idxVal * RODA_H) > RODA_H * 0.45) {
      ult.current = idxVal;
      poeAtivo(idxVal);
      el.scrollTop = idxVal * RODA_H;
    }
  }, [idxVal]);

  const aoRolar = ev => {
    const el = ev.currentTarget;
    const i = Math.max(0, Math.min(itens.length - 1, Math.round(el.scrollTop / RODA_H)));
    if (i !== ult.current) {
      ult.current = i;
      poeAtivo(i);
      if (prontoRef.current) { toqueRoda(); somUi('roda'); }
      aoMudar(itens[i]);
    }
  };

  const vaiPara = i => {
    const k = Math.max(0, Math.min(itens.length - 1, i));
    ref.current?.scrollTo({ top: k * RODA_H, behavior: 'smooth' });
  };

  const onDown = ev => {
    if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
    const el = ref.current;
    if (!el) return;
    drag.current = { y: ev.clientY, top: el.scrollTop, moveu: false };
    el.setPointerCapture(ev.pointerId);
    el.classList.add('arrastando');
  };
  const onMove = ev => {
    if (!drag.current || !ref.current) return;
    const dy = ev.clientY - drag.current.y;
    if (Math.abs(dy) > 4) drag.current.moveu = true;
    ref.current.scrollTop = drag.current.top - dy;
  };
  const onUp = ev => {
    if (!drag.current || !ref.current) return;
    const moveu = drag.current.moveu;
    drag.current = null;
    ref.current.classList.remove('arrastando');
    try { ref.current.releasePointerCapture(ev.pointerId); } catch { /* ok */ }
    if (moveu) vaiPara(Math.round(ref.current.scrollTop / RODA_H));
  };
  const onKey = ev => {
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') { ev.preventDefault(); vaiPara(ult.current - 1); }
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') { ev.preventDefault(); vaiPara(ult.current + 1); }
  };

  return html`<div
    ref=${ref}
    class=${'roda-col' + (estreita ? ' estreita' : '')}
    role="listbox"
    tabindex="0"
    aria-label=${rotulo}
    onScroll=${aoRolar}
    onPointerdown=${onDown}
    onPointermove=${onMove}
    onPointerup=${onUp}
    onPointercancel=${onUp}
    onKeydown=${onKey}
  >
    ${itens.map((it, k) => {
      const dist = Math.abs(k - ativo);
      const cl = dist === 0 ? 'centro' : dist === 1 ? 'perto' : 'longe';
      return html`<button
        key=${it}
        type="button"
        role="option"
        aria-selected=${k === ativo}
        tabindex="-1"
        class=${'roda-item ' + cl}
        onClick=${() => { if (!drag.current?.moveu) vaiPara(k); }}
      >${formata(it)}</button>`;
    })}
  </div>`;
}

const INTEIROS_PESO = Array.from({ length: 226 }, (_, i) => i + 25); // 25 a 250 kg
const DECIMOS_PESO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const ALTURAS_CM = Array.from({ length: 141 }, (_, i) => i + 100); // 100 a 240 cm

/** Painel de roda dupla estilo iPhone para peso (inteiro + décimos em kg) */
export function SeletorPeso({ rotulo = 'Peso', valor = 75, aoMudar }) {
  const clamped = Math.min(250, Math.max(25, Number(valor) || 75));
  const x10 = Math.round(clamped * 10);
  const inteiro = Math.floor(x10 / 10);
  const decimo = x10 % 10;
  return html`<div class="campo roda-bloco">
    <div class="roda-cabeca"><span>${rotulo}</span><b class="roda-val">${mostra(x10 / 10, 1)} kg</b></div>
    <div class="roda-caixa" aria-label=${rotulo}>
      <div class="roda-lente" aria-hidden="true"></div>
      <div class="roda-grade peso">
        <${RodaColuna} rotulo=${`${rotulo} em quilos inteiros`} itens=${INTEIROS_PESO} valor=${inteiro} aoMudar=${n => aoMudar(Math.min(250, Math.round((n + decimo / 10) * 10) / 10))}/>
        <span class="roda-sep" aria-hidden="true">,</span>
        <${RodaColuna} estreita rotulo=${`Décimos de ${rotulo.toLowerCase()}`} itens=${DECIMOS_PESO} valor=${decimo} aoMudar=${d => aoMudar(Math.min(250, Math.round((inteiro + d / 10) * 10) / 10))}/>
        <span class="roda-un" aria-hidden="true">kg</span>
      </div>
    </div>
  </div>`;
}

/** Painel de roda estilo iPhone para altura (100 a 240 cm) */
export function SeletorAltura({ rotulo = 'Altura', valor = 172, aoMudar }) {
  const cm = Math.min(240, Math.max(100, Math.round(Number(valor) || 172)));
  return html`<div class="campo roda-bloco">
    <div class="roda-cabeca"><span>${rotulo}</span><b class="roda-val">${mostra(cm / 100, 2)} m <small>(${cm} cm)</small></b></div>
    <div class="roda-caixa" aria-label=${rotulo}>
      <div class="roda-lente" aria-hidden="true"></div>
      <div class="roda-grade altura">
        <${RodaColuna} rotulo="Altura em centímetros" itens=${ALTURAS_CM} valor=${cm} aoMudar=${aoMudar}/>
        <span class="roda-un" aria-hidden="true">cm</span>
      </div>
    </div>
  </div>`;
}

/* ---------- controle de − valor + ---------- */
export function Passo({ rotulo, valor, passo = 1, min = 0, max = 999, un = '', vazio = '–', noFim, aoMudar }) {
  const [txt, poe] = useState(null), vivo = useRef({}), dedo = useRef({});
  Object.assign(vivo.current, { valor, aoMudar, passo, txt });
  const cabe = n => Math.min(max, Math.max(min, n));
  const anda = s => { const { valor: v, passo: p } = vivo.current, d = typeof p === 'function' ? p(v, s) : p; poe(null); somUi(s > 0 ? 'passoMais' : 'passoMenos'); vivo.current.aoMudar(cabe(+((v ?? (s > 0 ? min : min + d)) + s * d).toFixed(2))); };
  const manda = t => { const n = num(t); if (t.trim() === '') vivo.current.aoMudar(min > 0 ? vivo.current.antes : null); else if (n != null) vivo.current.aoMudar(cabe(n)); };
  const solta = () => { clearTimeout(dedo.current.t); clearInterval(dedo.current.r); };
  useEffect(() => () => { solta(); if (noFim && vivo.current.txt != null) manda(vivo.current.txt); }, []);
  const segura = s => ev => { if (ev.button) return; solta(); dedo.current = { t: setTimeout(() => { dedo.current.correu = true; dedo.current.r = setInterval(() => anda(s), 90); }, 450) }; };
  const clica = s => () => { if (!dedo.current.correu) anda(s); dedo.current.correu = false; };
  const bt = (s, nome) => html`<button type="button" aria-label=${`${nome} ${rotulo}`} onPointerdown=${segura(s)} onPointerup=${solta} onPointerleave=${solta} onPointercancel=${solta} onContextmenu=${ev => ev.preventDefault()} onClick=${clica(s)}><${Ico} n=${s > 0 ? 'mais' : 'menos'}/></button>`;
  return html`<div class="passo" role="group" aria-label=${rotulo}>${bt(-1, 'Diminuir')}
    <label><input inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label=${rotulo} size="4" placeholder=${vazio} value=${txt ?? mostra(valor)}
      onFocus=${ev => { const i = ev.target; vivo.current.antes = valor; setTimeout(() => i.setSelectionRange(0, 99), 0); }}
      onInput=${ev => { poe(ev.target.value); if (!noFim) manda(ev.target.value); }}
      onBlur=${() => { if (noFim && txt !== null) manda(txt); poe(null); }} onKeydown=${ev => { if (ev.key === 'Enter') ev.target.blur(); }}/><span>${un}</span></label>
    ${bt(1, 'Aumentar')}</div>`;
}
export const Opcoes = ({ rotulo, opcoes, valor, aoMudar }) => html`<div class="opcoes" role="group" aria-label=${rotulo}>${opcoes.map(([v, t]) => html`<button key=${v} type="button" aria-pressed=${v === valor} onClick=${() => { somUi('aba'); aoMudar(v); }}>${t}</button>`)}</div>`;
export const Chave = ({ rotulo, nota, ligado, aoMudar }) => html`<label class="chave"><span><b>${rotulo}</b>${nota && html`<small>${nota}</small>`}</span><input type="checkbox" role="switch" checked=${ligado} onChange=${ev => { const ok = ev.target.checked; aoMudar(ok); somUi(ok ? 'liga' : 'desliga'); }}/><i aria-hidden="true"></i></label>`;

/* ---------- instalação de gás ---------- */
/** Registro: alavanca atravessada = fechado, alinhada ao cano = aberto */
export const Registro = ({ aberto }) => html`<svg class=${'registro ' + (aberto ? 'aberto' : '')} viewBox="0 0 56 96" width="56" height="96" aria-hidden="true">
  <g class="metal"><path d="M12 16h32v13H12zM12 67h32v13H12z"/><path d="M20 16v13M28 16v13M36 16v13M20 67v13M28 67v13M36 67v13" class="fino"/><rect x="8" y="29" width="40" height="38" rx="9"/></g>
  <g class="alavanca"><path d="M28 39.500h22c5 0 7 1.500 11 1.500h32a7 7 0 0 1 0 14H61c-4 0-6 1.500-11 1.500H28a8.500 8.500 0 0 1 0-17Z"/><circle cx="92" cy="48" r="2.600" class="furo"/><circle cx="28" cy="48" r="6.500" class="porca"/><path d="M24.500 48h7" class="fino"/></g>
</svg>`;
/** Boca do fogão vista de cima: apagada, com parte das séries feitas, ou acesa */
export const Boca = ({ parte = 0, acesa, agora }) => html`<svg class=${`boca ${acesa ? 'acesa' : ''} ${agora ? 'agora' : ''}`} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
  ${acesa && html`<g class="fogo">${Array.from({ length: 12 }, (_, i) => html`<path key=${i} transform=${`rotate(${i * 30} 24 24)`} d="M24 1.500c2.600 3.200 3.900 5.600 3.900 8.400a3.900 3.900 0 0 1-7.800 0c0-2.800 1.300-5.200 3.900-8.400Z"/>`)}</g>`}
  <circle class="base" cx="24" cy="24" r="14"/>
  ${!acesa && parte > 0 && html`<circle class="parte" cx="24" cy="24" r="14" stroke-dasharray=${`${(parte * 87.96).toFixed(1)} 90`} transform="rotate(-90 24 24)"/>`}
  <circle class="furos" cx="24" cy="24" r="8.500" stroke-dasharray="0 4.450"/>
  <circle class="miolo" cx="24" cy="24" r="4"/>
</svg>`;
export const Chama = ({ t = 24 }) => html`<svg class="chama" width=${t} height=${t} viewBox="0 0 24 24" aria-hidden="true"><path class="fora" d="M12 1.500c1 4.400 7 7 7 13.200a7 7 0 0 1-14 0c0-2.900 1.300-4.900 2.900-6.600.3 1.700 1 2.700 2 3.300C9.700 7.600 10.300 4.300 12 1.500Z"/><path class="dentro" d="M12 12.200c.7 2 2.900 3 2.900 5.300a2.900 2.900 0 0 1-5.800 0c0-2.300 2.200-3.300 2.900-5.300Z"/></svg>`;
/** Manômetro: ponteiro vai de 0 até a meta */
export function Manometro({ n, meta, t = 84 }) {
  const m = Math.max(1, meta || 1);
  const ang = k => -130 + 260 * Math.min(1, k / m), pol = (r, a) => [50 + r * Math.sin(a * Math.PI / 180), 50 - r * Math.cos(a * Math.PI / 180)].map(x => x.toFixed(1)).join(' ');
  return html`<svg class=${'manometro ' + (meta > 0 && n >= meta ? 'cheio' : '')} viewBox="0 0 100 100" width=${t} height=${t} role="img" aria-label=${meta > 0 ? `${n} de ${meta} treinos nesta semana` : `${n} treinos nesta semana`}>
    <circle class="caixa" cx="50" cy="50" r="47"/>
    <path class="escala" d=${`M${pol(37, -130)}A37 37 0 1 1 ${pol(37, 130)}`}/>
    ${n > 0 && html`<path class="carga" d=${`M${pol(37, -130)}A37 37 0 ${ang(n) > 50 ? 1 : 0} 1 ${pol(37, ang(n))}`}/>`}
    ${Array.from({ length: m + 1 }, (_, k) => html`<path key=${k} class="risco" d=${`M${pol(41, ang(k))}L${pol(31, ang(k))}`}/>`)}
    <text x="50" y="82" text-anchor="middle">${meta > 0 ? `${n}/${meta}` : n}</text>
    <g class="agulha" style=${`transform:rotate(${ang(n)}deg)`}><path d="M50 18 53.400 54h-6.800Z"/></g><circle class="eixo" cx="50" cy="50" r="5.500"/>
  </svg>`;
}

/** Manômetro de IMC: faixa 15 a 40 com zonas OMS e ponteiro mecânico */
export function ManometroImc({ valor, rotulo = '', t = 112 }) {
  const MIN = 15, MAX = 40;
  const clamped = Math.min(MAX, Math.max(MIN, valor ?? 22));
  const ang = v => -130 + 260 * ((Math.min(MAX, Math.max(MIN, v)) - MIN) / (MAX - MIN));
  const pol = (r, a) => [50 + r * Math.sin(a * Math.PI / 180), 50 - r * Math.cos(a * Math.PI / 180)].map(x => x.toFixed(1)).join(' ');
  const arco = (a1, a2) => `M${pol(37, a1)}A37 37 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${pol(37, a2)}`;
  const zonas = [
    ['abaixo', ang(15), ang(18.5)],
    ['normal', ang(18.5), ang(25)],
    ['sobrepeso', ang(25), ang(30)],
    ['obesidade', ang(30), ang(40)],
  ];
  return html`<svg class="manometro manometro-imc" viewBox="0 0 100 100" width=${t} height=${t} role="img" aria-label=${valor != null ? `IMC ${mostra(valor, 1)}: ${rotulo}` : 'IMC ainda não calculado'}>
    <circle class="caixa" cx="50" cy="50" r="47"/>
    ${zonas.map(([cl, a1, a2]) => html`<path key=${cl} class=${'zona-imc ' + cl} d=${arco(a1, a2)}/>`)}
    ${[18.5, 25, 30].map(v => html`<path key=${v} class="risco" d=${`M${pol(42, ang(v))}L${pol(32, ang(v))}`}/>`)}
    <text x="50" y="83" text-anchor="middle">${valor != null ? mostra(valor, 1) : '–'}</text>
    ${valor != null && html`<g class="agulha" style=${`transform:rotate(${ang(clamped)}deg)`}><path d="M50 18 53.400 54h-6.800Z"/></g>`}
    <circle class="eixo" cx="50" cy="50" r="5.500"/>
  </svg>`;
}

/* ---------- ladrilhos do mural: um desenho por mês, bonito sozinho e contínuo com os vizinhos ---------- */
const roda = (d, n = 4) => Array.from({ length: n }, (_, k) => html`<path key=${k} d=${d} transform=${`rotate(${k * 360 / n} 20 20)`}/>`);
const cantos = r => roda(`M0 0H${r}A${r} ${r} 0 0 1 0 ${r}Z`);
const MOTIVOS = [
  () => html`${roda('M20 20C10.500 18 4 11 3.500 3.500 11 4 18 10.500 20 20Z')}${roda('M20 1.500l3.500 5.500-3.500 5.500-3.500-5.500Z')}`,
  () => html`<path fill-rule="evenodd" d="M20 7a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 5.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15Z"/><circle cx="20" cy="20" r="3.500"/>${roda('M0 11A11 11 0 0 0 11 0H6A6 6 0 0 1 0 6Z')}`,
  () => html`${roda('M20 20V3.500L30 10Z')}${cantos(6.500)}`,
  () => html`<path fill-rule="evenodd" d="M20 4l5 7 8.500-1.500L32 18l7 2-7 2 1.500 8.500L25 29l-5 7-5-7-8.500 1.500L8 22l-7-2 7-2-1.500-8.500L15 11Zm0 9.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13Z"/><circle cx="20" cy="20" r="2.800"/>`,
  () => html`${roda('M20 18.500C14.500 15 14 8 20 2c6 6 5.500 13 0 16.500Z')}${roda('M0 0c6 1 9.500 4.500 10.500 10.500C4.500 9.500 1 6 0 0Z')}`,
  () => html`<path fill-rule="evenodd" d="M20 3 37 20 20 37 3 20Zm0 7L10 20l10 10 10-10Z"/><path d="M20 15l5 5-5 5-5-5Z"/>${roda('M0 0H9L0 9Z')}`,
];
export const Ladrilho = ({ mes, ouro }) => html`<svg class=${`ladrilho ${mes > 5 ? 'claro' : ''} ${ouro ? 'ouro' : ''}`} viewBox="0 0 40 40" aria-hidden="true">${MOTIVOS[mes % 6]()}</svg>`;
