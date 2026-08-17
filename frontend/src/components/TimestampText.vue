<script setup lang="ts">
/**
 * 本文をそのまま表示しつつ、@12:15 の部分だけクリックできるようにする。
 *
 * textarea では実現できない (プレーンテキストしか描画できない) ため、
 * オーバーレイは閲覧モードと編集モードに分かれている。これは閲覧モード側。
 */
import { computed } from 'vue'
import { splitTimestamps } from '@/utils/timestamp'

const props = defineProps<{ text: string }>()
defineEmits<{ seek: [seconds: number] }>()

const segments = computed(() => splitTimestamps(props.text))
</script>

<template>
  <!-- whitespace-pre-wrap: 入力された改行をそのまま表示する。 -->
  <p class="text-sm leading-6 whitespace-pre-wrap" :style="{ color: 'var(--text)' }">
    <template v-for="(segment, index) in segments" :key="index">
      <button
        v-if="segment.kind === 'timestamp'"
        type="button"
        class="underline underline-offset-2"
        :style="{ color: 'var(--accent)' }"
        :title="`Jump to ${segment.text.slice(1)}`"
        @click="$emit('seek', segment.seconds)"
      >
        {{ segment.text }}
      </button>
      <template v-else>{{ segment.text }}</template>
    </template>
  </p>
</template>
