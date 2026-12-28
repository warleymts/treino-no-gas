// Servidor estático leve para Cloud Run e desenvolvimento local (sem dependências externas).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { trataApiPush } from './push-servidor.mjs';

const RAIZ = resolve(new URL('.', import.meta.url).pathname);
const PORTA = Number(process.env.PORT) || 8080;

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const BLOQUEADOS = [
  /^\/\./,
  /^\/(server|push-servidor)\.mjs$/,
  /^\/package(-lock)?\.json$/,
  /^\/firestore\.rules$/,
  /^\/firebase-blueprint\.json$/,
  /^\/(testes|node_modules)(\/|$)/,
  /^\/(README|CREDITOS|PRODUCT|DESIGN)\.md$/,
];

const SEM_CACHE = new Set(['/', '/index.html', '/sw.js', '/arquivos.json', '/firebase-applet-config.json']);

function cacheHeader(pathname) {
  if (SEM_CACHE.has(pathname)) return 'no-cache';
  if (pathname.startsWith('/desenhos/') || pathname.startsWith('/fontes/') || pathname.startsWith('/icones/')) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=300';
}

const server = createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400); res.end('Bad Request'); return;
  }

  if (pathname.startsWith('/api/push/')) {
    await trataApiPush(req, res, pathname);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  if (pathname === '/healthz') {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }

  if (BLOQUEADOS.some(rx => rx.test(pathname))) {
    res.writeHead(404); res.end('Not Found'); return;
  }

  const atalho = pathname === '/favicon.ico' ? 'icones/icone-192.png' : /^\/apple-touch-icon.*\.png$/.test(pathname) ? 'icones/apple-180.png' : null;
  const alvoRel = atalho ?? (pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, ''));
  const caminho = resolve(join(RAIZ, alvoRel));
  if (!caminho.startsWith(RAIZ)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  try {
    const info = await stat(caminho);
    if (!info.isFile()) { res.writeHead(404); res.end('Not Found'); return; }
    const ext = extname(caminho).toLowerCase();
    const tipo = TIPOS[ext] || 'application/octet-stream';
    const headers = {
      'content-type': tipo,
      'cache-control': cacheHeader(pathname),
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'cross-origin-opener-policy': 'same-origin-allow-popups',
    };
    if (req.method === 'HEAD') { res.writeHead(200, headers); res.end(); return; }
    const corpo = await readFile(caminho);
    res.writeHead(200, headers);
    res.end(corpo);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(PORTA, '0.0.0.0', () => {
  console.log(`No Gás rodando em http://0.0.0.0:${PORTA}`);
});
