<script setup lang="ts">
/**
 * 1 件の詳細と編集を行うオーバーレイ。
 *
 * 閲覧モードと編集モードに分けているのは、textarea がプレーンテキストしか
 * 描画できず、@12:15 をクリックできるリンクにできないため。
 * 閲覧モードではリンクが効き、Edit を押すとオーバーレイ全体が入力可能になる。
 */
import { computed, onMounted, onBeforeUnmount, reactive, ref, useTemplateRef, watch } from 'vue'
import { Pencil, Save, Trash2, X } from 'lucide-vue-next'
import type { Case, CaseInput, FieldErrors } from '@/types'
import { VERDICTS, VERDICT_LABELS } from '@/types'
import { ApiError, createCase, deleteCase, updateCase } from '@/api'
import { extractVideoId } from '@/utils/youtube'
import { formatDateTime } from '@/utils/date'
import { hasErrors, validateCase } from '@/utils/validation'
import { useToast } from '@/composables/useToast'
import { useYouTubePlayer } from '@/composables/useYouTubePlayer'
import VerdictBadge from '@/components/VerdictBadge.vue'
import TimestampText from '@/components/TimestampText.vue'

/** null なら新規作成。 */
const props = defineProps<{ caseItem: Case | null }>()
const emit = defineEmits<{ close: []; saved: [Case]; deleted: [id: number] }>()

const { showSuccess, showError } = useToast()

function toForm(source: Case | null): CaseInput {
  return {
    video_url: source?.video_url ?? '',
    ambiguity: source?.ambiguity ?? '',
    initial_verdict: source?.initial_verdict ?? '',
    author_email: source?.author_email ?? '',
    final_verdict: source?.final_verdict ?? '',
    reasoning: source?.reasoning ?? '',
    responder_email: source?.responder_email ?? '',
  }
}

const form = reactive<CaseInput>(toForm(props.caseItem))
const errors = ref<FieldErrors>({})
// 新規作成のときは最初から編集モードで開く。
const mode = ref<'view' | 'edit'>(props.caseItem ? 'view' : 'edit')
const saving = ref(false)
const confirmingDelete = ref(false)

// 保存後、親が新しい caseItem を渡し直してくる。それを受けて閲覧モードに戻る。
watch(
  () => props.caseItem,
  (value) => {
    Object.assign(form, toForm(value))
    mode.value = value ? 'view' : 'edit'
    errors.value = {}
    confirmingDelete.value = false
  },
)

// ---- YouTube プレイヤー ----
const playerHost = useTemplateRef<HTMLElement>('playerHost')
// URL を打ち込んだ時点で動画が出るので、投稿者が「この動画で合っているか」を確認できる。
const videoId = computed(() => extractVideoId(form.video_url))
const { seek } = useYouTubePlayer(playerHost, videoId)

// ---- 保存 ----
async function save() {
  errors.value = validateCase(form)
  if (hasErrors(errors.value)) {
    showError('Please fix the highlighted fields.')
    return
  }

  saving.value = true
  try {
    const saved = props.caseItem
      ? await updateCase(props.caseItem.id, { ...form })
      : await createCase({ ...form })
    showSuccess(props.caseItem ? 'Case saved.' : 'Case created.')
    emit('saved', saved)
  } catch (e) {
    const error = e as ApiError
    // サーバー側の検証結果もフィールド直下に出す。
    errors.value = error.fieldErrors
    showError(error.message)
  } finally {
    saving.value = false
  }
}

// ---- 削除 ----
async function remove() {
  if (!props.caseItem) return
  saving.value = true
  try {
    await deleteCase(props.caseItem.id)
    showSuccess('Case deleted.')
    emit('deleted', props.caseItem.id)
  } catch (e) {
    showError((e as Error).message)
  } finally {
    saving.value = false
    confirmingDelete.value = false
  }
}

function cancelEdit() {
  if (!props.caseItem) {
    emit('close')
    return
  }
  Object.assign(form, toForm(props.caseItem))
  errors.value = {}
  mode.value = 'view'
}

// Escape で閉じる。
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

const inputClass = 'w-full rounded border px-3 py-2 text-sm outline-none'
const inputStyle = {
  borderColor: 'var(--border)',
  backgroundColor: 'var(--surface)',
  color: 'var(--text)',
}
const labelClass = 'mb-1 block text-xs font-medium tracking-wide uppercase'
const sectionClass = 'mt-6 mb-3 border-b pb-1 text-xs font-medium tracking-wide uppercase'
</script>

<template>
  <!-- 背景。クリックで閉じる。 -->
  <div
    class="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto p-6"
    :style="{ backgroundColor: 'var(--overlay-backdrop)' }"
    @click.self="emit('close')"
  >
    <div
      class="w-full max-w-3xl rounded border"
      :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }"
    >
      <!-- ヘッダー -->
      <div
        class="flex items-center justify-between border-b px-5 py-3"
        :style="{ borderColor: 'var(--border)' }"
      >
        <h2 class="text-sm font-semibold">
          {{ caseItem ? `Case #${caseItem.id}` : 'New case' }}
        </h2>
        <button type="button" title="Close" @click="emit('close')">
          <X :size="18" :style="{ color: 'var(--text-muted)' }" />
        </button>
      </div>

      <div class="px-5 pb-5">
        <!-- 動画。場所は最初から確保しておき、URL 未入力のときは灰色の箱を出す。 -->
        <div
          ref="playerHost"
          class="mt-5 aspect-video w-full overflow-hidden rounded border"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-subtle)' }"
        >
          <div
            v-if="!videoId"
            class="flex h-full w-full items-center justify-center text-sm"
            :style="{ color: 'var(--text-muted)' }"
          >
            Enter a YouTube URL to preview the video
          </div>
        </div>

        <!-- video_url -->
        <div class="mt-4">
          <label class="text-xs font-medium tracking-wide uppercase" :class="labelClass">
            Video URL
          </label>
          <input
            v-if="mode === 'edit'"
            v-model="form.video_url"
            type="url"
            placeholder="https://www.youtube.com/watch?v=..."
            :class="inputClass"
            :style="inputStyle"
          />
          <a
            v-else
            :href="form.video_url"
            target="_blank"
            rel="noreferrer"
            class="text-sm break-all underline underline-offset-2"
            :style="{ color: 'var(--accent)' }"
          >
            {{ form.video_url }}
          </a>
          <p
            v-if="errors.video_url"
            class="mt-1 text-xs"
            :style="{ color: 'var(--v-notrelated-fg)' }"
          >
            {{ errors.video_url }}
          </p>
        </div>

        <!-- ============ Submission ============ -->
        <h3
          :class="sectionClass"
          :style="{ borderColor: 'var(--border)', color: 'var(--text-muted)' }"
        >
          Submission
        </h3>

        <div class="mb-4">
          <label :class="labelClass" :style="{ color: 'var(--text-muted)' }">Ambiguity</label>
          <textarea
            v-if="mode === 'edit'"
            v-model="form.ambiguity"
            rows="5"
            placeholder="What is unclear? Use @12:15 to point at a moment in the video."
            :class="inputClass"
            :style="inputStyle"
          />
          <TimestampText v-else :text="form.ambiguity" @seek="seek" />
          <p
            v-if="errors.ambiguity"
            class="mt-1 text-xs"
            :style="{ color: 'var(--v-notrelated-fg)' }"
          >
            {{ errors.ambiguity }}
          </p>
        </div>

        <div class="mb-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label :class="labelClass" :style="{ color: 'var(--text-muted)' }">
              Initial verdict
            </label>
            <select
              v-if="mode === 'edit'"
              v-model="form.initial_verdict"
              :class="inputClass"
              :style="inputStyle"
            >
              <option value="">— Select —</option>
              <option v-for="v in VERDICTS" :key="v" :value="v">{{ VERDICT_LABELS[v] }}</option>
            </select>
            <VerdictBadge v-else-if="form.initial_verdict" :verdict="form.initial_verdict" />
            <p
              v-if="errors.initial_verdict"
              class="mt-1 text-xs"
              :style="{ color: 'var(--v-notrelated-fg)' }"
            >
              {{ errors.initial_verdict }}
            </p>
          </div>

          <div>
            <label :class="labelClass" :style="{ color: 'var(--text-muted)' }">Author email</label>
            <input
              v-if="mode === 'edit'"
              v-model="form.author_email"
              type="email"
              :class="inputClass"
              :style="inputStyle"
            />
            <div v-else class="text-sm">
              {{ form.author_email }}
              <span v-if="caseItem" class="ml-2 text-xs" :style="{ color: 'var(--text-muted)' }">
                {{ formatDateTime(caseItem.created_at) }}
              </span>
            </div>
            <p
              v-if="errors.author_email"
              class="mt-1 text-xs"
              :style="{ color: 'var(--v-notrelated-fg)' }"
            >
              {{ errors.author_email }}
            </p>
          </div>
        </div>

        <!-- ============ Verdict ============ -->
        <h3
          :class="sectionClass"
          :style="{ borderColor: 'var(--border)', color: 'var(--text-muted)' }"
        >
          Verdict
        </h3>

        <div class="mb-4">
          <label :class="labelClass" :style="{ color: 'var(--text-muted)' }">Reasoning</label>
          <textarea
            v-if="mode === 'edit'"
            v-model="form.reasoning"
            rows="5"
            placeholder="Required when a final verdict is set."
            :class="inputClass"
            :style="inputStyle"
          />
          <TimestampText v-else-if="form.reasoning" :text="form.reasoning" @seek="seek" />
          <p v-else class="text-sm italic" :style="{ color: 'var(--text-muted)' }">
            Not answered yet.
          </p>
          <p
            v-if="errors.reasoning"
            class="mt-1 text-xs"
            :style="{ color: 'var(--v-notrelated-fg)' }"
          >
            {{ errors.reasoning }}
          </p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label :class="labelClass" :style="{ color: 'var(--text-muted)' }">Final verdict</label>
            <select
              v-if="mode === 'edit'"
              v-model="form.final_verdict"
              :class="inputClass"
              :style="inputStyle"
            >
              <option value="">— Not answered —</option>
              <option v-for="v in VERDICTS" :key="v" :value="v">{{ VERDICT_LABELS[v] }}</option>
            </select>
            <VerdictBadge v-else-if="form.final_verdict" :verdict="form.final_verdict" />
            <span v-else class="text-sm" :style="{ color: 'var(--text-muted)' }">—</span>
            <p
              v-if="errors.final_verdict"
              class="mt-1 text-xs"
              :style="{ color: 'var(--v-notrelated-fg)' }"
            >
              {{ errors.final_verdict }}
            </p>
          </div>

          <div>
            <label :class="labelClass" :style="{ color: 'var(--text-muted)' }">
              Responder email
            </label>
            <input
              v-if="mode === 'edit'"
              v-model="form.responder_email"
              type="email"
              :class="inputClass"
              :style="inputStyle"
            />
            <div v-else class="text-sm">
              <template v-if="form.responder_email">
                {{ form.responder_email }}
                <span
                  v-if="caseItem?.answered_at"
                  class="ml-2 text-xs"
                  :style="{ color: 'var(--text-muted)' }"
                >
                  {{ formatDateTime(caseItem.answered_at) }}
                </span>
              </template>
              <span v-else :style="{ color: 'var(--text-muted)' }">—</span>
            </div>
            <p
              v-if="errors.responder_email"
              class="mt-1 text-xs"
              :style="{ color: 'var(--v-notrelated-fg)' }"
            >
              {{ errors.responder_email }}
            </p>
          </div>
        </div>
      </div>

      <!-- フッター -->
      <div
        class="flex items-center justify-between border-t px-5 py-3"
        :style="{ borderColor: 'var(--border)' }"
      >
        <button
          v-if="caseItem"
          type="button"
          class="flex h-9 items-center gap-2 rounded border px-3 text-sm"
          :style="{ borderColor: 'var(--border)', color: 'var(--v-notrelated-fg)' }"
          :disabled="saving"
          @click="confirmingDelete = true"
        >
          <Trash2 :size="16" />
          Delete
        </button>
        <span v-else />

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="h-9 rounded border px-3 text-sm"
            :style="{ borderColor: 'var(--border)', color: 'var(--text)' }"
            @click="mode === 'edit' ? cancelEdit() : emit('close')"
          >
            {{ mode === 'edit' ? 'Cancel' : 'Close' }}
          </button>

          <button
            v-if="mode === 'view'"
            type="button"
            class="flex h-9 items-center gap-2 rounded px-3 text-sm font-medium"
            :style="{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }"
            @click="mode = 'edit'"
          >
            <Pencil :size="16" />
            Edit
          </button>
          <button
            v-else
            type="button"
            class="flex h-9 items-center gap-2 rounded px-3 text-sm font-medium disabled:opacity-60"
            :style="{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }"
            :disabled="saving"
            @click="save"
          >
            <Save :size="16" />
            {{ saving ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 削除の確認。誰でも削除できる状態なので、誤操作を防ぐために必ず挟む。 -->
    <div
      v-if="confirmingDelete"
      class="fixed inset-0 z-50 flex items-center justify-center p-6"
      :style="{ backgroundColor: 'var(--overlay-backdrop)' }"
      @click.self="confirmingDelete = false"
    >
      <div
        class="w-full max-w-sm rounded border p-5"
        :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }"
      >
        <h3 class="text-sm font-semibold">Delete this case?</h3>
        <p class="mt-2 text-sm" :style="{ color: 'var(--text-muted)' }">
          This cannot be undone. The submission and the verdict will both be removed.
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button
            type="button"
            class="h-9 rounded border px-3 text-sm"
            :style="{ borderColor: 'var(--border)', color: 'var(--text)' }"
            @click="confirmingDelete = false"
          >
            Cancel
          </button>
          <button
            type="button"
            class="flex h-9 items-center gap-2 rounded px-3 text-sm font-medium disabled:opacity-60"
            :style="{ backgroundColor: 'var(--v-notrelated-fg)', color: '#ffffff' }"
            :disabled="saving"
            @click="remove"
          >
            <Trash2 :size="16" />
            Delete
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
