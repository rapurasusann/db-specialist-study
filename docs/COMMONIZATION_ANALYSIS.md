# QS-P03 共通化分析
2026-12-14 JST。参照基準 main 12e079479e95cbd018d6f29262ac17d47e7b7afe。静的な対象ソース照合。実装・移行・試験は未実施。憲章 PROJECT_CHARTER.md、現行仕様 LEARNING_FEATURE_SPEC.md、UX-09〜11を優先。
## 分類
共通は資格非依存の責務、部分共通は資格別ポリシーや表示を差し替える責務。以下は分析結果であり詳細要件・API契約ではない。
| ID | 機能 | 分類 | 既存根拠・境界 |
|---|---|---|---|
| CM-01 | 資格選択 | 共通・新規 | index.html の年度・科目グローバル状態を資格選択と区別 |
| CM-02 | 学習開始 | 共通 | index.html renderMode、学習メニュー、learning-coverage-ui.js の開始操作。初回・再訪導線を整理 |
| CM-03 | 再開 | 共通 | study-resume.js は qualification 固定、past/term別検証。資格別検証と保存責務を分ける |
| CM-04 | 次の推奨学習 | 共通・新規 | learning-coverage-ui.js の seen/mastered/wrong/due と弱点優先を活用。具体ロジックは要件で決定 |
| CM-05 | 教材・問題ID | 共通 | index.html years/transcribed、year:courseId:number、用語IDを資格別名前空間で扱う。既存IDは維持 |
| CM-06 | 一覧・移動 | 共通 | cross-year-navigation.js pool/target/go、年度グループはDB固有 |
| CM-07 | 履歴 | 共通 | index.html rec/put/save、term-understanding-ui.js saveResult、チャレンジ recordAnswer。保存先を無断変更しない |
| CM-08 | 網羅率・定着率 | 部分 | learning-coverage-ui.js items/state/refresh。分母・学習済み・習得定義が教材別 |
| CM-09 | 習熟度 | 部分 | index.html status/levelScore、coverage state、用語連続正解。自己評価の有無などは別 |
| CM-10 | ランダム出題 | 部分 | am2-25-challenge-engine.mjs weightedSample、coverageの優先抽選。抽選と重み方針分離 |
| CM-11 | 問題表示 | 部分 | index.html showQuestion、standalone UI/figures。SQL/ER図/写真/音声等は専用レンダラー |
| CM-12 | 採点 | 部分 | gradeCurrentAnswer、recordAnswer、saveResult。確定タイミング・正答形式・連続正解を維持 |
| CM-13 | 解説表示 | 共通 | 通常renderAnswer、challenge renderAnswerPanel。教材内容・表現は専用 |
| CM-14 | 絞り込み | 部分 | cross-year-navigation.js matches、termFilter。年度・Part等の軸は資格別 |
| CM-15 | 用語学習 | 部分 | term-understanding-ui.js、termQuestions、termGroups。英単語等の教材は固有 |
| CM-16 | 学習補助 | 部分 | glossary-terms.js、glossary.js、DBStudyRenderGlossaryText。ON/OFF共通、辞書・文法解析は固有 |
| CM-17 | チャレンジ | 部分 | engine roundSummary、standalone UI。25問・再出題・未回答扱い維持、TOEIC模試は固有 |
| CM-18 | 共通画面 | 共通 | study-menu.css、study-pane-layout.js。承認済みDB画面を無理に改変しない |
| CM-19 | 結果・次の行動 | 共通 | roundSummary、randomStop、dashboard。結果から復習・次問へ誘導 |
| CM-20 | 設定 | 共通 | resume/filter/学習補助等の既存端末内キー。資格別/全体設定を区別 |
## 資格固有・保留
DB：年度/午前科目、原本PDF、SQL/ER図、技術辞書、25問モード。TOEIC候補：Part1–7、音声・写真・長文、英単語/熟語/文法、模試構成・推定スコア（詳細未確定）。午後ⅠⅡ・Lv2–5・CS-03公開・他資格・全面UI改修は対象外。
## 学習導線の分析
現行は前回位置カード、4機能メニュー、網羅率/定着率、設定付きランダム学習を提供。次の学習候補を明示する専用共通機構は今回確認範囲で見当たらない。新規資格選択→初回学習開始、再訪→前回再開、結果→復習/次問、任意学習選択を共通要件候補とする。推奨理由は簡潔に、選択強制なし、問題画面への補助情報追加は必要最小限。件数ゼロ・履歴なし・教材不足の代替導線を要件化する。
## リスクと対策候補
- index.html のグローバル変数、関数ラップ、classic/module実行順、CSPハッシュに依存。段階抽出と既存境界アダプターを優先。全面書き換えを避ける。
- 過去問履歴 db-study-progress-v1 と year:courseId:number、用語 db-study-terms-v1、再開 db-study-resume-v1、フィルタ db-study-am2-filter-v1、学習補助 db-study-learning-assistance-v1、既存年度定義 db-study-years-v1 を維持。新資格の名前空間と旧データ互換、バックアップ・切戻しは設計工程で決める。
- 正答率・習得・自己評価の意味を統一名だけで変更しない。通常/チャレンジ/用語の採点確定条件を保持。
- 資格を増やしても既存利用者の開始までの操作を無用に増やさない。初回選択と再訪時の既定資格を要件化。
## アーキテクチャ方針の決定（2026-12-14）
ユーザー承認により、資格別独立アプリを管理ポータルでつなぐ方式ではなく、一サービス内の共通ポータル・共通学習基盤・資格別モジュール方式を基本とする。共通化対象はCM-01〜20の分類を基準とし、資格固有UIや採点等を同一形式へ強制しない。正式方針はPROJECT_CHARTER.mdを参照。DBとTOEICの2資格で共通基盤の妥当性を確認する。学習計画等の新規候補は承認済みスコープを無断拡張せずQS-P04で必要性を判断する。
## 次工程
QS-P03静的分類完了。QS-P04でCM-01〜20の必須/任意/段階、受入条件、初回/再訪/終了導線、TOEIC教材・音声・スコアの段階範囲を整理する。分析は全ファイルの逐行監査・実機検証ではない。TOEIC公式形式の詳細確認・権利確認、保存契約の全キー棚卸し、共通API設計は後続。既存アプリは変更しない。
