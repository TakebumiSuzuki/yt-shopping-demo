<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps<{
  total: number
  perPage: number
  page: number
}>()

const emit = defineEmits<{ 'update:page': [page: number] }>()

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.perPage)))

/** 表示中の件数。"Showing 1-20 of 26" の 1 と 20 にあたる部分。 */
const from = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.perPage + 1))
const to = computed(() => Math.min(props.page * props.perPage, props.total))

function go(page: number) {
  if (page < 1 || page > pageCount.value) return
  emit('update:page', page)
}

const buttonStyle = { borderColor: 'var(--border)', color: 'var(--text)' }
</script>

<template>
  <!-- 3 分割のグリッド。真ん中の列にボタンを置くことで、
       左の件数表示の長さに関係なくボタンが画面中央に来る
       (justify-between だと、件数表示の文字数でボタン位置がずれる)。 -->
  <div class="grid grid-cols-3 items-center text-sm" :style="{ color: 'var(--text-muted)' }">
    <span>Showing {{ from }}–{{ to }} of {{ total }}</span>

    <div class="flex items-center justify-center gap-2">
      <button
        type="button"
        class="flex h-8 items-center gap-1 rounded border px-2 disabled:opacity-40"
        :style="buttonStyle"
        :disabled="page <= 1"
        @click="go(page - 1)"
      >
        <ChevronLeft :size="16" />
        Prev
      </button>

      <span :style="{ color: 'var(--text)' }">{{ page }} / {{ pageCount }}</span>

      <button
        type="button"
        class="flex h-8 items-center gap-1 rounded border px-2 disabled:opacity-40"
        :style="buttonStyle"
        :disabled="page >= pageCount"
        @click="go(page + 1)"
      >
        Next
        <ChevronRight :size="16" />
      </button>
    </div>
  </div>
</template>
