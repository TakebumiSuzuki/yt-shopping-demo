"""/api/cases のエンドポイント。

一覧は「全件返す」方針。フィルタ・並び替え・ページングはフロント側で行う。
月 15 件のペースなら数年間はデータ量が問題にならず、API が 1 本で済む。
"""

from datetime import UTC, datetime

from flask import Blueprint, jsonify
from flask.wrappers import Response
from pydantic import ValidationError
from sqlalchemy import select

from app.errors import bad_request, json_body, not_found, validation_failed
from app.extensions import db
from app.models import Case
from app.schemas import CaseIn

bp = Blueprint("cases", __name__)


def _apply(case: Case, data: CaseIn) -> None:
    """検証済みの入力をモデルへ書き写し、answered_at を面倒みる。

    answered_at はクライアントに触らせない。「いつ回答されたか」は
    サーバーの時計で決めるべき値だから。
    """
    was_unanswered = case.final_verdict is None

    case.video_url = data.video_url
    case.ambiguity = data.ambiguity
    case.initial_verdict = data.initial_verdict
    case.author_email = data.author_email
    case.final_verdict = data.final_verdict
    case.reasoning = data.reasoning
    case.responder_email = data.responder_email

    if data.final_verdict is None:
        # 回答が取り消された (または最初から未回答)。回答日時だけ残ると
        # 「未回答なのに回答日時がある」矛盾した行になるので消す。
        case.answered_at = None
    elif was_unanswered:
        # 未回答 -> 回答済み に変わった瞬間だけ時刻を打つ。
        # 以降 GS が回答を修正しても、この値は更新しない。
        case.answered_at = datetime.now(UTC)


@bp.get("/cases")
def list_cases() -> Response:
    # SQLAlchemy 2.0 の書き方。query() ではなく select() を使う。
    # scalars() は「行」ではなく「Case オブジェクト」の並びを返す。
    stmt = select(Case).order_by(Case.created_at.desc(), Case.id.desc())
    cases = db.session.scalars(stmt).all()
    return jsonify([c.to_dict() for c in cases])


@bp.post("/cases")
def create_case() -> tuple[Response, int]:
    payload = json_body()
    if payload is None:
        return bad_request("Request body must be a JSON object.")

    try:
        data = CaseIn.model_validate(payload)
    except ValidationError as exc:
        return validation_failed(exc)

    case = Case()
    _apply(case, data)

    db.session.add(case)
    db.session.commit()
    return jsonify(case.to_dict()), 201


@bp.put("/cases/<int:case_id>")
def update_case(case_id: int) -> tuple[Response, int] | Response:
    case = db.session.get(Case, case_id)
    if case is None:
        return not_found()

    payload = json_body()
    if payload is None:
        return bad_request("Request body must be a JSON object.")

    try:
        data = CaseIn.model_validate(payload)
    except ValidationError as exc:
        return validation_failed(exc)

    _apply(case, data)
    db.session.commit()
    return jsonify(case.to_dict())


@bp.delete("/cases/<int:case_id>")
def delete_case(case_id: int) -> tuple[Response, int] | Response:
    case = db.session.get(Case, case_id)
    if case is None:
        return not_found()

    db.session.delete(case)
    db.session.commit()
    # 204 No Content: 成功したが返す本文は無い、という意味。
    return Response(status=204)
