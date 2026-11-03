# 2026-11-03 レビュー済み改善版 公開完了
本人の画像確認と公開サイト・非公開GitHub mainへの反映承認後、実装commit31282878076909912ffaba380f8f7254d5c70b42を配備。
Workers version a719688a-44f5-41bb-93b3-66fedeec51d5 / 2026-11-03 14:07 UTC / 100%有効を管理API確認。公開URL https://bokuno-drive.masaking925.workers.dev/ 。
CC静的レビュー2回、最終305/305テスト成功。機能は依頼選択/進行案内、降車表示、閲覧済みだけ既読になるシール帳、10%拡大ハンドル/中心横断の安定化、景色の明暗。分岐自動減速なし・保存形式を維持。
配布rev reviewed-20261103-r1、46runtime+headers。docs/reviewed-20261103-release-manifest.jsonにSHA。
公開版Chromiumで主要操作、4サイズ操舵と疎な座標列、エラーなしを確認。通常HTTPでの公開全ファイル一括SHA取得は403で停止し回避せず。実iPad/Safari・長時間FPS・子どもの理解は未確認。任意ハンドル不感帯は実機確認後に判断。
直前版0402e267-a7d6-46d9-baec-1b6456f42486 / source3261e606を復旧用記録。復旧時は承認範囲とdocs/OPERATIONS.mdを確認。

---
以下は過去の公開記録。

# シンプル操作公開版 / 2026-11-02
画像確認後、公開サイトとprivate mainへの明示承認取得済み。2026-11-02 09:46 UTC配備成功。現行100% version=0402e267-a7d6-46d9-baec-1b6456f42486を管理API確認。公開URL https://bokuno-drive.masaking925.workers.dev/ 。実装commit0c89604。基点private main=19a123a、公開version=95258c33-26e6-47b6-8903-4a529c4ab9afを開始時読取確認。branch polish/simple-drive-review。シエンタ外観を含む全画像SHAは基点から不変。
変更: src/play-mode.mjsにFULL_PLAY/SIMPLE_PLAY/DEFAULT_PLAY。アプリ既定SIMPLE、クラス既定FULLで既存再利用を保持。画面切替ボタンなし。フラグはインスタンス生成時固定/resetでも維持。
SIMPLE: ギア/ウインカーボタン・メーター表示・関連案内非表示。hidden+disabled+handlerガードで入力無効。始動完了で内部D、アクセル発進、停止時の降車は内部P。始動前/途中は発進不可、始動キャンセル・発進前OFF・発進後OFF不可を維持。写真に写る物理シフトは画像の一部で操作領域ではない。
分岐自動減速だけ無効。手動ブレーキ/信号/踏切/洗車/前走車/障害物制御は維持。従来カード案内を残し、新モードは実道路座標の路面矢印+遠景の枠なし行き先絵。おつかい目的地絵も維持。路面矢印は分岐通過後も45m保持。高速の操舵意図判定は既存ロジック維持。
検証: npm test288/288（既存277+新規11、既存app harnessへ非表示/入力無効確認追加）。両モード、始動キャンセル/再乗車/停止/信号/踏切、全11道路で60km/h左右直進選択、全道路の有限描画/境界通過確認。package42実行ファイル+headers、全SHA照合。docs/simple-play-review-manifest.json保存。
画像: 隣review/のrender-simple.mjsで実CanvasをNode native canvas描画、操作部を静止合成。ブラウザスクショではなくCSS精密再現も保証しない。前後画像は従来/新設定の同じ場面。Library upload/list存在確認済:
比較 libfile_7862731722648191b7ea7e24e77c2c46
分岐近景 libfile_656611b494b8819186266ade66daba98
限界: 公開HTTP/CUA拒否を迂回せずブラウザ/GUI未使用。実端末タッチ/動的見え方/子の理解は未確認。追加AIなし。review-tools/の描画依存はリポ外、配布対象外。
公開直前の再テスト288/288。配布manifest一致、外観全画像不変。private mainへこの配備記録commitを通常pushしremote SHA確認。前version95258c33-26e6-47b6-8903-4a529c4ab9af、隣release/pre-simple-19a123a.bundleとtar.gzに控え。復旧手順はdocs/OPERATIONS.md。
