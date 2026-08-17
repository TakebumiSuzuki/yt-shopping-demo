"""YouTube URL から動画 ID を取り出す。

共有ボタンで作られる URL には ?si=... や &t=30 が勝手に付くため、
文字列を split するやり方では取り出せない。必ず URL としてパースする。

フロント側の src/utils/youtube.ts にも同じ規則を実装する
(バリデーションを両側で行うため)。
"""

import re
from urllib.parse import parse_qs, urlparse

# YouTube の動画 ID は 11 文字。使われる文字は英数字とハイフン・アンダースコアのみ。
_VIDEO_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")

_YOUTUBE_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com"}
_SHORT_HOSTS = {"youtu.be", "www.youtu.be"}


def extract_video_id(url: str) -> str | None:
    """URL から動画 ID を返す。取り出せなければ None。

    対応する形式:
      youtube.com/watch?v=dQw4w9WgXcQ   -> クエリパラメータ v
      youtu.be/dQw4w9WgXcQ              -> パス第 1 セグメント
      youtube.com/shorts/dQw4w9WgXcQ    -> パス第 2 セグメント
    """
    if not url or not url.strip():
        return None

    try:
        parsed = urlparse(url.strip())
    except ValueError:
        return None

    if parsed.scheme not in ("http", "https"):
        return None

    host = parsed.netloc.lower()
    # パスを "/" で分割。先頭が空文字になるので取り除く。
    # "/shorts/abc" -> ["shorts", "abc"]
    segments = [s for s in parsed.path.split("/") if s]

    candidate: str | None = None

    if host in _SHORT_HOSTS:
        if segments:
            candidate = segments[0]
    elif host in _YOUTUBE_HOSTS:
        if parsed.path == "/watch":
            values = parse_qs(parsed.query).get("v")
            if values:
                candidate = values[0]
        elif len(segments) >= 2 and segments[0] == "shorts":
            candidate = segments[1]

    if candidate and _VIDEO_ID_RE.match(candidate):
        return candidate
    return None
