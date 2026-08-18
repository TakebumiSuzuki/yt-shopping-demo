import { Component, computed, input } from '@angular/core'
import { VERDICT_LABELS, type VerdictType } from '@/types'

/**
 * 4 種類それぞれに CSS 変数の組を割り当てる。
 * 実際の色は styles.css の :root と [data-theme='dark'] に書いてあるので、
 * ここは「どの変数を使うか」だけを決める。
 */
const PALETTE: Record<VerdictType, { bg: string; fg: string; bd: string }> = {
  BRAND_MATCH: { bg: '--v-brand-bg', fg: '--v-brand-fg', bd: '--v-brand-bd' },
  PRODUCT_UTILITY: { bg: '--v-utility-bg', fg: '--v-utility-fg', bd: '--v-utility-bd' },
  CHANNEL_RELEVANCE: { bg: '--v-channel-bg', fg: '--v-channel-fg', bd: '--v-channel-bd' },
  NOT_RELATED: { bg: '--v-notrelated-bg', fg: '--v-notrelated-fg', bd: '--v-notrelated-bd' },
}

@Component({
  selector: 'app-verdict-badge',
  templateUrl: './verdict-badge.html',
})
export class VerdictBadge {
  // input() は親から渡される値。required を付けると渡し忘れがコンパイル時に分かる。
  readonly verdict = input.required<VerdictType>()

  // computed = 元になる signal が変わったときだけ計算し直される値。Vue の computed と同じ。
  protected readonly badgeStyle = computed(() => {
    const p = PALETTE[this.verdict()]
    return {
      'background-color': `var(${p.bg})`,
      color: `var(${p.fg})`,
      'border-color': `var(${p.bd})`,
    }
  })

  protected readonly label = computed(() => VERDICT_LABELS[this.verdict()])
}
