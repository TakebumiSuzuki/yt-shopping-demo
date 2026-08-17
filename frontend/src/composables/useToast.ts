/**
 * トースト通知 (画面隅に数秒だけ出るメッセージ) の状態管理。
 *
 * useTheme と同じく、状態をモジュールのトップレベルに置いて全体で共有する。
 * どのコンポーネントからでも showSuccess() を呼べば、
 * App.vue に 1 つ置いた ToastContainer に出る、という作りになる。
 */
import { ref } from 'vue'

export interface Toast {
  id: number
  kind: 'success' | 'error'
  message: string
}

const toasts = ref<Toast[]>([])
let nextId = 1

/** 自動で消えるまでの時間。エラーは読む時間が要るので長めにする。 */
const DURATION = { success: 3000, error: 6000 }

function push(kind: Toast['kind'], message: string) {
  const id = nextId++
  toasts.value.push({ id, kind, message })

  window.setTimeout(() => dismiss(id), DURATION[kind])
}

function dismiss(id: number) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

export function useToast() {
  return {
    toasts,
    dismiss,
    showSuccess: (message: string) => push('success', message),
    showError: (message: string) => push('error', message),
  }
}
