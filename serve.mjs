// Lokaler Testserver: / -> docs/, /render/ -> Render-Werkzeug. Nur auf diesem Rechner erreichbar.
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root = import.meta.dirname;
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp', '.png':'image/png', '.webmanifest':'application/manifest+json' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/save') {
    const name = url.searchParams.get('name') || '';
    if (!/^[a-z-]+\.png$/.test(name) || req.headers.origin !== 'http://localhost:4173') { res.writeHead(400).end(); return; }
    const parts = []; for await (const c of req) parts.push(c);
    await writeFile(path.join(root, 'render/out', name), Buffer.concat(parts));
    res.end('ok'); return;
  }
  let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
  const base = p.startsWith('/render/') ? root : path.join(root, 'docs');
  const file = path.normalize(path.join(base, p));
  if (!file.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(data);
  } catch { res.writeHead(404).end('not found'); }
}).listen(4173, '127.0.0.1');
