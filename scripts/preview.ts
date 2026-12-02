// ==============================================================
// Name:    scripts/preview
// Goal:    Serve the built extension (.output/chrome-mv3) as a plain web
//          site on 127.0.0.1, to look at the report and the quick view
//          outside the browser's extension pages. Open
//          /report.html?preview=sample#/overview or /popup.html?preview=sample.
//          Usage: bun scripts/preview.ts [port]   (default 4173)
// Exports: none (a script)
// Depends: bun
// ==============================================================
import { resolve, sep } from 'node:path';

const ROOT = resolve(import.meta.dir, '..', '.output', 'chrome-mv3');
const port = Number(process.argv[2] ?? 4173);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Not a port: ${process.argv[2]}`);
  process.exit(1);
}

/** The file under ROOT for a URL path, or null when the path leaves ROOT. */
function fileFor(pathname: string): string | null {
  const path = resolve(ROOT, `.${decodeURIComponent(pathname === '/' ? '/report.html' : pathname)}`);
  return path === ROOT || path.startsWith(ROOT + sep) ? path : null;
}

const server = Bun.serve({
  hostname: '127.0.0.1',
  port,
  async fetch(request: Request): Promise<Response> {
    const path = fileFor(new URL(request.url).pathname);
    const file = path ? Bun.file(path) : null;
    if (!file || !(await file.exists())) return new Response('Not found', { status: 404 });
    return new Response(file, { headers: { 'cache-control': 'no-store' } });
  },
});

console.log(`SEOLens preview: http://${server.hostname}:${server.port}/report.html?preview=sample#/overview`);
