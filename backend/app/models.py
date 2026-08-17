"""DB モデル。

Mapped[str] のように型注釈を書くと、SQLAlchemy 2.0 が
「文字列カラム / NOT NULL」と推論する。Mapped[str | None] なら NULL 許可になる。
"""

import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.extensions import db


class VerdictType(enum.StrEnum):
    """判断の 4 分類。

    StrEnum は Python 3.11 で入った、値が文字列そのものになる Enum。
    VerdictType.BRAND_MATCH == "BRAND_MATCH" が成り立つので、
    JSON へ出すときに .value を書かずに済む。
    """

    BRAND_MATCH = "BRAND_MATCH"
    PRODUCT_UTILITY = "PRODUCT_UTILITY"
    CHANNEL_RELEVANCE = "CHANNEL_RELEVANCE"
    NOT_RELATED = "NOT_RELATED"


# Postgres 側に verdict_type という名前の enum 型を作る。
# 2 つのカラム (initial_verdict / final_verdict) で「同じインスタンス」を共有する。
# 別々に Enum(...) を書くと、DDL 生成時に同じ型を 2 回 CREATE しようとして衝突する。
verdict_enum = Enum(VerdictType, name="verdict_type")


class Case(db.Model):
    """1 件の投稿 + それに対する GS の回答。

    投稿と回答を 1 テーブルに同居させている。1 対 1 で対応し、
    final_verdict IS NULL がそのまま「未回答」の判定になる。
    """

    __tablename__ = "cases"

    id: Mapped[int] = mapped_column(primary_key=True)

    # ---- 投稿 (一般メンバーが入力) ----
    video_url: Mapped[str] = mapped_column(Text)
    # 曖昧だと感じる点。本文中に @12:15 形式のタイムスタンプを含みうる。
    # 専用カラムは持たず、フロント側が表示時にパースしてリンク化する。
    ambiguity: Mapped[str] = mapped_column(Text)
    initial_verdict: Mapped[VerdictType] = mapped_column(verdict_enum)
    # 認証がないので手入力。将来ログインを入れても email がそのまま入るため定義は変わらない。
    author_email: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # ---- 回答 (GS が入力) ----
    final_verdict: Mapped[VerdictType | None] = mapped_column(verdict_enum)
    reasoning: Mapped[str | None] = mapped_column(Text)
    responder_email: Mapped[str | None] = mapped_column(Text)
    # final_verdict が NULL から非 NULL に変わった瞬間だけサーバーがセットする。
    answered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    def to_dict(self) -> dict:
        """JSON レスポンス用の辞書に変換する。

        datetime は isoformat() で "2026-08-17T14:32:00+00:00" のような
        ISO 8601 文字列にする。フロント側の new Date() がそのまま解釈できる。
        """
        return {
            "id": self.id,
            "video_url": self.video_url,
            "ambiguity": self.ambiguity,
            "initial_verdict": self.initial_verdict,
            "author_email": self.author_email,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "final_verdict": self.final_verdict,
            "reasoning": self.reasoning,
            "responder_email": self.responder_email,
            "answered_at": self.answered_at.isoformat() if self.answered_at else None,
        }
