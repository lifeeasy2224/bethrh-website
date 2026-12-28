import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');

const PUBLIC_ROUTES = [
  '/',
  '/pricing',
  '/ideas-library',
  '/help',
  '/contact',
  '/privacy',
  '/terms',
  '/cookies',
  '/ip-protection',
  '/method',
];

function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function prerender() {
  console.log('Starting prerender...');

  // Use the already-built client HTML as the template so it contains
  // hashed asset paths, NOT the dev-only /src/main.tsx reference.
  const builtClientHtml = path.join(distDir, 'index.html');
  if (!fs.existsSync(builtClientHtml)) {
    throw new Error('dist/index.html not found — run vite build first');
  }
  const template = fs.readFileSync(builtClientHtml, 'utf-8');

  // Spin up a Vite SSR server only to execute the server-side render.
  const vite = await createServer({
    root,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });

  // Per-page title + description, shared with the pages' useSEO calls.
  const { PAGE_META } = await vite.ssrLoadModule('/src/seo/pageMeta.ts');

  for (const route of PUBLIC_ROUTES) {
    try {
      const meta = PAGE_META[route];
      if (!meta) throw new Error(`No PAGE_META entry for ${route} (add it in src/seo/pageMeta.ts)`);
      const { render } = await vite.ssrLoadModule('/src/entry-server.tsx');
      const { html: appHtml, css } = await render(route);

      // Each page must point its canonical / og:url at ITSELF, not the homepage.
      // Use the trailing-slash form Netlify actually serves (dir/index.html), so
      // Google indexes the 200 URL and doesn't see a redirect.
      const canonical = `https://bethra.co${route === '/' ? '/' : `${route}/`}`;
      const html = template
        .replace('<!--app-html-->', appHtml)
        .replace('<!--app-head-->', css)
        .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${canonical}$2`)
        .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${canonical}$2`)
        .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(meta.title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*(")/, (_, a, b) => a + esc(meta.description) + b)
        .replace(/(<meta property="og:title" content=")[^"]*(")/, (_, a, b) => a + esc(meta.title) + b)
        .replace(/(<meta property="og:description" content=")[^"]*(")/, (_, a, b) => a + esc(meta.description) + b)
        .replace(/(<meta name="twitter:title" content=")[^"]*(")/, (_, a, b) => a + esc(meta.title) + b)
        .replace(/(<meta name="twitter:description" content=")[^"]*(")/, (_, a, b) => a + esc(meta.description) + b);

      const outDir = route === '/' ? distDir : path.join(distDir, route);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'index.html'), html);
      console.log(`  Prerendered ${route}`);
    } catch (err) {
      console.error(`  Failed to prerender ${route}:`, err.stack || err.message);
    }
  }

  await vite.close();
  console.log('Prerender complete.');
}

prerender().catch(err => {
  console.error(err);
  process.exit(1);
});
