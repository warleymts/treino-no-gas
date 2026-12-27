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

test('sugestão usa a última vez, depois a série de agora', () => {
  const ex = POR_ID.get('leg-press'), it = item('leg-press', [], { series: 3, reps: '10-12', kg: 80 });
  assert.deepEqual(L.sugestao(it, ex, null), { kg: 80, reps: 12 });
  const u = L.ultimaVez([sessao('a', '2027-01-04', [item('leg-press', [serie(100, 12), serie(100, 10), serie(90, 10)])])], 'leg-press');
  assert.deepEqual(L.sugestao(it, ex, u), { kg: 100, reps: 12 });
  it.series.push(serie(110, 9));
  assert.deepEqual(L.sugestao(it, ex, u), { kg: 110, reps: 10 });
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

test('recorde precisa de histórico e de carga maior', () => {
  const a = sessao('a', '2027-01-04', [item('hack', [serie(40, 12)])]);
  const b = sessao('b', '2027-01-06', [item('hack', [serie(45, 8)]), item('leg-press', [serie(200, 8)])]);
  assert.deepEqual(L.recordes(a, [a, b]), []);
  assert.deepEqual(L.recordes(b, [a, b]), ['hack']);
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
  assert.equal(L.semanasNaMeta(ss, 2, 2027), 1); // 28/12 a 3/1 tem a quinta em 2026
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

test('backup inválido é recusado com motivo', () => {
  const ok = { app: 'no-gas', versao: 1, plano: L.fichaVazia(), sessoes: [sessao('a', '2027-01-04', [item('hack', [serie(40, 12)])])], fotos: [] };
  assert.equal(L.confereBackup(ok), null);
  assert.match(L.confereBackup({}), /não é uma cópia/);
  assert.match(L.confereBackup(null), /não é uma cópia/);
  assert.match(L.confereBackup({ ...ok, versao: 9 }), /mais nova/);
  assert.match(L.confereBackup({ ...ok, plano: { dias: [] } }), /ficha/);
  assert.match(L.confereBackup({ ...ok, sessoes: [{ id: 1 }] }), /histórico/);
  assert.match(L.confereBackup({ ...ok, fotos: [{ ex: 'a', b64: 'x', tipo: 'image/svg+xml' }] }), /fotos/);
});
