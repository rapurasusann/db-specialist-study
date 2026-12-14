# QS-P06-07 管理者Worker（隔離実装）
公開受付とは別Worker。GitHub Pagesに管理画面や報告データを配置しない。管理画面・JS・CSS・API全経路でAccess JWT署名とissuer/audience/expiry/許可subを検証。ADMIN_ORIGIN、ACCESS_ISSUER、ACCESS_AUD、ADMIN_SUBJECTS（JSON配列）、DBを設定。AccessのMFA・preview無効化・別経路遮断・実アカウントの認可は実環境で確認。秘密や実データをコミットしない。
一覧・絞込・件数・詳細・候補・個別状態・関連付け/分離・履歴。現段階のグループ操作は個別報告単位。グループ全体の状態更新/統合、管理者エクスポート、保持期間処理、実ブラウザ操作、D1実環境試験は残作業。SQLite試験はD1 batchを模擬する。実環境未デプロイ。公開不可。
