# BatteryGIF

An animated GIF on the battery icon of the iPhone status bar. A script tweak for [jinsb](https://github.com/34306/jinsb).

iPhone のステータスバーのバッテリーアイコンの上で GIF を再生する、[jinsb](https://github.com/34306/jinsb) 用の tweak です。Dynamic Island が広がってアイコンが動いても、一緒に動きます。

## 入れ方

1. jinsb の Sources で `https://repo.rin.pink/jinsb` を追加し、BatteryGIF をインストールします。
2. jinsb を開き直して Inject します。

## 設定

| GIF | 使い方 |
|---|---|
| Squircle 1 | 用意された GIF を表示します |
| Web address | 画像の URL を入力します (`https` のみ、30 MB まで) |
| My file | 「Choose」から写真またはファイルの画像を選びます。GIF は動き、PNG・JPEG・HEIC などはそのまま表示します。ボタンではなく入力欄が出る jinsb では、「ファイル」アプリで jinsb のフォルダに画像を入れ、名前を入力します (空欄なら最初の GIF) |

位置は `Move sideways` と `Move up or down` で調整できます。

## 配布用フォルダの作り方

jinsb の `tools/make_source.py` を使います。出力された `public` を Web サーバーに置き、一覧の GIF を `public/gifs/` に入れます。

```bash
python3 /path/to/jinsb/tools/make_source.py . -o public
```

一覧の GIF の URL は `tweaks/BatteryGIF/tweak.js` の `LIST` にあります。

## ライセンス

[AGPL-3.0](LICENSE) です。[Terminus](https://github.com/Revealer-team/Terminus) (GPL-3.0) を元にしています。詳しくは [NOTICE.md](NOTICE.md) を見てください。
