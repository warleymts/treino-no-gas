// Regras do app, sem tela e sem banco: tudo aqui é testável com `node --test`.
import { POR_ID, GRUPOS_CURTOS } from './dados/exercicios.js';

/* ---------- datas (sempre no fuso do aparelho) ---------- */
const p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const somaDias = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
/** 0 = segunda ... 6 = domingo */
export const diaDaSemana = s => (deIso(s).getDay() + 6) % 7;
export const segundaDe = s => somaDias(s, -diaDaSemana(s));
export const diasEntre = (a, b) => Math.round((deIso(b) - deIso(a)) / 864e5);

export const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
export const DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const dataLonga = s => { const d = deIso(s); return `${DIAS[diaDaSemana(s)]}, ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`; };
export const dataCurta = s => { const d = deIso(s); return `${d.getDate()}/${d.getMonth() + 1}`; };
export const hora = ts => { const d = new Date(ts); return `${d.getHours()}:${p2(d.getMinutes())}`; };

/** Saudação pela hora do dia, usando o primeiro nome quando disponível */
export function saudacao(nome = '', horaAtual = new Date().getHours()) {
  const base = horaAtual >= 5 && horaAtual < 12 ? 'Bom dia' : horaAtual >= 12 && horaAtual < 18 ? 'Boa tarde' : 'Boa noite';
  const primeiro = String(nome ?? '').trim().split(/\s+/)[0];
  return primeiro ? `${base}, ${primeiro}` : base;
}

/** Mensagem pronta para compartilhar o No Gás com amigos */
export function mensagemCompartilhar(url = '') {
  const texto = [
    'Tô usando o No Gás para treinar e acompanhar meu peso!',
    '',
    'É grátis e funciona direto no celular (até sem internet):',
    '• Check-in e ficha de treino com boneco animado e foto das máquinas da sua academia',
    '• Descanso automático, carga sugerida, 1RM e calculadora de anilhas',
    '• Controle de peso e IMC para saber se está na faixa saudável',
    '• Mural do ano que pinta cada treino feito e sincroniza com sua conta Google',
  ].join('\n');
  const limpo = String(url ?? '').trim();
  return {
    titulo: 'No Gás — Check-in, ficha de treino e peso',
    texto,
    url: limpo,
    completo: limpo ? `${texto}\n\nTeste aqui: ${limpo}` : texto,
  };
}

/** Mensagem do cartão "Tá pago!" com resumo do treino e link do app */
export function mensagemPago({ nome = 'Treino', duracaoTxt = '', series = 0, vol = 0, sem = 0, meta = 0, seq = 0, rec = 0 } = {}, url = '') {
  const detalhes = [
    duracaoTxt,
    series > 0 ? `${series} ${series === 1 ? 'série' : 'séries'}` : '',
    vol > 0 ? `${mostra(Math.round(vol), 0)} kg` : '',
  ].filter(Boolean).join(' · ');
  const linha1 = `Tá pago! ${nome}${detalhes ? ` (${detalhes})` : ''}.`;
  const linha2 = meta > 0
    ? (sem >= meta ? `Meta da semana batida (${sem}/${meta})${seq > 1 ? ` · ${seq} semanas seguidas` : ''}!` : `${sem}/${meta} treinos na semana!`)
    : '';
  const linhaRec = rec > 0 ? `${rec} ${rec === 1 ? 'novo recorde pessoal' : 'novos recordes pessoais'}!` : '';
  const link = url.trim();
  const corpo = [linha1, linha2, linhaRec].filter(Boolean).join('\n');
  const chamada = link ? `Acompanhe seus treinos e peso no No Gás:\n${link}` : 'Registrado no No Gás.';
  return {
    titulo: 'Tá pago! — No Gás',
    texto: `${corpo}\n\n${chamada}`,
    url: link,
  };
}

/* ---------- Saúde e Fitness: detecção de dispositivo + iPhone (Atalhos) + Android (Conexão Saúde / Fit / Samsung) ---------- */
export const URL_CRIAR_ATALHO = 'shortcuts://create-shortcut';
export const URL_HEALTH_CONNECT = 'intent:#Intent;action=androidx.health.ACTION_HEALTH_CONNECT_SETTINGS;end';

/** Detecta a plataforma do aparelho ('ios' | 'android' | 'outro') */
export function detectaPlataforma(ua = '', platform = '', maxTouchPoints = 0) {
  if (/iPhone|iPad|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'outro';
}

/** Monta link intent:// para abrir app nativo no Android com fallback da Play Store */
export function urlAppAndroid(pacote) {
  const loja = encodeURIComponent(`https://play.google.com/store/apps/details?id=${pacote}`);
  return `intent://#Intent;package=${pacote};S.browser_fallback_url=${loja};end`;
}

const escapaXml = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Gera arquivo TCX padrão (compatível com Strava / Garmin / apps ligados à Conexão Saúde no Android) */
export function geraTcxTreino({ s, min = 45, kcal = 300, cardio = false, nota = '' } = {}) {
  const iniMs = s?.inicio && Number.isFinite(s.inicio) ? s.inicio : Date.now() - Math.max(1, min) * 6e4;
  const isoIni = new Date(iniMs).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const seg = Math.max(60, Math.round(Number(min) || 45) * 60);
  const cal = Math.max(1, Math.round(Number(kcal) || 200));
  const sport = cardio ? 'Running' : 'Other';
  const desc = escapaXml(nota || `${s?.nome || 'Treino'} — No Gás`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities>
    <Activity Sport="${sport}">
      <Id>${isoIni}</Id>
      <Lap StartTime="${isoIni}">
        <TotalTimeSeconds>${seg}</TotalTimeSeconds>
        <DistanceMeters>0</DistanceMeters>
        <Calories>${cal}</Calories>
        <Intensity>Active</Intensity>
        <TriggerMethod>Manual</TriggerMethod>
      </Lap>
      <Notes>${desc}</Notes>
    </Activity>
  </Activities>
</TrainingCenterDatabase>`;
}

/** Gera CSV das pesagens para importar ou guardar fora do app */
export function geraCsvPesagens(pesagens = [], alturaCm = null) {
  const linhas = ['data,peso_kg,imc,nota'];
  for (const p of pesagensOrdenadas(pesagens)) {
    const vImc = alturaCm ? imc(p.kg, alturaCm) : null;
    const obsLimpa = `"${String(p.obs ?? '').replace(/"/g, '""')}"`;
    linhas.push(`${p.dia},${p.kg.toFixed(1)},${vImc != null ? vImc.toFixed(1) : ''},${obsLimpa}`);
  }
  return linhas.join('\n');
}

/** Duração em minutos da sessão (usa tempo real ou estimativa se marcada manualmente) */
export function duracaoSessaoMin(s, meus = {}) {
  if (!s) return 45;
  if (!s.manual && s.fim && s.inicio && s.fim > s.inicio) {
    const m = Math.round((s.fim - s.inicio) / 6e4);
    if (m >= 1 && m <= 360) return m;
  }
  const itens = (s.itens ?? []).map(i => ({ ...i.alvo, ex: i.ex }));
  return itens.length ? estimativa(itens, meus) : 45;
}

/** Estimativa simples de calorias ativas por MET (musculação ~5 METs, cardio ~7,5 METs) */
export function caloriasEstimadas(min, pesoKg = 75, cardio = false) {
  const m = Math.max(1, Number(min) || 0);
  const kg = pesoKg >= 25 && pesoKg <= 300 ? pesoKg : 75;
  return Math.round((cardio ? 7.5 : 5) * kg * (m / 60));
}

/** URL para disparar o Atalho de treino no iPhone passando a duração em minutos */
export function urlAtalhoTreino(min, nomeAtalho = 'No Gas Treino') {
  const m = Math.max(1, Math.round(Number(min) || 30));
  return `shortcuts://run-shortcut?name=${encodeURIComponent(nomeAtalho)}&input=text&text=${encodeURIComponent(String(m))}`;
}

/** URL para disparar o Atalho de peso no iPhone passando o peso em kg */
export function urlAtalhoPeso(kg, { nomeAtalho = 'No Gas Peso', ponto = false } = {}) {
  const v = Math.round(Number(kg) * 10) / 10;
  const txt = ponto ? String(v) : String(v).replace('.', ',');
  return `shortcuts://run-shortcut?name=${encodeURIComponent(nomeAtalho)}&input=text&text=${encodeURIComponent(txt)}`;
}

/** Lê peso enviado por Atalho do iPhone (?kg=80.2 ou #peso?kg=80,2) */
export function lePesoDaUrl(search = '', hash = '') {
  const fontes = [search, hash.includes('?') ? hash.slice(hash.indexOf('?')) : ''];
  for (const f of fontes) {
    if (!f) continue;
    const raw = new URLSearchParams(f).get('kg');
    if (raw == null) continue;
    const limpo = raw.replace(/[^\d.,]/g, '');
    const n = num(limpo);
    if (n != null && n >= 20 && n <= 400) return Math.round(n * 10) / 10;
  }
  return null;
}

/* ---------- Placar entre amigos (semanal, campeão do mês e mural Tá pago!) ---------- */
const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Gera código curto e fácil de ditar, ex.: GAS-7K2MP */
export function geraCodigoAmigo(rand = Math.random) {
  let out = '';
  for (let i = 0; i < 5; i++) out += ALFABETO_CODIGO[Math.floor(rand() * ALFABETO_CODIGO.length)];
  return `GAS-${out}`;
}

/** Normaliza código digitado/colado pelo usuário; aceita com ou sem prefixo GAS- */
export function normalizaCodigoAmigo(txt = '') {
  const limpo = String(txt).toUpperCase().replace(/[^A-Z0-9-]/g, '').replace(/^-+|-+$/g, '');
  if (!limpo) return '';
  const comPrefixo = limpo.startsWith('GAS-') ? limpo : (limpo.length === 5 && !limpo.includes('-') ? `GAS-${limpo}` : limpo);
  return /^[A-Z0-9-]{4,16}$/.test(comPrefixo) ? comPrefixo : '';
}

/** Lê código de convite de amigo na URL (?amigo=GAS-XXXXX ou #placar?amigo=GAS-XXXXX) */
export function leConviteDaUrl(search = '', hash = '') {
  const fontes = [search, hash.includes('?') ? hash.slice(hash.indexOf('?')) : ''];
  for (const f of fontes) {
    if (!f) continue;
    const raw = new URLSearchParams(f).get('amigo');
    if (!raw) continue;
    const cod = normalizaCodigoAmigo(raw);
    if (cod) return cod;
  }
  return null;
}

/** Extrai um código de amigo de texto colado (código puro, link ou mensagem inteira do WhatsApp) */
export function extraiCodigoDeTexto(txt = '') {
  const s = String(txt ?? '').trim();
  if (!s) return '';
  const porRegex = s.match(/\bGAS-[A-Z0-9]{4,12}\b/i);
  if (porRegex) return normalizaCodigoAmigo(porRegex[0]);
  const porUrl = s.match(/[?&]amigo=([A-Z0-9-]{4,16})/i);
  if (porUrl) return normalizaCodigoAmigo(porUrl[1]);
  return normalizaCodigoAmigo(s);
}

/** Retorna YYYY-MM do mês anterior a hojeIso (YYYY-MM-DD) */
export function mesAnteriorIso(hojeIso) {
  const ano = Number(hojeIso.slice(0, 4)), mes = Number(hojeIso.slice(5, 7)) - 1;
  const d = new Date(ano, mes - 1, 1, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Calcula resumo social do usuário (sem peso/IMC ou dados sensíveis) para publicar em /perfis/{uid} */
export function resumoSocial(sessoes = [], metaSem = 0, hojeIso = iso(new Date())) {
  const concluidas = (sessoes ?? []).filter(s => s && (s.fim != null || s.manual));
  const diasUnicos = new Set(concluidas.map(s => s.dia).filter(Boolean));
  const semId = segundaDe(hojeIso);
  const mesId = hojeIso.slice(0, 7);
  const mesAntId = mesAnteriorIso(hojeIso);
  let semanaDias = 0, mesDias = 0, mesAntDias = 0;
  for (const dia of diasUnicos) {
    if (segundaDe(dia) === semId) semanaDias++;
    if (dia.startsWith(mesId)) mesDias++;
    if (dia.startsWith(mesAntId)) mesAntDias++;
  }
  const m = Number.isInteger(metaSem) && metaSem >= 0 && metaSem <= 7 ? metaSem : 0;
  return {
    meta: m,
    semanaId: semId,
    semanaDias: Math.min(7, semanaDias),
    mesId,
    mesDias: Math.min(31, mesDias),
    mesAntId,
    mesAntDias: Math.min(31, mesAntDias),
    sequencia: Math.min(500, sequencia(concluidas, m, hojeIso)),
  };
}

/** Ajusta contagens semanais e mensais de um perfil para a data atual (virada automática sem backend) */
export function efetivoSocial(perfil, hojeIso = iso(new Date())) {
  const semAtual = segundaDe(hojeIso);
  const mesAtual = hojeIso.slice(0, 7);
  const mesAnt = mesAnteriorIso(hojeIso);
  const meta = Math.max(0, Math.min(7, Number(perfil?.meta) || 0));
  const semanaDias = perfil?.semanaId === semAtual ? Math.max(0, Math.min(7, Number(perfil.semanaDias) || 0)) : 0;
  const mesDias = perfil?.mesId === mesAtual ? Math.max(0, Math.min(31, Number(perfil.mesDias) || 0)) : 0;
  let mesAntDias = 0;
  if (perfil?.mesId === mesAtual && perfil?.mesAntId === mesAnt) mesAntDias = Math.max(0, Math.min(31, Number(perfil.mesAntDias) || 0));
  else if (perfil?.mesId === mesAnt) mesAntDias = Math.max(0, Math.min(31, Number(perfil.mesDias) || 0));
  const pctMeta = meta > 0 ? Math.min(1, semanaDias / meta) : (semanaDias > 0 ? 1 : 0);
  const bateuMeta = meta > 0 && semanaDias >= meta;
  const sequenciaAtiva = perfil?.semanaId === semAtual || (perfil?.semanaId && somaDias(perfil.semanaId, 7) === semAtual)
    ? Math.max(0, Number(perfil.sequencia) || 0)
    : 0;
  return { ...perfil, meta, semanaDias, mesDias, mesAntDias, pctMeta, bateuMeta, sequenciaAtiva };
}

/** Placar da semana ("Quem tá no gás?"): ordena por treinos na semana, % da meta e constância */
export function rankingSemanal(perfis = [], hojeIso = iso(new Date())) {
  return perfis
    .filter(Boolean)
    .map(p => efetivoSocial(p, hojeIso))
    .sort((a, b) =>
      (b.semanaDias - a.semanaDias)
      || (Number(b.bateuMeta) - Number(a.bateuMeta))
      || (b.pctMeta - a.pctMeta)
      || (b.mesDias - a.mesDias)
      || (b.sequenciaAtiva - a.sequenciaAtiva)
      || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR')
    );
}

/** Campeão do mês: pódio do mês atual + campeão do mês anterior */
export function rankingMensal(perfis = [], hojeIso = iso(new Date())) {
  const mesAtual = hojeIso.slice(0, 7);
  const mesAnterior = mesAnteriorIso(hojeIso);
  const lista = perfis.filter(Boolean).map(p => efetivoSocial(p, hojeIso));
  const podio = [...lista].sort((a, b) =>
    (b.mesDias - a.mesDias)
    || (b.semanaDias - a.semanaDias)
    || (b.sequenciaAtiva - a.sequenciaAtiva)
    || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR')
  );
  const anteriores = [...lista]
    .filter(p => p.mesAntDias > 0)
    .sort((a, b) => (b.mesAntDias - a.mesAntDias) || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
  return {
    mesAtual,
    mesAnterior,
    podio,
    campeaoAnterior: anteriores[0] ?? null,
  };
}

/** Texto curto de tempo relativo para o mural "Tá pago!" */
export function tempoRelativo(ms, agora = Date.now()) {
  const diff = Math.max(0, agora - (Number(ms) || 0));
  const min = Math.floor(diff / 6e4);
  if (min < 2) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const dias = Math.floor(h / 24);
  if (dias === 1) return 'ontem';
  if (dias < 7) return `há ${dias} dias`;
  return dataCurta(iso(new Date(ms)));
}

/** Mensagem de convite para adicionar amigo no Placar */
export function mensagemConviteAmigo(codigo, urlBase = '', nome = '') {
  const link = urlBase ? `${urlBase.replace(/#.*$/, '').replace(/\?.*$/, '')}?amigo=${encodeURIComponent(codigo)}#placar` : '';
  const quem = nome ? nome.trim().split(/\s+/)[0] : '';
  const titulo = 'Entra no meu Placar no No Gás!';
  const texto = quem
    ? `${quem} te chamou para disputar constância de treino no No Gás!\n\nCódigo do convite: ${codigo}\n(Se já usa o app na Tela de Início, copie o código e cole em Placar → Pôr código, ou abra o link abaixo:)`
    : `Bora disputar constância de treino no No Gás!\n\nCódigo do convite: ${codigo}\n(Se já usa o app na Tela de Início, copie o código e cole em Placar → Pôr código, ou abra o link abaixo:)`;
  return { titulo, texto, link, completo: link ? `${texto}\n${link}` : texto };
}

/* ---------- lembrete de treino (.ics recorrente + checagem do dia) ---------- */
const BYDAY_ICS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** Gera arquivo .ics de lembrete semanal recorrente para Apple Calendário (iPhone) e Google Agenda (Android) */
export function geraIcsLembrete({ hora = '18:00', dias = [0, 2, 4], url = '', titulo = 'Hora do treino — No Gás', hojeIso = iso(new Date()) } = {}) {
  const m = String(hora || '18:00').match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  const hh = m ? m[1] : '18', mm = m ? m[2] : '00';
  const validos = [...new Set((dias ?? []).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort();
  const escolhidos = validos.length ? validos : [0, 2, 4];
  const hojeDia = diaDaSemana(hojeIso);
  let delta = escolhidos.find(d => d >= hojeDia) - hojeDia;
  if (!Number.isFinite(delta)) delta = 7 - hojeDia + escolhidos[0];
  const inicioIso = somaDias(hojeIso, delta).replace(/-/g, '');
  const dtStart = `${inicioIso}T${hh}${mm}00`;
  const fimMin = Number(hh) * 60 + Number(mm) + 45;
  const fH = p2(Math.floor((fimMin % 1440) / 60)), fM = p2(fimMin % 60);
  const dtEnd = `${inicioIso}T${fH}${fM}00`;
  const byday = escolhidos.map(d => BYDAY_ICS[d]).join(',');
  const limpoUrl = String(url || '').trim();
  const desc = limpoUrl ? `Bora abrir o gás e fazer o check-in de hoje!\\n${limpoUrl}` : 'Bora abrir o gás e fazer o check-in de hoje no No Gás!';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//No Gas//Lembrete de Treino//PT',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:lembrete-treino-${inicioIso}-${hh}${mm}@nogas`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${byday}`,
    `SUMMARY:${titulo}`,
    `DESCRIPTION:${desc}`,
    ...(limpoUrl ? [`URL:${limpoUrl}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0M',
    'DESCRIPTION:Hora do treino! Abra o No Gás e faça seu check-in.',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/** Verifica se o lembrete configurado já passou do horário hoje e ainda não houve check-in */
export function lembretePendenteHoje(lembrete, sessoes = [], hojeIso = iso(new Date()), agora = new Date()) {
  if (!lembrete?.ativo) return false;
  const dias = Array.isArray(lembrete.dias) ? lembrete.dias : [];
  if (!dias.includes(diaDaSemana(hojeIso))) return false;
  if ((sessoes ?? []).some(s => s && s.dia === hojeIso)) return false;
  const m = String(lembrete.hora || '').match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!m) return false;
  const alvoMin = Number(m[1]) * 60 + Number(m[2]);
  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  return agoraMin >= alvoMin;
}

/** Semanas do mês (segunda a domingo); null fora do mês. mes: 0 a 11 */
export function gradeDoMes(ano, mes) {
  const n = new Date(ano, mes + 1, 0).getDate();
  const vazio = (new Date(ano, mes, 1, 12).getDay() + 6) % 7;
  const c = Array(vazio).fill(null);
  for (let d = 1; d <= n; d++) c.push(`${ano}-${p2(mes + 1)}-${p2(d)}`);
  while (c.length % 7) c.push(null);
  return c;
}

/* ---------- números ---------- */
/** "12,5" ou "12.5" -> 12.5; vazio ou inválido -> null */
export function num(t) {
  if (typeof t === 'number') return Number.isFinite(t) ? t : null;
  const s = String(t ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n < 1e5 ? n : null;
}
export const mostra = (n, casas = 2) => n == null ? '' : n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
export const relogio = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${p2(s % 60)}`; };
export const duracao = min => {
  min = Math.max(1, Math.round(min));
  return min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`;
};
/** "10-12", "10 a 12", "12" -> [10, 12] */
export function faixa(t) {
  const n = String(t ?? '').match(/\d+/g);
  if (!n) return null;
  const a = Number(n[0]), b = Number(n[1] ?? n[0]);
  return [Math.min(a, b), Math.max(a, b)];
}
export const passoKg = (equip, kg) => equip === 'h' ? (kg != null && kg >= 10 ? 2 : 1) : equip === 'm' ? 5 : equip === 'p' ? 2.5 : 2;

/* ---------- peso e IMC (OMS) ---------- */
/** IMC = peso(kg) / altura(m)^2, arredondado em 1 casa */
export function imc(kg, alturaCm) {
  if (!(kg > 0 && alturaCm >= 50 && alturaCm <= 260)) return null;
  const m = alturaCm / 100;
  return Math.round((kg / (m * m)) * 10) / 10;
}

/** Classificação clara segundo a OMS (responde se está acima do peso ou não) */
export function classificaImc(v) {
  if (v == null || !Number.isFinite(v) || v <= 0) return null;
  if (v < 18.5) return { chave: 'abaixo', rotulo: 'Abaixo do peso', detalhe: 'IMC abaixo de 18,5', acima: false, estado: 'aviso' };
  if (v < 25) return { chave: 'normal', rotulo: 'Peso saudável', detalhe: 'Dentro da faixa ideal (18,5 a 24,9)', acima: false, estado: 'ok' };
  if (v < 30) return { chave: 'sobrepeso', rotulo: 'Acima do peso', detalhe: 'Sobrepeso (IMC 25 a 29,9)', acima: true, estado: 'aviso' };
  if (v < 35) return { chave: 'obesidade1', rotulo: 'Acima do peso', detalhe: 'Obesidade grau I (IMC 30 a 34,9)', acima: true, estado: 'perigo' };
  if (v < 40) return { chave: 'obesidade2', rotulo: 'Acima do peso', detalhe: 'Obesidade grau II (IMC 35 a 39,9)', acima: true, estado: 'perigo' };
  return { chave: 'obesidade3', rotulo: 'Acima do peso', detalhe: 'Obesidade grau III (IMC 40 ou mais)', acima: true, estado: 'perigo' };
}

/** Faixa de peso saudável (IMC 18,5 a 24,9) para a altura em cm */
export function faixaSaudavelKg(alturaCm) {
  if (!(alturaCm >= 50 && alturaCm <= 260)) return null;
  const m2 = (alturaCm / 100) ** 2;
  return { min: Math.round(18.5 * m2 * 10) / 10, max: Math.round(24.9 * m2 * 10) / 10 };
}

/** Quanto falta (em kg) para entrar na faixa saudável */
export function distanciaFaixaKg(kg, alturaCm) {
  const f = faixaSaudavelKg(alturaCm);
  if (!f || !(kg > 0)) return null;
  if (kg > f.max) return { direcao: 'acima', delta: Math.round((kg - f.max) * 10) / 10, alvo: f.max };
  if (kg < f.min) return { direcao: 'abaixo', delta: Math.round((f.min - kg) * 10) / 10, alvo: f.min };
  return { direcao: 'dentro', delta: 0, alvo: kg };
}

export const pesagensOrdenadas = ps => [...(ps ?? [])].sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : (a.criadoEm ?? 0) - (b.criadoEm ?? 0));

/** Evolução de peso (um ponto por dia, pegando o último registro daquele dia) */
export function evolucaoPeso(ps) {
  const porDia = new Map();
  for (const p of pesagensOrdenadas(ps)) if (p.kg > 0) porDia.set(p.dia, p.kg);
  return [...porDia.entries()].map(([dia, v]) => ({ dia, v }));
}

/** Variação em kg nos últimos N dias (compara o mais recente com o registro de referência no período) */
export function variacaoPeso(ps, dias, hoje) {
  const pts = evolucaoPeso(ps);
  if (pts.length < 2) return null;
  const ultimo = pts.at(-1);
  const limite = somaDias(hoje ?? ultimo.dia, -dias);
  const anteriores = pts.slice(0, -1);
  const base = anteriores.filter(p => p.dia <= limite).at(-1) ?? anteriores.find(p => p.dia >= limite);
  if (!base) return null;
  return { delta: Math.round((ultimo.v - base.v) * 10) / 10, de: base.dia, ate: ultimo.dia };
}

/* ---------- força e anilhas ---------- */
/** 1RM estimado pela fórmula de Epley (válido até 15 repetições) */
export function umRm(kg, reps) {
  if (!(kg > 0) || !(reps >= 1)) return null;
  if (reps === 1) return Math.round(kg * 10) / 10;
  if (reps > 15) return null;
  return Math.round(kg * (1 + reps / 30) * 10) / 10;
}

/** Calcula quantas anilhas colocar de cada lado da barra */
export function calculaAnilhas(totalKg, barraKg = 20, disponiveis = [20, 15, 10, 5, 2.5, 1.25]) {
  if (!(totalKg > 0) || totalKg < barraKg) return { porLado: 0, placas: [], resto: 0, menorQueBarra: totalKg > 0 && totalKg < barraKg };
  const porLado = Math.round(((totalKg - barraKg) / 2) * 100) / 100;
  let falta = porLado;
  const placas = [];
  for (const p of disponiveis) {
    const qtd = Math.floor((falta + 1e-6) / p);
    if (qtd > 0) { placas.push({ kg: p, qtd }); falta = Math.round((falta - qtd * p) * 100) / 100; }
  }
  return { porLado, placas, resto: falta > 0.01 ? falta : 0, menorQueBarra: false };
}

/* ---------- exercícios ---------- */
export const acha = (id, meus = {}) => POR_ID.get(id) ?? meus[id] ?? { id, nome: 'Exercício apagado', grupo: '', equip: 'm', tipo: 'c', semDesenho: true, quadros: 0, ajuda: [], outros: [], dicas: [] };
export const simples = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Busca por palavras soltas, sem acento, no nome, apelidos e músculo */
export function busca(lista, texto, grupos) {
  const ps = simples(texto).split(' ').filter(Boolean);
  if (!ps.length) return lista;
  const nota = e => {
    const nome = simples(e.nome), tudo = `${nome} ${simples(e.outros.join(' '))} ${simples(grupos[e.grupo])}`;
    if (!ps.every(p => tudo.includes(p))) return -1;
    return (nome.startsWith(ps[0]) ? 4 : 0) + (ps.every(p => nome.includes(p)) ? 2 : 0);
  };
  return lista.map((e, i) => [nota(e), i, e]).filter(x => x[0] >= 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[2]);
}
/** Trocas possíveis quando a máquina está ocupada: mesmo músculo, mesmo tipo primeiro */
export const parecidos = (ex, lista) => lista.filter(e => e.id !== ex.id && e.grupo === ex.grupo)
  .sort((a, b) => (b.tipo === ex.tipo) - (a.tipo === ex.tipo) || (b.equip === ex.equip) - (a.equip === ex.equip));

/* ---------- ficha ---------- */
export const fichaVazia = () => ({ dias: Array.from({ length: 7 }, () => ({ nome: '', itens: [] })) });
export function itemNovo(ex, k, extra = {}) {
  const base = { k, ex: ex.id, series: 3, desc: 60, obs: '' };
  if (ex.tipo === 'a') return { ...base, series: 1, desc: 0, min: 20, ...extra };
  if (ex.tipo === 't') return { ...base, seg: 30, ...extra };
  return { ...base, reps: ex.tipo === 'r' ? '12' : '10-12', kg: null, ...extra };
}
/** Nome automático do dia pelos músculos: "Peito e tríceps" */
export function nomeSugerido(itens, meus) {
  const cont = new Map();
  for (const i of itens) { const g = GRUPOS_CURTOS[acha(i.ex, meus).grupo]; if (g) cont.set(g, (cont.get(g) ?? 0) + 1); }
  if (!cont.size) return '';
  const so = [...cont.keys()].filter(g => g !== 'cardio' && g !== 'abdômen' && g !== 'panturrilha');
  const gs = so.length ? so : [...cont.keys()];
  if (gs.length > 3) return 'Corpo todo';
  const t = gs.length > 1 ? `${gs.slice(0, -1).join(', ')} e ${gs.at(-1)}` : gs[0];
  return t[0].toUpperCase() + t.slice(1);
}
export const nomeDoDia = (dia, meus) => dia.nome.trim() || nomeSugerido(dia.itens, meus);
/** Texto curto da meta: "3 × 10 a 12", "3 × 30 s", "20 min" */
export function textoAlvo(it, ex) {
  if (ex.tipo === 'a') return `${it.min ?? 20} min`;
  if (ex.tipo === 't') return `${it.series} × ${it.seg ?? 30} s`;
  const f = faixa(it.reps);
  return `${it.series} × ${f ? (f[0] === f[1] ? f[0] : `${f[0]} a ${f[1]}`) : (it.reps || '12')}`;
}
/** Tempo previsto em minutos: execução + descanso + troca de aparelho */
export function estimativa(itens, meus) {
  let s = 0;
  for (const it of itens) {
    const ex = acha(it.ex, meus);
    if (ex.tipo === 'a') { s += (it.min ?? 20) * 60 + 60; continue; }
    s += it.series * ((ex.tipo === 't' ? it.seg ?? 30 : 40) + (it.desc ?? 60)) + 60;
  }
  return Math.max(5, Math.round(s / 60 / 5) * 5);
}

/* ---------- treinos feitos ---------- */
export const seriesFeitas = s => s.itens.reduce((n, i) => n + i.series.length, 0);
export const completo = it => it.series.length >= it.alvo.series;
export const ordenadas = ss => [...ss].sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : a.inicio - b.inicio);
export const ultimoToque = s => Math.max(s.inicio, s.fim ?? 0, ...s.itens.flatMap(i => i.series.map(x => x.em ?? 0)));
/** Treino em aberto que ainda vale: do dia, ou virando a meia-noite (até 5 h parado) */
export function emAberto(ss, hoje, agora) {
  return ss.find(s => s.fim == null && !s.manual && (s.dia === hoje || agora - ultimoToque(s) < 5 * 36e5)) ?? null;
}
/** Treinos esquecidos abertos em outro dia: fecha na hora da última série */
export const esquecidas = (ss, hoje, agora) => ss.filter(s => s.fim == null && !s.manual && s !== emAberto(ss, hoje, agora));

/** Última vez que fez o exercício (fora a sessão atual) */
export function ultimaVez(ss, ex, foraDe) {
  const o = ordenadas(ss);
  for (let i = o.length - 1; i >= 0; i--) {
    if (o[i].id === foraDe) continue;
    const it = o[i].itens.find(x => x.ex === ex && x.series.length);
    if (it) return { dia: o[i].dia, series: it.series, alvo: it.alvo };
  }
  return null;
}
/** Valores que já vêm preenchidos na próxima série */
export function sugestao(it, ex, ultima) {
  const n = it.series.length, feita = it.series.at(-1), antes = ultima?.series[Math.min(n, (ultima?.series.length ?? 1) - 1)];
  const f = faixa(it.alvo.reps);
  if (ex.tipo === 'a') return { min: feita?.min ?? antes?.min ?? it.alvo.min ?? 20, km: feita?.km ?? antes?.km ?? null };
  if (ex.tipo === 't') return { seg: feita?.seg ?? antes?.seg ?? it.alvo.seg ?? 30 };
  return { kg: feita?.kg ?? antes?.kg ?? it.alvo.kg ?? null, reps: antes?.reps ?? f?.[1] ?? feita?.reps ?? 12 };
}
export function textoSerie(x, ex) {
  if (ex.tipo === 'a') return [x.min != null && `${mostra(x.min)} min`, x.km && `${mostra(x.km)} km`].filter(Boolean).join(', ');
  if (ex.tipo === 't') return `${x.seg} s`;
  return x.kg ? `${mostra(x.kg)} kg × ${x.reps}` : `${x.reps} rep.`;
}
/** Junta séries iguais: "3 séries de 40 kg × 12" vira "40 kg × 12, 12, 10" */
export function resumoSeries(ss, ex) {
  if (ex.tipo === 'a' || ex.tipo === 't') return ss.map(x => textoSerie(x, ex)).join(', ');
  const g = [];
  for (const x of ss) { const u = g.at(-1); if (u && (u.kg || 0) === (x.kg || 0)) u.r.push(x.reps); else g.push({ kg: x.kg, r: [x.reps] }); }
  return g.map(u => u.kg ? `${mostra(u.kg)} kg × ${u.r.join(', ')}` : `${u.r.join(', ')} rep.`).join('; ');
}
/** Fechou todas as séries no topo da faixa na última vez? Então dá para pensar em subir a carga */
export function podeSubir(ultima) {
  const f = faixa(ultima?.alvo?.reps);
  return !!f && ultima.series.length >= (ultima.alvo.series ?? 1) && ultima.series.every(x => x.kg > 0 && x.reps >= f[1]);
}
export const volume = s => s.itens.reduce((t, i) => t + i.series.reduce((v, x) => v + (x.kg || 0) * (x.reps || 0), 0), 0);
/** Medida de evolução: carga máxima, ou repetições, segundos, minutos */
export function medida(series, ex) {
  const m = k => Math.max(0, ...series.map(x => x[k] || 0));
  if (ex.tipo === 'a') return series.reduce((t, x) => t + (x.min || 0), 0);
  if (ex.tipo === 't') return m('seg');
  return m('kg') || (ex.tipo === 'r' ? m('reps') : 0);
}
export const unidade = (ex, comCarga = true) => ex.tipo === 'a' ? 'min' : ex.tipo === 't' ? 's' : ex.tipo === 'r' && !comCarga ? 'rep.' : 'kg';
export function evolucao(ss, ex) {
  const c = ordenadas(ss).flatMap(s => { const x = s.itens.filter(i => i.ex === ex.id).flatMap(i => i.series); return x.length ? [{ dia: s.dia, series: x }] : []; });
  const comCarga = c.some(p => p.series.some(x => x.kg > 0));
  const usa = ex.tipo === 'r' && !comCarga ? 'reps' : null;
  return { comCarga, pontos: c.map(p => ({ dia: p.dia, v: usa ? Math.max(...p.series.map(x => x.reps || 0)) : ex.tipo === 'r' ? Math.max(...p.series.map(x => x.kg || 0)) : medida(p.series, ex) })).filter(p => p.v > 0) };
}
/** Exercícios em que a sessão bateu a maior marca anterior (carga, repetições, tempo ou cardio — precisa ter histórico) */
export function recordes(s, ss, meus) {
  const antes = ss.filter(o => o.id !== s.id && (o.dia < s.dia || (o.dia === s.dia && o.inicio < s.inicio)));
  const vistos = new Set();
  return s.itens.filter(i => {
    if (!i.series.length || vistos.has(i.ex)) return false;
    const ex = acha(i.ex, meus);
    const anteriores = antes.flatMap(o => o.itens.filter(x => x.ex === i.ex).map(x => x.series)).filter(a => a.length);
    if (!anteriores.length) return false;
    const atual = medida(i.series, ex);
    const melhorAntes = Math.max(0, ...anteriores.map(a => medida(a, ex)));
    if (melhorAntes > 0 && atual > melhorAntes) { vistos.add(i.ex); return true; }
    return false;
  }).map(i => i.ex);
}

/** Maiores marcas pessoais (PRs) de todos os tempos por exercício */
export function melhoresRecordes(ss, meus) {
  const mapa = new Map();
  for (const s of ordenadas(ss)) {
    for (const i of s.itens) {
      if (!i.series.length) continue;
      const ex = acha(i.ex, meus);
      const v = medida(i.series, ex);
      if (!(v > 0)) continue;
      const comCarga = i.series.some(x => x.kg > 0);
      const melhorRm = Math.max(0, ...i.series.map(x => umRm(x.kg, x.reps) || 0));
      const prev = mapa.get(i.ex);
      if (!prev || v > prev.valor || (v === prev.valor && melhorRm > prev.umRm)) {
        mapa.set(i.ex, { ex: i.ex, nome: ex.nome, valor: v, un: unidade(ex, comCarga), dia: s.dia, umRm: melhorRm || null });
      }
    }
  }
  return [...mapa.values()].sort((a, b) => b.dia.localeCompare(a.dia));
}

/* ---------- painel ---------- */
export const diasTreinados = ss => new Set(ss.map(s => s.dia));
export function treinosNaSemana(ss, dia) {
  const a = segundaDe(dia), b = somaDias(a, 6);
  return [...diasTreinados(ss)].filter(d => d >= a && d <= b).length;
}
/** Semanas seguidas batendo a meta. A semana atual só soma quando fecha; antes disso não quebra. */
export function sequencia(ss, meta, hoje) {
  if (!meta) return 0;
  const cont = new Map();
  for (const d of diasTreinados(ss)) { const k = segundaDe(d); cont.set(k, (cont.get(k) ?? 0) + 1); }
  let k = segundaDe(hoje), n = 0;
  if ((cont.get(k) ?? 0) >= meta) n++;
  for (k = somaDias(k, -7); (cont.get(k) ?? 0) >= meta; k = somaDias(k, -7)) n++;
  return n;
}
/** Dias em que a meta da semana foi batida: no máximo um azulejo amarelo por linha do mural */
export function diasDeMeta(ss, meta) {
  const cont = new Map(), r = new Set();
  for (const d of [...diasTreinados(ss)].sort()) { const k = segundaDe(d), n = (cont.get(k) ?? 0) + 1; cont.set(k, n); if (n === meta) r.add(d); }
  return r;
}
/** Quantas semanas do ano bateram a meta (a semana conta no ano da sua quinta-feira) */
export const semanasNaMeta = (ss, meta, ano) => [...diasDeMeta(ss, meta)].filter(d => somaDias(segundaDe(d), 3).startsWith(ano + '-')).length;
export function porSemana(ss, hoje, n = 12) {
  const d = diasTreinados(ss), r = [];
  for (let i = n - 1; i >= 0; i--) {
    const a = somaDias(segundaDe(hoje), -7 * i), b = somaDias(a, 6);
    r.push({ semana: a, n: [...d].filter(x => x >= a && x <= b).length });
  }
  return r;
}
export function seriesPorGrupo(ss, de, ate, meus) {
  const m = new Map();
  for (const s of ss) if (s.dia >= de && s.dia <= ate) for (const i of s.itens) {
    const ex = acha(i.ex, meus);
    if (ex.tipo === 'a' || !ex.grupo || !i.series.length) continue;
    m.set(ex.grupo, (m.get(ex.grupo) ?? 0) + i.series.length);
  }
  return [...m].map(([grupo, n]) => ({ grupo, n })).sort((a, b) => b.n - a.n);
}
export function duracaoMedia(ss) {
  const t = ss.filter(s => !s.manual && s.fim && seriesFeitas(s) > 0).map(s => (s.fim - s.inicio) / 6e4).filter(m => m >= 3 && m <= 300);
  return t.length ? t.reduce((a, b) => a + b, 0) / t.length : null;
}
/** Exercícios já feitos, do mais frequente para o menos */
export function maisFeitos(ss) {
  const m = new Map();
  for (const s of ss) for (const i of s.itens) if (i.series.length) m.set(i.ex, (m.get(i.ex) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}

/* ---------- backup ---------- */
/** Lembra da cópia a cada 12 treinos sem guardar (perto de um mês) */
export const pedeCopia = (ss, ultima) => ss.filter(s => s.inicio > (ultima ?? 0)).length >= 12;
export function confereBackup(j) {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(j) || j.app !== 'no-gas') return 'Este arquivo não é uma cópia do No Gás.';
  if (!(j.versao >= 1 && j.versao <= 2)) return 'Esta cópia é de uma versão mais nova do app. Atualize o app e tente de novo.';
  if (!obj(j.plano) || !Array.isArray(j.plano.dias) || j.plano.dias.length !== 7 || !j.plano.dias.every(d => obj(d) && typeof d.nome === 'string' && Array.isArray(d.itens) && d.itens.every(i => obj(i) && typeof i.ex === 'string' && typeof i.k === 'string'))) return 'A cópia está incompleta: a ficha não abriu.';
  const serie = x => obj(x) && ['kg', 'reps', 'seg', 'min', 'km', 'em'].every(k => x[k] == null || Number.isFinite(x[k]));
  if (!Array.isArray(j.sessoes) || !j.sessoes.every(s => obj(s) && typeof s.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(s.dia) && Number.isFinite(s.inicio) && Array.isArray(s.itens) && s.itens.every(i => obj(i) && typeof i.ex === 'string' && obj(i.alvo) && Array.isArray(i.series) && i.series.every(serie)))) return 'A cópia está incompleta: o histórico não abriu.';
  if (!Array.isArray(j.fotos) || !j.fotos.every(f => obj(f) && typeof f.ex === 'string' && typeof f.b64 === 'string' && /^image\/(jpeg|png|webp)$/.test(f.tipo))) return 'A cópia está incompleta: as fotos não abriram.';
  if (j.corpo != null && (!obj(j.corpo) || (j.corpo.alturaCm != null && !Number.isFinite(j.corpo.alturaCm)) || (j.corpo.metaKg != null && !Number.isFinite(j.corpo.metaKg)))) return 'A cópia está incompleta: os dados corporais não abriram.';
  if (j.pesagens != null && (!Array.isArray(j.pesagens) || !j.pesagens.every(p => obj(p) && typeof p.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.dia) && Number.isFinite(p.kg)))) return 'A cópia está incompleta: as pesagens não abriram.';
  return null;
}
