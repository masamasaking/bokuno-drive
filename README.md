# ぼくのドライブ
4歳児を中心とした、失敗・採点のない車ごっこ。現在の保存基準は **public4-20261101**。開発は一旦停止中です。
公開中: https://bokuno-drive.masaking925.workers.dev/

## ローカル起動と検証
Node.js 22以降（組み込みtest runner）、Python 3、Gitを使用。アプリにnpm依存はなく、npm installは不要です。

```sh
npm test
npm start
```
現在の挙動を固定する特性テストは `npm run test:characterization`（既存とまとめて `npm run test:all`）。詳細は[tests/characterization/README.md](tests/characterization/README.md)。

http://127.0.0.1:8100/ を開きます。端末内localStorageにシール・依頼状態を保存。ログイン・分析・サーバー保存はありません。

## 管理方針
このリポジトリで変更→検証→差分確認→commit。公開は別工程で、本人の明示承認がある場合だけ実施。自動デプロイやCIはありません。初期タグpublic4は公開済み実装と一致します。

## 配布
`deploy/allowlist.json`の41ファイルだけを配布。`python3 scripts/package.py`でdistを作成・検証します。ソース・テスト・docsを丸ごとアップロードしないでください。
[公開手順](docs/OPERATIONS.md)、[仕様](docs/SPEC.md)、[素材来歴](docs/ASSETS.md)、[引継ぎ](HANDOFF.md)を参照。

## 確認範囲
public4はCC静的レビュー2回、Node合成DOM/pointer・状態・幾何回帰277件合格。実ブラウザ、実iPad指操作、音の実聴、4歳児の理解は未確認です。既存のブラウザ操作禁止と公開HTTP403/1010を迂回していません。公開成功はCLI記録に基づき、CDN応答の一致確認とは異なります。
