import {
  type ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core'
import { provideHttpClient } from '@angular/common/http'

/**
 * アプリ全体で使う「部品の供給元」をここでまとめて登録する。
 * main.ts の bootstrapApplication に渡される。
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // eventCoalescing: 同じ操作で複数のイベントが続けて起きたとき、
    // 画面の描き直しを 1 回にまとめる。
    provideZoneChangeDetection({ eventCoalescing: true }),
    // これを入れて初めて inject(HttpClient) が使えるようになる。
    provideHttpClient(),
  ],
}
