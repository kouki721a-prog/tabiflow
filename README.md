# Tabiflow

友人・カップルの国内旅行向けの、お金のアプリ（PWA）。
出発前の積立 → 旅行中の1日の目安 → 旅行後の精算を、ひとつにつなぎます。

- 公開URL: https://tabiflow.app
- 状態: 運用中（[HANDOFF.md](HANDOFF.md) の記載）
- 最初に開くファイル: [`HANDOFF.md`](HANDOFF.md) — 現在の状態と決まりごと

`tabiwari` は旧名です。コードや設定に残る `tabiwari` は実際に使っている識別子なので、変えないでください。

## フォルダの地図

画面（アプリ本体）
- [`index.html`](index.html) — 画面の骨組みとメタ情報
- [`app.css`](app.css) — 見た目
- [`app.js`](app.js) — 動き（計算ロジックもここ）
  - 配信用の `dist/` を作るとき、build が `app.css` と `app.js` を `index.html` に埋め込みます（外部ファイルが増えると初回表示が遅くなるため）
- [`sync.js`](sync.js) — 共有旅行の差分・組み立て
- [`share.js`](share.js) — 共有APIの呼び出し
- [`line.js`](line.js) — LINEログイン・バックアップの呼び出し
- [`config.js`](config.js) — 公開設定（秘密の値は入れない）
- [`sw.js`](sw.js) — Service Worker（オフライン対応）
- [`manifest.json`](manifest.json) — ホーム画面追加の設定
- [`terms.html`](terms.html) — 利用規約
- [`privacy.html`](privacy.html) — プライバシーポリシー
- [`legal.css`](legal.css) — 規約ページの見た目
- [`icons/`](icons/) — アイコンと画像、その生成スクリプト
  - [`icons/lp/`](icons/lp/) — 最初の画面に出す画面写真
  - [`icons/splash/`](icons/splash/) — iPhoneの起動画像

サーバー
- [`worker/`](worker/) — Cloudflare Worker（API）
  - [`index.js`](worker/index.js) — 入口と共有API、DBの定義
  - [`account.js`](worker/account.js) — LINEログインとバックアップ
  - [`ai.js`](worker/ai.js) — たびまる（文章・レシートの読み取り）
  - [`contact.js`](worker/contact.js) — お問い合わせ
  - [`counts.js`](worker/counts.js) — 利用状況の数え上げ
  - [`linewebhook.js`](worker/linewebhook.js) — 公式LINEのWebhook
  - [`push.js`](worker/push.js) / [`reminders.js`](worker/reminders.js) / [`settlenotify.js`](worker/settlenotify.js) — 通知
  - [`saveplan.js`](worker/saveplan.js) / [`split.js`](worker/split.js) — 積立・割り勘の計算（アプリ側と同じ）
  - [`seal.js`](worker/seal.js) / [`util.js`](worker/util.js) — 暗号化と共通処理

開発・公開
- [`package.json`](package.json) — `npm` のコマンド
- [`wrangler.jsonc`](wrangler.jsonc) — Cloudflare の設定
- [`scripts/`](scripts/) — 公開用の `dist/` を作る `build.js`
- [`test/`](test/) — テストと公開前の確認
- [`.gitignore`](.gitignore) — Git に入れないもの

文書
- [`README.md`](README.md) — このファイル
- [`HANDOFF.md`](HANDOFF.md) — 引き継ぎメモ
- [`docs/`](docs/) — 設定手順・仕様・レポート
  - [`docs/design/`](docs/design/) — 画面のスクリーンショット

## ドキュメント

- [HANDOFF.md](HANDOFF.md) — 現在の状態と決まりごと
- [docs/PUBLISH.md](docs/PUBLISH.md) — 公開手順
- [docs/DOMAIN.md](docs/DOMAIN.md) — 独自ドメインの手順（実施済み）
- [docs/SHARING.md](docs/SHARING.md) — 共有リンクの仕組み
- [docs/LINE.md](docs/LINE.md) — LINEログインとバックアップ
- [docs/NOTIFICATIONS.md](docs/NOTIFICATIONS.md) — 通知
- [docs/AI.md](docs/AI.md) — たびまるの設定
- [docs/CONTACT.md](docs/CONTACT.md) — お問い合わせ
- [docs/DESIGN.md](docs/DESIGN.md) — 画面のデザイン仕様
- [docs/STORE.md](docs/STORE.md) — 紹介用の説明文
- [docs/explore-report-2026-12-14.md](docs/explore-report-2026-12-14.md) — 改善・機能探索レポート
- [docs/overnight-report-2026-12-14.md](docs/overnight-report-2026-12-14.md) — 夜間検証レポート
- [docs/overnight-report-2026-12-17.md](docs/overnight-report-2026-12-17.md) — 夜間検証レポート
- [docs/overnight-report-2026-12-26.md](docs/overnight-report-2026-12-26.md) — 初回表示の測定と確認
- [docs/overnight-report-2026-12-27.md](docs/overnight-report-2026-12-27.md) — 確認の記録
- [docs/handoff-archive.md](docs/handoff-archive.md) — 過去の引き継ぎ全文

## 概要

友人・カップルで行く国内旅行の、お金の不安をなくすアプリ（PWA）。**出発前の積立 → 旅行中の1日の目安 → 旅行後の通知つき精算**を、ひとつにつなぎます（割り勘は、精算の中の機能）。仕様と方針は [HANDOFF.md](HANDOFF.md)、ストア用の説明文は [docs/STORE.md](docs/STORE.md)。

## できること
- 素のHTML/CSS/JS（フレームワークなし）。データは、端末の `localStorage`。ログインなしで、旅行・支出・精算・積立・CSV書き出しが使える。
- `manifest.json` + `sw.js` で、ホーム画面に追加、オフライン動作。
- 共有（リンク方式）：アカウントなしで、リンクを知っている人どうしが、同じ旅行を記録。Cloudflare Worker + D1。[docs/SHARING.md](docs/SHARING.md)
- LINEログインとバックアップ：旅行を暗号化してサーバーに控え、別の端末で戻す。[docs/LINE.md](docs/LINE.md)
- 通知（LINEログイン + 端末ごとにオン）：旅行の前日の夜、旅行中の記録のし忘れ、旅行の翌朝の精算。[docs/NOTIFICATIONS.md](docs/NOTIFICATIONS.md)
- 利用規約・プライバシーポリシー（ひな形。不特定多数への公開や有料化の前に、専門家の確認が必要）。

公開手順：[docs/PUBLISH.md](docs/PUBLISH.md)（`main` にマージすると、Cloudflare が自動でビルドして公開する）。

## 開発
```
npm start            # http://localhost:8080 （Service Workerはhttp(s)でのみ動く）
npm test             # 計算ロジック・同期差分・リンク解析・通知の暗号化
npm run test:share   # 共有（ローカルWorker + D1 でAPIと複数人の通し）
npm run test:account # LINEログインとバックアップ（疑似LINE + ローカルWorker + D1）
npm run test:notify  # 通知（暗号化・購読・毎時の判定・配信を、疑似の配信サービスで通し）
node test/launch-check.js   # 公開前の確認
node icons/make.js   # icons/icon.svg からPNGアイコンを再生成（playwright必要）
```
`sw.js` の `VERSION` は、ビルド（`scripts/build.js`）がキャッシュ対象ファイルの内容から自動で付ける。手で上げる必要はない。
