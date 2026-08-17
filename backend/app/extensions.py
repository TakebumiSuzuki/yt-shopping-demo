"""Flask 拡張のインスタンスを置く場所。

create_app() とは別ファイルに分ける理由:
models.py は db を import したい。一方 create_app() は models を import したい。
同じファイルに置くと import が輪になって (循環 import) 落ちるため、
db だけを独立させて双方から参照できるようにしている。
"""

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """SQLAlchemy 2.0 系のモデル基底クラス。

    1.x 系の declarative_base() 関数に代わるもので、型注釈 (Mapped[...]) から
    カラムの型と NULL 可否を推論できるようになる。
    """


db = SQLAlchemy(model_class=Base)
