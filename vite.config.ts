import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  // Pin pre-bundled dependencies. Without this, Vite runs an esbuild scan on
  // first dev start and re-optimizes when it later discovers deps it missed
  // (e.g. inside react-globe.gl's lazy chunk or shadcn's @base-ui subpaths).
  // The re-optimize triggers a full reload — and historically raced with the
  // first GDELT fetch, which surfaced as a transient CORS / ERR_FAILED on the
  // initial render. Pinning the heavy and the dynamically-imported deps here
  // means the bundle is ready before the app boots.
  optimizeDeps: {
    include: [
      'react',
      'react-dom/client',
      'react/jsx-runtime',

      // Heavy + lazy-loaded — forcing pre-bundle keeps the first globe render
      // from tripping a re-optimize round.
      'react-globe.gl',
      'three',

      // Charts — used on every dashboard mount.
      'recharts',

      // Dashboard runtime libs.
      'cmdk',
      'sonner',
      'next-themes',
      'lucide-react',

      // shadcn/ui primitives — every subpath we actually import. Listed
      // explicitly because Vite's scanner does not always discover deep
      // imports inside .tsx files emitted by shadcn until they render.
      '@base-ui/react/avatar',
      '@base-ui/react/button',
      '@base-ui/react/dialog',
      '@base-ui/react/input',
      '@base-ui/react/menu',
      '@base-ui/react/merge-props',
      '@base-ui/react/preview-card',
      '@base-ui/react/scroll-area',
      '@base-ui/react/separator',
      '@base-ui/react/switch',
      '@base-ui/react/tabs',
      '@base-ui/react/toggle',
      '@base-ui/react/toggle-group',
      '@base-ui/react/tooltip',
      '@base-ui/react/use-render',

      // shadcn helpers.
      'class-variance-authority',
      'clsx',
      'tailwind-merge',
    ],
  },
})
