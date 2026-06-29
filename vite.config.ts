import { defineConfig } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const configDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: resolve(configDir, 'src'),
  base: './',
  build: {
    outDir: resolve(configDir, 'dist'),
    emptyOutDir: true,
  },
  plugins: [
    {
      name: 'inline-built-script',
      async closeBundle() {
        const distDir = resolve(configDir, 'dist');
        const htmlPath = resolve(distDir, 'index.html');
        const html = await readFile(htmlPath, 'utf8');
        const match = html.match(/<script type="module" crossorigin src="(\.\/assets\/[^"]+\.js)"><\/script>/);

        if (!match) return;

        const assetRel = match[1];
        if (!assetRel) return;

        const assetPath = resolve(distDir, assetRel);
        const script = await readFile(assetPath, 'utf8');
        const withoutScript = html.replace(match[0], '');
        const inlinedHtml = withoutScript.replace('</body>', `<script>${script}</script>\n  </body>`);

        await writeFile(htmlPath, inlinedHtml, 'utf8');
      },
    },
  ],
});
