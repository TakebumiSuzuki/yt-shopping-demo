/**
 * バックエンド (Flask) との通信をまとめた場所。Vue 版の api.ts にあたる。
 *
 * axios ではなく Angular 標準の HttpClient を使う。DI (依存性の注入) で
 * 受け取る仕組みになっていて、将来ログインを足したときは
 * HttpInterceptor を 1 つ登録するだけで全リクエストに
 * 認証トークンを付けられる。
 *
 * URL が '/api' 始まりなのは proxy.conf.json 前提。ブラウザから見ると
 * 4200 番への同一オリジン通信になり、CORS の設定が要らない。
 */
import { HttpClient, HttpErrorResponse } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { type Observable, TimeoutError, firstValueFrom, timeout } from 'rxjs'
import type { Case, CaseInput, FieldErrors, ValidationErrorBody } from '@/types'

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

/** 応答を待つ上限。これを過ぎたら TimeoutError が飛ぶ。 */
const TIMEOUT_MS = 15000

/** HttpClient のエラーを ApiError に翻訳する。 */
function toApiError(error: unknown): ApiError {
  // 上の timeout() が投げる専用の例外。サーバーからの返事が無いまま時間切れ。
  if (error instanceof TimeoutError) {
    return new ApiError('Could not reach the server. Is the backend running?')
  }
  if (!(error instanceof HttpErrorResponse)) {
    return new ApiError('Unexpected error.')
  }

  // status 0 = そもそもサーバーに届かなかった (ネットワーク断・接続拒否)。
  if (error.status === 0) {
    return new ApiError('Could not reach the server. Is the backend running?')
  }

  const { status, error: body } = error

  if (status === 400 && body?.error === 'validation_failed') {
    const details = (body as ValidationErrorBody).details
    return new ApiError('Please fix the highlighted fields.', details as FieldErrors)
  }
  if (status === 404) {
    return new ApiError('This case no longer exists. It may have been deleted.')
  }
  return new ApiError(body?.message ?? `Request failed (${status}).`)
}

/**
 * providedIn: 'root' は「アプリ全体で 1 つだけ作って使い回す」という指定。
 * どのコンポーネントから inject(CaseApi) しても同じインスタンスが返る。
 */
@Injectable({ providedIn: 'root' })
export class CaseApi {
  private readonly http = inject(HttpClient)

  /**
   * HttpClient は Observable (値が流れてくる筒) を返すが、
   * この画面では「1 回投げて 1 回返ってくる」だけなので、
   * firstValueFrom で Promise に変換して async/await で書く。
   * こうすると Vue 版と同じ読み方ができる。
   */
  private send<T>(request: Observable<T>): Promise<T> {
    return firstValueFrom(request.pipe(timeout(TIMEOUT_MS)))
  }

  async fetchCases(): Promise<Case[]> {
    try {
      return await this.send<Case[]>(this.http.get<Case[]>('/api/cases'))
    } catch (error) {
      throw toApiError(error)
    }
  }

  async createCase(input: CaseInput): Promise<Case> {
    try {
      return await this.send<Case>(this.http.post<Case>('/api/cases', input))
    } catch (error) {
      throw toApiError(error)
    }
  }

  async updateCase(id: number, input: CaseInput): Promise<Case> {
    try {
      return await this.send<Case>(this.http.put<Case>(`/api/cases/${id}`, input))
    } catch (error) {
      throw toApiError(error)
    }
  }

  async deleteCase(id: number): Promise<void> {
    try {
      await this.send<void>(this.http.delete<void>(`/api/cases/${id}`))
    } catch (error) {
      throw toApiError(error)
    }
  }
}
