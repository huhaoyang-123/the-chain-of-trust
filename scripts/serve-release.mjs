import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const index = resolve(root, 'index.html');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.md': 'text/markdown; charset=utf-8',
};
await readFile(index).catch(() => {
  console.error('找不到游戏的 dist/index.html。请完整解压游戏包，或者先在源码目录运行 npm run build。');
  process.exit(1);
});

const host = '127.0.0.1';
const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const resource = new URL(request.url, `http://${host}`);
    const pathname = decodeURIComponent(resource.pathname);
    const file = pathname === '/' ? index : resolve(root, '.' + pathname);
    if (!file.startsWith(resolve(root) + sep)) {
      response.writeHead(404).end();
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
      'Content-Length': body.length,
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    const expected = error instanceof URIError || ['ENOENT', 'EISDIR', 'ENOTDIR', 'EINVAL'].includes(error.code);
    response.writeHead(expected ? 404 : 500).end();
  }
});

server.listen({ host, port: 0 }, () => {
  console.log(`在浏览器打开 http://${host}:${server.address().port}/ 进入《信任链》1.0。按 Ctrl+C 停止本机游戏服务。`);
});
