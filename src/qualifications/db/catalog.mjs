// Lightweight metadata; verified against existing teaching data in acceptance tests.
export const catalog = {
  "terms": [
    {
      "id": "nf-1",
      "label": "第1正規形"
    },
    {
      "id": "nf-2",
      "label": "第2正規形"
    },
    {
      "id": "nf-3",
      "label": "第3正規形"
    },
    {
      "id": "ra-select",
      "label": "選択（σ）"
    },
    {
      "id": "ra-project",
      "label": "射影（π）"
    },
    {
      "id": "ra-union",
      "label": "和（∪）"
    },
    {
      "id": "ra-intersect",
      "label": "共通（∩）"
    },
    {
      "id": "ra-difference",
      "label": "差（−）"
    },
    {
      "id": "ra-product",
      "label": "直積（×）"
    },
    {
      "id": "ra-join",
      "label": "結合（⋈）"
    },
    {
      "id": "ra-division",
      "label": "商（÷）"
    },
    {
      "id": "ra-rename",
      "label": "名前変更（ρ）"
    },
    {
      "id": "iso-ru",
      "label": "READ UNCOMMITTED"
    },
    {
      "id": "iso-rc",
      "label": "READ COMMITTED"
    },
    {
      "id": "iso-rr",
      "label": "REPEATABLE READ"
    },
    {
      "id": "iso-ser",
      "label": "SERIALIZABLE"
    },
    {
      "id": "iso-dirty",
      "label": "ダーティリード"
    },
    {
      "id": "iso-nonrepeat",
      "label": "反復不能読取り"
    },
    {
      "id": "iso-phantom",
      "label": "ファントムリード"
    },
    {
      "id": "xp-pair",
      "label": "ペアプログラミング"
    },
    {
      "id": "xp-tdd",
      "label": "テスト駆動開発（TDD）"
    },
    {
      "id": "xp-ci",
      "label": "継続的インテグレーション（CI）"
    },
    {
      "id": "xp-refactor",
      "label": "リファクタリング"
    },
    {
      "id": "xp-collective",
      "label": "共同所有（集団コード所有）"
    },
    {
      "id": "xp-simple",
      "label": "シンプルデザイン"
    },
    {
      "id": "xp-small",
      "label": "小さなリリース"
    },
    {
      "id": "xp-customer",
      "label": "オンサイト顧客"
    },
    {
      "id": "xp-pace",
      "label": "持続可能なペース"
    },
    {
      "id": "xp-standard",
      "label": "コーディング規約"
    },
    {
      "id": "crypto-symmetric",
      "label": "共通鍵暗号方式"
    },
    {
      "id": "crypto-public",
      "label": "公開鍵暗号方式"
    },
    {
      "id": "crypto-aes",
      "label": "AES"
    },
    {
      "id": "crypto-rsa",
      "label": "RSA"
    },
    {
      "id": "crypto-hash",
      "label": "暗号学的ハッシュ関数"
    },
    {
      "id": "crypto-sign",
      "label": "デジタル署名"
    },
    {
      "id": "crypto-hmac",
      "label": "HMAC"
    },
    {
      "id": "crypto-hybrid",
      "label": "ハイブリッド暗号方式"
    },
    {
      "id": "crypto-ecdh",
      "label": "ECDH鍵共有"
    },
    {
      "id": "crypto-forward",
      "label": "前方秘匿性（Forward Secrecy）"
    },
    {
      "id": "crypto-nonce",
      "label": "nonce"
    },
    {
      "id": "crypto-salt",
      "label": "ソルト（salt）"
    },
    {
      "id": "crypto-aead",
      "label": "認証付き暗号（AEAD）"
    },
    {
      "id": "con-immediate",
      "label": "IMMEDIATE"
    },
    {
      "id": "con-deferred",
      "label": "DEFERRED"
    },
    {
      "id": "con-deferrable",
      "label": "DEFERRABLE"
    },
    {
      "id": "con-set-constraints",
      "label": "SET CONSTRAINTS"
    },
    {
      "id": "con-initially-immediate",
      "label": "INITIALLY IMMEDIATE"
    },
    {
      "id": "con-initially-deferred",
      "label": "INITIALLY DEFERRED"
    },
    {
      "id": "con-unique",
      "label": "UNIQUE制約"
    },
    {
      "id": "con-transaction",
      "label": "トランザクション（COMMIT／ROLLBACK）"
    },
    {
      "id": "lq-data-standard",
      "label": "データ標準化"
    },
    {
      "id": "lq-data-owner",
      "label": "データオーナー"
    },
    {
      "id": "lq-rpo",
      "label": "RPO（目標復旧時点）"
    },
    {
      "id": "lq-rto",
      "label": "RTO（目標復旧時間）"
    },
    {
      "id": "lq-etl",
      "label": "ETL"
    },
    {
      "id": "lq-reconcile",
      "label": "移行データの照合"
    },
    {
      "id": "lq-dbms-choice",
      "label": "DBMSの選定"
    },
    {
      "id": "lq-execution-plan",
      "label": "実行計画"
    },
    {
      "id": "lq-least-privilege",
      "label": "最小権限の原則"
    },
    {
      "id": "lq-restore-test",
      "label": "復元試験"
    },
    {
      "id": "lq-data-quality",
      "label": "データ品質の完全性"
    },
    {
      "id": "lq-nfr",
      "label": "非機能要件"
    },
    {
      "id": "lq-model-validation",
      "label": "データモデルの妥当性検証"
    },
    {
      "id": "lq-db-audit",
      "label": "DB監査ログ"
    },
    {
      "id": "lq-db-boundary",
      "label": "DB制約の境界値テスト"
    },
    {
      "id": "lq-monitor",
      "label": "DB運用監視"
    },
    {
      "id": "lq-enterprise-plan",
      "label": "全社DB計画"
    },
    {
      "id": "lq-current-analysis",
      "label": "現状調査・課題分析"
    },
    {
      "id": "lq-scope",
      "label": "作業範囲の確定"
    },
    {
      "id": "lq-user-support",
      "label": "DB利用者支援"
    }
  ],
  "groups": [
    {
      "id": "normalization",
      "ids": [
        "nf-1",
        "nf-2",
        "nf-3"
      ]
    },
    {
      "id": "set-operations",
      "ids": [
        "ra-union",
        "ra-intersect",
        "ra-difference"
      ]
    },
    {
      "id": "select-project",
      "ids": [
        "ra-select",
        "ra-project"
      ]
    },
    {
      "id": "join-product",
      "ids": [
        "ra-product",
        "ra-join"
      ]
    },
    {
      "id": "isolation",
      "ids": [
        "iso-ru",
        "iso-rc",
        "iso-rr",
        "iso-ser"
      ]
    },
    {
      "id": "read-anomalies",
      "ids": [
        "iso-dirty",
        "iso-nonrepeat",
        "iso-phantom"
      ]
    },
    {
      "id": "deferred-constraints",
      "ids": [
        "con-immediate",
        "con-deferred",
        "con-deferrable",
        "con-initially-immediate",
        "con-initially-deferred",
        "con-set-constraints"
      ]
    },
    {
      "id": "public-key",
      "ids": [
        "crypto-public",
        "crypto-rsa"
      ]
    },
    {
      "id": "signature-hash",
      "ids": [
        "crypto-hash",
        "crypto-sign"
      ]
    },
    {
      "id": "key-agreement",
      "ids": [
        "crypto-ecdh",
        "crypto-forward"
      ]
    },
    {
      "id": "symmetric",
      "ids": [
        "crypto-symmetric",
        "crypto-aes"
      ]
    },
    {
      "id": "recovery-objectives",
      "ids": [
        "lq-rpo",
        "lq-rto"
      ]
    },
    {
      "id": "division-operations",
      "ids": [
        "ra-division",
        "ra-product",
        "ra-project",
        "ra-difference",
        "ra-select",
        "ra-union"
      ]
    },
    {
      "id": "xp-team-practices",
      "ids": [
        "xp-pair",
        "xp-collective",
        "xp-ci"
      ]
    }
  ]
};
export const builtInYears = Object.freeze(Object.fromEntries(Array.from({length:10},(_,i)=>[2016+i, i===9 ? {am1:30,am2:25} : {am2:25}])));
