<script setup lang="ts">
import { computed } from 'vue'
import type { VerdictType } from '@/types'
import { VERDICT_LABELS } from '@/types'

const props = defineProps<{ verdict: VerdictType }>()

/**
 * 4 種類それぞれに CSS 変数の組を割り当てる。
 * 実際の色は style.css の :root と [data-theme='dark'] に書いてあるので、
 * ここは「どの変数を使うか」だけを決める。
 */
const PALETTE: Record<VerdictType, { bg: string; fg: string; bd: string }> = {
  BRAND_MATCH: { bg: '--v-brand-bg', fg: '--v-brand-fg', bd: '--v-brand-bd' },
  PRODUCT_UTILITY: { bg: '--v-utility-bg', fg: '--v-utility-fg', bd: '--v-utility-bd' },
  CHANNEL_RELEVANCE: { bg: '--v-channel-bg', fg: '--v-channel-fg', bd: '--v-channel-bd' },
  NOT_RELATED: { bg: '--v-notrelated-bg', fg: '--v-notrelated-fg', bd: '--v-notrelated-bd' },
}

const style = computed(() => {
  const p = PALETTE[props.verdict]
  return {
    backgroundColor: `var(${p.bg})`,
    color: `var(${p.fg})`,
    borderColor: `var(${p.bd})`,
  }
})

const label = computed(() => VERDICT_LABELS[props.verdict])
</script>

<template>
  <span
    class="inline-block rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
    :style="style"
  >
    {{ label }}
  </span>
</template>
