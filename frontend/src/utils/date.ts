/**
 * 日時の表示形式を 1 か所にまとめる。
 * 出力例: "17 Aug 2026, 14:32"
 *
 * en-GB を指定しているのは、この並び (日 月 年) がそのまま得られるため。
 * 米英どちらの利用者にも曖昧さがない (03/04 のような日月の取り違えが起きない)。
 * タイムゾーンは指定していないので、閲覧者のブラウザのローカル時刻で表示される。
 */
const FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** ISO 8601 文字列 (サーバーが返す形) を表示用に整える。null は空文字にする。 */
export function formatDateTime(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  // 不正な日付は NaN になる。画面に "Invalid Date" と出さないよう空にする。
  if (Number.isNaN(date.getTime())) return ''
  return FORMATTER.format(date)
}
