import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const rootArg = process.argv[2] || 'dist';
const rootDir = path.resolve(process.cwd(), rootArg);
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';
const rawBasePath = (process.env.BASE_PATH || '/').trim();
const basePath =
  rawBasePath === '/' || rawBasePath === ''
    ? '/'
    : `/${rawBasePath.replace(/^\/+|\/+$/g, '')}/`;

if (!fs.existsSync(rootDir)) {
  console.error(`Static root directory does not exist: ${rootDir}`);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const decodedPath = decodeURIComponent(requestUrl.pathname);

  let strippedPath = decodedPath;
  if (basePath !== '/') {
    const baseNoTrailing = basePath.slice(0, -1);
    if (decodedPath === baseNoTrailing) {
      res.writeHead(301, { Location: `${basePath}${requestUrl.search}` });
      res.end();
      return;
    }
    if (!decodedPath.startsWith(basePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    strippedPath = decodedPath.slice(basePath.length);
  }

  const relativePath = strippedPath.replace(/^\/+/, '');
  let candidate = path.resolve(rootDir, relativePath || 'index.html');

  // Guard against path traversal outside rootDir
  if (candidate !== rootDir && !candidate.startsWith(`${rootDir}${path.sep}`)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html');
  }

  if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
    const fallback = path.join(rootDir, 'index.html');
    if (fs.existsSync(fallback)) {
      candidate = fallback;
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
  }

  const ext = path.extname(candidate).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
  });

  if (method === 'HEAD') {
    res.end();
    return;
  }

  fs.createReadStream(candidate).pipe(res);
});

server.listen(port, host, () => {
  console.log(`Serving ${rootDir} at http://${host}:${port}${basePath}`);
});
