import { defineConfig } from 'vite';
import { saveApiPlugin } from './server/saveApiPlugin.ts';

export default defineConfig({
  root: '.',
  // The save API (intents/45-save-api): /api/saves on the dev AND preview server.
  plugins: [saveApiPlugin()],
  server: {
    port: 5173,
    // The Unity shell's Library/ holds tens of thousands of files (§85, B19).
    watch: { ignored: ['**/unity/**'] },
  },
  // The dependency scan crawls every **/*.html by default; name the two entries.
  optimizeDeps: { entries: ['index.html', 'map-editor.html'] },
  build: {
    // Phaser 3.90.0's phaser.min.js alone is 1,196,122 bytes, over twice Vite's
    // 500 kB default, so no split of our own code gets under it; the main chunk
    // measured 1,423.47 kB. The game is served on localhost, so size is not a
    // load-time cost. Raise this again only if the main chunk grows past 1600 kB
    // (e.g. a Phaser upgrade or a large new dependency).
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      input: {
        main: 'index.html',
        mapEditor: 'map-editor.html',
      },
    },
  },
});
