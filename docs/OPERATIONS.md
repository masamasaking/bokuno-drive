# 運用
変更→npm test→差分と秘密混入確認→commit。公開は本人の明示承認後のみ。初期public4はCloudflare version fc6873d3-be05-4ae3-bf60-11e0122648d3に対応。

## 承認後のみ公開
1. npm test
2. python3 scripts/package.py
3. distがallowlistの実行41ファイル＋_headersのみであることを確認。
4. 既存認証・既存Wranglerを使用し `wrangler deploy --config deploy/wrangler.json`。認証不足や新費用なら止める。別作品を変更しない。
5. CLI結果と対象versionを記録。既存HTTP403/1010・ブラウザ操作禁止は勝手に再試行/迂回せず、配信成功と実アクセス確認を区別する。

この整理作業ではゲーム変更・再デプロイを実施していない。自動公開ジョブなし。タグpublic4は初期基準。復旧も別途承認後、タグを別worktreeへ取得して検証・同じ手順で公開する。force pushしない。
初期素材と実装の固定SHAはdocs/public4-manifest.json。以後の変更時は意図的な差分を確認し配布allowlistと版番号を合わせる。

## 2026-11-02 外観反映準備
承認対象の外観commit: 26241c0。配布SHAはsienta-z-20261102-manifest.json。
配備前API読取で現行100% version fc6873d3-be05-4ae3-bf60-11e0122648d3を確認。
初回は自動承認審査で停止。公開先とprivate mainへの明示承認を追加取得し、2026-11-02 08:43 UTCに配備成功。現行100% version 95258c33-26e6-47b6-8903-4a529c4ab9afをdeployments APIで確認。
復旧対象ソースはpublic4/47327e1。作業フォルダの隣release/に事前bundleとtar.gzを保存。
復旧が必要になった場合は既存Wranglerで `wrangler rollback fc6873d3-be05-4ae3-bf60-11e0122648d3 --config deploy/wrangler.json` を使うか、public4を別作業コピーでpackageして再配備する。復旧実行自体は未実施。公開/復旧操作は明示承認範囲内で行う。

## 2026-11-02 シンプル操作公開
承認済み実装0c89604。2026-11-02 09:46 UTC、version0402e267-a7d6-46d9-baec-1b6456f42486に配備、管理APIで100%有効を確認。288テスト合格、simple-play-review-manifest.jsonと42実行ファイル+headersを照合。全画像不変。実ブラウザ未確認。
直前の復旧先versionは95258c33-26e6-47b6-8903-4a529c4ab9af、ソース19a123a。隣release/pre-simple-19a123a.bundleとtar.gzに控え。必要時に承認範囲で `wrangler rollback 95258c33-26e6-47b6-8903-4a529c4ab9af --config deploy/wrangler.json`、または19a123aを別作業コピーでpackage・配備する。復旧自体は実行していない。

## 2026-11-03 レビュー済み候補の公開準備
本人が画像確認後、公開サイトと非公開GitHub mainへの反映を承認。基準3261e606、直前Workersは0402e267-a7d6-46d9-baec-1b6456f42486（100%）。CC静的レビュー2回目で必須修正なし。305テスト成功。既存の操作・保存形式・分岐自動減速なしを維持。
配布対象は現在46実行ファイル＋_headers。`reviewed-20261103-release-manifest.json`に配布SHAを保存。レビュー済みコードとの違いはキャッシュ用rev/build文字列の一括更新のみ（reviewed-20261103-r1）。新着シールの既読判定、休止時のフォーカス、疎な操舵座標処理も含む。
横画面Chromiumで操作検証済み。実iPad/Safari、長時間実機FPS、子どもの理解は未確認。任意のハンドル中心不感帯は実機確認後に判断する。
旧版への復旧対象はWorkers 0402e267-a7d6-46d9-baec-1b6456f42486／ソース3261e606。復旧は必要時に承認範囲を確認して行う。公開結果は配備完了後に追記する。
