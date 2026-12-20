# releasing — npm への公開手順

パッケージ名は `vernia-ui`（https://www.npmjs.com/package/vernia-ui）。0.1.0 を 2026-12-20 に手元から初めて公開し、以後は CI が承認待ちとして置き、承認して公開する。

## 手順

1. `package.json` の `version` を上げて commit し、`main` にマージして push する。
2. `.github/workflows/publish.yml` が走る。その push で version が変わっていて、npm にまだ無ければ、検査（`npm run check`）とビルドを通したうえで npm に承認待ちとして置く（staged publishing、`npm stage publish`）。この時点ではまだ誰もインストールできない。
   - version を変えない push では何もしない（ジョブは「nothing to stage」で終わる）。
   - `-` を含む version（`0.2.0-beta.1`）は `next` タグで置く。`latest` は動かない。
3. 承認する。どちらかで、パスキーの認証を求められる。
   - npmjs.com にログイン → vernia-ui のページ → 承認待ちの version を開いて承認する。
   - 普段のターミナルで `npm stage list vernia-ui` → `npm stage approve <stage-id>`。
4. `npm view vernia-ui dist-tags.latest` が新しい version を返すことを確かめる。レジストリに反映されるまで数分かかる。

置いた version を取り下げるときは `npm stage reject <stage-id>`（パスキー認証が要る）。同じ version 番号で置き直すなら、取り下げてから Actions タブ → Publish → Run workflow で手動で回す。

## 仕組み

npm の trusted publishing（GitHub Actions の OIDC）を使う。npm のトークンは GitHub に置いていない。

- npmjs.com の vernia-ui → Settings → Trusted publishing に GitHub Actions の設定がある。Organization or user は `takumifukasawa`、Repository は `vernia-ui`、Workflow filename は `publish.yml`。Allowed actions は既定のまま（`npm stage publish` だけ。直接の `npm publish` と `npm dist-tag` は許可していない）。CI が乗っ取られても、承認なしには新しい version が出ない。
- Settings → Publishing access は "Require two-factor authentication and disallow bypass 2fa tokens"。2FA を飛ばすトークンでは publish できない。
- workflow のファイル名を変えたら、npm 側の設定も作り直す（既存の設定は編集できない）。
- CI からは承認待ちの version が見えない（OIDC のトークンでは `npm stage list` を実行できない）。そのため workflow は「その push で version が変わったか」で置くかどうかを決める。
- `package.json` の `repository.url` は GitHub のリポジトリと一致している必要がある。
- trusted publishing には npm 11.5.1 以降が要る。workflow で `npm install -g npm@latest` している。

## 手元から publish するとき（CI が使えない場合）

- アカウントの 2FA はパスキーで、認証アプリの 6 桁コードは無い。`--otp=<コード>` は使えない。
- **普段のターミナル（Terminal.app や iTerm）** で `npm publish --auth-type=web` を実行し、表示された URL でパスキー認証する。
- エージェントのシェルや Claude Code の `!` からは publish できない。対話端末ではないので npm が認証を待たずに `EOTP` で終了する（`docs/learnings.md` の 2026-12-20 の項）。

## 注意

- 一度公開した version 番号は、取り消しても二度と使えない。
- レジストリには staged publishing の仮パッケージ `0.0.0-stage` が残っている。`latest` ではないのでインストールには影響しない。
