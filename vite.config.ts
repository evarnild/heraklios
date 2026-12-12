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
    rollupOptions: {
      input: {
        main: 'index.html',
        mapEditor: 'map-editor.html',
      },
    },
  },
});
