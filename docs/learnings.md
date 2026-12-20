# learnings — 踏んだ罠と対処

<!-- 書くのは「コードや git log から導出できないこと」だけ。
     形式は「症状 → 原因 → 対処（再発したらまず X を見る）」。日付は絶対日付。
     プロジェクト非依存のものには [harness候補] を付ける。harness-maintain が昇格を検討する。
     昇格先の優先順位: 検査スクリプト（check.sh）> スキル > AGENTS.core.md の文章 -->

## YYYY-MM-DD 例: タイトル

- 症状:
- 原因:
- 対処 / 再発したら:

## 2026-12-20 npm publish がエージェントのシェルから通らない

- 症状: `npm publish` が `E403`（2FA が無効）や `EOTP`（ワンタイムパスワードが要る）で止まる。`--auth-type=web` でも、URL を出した直後に `EOTP` で終了する。
- 原因: npm は 2FA が無効なアカウントからの publish を拒否する。2FA をパスキーにすると、認証はブラウザで行う。npm が認証を待つのは対話端末のときだけで、エージェントのシェルや Claude Code の `!` は対話端末ではない。
- 対処 / 再発したら: まず `npm profile get` で 2FA の状態を見る。publish はユーザーが普段のターミナルで `npm publish --auth-type=web` を実行する（`docs/releasing.md`）。
