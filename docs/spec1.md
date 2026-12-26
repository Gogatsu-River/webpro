# 開発者向け仕様書：マジカルミライテーマ曲早見システム

## 1. データ構造
開催年データは次の形式で保持する．

| 属性 | 型 | 内容 |
|---|---|---|
| year | Number | 開催年 |
| themeSong | Object / null | テーマソング |
| grandPrix | Object / null | グランプリ曲 |
| setlist | Array | セトリに入った曲 |
| note | String | 補足 |

曲オブジェクトは `{ "title": "曲名", "youtubeUrl": "YouTube URL" }` とする．

## 2. ページ遷移
- `#/`：トップ画面
- `#/magical`：2013～2027年の一覧
- `#/magical/:year`：選択した年の楽曲情報
- 年一覧から年をクリックすると詳細画面へ遷移する．
- 曲名はYouTube URLが設定されている場合に外部リンクとなる．
- 詳細画面には「一つ前に戻る」「トップに戻る」を配置する．

## 3. REST API

| HTTPメソッド | リソース名 | 機能 |
|---|---|---|
| GET | `/api/magical-mirai` | 年一覧 |
| GET | `/api/magical-mirai/:year` | 年の詳細 |
| POST | `/api/magical-mirai` | 年データ追加 |
| PUT | `/api/magical-mirai/:year` | 楽曲情報変更 |
| DELETE | `/api/magical-mirai/:year` | 年データ削除 |

## 4. 画面表示
一覧APIの結果から年を表示する．詳細APIの結果からテーマソング，グランプリ曲，セトリを表示する．未登録の曲は「未登録」と表示する．

## 5. 技術
ExpressでHTTPリクエストを受け付け，ブラウザ側JavaScriptの`fetch`でAPIを呼び出す．画面遷移はハッシュ（URL末尾の`#`以降）を利用する．ハッシュを利用する理由は，追加のフロントエンドフレームワークを使わずに画面を切り替えるためである．
