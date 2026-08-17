<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Case } from '@/types'
import { extractVideoId, thumbnailUrl } from '@/utils/youtube'
import { formatDateTime } from '@/utils/date'
import VerdictBadge from '@/components/VerdictBadge.vue'

const props = defineProps<{ caseItem: Case }>()
defineEmits<{ open: [] }>()

const thumbFailed = ref(false)

const thumbSrc = computed(() => {
  const id = extractVideoId(props.caseItem.video_url)
  return id ? thumbnailUrl(id) : null
})

// 別の行に使い回されたときに、前の失敗状態が残らないようにする。
watch(thumbSrc, () => {
  thumbFailed.value = false
})
</script>

<template>
  <!-- hover:bg-[var(--...)] は Tailwind の任意値記法。
       td 側の背景は透明なので、tr に付けた色が行全体に出る。 -->
  <tr
    class="cursor-pointer border-t transition-colors hover:bg-[var(--row-hover)]"
    :style="{ borderColor: 'var(--border)' }"
    @click="$emit('open')"
  >
    <!-- サムネイル。取得に失敗したら同じ大きさの灰色ボックスにする
         (動画が非公開・削除済み・URL が不正なとき) -->
    <td class="p-3 align-top">
      <div
        class="h-16 w-28 overflow-hidden rounded border"
        :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-subtle)' }"
      >
        <img
          v-if="thumbSrc && !thumbFailed"
          :src="thumbSrc"
          alt=""
          loading="lazy"
          class="h-full w-full object-cover"
          @error="thumbFailed = true"
        />
      </div>
    </td>

    <!-- ambiguity。バッジはセル右下に絶対配置するので、
         本文が 3 行で切り詰められてもバッジは消えない。 -->
    <td class="relative p-3 pb-9 align-top">
      <p class="clamp-3 min-h-15 text-sm leading-5" :style="{ color: 'var(--text)' }">
        {{ caseItem.ambiguity }}
      </p>
      <span class="absolute right-3 bottom-2">
        <VerdictBadge :verdict="caseItem.initial_verdict" />
      </span>
    </td>

    <!-- 投稿者。email と日時を縦に積んで横幅を節約する。 -->
    <td class="p-3 align-top text-xs" :style="{ color: 'var(--text-muted)' }">
      <div class="truncate" :style="{ color: 'var(--text)' }">{{ caseItem.author_email }}</div>
      <div class="mt-1">{{ formatDateTime(caseItem.created_at) }}</div>
    </td>

    <!-- reasoning。未回答なら本文が無いので、代わりに [Answer] をセル中央に出す。 -->
    <td class="relative p-3 pb-9 align-top">
      <template v-if="caseItem.final_verdict">
        <p class="clamp-3 min-h-15 text-sm leading-5" :style="{ color: 'var(--text)' }">
          {{ caseItem.reasoning }}
        </p>
        <span class="absolute right-3 bottom-2">
          <VerdictBadge :verdict="caseItem.final_verdict" />
        </span>
      </template>
      <div v-else class="absolute inset-0 flex items-center justify-center">
        <span
          class="rounded border border-dashed px-2 py-0.5 text-xs font-medium"
          :style="{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }"
        >
          Answer
        </span>
      </div>
    </td>

    <!-- 回答者。未回答なら空欄。 -->
    <td class="p-3 align-top text-xs" :style="{ color: 'var(--text-muted)' }">
      <template v-if="caseItem.responder_email">
        <div class="truncate" :style="{ color: 'var(--text)' }">
          {{ caseItem.responder_email }}
        </div>
        <div class="mt-1">{{ formatDateTime(caseItem.answered_at) }}</div>
      </template>
    </td>
  </tr>
</template>
