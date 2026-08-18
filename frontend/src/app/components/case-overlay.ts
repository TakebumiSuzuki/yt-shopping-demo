/**
 * 1 件の詳細と編集を行うオーバーレイ。
 *
 * 閲覧モードと編集モードに分けているのは、textarea がプレーンテキストしか
 * 描画できず、@12:15 をクリックできるリンクにできないため。
 * 閲覧モードではリンクが効き、Edit を押すとオーバーレイ全体が入力可能になる。
 */
import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { FormsModule } from '@angular/forms'
import { LucideAngularModule, Pencil, Save, Trash2, X } from 'lucide-angular'
import { VERDICTS, VERDICT_LABELS, type Case, type CaseInput, type FieldErrors } from '@/types'
import { ApiError, CaseApi } from '@/services/case-api'
import { ToastStore } from '@/services/toast-store'
import { formatDateTime } from '@/utils/date'
import { hasErrors, validateCase } from '@/utils/validation'
import { extractVideoId } from '@/utils/youtube'
import { TimestampText } from '@/components/timestamp-text'
import { VerdictBadge } from '@/components/verdict-badge'
import { YoutubePlayer } from '@/components/youtube-player'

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

@Component({
  selector: 'app-case-overlay',
  imports: [FormsModule, LucideAngularModule, TimestampText, VerdictBadge, YoutubePlayer],
  templateUrl: './case-overlay.html',
  // Escape で閉じる。document に対して聞いているので、
  // フォーカスがどこにあっても効く。
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class CaseOverlay {
  /** null なら新規作成。 */
  readonly caseItem = input.required<Case | null>()

  readonly closed = output<void>()
  readonly saved = output<Case>()
  readonly deleted = output<number>()

  private readonly api = inject(CaseApi)
  private readonly toast = inject(ToastStore)

  /**
   * linkedSignal は「元の値 (source) が変わったら計算し直される、書き換え可能な signal」。
   * Vue 版で watch(() => props.caseItem, ...) と書いていたものにあたる。
   * 保存後、親が新しい caseItem を渡し直してくると、フォームの中身もこれで入れ替わる。
   */
  protected readonly form = linkedSignal<Case | null, CaseInput>({
    source: this.caseItem,
    computation: (value) => toForm(value),
  })

  protected readonly errors = linkedSignal<Case | null, FieldErrors>({
    source: this.caseItem,
    computation: () => ({}),
  })

  /** 新規作成のときは最初から編集モードで開く。 */
  protected readonly mode = linkedSignal<Case | null, 'view' | 'edit'>({
    source: this.caseItem,
    computation: (value) => (value ? 'view' : 'edit'),
  })

  protected readonly confirmingDelete = linkedSignal<Case | null, boolean>({
    source: this.caseItem,
    computation: () => false,
  })

  protected readonly saving = signal(false)

  /** URL を打ち込んだ時点で動画が出るので、投稿者が「この動画で合っているか」を確認できる。 */
  protected readonly videoId = computed(() => extractVideoId(this.form().video_url))

  // viewChild でプレイヤーの実体を掴み、@12:15 が押されたら seek() を呼ぶ。
  private readonly player = viewChild(YoutubePlayer)

  protected readonly VERDICTS = VERDICTS
  protected readonly VERDICT_LABELS = VERDICT_LABELS
  protected readonly formatDateTime = formatDateTime

  protected readonly Pencil = Pencil
  protected readonly Save = Save
  protected readonly Trash2 = Trash2
  protected readonly X = X

  protected readonly inputClass = 'w-full rounded border px-3 py-2 text-sm outline-none'
  protected readonly inputStyle = {
    'border-color': 'var(--border)',
    'background-color': 'var(--surface)',
    color: 'var(--text)',
  }
  protected readonly labelClass = 'mb-1 block text-xs font-bold tracking-wide uppercase'

  /**
   * signal が持つオブジェクトの 1 項目だけを書き換える。
   * signal は「中身を差し替えたとき」にしか変更を検知しないので、
   * 元のオブジェクトを直接いじらず、新しいオブジェクトを作って渡す。
   */
  protected patch<K extends keyof CaseInput>(key: K, value: CaseInput[K]): void {
    this.form.update((current) => ({ ...current, [key]: value }))
  }

  protected seek(seconds: number): void {
    this.player()?.seek(seconds)
  }

  /** 背景をクリックしたときだけ閉じる (パネルの中のクリックでは閉じない)。 */
  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closed.emit()
  }

  // ---- 保存 ----
  protected async save(): Promise<void> {
    const form = this.form()
    this.errors.set(validateCase(form))
    if (hasErrors(this.errors())) {
      this.toast.showError('Please fix the highlighted fields.')
      return
    }

    this.saving.set(true)
    try {
      const current = this.caseItem()
      const saved = current
        ? await this.api.updateCase(current.id, { ...form })
        : await this.api.createCase({ ...form })
      this.toast.showSuccess(current ? 'Case saved.' : 'Case created.')
      // 親に結果を渡してからオーバーレイを閉じる。順番が逆だと、
      // 一覧が更新される前に閉じてしまい、古い内容が残って見える。
      // 保存できたことはトーストで伝わるので、開いたままにしておく必要はない。
      this.saved.emit(saved)
      this.closed.emit()
    } catch (e) {
      const error = e as ApiError
      // サーバー側の検証結果もフィールド直下に出す。
      this.errors.set(error.fieldErrors)
      this.toast.showError(error.message)
    } finally {
      this.saving.set(false)
    }
  }

  // ---- 削除 ----
  protected async remove(): Promise<void> {
    const current = this.caseItem()
    if (!current) return

    this.saving.set(true)
    try {
      await this.api.deleteCase(current.id)
      this.toast.showSuccess('Case deleted.')
      this.deleted.emit(current.id)
    } catch (e) {
      this.toast.showError((e as Error).message)
    } finally {
      this.saving.set(false)
      this.confirmingDelete.set(false)
    }
  }

  protected cancelEdit(): void {
    const current = this.caseItem()
    if (!current) {
      this.closed.emit()
      return
    }
    this.form.set(toForm(current))
    this.errors.set({})
    this.mode.set('view')
  }
}
