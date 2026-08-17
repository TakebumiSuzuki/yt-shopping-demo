// ESLint 9 以降の「フラットコンフィグ」形式。
// 昔の .eslintrc.js と違い、設定オブジェクトの配列を上から順に適用していく。
// 後ろのものが前のものを上書きする。
import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,tsx,vue}'],
  },
  {
    name: 'app/files-to-ignore',
    ignores: ['dist/**', 'node_modules/**'],
  },

  js.configs.recommended,
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommended,

  // Prettier と重複する「見た目」系のルールを無効化する。
  // 整形は Prettier に任せ、ESLint はコードの中身の問題だけを見る、という分担。
  // 必ず配列の最後に置く (前のルールを打ち消す役割のため)。
  skipFormatting,

  {
    name: 'app/rules',
    rules: {
      // コンポーネント名を 2 語以上にする規則。App.vue のような 1 語も使うため外す。
      'vue/multi-word-component-names': 'off',
    },
  },
)
