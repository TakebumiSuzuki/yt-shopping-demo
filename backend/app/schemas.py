"""Pydantic スキーマ。受け取った JSON の検証を行う。

Pydantic はフィールドを「宣言した順」に検証する。この性質を使い、
reasoning / responder_email の検証時に info.data から先に検証済みの
final_verdict を参照している (だから final_verdict を先に宣言している)。

model_validator (全フィールド検証後のフック) を使わないのは、
そちらだとエラーが「どのフィールドのものか」を持てず、
画面上でフィールド直下にメッセージを出せなくなるため。
"""

from pydantic import BaseModel, ConfigDict, EmailStr, Field, ValidationInfo, field_validator

from app.models import VerdictType
from app.youtube import extract_video_id


class CaseIn(BaseModel):
    """POST / PUT の入力。PUT は全項目の置き換えなので同じ形で受ける。"""

    model_config = ConfigDict(
        # 文字列の前後の空白を自動で除去する。" " だけの入力を弾くために必要。
        str_strip_whitespace=True,
        # id や created_at のようなサーバー管理の項目が混ざって送られてきても無視する。
        # フロントは一覧で受け取ったオブジェクトをそのまま編集して送り返すため。
        extra="ignore",
    )

    video_url: str
    ambiguity: str = Field(min_length=1)
    initial_verdict: VerdictType
    author_email: EmailStr

    # ここから下は GS の回答。final_verdict が None なら「未回答」。
    final_verdict: VerdictType | None = None
    reasoning: str | None = None
    responder_email: EmailStr | None = None

    @field_validator("final_verdict", "reasoning", "responder_email", mode="before")
    @classmethod
    def empty_string_means_unset(cls, value: object) -> object:
        """空文字を None として扱う。

        フロントの入力欄は未入力のとき "" を送ってくる。そのままだと
        「"" は有効な email ではない」という的外れなエラーになるため、
        検証の前 (mode="before") に None へ寄せる。
        """
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("video_url")
    @classmethod
    def video_url_must_be_youtube(cls, value: str) -> str:
        if extract_video_id(value) is None:
            raise ValueError("Not a valid YouTube URL.")
        return value

    @field_validator("reasoning")
    @classmethod
    def reasoning_required_when_answered(
        cls, value: str | None, info: ValidationInfo
    ) -> str | None:
        # final_verdict 自体の検証に失敗した場合は info.data に入らないので get を使う。
        if info.data.get("final_verdict") is not None and not value:
            raise ValueError("Reasoning is required when a final verdict is set.")
        return value

    @field_validator("responder_email")
    @classmethod
    def responder_required_when_answered(
        cls, value: str | None, info: ValidationInfo
    ) -> str | None:
        if info.data.get("final_verdict") is not None and not value:
            raise ValueError("Responder email is required when a final verdict is set.")
        return value
