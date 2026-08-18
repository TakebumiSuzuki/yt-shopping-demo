import { Component, computed, input, linkedSignal, output } from '@angular/core'
import type { Case } from '@/types'
import { formatDateTime } from '@/utils/date'
import { extractVideoId, thumbnailUrl } from '@/utils/youtube'
import { VerdictBadge } from '@/components/verdict-badge'

@Component({
  // 属性セレクタにしているのは、この部品が <tr> そのものになる必要があるため。
  // <tbody> の直下に <app-case-row> のような別のタグを挟むと表が崩れる。
  selector: 'tr[appCaseRow]',
  imports: [VerdictBadge],
  templateUrl: './case-row.html',
  // host = このコンポーネント自身の <tr> に付ける属性・クラス・イベント。
  // hover:bg-[var(--...)] は Tailwind の任意値記法。
  // td 側の背景は透明なので、tr に付けた色が行全体に出る。
  host: {
    class: 'cursor-pointer border-t transition-colors hover:bg-[var(--row-hover)]',
    '[style.border-color]': "'var(--border)'",
    '(click)': 'open.emit()',
  },
})
export class CaseRow {
  readonly caseItem = input.required<Case>()
  readonly open = output<void>()

  protected readonly thumbSrc = computed(() => {
    const id = extractVideoId(this.caseItem().video_url)
    return id ? thumbnailUrl(id) : null
  })

  /**
   * linkedSignal は「元の値が変わったら初期値に戻る signal」。
   * Vue 版で watch(thumbSrc, () => thumbFailed = false) と書いていたものにあたる。
   * 別の動画に差し替わったときに、前の失敗状態が残らないようにする。
   */
  protected readonly thumbFailed = linkedSignal<string | null, boolean>({
    source: this.thumbSrc,
    computation: () => false,
  })

  protected readonly formatDateTime = formatDateTime
}
