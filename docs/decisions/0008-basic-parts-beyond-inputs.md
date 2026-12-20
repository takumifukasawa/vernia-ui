# 0008: 値の入力だけでなく、ボタンや文字入力などの基本部品も vernia-ui に置く

- 日付: 2026-12-20
- 状態: 採用

## 背景

render-riff の desktop は UI 部品（kit）を vernia-ui に置き換える（render-riff の計画 DG6）。ユーザーが「desktop が要る部品で vernia-ui に無いものは vernia-ui に作る」と決めた（2026-12-20）。vernia-ui はこれまで「細かく調整する値の入力」を集めたライブラリで、規律に「入力の中に文字を出さない（名前は aria-label / title に入れる）」がある。ボタンやメニューは、操作の名前を文字で見せる部品である。

## 採用案

- 値の入力ではない部品（Button、IconButton、TextField、その後の Tooltip、Menu、Dialog など）も vernia-ui に置く。新しい部品は `vernia-ui/experimental` から出す。
- 「入力の中に文字を出さない」は値の入力（NumberField、カラー、トグル、時間、Knob）に限る。ボタンやメニューの項目は、持ち主が渡した文字（操作の名前）を出す。部品自身は文字を足さない。
- 高さはテーマの `controlHeight` の 1 値とし、`size` の props は作らない（ガイドラインの 18 px。render-riff も Show を含めて 18 px に揃えると決めた）。
- Button の variant は `default` / `primary` / `danger` / `ghost` / `link` の 5 種にする。kit の `ok` / `warn` / `caption` / `card` は使用が少ないかアプリ固有の見た目なので、使う側が `className` で作る。
- Button の `tip` は 0.3.0 では `title` 属性に入れる。Tooltip の部品ができたら、props を変えずに Tooltip で出す。

## 落選案と落選理由

- 基本部品は render-riff の kit に残し、vernia-ui は値の入力だけにする: ユーザーの決定と逆。見た目と操作の定義が 2 か所に分かれる。
- 別パッケージ（vernia-ui の外）に分ける: テーマ、field の状態、フォーカスの環が同じものを使うので、分けると 2 つを揃えて公開する手間が増える。
- kit と同じく `size`（sm / md / lg）を持つ: 高さを 18 px の 1 値にすると決めたので不要。要るならテーマで変える。

## 影響・やり直す条件

- portal する部品（Tooltip、Select、Menu、Popover、Dialog）は、portal 先にテーマを届ける仕組みを先に決める（`docs/plans/active/desktop-kit-parts.md`）。
- 大きいボタン（タッチ）が要るアプリが出たら、テーマの値で足りるか `size` を足すかを決め直す。
