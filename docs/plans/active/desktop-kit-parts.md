# render-riff の desktop が要る部品を vernia-ui に足す（2026-12-20 開始）

## 目的

render-riff の desktop は、UI 部品（kit）を vernia-ui に置き換える（render-riff の計画 DG6、`docs/plans/active/dg6-vernia-kit.md`）。desktop が要る部品のうち vernia-ui に無いものを vernia-ui に作る。基本部品を先に作る。

ユーザーが決めたこと（2026-12-20、render-riff のセッション経由）:

- desktop が要る部品で vernia-ui に無いものは vernia-ui に作る。render-riff の kit では作り足さない。
- Vector2 / Vector3 / Vector4 の入力も vernia-ui に作る。
- 大きさはガイドラインの値（高さ 18 px、Geist 11 px）。vernia-ui の既定（`DEFAULT_THEME.controlHeight`、`font.size`）と同じ。
- npm への公開はユーザーの承認で行う。push も頼まれてから行う。

## 受け入れ条件

- 各バージョンの部品が `npm run check` を通り、playground にページかデモがある。
- 新しい部品は `src/experimental.ts` から出す（AGENTS.md の規律）。stable に移すのは使われ方が固まってから。
- 公開したら、render-riff のセッションに部品名・export 名・props の要点・バージョンを送る。

## 範囲とバージョン

### 0.3.0（基本部品）

| 部品              | export                                   | 置き場所           | 要点                                                                                                                                                                                                                                                                                                                                |
| ----------------- | ---------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button            | `Button`、`ButtonProps`、`ButtonVariant` | experimental       | `variant`: `default` / `primary` / `danger` / `ghost` / `link`。`tip` は 0.3.0 では `title` に入る（Tooltip ができたら Tooltip で出す。props は変えない）。`disabled`。`type` の既定は `button`。ref を渡せる                                                                                                                       |
| IconButton        | `IconButton`、`IconButtonProps`          | experimental       | `label`（aria-label と tip）、children がアイコン。Button と同じ `variant`                                                                                                                                                                                                                                                          |
| TextField         | `TextField`、`TextFieldProps`            | experimental       | 1 行の文字入力（今の `parts/TextInput` を公開する）。`disabled` / `invalid`（`FieldStateProps`）、`numeric`（`inputMode="decimal"`）。spellCheck と autoComplete は切る                                                                                                                                                             |
| VectorField       | `VectorField`、`VectorFieldProps`        | experimental       | NumberField を 2〜4 欄つないだ行（`position` で角を丸める）。`value: readonly number[]`（長さ 2〜4 = Vector2〜4）、`onChange(next, index)`、`spec`（全欄共通か欄ごと）、`axes`（既定 X Y Z W）、`lock` / `onLockChange`（比率を保つ。ユーザーの依頼、2026-12-20）、`onDragStart` / `onDragEnd` は欄ごとのドラッグを素通しで知らせる |
| Checkbox の mixed | `Checkbox` に `mixed?: boolean`          | stable（追加のみ） | `aria-checked="mixed"`、見た目は横線。押すと On                                                                                                                                                                                                                                                                                     |
| Segmented         | `Segmented`                              | stable に移す      | 振る舞いは変えない。experimental からも同じものを出し続ける                                                                                                                                                                                                                                                                         |

0.3.0 で作らないもの:

- `size`（sm / md / lg）: 高さはテーマの `controlHeight` の 1 値にする（ガイドラインの 18 px）。Show（タッチ）の大きいボタンが要るときにテーマで大きくするか、props にするかを決める。
- kit の variant のうち `ok` / `warn` / `caption` / `card`: render-riff の使用数が少ないか（`warn` 1 箇所、`ok` 0 箇所）、アプリ固有の見た目（`card`、`caption`）なので、kit の側で `className` を足して作る。要るとわかったら足す。

### 0.3.1（ColorField）

render-riff が kit の ColorField を vernia-ui の ColorField に置き換えたときに足りなかったもの（2026-12-20 の依頼）。

| 追加                                 | 要点                                                                                                                                                                                                                                                                                   |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invalidCommit?: 'keep' \| 'revert'` | Enter / blur で色にならない文字を確定したとき。既定 `keep` は今までどおり文字を残して invalid を出す。`revert` は値を表示し直す                                                                                                                                                        |
| `picker?: boolean`（experimental）   | 見本がポップオーバーを開く。中身は ColorPopover から不透明度を除いたもの（開いたときの色と今の色、スポイト、平面、色相、H S V、最近の色）。変更は 1 回ごとに `onChange`、ドラッグは `onDragStart` / `onDragEnd` で挟む。HSV を部品の中に持ち、灰色や黒で色相と彩度が消えないようにする |

ColorPopover の hex 欄（打鍵ごとに `onChange`）は変えない。確定ごとに 1 回の `onChange` が要るときは ColorField を使う。

### 0.3.2（Segmented と toggle の属性）

render-riff の K5（TextField、Checkbox、Switch、Segmented への置き換え）で足りなかったもの（2026-12-20 の依頼）。

| 追加                                                     | 要点                                                                                                                                                                 |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SegmentedItem` の `tip`、`elementId`、`data-*`          | `tip` は Button と同じく `title` に入る。`id` は選択肢の値なので、ボタンの HTML id は `elementId` で受ける                                                           |
| `Segmented` の `id`、`data-*`                            | 帯（radiogroup）に付く                                                                                                                                               |
| `Switch` / `Checkbox` / `ToggleButton` の `id`、`data-*` | ボタンに付く。部品自身の属性（`data-on` など）が勝つ                                                                                                                 |
| `Switch` / `Checkbox` の `children`                      | 部品の後ろに見える文字を置く。押すとトグルする（mixed なら On）。入力の外に置くので「入力の中に文字を出さない」規律には当たらない。accessible name は `label` のまま |

### 0.3.3（toggle の押せる範囲、VectorField の軸番号）

render-riff の置き換えで見つかったもの（2026-12-20 の依頼）。

| 変更                                                          | 要点                                                                                                                                                                                                                                   |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Switch / Checkbox の押せる範囲                                | ボタンの高さを `controlHeight`（18 px）にし、12 px の印は透明な border（`--vn-toggle-pad` 3 px）の内側に描く（`background-clip: padding-box`）。Checkbox は幅も 18 px になる。ノブの移動量は `clientWidth` / `clientHeight` から求める |
| VectorField の `onDragStart(index)` / `onDragEnd(end, index)` | どの成分のドラッグかを渡す。引数を受けない今までの関数もそのまま使える                                                                                                                                                                 |

### 0.3.4（ColorField の picker の Escape と書きかけの文字）

render-riff の依頼（2026-12-20）。

| 変更                                  | 要点                                                                                                                                                                                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 色を選ぶドラッグ中の Escape           | `usePickDrag` の `restorer` で、押す前の色に戻し `onDragEnd('cancel')` で終える。Escape は popover まで届かず、popover は開いたまま。平面・帯・ColorWheel・ColorDisc・ColorTriangle が同じ挙動になる。今までは popover が閉じ `'lost'` だった |
| hex 欄の書きかけの文字と picker       | 文字欄から swatch や popover へフォーカスが移っても確定しない。popover で色を選ぶと文字は置き換わり、選ばずに閉じるとフォーカスが文字欄に戻る。Safari のようにボタンへフォーカスが移らないブラウザでは今までどおり blur で確定する            |
| ColorField の `onInvalidCommit(text)` | Enter / blur で色でない文字を確定したときに呼ぶ（`invalidCommit="revert"` で消す前）                                                                                                                                                          |

### 0.3.5（NumberField をスライダーとして使う）

render-riff の依頼（2026-12-21）。自作の Slider を範囲付きの NumberField に置き換えたときに足りなかったもの。

| 変更                             | 要点                                                                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `typed={false}`                  | 型入力に入らない。範囲付きなら、動かさずに離すと押した位置の値になる（onChange 1 回、ドラッグの lifecycle なし）。role は `slider` |
| Home / End、PageUp / PageDown    | min / max へ、±10 ステップ（範囲の 1/10）。`navKeyValue`                                                                           |
| `valueText(v)`                   | `aria-valuetext`                                                                                                                   |
| `NumberSpec.fixedPrecision`      | `precision` の桁を常に出す（1.00）。`formatNumber` の第 3 引数                                                                     |
| `data-*` と `data-force="hover"` | NumberField の外側の div、VectorField の group に付く。hover の塗りと ◂ ▸ を描く                                                   |

### 0.4.0（portal とポップアップ）

1. portal 先にテーマを届ける仕組み（下の「portal とテーマ」）。Knob の拡大表示もこれに載せる（`docs/tech-debt.md` の #1 を返済する）。
2. Tooltip（Button の `tip` を Tooltip で出す）、Popover（`placement.ts` の上）。
3. Select、Menu / DropdownMenu。

### その後（順は render-riff の使用数で決める）

FieldRow / Section、ListRow / ListBox、Dialog、Tabs、Notice、Chip、ScrollArea、Combobox、TextContextMenu。Slider は NumberField の範囲つき（バー表示）で足りるかを先に確かめる。TreePicker は kit に残すか未定（render-riff 側の判断）。

## portal とテーマ（0.4.0 で決める案）

- portal する部品は、`document.body` 直下に `vn` クラスの入れ物を作り、その中に出す。
- 入れ物には、呼び出し元の要素から一番近いテーマの根（`.vn`）の `--vn-*` を写す。`applyTheme` が書く変数の名前は `themeToCssVars` のキーで決まっているので、`getComputedStyle` で同じ名前を読んで写せる。
- 落選しそうな案: portal 先を props で受けるだけにする（使う側が全部の portal に入れ物を渡すことになる）。

## タスク

- [x] T1: 決定 0008（vernia-ui を入力以外の部品にも広げる。ボタン・メニューの文字ラベルと「入力の中に文字を出さない」規律の関係）
- [x] T2: Checkbox の `mixed`、Segmented の stable 化
- [x] T3: TextField
- [x] T4: Button / IconButton（`button.css`、theme の `control` / `controlHover` / `padding` / `font.weight` を使う）
- [x] T5: VectorField
- [x] T6: playground のページ、README の節、0.3.0 に上げる
- [x] T7: render-riff のセッションに 0.3.0 の内容を送る。公開後にバージョンを送る
- [x] T8: ColorField の `picker` と `invalidCommit`（0.3.1。render-riff の依頼）
- [x] T9: 0.3.1 の公開後に render-riff のセッションへバージョンを送る
- [x] T10: Segmented の項目の `tip` と属性、toggle の属性と `children`（0.3.2。render-riff の依頼）
- [x] T11: 0.3.2 の公開後に render-riff のセッションへバージョンを送る
- [x] T12: toggle の押せる範囲を 18 px、VectorField の軸番号（0.3.3。render-riff の依頼）
- [x] T13: 0.3.3 の公開後に render-riff のセッションへバージョンを送る
- [x] T14: 色を選ぶドラッグ中の Escape を cancel に、hex 欄の書きかけの文字を picker へのフォーカス移動で消さない、`onInvalidCommit`（0.3.4。render-riff の依頼）
- [x] T15: 0.3.4 の公開後に render-riff のセッションへバージョンを送る
- [x] T16: NumberField の `typed`、Home / End / PageUp / PageDown、`valueText`、`fixedPrecision`、`data-force` の hover（0.3.5。render-riff の依頼）
- [ ] T17: 0.3.5 の公開後に render-riff のセッションへバージョンと prop 名を送る

## 決定ログ

- 2026-12-20: Segmented の項目の `id` は選択肢の値のまま変えない。ボタンの HTML id は `elementId` で受ける（落選: 値を `value` に改名する案。stable の型を壊す）。
- 2026-12-20: render-riff のセッションが 0.3.0 の範囲を了承した。render-riff は Show を含めて高さを 18 px に揃え密度の段をなくすとユーザーが決めたので、`size` が無くてよい。kit の variant の `ok` / `warn` / `caption` / `card` は render-riff 側で `className` を足して作る。
- 2026-12-20: 0.3.0 の範囲を上の表にした。新しい部品は experimental から出す。`size` と kit の variant のうち 4 種は作らない（理由は上）。

## 進捗

- 2026-12-20: 計画を書いた。render-riff の kit（`apps/desktop/src/renderer/src/kit/`）の Button、TextField、Checkbox、TimelineModeToggle と、render-riff での variant の使用数を読んだ。
- 2026-12-20: T1〜T6 をブランチ `takumifukasawa/kit-basic-parts` で実装した（決定 0008、`src/button/`、`src/text/`、`src/vector/`、Checkbox の `mixed`、Segmented を `src/index.ts` へ、playground の Basics の節、README、`package.json` を 0.3.0）。`npm run check` は通った。main へのマージ・push・公開はユーザーの確認待ち。
- 2026-12-20: ユーザーの依頼で VectorField に比率ロック（`lock`、`onLockChange`、`scaleLocked`）を足した。ドラッグは開始時のベクトルから拡大縮小し、開始時に 0 の成分を動かしたときはその成分だけ変える。
- 2026-12-20: 0.3.0 を公開し、render-riff に伝えた。render-riff の依頼で ColorField に `picker` と `invalidCommit` を足した（ブランチ `takumifukasawa/colorfield-picker`、0.3.1）。`ColorPopover` から `Plane`、`SEED_RECENT`、`RECENT_LIMIT` を export し、`ChannelNumbers` に `channels` を足した（どれも内部の部品で、パッケージの export は増やしていない）。
- 2026-12-20: 0.3.1 を公開し（承認は自動レビューの後）、render-riff にバージョンを送った。
- 2026-12-20: render-riff の依頼で Segmented と toggle に属性と見える文字を足した（ブランチ `takumifukasawa/item-attrs`、0.3.2。`src/element-attrs.ts` の `elementAttrs` で `id` と `data-*` を拾う）。
- 2026-12-20: 0.3.2 を公開し render-riff に伝えた。render-riff の依頼で toggle の押せる範囲と VectorField の軸番号を直した（ブランチ `takumifukasawa/toggle-hit-vector-axis`、0.3.3）。押せる範囲は headless Chromium で測った（Checkbox 18x18、Switch 21.6x18、印はどちらも高さ 12 px）。
- 2026-12-20: 0.3.3 を公開し、render-riff にバージョンを送った。
- 2026-12-20: render-riff の依頼で T14 をブランチ `takumifukasawa/picker-escape-draft` に実装した（0.3.4）。
- 2026-12-20: 0.3.4 を公開し、render-riff にバージョンを送った。
- 2026-12-21: render-riff の依頼で T16 をブランチ `takumifukasawa/numberfield-slider` に実装した（0.3.5）。強制した hover は headless Chromium で塗りと ◂ ▸ が出るのを確かめた。
- 2026-12-21: Switch の塗りを両端が半円の形にし、focus の輪を `::after` で描くようにした。上下の透明な border を 2 px にして、塗りを 25.2x14 px（control height 18 px のとき）にした。0.3.6 として公開した（render-riff にはまだ伝えていない）。
