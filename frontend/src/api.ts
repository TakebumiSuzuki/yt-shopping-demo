import axios, { AxiosError } from 'axios'
import type { Case, CaseInput, FieldErrors, ValidationErrorBody } from '@/types'

/**
 * axios のインスタンスを 1 つ作って使い回す。
 * fetch でも足りる規模だが、将来ログインを足したときに
 * interceptor で認証トークンを一括付与できる利点を取っている。
 *
 * baseURL が '/api' なのは Vite の proxy 前提。ブラウザから見ると
 * 5173 番への同一オリジン通信になり、CORS の設定が要らない。
 */
const client = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

/** 保存・削除が失敗したときに投げる例外。画面側はこれだけ見ればよい。 */
export class ApiError extends Error {
  /** サーバーのバリデーション失敗なら、フィールドごとのメッセージが入る。 */
  readonly fieldErrors: FieldErrors

  constructor(message: string, fieldErrors: FieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.fieldErrors = fieldErrors
  }
}

/** axios のエラーを ApiError に翻訳する。 */
function toApiError(error: unknown): ApiError {
  if (!(error instanceof AxiosError)) {
    return new ApiError('Unexpected error.')
  }

  // response が無い = サーバーに届かなかった (ネットワーク断・タイムアウト)。
  if (!error.response) {
    return new ApiError('Could not reach the server. Is the backend running?')
  }

  const { status, data } = error.response

  if (status === 400 && data?.error === 'validation_failed') {
    const body = data as ValidationErrorBody
    return new ApiError('Please fix the highlighted fields.', body.details as FieldErrors)
  }
  if (status === 404) {
    return new ApiError('This case no longer exists. It may have been deleted.')
  }
  return new ApiError(data?.message ?? `Request failed (${status}).`)
}

export async function fetchCases(): Promise<Case[]> {
  try {
    const res = await client.get<Case[]>('/cases')
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

export async function createCase(input: CaseInput): Promise<Case> {
  try {
    const res = await client.post<Case>('/cases', input)
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

export async function updateCase(id: number, input: CaseInput): Promise<Case> {
  try {
    const res = await client.put<Case>(`/cases/${id}`, input)
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

export async function deleteCase(id: number): Promise<void> {
  try {
    await client.delete(`/cases/${id}`)
  } catch (error) {
    throw toApiError(error)
  }
}
