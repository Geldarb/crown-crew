// Tiny static server for Render (serves ./public) with gzip for fast mobile loads.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve('public');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
};
const compressible = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.glb', '.gltf']);

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, path.normalize(p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    const ext = path.extname(file);
    const cache = p.startsWith('/assets/') ? 'public, max-age=604800' : 'no-cache';
    const headers = { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': cache, 'vary': 'Accept-Encoding' };
    const ae = req.headers['accept-encoding'] || '';
    if (compressible.has(ext) && ae.includes('gzip') && data.length > 1024) {
      zlib.gzip(data, { level: 6 }, (zerr, gz) => {
        if (zerr) { res.writeHead(200, headers); return res.end(data); }
        headers['content-encoding'] = 'gzip';
        res.writeHead(200, headers);
        res.end(gz);
      });
    } else {
      res.writeHead(200, headers);
      res.end(data);
    }
  });
}).listen(process.env.PORT || 8000, () => console.log('Crown Crew v0.9.1 serving'));
