<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '@/composables/useTheme'

const { theme, toggle } = useTheme()
</script>

<template>
  <button
    type="button"
    class="flex h-9 items-center gap-2 rounded border px-3 text-sm transition-colors"
    :style="{ borderColor: 'var(--border)', color: 'var(--text)' }"
    :title="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="toggle"
  >
    <!-- :size は px 単位。Lucide のアイコンは stroke だけの線画なので影が出ない。 -->
    <Sun v-if="theme === 'dark'" :size="16" />
    <Moon v-else :size="16" />
    <span>{{ theme === 'dark' ? 'Light' : 'Dark' }}</span>
  </button>
</template>
