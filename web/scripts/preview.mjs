/**
 * 零依赖静态预览服务器：构建产物 out/ 的本地预览。
 *
 * 用途：静态导出（output: 'export'）后 `next start` 不可用，
 * 这里用一个 30 行的 http 静态服务替代，既不引入额外依赖，也便于在离线环境验收。
 * 用法：npm run build && npm run preview [-- --port 4173]
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../out');
const PORT = Number(process.argv.find((arg) => arg.startsWith('--port='))?.split('=')[1] ?? 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
};

async function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0] ?? '/');
  const target = normalize(join(ROOT, clean));
  // 防目录穿越：必须落在 out/ 内
  if (!target.startsWith(ROOT)) return null;

  try {
    const info = await stat(target);
    if (info.isDirectory()) return resolveFile(join(clean, 'index.html'));
    return target;
  } catch {
    // 静态导出的路由可能省略 .html 后缀
    if (!extname(clean)) {
      try {
        const withHtml = `${target}.html`;
        await stat(withHtml);
        return withHtml;
      } catch {
        return null;
      }
    }
    return null;
  }
}

const server = createServer(async (req, res) => {
  const file = await resolveFile(req.url ?? '/');
  if (!file) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }

  try {
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': MIME[extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('500 Internal Error');
  }
});

server.listen(PORT, () => {
  console.log(`▸ 静态预览已启动：http://127.0.0.1:${PORT}  （目录：${ROOT}）`);
});