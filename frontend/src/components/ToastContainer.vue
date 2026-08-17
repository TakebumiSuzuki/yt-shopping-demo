<script setup lang="ts">
import { AlertCircle, CheckCircle2, X } from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'

const { toasts, dismiss } = useToast()
</script>

<template>
  <!-- pointer-events-none で、トーストが無い場所のクリックを下の画面へ通す。 -->
  <div class="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="pointer-events-auto flex max-w-sm items-start gap-2 rounded px-3 py-2 text-sm"
      :style="{
        backgroundColor: toast.kind === 'success' ? 'var(--toast-ok-bg)' : 'var(--toast-err-bg)',
        color: 'var(--toast-fg)',
      }"
    >
      <CheckCircle2 v-if="toast.kind === 'success'" :size="16" class="mt-0.5 shrink-0" />
      <AlertCircle v-else :size="16" class="mt-0.5 shrink-0" />
      <span class="flex-1">{{ toast.message }}</span>
      <button type="button" class="shrink-0 opacity-80" title="Dismiss" @click="dismiss(toast.id)">
        <X :size="14" />
      </button>
    </div>
  </div>
</template>
