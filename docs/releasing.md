# releasing — npm への公開手順

パッケージ名は `vernia-ui`（https://www.npmjs.com/package/vernia-ui）。0.1.0 を 2026-12-20 に手元から初めて公開し、以後は CI から公開する。

## 手順

1. `package.json` の `version` を上げて commit し、`main` にマージして push する。
2. `.github/workflows/publish.yml` が走り、その version が npm に無ければ publish される。
   - `prepublishOnly` が `npm run check && npm run build` を先に実行する。落ちたら publish されない。
   - `-` を含む version（`0.2.0-beta.1`）は `next` タグで出る。`latest` は動かない。
   - version を上げない push では何も公開されない（ジョブは「nothing to publish」で終わる）。
3. GitHub の Actions タブで Publish のジョブが通ったことと、`npm view vernia-ui dist-tags.latest` が新しい version を返すことを確かめる。レジストリに反映されるまで数分かかる。

## 仕組み

npm の trusted publishing（GitHub Actions の OIDC）を使う。npm のトークンは GitHub に置いていない。

- npmjs.com の vernia-ui → Settings → Trusted publishing に GitHub Actions の設定がある。Organization or user は `takumifukasawa`、Repository は `vernia-ui`、Workflow filename は `publish.yml`。Allowed actions で直接の `npm publish` を許可している（許可しないと承認待ちの `npm stage publish` しか通らない）。
- workflow のファイル名を変えたら、npm 側の設定も作り直す（既存の設定は編集できない）。
- `package.json` の `repository.url` は GitHub のリポジトリと一致している必要がある。
- リポジトリが public なので、provenance（どのコミットと workflow でビルドしたかの証明）が自動で付く。
- trusted publishing には npm 11.5.1 以降が要る。workflow で `npm install -g npm@latest` している。

## 手元から publish するとき（CI が使えない場合）

- アカウントの 2FA はパスキーで、認証アプリの 6 桁コードは無い。`--otp=<コード>` は使えない。
- **普段のターミナル（Terminal.app や iTerm）** で `npm publish --auth-type=web` を実行し、表示された URL でパスキー認証する。
- エージェントのシェルや Claude Code の `!` からは publish できない。対話端末ではないので npm が認証を待たずに `EOTP` で終了する（`docs/learnings.md` の 2026-12-20 の項）。

## 注意

- 一度公開した version 番号は、取り消しても二度と使えない。
- レジストリには staged publishing の仮パッケージ `0.0.0-stage` が残っている。`latest` ではないのでインストールには影響しない。
