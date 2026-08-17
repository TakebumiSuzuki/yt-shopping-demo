<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '@/composables/useTheme'

const { theme, toggle } = useTheme()
</script>

<template>
  <!-- アイコンだけの丸ボタン。h と w を同じにして rounded-full にすると正円になる。
       文字が無いので、何のボタンかは title (マウスを乗せたときの吹き出し) と
       aria-label (読み上げソフト向け) で伝える。 -->
  <button
    type="button"
    class="flex h-10 w-10 items-center justify-center rounded-full border transition-colors"
    :style="{ borderColor: 'var(--border)', color: 'var(--text)' }"
    :title="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
    :aria-label="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="toggle"
  >
    <!-- :size は px 単位。Lucide のアイコンは stroke だけの線画なので影が出ない。 -->
    <Sun v-if="theme === 'dark'" :size="18" />
    <Moon v-else :size="18" />
  </button>
</template>
