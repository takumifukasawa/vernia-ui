# 0007: ドラッグの開始と終了を onDragStart / onDragEnd で持ち主に知らせる

- 日付: 2026-12-20
- 状態: 採用

## 背景

undo や記録モードを持つアプリは、1 回のドラッグを undo 1 回にまとめ、ドラッグが取り消されたかを知る必要がある。0.1.x の入力は `onChange` しか呼ばないので、持ち主はドラッグの始まりと終わりを区別できなかった。どこからどこまでが 1 回のドラッグかは vernia-ui が決める操作なので、通知も vernia-ui に置く。

## 採用案

- 省略できる props `onDragStart?: () => void` と `onDragEnd?: (end: DragEnd) => void`（`DragLifecycleProps`、`DragEnd = 'commit' | 'cancel' | 'lost'`）を、値をドラッグで変える入力に足す（0.2.0、追加のみ）。
- `onDragStart` はドラッグの最初の `onChange` の前に 1 回。`onDragEnd` は `onDragStart` 1 回につき必ず 1 回、最後の `onChange` の後。離す = `commit`、Escape = `cancel`（値が開始時から変わっていたときだけ、先に `onChange(開始時の値)`）、pointer capture を失う・window の blur・ドラッグ中の unmount = `lost`。
- 押してすぐ値が変わる面（カラーの plane / strip、Knob の `absolute` の fader）は押下で開始する。相対ドラッグはしきい値を超えた時点で開始する。キー・step ボタン・入力した値・wheel・ダブルクリックのリセットは `onChange` だけ。
- 仕組みは `src/drag-lifecycle.ts`（`createDragLifecycle` / `useDragLifecycle`）にまとめ、`useDragValue` / `usePickDrag` の `lifecycle` と各入力が同じものを使う。

## 落選案と落選理由

- 持ち主が `onChange` の間隔や pointer イベントから推測する: 押下からしきい値までの判定、Escape、capture の喪失を持ち主が再実装することになり、入力ごとに食い違う。
- `onChange(value, { phase })` のように `onChange` に段階を足す: 既存の `onChange` の型が変わり、追加だけで済まない。値の変わらない開始・取り消しを表せない。
- Escape で常に `onChange(開始時の値)` を呼ぶ: 値が変わっていないときに余計な undo 手順や記録が残る。

## 影響・やり直す条件

- 実験的な入力（ColorDragField、ColorStrips、ColorWheel、ColorDisc、ColorTriangle、TimecodeClock）も同じ props を受ける。
- カラーの popover の plane / strip には Escape での取り消しが無い（Escape は popover を閉じて開いたときの色に戻す。popover の unmount でドラッグは `lost` で終わる）。ここで `cancel` を返す必要が出たら usePickDrag に Escape を足す。
