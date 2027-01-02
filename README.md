<div align="center">
  <img src="./images/icon.png" alt="Magnet Icon" width="128" height="128" />
  <h1 id="magnet">Magnet</h1>
  <p>
    <strong>Helping you bridge Mac and Android seamlessly.</strong><br>
    A local-first macOS companion app that connects notifications, media controls, remote screen control, and file management between Mac and Android.
  </p>
  <p>
    <strong>English</strong> | <a href="#japanese">日本語</a>
  </p>
</div>

<p align="center">
  <img src="./images/hero-screenshot.png" alt="Magnet Main Screen" width="800" />
</p>

## Key Features

### Notifications, Media Controls & Quick Settings
<p align="center">
  <img src="./images/feature-notifications.png" alt="Notifications and Media" width="700" />
</p>

- View, dismiss, act on, and reply directly to Android notifications and chat messages from your Mac (forwarding to macOS Notification Center is also supported).
- Control media playback (album artwork, play/pause, skip, seek) from both the Mac window and the menu bar.
- Toggle Bluetooth, adjust volume, and use **Ring Device** from the Quick Settings panel.

> *Note: **Ring Device** is intended strictly for locating a misplaced device. Please do not use it for any other purpose.*

### Remote Screen Control & Lock Screen Unlock
<p align="center">
  <img src="./images/feature-mirroring.png" alt="Remote Screen Control" width="700" />
</p>

- Low-latency H.264 screen mirroring powered by `scrcpy-server` (up to 120fps, resolution/bitrate controls, orientation sync, volume controls, screenshots, and clipboard sync).
- **Proximity Protection (Accidental Touch Guard)**: Automatically turns off the physical display and disables touch input while mirroring if the phone is in a pocket or face-down.
- **Lock Screen Unlock**: Supports PIN, password, and pattern unlock. The phone's physical display is temporarily turned off during input to prevent shoulder surfing.
- **Auto-Disconnect**: Automatically stops mirroring after 60 seconds when you leave the Screen Control tab or switch to another app to save battery.

### File Browser
<p align="center">
  <img src="./images/feature-files.png" alt="File Browser" width="700" />
</p>

- Browse Android storage by category (`Download`, Photos, Videos, Documents) or navigate any folder directly.
- Fast disk-cached thumbnails, **Quick Look** preview (`Space`), right-click copy, and file upload/download from your Mac.

---

## System Requirements

| Item | Requirement |
|---|---|
| **Mac Chip** | Apple Silicon (M1 or later) |
| **macOS** | macOS 26.0 or later (tested on macOS 26.2+) |
| **Android** | Android 11 (API 30) or later (tested on stock Android devices: Pixel 6 and Pixel 11) |
| **Network** | Same Wi-Fi network<br><sub>*Bluetooth is used to rediscover paired endpoints across routers or Wi-Fi changes.</sub> |
| **External Tools** | **None**<br><sub>*`adb`, `scrcpy-server`, and the Android APK are bundled inside `Magnet.app` and installed automatically.</sub> |

> Support for additional platforms such as Windows is planned for the future.

---

## Installation & Initial Setup

1. Download the latest disk image (`magnet-x.x.x-macos-b*.dmg`) from the [Releases](../../releases) page, copy `Magnet.app` to `Applications`, and launch it.
2. Review the required settings and permissions on first launch, then connect your Mac and Android device with a **USB cable**.
3. Follow the on-screen guide on your Mac to enable **Developer Options → USB Debugging** on Android.
4. Magnet automatically installs the Android companion app, configures permissions, and completes encrypted pairing over USB.
5. Enable **Wireless Debugging** as guided to finish setup. Afterward, you can unplug the USB cable and use Magnet wirelessly.

> If you already have the Android APK installed, you can also pair via QR code.

---

## Limitations & Troubleshooting

- **macOS shows "cannot be opened because the developer cannot be verified"**
  Distributed binaries are not yet Apple-notarized. On first launch, go to *System Settings → Privacy & Security* and click *Open Anyway*.
- **Pattern lock screen unlock**
  Verified on stock lock screens such as Pixel / AOSP. Custom OEM lock screens or biometric-only configurations may not be supported. Due to timing, a valid pattern may occasionally fail—please retry if this occurs.
- **Wireless screen control cannot connect**
  Ensure *Developer Options → Wireless Debugging* is turned on and both devices are on the same network. Public or corporate Wi-Fi networks with AP isolation (client-to-client blocking) may restrict connections.
- **Notification sync stops on Android**
  Battery optimization on Android may interrupt background connections. We recommend setting Magnet's battery usage to *Unrestricted* in *App Info → Battery*.
- **Updating the Android app**
  When connected to your Mac, you can update the Android app directly from the *Updates* tab on macOS (without triggering Android's 24-hour waiting period). To update standalone on Android, you may optionally enable install permission in advance.

---

## Privacy Policy

Magnet is designed with privacy as its top priority.

- **No personal information, notifications, files, screen video, or usage logs are ever sent to or collected by external servers.**
- All communication between Mac and Android stays strictly within your local network, encrypted with TLS 1.3 (certificate pinning) and AES-256-GCM.
- Only the in-app update checker (once per day or on manual check) accesses `update.nikary.com` to fetch release metadata (no device or personal data is sent).

For details, please see the [nikkun Portfolio Privacy Policy](https://nikary.com/Policy).

## License & Distribution

Currently, this software is distributed as pre-built binaries (`.dmg` / `.apk`) only (open-sourcing is under consideration for the future).

- **All Rights Reserved** (Magnet application)
- Free for personal use.
- Unauthorized redistribution, modification, or reverse engineering is prohibited.
- Bundled third-party open-source components (`adb`, `scrcpy-server`, Google Fonts, etc.) remain subject to their respective licenses. See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) or *Settings → Open Source Licenses* in the app.

---

<h2 id="japanese">日本語</h2>

<div align="center">
  <p>
    <strong>Mac と Android の連携強化をお手伝いします</strong><br>
    通知・メディア操作・遠隔画面操作・ファイル管理を、ローカル完結でシームレスにつなぐ macOS 向けコンパニオンアプリです。
  </p>
  <p>
    <a href="#magnet">English</a> | <strong>日本語</strong>
  </p>
</div>

### 主な機能

#### 通知・メディア操作・クイック設定
<p align="center">
  <img src="./images/feature-notifications.png" alt="Notifications and Media" width="700" />
</p>

- Android に届いた通知の確認・消去・アクション実行、チャットアプリへの直接返信が可能です（macOS 通知センターへの転送も可能）。
- 再生中メディアのアートワーク表示・再生／一時停止・前後スキップ・シーク操作を Mac ウィンドウおよびメニューバーから実行可能です。
- クイック設定パネルから、Bluetooth の切り替え・音量調整・**端末を鳴らす** を操作できます。

> ※**端末を鳴らす**は、紛失時にデバイスを捜索する目的での使用を想定した機能です。目的外の使用はお控えください。

#### 遠隔画面操作 & ロック画面解除
<p align="center">
  <img src="./images/feature-mirroring.png" alt="Remote Screen Control" width="700" />
</p>

- `scrcpy-server` による低遅延 H.264 画面ミラーリング（最大 120fps・解像度／ビットレート設定・縦横回転同期・音量操作・スクリーンショット・クリップボード送信）が可能です。
- **近接保護（誤タップ防止）**: ミラーリング中にポケットに入っている際や画面を伏せている際に、実機の画面を自動で消灯・タッチ無効化し、誤タップを防止します。
- **ロック画面解除**: PIN・パスワード・パターン入力によるロック解除に対応しています。解除操作中はディスプレイが一時消灯され、周囲からの盗み見を防止します。
- **自動切断**: 画面操作タブから離れるか別アプリへ切り替えて 60 秒が経過すると、バッテリー消費を抑えるため自動でミラーリングを切断します。

#### ファイルブラウザ
<p align="center">
  <img src="./images/feature-files.png" alt="File Browser" width="700" />
</p>

- Android 内の `Download`・写真・動画・ドキュメントなどのカテゴリ別閲覧や、任意のフォルダ探索が可能です。
- ディスクキャッシュによる高速サムネイル表示、スペースキーでの **Quick Look プレビュー**、右クリックからのコピー、Mac からのアップロード／ダウンロードに対応しています。

---

### 動作環境

| 項目 | 要件 |
|---|---|
| **Mac チップ** | Apple Silicon（M1 以降） |
| **macOS** | macOS 26.0 以上（macOS 26.2 以降で動作確認済み） |
| **Android** | Android 11（API 30）以上（Pixel 6 および Pixel 11 などのピュア Android 端末で動作確認済み） |
| **ネットワーク** | 同一 Wi-Fi 環境<br><sub>※別ルーター環境・Wi-Fi 移動時の接続先再検出には Bluetooth を使用しています。</sub> |
| **外部ツール** | **不要**<br><sub>※`adb`・`scrcpy-server`・Android 版 APK は `Magnet.app` 内に同梱されており、セットアップ時に自動で導入されます。</sub> |

> 将来的に Windows などの他プラットフォーム展開も検討しています。

---

### インストールと初期セットアップ

1. [Releases](../../releases) ページから最新のディスクイメージ（`magnet-x.x.x-macos-b*.dmg`）をダウンロードし、`Magnet.app` を `アプリケーション` フォルダへコピーして起動します。
2. 初回起動時に必要な設定・権限の目的を確認したあと、Mac と Android を **USB ケーブルで接続** します。
3. Mac 側のガイドに沿って、Android で **開発者向けオプション → USB デバッグ** を有効にします。
4. USB 経由で **Android 版 Magnet のインストール・必要権限の設定・暗号化ペアリング** が自動で進みます。
5. 最後に案内どおり **ワイヤレスデバッグ** を有効にするとセットアップ完了です。以降は USB ケーブルを外してワイヤレスで利用できます。

> すでに Android 側へ APK を導入済みの場合は、QR コード読み取りによるペアリングルートも利用できます。

---

### 制約事項・トラブルシューティング

- **macOS で「開発元を確認できないため開けません」と表示される場合**
  現在、配布バイナリは Apple 公証（Notarization）未取得です。初回起動時は、「システム設定 → プライバシーとセキュリティ」から「このまま開く」を選択してください。
- **ロック画面のパターン解除について**
  Pixel / AOSP 系などの標準的なロック画面で動作確認していますが、メーカー独自のロック画面や生体認証のみを要求する設定では動作しない場合があります。また、仕様上正しいパターンでもタイミングにより解除に失敗することがあるため、その際は再試行してください。
- **ワイヤレス画面操作が接続できない場合**
  Android の「開発者向けオプション → ワイヤレスデバッグ」が ON になっていること、および Mac と Android が同じネットワーク上にあることを確認してください。公衆 Wi-Fi や一部の社内 Wi-Fi（AP アイソレーション／クライアント間通信遮断が有効な環境）では端末間通信が制限される場合があります。
- **Android 側の通知同期が止まった場合**
  省電力設定で Android 版 Magnet のバックグラウンド制限が有効になっていると接続が切断されやすくなります。「アプリ情報 → バッテリー」で制限なしに設定することをおすすめします。
- **Android アプリのアップデートについて**
  Mac と接続している場合は、Mac 版 Magnet の「アップデート」画面から Android 版をそのまま直接更新できます（Android の 24 時間待機制限の影響を受けません）。Android 単体で更新する場合は、任意の事前設定としてアプリ内アップデート許可を行ってください。

---

### プライバシーポリシー

Magnet はプライバシーを最重視して設計されています。

- **個人情報・通知内容・ファイル・画面映像・操作ログ等を外部サーバーへ送信・収集することは一切ありません。**
- Mac と Android 間の通信はすべてローカル環境内で完結し、TLS 1.3（証明書ピンニング）および AES-256-GCM により暗号化されます。
- アプリ内アップデート確認機能（1 日 1 回または手動確認時）のみ、最新リリース情報の取得のために `update.nikary.com` へアクセスします（端末情報や個人データは送信しません）。

詳しくは [nikkun Portfolio プライバシーポリシー](https://nikary.com/Policy) をご覧ください。

### ライセンス・配布形態について

現在、本ソフトウェアはビルド済みバイナリ（`.dmg` / `.apk`）のみを配布しています（将来的な OSS 化は検討中です）。

- **All Rights Reserved**（Magnet 本体）
- 個人利用を目的とした無料利用が可能です。
- 許可のない再配布・改変・リバースエンジニアリングは禁止します。
- 同梱するサードパーティ製オープンソースコンポーネント（`adb`, `scrcpy-server`, Google Fonts 等）は、それぞれの元のライセンスに従います。詳細は [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) およびアプリ内「設定 → オープンソースライセンス」をご覧ください。
