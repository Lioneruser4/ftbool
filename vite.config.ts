import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          // Mirror production build into docs/ for GitHub Pages "Deploy from a branch" (/ or /docs)
          const docsDir = path.resolve(__dirname, 'docs');
          const distHtmlPath = path.join(distDir, 'index.html');
          if (fs.existsSync(distDir) && fs.existsSync(distHtmlPath)) {
            fs.rmSync(docsDir, {recursive: true, force: true});
            fs.cpSync(distDir, docsDir, {recursive: true, force: true});
            const html = fs.readFileSync(distHtmlPath, 'utf8');
            const jsMatch = html.match(/src=["'](\.\/assets\/[^"']+\.js)["']/);
            const cssMatch = html.match(/href=["'](\.\/assets\/[^"']+\.css)["']/);
            if (jsMatch) {
              const bootLines = [
                '(function () {',
                '  window.__SAHA_MOUNTED__ = true;',
              ];
              if (cssMatch) {
                bootLines.push(
                  '  var l = document.createElement("link");',
                  '  l.rel = "stylesheet";',
                  `  l.href = "./docs/${cssMatch[1].replace(/^\.\//, '')}";`,
                  '  document.head.appendChild(l);',
                );
              }
              bootLines.push(
                '  var s = document.createElement("script");',
                '  s.type = "module";',
                `  s.src = "./docs/${jsMatch[1].replace(/^\.\//, '')}";`,
                '  document.body.appendChild(s);',
                '})();',
              );
              fs.writeFileSync(path.join(docsDir, 'boot.js'), bootLines.join('\n'));
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
