"""アプリ設定。.env から読み込む。"""

import os
from pathlib import Path

from dotenv import load_dotenv

# backend/.env を読み込む。__file__ は backend/app/config.py なので、
# parents[1] が backend/ になる。
# (cwd に依存しないよう、相対パスではなく __file__ 起点で解決している)
load_dotenv(Path(__file__).resolve().parents[1] / ".env")


class Config:
    """Flask の app.config に流し込む設定値。大文字の属性だけが取り込まれる。"""

    # SQLALCHEMY_DATABASE_URI は Flask-SQLAlchemy が参照する固定のキー名。
    # 値が無いまま起動すると原因の分かりにくいエラーになるので、ここで明示的に落とす。
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL")

    # pool_pre_ping: プールから接続を取り出す前に軽い疎通確認をする。
    # DB コンテナを再起動したあと、切れたままの接続を掴んで落ちるのを防ぐ。
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}


def check_config() -> None:
    """起動時に必須の設定が揃っているか確認する。"""
    if not Config.SQLALCHEMY_DATABASE_URI:
        raise RuntimeError(
            "DATABASE_URL が設定されていません。backend/.env.example を .env にコピーしてください。"
        )
