/**
 * ダーク / ライトの切替。Vue 版の composables/useTheme.ts にあたる。
 *
 * providedIn: 'root' でアプリ全体に 1 つだけ作られるので、
 * どのコンポーネントから読んでも同じ 1 つの値を共有する。
 */
import { Injectable, effect, signal } from '@angular/core'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'calibration.theme'

function initialTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved

  // 保存された選択が無ければ OS の設定に従う。
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

@Injectable({ providedIn: 'root' })
export class ThemeStore {
  readonly theme = signal<Theme>(initialTheme())

  constructor() {
    // effect は、中で読んでいる signal が変わるたびに再実行される。
    // Vue の watchEffect にあたる。
    // <html data-theme="dark"> が付くと styles.css の @custom-variant が効く。
    effect(() => {
      const value = this.theme()
      // tsconfig で noPropertyAccessFromIndexSignature を有効にしているため、
      // dataset のような「どんなキーでも入る」オブジェクトは [] で書く必要がある。
      document.documentElement.dataset['theme'] = value
      localStorage.setItem(STORAGE_KEY, value)
    })
  }

  toggle(): void {
    this.theme.update((value) => (value === 'dark' ? 'light' : 'dark'))
  }
}
