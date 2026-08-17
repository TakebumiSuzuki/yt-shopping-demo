# 実装計画 — Step 1: 投稿とGS回答の機能

作成日: 2026-08-17

---

## 1. このアプリの目的

YouTube Shopping チームで、動画と紐づけられた販売商品が適切かどうかの**判断基準をすり合わせる（キャリブレーション）** ためのアプリ。

- 一般メンバーが、判断に迷う具体事例を投稿する
- GS（上位判断者）が、それに対する裁定と理由を回答する
- これを月15件ほど積み重ね、マニュアルではカバーしきれない判断例を蓄積する

将来的には、蓄積された判例を AI に渡して新規ケースの判定や類似判例の抽出を行う構想があるが、**本計画のスコープ外**。

---

## 2. 今日のスコープ

### やること

- 投稿（一般メンバー）と回答（GS）の保存
- 1ページのみの画面（一覧 + オーバーレイ）
- 一覧のフィルタ・並び替え・ページネーション（すべてフロント側）
- YouTube 動画のサムネイル表示と、オーバーレイ内での再生・シーク
- 入力バリデーション（フロント + バックエンドの両方）とトースト通知
- lint / format 設定、`.gitignore`、`README.md`

### やらないこと

- 抽象化ルールのテーブル（Step 2）
- AI によるルール生成、chatbot 機能（Step 2 / Step 3）
- ログイン・認証・権限管理（将来追加）
- 回答の修正履歴（上書きとする）
- 自動テスト（今回は書かない）

---

## 3. 技術スタック（確定・バージョン確認済み）

### バックエンド

| パッケージ | 最新版 | 備考 |
|---|---|---|
| Flask | 3.1.3 | Blueprint を使用 |
| Flask-SQLAlchemy | 3.1.1 | SQLAlchemy 2.0 の `DeclarativeBase` に対応 |
| SQLAlchemy | 2.0.52 | 2.0 の新構文（`Mapped` / `mapped_column`） |
| Alembic | 1.19.1 | 初回からマイグレーション管理 |
| Pydantic | 2.13.4 | リクエスト/レスポンスのスキーマと検証 |
| psycopg | 3.3.4 | Postgres ドライバ（v3系） |
| python-dotenv | 1.2.3 | `.env` の読み込み |
| ruff | (導入済み) | devcontainer にインストール済み |

- 依存管理は `backend/pyproject.toml` + `uv`
- Dockerfile には追記しない（環境とプロジェクト依存を分離する）
- **flask-cors は不要**。Vite の proxy 経由で同一オリジンになるため
- email 形式の検証に Pydantic の `EmailStr` を使う場合は `pydantic[email]` が必要

### フロントエンド

| パッケージ | 最新版 |
|---|---|
| Vue | 3.5.41 |
| Vite | 8.2.1 |
| TypeScript | ~~7.0.2~~ → **6.0.3**（下の「実装時の変更点」を参照） |
| axios | 1.19.0 |
| tailwindcss | 4.3.3 |
| @tailwindcss/vite | 4.3.3 |
| @vitejs/plugin-vue | 6.0.8 |
| lucide-vue-next | 1.0.0 |
| eslint | 10.8.1 |
| prettier | 3.9.6 |
| eslint-plugin-vue | 10.10.0 |
| @vue/eslint-config-typescript | 14.9.0 |
| @vue/eslint-config-prettier | 10.2.0 |

**Axios を採用する。** `fetch` でも足りる規模だが、将来ログインを追加した際に interceptor で認証トークンを一括付与できる利点を取る。

### インフラ

- Postgres … `.devcontainer/docker-compose.yml` にサービスとして追加
- Flask (5000) と Vite (5173) は devcontainer 内で手動起動
- Vite の proxy で `/api` を Flask に転送

### コーディング規約

- Python の型は `str | None` / `list[str]` を使う。**`Optional` / `List` は使わない**
- UI の表示文字列はすべて英語（利用者は米英のメンバー）

---

## 4. ディレクトリ構成

```
/workspaces/cc-dev-container/
├── .devcontainer/
│   └── docker-compose.yml          ← postgres サービスを追加（要 Rebuild）
├── .gitignore
├── README.md                       ← 起動手順
├── docs/
│   └── implementation-plan.md      ← 本ファイル
├── backend/
│   ├── pyproject.toml              依存 + [tool.ruff] 設定
│   ├── .env                        DB接続情報（gitignore 対象）
│   ├── .env.example                コミットする雛形
│   ├── alembic.ini
│   ├── migrations/                 ← コミットする
│   │   └── versions/
│   └── app/
│       ├── __init__.py             create_app() ファクトリ
│       ├── config.py               .env を読み込む
│       ├── extensions.py           SQLAlchemy インスタンス
│       ├── models.py               Case モデル
│       ├── schemas.py              Pydantic スキーマ
│       ├── errors.py               エラーレスポンスの共通化
│       └── api/
│           ├── __init__.py
│           └── cases.py            Blueprint: /api/cases
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── eslint.config.js
    ├── .prettierrc
    ├── index.html
    └── src/
        ├── main.ts
        ├── App.vue
        ├── style.css               Tailwind の import と dark variant
        ├── types.ts                Case 型、VerdictType
        ├── api.ts                  axios インスタンスと API 呼び出し
        ├── composables/
        │   ├── useTheme.ts         ダーク/ライト切替と localStorage
        │   ├── useToast.ts         トースト通知の状態管理
        │   └── useYouTubePlayer.ts IFrame Player API のラッパ
        ├── utils/
        │   ├── youtube.ts          動画ID抽出、サムネイルURL生成
        │   ├── timestamp.ts        @12:15 のパース
        │   ├── date.ts             "17 Aug 2026, 14:32" 形式
        │   └── validation.ts       フロント側の入力検証
        └── components/
            ├── ThemeToggle.vue
            ├── ToastContainer.vue
            ├── FilterBar.vue
            ├── CaseTable.vue
            ├── CaseRow.vue
            ├── VerdictBadge.vue
            ├── Pagination.vue
            └── CaseOverlay.vue
```

---

## 5. DB 仕様

### enum: `verdict_type`

```
BRAND_MATCH | PRODUCT_UTILITY | CHANNEL_RELEVANCE | NOT_RELATED
```

### テーブル: `cases`

| カラム | 型 | NULL | 説明 |
|---|---|---|---|
| `id` | serial | PK | |
| `video_url` | text | NOT NULL | YouTube の動画URL |
| `ambiguity` | text | NOT NULL | 曖昧だと感じる点。`@12:15` 記法を含みうる |
| `initial_verdict` | verdict_type | NOT NULL | 投稿者自身の判断 |
| `author_email` | text | NOT NULL | 投稿者。認証がないので手入力 |
| `created_at` | timestamptz | NOT NULL | |
| `final_verdict` | verdict_type | NULL | GSの判断。**NULL なら未回答** |
| `reasoning` | text | NULL | GSの回答理由 |
| `responder_email` | text | NULL | 回答者 |
| `answered_at` | timestamptz | NULL | |

### 設計上の決定と理由

- **1テーブルに投稿と回答を同居させる。** 投稿と回答が1対1で、認証もないため分割の利点がない。副次的に `final_verdict IS NULL` が「未回答」の判定になる
- **`video_id` カラムは持たない。** `video_url` から導出できる派生値のため。フロント側で表示時にパースする
- **`@12:15` 用のカラムは持たない。** `ambiguity` のテキスト内にそのまま保存し、フロントが表示時にパースしてリンク化する
- **email を識別子にする。** 将来ログインを追加した際、認証プロバイダが返す値がそのまま email なので、カラム定義を変えずに移行できる
- **`initial_verdict` と `final_verdict` の差分が、このアプリの核心的な指標になる。** 一般メンバーとGSの判断のズレが SQL 一本で出せる

---

## 6. API 仕様

Blueprint を `/api` にマウントする。

| メソッド | パス | 内容 |
|---|---|---|
| `GET` | `/api/cases` | **全件返す**（フィルタ・並び替え・ページングはフロント側） |
| `POST` | `/api/cases` | 新規投稿 |
| `PUT` | `/api/cases/<id>` | 全項目の更新（投稿・回答の両方） |
| `DELETE` | `/api/cases/<id>` | 削除 |

### サーバー側の挙動

- `answered_at` は、`final_verdict` が NULL → 非NULL に変化したときにサーバーが現在時刻をセットする。以降の修正では更新しない
- `created_at` はサーバー側でセット
- **バリデーションはバックエンドでも行う**（フロントだけに任せない）

### バリデーション規則

Pydantic スキーマで定義し、フロント側の `utils/validation.ts` でも同じ規則を実装する。

| 項目 | 規則 |
|---|---|
| `video_url` | 必須。**YouTube のURLとして動画IDが抽出できること** |
| `ambiguity` | 必須。空文字・空白のみは不可 |
| `initial_verdict` | 必須。enum の4値のいずれか |
| `author_email` | 必須。email 形式 |
| `final_verdict` | 任意。指定時は enum の4値のいずれか |
| `reasoning` | `final_verdict` が指定されている場合は必須 |
| `responder_email` | `final_verdict` が指定されている場合は必須。email 形式 |

### エラーレスポンス

検証失敗時は 400 を返し、本文にフィールド単位のエラーを含める。

```json
{
  "error": "validation_failed",
  "details": {
    "video_url": "Not a valid YouTube URL.",
    "ambiguity": "This field is required."
  }
}
```

---

## 7. UI 仕様

### 全体

- **1ページのみ**
- ダーク/ライト切替スイッチを画面右上に配置。OS設定を初期値とし、選択は `localStorage` に保存
- フラットデザイン。**グラデーション・影を使わない**
- ボタンには Lucide のアイコンを左側に付ける（例: Edit ボタンに編集アイコン）
- フォントは Inter
- 表示文字列はすべて英語

### verdict バッジの配色

4種類すべてを色分けする。業務アプリとして騒がしくならないよう、**彩度を抑えたフラットな色**を使う。

| verdict | 色 |
|---|---|
| `BRAND_MATCH` | 青 |
| `PRODUCT_UTILITY` | 緑 |
| `CHANNEL_RELEVANCE` | 琥珀 |
| `NOT_RELATED` | 赤 |

ライト/ダーク両方で読みやすいコントラストを確保する。

### 一覧テーブル

右上に `New Case` ボタンを配置。行の高さは約3行分。

```
┌──────┬──────────────────────┬─────────────┬──────────────────────┬─────────────┐
│      │動画の12:15で紹介され │ a@ex.com    │チャンネルの主題と商品│ gs@ex.com   │
│サムネ │ている商品が、実際に  │ 17 Aug 2026 │が無関係であるため、  │ 19 Aug 2026 │
│      │は主題と無関係で…    │ 14:32       │本件は…              │ 09:10       │
│      │       [BRAND_MATCH]  │             │  [CHANNEL_RELEVANCE] │             │
└──────┴──────────────────────┴─────────────┴──────────────────────┴─────────────┘
       ambiguity              投稿者        reasoning              回答者
       + initial_verdict                    + final_verdict
```

- テキストは3行で切り詰め、超過分は `…` で表示
- **verdict バッジはセル右下に固定表示し、切り詰めの影響を受けない**
  （テキスト末尾に置くと、長い投稿ほどバッジが切り落とされてしまうため）
- 投稿者・回答者は email と日時を縦積みにして横幅を節約
- **未回答の行**は `reasoning` セルが空になり、代わりに `[Answer]` バッジを**セル中央**に表示。クリックでオーバーレイが開く（行クリックと同じ挙動）
- `@12:15` のリンク化は**一覧では行わない**（切り詰めるため）。オーバーレイ内のみ
- **サムネイルの取得に失敗した場合**（動画が非公開・削除済み・URLが不正など）は、同じサイズの灰色ボックスを表示する

### フィルタ・並び替え・ページネーション

すべてフロント側で処理する（`GET /api/cases` で全件取得済みのため）。

- 並び替え: 投稿日時の新しい順（既定） / 古い順
- フィルタ:
  - 回答者（`responder_email`）で絞り込み
  - キーワード検索 — 対象は **`ambiguity` と `reasoning` の両方**
  - `final_verdict` で絞り込み
- ページネーション — **1ページあたり 10 件**

> **なぜフロント側か**: 月15件のペースでは数年間データ量が問題にならず、API が `GET /api/cases` 1本で済む。絞り込みも通信なしで即座に反応する。将来サーバー側へ移す場合も、フロントのロジックをそのまま SQL に翻訳するだけで済む。

### トースト通知

画面の隅に一時的なメッセージを表示する。フラットデザインに合わせ、影は使わない。

| 場面 | 種別 |
|---|---|
| 保存成功 / 削除成功 | 成功 |
| 保存失敗（バリデーションエラー、通信エラー） | エラー |
| 読み込み失敗 | エラー |

バリデーションエラーは、トーストに加えて**該当フィールドの直下にもメッセージを表示**する（どこが問題か分かるようにするため）。

### オーバーレイ

行クリック / `@12:15` クリック / `New Case` ボタンで開く。

```
┌──────────────────────────────────────────────┐
│                                        [×]   │
│  ┌────────────────────────────────────┐      │
│  │   YouTube プレイヤー                │      │
│  │   (URL未入力時は灰色のプレースホルダ) │      │
│  └────────────────────────────────────┘      │
│  video_url  [                          ]     │
│                                              │
│  ── Submission ────────────────────────      │
│  ambiguity        [                    ]     │
│  initial_verdict  [ ▼ 4択            ]      │
│  author_email     [                    ]     │
│                                              │
│  ── Verdict ───────────────────────────      │
│  reasoning        [                    ]     │
│  final_verdict    [ ▼ 4択            ]      │
│  responder_email  [                    ]     │
│                                              │
│  [Delete]                  [Save] [Close]    │
└──────────────────────────────────────────────┘
```

#### 閲覧モードと編集モード

**textarea はプレーンテキストしか描画できず、`@12:15` をリンク化できない。** そのため2モードに分ける。

| モード | 挙動 |
|---|---|
| 閲覧（既定） | `@12:15` がリンクとして機能。クリックで動画をシーク |
| 編集 | `Edit` ボタンで**オーバーレイ全体**（video_url / ambiguity / verdict / email / reasoning すべて）が入力可能に。保存で閲覧へ戻る |

- **新規作成時は最初から編集モード**で開く
- 動画のスペースは最初から確保し、URL未入力時は灰色のプレースホルダを表示。URLを入力するとプレイヤーが出るので、投稿者が動画を確認できる
- 削除ボタンを配置。現段階では認証がないため誰でも削除できる実装でよい（将来、権限機能で管理者のみに制限する）
- **削除時は確認ダイアログを出す。** 誰でも削除できる状態なので、誤操作の防止として必須

#### タイムスタンプのシーク

`@12:15` および `@1:02:15`（1時間超）に対応。1つのテキストに複数含まれうる。

**iframe の再読み込みではなく、IFrame Player API でシークする**（再読み込みだと毎回動画が止まるため）。

---

## 8. 確認済みの技術情報

実装前に一次情報で検証した内容。

### Tailwind CSS v4 の導入（v3 から手順が変更されている）

出典: https://tailwindcss.com/docs/installation/using-vite

```bash
npm install tailwindcss @tailwindcss/vite
```

```typescript
// vite.config.ts
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [tailwindcss()],
})
```

```css
/* src/style.css */
@import "tailwindcss";
```

> v4 では `tailwind.config.js` と `npx tailwindcss init` は既定で不要。PostCSS 設定も不要。

### Tailwind v4 のダークモード手動切替

出典: https://tailwindcss.com/docs/dark-mode

既定の `dark:` は `prefers-color-scheme` に連動する。手動トグルには `@custom-variant` で上書きする。

```css
@import "tailwindcss";
@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));
```

```html
<html data-theme="dark">
```

### YouTube IFrame Player API

出典: https://developers.google.com/youtube/iframe_api_reference

```javascript
// スクリプトの読み込み
const tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
document.body.appendChild(tag);

// API 準備完了時にグローバル関数が呼ばれる
function onYouTubeIframeAPIReady() {
  const player = new YT.Player('player', {
    videoId: 'M7lc1UVf-VE',
    playerVars: { playsinline: 1 },
    events: { onReady: onPlayerReady },
  });
}
```

- シーク: `player.seekTo(seconds: Number, allowSeekAhead: Boolean): Void`
- `onReady` はプレイヤーの読み込み完了時に発火。それ以前に API を呼んではいけない
- **開始時刻専用の playerVar は存在しない。** 動画を差し替えつつ頭出しする場合は `player.cueVideoById({ videoId, startSeconds })` を使う

### YouTube サムネイル URL

実際に HTTP リクエストして応答を確認済み。

| 形式 | URL | 結果 |
|---|---|---|
| 中画質 | `https://img.youtube.com/vi/{VIDEO_ID}/mqdefault.jpg` | 200 / 約10KB |
| 高画質 | `https://img.youtube.com/vi/{VIDEO_ID}/hqdefault.jpg` | 200 / 約21KB |
| 最高画質 | `https://img.youtube.com/vi/{VIDEO_ID}/maxresdefault.jpg` | 200 / 約65KB |

一覧の小さいサムネイルには `mqdefault` で十分。API キーは不要。

### 動画URLから動画IDを抽出する規則

| URL 形式 | ID の位置 |
|---|---|
| `youtube.com/watch?v=dQw4w9WgXcQ` | クエリパラメータ `v` |
| `youtu.be/dQw4w9WgXcQ` | パス第1セグメント |
| `youtube.com/shorts/dQw4w9WgXcQ` | パス第2セグメント |

共有時に `?si=...` や `&t=30` が付与されるため、単純な文字列分割では抽出できない。
URL をパースして形式ごとに分岐する。バックエンドのバリデーションでも同じ規則を実装する。

---

## 9. 実装手順

上から順に進める。各ステップの完了時に動作を確認してから次へ進む。

### Step 0 — 準備

1. `docs/implementation-plan.md`（本ファイル）を作成 ✅
2. `.gitignore` を作成（`node_modules` / `.venv` / `__pycache__` / `.env` / `dist` など）

### Step 1 — Postgres の追加

3. `.devcontainer/docker-compose.yml` に `postgres` サービスを追加
   - named volume でデータを永続化
   - 環境変数（DB名 / ユーザー / パスワード）を定義
4. **devcontainer を Rebuild**（ユーザーの操作が必要）
5. `psql` で接続確認

### Step 2 — バックエンドの土台

6. `backend/pyproject.toml` を作成（依存 + `[tool.ruff]` 設定）し、`uv sync`
7. `backend/.env` と `.env.example` を作成（`DATABASE_URL` など）
8. `app/config.py` — `.env` の読み込み
9. `app/extensions.py` — Flask-SQLAlchemy インスタンス
10. `app/__init__.py` — `create_app()` ファクトリ、Blueprint 登録
11. `app/models.py` — `Case` モデル（`Mapped` / `mapped_column` 構文、enum 定義）
12. `alembic init` → 初回マイグレーション生成 → `alembic upgrade head`
13. テーブルが作成されたことを `psql` で確認

### Step 3 — API

14. `app/schemas.py` — Pydantic スキーマ（作成用 / 更新用 / レスポンス用）+ バリデーション規則
15. `app/errors.py` — バリデーションエラーを統一形式に変換
16. `app/api/cases.py` — Blueprint に4つのエンドポイントを実装
17. `answered_at` の自動セット処理
18. `flask run` で起動し、`curl` で4エンドポイント + 異常系（バリデーション失敗）を確認
19. 確認用のシードデータを数件投入

### Step 4 — フロントエンドの土台

20. `npm create vite@latest frontend` （Vue + TypeScript）
21. Tailwind v4 / Lucide / axios を導入、`vite.config.ts` にプラグインと `/api` proxy を設定
22. `eslint.config.js` と `.prettierrc` を作成
23. `src/style.css` に `@import` と `@custom-variant dark` を記述、Inter フォントを読み込み
24. `src/types.ts` — `Case` 型と `VerdictType`
25. `src/api.ts` — axios インスタンス（baseURL、エラーハンドリング）
26. `npm run dev` で起動し、API からデータを取得できることを確認

### Step 5 — ユーティリティ

27. `utils/youtube.ts` — 3形式に対応した動画ID抽出、サムネイルURL生成
28. `utils/timestamp.ts` — `@12:15` / `@1:02:15` のパース（複数対応、秒数へ変換）
29. `utils/date.ts` — `17 Aug 2026, 14:32` 形式のフォーマット
30. `utils/validation.ts` — バックエンドと同じ検証規則
31. `composables/useTheme.ts` — OS設定を初期値、`localStorage` に保存、`data-theme` を切替
32. `composables/useToast.ts` — トーストの状態管理

### Step 6 — 一覧画面

33. `ThemeToggle.vue` — 右上のダーク/ライト切替
34. `ToastContainer.vue` — トースト表示
35. `VerdictBadge.vue` — 4色の色分けバッジ、未回答時の `[Answer]` 表示
36. `CaseRow.vue` — サムネイル、3行切り詰め、バッジの右下固定
37. `CaseTable.vue` — 行の組み立て
38. `FilterBar.vue` — 並び替え、回答者、キーワード、`final_verdict` の絞り込み
39. `Pagination.vue`
40. `App.vue` で結線し、一覧が正しく表示・絞り込みできることを確認

### Step 7 — オーバーレイ

41. `composables/useYouTubePlayer.ts` — IFrame API の読み込み、`YT.Player` 生成、`seekTo`
42. `CaseOverlay.vue`
    - 上部にプレイヤー（URL未入力時は灰色プレースホルダ）
    - 閲覧モード（`@12:15` リンク有効）と編集モードの切替
    - 保存 / 削除 / 閉じる、フィールド単位のエラー表示
    - 新規作成時は編集モードで開く
43. 行クリック・`New Case` ボタンからの開閉を結線
44. タイムスタンプのクリックでシークすることを確認

### Step 8 — 仕上げ

45. `README.md` に起動手順を記載
    - Postgres の起動確認
    - `cd backend && uv sync && flask run`
    - `cd frontend && npm install && npm run dev`
    - マイグレーションの適用手順
46. ruff / ESLint / Prettier を全ファイルに適用
47. 投稿 → 一覧表示 → 回答 → 修正 → 削除 の一連の流れを確認
48. ダーク/ライト両方で表示崩れがないか確認
49. 影・グラデーションが混入していないか確認

---

## 10. 作業分担

コンテナ内には **docker CLI も docker socket も存在しない**（確認済み）。そのため Postgres コンテナの起動だけは実行できない。

| 作業 | 担当 |
|---|---|
| ファイルの作成・編集すべて | Claude |
| `uv sync`（Python依存のインストール） | Claude |
| `npm install`（Node依存のインストール） | Claude |
| Alembic のマイグレーション生成・適用 | Claude |
| Flask / Vite の起動と動作確認 | Claude |
| **devcontainer の Rebuild** | **ユーザー** |

`.devcontainer/docker-compose.yml` に Postgres を追加した後、VS Code のコマンドパレットから
`Dev Containers: Rebuild Container` を実行してもらう必要がある。
このステップが完了するまで Step 2 以降には進めない。

未決定事項は現時点でなし。実装中に判断が必要になった場合は都度確認する。

---

## 11. 前提として合意済みの事項

- GS が回答を修正した場合は**上書き**とし、履歴は残さない
- 認証がないため、**誰でも編集・削除できる**実装でよい
- 判断は 4 種類のみ。「まだ判断がつかない」状態は `final_verdict` を NULL のままにすることで表現する
- Alembic の `migrations/` は**コミットする**（スキーマの変更履歴そのものであるため）
- `.env` はコミットせず、`.env.example` を雛形としてコミットする
- 自動テストは今回書かない

---

## 12. 実装時の変更点

計画から実際にズレた箇所と、その理由。

### TypeScript 7.0.2 → 6.0.3

npm の `latest` は 7.0.2 だが、**`typescript-eslint` 8.67.0 の peerDependency が
`typescript >=4.8.4 <6.1.0`** で、7 系を入れると ESLint が動かなくなる。
`npm create vite` が既定で入れる `~6.0.2` をそのまま使うことにした。
（TypeScript 7 は Go 実装への移植版で、周辺ツールの対応がまだ追いついていない）

なお `baseUrl` は TS 6 で非推奨になったため使っていない。
パスエイリアス `@/*` は `paths` に相対パスを書くだけで動く。

### オーバーレイの video_url

閲覧モードでは URL 文字列を表示しない（編集モードの入力欄だけ残す）。
すぐ上のプレイヤーが動画そのものを見せているため、URL を並べても情報が増えないため。

### 追加したファイル（4 節の構成には無かったもの）

| ファイル | 理由 |
|---|---|
| `backend/app/youtube.py` | 動画 ID の抽出をスキーマから分離。フロントの `utils/youtube.ts` と対になる |
| `backend/seed.py` | 画面確認用のダミーデータ投入。26 件（回答済み 18 / 未回答 8） |
| `frontend/src/components/TimestampText.vue` | `@12:15` のリンク化。ambiguity と reasoning の 2 か所で使うため部品にした |

### `.gitignore`

新規作成せず、既存のものをそのまま使った。`.env` / `node_modules/` /
`__pycache__/` / `.venv/` / `dist/` / `.ruff_cache/` はすべて既に含まれていた。

### `answered_at` を NULL に戻す場合

計画では「NULL → 非 NULL のときにセットする」としか書いていなかった。
実装では、`final_verdict` が非 NULL → NULL に戻された場合に
`answered_at` も NULL に戻すようにした。
そうしないと「未回答なのに回答日時がある」矛盾した行になるため。
