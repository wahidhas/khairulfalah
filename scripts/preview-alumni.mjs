import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import alumni from '../api/alumni.ts';

// Preview hasil build dengan endpoint asli yang sama seperti Vercel.
const root = path.resolve('dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.xml': 'application/xml' };
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1:4324');
    if (url.pathname === '/api/alumni') {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) { size += chunk.length; if (size > 10000) { res.writeHead(413).end(); return; } chunks.push(chunk); }
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) if (value) headers.set(key, String(value));
      const response = await alumni.fetch(new Request(url, { method: req.method, headers, ...(req.method === 'POST' ? { body: Buffer.concat(chunks) } : {}) }));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const target = path.resolve(root, '.' + decodeURIComponent(url.pathname), path.extname(url.pathname) ? '' : 'index.html');
    if (!target.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(target)] || 'application/octet-stream' });
    res.end(await readFile(target));
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
}).listen(4324, '127.0.0.1', () => console.log('Preview alumni: http://127.0.0.1:4324/alumni'));
