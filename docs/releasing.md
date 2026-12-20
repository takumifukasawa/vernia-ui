# releasing — npm への公開手順

パッケージ名は `vernia-ui`（https://www.npmjs.com/package/vernia-ui）。0.1.0 を 2026-12-20 に初めて公開した。

## 手順

1. `package.json` の `version` を上げて commit し、`main` にマージする。
2. **普段のターミナル（Terminal.app や iTerm）** で、`main` を checkout している worktree に移って実行する。

   ```sh
   npm publish --auth-type=web
   ```

   - `prepublishOnly` が `npm run check && npm run build` を先に実行する。落ちたら publish されない。
   - 表示される `https://www.npmjs.com/auth/cli/...` を開き（Enter でブラウザが開く）、パスキーで認証する。
   - `+ vernia-ui@<version>` が出たら成功。レジストリに反映されるまで数分かかる。

3. `npm view vernia-ui dist-tags.latest` で新しい version が `latest` になったことを確かめる。

## 注意

- アカウントの 2FA はパスキーで、認証アプリの 6 桁コードは無い。`--otp=<コード>` は使えない。
- エージェントのシェルや Claude Code の `!` からは publish できない。対話端末ではないので npm が認証を待たずに `EOTP` で終了する（`docs/learnings.md` の 2026-12-20 の項）。
- 一度公開した version 番号は、取り消しても二度と使えない。
- レジストリには staged publishing の仮パッケージ `0.0.0-stage` が残っている。`latest` ではないのでインストールには影響しない。
