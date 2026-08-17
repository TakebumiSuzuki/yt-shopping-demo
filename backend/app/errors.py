"""エラーレスポンスの共通化。

フロントが常に同じ形を期待できるよう、エラーは必ずこの形で返す。

    {"error": "<種別>", "details": {"<フィールド名>": "<メッセージ>"}}

details はバリデーション失敗のときだけ入る。
"""

from typing import Any

from flask import jsonify
from flask.wrappers import Response
from pydantic import ValidationError

# Pydantic は自作の ValueError を "Value error, 実際のメッセージ" に加工する。
# 画面にそのまま出すと読みづらいので、この接頭辞を落とす。
_PYDANTIC_PREFIX = "Value error, "


def validation_failed(exc: ValidationError) -> tuple[Response, int]:
    """Pydantic の ValidationError を 400 レスポンスに変換する。"""
    details: dict[str, str] = {}

    for err in exc.errors():
        # loc は ("video_url",) のようなタプル。どのフィールドかを示す。
        loc = err["loc"]
        field = str(loc[0]) if loc else "_"
        message = err["msg"].removeprefix(_PYDANTIC_PREFIX)
        # 同じフィールドに複数エラーが出た場合は最初のものだけ見せる。
        details.setdefault(field, message)

    return jsonify({"error": "validation_failed", "details": details}), 400


def bad_request(message: str) -> tuple[Response, int]:
    """JSON として読めない、など入力そのものが壊れている場合。"""
    return jsonify({"error": "bad_request", "message": message}), 400


def not_found(message: str = "Case not found.") -> tuple[Response, int]:
    return jsonify({"error": "not_found", "message": message}), 404


def json_body() -> dict[str, Any] | None:
    """リクエスト本文を辞書として取り出す。JSON でなければ None。"""
    from flask import request

    # silent=True にすると、パースに失敗しても例外を投げず None を返す。
    payload = request.get_json(silent=True)
    return payload if isinstance(payload, dict) else None
