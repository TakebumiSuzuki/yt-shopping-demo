# frontend

起動手順・構成はリポジトリ直下の [README.md](../README.md) を参照。

```bash
npm install
npm run dev        # http://localhost:5173 (バックエンドは別ターミナルで flask run)
npm run lint       # ESLint (--fix つき)
npm run format     # Prettier
npm run type-check # vue-tsc
npm run build      # 型チェック + 本番ビルド
```
