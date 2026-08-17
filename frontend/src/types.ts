/** GS が下せる判断の 4 分類。バックエンドの VerdictType と同じ値。 */
export const VERDICTS = [
  'BRAND_MATCH',
  'PRODUCT_UTILITY',
  'CHANNEL_RELEVANCE',
  'NOT_RELATED',
] as const

/**
 * 上の配列から型を作る。
 * typeof VERDICTS は readonly ['BRAND_MATCH', ...] というタプル型で、
 * [number] を付けると「その要素のいずれか」= ユニオン型になる。
 * こうすると値の一覧 (VERDICTS) と型 (VerdictType) が必ず一致する。
 */
export type VerdictType = (typeof VERDICTS)[number]

/** 画面に出すときのラベル。DB の値は大文字スネークなのでそのままでは読みづらい。 */
export const VERDICT_LABELS: Record<VerdictType, string> = {
  BRAND_MATCH: 'Brand Match',
  PRODUCT_UTILITY: 'Product Utility',
  CHANNEL_RELEVANCE: 'Channel Relevance',
  NOT_RELATED: 'Not Related',
}

/** サーバーから返ってくる 1 件分。GET /api/cases の配列要素。 */
export interface Case {
  id: number
  video_url: string
  ambiguity: string
  initial_verdict: VerdictType
  author_email: string
  created_at: string
  /** null なら未回答。 */
  final_verdict: VerdictType | null
  reasoning: string | null
  responder_email: string | null
  answered_at: string | null
}

/**
 * POST / PUT で送る中身。
 * id / created_at / answered_at はサーバーが管理するので含めない。
 */
export interface CaseInput {
  video_url: string
  ambiguity: string
  initial_verdict: VerdictType | ''
  author_email: string
  final_verdict: VerdictType | ''
  reasoning: string
  responder_email: string
}

/** フィールド名 -> エラーメッセージ。フロント検証とサーバー検証で共通の形。 */
export type FieldErrors = Partial<Record<keyof CaseInput, string>>

/** 一覧の並び替え順。 */
export type SortOrder = 'newest' | 'oldest'

/** サーバーが 400 のときに返す本文。 */
export interface ValidationErrorBody {
  error: 'validation_failed'
  details: Record<string, string>
}
