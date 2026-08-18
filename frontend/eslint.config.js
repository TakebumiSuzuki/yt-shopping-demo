// @ts-check
// ESLint 9 以降の「フラットコンフィグ」形式。
// 昔の .eslintrc.js と違い、設定オブジェクトの配列を上から順に適用していく。
// 後ろのものが前のものを上書きする。
const eslint = require('@eslint/js')
const tseslint = require('typescript-eslint')
const angular = require('angular-eslint')

module.exports = tseslint.config(
  {
    name: 'app/files-to-ignore',
    ignores: ['dist/**', 'node_modules/**', '.angular/**'],
  },

  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...tseslint.configs.stylistic,
      ...angular.configs.tsRecommended,
    ],
    // コンポーネントの中にインラインで書いたテンプレートも、
    // 下の '**/*.html' 用ルールで検査できるようにする。
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
    },
  },

  {
    // CaseRow だけは <tr> そのものにならないといけない
    // (<tbody> の直下に <app-case-row> のような別のタグを挟むと表が崩れる)。
    // そのため要素セレクタではなく属性セレクタ (<tr appCaseRow>) を使っており、
    // 「要素セレクタで kebab-case」を求めるこの規則の対象から外す。
    name: 'app/case-row-uses-attribute-selector',
    files: ['src/app/components/case-row.ts'],
    rules: {
      '@angular-eslint/component-selector': 'off',
    },
  },

  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {},
  },
)
