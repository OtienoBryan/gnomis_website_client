import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  server: {
    port: 5173,
    strictPort: false,
    hmr: { overlay: true, port: 24678 },
    fs: { strict: false, allow: ['..'] }
  },

  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@radix-ui/react-tooltip": path.resolve(__dirname, "./src/stubs/radix-tooltip.tsx"),
    },
  },

  build: {
    // Target modern browsers — smaller, faster output
    target: 'esnext',

    sourcemap: mode === 'development',
    chunkSizeWarningLimit: 600,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: mode === 'production',
        drop_debugger: mode === 'production',
        passes: 2,          // Two compression passes for smaller output
        pure_funcs: mode === 'production' ? ['console.log', 'console.warn', 'console.info'] : [],
      },
      mangle: { safari10: true },
      format: { comments: false },
    },

    rollupOptions: {
      output: {
        // Fine-grained code splitting so each chunk is cacheable independently
        manualChunks: {
          // Core React runtime — changes least often, best long-term cache
          'vendor-react': ['react', 'react-dom'],
          'vendor-router': ['react-router-dom'],
          'vendor-query': ['@tanstack/react-query'],
          'vendor-helmet': ['react-helmet-async'],

          // All Radix UI primitives in one cacheable chunk
          'radix-ui': [
            '@radix-ui/react-accordion',
            '@radix-ui/react-alert-dialog',
            '@radix-ui/react-aspect-ratio',
            '@radix-ui/react-avatar',
            '@radix-ui/react-checkbox',
            '@radix-ui/react-collapsible',
            '@radix-ui/react-context-menu',
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-hover-card',
            '@radix-ui/react-label',
            '@radix-ui/react-menubar',
            '@radix-ui/react-navigation-menu',
            '@radix-ui/react-popover',
            '@radix-ui/react-progress',
            '@radix-ui/react-radio-group',
            '@radix-ui/react-scroll-area',
            '@radix-ui/react-select',
            '@radix-ui/react-separator',
            '@radix-ui/react-slider',
            '@radix-ui/react-slot',
            '@radix-ui/react-switch',
            '@radix-ui/react-tabs',
            '@radix-ui/react-toast',
            '@radix-ui/react-toggle',
            '@radix-ui/react-toggle-group',
          ],

          // Icon library — large, changes rarely
          'icons': ['lucide-react'],

          // Utility helpers
          'utils': ['clsx', 'tailwind-merge', 'class-variance-authority', 'zod'],

          // Heavy optional libraries — only loaded on pages that need them
          'charts': ['recharts'],
          'lottie': ['lottie-react'],
          'date': ['date-fns', 'react-day-picker'],
          'forms': ['react-hook-form', '@hookform/resolvers'],
          'carousel': ['embla-carousel-react'],
          'misc': ['sonner', 'vaul', 'cmdk', 'next-themes', 'react-resizable-panels', 'input-otp'],
        },

        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name || 'asset';
          if (/\.css$/i.test(name)) return 'css/[name]-[hash].[ext]';
          if (/\.(png|jpe?g|webp|avif|svg|gif|ico)$/i.test(name)) return 'images/[name]-[hash].[ext]';
          if (/\.(woff2?|ttf|eot)$/i.test(name)) return 'fonts/[name]-[hash].[ext]';
          return 'assets/[name]-[hash].[ext]';
        },
      },
    },
  },

  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@tanstack/react-query',
      'lucide-react',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-toast',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
    ],
    exclude: ['@vite/client', '@vite/env'],
  },

  define: {
    global: 'globalThis',
  },

  esbuild: {
    jsx: 'automatic',
    // Drop console in production at the esbuild level too (faster than terser alone)
    drop: mode === 'production' ? ['console', 'debugger'] : [],
  },
}));
