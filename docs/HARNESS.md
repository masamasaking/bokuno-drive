# シナリオ回帰ハーネス（ヘッドレス）
ブラウザなしで状態ロジックを読み込み、起動から主要フローを台本どおりに操作して確かめる。ゲーム本体（src/・index.html・assets）は変更しない。

## 実行
```sh
npm run test:scenarios   # シナリオだけ（約2秒）
npm test                 # 既存テスト＋シナリオ全部（npm run test:allは特性テストも含む）
```
Node.js 22以降。npm依存なし。CIでは上のどちらか1コマンドを実行し、終了コード0で合格。

## 構成
- `tests/harness/session.mjs` … ハーネス本体。index.htmlのrevを読み、ブラウザと同じ `src/*.mjs?rev=...` を読み込む。app.mjsと同じ順（JoyDrive→StoryBook、PauseCoordinator）で組み、1フレーム = `state.tick(dt)` → `story.tick(dt)` → 14秒無操作の案内。dtは既定1/60秒の固定。
- 遊びモードは既定でapp.mjsと同じ `DEFAULT_PLAY`（現在SIMPLE_PLAY: 自動D・分岐減速なし）。手動ギアや分岐減速の確認は `session({playMode: FULL_PLAY})` で明示する。案内表示は `visibleGuide()` を通し、手動ギアのないモードではギア入力を無視する（journey-uiと同じ）。
- `tests/scenarios/*.scenario.mjs` … 台本。01始動 / 02ペダル / 03分岐 / 04踏切 / 05洗車 / 06おつかい / 07信号・決定性。テスト名の `default play:` / `full play:` は対象モード。
- `tests/scenarios.test.mjs` … 入口。scenarios/内を名前順に全部読み込む（新しい台本はファイルを置くだけで実行される）。

## 操作は公開入口だけ
ペダルは本物の `bindPedal()` に疑似ボタンでpointerdown/upを送る。ハンドルは `begin/steer/end` を1フレーム1回のpointermove相当で動かす。乗車・エンジン・シフト・休止もUIハンドラと同じメソッドを呼ぶ。`route.id` や `distance` などの内部値は書き換えない（既存テストとの違い）。

```js
const d = session().boardAndStart().gas();      // 乗る→エンジン1.3秒→D→アクセル
d.chooseAtNextFork('left').passFork();          // 選択区間で左に回して離す→分岐を通過
d.cruiseUntil(s => s.state.crossingClosed && !s.state.moving, '踏切で停止', 40);
```
主なメソッド: `wait(秒)`、`until(条件, 説明, 上限秒)`、`cruiseUntil(条件, 説明, 上限秒, {forks, stopForStory})`、`gas/brake/holdBrake/releaseBrake`、`turnTo/steerToward/releaseWheel`、`pause(理由)/resume/landscape`、`enter/exit/engine/shift`。

## 失敗時
毎フレーム不変条件（速度0〜60km/h・有限値・車線内・R不使用・エンジンOFFや車外で速度0）を検査。失敗・タイムアウト時は道・位置・速度・案内と、直近25件のイベント記録（入力、案内、道、段、踏切、おつかい段階など）を表示する。

## 対象外
描画（Canvas）、音（WebAudio）、DOM（accessories・story-ui・journey-ui）、実ブラウザ・実機・子どもの理解。これらは既存テストか実機確認の範囲。

## CIの例（未導入）
README・HANDOFFの「CI/CDなし」方針のため、ワークフローは置いていない。導入する場合の例:
```yaml
# .github/workflows/test.yml
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: {node-version: 22}
      - run: npm test
```
