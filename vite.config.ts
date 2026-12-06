import { defineConfig } from 'vitest/config';
import de from './locales/de.json' with { type: 'json' };

// Das Spiel läuft auf GitHub Pages unter https://schwitzermodus.github.io/v-quest/
export default defineConfig({
  base: '/v-quest/',
  plugins: [
    {
      // Seitentitel kommt aus der Sprachdatei, nicht aus index.html
      name: 'v-quest-html-title',
      transformIndexHtml: (html) => html.replace('%APP_TITLE%', de.meta.title),
    },
  ],
  build: {
    target: 'es2022',
    // Phaser ist groß; Warnung erst ab 2 MB
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/content/**/*.test.ts'],
    environment: 'node',
  },
});
