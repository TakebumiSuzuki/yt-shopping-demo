"""create cases table

Revision ID: b4b66ec32ab7
Revises:
Create Date: 2026-08-17 06:22:53.713686

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b4b66ec32ab7"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# 2 つのカラムで同じ enum 型を使うため、型の定義を 1 か所にまとめておく。
verdict_type = sa.Enum(
    "BRAND_MATCH",
    "PRODUCT_UTILITY",
    "CHANNEL_RELEVANCE",
    "NOT_RELATED",
    name="verdict_type",
)


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "cases",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("video_url", sa.Text(), nullable=False),
        sa.Column("ambiguity", sa.Text(), nullable=False),
        sa.Column("initial_verdict", verdict_type, nullable=False),
        sa.Column("author_email", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("final_verdict", verdict_type, nullable=True),
        sa.Column("reasoning", sa.Text(), nullable=True),
        sa.Column("responder_email", sa.Text(), nullable=True),
        sa.Column("answered_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("cases")
    # Postgres の enum 型はテーブルを消しても残るので、明示的に削除する。
    # (これを忘れると、上げ直したときに「型が既に存在する」で失敗する)
    verdict_type.drop(op.get_bind())
