<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Plus } from 'lucide-vue-next'
import { fetchCases } from '@/api'
import type { Case, SortOrder, VerdictType } from '@/types'
import { useToast } from '@/composables/useToast'
import ThemeToggle from '@/components/ThemeToggle.vue'
import ToastContainer from '@/components/ToastContainer.vue'
import FilterBar from '@/components/FilterBar.vue'
import CaseTable from '@/components/CaseTable.vue'
import Pagination from '@/components/Pagination.vue'
import CaseOverlay from '@/components/CaseOverlay.vue'

const PER_PAGE = 20

const { showError } = useToast()

const cases = ref<Case[]>([])
const loading = ref(true)

// 絞り込みの状態。すべてフロント側で処理する
// (GET /api/cases で全件取得済みのため、通信なしで即座に反映される)。
const keyword = ref('')
const responder = ref('')
const verdict = ref<VerdictType | ''>('')
const sort = ref<SortOrder>('newest')
const page = ref(1)

async function load() {
  loading.value = true
  try {
    cases.value = await fetchCases()
  } catch (e) {
    showError((e as Error).message)
  } finally {
    loading.value = false
  }
}

onMounted(load)

/** 絞り込みの選択肢に出す回答者の一覧。実際に回答した人だけを重複なく集める。 */
const responders = computed(() =>
  [...new Set(cases.value.map((c) => c.responder_email).filter((e): e is string => !!e))].sort(),
)

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()

  const result = cases.value.filter((c) => {
    if (responder.value && c.responder_email !== responder.value) return false
    if (verdict.value && c.final_verdict !== verdict.value) return false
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
    return sort.value === 'newest' ? -diff : diff
  })
})

const paged = computed(() => {
  const start = (page.value - 1) * PER_PAGE
  return filtered.value.slice(start, start + PER_PAGE)
})

// 絞り込みを変えたときに「3 ページ目のまま空になる」のを防ぐ。
watch([keyword, responder, verdict, sort], () => {
  page.value = 1
})

// ---- オーバーレイ ----
// selected が null のまま開くと「新規作成」になる。
const overlayOpen = ref(false)
const selected = ref<Case | null>(null)

function openCase(caseItem: Case) {
  selected.value = caseItem
  overlayOpen.value = true
}

function openNew() {
  selected.value = null
  overlayOpen.value = true
}

/**
 * 保存後。一覧を作り直さず、該当の 1 件だけ差し替える
 * (全件取り直すと絞り込みやスクロール位置が飛ぶため)。
 */
function onSaved(saved: Case) {
  const index = cases.value.findIndex((c) => c.id === saved.id)
  if (index >= 0) {
    cases.value[index] = saved
  } else {
    cases.value.unshift(saved)
  }
  // オーバーレイ側はこれを受けて閲覧モードに戻る。
  selected.value = saved
}

function onDeleted(id: number) {
  cases.value = cases.value.filter((c) => c.id !== id)
  overlayOpen.value = false
}
</script>

<template>
  <div class="min-h-screen" :style="{ backgroundColor: 'var(--bg)', color: 'var(--text)' }">
    <div class="mx-auto max-w-[1400px] px-6 py-6">
      <header class="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 class="text-xl font-semibold">Calibration</h1>
          <p class="mt-1 text-sm" :style="{ color: 'var(--text-muted)' }">
            Ambiguous cases and the verdicts given by GS.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <ThemeToggle />
          <button
            type="button"
            class="flex h-9 items-center gap-2 rounded px-3 text-sm font-medium"
            :style="{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }"
            @click="openNew"
          >
            <Plus :size="16" />
            New Case
          </button>
        </div>
      </header>

      <div class="mb-4">
        <FilterBar
          v-model:keyword="keyword"
          v-model:responder="responder"
          v-model:verdict="verdict"
          v-model:sort="sort"
          :responders="responders"
        />
      </div>

      <p v-if="loading" class="py-8 text-center text-sm" :style="{ color: 'var(--text-muted)' }">
        Loading…
      </p>

      <template v-else>
        <CaseTable :cases="paged" @open="openCase" />

        <div class="mt-4">
          <Pagination v-model:page="page" :total="filtered.length" :per-page="PER_PAGE" />
        </div>
      </template>
    </div>

    <CaseOverlay
      v-if="overlayOpen"
      :case-item="selected"
      @close="overlayOpen = false"
      @saved="onSaved"
      @deleted="onDeleted"
    />

    <ToastContainer />
  </div>
</template>
