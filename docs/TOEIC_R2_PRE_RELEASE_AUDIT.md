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

## R2-09-04 公開ゲート照合（2026-12-18 JST、判定 NO-GO／未完了）
対象候補: 47eca3ae8f74dcace036ab2d52d7458e302858a5（製品試験SHA e8f56930ed6bc11fd96effb6a105ec9f6145724e、以後は台帳追記のみ）。main基準 d298d73a222324ac1c3ec8d92502067e3eccaab0。GitHub APIで public・default main・接続権限adminを取得。候補とmain差分72ファイル、registryのDB true/TOEIC falseを確認。公開リポジトリの候補ブランチはソース自体が一般閲覧可能で、published=falseはアクセス制御ではなくポータル入口と報告送信の制御。2026-12-18 ブラウザで現行 https://rapurasusann.github.io/db-specialist-study/portal/ を取得、資格一覧がDBスペシャリストのみであることを目視確認（配信SHAや実管理API再試験は未確認）。GitHub設定のブラウザ取得は未ログイン404、コネクタは管理設定／警告一覧を返さない。Cloudflare実管理情報を取得できる接続なし。

| ゲート | 判定・根拠 | 次の受入条件 |
|---|---|---|
| 教材・機能・回帰 | PASS（隔離試験） | R2-09-01/03の750件、100単体・10ブラウザ・5画面幅の証拠を維持。重要修正後は該当試験＋回帰。スマホ実機未確認、縦スクロールあり。 |
| 権利・商標 | 要修正／確認 | 教材rights=original、問題別AI校正あり。ETS公式素材・実試験問題を用いない。現5入口HTMLには非公式表記はあるが登録商標記号およびETS非承認・非提携の明確な通知がない。共通資格ホームの公開時表示も対象。ETS公式ガイドラインに沿った表記・ブランド分離・各対象ページの通知、対象URL等の扱い、必要な事前照会の判断・所有者確認。独立権利調査なし。 |
| リポジトリ利用許諾 | 要方針確認 | LICENSE、LICENSE.md、LICENSE.txt、NOTICE、NOTICE.txt は取得できず。OSS化は任意で、未許諾をOSSとみなさない。公開GitHubでの閲覧/forkと外部素材の権利は別。第三者由来素材の利用条件と権利表示を確認し、勝手にOSSライセンスを付与しない。 |
| 秘密／アクセス | 隔離PASS・実設定未確認 | 公式secret scanning/未解決alert、Push Protection、GitHub MFA、main保護（PR経由、force push/削除制限等）を設定画面または所有者の読み取り証跡で照合。R1のAccess MFA/認可実証は既存根拠として採用し、設定が維持されていることを確認。秘密値・回復コード・報告本文は取得しない。 |
| CI依存 | 一部確認・未完了 | 最終受入のplaywright@1.57.0はGHSA-7mvr-c777-76hp（1.55.1未満、修正版1.55.1）の対象外。既存CIに未固定playwrightとv4 Actions/Node20非推奨警告あり。実解決バージョン/推移依存の監査、重大/高リスクの是正または根拠付承認は未実施。製品TOEICは静的JSで追跡npm manifest/lockなし。 |
| 費用・容量 | 設計上追加固定費0円見込み、実枠未確認 | 既存Pages/受付Worker/D1/管理Worker/Turnstile/Accessを流用。学習/履歴/採点はブラウザ、報告・管理のみWorkers。R1のFree契約証拠(12/14)を再利用するが現在の全アカウント利用量・契約・上限余裕は未確認。実メトリクスを照合、他PJの利用合計を含める。 |
| 本番受付・復旧 | 計画確定、実操作未実施 | 既存R1実受付/管理MFA/暗号化export/隔離復元証拠を再利用。対象DB/受付・管理Worker現行version/Pages配信SHA、D1のDB350行・TOEIC既存行、backup/bookmark、実Access/Turnstile維持を実行前確認。 |

### 無料枠の基準（2026-12-18公式文書照合。個別契約/使用量ではない）
- Workers Free: アカウント合計100,000リクエスト/日、HTTP CPU 10ms/回（https://developers.cloudflare.com/workers/platform/limits/）。
- D1 Free: 日次read 5,000,000行、write 100,000行、総ストレージ5GB、DB10個。index更新もwrite計上（https://developers.cloudflare.com/d1/platform/pricing/）。既存350行に候補750行を追加、期待1,100有効行。750行INSERTだけを全実消費量とみなさず、既存行のUPDATE、index、既存他PJ日次消費を含める。新規DB/Worker作成なし。実メトリクスに基づき余裕を確認し、十分でない場合は公開保留。
- Turnstile Free: 20 widget、1 widgetあたり10 hostname、チャレンジ回数制限なし（https://developers.cloudflare.com/turnstile/plans/）。Zero Trust Free: 小規模チーム（50ユーザー未満）向け（https://www.cloudflare.com/plans/zero-trust-services/）。R1で構築済みの同じものを使用。
- GitHub Pages Free: public repoで利用可能、公開サイト1GB以下、帯域のsoft limit 100GB/月。商用SaaSなどを主目的とした無料ホスティングは対象外（https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits）。現在の初回無料/広告OFF方針を維持し、商用化する場合は先に配信方式を見直す。repo API size 12054は配信ファイルサイズ・帯域実績ではない。
- 運用提案: 日次枠70%超で調査・80%超の継続/急変で報告受付制限の検討、契約変更・課金は別承認。閾値は運用提案、設定済みではない。
- 権利資料: https://www.ets.org/legal/trademarks.html 、https://www.ets.org/legal/permissions/licensing.html 、https://www.iibc-global.org/toeic/toeic_program/sample_all.html 。GitHubライセンス https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository 。公式Secret scanning https://docs.github.com/en/code-security/how-tos/secure-your-secrets/detect-secret-leaks/enable-secret-scanning 。依存既知アドバイザリ https://github.com/advisories/GHSA-7mvr-c777-76hp 。法的保証ではない。

### R2-10 段階公開と切戻し（計画、個別変更は承認後）
1. 上表の未確認/要修正を解消し証拠を記録、候補の最終SHA・main基準・変更範囲・PR差分、試験結果・Freeの実余裕を照合。mainの変更・権利/商標未解決・高重大な脆弱性未処理なら停止。R2-09-04は未完了、現時点NO-GO。
2. 公開承認後、R2-10で対象Cloudflareアカウント・DB・現在のversionと設定を照合、D1の資格別/版別/accepting別件数（報告本文なし）とDB既存許可350行の状態を記録。現行Worker/schema.sqlとの互換性を確認、暗号化export/Time Travel bookmarkを記録。ユーザー認可、無料枠、復旧証拠不足なら書込中止。
3. 候補の固定SHAで `node report-worker/generate-allowlist.mjs --toeic-candidate` 生成SQLを別ファイルとして検査（対象toeic-lrのみ、v1 500/100/150、既存DB350行/報告/グループ/改訂履歴に変更なし）。対象D1へ追加投入後に資格別件数と旧行不変を確認。新規schema/受付Workerをむやみに再デプロイしない。管理UI変更は既存Access設定とbinding/秘密を維持して対象versionを検証し必要時のみ反映。先にPagesを公開しない。
4. 受付整合・管理画面・運用証拠OKの後にregistryをtrueにする公開専用PRでmain統合/Pages配信。未公開文言は公開時に整合させる。候補素材そのものはpublic repo上にあり、非公開アクセス制御は提供しない。mainに公開前候補を置く段階が必要なら直URLで教材が見える点を事前に承認する。動作検証用のpublished:false強制アサーションは隔離候補用であり公開後の自動試験との整合を別途確認（本番公開フラグを偽装しない）。
5. Pages配信SHA、資格ホーム表示、3教材/30問/学習状況/既存DB・バックアップ・報告ダイアログ、Turnstileと受付・管理の実連携を確認。実報告を作る試験は所有者の許可・専用テスト識別子の決定後のみ実施。秘密・報告原文はログ/チャットに載せない。広告OFFのまま監視。公開後24hと7日間の障害/報告受付・無料枠確認を提案。
6. 切戻し条件: DB学習/履歴破壊・重大セキュリティ事故・TOEICの採点/受付の重大障害・上限超過リスクなどで停止。まずTOEIC限定の受付許可を安全に無効化（事前状態の照合、資格ID厳密条件・DB既存行不変、既存報告削除なし）。PagesはTOEIC公開フラグ/対象PRのrevertで導線を停止、配信SHAとDB既存機能を確認。単なるregistry falseは直URLアクセスの停止を保証しないので、必要ならTOEICページ配信撤去を別承認で行う。管理Worker旧versionはDB互換性確認後のみ、D1全体復元は本番データ消失のおそれがあるため別の明示承認（原則禁止、REPORT_RECOVERY_RUNBOOK準拠）。事故後の無断再公開なし。

### 商標表示修正受入（2026-12-18 JST）
- R2-09-04 商標表示修正受入（2026-12-18 JST）：初回SHA a4c933b6269216b3400050a803c4e8cff3a62c8a（13ファイル、[総合 run 50317999306](https://github.com/rapurasusann/db-specialist-study/actions/runs/50317999306)、Qualification portal run 50317999049、TOEIC learning run 50317999159、TOEIC security audit run 50317999037 全SUCCESS）。5入口HTMLと資格共通ホームにTOEIC®・試験対策の情報表示、日本語/英文でETS登録商標・非承認/非後援・非提携通知、ブランドをクオスタディとして分離。共通ホームでは公開資格カードのTOEIC表示時のみ通知表示、DBのみの場合は非表示、TOEIC直接未公開ダッシュボードにも通知。専用ダッシュボード見出し・バックアップ表示のみ軽微調整。教材750件、資格/問題ID、学習履歴キー、公開フラグfalse、受付/管理、CSP、既存DB変更なし。初回スクリーンショットで390px資格カードの「対策」が分断されることを発見、CSSと追加アサーションで修正。最終SHA e1d1ecf6d0b81b51915857a89547924a933548eb、[総合 run 50318455969](https://github.com/rapurasusann/db-specialist-study/actions/runs/50318455969) job 155214656333 SUCCESS、100/100単体・既存回帰（fail0 skip0）、10/10ブラウザスイート、5画面幅（1440/1024/768/390/320）でTOEIC公開模擬ホーム・専用ダッシュボード・通常3教材・チャレンジ/結果・報告・商標footerの表示到達/横はみ出しなし、14px以上、日本語語句分断なし、ページ例外0。既存資格単独ホームで通知非表示・DB学習上では通知なし・未公開直接ダッシュボードで通知表示を確認。Qualification portal run 50318455988 SUCCESS。最終1440/390各9画面・計18枚 artifact 17235927626（1日保管）、390幅のホーム/学習状況/通常/フッターと初回PC/スマホ通知を目視確認。公開時の参考表示をガイドラインに近づけたが、商標所有者による事前レビュー・URLパス使用の可否・第三者素材の独立権利確認・OSS許諾方針確定は未実施。実機未確認。GitHub/Cloudflare実設定/無料枠・依存監査残、判定NO-GO、R2-09-04 IN PROGRESS、R2-09 3/4=75%、R2 8/10=80%。次は権利方針と実設定/無料枠等の照合。mainは d298d73a222324ac1c3ec8d92502067e3eccaab0 と一致、本番Worker/D1/registry公開フラグ/教材/課金変更なし、DevProgress同期未実施。

- 参考：ETS第三者商標ガイドライン https://www.ets.org/legal/trademarks.html 、商標リスト https://www.ets.org/legal/trademarks/owned.html 。商標利用の承認取得を主張しない。公開判定に残る項目は上記ゲート表に従う（表示不備のみ是正、権利・公開条件全体のPASSではない）。

### CI依存npm監査受入（2026-12-18 JST）
- R2-09-04 CI依存npm監査（2026-12-18 JST）：候補SHA e48cda72f770473a2e3fe263ba287df2116e1dc5、新規監査workflow/testsのみ2ファイル追加（製品ソース変更なし）。[TOEIC R2 dependency audit run 50319438503](https://github.com/rapurasusann/db-specialist-study/actions/runs/50319438503) job 155218085918 全step SUCCESS、Qualification portal run 50319438396 SUCCESS。対象R2の8 workflow、追跡package manifest/lock 0、npm指定はplaywright固定1.57.0と未固定playwrightの2系統。npm公式レジストリから一時ディレクトリでpackage-lock-only、ignore-scripts、監査JSONを生成し結果検証・終了後削除（Chromium追加取得なし、製品lock変更なし）。固定graph：playwright 1.57.0／playwright-core 1.57.0／optional fsevents 2.3.2。未固定指定の今回解決graph：playwright 1.66.1／playwright-core 1.66.1。両graphとも npm audit info/low/moderate/high/critical/total 0、R2_NPM_DEPENDENCY_AUDIT=PASS。未固定の過去/将来実行バージョンを保証しない。既存Action参照は checkout@v4、setup-node@v4、upload-artifact@v4（新規監査は前回合格時のcheckout/setup-node完全SHA固定・persist-credentials=false・contents read）。既存の可変タグ/未固定npm指定とNode20非推奨警告はCIサプライチェーン改善候補。本監査ではGitHub Actions本体/bundled依存、ランナーOS/Chromium、クラウドサービス/停止系統の全CVEを網羅せず、依存グラフの既知npmアドバイザリに限定したPASS。参考 https://docs.npmjs.com/auditing-package-dependencies-for-security-vulnerabilities/ および https://docs.github.com/en/actions/reference/security/secure-use 。判定NO-GO維持、R2-09-04 IN PROGRESS（3/4=75%、R2 8/10=80%）。次は所有者の権利方針、GitHub実設定（MFA/Push Protection/alerts/main保護）の読み取り確認、Cloudflare実契約/容量/認可確認。main d298d73a222324ac1c3ec8d92502067e3eccaab0 一致、本番/registry/教材/課金変更・DevProgress同期なし。

### GitHub実設定一次読取
- R2-09-04 GitHub実設定一次読取（2026-12-18 JST、所有者PowerShell GET出力）：対象repo public、default main、main SHA d298d73a222324ac1c3ec8d92502067e3eccaab0（既知基準一致）。Secret scanning enabled、Push Protection enabled。非provider patternとvalidity check disabled、Dependabot自動セキュリティ更新disabled（現在のnpm監査PASSと区別）。main protected=true、適用中Ruleset types deletion / non_fast_forward / pull_request を確認（https://docs.github.com/en/rest/repos/rules#get-rules-for-a-branch）。classic branch protection GETはBranch not protected HTTP404、Rulesetが有効であることと矛盾しない。Rulesetの適用条件・bypass詳細は未取得。MFA APIはnullで有効/無効不明（https://docs.github.com/en/rest/users/users#get-the-authenticated-user）、権限を無断追加せず本人設定画面による確認を予定。PowerShellのNativeCommandErrorで後続Secret scanning open alert有無確認は未実行、別コマンドで読取予定。実設定変更なし、判定NO-GO・R2-09-04 IN PROGRESS・R2-09 3/4・R2 8/10維持。

### GitHub監査引継ぎ・権利方針（2026-12-19 JST）
- 最新main統合 b9234cd4587d835c40779badc8fcc2e630221b33、対象回帰4/4 PASS。GitHub監査はCURRENT_STATUS.mdの2026-12-19記録を採用。統合後の全体回帰は未実施。
- ユーザー承認により独自権利管理・非OSS方針を採用。正本はREQUIREMENTS.md。TOEIC教材750件のoriginal区分・未公開状態を確認。既存IPA素材の権利は別管理。独立権利調査・ETS商標利用条件の残件確認は未完了。NO-GO維持。

- 2026-12-19 JST ユーザー決定：ETSへの個別問い合わせは実施しない。一般的な個人開発レベルの法令遵守を基準とし、商標・非公式・非提携表示と独自教材方針を維持する。個別承認未取得、URLパス利用条件・独立権利調査は未確認。明確な禁止・許諾必須条件が判明した場合は公開を保留し対応する。商用化時は再評価する。

### Cloudflare本番設定監査（2026-12-19 JST）
- CF-01 PASS：既存report/admin WorkerとD1 certification-study-reportsを確認。D1 UUID 39792379-11d0-4ab4-a321-6b33900bb3df。受付version 635ed59b-1219-48d6-ab12-ff2038bcc9d2、管理version 2bca558b-7db1-47d2-a2c9-dcc71037367a。
- CF-02 PASS：Free契約、Workers 3/100、D1 1/10、Turnstile 1/20、D1容量114688 bytes。確認時の日次使用量は無料枠内。
- CF-03 PASS：業務テーブル5、index12（明示5、自動7）、DB既存v1受付有効350件（30/250/70）、TOEIC未登録0件。Time Travel bookmark取得成功、復元未実施。ソース比較上、schema/index/受付Worker変更不要、管理UIのTOEIC教材名追加は反映予定。
- CF-04 PASS：Access管理者限定、個別MFA、24時間session、未認証GET8経路とPOST1経路の認証redirect 9/9 PASS。Turnstile Managed、許可hostname rapurasusann.github.io、公開sitekey一致、必要secret2件登録済み。success/hostname/action検証とrate limit処理をソース確認。
- CF-05 PASS：既存基盤共用、TOEIC750件追加後の受付対象1100件、追加固定費0円見込み。Workers 100000 requests/day、D1 5000000 read rows/day・100000 write rows/day・5GBの無料枠を維持。70%で原因調査、80%継続で最適化・制限検討を運用基準案とする。有料化は別承認。
- 残件：実配信Workerとsource SHAの厳密な対応、実Turnstile認証、認証済み管理操作、統合最終回帰、権利条件残件、公開直前backup/bookmark取得。設定監査PASSは公開承認を意味しない。
- CF-01からCF-05まで設定監査完了。R2-09-04 IN PROGRESS、R2-09 3/4、R2全体8/10（80%）、NO-GO維持。本番設定・D1・Worker・registry・課金変更なし。DevProgress同期保留。

### 統合最終回帰・試験互換性修正
- R2-09-04-05 統合最終回帰（2026-12-19 JST）：Windows/Node v24.18.0で初回100件中91件PASS、9件FAIL。原因は試験コードのURL pathnameによるWindowsパス変換8件、CRLF非対応のJSON抽出1件。試験3ファイルをfileURLToPathおよび改行正規化で恒久修正。製品コード・試験項目・判定条件変更なし。全13ファイル100件再試験PASS、失敗0、skip0、中断0、1704.9751ms。Linux修正後確認とブラウザ統合回帰は未完了。NO-GO維持、本番変更なし。

### R2-09-04 最新候補監査証跡（2026-12-19 JST）
- R2-09-04 最新候補監査証跡（2026-12-19 JST）：候補SHA d68b1a987aedeeef41d9c537c4be7486408ddfea。PC・スマホ学習UI改善後、単体100/100・ブラウザ12/12 PASS、最終受入CI run 50466856068 SUCCESS。依存監査 run 50468429967 / job 155723710091 SUCCESS、Playwright 1.57.0/1.66.1とも既知npm脆弱性0件。静的監査5ページ・21モジュール、履歴2799 blob、テキスト2688、バイナリ除外111、既知fixture3、未解決0、機密ファイル名0。D1既存350件・TOEIC未登録、暗号化backup・復号整合性・ACL強化・Time Travel取得・TOEIC限定750件SQL検証PASS。GitHub Pagesはmain自動配信。公開承認・実認証・配信SHA照合・権利残件・公開用必須CIは未完了。R2-09-04 IN PROGRESS、R2-09 3/4（75%）、R2 8/10（80%）、NO-GO。本番変更なし、DevProgress同期未実施。
- SQL検証：v1 vocabulary500/grammar100/part5 150、対象toeic-lr限定、751文。SHA256 6442E8B694F34E0F8951C9636D6B713CE2711738D444FDCA9D50B416E754237D。本番未投入。
- 監査限界：既知パターン・npmアドバイザリに限定。バイナリ・未知形式・Actions本体・OS・Chromiumの全脆弱性を保証しない。
- 保守候補：Windows npm起動互換性、Python実行環境・UTF-8明示、Actions非推奨警告、依存固定、backup出力前ACL制限。
- 復旧証跡の機密情報は公開repoに保存しない。公開直前に対象version・容量・復旧ポイントを再照合する。


### R2-SEO-20261219 初回リリース向けSEO対応
- 対象9ページのtitle、description、canonical、OGPテキストを設定。主要3ページにMicrodata形式の構造化データを追加。
- sitemap.xmlを3件から9件に拡張。ホスト直下robots.txtは404、プロジェクト配下は200。既存Search Console登録を利用する方針。
- 静的適合試験9/9 PASS。既存CSP維持、セキュリティ監査PASS。
- ブラウザ回帰試験23件中22件PASS。旧タイトル期待値を修正し、失敗1件を5画面サイズで再試験してPASS。累計23/23 PASS。
- OGP画像は画像生成利用制限のため、2026-12-19利用者承認により公開後の運営改善へ延期。
- 構造化データの外部検証、公開後のインデックス確認、OGP画像追加は後続作業。
- 初回公開向けSEOローカル検証完了。コミット、CI、本番反映、DevProgress同期は未完了。既存R2公開判定NO-GOは維持。

## R2-HOLD-20261219 TOEIC公開保留（2026-12-19 JST）
- 最新の利用者決定：以前のETS個別問い合わせ不要方針を変更し、商標使用条件の回答を待って一般公開を保留する。
- ETSへの問い合わせメールは運営用アカウントから送信済み。送信先の公式性・到達・受理・回答は未確認。
- R2-09-04 HELD、R2-09 3/4（75%）、R2全体8/10（80%）、公開判定NO-GO。
- 公開候補SHA 24b49338042a9638ea828e483f8a170b21181b3c、PR #224、CI 9/9 SUCCESS。ドラフト維持、main統合禁止。
- 本番D1のTOEIC v1受付許可750件登録済み（語彙500・文法100・Part 5 150）。既存DB350件および既存報告件数を維持。
- 管理Worker version 6d1d5e5e-237d-4aa8-82d4-47877b974ab8 反映済み。認証済み一覧・資格絞込・解除確認PASS、未認証境界9/9 PASS。
- 再開条件：ETS回答確認、必要な対応、最新候補・本番状態再照合、公開再判定と利用者承認。
- 本番公開受入・実報告試験・DevProgress同期・自動メール監視は未完了。保留中は本番DB・Worker・公開候補の機能を変更しない。
