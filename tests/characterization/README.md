# 特性テスト（characterization tests）

public4-20261101 の**現在の挙動をそのまま固定する**テストです。仕様の正しさではなく「今こう動く」を記録しています。テストが落ちたら、意図した変更か退行かを人が判断してください。ゲームのソースは変更していません。

```sh
npm run test:characterization
```

既存の回帰テスト（`npm test`、277件）とまとめて実行する場合は `npm run test:all`。外部依存なし（Node.js 22以降の組み込み test runner）。

| ファイル | 固定している内容 |
|---|---|
| constants.test.mjs | 速度段（29/43/60表示）、始動1.3秒、道路グラフ、22シールID、おつかいA/B/C、保存キー |
| story-exchange.test.mjs | 自動交換の窓（-24〜36m、両端含まず）と0.7秒、到着「とまろう」35m窓、P/自由運転時の交換、保存JSON形、16384文字上限、読込の正規化 |
| mission-times.test.mjs | 29段モデル走行 A 243.35秒 / B 192.2秒 / C 271.05秒（±0.5秒） |
| drive-numbers.test.mjs | 分岐前補助 5.5m/s上限と解除条件、降車→再乗車後のエンジンOFF可、ペダル絵の閾値、ウインカー周期、4:3表示、縦画面判定、休止の意図保存、リセット長押し900ms |
| archive.test.mjs | 配布41ファイルとmanifest SHA-256の一致、Rボタン非表示、service worker登録なし |

テストデータはすべて合成値です（localStorageはメモリ上のMap）。仕様との食い違いはPR説明に一覧化しています。
