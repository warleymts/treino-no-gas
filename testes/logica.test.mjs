import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logica.js';
import { EXERCICIOS, POR_ID, GRUPOS } from '../js/dados/exercicios.js';

const serie = (kg, reps, em = 0) => ({ kg, reps, em });
const sessao = (id, dia, itens = [], extra = {}) => ({ id, dia, inicio: L.deIso(dia).getTime(), fim: L.deIso(dia).getTime() + 36e5, itens, ...extra });
const item = (ex, series, alvo = { series: 3, reps: '10-12' }) => ({ k: ex, ex, alvo, series });

test('semana começa na segunda e vira o ano certo', () => {
  assert.equal(L.diaDaSemana('2027-01-04'), 0);
  assert.equal(L.diaDaSemana('2027-01-03'), 6);
  assert.equal(L.segundaDe('2027-01-01'), '2026-12-28');
  assert.equal(L.somaDias('2026-12-31', 1), '2027-01-01');
  assert.equal(L.dataLonga('2027-01-04'), 'Segunda, 4 de janeiro');
  assert.equal(L.diasEntre('2026-12-27', '2027-01-01'), 5);
});

test('saudação personalizada usa primeiro nome e período do dia', () => {
  assert.equal(L.saudacao('Warley Mateus', 8), 'Bom dia, Warley');
  assert.equal(L.saudacao('Ana Paula', 14), 'Boa tarde, Ana');
  assert.equal(L.saudacao('Carlos', 21), 'Boa noite, Carlos');
  assert.equal(L.saudacao('', 9), 'Bom dia');
});

test('mensagem de compartilhamento explica o app e inclui o link', () => {
  const m = L.mensagemCompartilhar('https://treino-no-gas-ywfp6r2yqq-ue.a.run.app/');
  assert.match(m.texto, /No Gás/);
  assert.match(m.texto, /peso e IMC/i);
  assert.ok(m.completo.includes('https://treino-no-gas-ywfp6r2yqq-ue.a.run.app/'));
});

test('Apple Saúde / Atalhos: duração, calorias, URLs e leitura de peso', () => {
  const s = sessao('a', '2026-12-28', [], { inicio: 1000, fim: 1000 + 48 * 6e4, manual: false });
  assert.equal(L.duracaoSessaoMin(s), 48);
  assert.equal(L.caloriasEstimadas(60, 80, false), 400);
  assert.equal(L.caloriasEstimadas(60, 80, true), 600);
  assert.equal(L.urlAtalhoTreino(48), 'shortcuts://run-shortcut?name=No%20Gas%20Treino&input=text&text=48');
  assert.equal(L.urlAtalhoPeso(80.2), 'shortcuts://run-shortcut?name=No%20Gas%20Peso&input=text&text=80%2C2');
  assert.equal(L.lePesoDaUrl('?kg=80.2', ''), 80.2);
  assert.equal(L.lePesoDaUrl('', '#peso?kg=79,5%20kg'), 79.5);
  assert.equal(L.lePesoDaUrl('?kg=5', ''), null);
});

test('cartão Tá pago!: mensagem inclui resumo e link do app', () => {
  const m = L.mensagemPago(
    { nome: 'Peito e tríceps', duracaoTxt: '48 min', series: 14, vol: 5400, sem: 3, meta: 3, seq: 4, rec: 2 },
    'https://treino-no-gas.example/'
  );
  assert.match(m.texto, /Tá pago! Peito e tríceps \(48 min · 14 séries · 5\.400 kg\)/);
  assert.match(m.texto, /Meta da semana batida \(3\/3\) · 4 semanas seguidas/);
  assert.match(m.texto, /2 novos recordes pessoais/);
  assert.match(m.texto, /https:\/\/treino-no-gas\.example\//);
});

test('Saúde Android/iOS: detecção de dispositivo, intents, TCX e CSV', () => {
  assert.equal(L.detectaPlataforma('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), 'ios');
  assert.equal(L.detectaPlataforma('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5), 'ios');
  assert.equal(L.detectaPlataforma('Mozilla/5.0 (Linux; Android 15; Pixel 9)'), 'android');
  assert.equal(L.detectaPlataforma('Mozilla/5.0 (X11; Linux x86_64)'), 'outro');
  assert.match(L.urlAppAndroid('com.google.android.apps.fitness'), /^intent:\/\/#Intent;package=com\.google\.android\.apps\.fitness;/);
  const tcx = L.geraTcxTreino({ s: { nome: 'Costas & Bíceps', inicio: Date.UTC(2026, 11, 28, 12, 0, 0) }, min: 50, kcal: 320, cardio: false });
  assert.match(tcx, /<Activity Sport="Other">/);
  assert.match(tcx, /<TotalTimeSeconds>3000<\/TotalTimeSeconds>/);
  assert.match(tcx, /<Calories>320<\/Calories>/);
  assert.match(tcx, /Costas &amp; Bíceps/);
  const csv = L.geraCsvPesagens([{ dia: '2026-12-28', kg: 80.2, obs: 'Em "jejum"' }], 175);
  assert.equal(csv.split('\n')[0], 'data,peso_kg,imc,nota');
  assert.equal(csv.split('\n')[1], '2026-12-28,80.2,26.2,"Em ""jejum"""');
});

test('Placar entre amigos: códigos, ranking semanal, campeão do mês e virada automática', () => {
  const cod = L.geraCodigoAmigo(() => 0);
  assert.equal(cod, 'GAS-AAAAA');
  assert.equal(L.normalizaCodigoAmigo('7k2mp'), 'GAS-7K2MP');
  assert.equal(L.normalizaCodigoAmigo(' gas-9x3a '), 'GAS-9X3A');
  assert.equal(L.normalizaCodigoAmigo('!!'), '');
  assert.equal(L.leConviteDaUrl('?amigo=7k2mp', ''), 'GAS-7K2MP');
  assert.equal(L.leConviteDaUrl('', '#placar?amigo=GAS-9X3AB'), 'GAS-9X3AB');
  assert.equal(L.mesAnteriorIso('2027-01-10'), '2026-12');
  assert.equal(L.mesAnteriorIso('2026-12-28'), '2026-11');

  const sessoes = [
    { id: '1', dia: '2026-12-28', inicio: 1, fim: 2, manual: false, itens: [] },
    { id: '2', dia: '2026-12-29', inicio: 1, fim: 2, manual: false, itens: [] },
    { id: '3', dia: '2026-12-10', inicio: 1, fim: 2, manual: false, itens: [] },
    { id: '4', dia: '2026-11-20', inicio: 1, fim: 2, manual: false, itens: [] },
    { id: '5', dia: '2026-11-22', inicio: 1, fim: 2, manual: false, itens: [] },
  ];
  const res = L.resumoSocial(sessoes, 3, '2026-12-29');
  assert.equal(res.semanaId, '2026-12-28');
  assert.equal(res.semanaDias, 2);
  assert.equal(res.mesId, '2026-12');
  assert.equal(res.mesDias, 3);
  assert.equal(res.mesAntId, '2026-11');
  assert.equal(res.mesAntDias, 2);

  // Virada automática: amigo que só treinou na semana passada zera nesta semana
  const pVelho = L.efetivoSocial({ uid: 'a', nome: 'Ana', meta: 3, semanaId: '2026-12-21', semanaDias: 4, mesId: '2026-11', mesDias: 14, mesAntId: '2026-10', mesAntDias: 10 }, '2026-12-29');
  assert.equal(pVelho.semanaDias, 0);
  assert.equal(pVelho.mesDias, 0);
  assert.equal(pVelho.mesAntDias, 14);

  const semRank = L.rankingSemanal([
    { uid: 'a', nome: 'Ana', meta: 4, semanaId: '2026-12-28', semanaDias: 2, mesId: '2026-12', mesDias: 8 },
    { uid: 'b', nome: 'Beto', meta: 2, semanaId: '2026-12-28', semanaDias: 2, mesId: '2026-12', mesDias: 6 },
    { uid: 'c', nome: 'Caio', meta: 4, semanaId: '2026-12-28', semanaDias: 3, mesId: '2026-12', mesDias: 12 },
  ], '2026-12-29');
  assert.deepEqual(semRank.map(x => x.uid), ['c', 'b', 'a']);

  const mens = L.rankingMensal([
    { uid: 'a', nome: 'Ana', meta: 3, semanaId: '2026-12-28', semanaDias: 1, mesId: '2026-12', mesDias: 15, mesAntId: '2026-11', mesAntDias: 10 },
    { uid: 'b', nome: 'Beto', meta: 3, semanaId: '2026-12-28', semanaDias: 3, mesId: '2026-12', mesDias: 9, mesAntId: '2026-11', mesAntDias: 18 },
  ], '2026-12-29');
  assert.deepEqual(mens.podio.map(x => x.uid), ['a', 'b']);
  assert.equal(mens.campeaoAnterior.uid, 'b');
  assert.equal(mens.campeaoAnterior.mesAntDias, 18);

  assert.equal(L.tempoRelativo(1000, 1000 + 30000), 'agora');
  assert.equal(L.tempoRelativo(0, 25 * 60000), 'há 25 min');
  assert.equal(L.tempoRelativo(0, 3 * 3600000), 'há 3 h');
  assert.equal(L.tempoRelativo(0, 26 * 3600000), 'ontem');
  assert.equal(L.extraiCodigoDeTexto('7k2mp'), 'GAS-7K2MP');
  assert.equal(L.extraiCodigoDeTexto('Warley te chamou! Código: gas-8p4qx no No Gás'), 'GAS-8P4QX');
  assert.equal(L.extraiCodigoDeTexto('https://app.test/?amigo=GAS-3M9TR#placar'), 'GAS-3M9TR');
  assert.match(L.mensagemConviteAmigo('GAS-7K2MP', 'https://app.test/', 'Warley Silva').completo, /Warley.*GAS-7K2MP.*\?amigo=GAS-7K2MP#placar/s);
});

test('grade do mês tem 7 colunas e todos os dias', () => {
  for (let m = 0; m < 12; m++) {
    const g = L.gradeDoMes(2027, m);
    assert.equal(g.length % 7, 0);
    assert.equal(g.filter(Boolean).length, new Date(2027, m + 1, 0).getDate());
    g.forEach((d, i) => d && assert.equal(L.diaDaSemana(d), i % 7));
  }
});

test('números com vírgula', () => {
  assert.equal(L.num('12,5'), 12.5);
  assert.equal(L.num('12.5'), 12.5);
  assert.equal(L.num(''), null);
  assert.equal(L.num('abc'), null);
  assert.equal(L.num('-3'), null);
  assert.equal(L.mostra(12.5), '12,5');
  assert.equal(L.relogio(75), '1:15');
  assert.equal(L.duracao(60), '1 h');
  assert.equal(L.duracao(95), '1 h 35 min');
  assert.deepEqual(L.faixa('10-12'), [10, 12]);
  assert.deepEqual(L.faixa('8 a 10'), [8, 10]);
  assert.equal(L.faixa('até a falha'), null);
});

test('peso e IMC: classificação OMS, faixa saudável e variação', () => {
  assert.equal(L.imc(75, 175), 24.5);
  assert.equal(L.imc(90, 175), 29.4);
  assert.equal(L.imc(0, 175), null);
  assert.equal(L.classificaImc(17.2).chave, 'abaixo');
  assert.equal(L.classificaImc(22.5).chave, 'normal');
  assert.equal(L.classificaImc(22.5).acima, false);
  assert.equal(L.classificaImc(27.0).chave, 'sobrepeso');
  assert.equal(L.classificaImc(27.0).acima, true);
  assert.equal(L.classificaImc(32.0).chave, 'obesidade1');
  assert.deepEqual(L.faixaSaudavelKg(180), { min: 59.9, max: 80.7 });
  assert.deepEqual(L.distanciaFaixaKg(85, 180), { direcao: 'acima', delta: 4.3, alvo: 80.7 });
  assert.deepEqual(L.distanciaFaixaKg(75, 180), { direcao: 'dentro', delta: 0, alvo: 75 });
  const ps = [
    { id: '1', dia: '2026-12-01', kg: 84, criadoEm: 1 },
    { id: '2', dia: '2026-12-20', kg: 82.5, criadoEm: 2 },
    { id: '3', dia: '2026-12-27', kg: 81.8, criadoEm: 3 },
  ];
  assert.equal(L.variacaoPeso(ps, 7, '2026-12-27').delta, -0.7);
  assert.equal(L.variacaoPeso(ps, 30, '2026-12-27').delta, -2.2);
});

test('1RM estimado e calculadora de anilhas', () => {
  assert.equal(L.umRm(100, 1), 100);
  assert.equal(L.umRm(80, 10), 106.7);
  assert.equal(L.umRm(80, 20), null);
  const a = L.calculaAnilhas(85, 20);
  assert.equal(a.porLado, 32.5);
  assert.deepEqual(a.placas, [{ kg: 20, qtd: 1 }, { kg: 10, qtd: 1 }, { kg: 2.5, qtd: 1 }]);
  assert.equal(a.resto, 0);
  assert.equal(L.calculaAnilhas(15, 20).menorQueBarra, true);
});

test('busca ignora acento e acha pelo apelido', () => {
  const b = t => L.busca(EXERCICIOS, t, GRUPOS).map(e => e.id);
  assert.equal(b('peck deck')[0], 'voador');
  assert.ok(b('biceps').includes('rosca-direta-barra'));
  assert.ok(b('triceps corda').includes('triceps-corda'));
  assert.equal(b('leg')[0], 'leg-press');
  assert.equal(b('transport')[0], 'eliptico');
  assert.deepEqual(b('xyz'), []);
  assert.equal(b('').length, EXERCICIOS.length);
});

test('troca sugere o mesmo músculo e nunca o próprio exercício', () => {
  const r = L.parecidos(POR_ID.get('supino-reto-barra'), EXERCICIOS);
  assert.ok(r.length > 5 && r.every(e => e.grupo === 'peito' && e.id !== 'supino-reto-barra'));
});

test('nome do dia sai dos músculos', () => {
  const it = ids => ids.map(ex => ({ ex }));
  assert.equal(L.nomeSugerido(it(['supino-reto-barra', 'triceps-corda', 'prancha'])), 'Peito e tríceps');
  assert.equal(L.nomeSugerido(it(['prancha'])), 'Abdômen');
  assert.equal(L.nomeSugerido(it(['leg-press', 'mesa-flexora', 'panturrilha-sentado'])), 'Pernas');
  assert.equal(L.nomeSugerido(it(['supino-maquina', 'puxada-frontal', 'leg-press', 'elevacao-lateral'])), 'Corpo todo');
  assert.equal(L.nomeSugerido([]), '');
});

test('texto da meta por tipo', () => {
  const t = (ex, e = {}) => L.textoAlvo(L.itemNovo(POR_ID.get(ex), 'k', e), POR_ID.get(ex));
  assert.equal(t('leg-press'), '3 × 10 a 12');
  assert.equal(t('prancha'), '3 × 30 s');
  assert.equal(t('esteira', { min: 15 }), '15 min');
  assert.equal(t('leg-press', { reps: '15', series: 4 }), '4 × 15');
});

test('sugestão usa a última vez, inclusive para cardio', () => {
  const ex = POR_ID.get('leg-press'), it = item('leg-press', [], { series: 3, reps: '10-12', kg: 80 });
  assert.deepEqual(L.sugestao(it, ex, null), { kg: 80, reps: 12 });
  const u = L.ultimaVez([sessao('a', '2027-01-04', [item('leg-press', [serie(100, 12), serie(100, 10), serie(90, 10)])])], 'leg-press');
  assert.deepEqual(L.sugestao(it, ex, u), { kg: 100, reps: 12 });
  it.series.push(serie(110, 9));
  assert.deepEqual(L.sugestao(it, ex, u), { kg: 110, reps: 10 });
  const cardioEx = POR_ID.get('esteira'), cardioIt = item('esteira', [], { series: 1, min: 20 });
  const uCardio = { series: [{ min: 30, km: 4.5 }] };
  assert.deepEqual(L.sugestao(cardioIt, cardioEx, uCardio), { min: 30, km: 4.5 });
});

test('última vez pula a sessão atual e as sem série', () => {
  const ss = [sessao('a', '2027-01-04', [item('hack', [serie(40, 12)])]), sessao('b', '2027-01-06', [item('hack', [])]), sessao('c', '2027-01-08', [item('hack', [serie(60, 5)])])];
  assert.equal(L.ultimaVez(ss, 'hack', 'c').dia, '2027-01-04');
  assert.equal(L.ultimaVez(ss, 'remo'), null);
});

test('sugere subir a carga só quando fechou tudo no topo', () => {
  const alvo = { series: 2, reps: '10-12' };
  assert.equal(L.podeSubir({ series: [serie(40, 12), serie(40, 12)], alvo }), true);
  assert.equal(L.podeSubir({ series: [serie(40, 12), serie(40, 11)], alvo }), false);
  assert.equal(L.podeSubir({ series: [serie(40, 12)], alvo }), false);
  assert.equal(L.podeSubir(null), false);
});

test('resumo junta séries com a mesma carga', () => {
  const ex = POR_ID.get('leg-press');
  assert.equal(L.resumoSeries([serie(40, 12), serie(40, 10), serie(42.5, 8)], ex), '40 kg × 12, 10; 42,5 kg × 8');
  assert.equal(L.resumoSeries([serie(null, 12)], POR_ID.get('flexao')), '12 rep.');
});

test('um dia amarelo por semana: o que bate a meta', () => {
  const ss = ['2027-01-04', '2027-01-06', '2027-01-06', '2027-01-08', '2027-01-09', '2027-01-11', '2027-01-13'].map((dia, i) => ({ id: String(i), dia }));
  assert.deepEqual([...L.diasDeMeta(ss, 3)], ['2027-01-08']);
  assert.deepEqual([...L.diasDeMeta(ss, 2)], ['2027-01-06', '2027-01-13']);
  assert.deepEqual([...L.diasDeMeta(ss, 0)], []);
});

test('recorde precisa de histórico e cobre carga, peso corporal e tempo', () => {
  const a = sessao('a', '2027-01-04', [item('hack', [serie(40, 12)]), item('prancha', [{ seg: 45 }])]);
  const b = sessao('b', '2027-01-06', [item('hack', [serie(45, 8)]), item('leg-press', [serie(200, 8)]), item('prancha', [{ seg: 60 }])]);
  assert.deepEqual(L.recordes(a, [a, b]), []);
  assert.deepEqual(L.recordes(b, [a, b]), ['hack', 'prancha']);
  const prs = L.melhoresRecordes([a, b]);
  assert.equal(prs.find(p => p.ex === 'hack').valor, 45);
  assert.equal(prs.find(p => p.ex === 'prancha').valor, 60);
});

test('sequência: semana atual incompleta não quebra', () => {
  const ss = ['2027-01-04', '2027-01-06', '2027-01-11', '2027-01-13', '2027-01-18'].map((d, i) => sessao('s' + i, d));
  assert.equal(L.sequencia(ss, 2, '2027-01-19'), 2);
  assert.equal(L.sequencia([...ss, sessao('x', '2027-01-20')], 2, '2027-01-20'), 3);
  assert.equal(L.sequencia(ss, 2, '2027-02-01'), 0);
  assert.equal(L.sequencia(ss, 0, '2027-01-19'), 0);
  assert.equal(L.treinosNaSemana(ss, '2027-01-10'), 2);
});

test('semanas na meta contam no ano certo', () => {
  const ss = ['2026-12-28', '2026-12-30', '2027-01-04', '2027-01-06', '2027-01-11'].map((d, i) => sessao('s' + i, d));
  assert.equal(L.semanasNaMeta(ss, 2, 2027), 1);
  assert.equal(L.semanasNaMeta(ss, 2, 2026), 1);
  assert.equal(L.semanasNaMeta(ss, 0, 2027), 0);
});

test('lembra da cópia a cada 12 treinos sem guardar', () => {
  const ss = Array.from({ length: 12 }, (_, i) => ({ inicio: 1000 + i }));
  assert.equal(L.pedeCopia(ss, undefined), true);
  assert.equal(L.pedeCopia(ss.slice(1), undefined), false);
  assert.equal(L.pedeCopia(ss, 1005), false);
});

test('dois treinos no mesmo dia contam um dia', () => {
  const ss = [sessao('a', '2027-01-04'), sessao('b', '2027-01-04')];
  assert.equal(L.treinosNaSemana(ss, '2027-01-04'), 1);
  assert.equal(L.porSemana(ss, '2027-01-05', 4).at(-1).n, 1);
});

test('treino aberto atravessa a meia-noite, mas não fica aberto para sempre', () => {
  const t = new Date(2027, 0, 4, 23, 30).getTime();
  const s = { ...sessao('a', '2027-01-04', [item('hack', [serie(40, 12, t + 6e5)])]), inicio: t, fim: null };
  assert.equal(L.emAberto([s], '2027-01-05', t + 36e5), s);
  assert.equal(L.emAberto([s], '2027-01-05', t + 9 * 36e5), null);
  assert.deepEqual(L.esquecidas([s], '2027-01-05', t + 9 * 36e5), [s]);
  assert.equal(L.ultimoToque(s), t + 6e5);
});

test('evolução: maior carga por dia; peso do corpo usa repetições', () => {
  const ss = [sessao('a', '2027-01-04', [item('hack', [serie(40, 12), serie(50, 8)]), item('barra-fixa', [serie(null, 6)])]), sessao('b', '2027-01-06', [item('hack', [serie(55, 8)]), item('barra-fixa', [serie(null, 8)])])];
  assert.deepEqual(L.evolucao(ss, POR_ID.get('hack')).pontos.map(p => p.v), [50, 55]);
  const e = L.evolucao(ss, POR_ID.get('barra-fixa'));
  assert.equal(e.comCarga, false);
  assert.deepEqual(e.pontos.map(p => p.v), [6, 8]);
});

test('séries por músculo e duração média ignoram o que não vale', () => {
  const ss = [sessao('a', '2027-01-04', [item('hack', [serie(40, 12), serie(40, 12)]), item('esteira', [{ min: 20 }])]), sessao('b', '2027-01-05', [], { manual: true, fim: null })];
  assert.deepEqual(L.seriesPorGrupo(ss, '2027-01-01', '2027-01-31'), [{ grupo: 'quadriceps', n: 2 }]);
  assert.equal(L.duracaoMedia(ss), 60);
  assert.equal(L.duracaoMedia([]), null);
});

test('backup v1 e v2: inválido é recusado com motivo', () => {
  const ok = { app: 'no-gas', versao: 1, plano: L.fichaVazia(), sessoes: [sessao('a', '2027-01-04', [item('hack', [serie(40, 12)])])], fotos: [] };
  assert.equal(L.confereBackup(ok), null);
  const ok2 = { ...ok, versao: 2, corpo: { alturaCm: 178, metaKg: 75 }, pesagens: [{ id: 'p1', dia: '2026-12-27', kg: 80.5, obs: '' }] };
  assert.equal(L.confereBackup(ok2), null);
  assert.match(L.confereBackup({ ...ok2, pesagens: [{ id: 1 }] }), /pesagens/);
  assert.match(L.confereBackup({}), /não é uma cópia/);
  assert.match(L.confereBackup(null), /não é uma cópia/);
  assert.match(L.confereBackup({ ...ok, versao: 9 }), /mais nova/);
  assert.match(L.confereBackup({ ...ok, plano: { dias: [] } }), /ficha/);
  assert.match(L.confereBackup({ ...ok, sessoes: [{ id: 1 }] }), /histórico/);
  assert.match(L.confereBackup({ ...ok, fotos: [{ ex: 'a', b64: 'x', tipo: 'image/svg+xml' }] }), /fotos/);
});
