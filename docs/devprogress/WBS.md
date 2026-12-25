# DevProgress WBS V1

| ID | 親ID | 工程名 | 状態 | 概要 | 完了条件 | 依存 | 証拠 | 保留理由 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| QS-P01 |  | 現行機能確認・午後停止・UI改善 | CLOSED | 憲章の既存上位工程；補足：詳細工程・依存の転記は後続；台帳管理注記：暫定候補・正式同期禁止。詳細工程未収録。状態正本は既存文書。基準SHA 7dd4837020d86e89742a0e9bdd6dd987f7d1099d。；未収録の登録候補（同期対象外）；アクセス分析：正式ID・最新受入証拠未照合。未確定。；午前Ⅱ用語解説強化：PR #226、main 7dd4837020d86e89742a0e9bdd6dd987f7d1099d。CURRENT_STATUS.md の7工程中5完了記録。DevProgress照合・本番確認未完了。個別ID未確定。；IPA新制度対応：feat/qs-ipa-curriculum-20261224、8570f14d7cfa5ebdea84d94bbae9bd47ba53ecab の SYSTEM_DESIGN.md。設計承認、実装・試験・登録未完了。個別ID未確定。；GitHubセキュリティ・CI：CURRENT_STATUS.md 2026-12-19記録。最小CI完了、高度化延期。個別ID未確定。；既存IDの照合と新規ID承認までは上記を工程行・集計に含めない。77行の名称・依存・完了条件は暫定であり、正式パーサー受入前の同期は禁止。 | 既存受入記録を参照。完了 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P02 |  | 憲章・スコープ・管理方法 | CLOSED | 憲章の既存上位工程；補足：詳細工程・依存の転記は後続 | 本書承認、正本・索引・工程の固定 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P03 |  | 共通化分析 | CLOSED | 憲章の既存上位工程；補足：詳細工程・依存の転記は後続 | 既存ソースと資格別要件の照合、共通/固有/保留の分類 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P04 |  | 要件定義 | CLOSED | 憲章の既存上位工程；補足：詳細工程・依存の転記は後続 | 共通・資格別要件と受入条件確定（学習開始・再開・次の行動を含む） |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P05 |  | 設計 | CLOSED | 憲章の既存上位工程；補足：詳細工程・依存の転記は後続 | データID・履歴互換・画面・移行・切戻し方式確定 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P06 |  | 共通基盤実装 | CLOSED | 憲章の既存上位工程；補足：詳細工程・依存の転記は後続 | 必須要件実装、影響範囲の差分確認 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P07 |  | DB機能維持確認 | CLOSED | 憲章の既存上位工程；補足：詳細工程・依存の転記は後続 | 既存教材・履歴・主要学習動作の維持、重大欠陥なし |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P08 |  | TOEIC追加 | OPEN | 憲章の既存上位工程；補足：R2公開条件・最新受入の照合を残す | 承認された段階別教材・学習機能の実装と受入 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P09 |  | 総合資格版公開 | OPEN | 憲章の既存上位工程；補足：R2公開条件・最新受入の照合を残す | 必須条件、教材権利、セキュリティ・プライバシー、運営費、公開・切戻し条件を確認 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） |  |
| QS-P06-01 | QS-P06 | 基準固定・残りの保存キー確認 | CLOSED | 共通基盤実装；補足：依存ID正規化は後続 | P05承認。対象ソース棚卸し、既存公開基準と差分試験範囲 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 |  |
| QS-P06-02 | QS-P06 | registry・共通ID・読取契約 | CLOSED | 共通基盤実装；補足：依存ID正規化は後続 | 01。旧キー非変更、資格別識別 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 |  |
| QS-P06-03 | QS-P06 | DBアダプター・再開・推奨 | CLOSED | 共通基盤実装；補足：依存ID正規化は後続 | 02。実件数・候補・旧位置互換 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 |  |
| QS-P06-04 | QS-P06 | 共通ポータル・開始遷移 | CLOSED | 共通基盤実装；補足：依存ID正規化は後続 | 03。旧URL保持、初回/再訪操作目標 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 |  |
| QS-P06-05 | QS-P06 | 共通履歴・設定・バックアップ | CLOSED | 共通基盤実装；補足：依存ID正規化は後続 | 02〜04。旧形式互換、隔離復元 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 |  |
| QS-P06-06 | QS-P06 | CM-21報告受付・D1 | CLOSED | 共通基盤実装；補足：依存ID正規化は後続 | 02。独立試験環境、無料枠確認、ID検証・再送・迷惑送信対策 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 |  |
| QS-P06-07 | QS-P06 | CM-21管理者画面 | CLOSED | 共通基盤実装；補足：依存ID正規化は後続 | 06。認可・原文・集計・統合分離・状態履歴 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 |  |
| QS-P06-08 | QS-P06 | CM-21学習画面接続・統合 | CLOSED | 共通基盤実装；補足：依存ID正規化は後続 | 04/06/07。全公開モード報告、学習状態維持、障害分離 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 |  |
| ADM-01 |  | 共通レイアウト | CLOSED | 管理者UI改善；補足：既存受入記録を参照。必須依存・親IDは未確定 | 共通レイアウトの既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 |  |
| ADM-02 |  | ダッシュボード | CLOSED | 管理者UI改善；補足：既存受入記録を参照。必須依存・親IDは未確定 | ダッシュボードの既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 |  |
| ADM-03 |  | 一覧詳細2ペイン | CLOSED | 管理者UI改善；補足：既存受入記録を参照。必須依存・親IDは未確定 | 一覧詳細2ペインの既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 |  |
| ADM-04 |  | 全件検索・絞込 | CLOSED | 管理者UI改善；補足：既存受入記録を参照。必須依存・親IDは未確定 | 全件検索・絞込の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 |  |
| ADM-05 |  | 対応操作簡略化 | CLOSED | 管理者UI改善；補足：既存受入記録を参照。必須依存・親IDは未確定 | 対応操作簡略化の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 |  |
| ADM-06 |  | 改訂・保存期間管理 | CLOSED | 管理者UI改善；補足：既存受入記録を参照。必須依存・親IDは未確定 | 改訂・保存期間管理の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 |  |
| ADM-07 |  | スマホ対応 | CLOSED | 管理者UI改善；補足：既存受入記録を参照。必須依存・親IDは未確定 | スマホ対応の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 |  |
| ADM-08 |  | 差分試験・本番反映 | CLOSED | 管理者UI改善；補足：既存受入記録を参照。必須依存・親IDは未確定 | 差分試験・本番反映の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 |  |
| MASTERY-01 |  | 現行調査 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 現行調査の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| MASTERY-02 |  | 問題ID照合 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 問題ID照合の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| MASTERY-03 |  | 計算機能 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 計算機能の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| MASTERY-04 |  | 既存記録移行 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 既存記録移行の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| MASTERY-05 |  | 自動判定 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 自動判定の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| MASTERY-06 |  | 優先出題 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 優先出題の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| MASTERY-07 |  | 記録共有 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 記録共有の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| MASTERY-08 |  | 習熟度集計 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 習熟度集計の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| MASTERY-09 |  | 差分試験・本番反映 | CLOSED | 自動習熟度管理；補足：既存受入記録を参照。必須依存・親IDは未確定 | 差分試験・本番反映の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 |  |
| QS-P05-01 | QS-P05 | 技術選定・システム構成 | CLOSED | 設計；補足：依存整理待ち | 完了。2026-12-14ユーザー承認済み |  | docs/SYSTEM_DESIGN.md QS-P05-01 |  |
| QS-P05-02 | QS-P05 | 共通基盤・資格別モジュール | CLOSED | 設計；補足：依存整理待ち | 完了。2026-12-14ユーザー承認済み |  | docs/SYSTEM_DESIGN.md QS-P05-02 |  |
| QS-P05-03 | QS-P05 | 教材・学習履歴データ | CLOSED | 設計；補足：依存整理待ち | 完了。2026-12-14ユーザー承認済み |  | docs/SYSTEM_DESIGN.md QS-P05-03 |  |
| QS-P05-04 | QS-P05 | 画面構成・遷移 | CLOSED | 設計；補足：依存整理待ち | 完了。2026-12-14ユーザー承認済み |  | docs/SYSTEM_DESIGN.md QS-P05-04 |  |
| QS-P05-05 | QS-P05 | 開始・再開・推奨 | CLOSED | 設計；補足：依存整理待ち | 完了。2026-12-14ユーザー承認済み |  | docs/SYSTEM_DESIGN.md QS-P05-05 |  |
| QS-P05-06 | QS-P05 | 共通学習エンジン | CLOSED | 設計；補足：依存整理待ち | 完了。2026-12-14ユーザー承認済み |  | docs/SYSTEM_DESIGN.md QS-P05-06 |  |
| QS-P05-07 | QS-P05 | 既存機能・データ移行 | CLOSED | 設計；補足：依存整理待ち | 設計完了。2026-12-14ユーザー承認済み。棚卸し残は実装前条件 |  | docs/SYSTEM_DESIGN.md QS-P05-07 |  |
| QS-P05-08 | QS-P05 | 設計全体整合確認 | CLOSED | 設計；補足：依存整理待ち | 完了。2026-12-14ユーザー承認済み |  | docs/SYSTEM_DESIGN.md QS-P05-08 |  |
| R1-F01 | QS-P07 | 公開通知・問い合わせ | OPEN | 公開通知・問い合わせ；補足：正式完了証拠の確定待ち | 既存正本のR1-F01受入条件を満たす |  | docs/CURRENT_STATUS.md R1-F01 |  |
| R1-F02 | QS-P07 | セキュリティ文書 | OPEN | セキュリティ文書；補足：正式完了証拠の確定待ち | 既存正本のR1-F02受入条件を満たす |  | docs/CURRENT_STATUS.md R1-F02 |  |
| R1-F03 | QS-P07 | 管理者MFA | CLOSED | 管理者MFA；補足：詳細条件・依存整理待ち | 既存正本のR1-F03受入条件を満たす |  | docs/CURRENT_STATUS.md R1-F03 |  |
| R1-F04 | QS-P07 | 復旧・切戻し | OPEN | 復旧・切戻し；補足：正式完了証拠の確定待ち | 既存正本のR1-F04受入条件を満たす |  | docs/CURRENT_STATUS.md R1-F04 |  |
| R1-F05 | QS-P07 | 最終公開判定 | OPEN | 最終公開判定；補足：正式完了証拠の確定待ち | 既存正本のR1-F05受入条件を満たす |  | docs/CURRENT_STATUS.md R1-F05 |  |
| UX-ADM-01 |  | 共通デザイン | CLOSED | 共通デザイン；補足：詳細条件・依存整理待ち | 既存正本のUX-ADM-01受入条件を満たす |  | docs/CURRENT_STATUS.md UX-ADM-01 |  |
| UX-ADM-02 |  | 一覧表・状態表示 | CLOSED | 一覧表・状態表示；補足：詳細条件・依存整理待ち | 既存正本のUX-ADM-02受入条件を満たす |  | docs/CURRENT_STATUS.md UX-ADM-02 |  |
| UX-ADM-03 |  | 詳細タブ | CLOSED | 詳細タブ；補足：詳細条件・依存整理待ち | 既存正本のUX-ADM-03受入条件を満たす |  | docs/CURRENT_STATUS.md UX-ADM-03 |  |
| UX-ADM-04 |  | 検索・絞込・スクロール | CLOSED | 検索・絞込・スクロール；補足：詳細条件・依存整理待ち | 既存正本のUX-ADM-04受入条件を満たす |  | docs/CURRENT_STATUS.md UX-ADM-04 |  |
| UX-ADM-05 |  | 日本語・JST | CLOSED | 日本語・JST；補足：詳細条件・依存整理待ち | 既存正本のUX-ADM-05受入条件を満たす |  | docs/CURRENT_STATUS.md UX-ADM-05 |  |
| UX-ADM-06 |  | レスポンシブ仕上げ | CLOSED | レスポンシブ仕上げ；補足：詳細条件・依存整理待ち | 既存正本のUX-ADM-06受入条件を満たす |  | docs/CURRENT_STATUS.md UX-ADM-06 |  |
| UX-ADM-07 |  | 差分試験・本番反映 | OPEN | 差分試験・本番反映；補足：本番目視保留 | 既存正本のUX-ADM-07受入条件を満たす |  | docs/CURRENT_STATUS.md UX-ADM-07 |  |
| UX-STU-01 |  | 共通デザイン・レイアウト | CLOSED | 共通デザイン・レイアウト；補足：詳細条件・依存整理待ち | 既存正本のUX-STU-01受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-01 |  |
| UX-STU-02 |  | 学習状況 | CLOSED | 学習状況；補足：詳細条件・依存整理待ち | 既存正本のUX-STU-02受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-02 |  |
| UX-STU-03 |  | 過去問一覧 | CLOSED | 過去問一覧；補足：詳細条件・依存整理待ち | 既存正本のUX-STU-03受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-03 |  |
| UX-STU-04 |  | 問題文・図・解答 | CLOSED | 問題文・図・解答；補足：詳細条件・依存整理待ち | 既存正本のUX-STU-04受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-04 |  |
| UX-STU-05 |  | 25問チャレンジ | CLOSED | 25問チャレンジ；補足：詳細条件・依存整理待ち | 既存正本のUX-STU-05受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-05 |  |
| UX-STU-06 |  | 単語理解 | CLOSED | 単語理解；補足：詳細条件・依存整理待ち | 既存正本のUX-STU-06受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-06 |  |
| UX-STU-07 |  | 問題報告・教材改訂 | CLOSED | 問題報告・教材改訂；補足：詳細条件・依存整理待ち | 既存正本のUX-STU-07受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-07 |  |
| UX-STU-08 |  | レスポンシブ | CLOSED | レスポンシブ；補足：詳細条件・依存整理待ち | 既存正本のUX-STU-08受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-08 |  |
| UX-STU-09 |  | 差分試験・本番反映 | OPEN | 差分試験・本番反映；補足：本番目視保留 | 既存正本のUX-STU-09受入条件を満たす |  | docs/CURRENT_STATUS.md UX-STU-09 |  |
| R2-01 | QS-P08 | 要件確定 | CLOSED | 要件確定；補足：詳細条件・依存整理待ち | 既存正本のR2-01受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-01 |  |
| R2-02 | QS-P08 | 設計 | CLOSED | 設計；補足：詳細条件・依存整理待ち | 既存正本のR2-02受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-02 |  |
| R2-03 | QS-P08 | 語彙500件 | CLOSED | 語彙500件；補足：詳細条件・依存整理待ち | 既存正本のR2-03受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-03 |  |
| R2-04 | QS-P08 | 文法100問 | CLOSED | 文法100問；補足：詳細条件・依存整理待ち | 既存正本のR2-04受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-04 |  |
| R2-05 | QS-P08 | Part 5 150問 | CLOSED | Part 5 150問；補足：詳細条件・依存整理待ち | 既存正本のR2-05受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-05 |  |
| R2-06 | QS-P08 | 履歴・再開 | CLOSED | 履歴・再開；補足：詳細条件・依存整理待ち | 既存正本のR2-06受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-06 |  |
| R2-07 | QS-P08 | 自動習熟度・復習 | CLOSED | 自動習熟度・復習；補足：詳細条件・依存整理待ち | 既存正本のR2-07受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-07 |  |
| R2-08 | QS-P08 | 報告・改訂 | CLOSED | 報告・改訂；補足：詳細条件・依存整理待ち | 既存正本のR2-08受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-08 |  |
| R2-09 | QS-P08 | 最終品質・セキュリティ | OPEN | 最終品質・セキュリティ；補足：公開NO-GO・未完了条件あり | 既存正本のR2-09受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-09 |  |
| R2-10 | QS-P08 | 公開・本番受入 | OPEN | 公開・本番受入；補足：公開NO-GO・未完了条件あり | 既存正本のR2-10受入条件を満たす |  | docs/TOEIC_R2_DESIGN.md、専用候補ブランチCURRENT_STATUS.md R2-10 |  |
| UX-R2-01 |  | 前後移動配置 | CLOSED | 前後移動配置；補足：詳細条件・依存整理待ち | 既存正本のUX-R2-01受入条件を満たす |  | docs/CURRENT_STATUS.md UX-R2-01 |  |
| UX-R2-02 |  | 資格ホーム・ダッシュボード | CLOSED | 資格ホーム・ダッシュボード；補足：詳細条件・依存整理待ち | 既存正本のUX-R2-02受入条件を満たす |  | docs/CURRENT_STATUS.md UX-R2-02 |  |
| UX-R2-03 |  | 用語解説初期ON | CLOSED | 用語解説初期ON；補足：詳細条件・依存整理待ち | 既存正本のUX-R2-03受入条件を満たす |  | docs/CURRENT_STATUS.md UX-R2-03 |  |
| UX-R2-04 |  | 差分回帰・公開 | CLOSED | 差分回帰・公開；補足：詳細条件・依存整理待ち | 既存正本のUX-R2-04受入条件を満たす |  | docs/CURRENT_STATUS.md UX-R2-04 |  |
