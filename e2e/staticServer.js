const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const BUILD_DIR = path.resolve(__dirname, '../client/build');
const PORT = Number(process.env.E2E_PORT || 3100);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const reqPath = (req.url || '/').split('?')[0];
  const safeRel = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(BUILD_DIR, safeRel === '/' ? 'index.html' : safeRel);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(BUILD_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`E2E static server listening on http://127.0.0.1:${PORT}`);
});
