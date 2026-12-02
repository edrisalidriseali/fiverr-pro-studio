import esbuild from 'esbuild-wasm';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const isServe = process.argv.includes('--serve');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

async function buildBundle() {
  await fs.rm(distDir, { recursive: true, force: true });
  await fs.mkdir(path.join(distDir, 'assets'), { recursive: true });

  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
    bundle: true,
    minify: !isServe,
    sourcemap: isServe,
    format: 'esm',
    target: ['es2022'],
    outfile: path.join(distDir, 'assets', 'app.js'),
    loader: { '.css': 'css' },
    define: {
      'process.env.NODE_ENV': JSON.stringify(isServe ? 'development' : 'production')
    }
  });

  const html = await fs.readFile(path.join(rootDir, 'index.html'), 'utf8');
  await fs.writeFile(path.join(distDir, 'index.html'), html, 'utf8');
  console.log('Built apps/web -> dist/assets/app.js + dist/assets/app.css');
}

await buildBundle();

if (isServe) {
  const port = Number(process.env.WEB_PORT ?? 5173);
  const server = http.createServer(async (req, res) => {
    const reqUrl = (req.url ?? '/').split('?')[0];
    const relPath = reqUrl === '/' ? 'index.html' : reqUrl.replace(/^\/+/, '');
    let target = path.join(distDir, relPath);
    try {
      const stat = await fs.stat(target);
      if (stat.isDirectory()) target = path.join(target, 'index.html');
      const data = await fs.readFile(target);
      const ext = path.extname(target);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      const fallback = await fs.readFile(path.join(distDir, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fallback);
    }
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Fiverr Pro Studio Web running at http://127.0.0.1:${port}`);
  });
}
