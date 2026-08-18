/**
 * 本文中の @12:15 / @1:02:15 というタイムスタンプ記法を扱う。
 *
 * DB には専用カラムを持たせず、ambiguity のテキストにそのまま保存している。
 * 表示するときにここでパースし、クリックできるリンクに変えて動画をシークする。
 */

/**
 * @1:02:15 (時:分:秒) と @12:15 (分:秒) の両方にマッチする。
 *   グループ1 = 最初の数値
 *   グループ2 = 2 番目の数値
 *   グループ3 = 3 番目の数値 (あれば「時:分:秒」だったということ)
 * 分と秒は 00-59 に限定しておく (@12:75 のような誤記をリンクにしないため)。
 */
const TIMESTAMP_RE = /@(\d{1,3}):([0-5]\d)(?::([0-5]\d))?/g

/** テキストを「ただの文字列」と「タイムスタンプ」に切り分けた 1 片。 */
export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'timestamp'; text: string; seconds: number }

/**
 * テキストを順番どおりの断片に分解する。1 つの本文に複数含まれてよい。
 * v-for で回して、timestamp の断片だけ <button> にすればリンク化できる。
 */
export function splitTimestamps(text: string): Segment[] {
  const segments: Segment[] = []
  let lastIndex = 0

  // 正規表現に g フラグが付いているので、exec を繰り返すと次の一致へ進む。
  // lastIndex を持ち回る必要があるため、ここで新しい正規表現を作り直す
  // (同じオブジェクトを使い回すと前回の位置が残って結果がおかしくなる)。
  const re = new RegExp(TIMESTAMP_RE.source, 'g')
  let match: RegExpExecArray | null

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', text: text.slice(lastIndex, match.index) })
    }

    const [a, b, c] = [match[1], match[2], match[3]]
    // 3 つ目があれば「時:分:秒」、無ければ「分:秒」。
    const seconds =
      c === undefined ? Number(a) * 60 + Number(b) : Number(a) * 3600 + Number(b) * 60 + Number(c)

    segments.push({ kind: 'timestamp', text: match[0], seconds })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    segments.push({ kind: 'text', text: text.slice(lastIndex) })
  }

  return segments
}
