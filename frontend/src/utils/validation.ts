/**
 * フロント側の入力検証。
 *
 * バックエンド (app/schemas.py) と同じ規則を実装している。二重に書くのは
 * 無駄に見えるが役割が違う: フロントは「送信前に即座に間違いを知らせる」ため、
 * バックエンドは「どんな経路で来ても壊れたデータを入れない」ため。
 * フロントの検証は迂回できるので、サーバー側は必ず必要。
 */
import type { CaseInput, FieldErrors, VerdictType } from '@/types'
import { VERDICTS } from '@/types'
import { extractVideoId } from '@/utils/youtube'

// メールアドレスの形。RFC を完全に再現するのは現実的でないので、
// 「@ の前後に空白でない文字があり、ドメインにドットがある」程度に留める。
// 厳密な判定はサーバー側 (Pydantic の EmailStr) に任せる。
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isVerdict(value: string): value is VerdictType {
  return (VERDICTS as readonly string[]).includes(value)
}

/** 空のエラーオブジェクトなら検証成功。 */
export function validateCase(input: CaseInput): FieldErrors {
  const errors: FieldErrors = {}

  if (!input.video_url.trim()) {
    errors.video_url = 'This field is required.'
  } else if (extractVideoId(input.video_url) === null) {
    errors.video_url = 'Not a valid YouTube URL.'
  }

  if (!input.ambiguity.trim()) {
    errors.ambiguity = 'This field is required.'
  }

  if (!input.initial_verdict) {
    errors.initial_verdict = 'This field is required.'
  } else if (!isVerdict(input.initial_verdict)) {
    errors.initial_verdict = 'Choose one of the four verdicts.'
  }

  if (!input.author_email.trim()) {
    errors.author_email = 'This field is required.'
  } else if (!EMAIL_RE.test(input.author_email.trim())) {
    errors.author_email = 'Enter a valid email address.'
  }

  // ここから下は「回答が入力されているときだけ」必須になる。
  // final_verdict が空なら未回答として扱い、他は空でよい。
  if (input.final_verdict) {
    if (!isVerdict(input.final_verdict)) {
      errors.final_verdict = 'Choose one of the four verdicts.'
    }
    if (!input.reasoning.trim()) {
      errors.reasoning = 'Reasoning is required when a final verdict is set.'
    }
    if (!input.responder_email.trim()) {
      errors.responder_email = 'Responder email is required when a final verdict is set.'
    } else if (!EMAIL_RE.test(input.responder_email.trim())) {
      errors.responder_email = 'Enter a valid email address.'
    }
  }

  return errors
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0
}
