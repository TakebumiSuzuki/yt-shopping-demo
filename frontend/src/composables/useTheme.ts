/**
 * ダーク / ライトの切替。
 *
 * composable = Vue で状態とロジックをまとめた再利用可能な関数のこと
 * (React でいう custom hook)。use〜 という名前を付ける慣習がある。
 *
 * 状態をファイルの外 (モジュールのトップレベル) に置いているので、
 * どのコンポーネントから呼んでも同じ 1 つの値を共有する。
 */
import { ref, watchEffect } from 'vue'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'calibration.theme'

function initialTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved

  // 保存された選択が無ければ OS の設定に従う。
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const theme = ref<Theme>(initialTheme())

// watchEffect は中で使っている ref が変わるたびに再実行される。
// <html data-theme="dark"> が付くと style.css の @custom-variant が効く。
watchEffect(() => {
  document.documentElement.dataset.theme = theme.value
  localStorage.setItem(STORAGE_KEY, theme.value)
})

export function useTheme() {
  function toggle() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }
  return { theme, toggle }
}
