import { Component, input, model } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ArrowDownUp, LucideAngularModule, Search } from 'lucide-angular'
import { VERDICTS, VERDICT_LABELS, type SortOrder, type VerdictType } from '@/types'

@Component({
  selector: 'app-filter-bar',
  imports: [FormsModule, LucideAngularModule],
  templateUrl: './filter-bar.html',
})
export class FilterBar {
  /** 絞り込みの選択肢に出す回答者の一覧。親が用意する。 */
  readonly responders = input.required<string[]>()

  /**
   * model() は「親と双方向に同期する値」。Vue の defineModel にあたる。
   * 親側は [(keyword)]="keyword" のように書ける。
   * 絞り込みの状態は親 (App) が持つべきなので、ここでは預かるだけにする。
   */
  readonly keyword = model.required<string>()
  readonly responder = model.required<string>()
  readonly verdict = model.required<VerdictType | ''>()
  readonly sort = model.required<SortOrder>()

  protected readonly VERDICTS = VERDICTS
  protected readonly VERDICT_LABELS = VERDICT_LABELS

  protected readonly Search = Search
  protected readonly ArrowDownUp = ArrowDownUp

  protected readonly controlClass = 'h-10 rounded border px-3 text-sm outline-none'
  protected readonly controlStyle = {
    'border-color': 'var(--border)',
    'background-color': 'var(--surface)',
    color: 'var(--text)',
  }
}
