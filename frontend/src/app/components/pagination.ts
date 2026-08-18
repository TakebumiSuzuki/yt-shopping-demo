import { Component, computed, input, model } from '@angular/core'
import { ChevronLeft, ChevronRight, LucideAngularModule } from 'lucide-angular'

@Component({
  selector: 'app-pagination',
  imports: [LucideAngularModule],
  templateUrl: './pagination.html',
})
export class Pagination {
  readonly total = input.required<number>()
  readonly perPage = input.required<number>()
  readonly page = model.required<number>()

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.perPage())),
  )

  /** 表示中の件数。"Showing 1-20 of 26" の 1 と 20 にあたる部分。 */
  protected readonly from = computed(() =>
    this.total() === 0 ? 0 : (this.page() - 1) * this.perPage() + 1,
  )
  protected readonly to = computed(() => Math.min(this.page() * this.perPage(), this.total()))

  protected readonly ChevronLeft = ChevronLeft
  protected readonly ChevronRight = ChevronRight

  protected readonly buttonStyle = { 'border-color': 'var(--border)', color: 'var(--text)' }

  protected go(page: number): void {
    if (page < 1 || page > this.pageCount()) return
    this.page.set(page)
  }
}
