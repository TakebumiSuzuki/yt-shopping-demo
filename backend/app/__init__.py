"""アプリケーションファクトリ。

Flask のインスタンスをモジュール直下で作らず、関数の中で作って返す形にしている
(= ファクトリパターン)。設定を差し替えた別インスタンスを作れるので、
将来テストを書くときにテスト用 DB を指した app を用意できる。
"""

from flask import Flask

from app.config import Config, check_config
from app.extensions import db


def create_app(config_object: type[Config] = Config) -> Flask:
    check_config()

    app = Flask(__name__)
    # from_object は「大文字の属性だけ」を app.config に取り込む。
    app.config.from_object(config_object)

    # JSON のキーをアルファベット順に並べ替えず、to_dict() の定義順のまま返す。
    # (Flask 2.3 以降、この設定は app.config ではなく app.json に移った)
    app.json.sort_keys = False

    db.init_app(app)

    # models を import しておかないと、db.metadata にテーブル定義が登録されず、
    # Alembic の自動生成が「テーブルが 1 つも無い」と判断してしまう。
    # 関数の外に置くと循環 import になるため、ここで import する。
    from app import models  # noqa: F401
    from app.api.cases import bp as cases_bp

    app.register_blueprint(cases_bp, url_prefix="/api")

    @app.get("/api/health")
    def health() -> dict:
        """疎通確認用。フロントからは使わない。"""
        return {"status": "ok"}

    return app
