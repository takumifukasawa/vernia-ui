# handoff — 現在地

<!-- 最終更新は絶対日付で。session-handoff が更新し、session-catchup が最初に読む。
     長期タスクの機械可読な進行状態は .harness/state/ に置き、ここには人間向けの要約だけ書く。 -->

最終更新: 2026-12-20

## いま何をしているか（1〜3 行）

カラー入力の作業（ColorPopover を第一候補にした、ColorTriangle）を main にマージし、`vernia-ui@0.1.0` を npm に公開した（2026-12-20）。

ブランチ `takumifukasawa/gesture-callbacks` で 0.2.0 を準備した（2026-12-20）: ドラッグする入力に `onDragStart` / `onDragEnd`（`DragLifecycleProps`、`DragEnd`）を足した。未 push・未公開。決定は `docs/decisions/0007-drag-lifecycle-callbacks.md`。

## 状態

<!-- 状態列に「検査 20 件 pass」「doctor OK=17 WARN=1」のような、コマンドを 1 回叩けば分かる数値を手で書かない。
     書いた瞬間から正しさの保証が無く、次のセッションが実測とズレたまま読む。
     出典列に叩くコマンドだけ書き、数値は都度そのコマンドで確認する。 -->

| 項目                   | 状態     | 出典                                                       |
| ---------------------- | -------- | ---------------------------------------------------------- |
| 部品だけに効くリセット | 検証済み | `src/reset.css`、`docs/decisions/0002-scoped-reset.md`     |
| agent-harness の導入   | 検証済み | `bash .harness/bin/harness doctor`                         |
| npm 公開（0.1.0）      | 検証済み | `npm view vernia-ui dist-tags.latest`、`docs/releasing.md` |

## NEXT（依存順。順序制約があれば明記）

1. `docs/spec/` に作るものを書く（まだ空）。

## 未確定事項（人間の判断待ち）

- 後回しにした項目は `docs/tech-debt.md` の #1（Knob の portal の出す先）。

## このセッションで触らなかったが確認したもの

-
