# decisions — 決定記録

1 決定 = 1 ファイル。`NNNN-kebab-title.md`。書き換えず、覆す時は新しい決定を足して旧決定に「superseded by NNNN」を書く。

| #    | タイトル                                                                                                                                             | 状態           | 日付       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ---------- |
| 0001 | [optical-y と flat はテーマの項目に残す](0001-optical-y-and-flat-stay-in-theme.md)                                                                   | 採用           | 2026-12-16 |
| 0002 | [部品の中だけに効くリセットを styles.css に入れる](0002-scoped-reset.md)                                                                             | 採用           | 2026-12-16 |
| 0003 | [カラー入力の第一候補を ColorPopover にし、popover に H S V A の数値欄を置く](0003-color-popover-first-candidate.md)                                 | 採用           | 2026-12-17 |
| 0004 | [ColorDragField のドラッグ中のキーを Shift = hue、Alt = 明度、Shift+Alt = saturation にする](0004-color-drag-shift-alt-saturation.md)                | 採用           | 2026-12-17 |
| 0005 | [ColorDragField のドラッグを、押下中に出る色相環を回す操作にする](0005-color-drag-wheel-turn.md)                                                     | 採用（試行中） | 2026-12-17 |
| 0006 | [入力の部品から CSS のトランジションとアニメーションを外す](0006-no-css-animation.md)                                                                | 採用           | 2026-12-17 |
| 0007 | [ドラッグの開始と終了を onDragStart / onDragEnd で持ち主に知らせる](0007-drag-lifecycle-callbacks.md)                                                | 採用           | 2026-12-20 |
| 0008 | [値の入力だけでなく、ボタンや文字入力などの基本部品も vernia-ui に置く](0008-basic-parts-beyond-inputs.md)                                           | 採用           | 2026-12-20 |
| 0009 | [NumberField に色のランプ（track）、対数目盛り（scale: 'log'）、ダブルクリックのリセット（defaultValue）を足す](0009-numberfield-track-log-reset.md) | 採用           | 2026-12-23 |
| 0010 | [組み込みの説明文を tip などの props で差し替えられるようにする](0010-replaceable-tips.md)                                                           | 採用           | 2026-12-23 |

## テンプレート

```markdown
# NNNN: タイトル

- 日付: YYYY-MM-DD
- 状態: 採用 / 廃止（superseded by NNNN）

## 背景

## 採用案

## 落選案と落選理由

## 影響・やり直す条件
```
