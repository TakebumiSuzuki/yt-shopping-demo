import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Tailwind v4 は PostCSS ではなく専用の Vite プラグインで動く。
  // v3 にあった tailwind.config.js と postcss.config.js は不要になった。
  plugins: [vue(), tailwindcss()],

  resolve: {
    alias: {
      // '@/components/Foo.vue' のように src/ 起点で書けるようにする。
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    // devcontainer の中で動くので、コンテナ外 (Mac のブラウザ) から届くように
    // 0.0.0.0 で待ち受ける。true は '0.0.0.0' の別名。
    host: true,
    port: 5173,

    proxy: {
      // ブラウザから見ると全部 5173 番の同一オリジンになるので、CORS の設定が要らない。
      // /api で始まるリクエストだけを Vite が Flask (5000 番) へ中継する。
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
