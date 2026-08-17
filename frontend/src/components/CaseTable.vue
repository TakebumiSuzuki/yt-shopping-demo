<script setup lang="ts">
import type { Case } from '@/types'
import CaseRow from '@/components/CaseRow.vue'

defineProps<{ cases: Case[] }>()
defineEmits<{ open: [caseItem: Case] }>()
</script>

<template>
  <div class="overflow-x-auto rounded border" :style="{ borderColor: 'var(--border)' }">
    <!-- table-fixed + colgroup で列幅を固定する。
         これをしないと本文の長さで列幅が毎回変わり、一覧が読みにくくなる。 -->
    <table class="w-full table-fixed border-collapse">
      <colgroup>
        <col class="w-36" />
        <col />
        <col />
        <col class="w-44" />
        <col class="w-44" />
      </colgroup>

      <thead>
        <tr
          class="text-left text-xs font-medium tracking-wide uppercase"
          :style="{ backgroundColor: 'var(--surface-subtle)', color: 'var(--text-muted)' }"
        >
          <th class="p-3">Video</th>
          <th class="p-3">Ambiguity</th>
          <th class="p-3">Reasoning</th>
          <th class="p-3">Submitted by</th>
          <th class="p-3">Answered by</th>
        </tr>
      </thead>

      <tbody :style="{ backgroundColor: 'var(--surface)' }">
        <CaseRow
          v-for="caseItem in cases"
          :key="caseItem.id"
          :case-item="caseItem"
          @open="$emit('open', caseItem)"
        />

        <tr v-if="cases.length === 0" class="border-t" :style="{ borderColor: 'var(--border)' }">
          <td colspan="5" class="p-8 text-center text-sm" :style="{ color: 'var(--text-muted)' }">
            No cases match the current filters.
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
