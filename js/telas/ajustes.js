import { html, useState, useEffect } from '../vendor/preact-htm.js';
import * as A from '../estado.js';
import * as L from '../logica.js';
import { abreFolha, voltar, trocaRota } from '../nav.js';
import { iphone, android, instalado, convite, instala, temVibra, temTela, aplicaTema, guardados, somUi, DESENHOS } from '../aparelho.js';
import { PUSH, assinaPush, suportaPush, precisaInstalarNoIphone } from '../notificacoes.js';
import { Ico, Passo, Opcoes, Chave, Avatar, BotaoGoogle, FolhaEditarPerfil, FolhaCompartilhar, FolhaGuiaSaude, linkDoApp, confirma, Folha } from '../pecas.js';
import { InstalaIphone } from './hoje.js';
const { E } = A;

function CartaoNotificacoes() {
  const [, bate] = useState(0);
  useEffect(() => assinaPush(() => bate(x => x + 1)), []);

  const precisaInstalar = precisaInstalarNoIphone();
  const podePush = suportaPush();
  const inscrito = PUSH.inscrito;
  const bloqueado = PUSH.permissao === 'denied';
  const dias = A.diasLembreteEfetivos();
  const lemb = E.notifs.lembrete;

  const ativa = async () => {
    const r = await A.ativarNotificacoes();
    somUi(r.ok ? 'salva' : 'apaga');
  };
  const desativa = async () => {
    await A.desativarNotificacoes();
    somUi('desliga');
  };
  const testa = async () => {
    const r = await A.testarNotificacoes();
    somUi(r.ok ? 'salva' : 'apaga');
  };
  const alternaDia = idx => {
    const atual = new Set(dias);
    if (atual.has(idx)) { if (atual.size > 1) atual.delete(idx); }
    else atual.add(idx);
    somUi('clique');
    A.mudaLembrete({ dias: [...atual].sort() });
  };
  const salvaCalendario = () => {
    somUi('salva');
    const ics = L.geraIcsLembrete({ hora: lemb.hora, dias, url: linkDoApp(), hojeIso: E.hoje });
    const arq = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const u = URL.createObjectURL(arq);
    const a = document.createElement('a');
    a.href = u;
    a.download = 'lembrete-treino-no-gas.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 3e4);
    A.mudaLembrete({ ativo: true });
    A.avisa(iphone ? 'Toque em “Adicionar tudo” para salvar no Calendário do iPhone!' : 'Arquivo de lembrete salvo! Abra para adicionar ao Calendário.');
  };

  return html`<div class="placa">
    <h2>Notificações</h2>
    <p class="nota">Receba avisos com a tela bloqueada quando amigos interagirem no Placar ou quando seu descanso zerar.</p>

    <div class="notif-bloco">
      ${precisaInstalar ? html`
        <p class="selo-estado st-aviso"><${Ico} n="sino" t=${18}/><span>No iPhone: instale na Tela de Início primeiro</span></p>
        <p class="nota">A Apple só libera notificações com tela bloqueada para apps salvos na Tela de Início (Compartilhar → Adicionar à Tela de Início).</p>
      ` : !podePush ? html`
        <p class="selo-estado st-aviso"><${Ico} n="sino" t=${18}/><span>Push indisponível neste navegador</span></p>
      ` : inscrito ? html`
        <p class="selo-estado st-ok"><${Ico} n="sino" t=${18}/><span>Ativas neste aparelho</span></p>
        <div class="linha-bt">
          <button type="button" class="bt gas compacto" disabled=${PUSH.ocupado} onClick=${testa}><${Ico} n="sino" t=${18}/>Enviar teste</button>
          <button type="button" class="bt linha compacto" disabled=${PUSH.ocupado} onClick=${desativa}>Desativar</button>
        </div>
      ` : html`
        <p class=${'selo-estado ' + (bloqueado ? 'st-perigo' : 'st-neutro')}><${Ico} n="sino" t=${18}/><span>${bloqueado ? 'Bloqueadas neste navegador' : 'Desativadas neste aparelho'}</span></p>
        ${!E.conta && html`<p class="nota">Entre com sua conta Google acima para vincular o push à sua conta.</p>`}
        <button type="button" class="bt gas" disabled=${PUSH.ocupado || !E.conta} onClick=${ativa}>
          <${Ico} n="sino" t=${20}/>${PUSH.ocupado ? 'Ativando…' : 'Ativar notificações push'}
        </button>
      `}
      ${PUSH.erro && html`<p class="erro" role="alert">${PUSH.erro}</p>`}
    </div>

    <${Chave} rotulo="Placar e amigos" nota="🔥 Dar gás, treino pago pelos amigos e novos amigos" ligado=${E.notifs.amigos} aoMudar=${v => A.mudaNotif({ amigos: v })}/>
    <${Chave} rotulo="Fim do descanso" nota="Avisa quando o cronômetro zera, mesmo fora do app" ligado=${E.notifs.descanso} aoMudar=${v => A.mudaNotif({ descanso: v })}/>
    <${Chave} rotulo="Lembrete de treino" nota="No horário e dias da sua ficha" ligado=${lemb.ativo} aoMudar=${v => A.mudaLembrete({ ativo: v })}/>

    ${lemb.ativo && html`<div class="lembrete-box">
      <div class="lembrete-linha">
        <label for="hora-lembrete">Horário do treino</label>
        <input id="hora-lembrete" type="time" value=${lemb.hora} onInput=${ev => A.mudaLembrete({ hora: ev.target.value })}/>
      </div>
      <div class="dias-lembrete" role="group" aria-label="Dias do lembrete">
        ${L.DIAS_CURTOS.map((d, idx) => html`<button key=${idx} type="button" class=${'dia-pill' + (dias.includes(idx) ? ' ativo' : '')} aria-pressed=${dias.includes(idx)} onClick=${() => alternaDia(idx)}>${d}</button>`)}
      </div>
      <button type="button" class="bt linha compacto" onClick=${salvaCalendario}><${Ico} n="relogio" t=${18}/>Adicionar lembrete fixo no Calendário</button>
      <p class="nota">Cria um alerta recorrente no ${iphone ? 'Calendário do iPhone (e Apple Watch)' : android ? 'Google Agenda do Android' : 'Calendário do aparelho'} que toca no horário mesmo sem internet.</p>
    </div>`}
  </div>`;
}

export function Ajustes() {
  const [ocupado, ocupar] = useState(''), [erro, deuErro] = useState('');
  const [pronta, poePronta] = useState(null);
  const exporta = async () => {
    ocupar('Montando a cópia'); deuErro('');
    let f = null; try { f = await A.montaBackup(); } catch (e) { console.error(e); deuErro('Não consegui montar a cópia. Tente de novo.'); }
    ocupar(''); if (f) await entrega(f);
  };
  const entrega = async f => {
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); poePronta(null); A.ajusta('copia', Date.now()); return; } catch (e) {
        if (e.name === 'AbortError') return;
        if (e.name === 'NotAllowedError' && !pronta) return poePronta(f);
      }
    }
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3e4);
    poePronta(null); A.ajusta('copia', Date.now()); A.avisa('Cópia salva nos downloads');
  };
  const importa = async ev => {
    const arq = ev.target.files[0]; ev.target.value = ''; if (!arq) return;
    deuErro(''); const { erro, j } = await A.leBackup(arq);
    if (erro) return deuErro(erro);
    const n = j.sessoes.length, p = j.pesagens?.length ?? 0, quando = new Date(j.em).toLocaleDateString('pt-BR');
    const resumo = `${n} ${n === 1 ? 'treino' : 'treinos'}, ${p} ${p === 1 ? 'pesagem' : 'pesagens'} e ${j.fotos.length} ${j.fotos.length === 1 ? 'foto' : 'fotos'}`;
    if (!await confirma({ titulo: 'Restaurar esta cópia?', texto: `É de ${quando}, com ${resumo}. Ele troca tudo que está neste aparelho.`, sim: 'Restaurar' })) return;
    ocupar('Restaurando');
    try { await A.aplicaBackup(j); aplicaTema(); A.avisa('Cópia restaurada'); } catch (e) { console.error(e); deuErro('Não consegui restaurar. Seus dados continuam como estavam.'); }
    ocupar('');
  };
  const zera = async () => { if (await confirma({ titulo: 'Apagar tudo?', texto: 'Ficha, treinos, pesagens, fotos e regulagens somem deste aparelho (e da nuvem, se estiver logado). Não dá para desfazer.', sim: 'Apagar tudo', perigo: true })) { await A.apagaTudo(); aplicaTema(); trocaRota('hoje'); } };
  const auto = E.ajustes.meta == null;
  const [n, conta] = useState(null);
  useEffect(() => { const ve = () => guardados().then(conta, () => {}); ve(); const t = setInterval(ve, 1500); return () => clearInterval(t); }, []);
  const u = E.conta;
  const estadoNuvem = E.nuvem.estado === 'sincronizado' ? 'Sincronizado na nuvem' : E.nuvem.estado === 'sincronizando' ? 'Sincronizando…' : E.nuvem.estado === 'erro' ? 'Falha na sincronização' : 'Desconectado';
  return html`<section class="tela-ajustes">
    <header class="barra"><button type="button" class="so-ico" aria-label="Voltar" onClick=${() => voltar('hoje')}><${Ico} n="volta"/></button><h1>Ajustes</h1><i></i></header>
    ${E.nuvem.ativo && html`<div class="placa">
      <h2>Perfil e conta Google</h2>
      ${u ? html`
        <div class="conta-cabeca" style="margin-top:10px">
          <${Avatar} nome=${A.nomePerfil() || u.email} foto=${A.fotoPerfil()} classe="grande"/>
          <div class="txt"><b>${A.nomePerfil() || 'Conta Google'}</b><small>${u.email}</small></div>
        </div>
        <p class=${'selo-estado st-' + (E.nuvem.estado === 'erro' ? 'perigo' : 'ok')} style="margin-top:10px"><${Ico} n="nuvem" t=${18}/><span>${estadoNuvem}</span></p>
        <p class="nota" style="margin-top:6px">Ficha, treinos, regulagens, peso/IMC e perfil sincronizam automaticamente. Peso e IMC continuam 100% privados.</p>
        ${E.nuvem.erro && html`<p class="erro" role="alert" style="margin-top:6px">${E.nuvem.erro}</p>`}
        <button type="button" class="bt gas" style="margin-top:10px" onClick=${() => abreFolha(FolhaEditarPerfil)}><${Ico} n="lapis"/>Editar nome e foto</button>
        <button type="button" class="bt perigo" style="margin-top:8px" onClick=${A.sairDaConta}><${Ico} n="sair"/>Sair da conta</button>
      ` : html`
        <p>Entre com sua conta Google para personalizar nome e foto, disputar no Placar com amigos e sincronizar tudo entre dispositivos.</p>
        <div style="margin-top:10px"><${BotaoGoogle} classe="bt gas"/></div>
        <button type="button" class="bt linha" style="margin-top:8px" onClick=${() => abreFolha(FolhaEditarPerfil)}><${Ico} n="lapis"/>Mudar nome e foto neste aparelho</button>
      `}
    </div>`}
    <${CartaoNotificacoes}/>
    <div class="placa"><h2>Peso e IMC (privado)</h2><p>Acompanhe seu peso, altura, meta e evolução no gráfico — só você vê estes dados.</p><a class="bt linha" style="margin-top:10px" href="#peso"><${Ico} n="peso"/>Abrir Peso e IMC</a></div>
    <div class="placa"><h2>Compartilhar o No Gás</h2><p>Envie o app para amigos já com o link e uma explicação do que ele faz.</p><button type="button" class="bt gas" style="margin-top:10px" onClick=${() => abreFolha(FolhaCompartilhar)}><${Ico} n="compartilhar"/>Compartilhar com amigos</button></div>
    <div class="placa"><h2>${iphone ? 'Apple Saúde e Fitness (iPhone)' : android ? 'Conexão Saúde e Fitness (Android)' : 'Saúde e Fitness (iPhone e Android)'}</h2><p>${iphone ? 'Envie seus treinos (para fechar os anéis) e seu peso ao app Saúde em 1 toque via Atalhos.' : android ? 'Exporte treinos (.tcx), histórico de peso (.csv) e abra Google Fit, Samsung Health ou Conexão Saúde.' : 'Sincronize treinos e peso com Apple Saúde (iPhone) ou Conexão Saúde / Google Fit / Samsung Health (Android).'}</p><button type="button" class="bt linha" style="margin-top:10px" onClick=${() => abreFolha(FolhaGuiaSaude)}><${Ico} n="coracao"/>Configurar sincronização</button></div>
    <div class="placa"><h2>Meta da semana</h2><${Passo} rotulo="treinos por semana" un=${A.meta() === 1 ? 'treino' : 'treinos'} min=${1} max=${7} valor=${A.meta() || null} aoMudar=${v => A.ajusta('meta', v)}/><p class="nota">${auto ? 'Segue o número de dias com ficha.' : html`<button type="button" class="bt texto" onClick=${() => A.ajusta('meta', null)}>Voltar a seguir a ficha</button>`}</p></div>
    <div class="placa"><h2>Sons e durante o treino</h2>
      <${Chave} rotulo="Sons de interação e descanso" nota=${iphone ? 'Toques, check-in, séries e descanso. Respeita o modo silencioso do iPhone.' : 'Toques, check-in, séries e fim do descanso. Respeita o modo silencioso do celular.'} ligado=${E.ajustes.som} aoMudar=${v => A.ajusta('som', v)}/>
      ${E.ajustes.som && html`<button type="button" class="bt texto" onClick=${() => somUi('checkin')}>Testar som de interação</button>`}
      ${temVibra && html`<${Chave} rotulo="Vibrar no fim do descanso" ligado=${E.ajustes.vibra} aoMudar=${v => A.ajusta('vibra', v)}/>`}
      ${temTela && html`<${Chave} rotulo="Manter a tela acesa" nota="Do check-in até concluir o treino" ligado=${E.ajustes.tela} aoMudar=${v => A.ajusta('tela', v)}/>`}</div>
    <div class="placa"><h2>Aparência</h2><${Opcoes} rotulo="Aparência" opcoes=${[['auto', 'Igual ao celular'], ['claro', 'Clara'], ['escuro', 'Escura']]} valor=${E.ajustes.tema} aoMudar=${v => { A.ajusta('tema', v); aplicaTema(); }}/></div>
    <div class="placa"><h2>Cópia de segurança</h2><p>Você também pode guardar uma cópia em arquivo JSON com ficha, treinos, pesagens e fotos das máquinas.</p>
      ${!E.guarda && html`<p class="erro">Este navegador não está guardando os dados. Eles somem quando você fechar.</p>`}
      ${pronta && html`<p>A cópia está pronta. Toque para escolher onde guardar.</p><button type="button" class="bt gas" onClick=${() => entrega(pronta)}><${Ico} n="sobe"/>Salvar a cópia</button>`}
      <div class="linha-bt"><button type="button" class="bt linha" disabled=${!!ocupado} onClick=${exporta}><${Ico} n="sobe"/>Guardar cópia</button><label class="bt linha"><${Ico} n="desce"/>Restaurar<input type="file" accept="application/json,.json" onChange=${importa}/></label></div>
      ${ocupado && html`<p class="nota" role="status">${ocupado}…</p>`}${erro && html`<p class="erro" role="alert">${erro}</p>`}</div>
    ${n != null && html`<div class="placa"><h2>Sem internet e atualizações</h2><p>${n >= DESENHOS.length ? 'Pronto: o app e todos os bonecos já estão no celular.' : `Guardando os bonecos no celular: ${Math.round(n / DESENHOS.length * 100)}%. Deixe o app aberto com internet até terminar.`}</p>
      <button type="button" class="bt linha compacto" style="margin-top:10px" onClick=${async () => { somUi('clique'); const ok = await A.checaAtualizacao(true); if (!E.versaoNova) A.avisa(ok ? 'Conferindo se há atualização…' : 'Você já está na versão mais recente.'); }}><${Ico} n="troca" t=${18}/>Procurar atualização agora</button>
    </div>`}
    ${!instalado() && (iphone || convite) && html`<div class="placa"><h2>Instalar</h2>${iphone ? html`<${InstalaIphone}/>` : html`<button type="button" class="bt linha" onClick=${instala}><${Ico} n="instala"/>Instalar no celular</button>`}</div>`}
    <div class="placa"><button type="button" class="bt texto" onClick=${() => abreFolha(Creditos)}>Créditos dos desenhos e da fonte</button><button type="button" class="bt perigo" onClick=${zera}><${Ico} n="lixo"/>Apagar tudo deste aparelho</button></div>
  </section>`;
}
const Creditos = () => html`<${Folha} titulo="Créditos"><p>Os bonecos são adaptados do Everkinetic, de Greg Priday e Frank Paczynski, sob a licença <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Mudanças: quadros alinhados, reenquadrados e vetorizados, traço uniforme e uma camada de cor. As versões daqui seguem a mesma licença.</p><p>Fonte Gabarito, da Naipe Foundry, sob a SIL Open Font License. Interface com Preact e htm; autenticação e nuvem com Firebase JS SDK (Apache 2.0).</p></${Folha}>`;
