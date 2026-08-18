/**
 * トースト通知 (画面隅に数秒だけ出るメッセージ) の状態管理。
 * Vue 版の composables/useToast.ts にあたる。
 *
 * Angular では「状態とロジックをまとめた再利用可能な入れ物」は
 * サービス (@Injectable が付いたクラス) になる。
 * providedIn: 'root' なのでアプリ全体で 1 つだけ作られ、
 * どのコンポーネントから inject しても同じ状態を共有する。
 */
import { Injectable, signal } from '@angular/core'

export interface Toast {
  id: number
  kind: 'success' | 'error'
  message: string
}

/** 自動で消えるまでの時間。エラーは読む時間が要るので長めにする。 */
const DURATION = { success: 3000, error: 6000 }

@Injectable({ providedIn: 'root' })
export class ToastStore {
  // signal = 値が変わったら、それを使っている画面が自動で描き直される入れ物。
  // Vue の ref にあたる。
  private readonly items = signal<Toast[]>([])

  /**
   * 外に見せるのは読み取り専用版。
   * こうしておくと、外側から勝手に toasts.set(...) されない。
   */
  readonly toasts = this.items.asReadonly()

  private nextId = 1

  showSuccess(message: string): void {
    this.push('success', message)
  }

  showError(message: string): void {
    this.push('error', message)
  }

  dismiss(id: number): void {
    this.items.update((list) => list.filter((t) => t.id !== id))
  }

  private push(kind: Toast['kind'], message: string): void {
    const id = this.nextId++
    this.items.update((list) => [...list, { id, kind, message }])

    window.setTimeout(() => this.dismiss(id), DURATION[kind])
  }
}
