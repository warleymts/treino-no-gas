// Funciona sem internet. O app abre sempre do cache e confere em segundo plano se há versão nova:
// se qualquer arquivo mudou, troca todos juntos e avisa. Não há número de versão para lembrar de subir.
// A lista fica em arquivos.json, e não aqui, para o app já instalado baixar também os arquivos que forem criados depois.
const APP = 'app', DESENHOS = 'desenhos';
const url = u => new URL(u, self.registration.scope).href;

/** Com muitos pedidos juntos, o GitHub às vezes responde 503 ou 429: espera um pouco e tenta de novo */
async function busca(u, opcoes) {
  for (let i = 0; ; i++) {
    const r = await fetch(u, opcoes);
    if (r.ok || i === 4 || (r.status < 500 && r.status !== 429)) return r;
    await new Promise(ok => setTimeout(ok, 500 * 2 ** i));
  }
}

/** Baixa tudo e só então troca. Devolve true se algo mudou. */
async function atualiza() {
  const c = await caches.open(APP);
  const baixa = async u => { const r = await busca(url(u), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
  const lista = await (await baixa('arquivos.json')).json();
  const novos = await Promise.all(lista.map(async u => { const r = await baixa(u); return { u, tipo: r.headers.get('content-type') ?? '', corpo: await r.arrayBuffer() }; }));
  const igual = await Promise.all(novos.map(async n => {
    const v = await c.match(url(n.u)); if (!v) return false;
    const a = new Uint8Array(await v.arrayBuffer()), b = new Uint8Array(n.corpo);
    return a.length === b.length && a.every((x, i) => x === b[i]);
  }));
  if (igual.every(Boolean)) return false;
  await Promise.all(novos.map(n => c.put(url(n.u), new Response(n.corpo, { headers: { 'content-type': n.tipo } }))));
  return true;
}
let conferiu = 0;
let mudouNaInstalacao = false;
async function avisaClientes() {
  for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage('versao-nova');
}
async function confere(forca = false) {
  if (!forca && Date.now() - conferiu < 15000) return;
  conferiu = Date.now();
  try {
    if (await atualiza()) await avisaClientes();
  } catch {
    conferiu = 0; /* sem internet: segue com o que tem */
  }
}
async function desenho(req) {
  const c = await caches.open(DESENHOS), tem = await c.match(req);
  if (tem) return tem;
  const r = await busca(req);
  if (r.ok) c.put(req, r.clone());
  return r;
}
let guardando = null;
const guarda = lista => guardando ??= guardaTodos(lista).finally(() => { guardando = null; });
async function guardaTodos(lista) {
  const c = await caches.open(DESENHOS), tem = new Set((await c.keys()).map(r => r.url)), fila = lista.map(url).filter(u => !tem.has(u));
  const baixa = async () => { while (fila.length) { const u = fila.shift(), r = await busca(u); if (r.ok) await c.put(u, r); } };
  try { await Promise.all([1, 2, 3, 4, 5, 6].map(baixa)); } catch { fila.length = 0; /* caiu a internet: continua na próxima vez que abrir */ }
}

self.addEventListener('install', ev => ev.waitUntil(
  atualiza().then(mudou => { mudouNaInstalacao = mudou; return self.skipWaiting(); })
));
self.addEventListener('activate', ev => ev.waitUntil(
  self.clients.claim().then(() => (mudouNaInstalacao ? avisaClientes() : undefined))
));
self.addEventListener('message', ev => {
  if (Array.isArray(ev.data?.guarda)) ev.waitUntil(guarda(ev.data.guarda));
  if (ev.data?.tipo === 'conferir') ev.waitUntil(confere(Boolean(ev.data.forca)));
});
self.addEventListener('fetch', ev => {
  const { request: r } = ev, u = new URL(r.url);
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope) || u.pathname.startsWith('/api/')) return;
  if (r.mode === 'navigate') {
    ev.respondWith(caches.open(APP).then(c => c.match(url('./'))).then(x => x ?? fetch(r)));
    ev.waitUntil(confere());
  } else if (u.pathname.includes('/desenhos/')) ev.respondWith(desenho(r));
  else ev.respondWith(caches.open(APP).then(c => c.match(r, { ignoreSearch: true })).then(x => x ?? fetch(r)));
});

self.addEventListener('push', ev => {
  let d = {};
  try { d = ev.data ? ev.data.json() : {}; } catch { d = { body: ev.data?.text?.() || '' }; }
  const titulo = d.title || 'No Gás';
  const opcoes = {
    body: d.body || 'Nova atualização no No Gás.',
    icon: url('icones/icone-192.png'),
    badge: url('icones/icone-192.png'),
    tag: d.tag || 'no-gas',
    renotify: Boolean(d.renotify),
    vibrate: [120, 60, 120],
    data: { url: d.url || '#hoje' },
  };
  ev.waitUntil(self.registration.showNotification(titulo, opcoes));
});

self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const destino = String(ev.notification.data?.url || '#hoje');
  const alvoUrl = destino.startsWith('http')
    ? destino
    : url('./') + (destino.startsWith('#') ? destino : '#' + destino);
  ev.waitUntil((async () => {
    const clientes = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of clientes) {
      if (c.url.startsWith(self.registration.scope)) {
        try { await c.focus(); } catch { /* ok */ }
        c.postMessage({ tipo: 'abre-rota', url: destino });
        return;
      }
    }
    await self.clients.openWindow(alvoUrl);
  })());
});
