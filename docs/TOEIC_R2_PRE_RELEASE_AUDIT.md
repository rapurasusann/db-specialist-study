# R2-09 最終品質監査（2026-12-18 JST）
対象：TOEIC初回公開候補。正式工程台帳は CURRENT_STATUS.md。未公開状態を維持し、各工程受入後に次へ進む。

## R2-09-01 教材品質
- 500語・100文法・150 Part 5（計750件）、全ID固定、全問v1、rights=original、公開フラグfalse。既存3つの問題別 AI_REVIEWED CSV とID・件数を照合。AI校正記録は専門家による独立監修・第三者権利調査を意味しない。
- 既存各教材の自動検証（正答一意、説明・選択肢必須、同一問題/例文重複、教材横断重複）を再実行する。英単語例文の見出し語文字列不一致9件はbeの活用/過去形/三単現等の活用形であり、誤りとしない。日本語の同義訳6組は別見出し語の評価単位であり、同一問題ではない。
- 語彙・文法の正答位置について、短い周期に過度な偏りを確認（語彙lag2一致0/498、文法lag3一致72/97）。600問の表示順だけを決定的に再配置（固定seed 20261218、xorshift32/Fisher-Yates、各位置125/25件）。質問ID、選択肢ID、正答ID、テキスト・解説・版は保持。lag1〜8一致比率を検証（0.12〜0.40は異常な短期周期の予防指標で、完全な無作為性の証明ではない）。Part 5は既存順を保持。
- 文法・Part 5の選択肢一覧を再点検。Part 5のp5-0044（程度以外の副詞も文法的に成立し得る）、p5-0110（apply to a positionの用例を排除）、p5-0124（in behalf of の別用法との混同を避ける）の誤答選択肢・理由を修正。正答・完成文・和訳・ID不変。未公開の初版調整としてv1維持、公開改訂履歴は捏造しない。既存の問題別校正記録を補足する本記録は再監修を意味しない。
- 自動試験の実行結果は工程台帳に追記。全750問を新規に独立した専門家が意味・自然さ・権利を再確認したわけではない。

## 残工程
R2-09-02: 秘密情報・依存/配信境界・XSS/CSP・履歴/個人情報・公開条件の点検。
R2-09-03: 全機能の最終隔離回帰・PC/スマホ表示確認（必要な追加修正を含む）。
R2-09-04: 受入証拠と公開条件の照合・R2-10の段階公開/切戻し計画・判定。本番公開は別工程。

## R2-09-02 セキュリティ・公開条件点検
- 新規 `tests/security_audit.py` と `TOEIC security audit` CI（全refのfetch-depth=0、contents read、persist-credentials=false）。既知のトークン/PEM/DB接続文字列等のパターンを重複blob単位で検査し、値・該当行は出力しない。最終 [run 50314248248](https://github.com/rapurasusann/db-specialist-study/actions/runs/50314248248) job 155200102346 SUCCESS: 到達可能blob 2720、テキスト2609、バイナリ111件除外、8MiB超0、要確認未解決0、現行の機密ファイル名0。既知パターンによる検査であり、未知の形式・画像/バイナリ内の秘密・未fetchのref・削除済みリモートref・外部ストレージは検査外。GitHub公式secret scanningの代替ではない。
- 初回run 50313746908で3件要確認、追加位置特定run 50313951489で過去のCS03停止系の試験と特定。実値非転載で内容照合：
  - blob 27d7a4b81e3b919e7094b5c3b4a04627c856173e / local/cs03-auth-do-workerd-check.mjs：ローカル試験issuerとloopback通信のみを対象に署名する鍵。
  - blob 73ecf350b97e1957b4264c2eb00cf56cc51efc8c / local/cs03-workerd-negative-check.mjs：ローカル試験issuer、loopbackのprotocol/host/port限定、否定試験用鍵。
  - blob 41773c5ab5d9bde99c595dfef96eae28aec4ccf1 / tests/cs03-runtime-ssl.test.mjs：明示的なダミーパスワード、偽プールは接続時に例外となるSSL設定の単体試験。URLのホスト形式はNeonだが実接続なし。
  3ファイルとも現行main・開発refに存在しないことを確認。履歴の完全一致blobかつ該当ルール一致かつ現行indexにない場合のみレビュー済み扱い。現行に再登録すれば失敗し、別blobは改めて調査。試験鍵の実サービス再利用有無を外部認証設定で独立確認したわけではない。CS03停止を維持し履歴rewriteや秘密変更は行っていない。
- 最近のR2 CIログ11件（1,029,645文字）を既知パターンで非表示検査、候補0。全過去ログは検査していない。
- .gitignoreを追加（環境ファイル、鍵、DB、バックアップ、ローカル出力等）。TOEIC 5入口HTMLのCSP完全一致・イベント属性/インラインJSなし、関連20モジュールのHTML注入/eval系シンク/外部モジュールimportなし。Node manifest/lockの追跡0（TOEIC静的実行時にnpm依存なし、CIのPlaywright/既存環境・Turnstile等のCVE全件監査は未実施）。
- [Report admin run 50313746630](https://github.com/rapurasusann/db-specialist-study/actions/runs/50313746630) job 155198357765 SUCCESS: 学習用JSON文字列と報告本文のHTML文字列をPC1440/390の隔離実ブラウザで文字列のまま表示、DOM注入なし。従来受付/管理認可・重複集計回帰維持。[Qualification portal run 50314248332](https://github.com/rapurasusann/db-specialist-study/actions/runs/50314248332) job 155200101199 SUCCESS: 匿名報告ID・同期キーのバックアップ非含有・復元拒否、既存回帰。R1のプライバシー通知は資格/教材/版、報告ID、保存先、国外処理、任意報告、履歴端末保存を記載済み。
- 公開条件残：GitHubのPush Protection/secret scanning設定、アカウントMFA/main保護・最小権限、CI依存の脆弱性検査、実Cloudflare認証/受付/無料枠・公開配信設定、ライセンス（現行root LICENSE/NOTICE未確認。教材750件original区分と非公式表示は確認済み、第三者権利・商標・ライセンスの独立確認ではない）をR2-09-04/R2-10で照合する。アカウント設定変更・課金・実報告投入・秘密取得はしない。コード/隔離確認の小工程を閉じても本番GOとはしない。
