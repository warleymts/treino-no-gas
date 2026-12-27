// Confere se os arquivos combinam entre si: catálogo, desenhos, modelos e lista do modo sem internet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { EXERCICIOS, GRUPOS, EQUIPS, TIPOS } from '../js/dados/exercicios.js';
import { MODELOS } from '../js/dados/modelos.js';

const raiz = new URL('../', import.meta.url), le = f => readFileSync(new URL(f, raiz), 'utf8'), tem = f => existsSync(new URL(f, raiz));
const pasta = (d, fim) => readdirSync(new URL(d, raiz), { recursive: true }).map(f => `${d}/${f}`.replaceAll('\\', '/')).filter(f => f.endsWith(fim));

test('sem internet: a lista do sw.js tem tudo que o app usa', () => {
  const lista = [...le('sw.js').match(/const ARQUIVOS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.equal(new Set(lista).size, lista.length, 'arquivo repetido');
  for (const f of lista) assert.ok(f === './' || tem(f), `não existe: ${f}`);
  for (const f of ['./', 'app.css', 'manifest.webmanifest', ...pasta('js', '.js'), ...pasta('fontes', '.woff2')]) assert.ok(lista.includes(f), `falta no sw.js: ${f}`);
});

test('cada exercício com boneco tem desenho e miniatura, sem sobras', () => {
  const com = EXERCICIOS.filter(e => !e.semDesenho).map(e => e.id).sort();
  assert.deepEqual(pasta('desenhos', '.svg').map(f => f.slice(9, -4)).sort(), com);
  assert.deepEqual(pasta('desenhos/mini', '.webp').map(f => f.slice(14, -5)).sort(), com);
  for (const id of com) assert.equal(le(`desenhos/${id}.svg`).match(/class="q q\d"/g)?.length, EXERCICIOS.find(e => e.id === id).quadros, id);
});

test('catálogo: ids únicos, nome, músculo, aparelho e dica', () => {
  assert.equal(new Set(EXERCICIOS.map(e => e.id)).size, EXERCICIOS.length);
  for (const e of EXERCICIOS) assert.ok(e.nome && GRUPOS[e.grupo] && EQUIPS[e.equip] && TIPOS[e.tipo] && e.dicas.length && e.ajuda.every(g => GRUPOS[g]), e.id);
});

test('modelos só usam exercícios que existem', () => {
  const ids = new Set(EXERCICIOS.map(e => e.id));
  for (const m of MODELOS) {
    assert.equal(Object.keys(m.plano).length, m.dias, m.nome);
    for (const [dia, [nome, itens]] of Object.entries(m.plano)) {
      assert.ok(dia >= 0 && dia <= 6 && nome && itens.length, `${m.nome}, dia ${dia}`);
      for (const i of itens) assert.ok(ids.has(Array.isArray(i) ? i[0] : i), `${m.nome}: ${i}`);
    }
  }
});

test('página e manifesto apontam para arquivos que existem, sempre com caminho relativo', () => {
  const html = le('index.html');
  for (const [, u] of html.matchAll(/(?:href|src)="([^"]+)"/g)) assert.ok(!/^(\/|https?:)/.test(u) && tem(u), u);
  for (const i of JSON.parse(le('manifest.webmanifest')).icons) assert.ok(tem(i.src), i.src);
});
