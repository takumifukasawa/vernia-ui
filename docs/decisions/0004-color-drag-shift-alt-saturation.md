# 0004: ColorDragField のドラッグ中のキーを Shift = hue、Alt = 明度、Shift+Alt = saturation にする

- 日付: 2026-12-17
- 状態: 採用

## 背景

ColorDragField（B）はドラッグ中に押したキーで変えるチャンネルを選ぶ。以前は Shift = hue、Alt = 不透明度だった。ユーザーから「Shift で色相環的に hue をずらす、Alt で明度をずらす」案が出たが、それだと saturation に割り当てる修飾キーが無い。

## 採用案

Shift = hue、Alt = 明度（V）、Shift+Alt の同時押し = saturation。色相環で考えると、Shift は角度、Alt は明度、両方は半径にあたる。文字キー（H S V A R G B）はそのまま残す。不透明度は A キーだけで選ぶ。同時押しの片方を離すと、残ったほうのチャンネルに戻る（`heldColorChannel`）。

## 落選案と落選理由

- Control = saturation: B では Shift が hue に使われているため、速度を固定するキーが Control に移っている（`freezeHeld`）。saturation に使うと速度を固定するキーが無くなる。
- Cmd（Meta）= saturation: Windows では Windows キーにあたり、ドラッグ中に使えない。OS によって操作が変わる。
- 修飾キーなしのドラッグ = saturation: 帯を押して選んだチャンネルをドラッグする今の操作が使えなくなる。
- S キーだけで選ぶ（修飾キーに割り当てない）: 修飾キーだけで 3 つの成分を切り替えるという案の目的に合わない。

## 影響・やり直す条件

Alt は B では速度を下げるキーとして働かない（`scaleKeys: false`）。この点は以前と変わらない。不透明度を修飾キーで選びたくなったら割り当てを見直す。
