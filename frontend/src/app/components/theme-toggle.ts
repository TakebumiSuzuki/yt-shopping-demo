import { Component, inject } from '@angular/core'
import { LucideAngularModule, Moon, Sun } from 'lucide-angular'
import { ThemeStore } from '@/services/theme-store'

@Component({
  selector: 'app-theme-toggle',
  // imports に書いたものだけがテンプレートで使える (standalone コンポーネントの仕組み)。
  imports: [LucideAngularModule],
  templateUrl: './theme-toggle.html',
})
export class ThemeToggle {
  // inject() は DI からサービスを取り出す関数。constructor の引数で受け取るのと同じ。
  protected readonly themeStore = inject(ThemeStore)

  // lucide のアイコンは「データ」なので、テンプレートから使うには
  // クラスのプロパティとして持たせる必要がある。
  protected readonly Sun = Sun
  protected readonly Moon = Moon
}
