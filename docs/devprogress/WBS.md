# DevProgress WBS V1

暫定候補・正式同期禁止。詳細工程未収録。状態正本は既存文書。基準SHA 7dd4837020d86e89742a0e9bdd6dd987f7d1099d。

| ID | 親ID | 工程名 | 状態 | 概要 | 完了条件 | 依存 | 証拠 | 保留理由 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| QS-P01 |  | 現行機能確認・午後停止・UI改善 | CLOSED | 憲章の既存上位工程 | 既存受入記録を参照。完了 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | 詳細工程・依存の転記は後続 |
| QS-P02 |  | 憲章・スコープ・管理方法 | CLOSED | 憲章の既存上位工程 | 本書承認、正本・索引・工程の固定 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | 詳細工程・依存の転記は後続 |
| QS-P03 |  | 共通化分析 | CLOSED | 憲章の既存上位工程 | 既存ソースと資格別要件の照合、共通/固有/保留の分類 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | 詳細工程・依存の転記は後続 |
| QS-P04 |  | 要件定義 | CLOSED | 憲章の既存上位工程 | 共通・資格別要件と受入条件確定（学習開始・再開・次の行動を含む） |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | 詳細工程・依存の転記は後続 |
| QS-P05 |  | 設計 | CLOSED | 憲章の既存上位工程 | データID・履歴互換・画面・移行・切戻し方式確定 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | 詳細工程・依存の転記は後続 |
| QS-P06 |  | 共通基盤実装 | CLOSED | 憲章の既存上位工程 | 必須要件実装、影響範囲の差分確認 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | 詳細工程・依存の転記は後続 |
| QS-P07 |  | DB機能維持確認 | CLOSED | 憲章の既存上位工程 | 既存教材・履歴・主要学習動作の維持、重大欠陥なし |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | 詳細工程・依存の転記は後続 |
| QS-P08 |  | TOEIC追加 | OPEN | 憲章の既存上位工程 | 承認された段階別教材・学習機能の実装と受入 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | R2公開条件・最新受入の照合を残す |
| QS-P09 |  | 総合資格版公開 | OPEN | 憲章の既存上位工程 | 必須条件、教材権利、セキュリティ・プライバシー、運営費、公開・切戻し条件を確認 |  | docs/PROJECT_CHARTER.md、docs/CURRENT_STATUS.md（基準SHA） | R2公開条件・最新受入の照合を残す |
| QS-P06-01 | QS-P06 | 基準固定・残りの保存キー確認 | CLOSED | 共通基盤実装 | P05承認。対象ソース棚卸し、既存公開基準と差分試験範囲 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 | 依存ID正規化は後続 |
| QS-P06-02 | QS-P06 | registry・共通ID・読取契約 | CLOSED | 共通基盤実装 | 01。旧キー非変更、資格別識別 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 | 依存ID正規化は後続 |
| QS-P06-03 | QS-P06 | DBアダプター・再開・推奨 | CLOSED | 共通基盤実装 | 02。実件数・候補・旧位置互換 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 | 依存ID正規化は後続 |
| QS-P06-04 | QS-P06 | 共通ポータル・開始遷移 | CLOSED | 共通基盤実装 | 03。旧URL保持、初回/再訪操作目標 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 | 依存ID正規化は後続 |
| QS-P06-05 | QS-P06 | 共通履歴・設定・バックアップ | CLOSED | 共通基盤実装 | 02〜04。旧形式互換、隔離復元 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 | 依存ID正規化は後続 |
| QS-P06-06 | QS-P06 | CM-21報告受付・D1 | CLOSED | 共通基盤実装 | 02。独立試験環境、無料枠確認、ID検証・再送・迷惑送信対策 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 | 依存ID正規化は後続 |
| QS-P06-07 | QS-P06 | CM-21管理者画面 | CLOSED | 共通基盤実装 | 06。認可・原文・集計・統合分離・状態履歴 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 | 依存ID正規化は後続 |
| QS-P06-08 | QS-P06 | CM-21学習画面接続・統合 | CLOSED | 共通基盤実装 | 04/06/07。全公開モード報告、学習状態維持、障害分離 |  | docs/SYSTEM_DESIGN.md、CURRENT_STATUS.md QS-P06正式受入8/8 | 依存ID正規化は後続 |
| ADM-01 |  | 共通レイアウト | CLOSED | 管理者UI改善 | 共通レイアウトの既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md ADM-08完了判定 | 詳細条件転記・親工程整理は後続 |
| ADM-02 |  | ダッシュボード | CLOSED | 管理者UI改善 | ダッシュボードの既存受入条件を満たす（CURRENT_STATUS.md参照） | ADM-01 | docs/CURRENT_STATUS.md ADM-08完了判定 | 詳細条件転記・親工程整理は後続 |
| ADM-03 |  | 一覧詳細2ペイン | CLOSED | 管理者UI改善 | 一覧詳細2ペインの既存受入条件を満たす（CURRENT_STATUS.md参照） | ADM-02 | docs/CURRENT_STATUS.md ADM-08完了判定 | 詳細条件転記・親工程整理は後続 |
| ADM-04 |  | 全件検索・絞込 | CLOSED | 管理者UI改善 | 全件検索・絞込の既存受入条件を満たす（CURRENT_STATUS.md参照） | ADM-03 | docs/CURRENT_STATUS.md ADM-08完了判定 | 詳細条件転記・親工程整理は後続 |
| ADM-05 |  | 対応操作簡略化 | CLOSED | 管理者UI改善 | 対応操作簡略化の既存受入条件を満たす（CURRENT_STATUS.md参照） | ADM-04 | docs/CURRENT_STATUS.md ADM-08完了判定 | 詳細条件転記・親工程整理は後続 |
| ADM-06 |  | 改訂・保存期間管理 | CLOSED | 管理者UI改善 | 改訂・保存期間管理の既存受入条件を満たす（CURRENT_STATUS.md参照） | ADM-05 | docs/CURRENT_STATUS.md ADM-08完了判定 | 詳細条件転記・親工程整理は後続 |
| ADM-07 |  | スマホ対応 | CLOSED | 管理者UI改善 | スマホ対応の既存受入条件を満たす（CURRENT_STATUS.md参照） | ADM-06 | docs/CURRENT_STATUS.md ADM-08完了判定 | 詳細条件転記・親工程整理は後続 |
| ADM-08 |  | 差分試験・本番反映 | CLOSED | 管理者UI改善 | 差分試験・本番反映の既存受入条件を満たす（CURRENT_STATUS.md参照） | ADM-07 | docs/CURRENT_STATUS.md ADM-08完了判定 | 詳細条件転記・親工程整理は後続 |
| MASTERY-01 |  | 現行調査 | CLOSED | 自動習熟度管理 | 現行調査の既存受入条件を満たす（CURRENT_STATUS.md参照） |  | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
| MASTERY-02 |  | 問題ID照合 | CLOSED | 自動習熟度管理 | 問題ID照合の既存受入条件を満たす（CURRENT_STATUS.md参照） | MASTERY-01 | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
| MASTERY-03 |  | 計算機能 | CLOSED | 自動習熟度管理 | 計算機能の既存受入条件を満たす（CURRENT_STATUS.md参照） | MASTERY-02 | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
| MASTERY-04 |  | 既存記録移行 | CLOSED | 自動習熟度管理 | 既存記録移行の既存受入条件を満たす（CURRENT_STATUS.md参照） | MASTERY-03 | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
| MASTERY-05 |  | 自動判定 | CLOSED | 自動習熟度管理 | 自動判定の既存受入条件を満たす（CURRENT_STATUS.md参照） | MASTERY-04 | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
| MASTERY-06 |  | 優先出題 | CLOSED | 自動習熟度管理 | 優先出題の既存受入条件を満たす（CURRENT_STATUS.md参照） | MASTERY-05 | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
| MASTERY-07 |  | 記録共有 | CLOSED | 自動習熟度管理 | 記録共有の既存受入条件を満たす（CURRENT_STATUS.md参照） | MASTERY-06 | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
| MASTERY-08 |  | 習熟度集計 | CLOSED | 自動習熟度管理 | 習熟度集計の既存受入条件を満たす（CURRENT_STATUS.md参照） | MASTERY-07 | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
| MASTERY-09 |  | 差分試験・本番反映 | CLOSED | 自動習熟度管理 | 差分試験・本番反映の既存受入条件を満たす（CURRENT_STATUS.md参照） | MASTERY-08 | docs/CURRENT_STATUS.md MASTERY-09最終受入・本番完了 | 詳細条件転記・親工程整理は後続 |
