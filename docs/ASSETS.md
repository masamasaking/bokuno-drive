# 素材来歴（個人資料・生成プロンプト全文は保存しない）
採用画像は既存制作記録のbuilt-in image_gen生成素材および自作アイコン。家族写真・本人スクリーンショット・実ナンバー・新規外部ストックは含めない。メーカー公式素材との主張や実車仕様完全一致の保証はしない。
外観driver/parkedのpublic画像は元生成画像とのバイト一致を元作業記録で確認済み。個別プロンプト全文は未収集。rear-cabin-public3.pngはその生成driver画像を参照したbuilt-in image_gen編集、1448×1086、座席/床/step/影を追加。参照SHAと結果SHAはpublic4-manifest.jsonに保持。個人写真は参照していない。
cockpit/exterior/fields-long-drive/landscape/rearSurface/tree/wheel-fictional-v1は既存生成来歴を元作業記録で確認した採用素材。PNGの採用バイトはpublic4と一致。app-iconは自作。ペダルはindex.html内の自作SVG。架空マークを使用。
これは制作来歴の要約であり、第三者権利の無条件保証や新たなライセンス付与ではない。外部再利用・再配布の範囲を広げる場合は別途確認する。旧録音33本・旧写真ペダル・未採用画像・私的スクリーンショットは除外。

## 2026-11-02 外観レビュー版（未公開）
`exterior-driver-public.png` / `exterior-parked-public.png` / `exterior.png`をbuilt-in image_genで既存画像から編集。ベージュ・既存架空3本線バッジを保持し、Zを参考に単眼プロジェクター＋丸いLED輪郭、マットブラックの前バンパーを調整した。driverとparkedは同一外観へ統一。右前ドア開口、後席ドア座標、窓・車体シルエット・ホイール位置は維持する指示で生成。画素完全一致ではない。リア車内素材は変更なし。
参照仕様: https://toyota.jp/sienta/design/ （ZのBi-Beam LED、四角く丸いシルエット）。公式画像をゲーム素材として転用していない。実車仕様の完全再現ではない。
index.htmlの旧ライト用飾り線2本を削除し、新ライトへの重なりを解消。操作・速度・ゲームロジック・文言・スライド量は変更なし。
レビュー画像は実素材比較とCoreGraphicsによる既存ドア座標の静止合成。ブラウザ画面のスクリーンショットではない。既存public4-manifestは履歴基準として変更しない。
