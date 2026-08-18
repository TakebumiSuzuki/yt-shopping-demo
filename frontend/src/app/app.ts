import { Component, computed, inject, linkedSignal, signal } from '@angular/core'
import { LucideAngularModule, Plus } from 'lucide-angular'
import type { Case, SortOrder, VerdictType } from '@/types'
import { CaseApi } from '@/services/case-api'
import { ToastStore } from '@/services/toast-store'
import { CaseOverlay } from '@/components/case-overlay'
import { CaseTable } from '@/components/case-table'
import { FilterBar } from '@/components/filter-bar'
import { Pagination } from '@/components/pagination'
import { ThemeToggle } from '@/components/theme-toggle'
import { ToastContainer } from '@/components/toast-container'

const PER_PAGE = 10

@Component({
  selector: 'app-root',
  imports: [
    LucideAngularModule,
    ThemeToggle,
    ToastContainer,
    FilterBar,
    CaseTable,
    Pagination,
    CaseOverlay,
  ],
  templateUrl: './app.html',
})
export class App {
  private readonly api = inject(CaseApi)
  private readonly toast = inject(ToastStore)

  protected readonly PER_PAGE = PER_PAGE
  protected readonly Plus = Plus

  protected readonly cases = signal<Case[]>([])
  protected readonly loading = signal(true)

  // 絞り込みの状態。すべてフロント側で処理する
  // (GET /api/cases で全件取得済みのため、通信なしで即座に反映される)。
  protected readonly keyword = signal('')
  protected readonly responder = signal('')
  protected readonly verdict = signal<VerdictType | ''>('')
  protected readonly sort = signal<SortOrder>('newest')

  /**
   * 絞り込みを変えたときに「3 ページ目のまま空になる」のを防ぐ。
   * linkedSignal は source が変わると computation の結果に戻るので、
   * Vue 版の watch([keyword, ...], () => page = 1) と同じ働きをする。
   */
  protected readonly page = linkedSignal<string, number>({
    source: () => `${this.keyword()} ${this.responder()} ${this.verdict()} ${this.sort()}`,
    computation: () => 1,
  })

  /** 絞り込みの選択肢に出す回答者の一覧。実際に回答した人だけを重複なく集める。 */
  protected readonly responders = computed(() =>
    [
      ...new Set(
        this.cases()
          .map((c) => c.responder_email)
          .filter((e): e is string => !!e),
      ),
    ].sort(),
  )

  protected readonly filtered = computed(() => {
    const q = this.keyword().trim().toLowerCase()
    const responder = this.responder()
    const verdict = this.verdict()
    const sort = this.sort()

    const result = this.cases().filter((c) => {
      if (responder && c.responder_email !== responder) return false
      if (verdict && c.final_verdict !== verdict) return false
      if (q) {
        // 検索対象は ambiguity と reasoning の両方。
        const haystack = `${c.ambiguity} ${c.reasoning ?? ''}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    // sort() は配列を破壊的に並べ替えるが、filter() が作った新しい配列なので安全。
    return result.sort((a, b) => {
      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      return sort === 'newest' ? -diff : diff
    })
  })

  protected readonly paged = computed(() => {
    const start = (this.page() - 1) * PER_PAGE
    return this.filtered().slice(start, start + PER_PAGE)
  })

  // ---- オーバーレイ ----
  // selected が null のまま開くと「新規作成」になる。
  protected readonly overlayOpen = signal(false)
  protected readonly selected = signal<Case | null>(null)

  constructor() {
    void this.load()
  }

  protected async load(): Promise<void> {
    this.loading.set(true)
    try {
      this.cases.set(await this.api.fetchCases())
    } catch (e) {
      this.toast.showError((e as Error).message)
    } finally {
      this.loading.set(false)
    }
  }

  protected openCase(caseItem: Case): void {
    this.selected.set(caseItem)
    this.overlayOpen.set(true)
  }

  protected openNew(): void {
    this.selected.set(null)
    this.overlayOpen.set(true)
  }

  /**
   * 保存後。一覧を作り直さず、該当の 1 件だけ差し替える
   * (全件取り直すと絞り込みやスクロール位置が飛ぶため)。
   */
  protected onSaved(saved: Case): void {
    this.cases.update((list) => {
      const index = list.findIndex((c) => c.id === saved.id)
      if (index < 0) return [saved, ...list]
      // signal は中身の差し替えでしか変化を検知しないので、新しい配列を作る。
      const next = [...list]
      next[index] = saved
      return next
    })
    // オーバーレイ側はこれを受けて閲覧モードに戻る。
    this.selected.set(saved)
  }

  protected onDeleted(id: number): void {
    this.cases.update((list) => list.filter((c) => c.id !== id))
    this.overlayOpen.set(false)
  }
}
