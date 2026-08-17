<script setup lang="ts">
import { ArrowDownUp, Search } from 'lucide-vue-next'
import type { SortOrder, VerdictType } from '@/types'
import { VERDICTS, VERDICT_LABELS } from '@/types'

defineProps<{ responders: string[] }>()

/**
 * defineModel は「親と双方向に同期する値」を作る Vue 3.4 以降の書き方。
 * 親側で v-model:keyword="..." のように書ける。
 * 絞り込みの状態は親 (App.vue) が持つべきなので、ここでは預かるだけにする。
 */
const keyword = defineModel<string>('keyword', { required: true })
const responder = defineModel<string>('responder', { required: true })
const verdict = defineModel<VerdictType | ''>('verdict', { required: true })
const sort = defineModel<SortOrder>('sort', { required: true })

const controlClass = 'h-10 rounded border px-3 text-sm outline-none'
const controlStyle = {
  borderColor: 'var(--border)',
  backgroundColor: 'var(--surface)',
  color: 'var(--text)',
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <!-- キーワード検索。対象は ambiguity と reasoning の両方。 -->
    <div class="relative min-w-64 flex-1">
      <Search
        :size="16"
        class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
        :style="{ color: 'var(--text-muted)' }"
      />
      <input
        v-model="keyword"
        type="search"
        placeholder="Search ambiguity and reasoning"
        :class="[controlClass, 'w-full pl-9']"
        :style="controlStyle"
      />
    </div>

    <select v-model="responder" :class="controlClass" :style="controlStyle">
      <option value="">All responders</option>
      <option v-for="email in responders" :key="email" :value="email">{{ email }}</option>
    </select>

    <select v-model="verdict" :class="controlClass" :style="controlStyle">
      <option value="">All verdicts</option>
      <option v-for="v in VERDICTS" :key="v" :value="v">{{ VERDICT_LABELS[v] }}</option>
    </select>

    <div class="flex items-center gap-2">
      <ArrowDownUp :size="16" :style="{ color: 'var(--text-muted)' }" />
      <select v-model="sort" :class="controlClass" :style="controlStyle">
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
      </select>
    </div>
  </div>
</template>
