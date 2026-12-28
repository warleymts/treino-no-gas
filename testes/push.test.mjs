import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logica.js';
import { origemPermitida, endpointValido, inscricaoValida, normalizaPrefs, normalizaLembrete, montaMensagemEvento } from '../push-servidor.mjs';

test('Push backend: CORS, anti-SSRF em endpoints, validação de inscrição e mensagens', () => {
  // CORS
  assert.equal(origemPermitida('https://treino-no-gas-ywfp6r2yqq-ue.a.run.app'), 'https://treino-no-gas-ywfp6r2yqq-ue.a.run.app');
  assert.equal(origemPermitida('https://warleymts.github.io'), 'https://warleymts.github.io');
  assert.equal(origemPermitida('https://nogas.cloud.run'), 'https://nogas.cloud.run');
  assert.equal(origemPermitida('https://site-malicioso.com'), '');

  // Anti-SSRF em endpoints Web Push
  assert.equal(endpointValido('https://web.push.apple.com/QF1234567890abcdef'), true);
  assert.equal(endpointValido('https://fcm.googleapis.com/fcm/send/abc1234567890'), true);
  assert.equal(endpointValido('https://updates.push.services.mozilla.com/wpush/v2/xyz123'), true);
  assert.equal(endpointValido('http://web.push.apple.com/inseguro'), false);
  assert.equal(endpointValido('https://169.254.169.254/computeMetadata/v1/'), false);
  assert.equal(endpointValido('https://metadata.google.internal/computeMetadata/v1/'), false);
  assert.equal(endpointValido('https://evil.example.com/hook'), false);

  // Validação completa de PushSubscription
  assert.equal(inscricaoValida({
    endpoint: 'https://web.push.apple.com/QF1234567890abcdef',
    keys: { p256dh: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U', auth: 'tBHItJI5svbpez7KI4CCXg' },
  }), true);
  assert.equal(inscricaoValida({ endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: 'curto', auth: 'curto' } }), false);

  // Preferências e lembrete
  assert.deepEqual(normalizaPrefs({ amigos: false }), { amigos: false, descanso: true, lembrete: true });
  assert.deepEqual(normalizaLembrete({ ativo: true, hora: '19:30', dias: [4, 0, 2, 0, 9], tzOffsetMin: 180 }), {
    ativo: true, hora: '19:30', dias: [0, 2, 4], tzOffsetMin: 180,
  });
  assert.equal(normalizaLembrete({ hora: '99:99' }).hora, '18:00');

  // Payloads sociais
  const msgGas = montaMensagemEvento('gas', { nome: 'Ana Clara', treinoNome: 'Peito e Tríceps', callerUid: 'u123' });
  assert.match(msgGas.title, /Ana Clara.*gás/);
  assert.match(msgGas.body, /Peito e Tríceps/);
  assert.equal(msgGas.url, '#placar');

  const msgPago = montaMensagemEvento('pago', { nome: 'Bruno', treinoNome: 'Pernas', duracaoMin: 52, recordes: 1, callerUid: 'u456' });
  assert.match(msgPago.title, /Bruno.*pagou/);
  assert.match(msgPago.body, /52 min.*Novo recorde/);

  const msgChegada = montaMensagemEvento('chegada', { nome: 'Carla', callerUid: 'u789' });
  assert.match(msgChegada.title, /Carla.*entrou no seu Placar/);
});

test('Lembrete de treino: gera .ics recorrente válido e detecta pendência no dia', () => {
  const ics = L.geraIcsLembrete({ hora: '18:30', dias: [0, 2, 4], url: 'https://nogas.test/', hojeIso: '2026-12-28' });
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR/);
  assert.match(ics, /DTSTART:20261228T183000/);
  assert.match(ics, /BEGIN:VALARM/);
  assert.match(ics, /https:\/\/nogas\.test\//);

  // 2026-12-28 é segunda (0)
  const lemb = { ativo: true, hora: '18:00', dias: [0, 2, 4] };
  assert.equal(L.lembretePendenteHoje(lemb, [], '2026-12-28', new Date(2026, 11, 28, 17, 59)), false);
  assert.equal(L.lembretePendenteHoje(lemb, [], '2026-12-28', new Date(2026, 11, 28, 18, 5)), true);
  // Se já fez check-in hoje, não mostra mais
  assert.equal(L.lembretePendenteHoje(lemb, [{ dia: '2026-12-28' }], '2026-12-28', new Date(2026, 11, 28, 18, 30)), false);
  // Dia fora da agenda (terça = 1)
  assert.equal(L.lembretePendenteHoje(lemb, [], '2026-12-29', new Date(2026, 11, 29, 20, 0)), false);
});
