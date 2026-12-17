import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HARDCODED_VISITOR_COUNT = 451;

function getBundledVisitorCount() {
  try {
    const statsPath = path.resolve(__dirname, 'public/visitor-stats.json');
    const parsed = JSON.parse(fs.readFileSync(statsPath, 'utf8'));

    if (typeof parsed?.totalViews === 'number' && Number.isFinite(parsed.totalViews)) {
      return parsed.totalViews;
    }

    if (parsed?.daily && typeof parsed.daily === 'object') {
      const dailySum = Object.values(parsed.daily).reduce(
        (sum, entry) => sum + (Number(entry?.views) || 0),
        0
      );
      const baseViews = Number(parsed.baseViews) || 0;
      if (baseViews + dailySum > 0) {
        return baseViews + dailySum;
      }
    }
  } catch {
    // Fall back to hardcoded baseline if visitor-stats.json is missing or invalid
  }

  return HARDCODED_VISITOR_COUNT;
}

export default defineConfig({
  plugins: [react()],
  base: '/portfolio-website-react/',
  define: {
    __BUNDLED_VISITOR_COUNT__: JSON.stringify(getBundledVisitorCount()),
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    cssCodeSplit: true,
    minify: 'esbuild',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-three': ['three'],
        },
      },
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
