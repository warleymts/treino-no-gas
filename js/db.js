// Dados só no aparelho (IndexedDB). Se o navegador bloquear, segue em memória e o app avisa.
const NOME = 'no-gas', VERSAO = 1;
const CHAVE = { sessoes: 'id', fotos: 'ex' };
let banco = null, memoria = null;

const conecta = () => new Promise((ok, erro) => {
  const r = indexedDB.open(NOME, VERSAO);
  r.onupgradeneeded = () => {
    const b = r.result;
    b.createObjectStore('kv');
    b.createObjectStore('sessoes', { keyPath: 'id' });
    b.createObjectStore('fotos', { keyPath: 'ex' });
  };
  r.onsuccess = () => {
    const b = r.result;
    b.onversionchange = () => b.close();
    b.onclose = () => { banco = null; };
    ok(b);
  };
  r.onerror = () => erro(r.error);
  r.onblocked = () => erro(new Error('banco bloqueado'));
});

/** true se os dados ficam guardados; false se é só enquanto a aba estiver aberta */
export async function abre() {
  try { banco = await conecta(); return true; } catch (e) {
    console.warn('Sem IndexedDB, usando memória:', e);
    memoria = { kv: new Map(), sessoes: new Map(), fotos: new Map() };
    return false;
  }
}

async function tx(lojas, modo, faz, tentou) {
  try {
    banco ??= await conecta();
    return await new Promise((ok, erro) => {
      const t = banco.transaction(lojas, modo);
      const r = faz(t);
      t.oncomplete = () => ok(r?.result);
      t.onerror = t.onabort = () => erro(t.error);
    });
  } catch (e) {
    // o iPhone às vezes derruba a conexão com o app em segundo plano: reabre e tenta de novo
    if (!tentou && (e?.name === 'InvalidStateError' || e?.name === 'UnknownError')) { banco = null; return tx(lojas, modo, faz, true); }
    throw e;
  }
}

export const le = (loja, k) => memoria ? Promise.resolve(memoria[loja].get(k)) : tx(loja, 'readonly', t => t.objectStore(loja).get(k));
export const todos = loja => memoria ? Promise.resolve([...memoria[loja].values()]) : tx(loja, 'readonly', t => t.objectStore(loja).getAll());
export const chaves = loja => memoria ? Promise.resolve([...memoria[loja].keys()]) : tx(loja, 'readonly', t => t.objectStore(loja).getAllKeys());
export function grava(loja, v, k) {
  if (memoria) { memoria[loja].set(k ?? v[CHAVE[loja]], structuredClone(v)); return Promise.resolve(); }
  return tx(loja, 'readwrite', t => { k === undefined ? t.objectStore(loja).put(v) : t.objectStore(loja).put(v, k); });
}
export const apaga = (loja, k) => memoria ? Promise.resolve(void memoria[loja].delete(k)) : tx(loja, 'readwrite', t => { t.objectStore(loja).delete(k); });

/** Troca tudo de uma vez: ou entra o backup inteiro, ou fica como estava */
export function substitui({ kv, sessoes, fotos }) {
  if (memoria) {
    memoria = { kv: new Map(Object.entries(kv)), sessoes: new Map(sessoes.map(s => [s.id, s])), fotos: new Map(fotos.map(f => [f.ex, f])) };
    return Promise.resolve();
  }
  return tx(['kv', 'sessoes', 'fotos'], 'readwrite', t => {
    for (const l of ['kv', 'sessoes', 'fotos']) t.objectStore(l).clear();
    for (const [k, v] of Object.entries(kv)) t.objectStore('kv').put(v, k);
    for (const s of sessoes) t.objectStore('sessoes').put(s);
    for (const f of fotos) t.objectStore('fotos').put(f);
  });
}
