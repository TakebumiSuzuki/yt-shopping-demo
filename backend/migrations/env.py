"""Alembic の実行環境設定。

alembic コマンドは毎回このファイルを実行してから、versions/ の中の
マイグレーションを走らせる。ここでやることは 2 つだけ:

  1. どの DB に繋ぐか (URL) を教える
  2. 「あるべきスキーマ」がどこに定義されているか (metadata) を教える

2 を教えることで、alembic revision --autogenerate が
「あるべき姿」と「今の DB」を突き合わせて差分を書き出せるようになる。
"""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app import create_app
from app.extensions import db

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# alembic.ini に接続情報を書くと、パスワードがリポジトリに入ってしまう。
# そのため .env から読んだ値 (Flask の設定) を実行時に上書きする。
# create_app() 側で .env の読み込みと必須チェックが済んでいる。
app = create_app()
config.set_main_option("sqlalchemy.url", app.config["SQLALCHEMY_DATABASE_URI"])

# create_app() の中で models を import しているので、この時点で
# db.metadata には cases テーブルの定義が入っている。
target_metadata = db.metadata


def run_migrations_offline() -> None:
    """DB に繋がず SQL 文だけを出力するモード。今回は使わないが標準構成として残す。"""
    context.configure(
        url=config.get_main_option("sqlalchemy.url"),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """実際に DB へ接続して適用するモード。"""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            # カラムの型変更 (例: Text -> String(200)) も差分として検出する。
            # 既定では無効で、型を変えても autogenerate が気付かない。
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
