/**
 * YouTube の URL から動画 ID を取り出す。
 *
 * 共有ボタンが作る URL には ?si=... や &t=30 が勝手に付くため、
 * 文字列を split するやり方では取り出せない。必ず URL としてパースする。
 *
 * バックエンドの app/youtube.py に同じ規則を実装してある
 * (検証を両側で行うため)。片方だけ直すとズレるので注意。
 */

/** 動画 ID は 11 文字。使われるのは英数字とハイフン・アンダースコアのみ。 */
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com'])
const SHORT_HOSTS = new Set(['youtu.be', 'www.youtu.be'])

/**
 * 対応する形式:
 *   youtube.com/watch?v=dQw4w9WgXcQ   -> クエリパラメータ v
 *   youtu.be/dQw4w9WgXcQ              -> パス第 1 セグメント
 *   youtube.com/shorts/dQw4w9WgXcQ    -> パス第 2 セグメント
 */
export function extractVideoId(url: string): string | null {
  if (!url || !url.trim()) return null

  let parsed: URL
  try {
    parsed = new URL(url.trim())
  } catch {
    // URL として読めない文字列 (スキーム無しなど)。
    return null
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null

  const host = parsed.host.toLowerCase()
  // '/shorts/abc' -> ['shorts', 'abc'] (先頭の空文字を落とす)
  const segments = parsed.pathname.split('/').filter(Boolean)

  let candidate: string | null = null

  if (SHORT_HOSTS.has(host)) {
    candidate = segments[0] ?? null
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (parsed.pathname === '/watch') {
      candidate = parsed.searchParams.get('v')
    } else if (segments.length >= 2 && segments[0] === 'shorts') {
      candidate = segments[1]
    }
  }

  return candidate && VIDEO_ID_RE.test(candidate) ? candidate : null
}

/**
 * 一覧用のサムネイル URL。API キーは不要。
 * mqdefault は 320x180 で約 10KB。一覧の小さい枠にはこれで十分
 * (hqdefault は約 21KB, maxresdefault は約 65KB)。
 */
export function thumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`
}
