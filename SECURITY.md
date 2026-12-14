# セキュリティ方針（R1・2026-12-14）
- GitHub Pages は教材と JavaScript を一般公開する。学習履歴はブラウザ内に保存し、CS-03同期は停止を維持する。
- 報告機能のみ Cloudflare Workers / D1 / Access / Turnstile を利用する。学習画面のCSPは受付APIとTurnstileの必要なoriginに限定し、既存インラインSHA-256を維持。通常学習時にTurnstileを読み込まない。
- 受付APIは対象教材・版・入力・Origin・Turnstile・短期IPレート制限を検証し、再送の二重登録を防止する。Originは認証の代替ではない。報告用IDはHMAC変換値のみD1に保存し、IPは報告DBに保存しない。
- 管理Workerは別origin、AccessとJWT署名/issuer/audience/期限/許可subjectの検証を併用。更新はOrigin検証、prepared statements、競合検出、監査記録を利用。preview無効、未認証root/APIの302と本人一覧取得は実環境確認済み。管理者アプリ固有の認証アプリMFA（24時間）を設定し、本人の登録完了画面とログイン成功報告を確認済み。
- 秘密鍵・管理者識別子・報告原文は公開リポジトリに置かない。GitHubアカウントのMFA・branch protection、最小権限・不要トークンの失効を維持する（個別設定の確認状況は工程台帳参照）。
- 年度JSONのURL・バックアップ形式を検証する。信頼できるデータのみインポートする。
- 利用者向け通知は [プライバシー通知](privacy.html)。報告の保存期間は対応完了後1年を目安とする。非公開問い合わせ窓口・実バックアップ復元・国外処理に関する必要な確認は未完了。
- 試験は原則自動。実環境と隔離試験の証拠を区別する。正式な進捗・未確認事項は [CURRENT_STATUS](docs/CURRENT_STATUS.md) を正本とする。
