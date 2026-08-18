# Calibration

YouTube Shopping チームで、動画と紐づけられた販売商品が適切かどうかの
**判断基準をすり合わせる（キャリブレーション）** ためのアプリ。

- 一般メンバーが、判断に迷う具体事例を投稿する
- GS（上位判断者）が、それに対する裁定と理由を回答する

判断は 4 種類: `Brand Match` / `Product Utility` / `Channel Relevance` / `Not Related`

実装計画と設計の経緯は [docs/implementation-plan.md](docs/implementation-plan.md) にある。

---

## 構成

```
backend/    Flask + SQLAlchemy 2.0 + Alembic + Pydantic  (ポート 5000)
frontend/   Angular 20 + TypeScript + Tailwind CSS v4    (ポート 4200)
postgres    .devcontainer/docker-compose.yml のサービス   (ポート 5432)
```

Postgres は devcontainer と一緒に起動する。Flask と Angular は手動で起動する。

---

## 起動手順

devcontainer を開いた状態で、ターミナルを 2 つ使う。

### 1. Postgres が動いているか確認

```bash
PGPASSWORD=app_password psql -h postgres -U app -d calibration -c '\dt'
```

`cases` テーブルが出れば準備完了。接続できない場合は devcontainer の Rebuild を試す。

### 2. バックエンド（ターミナル 1）

```bash
cd backend
cp .env.example .env      # 初回のみ
uv sync                   # 依存のインストール
uv run alembic upgrade head   # テーブル作成（初回・スキーマ変更時のみ）
uv run flask run
```

→ http://localhost:5000/api/cases

### 3. フロントエンド（ターミナル 2）

```bash
cd frontend
npm install               # 初回のみ
npm run dev               # ng serve と同じ
```

→ http://localhost:4200

`frontend/proxy.conf.json` の設定により、開発サーバーが `/api` へのリクエストを
Flask (5000) へ中継する。ブラウザからは 4200 番だけを見ればよい（CORS の設定は不要）。

---

## 開発用データ

画面を確認するためのダミーデータを 26 件入れる。**既存の cases は全削除される。**

```bash
cd backend && uv run python seed.py
```

---

## マイグレーション

スキーマを変えたときは `backend/app/models.py` を編集してから:

```bash
cd backend
uv run alembic revision --autogenerate -m "説明"   # 差分から生成
# migrations/versions/ に出来たファイルを必ず目視で確認する
uv run alembic upgrade head                        # 適用
uv run alembic downgrade -1                        # 1 つ戻す
```

`migrations/` はスキーマの変更履歴そのものなのでコミットする。

---

## Lint / Format

```bash
# バックエンド
cd backend && uv run ruff check . && uv run ruff format .

# フロントエンド
cd frontend && npm run lint && npm run format && npm run type-check
```

---

## API

| メソッド | パス | 内容 |
|---|---|---|
| `GET` | `/api/cases` | 全件返す（絞り込み・並び替え・ページングはフロント側） |
| `POST` | `/api/cases` | 新規投稿 |
| `PUT` | `/api/cases/<id>` | 全項目の更新（投稿・回答の両方） |
| `DELETE` | `/api/cases/<id>` | 削除 |

検証に失敗すると 400 とフィールド単位のエラーが返る。

```json
{
  "error": "validation_failed",
  "details": { "video_url": "Not a valid YouTube URL." }
}
```

---

## 現時点で入っていないもの

ログイン・認証・権限管理（誰でも編集・削除できる）、回答の修正履歴、自動テスト。
AI によるルール生成と chatbot は今後の段階（Step 2 / Step 3）。
