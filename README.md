# Flowchart Simulator (TypeScript + React Flow)

TypeScriptで記述した実行ロジック（ステートマシン）と、React Flowによるリッチなインタフェースを組み合わせた、視覚的なフローチャートシミュレーターです。
<img width="1664" height="1041" alt="スクリーンショット 2026-06-01 121346" src="https://github.com/user-attachments/assets/6ee6fb11-d501-4c95-b305-a4819ab7eb1c" />

## 🚀 デモ・特徴
- **ステップ実行機能**: 処理を1つのノード（ステップ）ごとに手動で進め、データの変化を追うことができます。
- **自動実行機能**: 指定したインターバルでフローを自動巡回します。
- **条件分岐のアニメーション**: 判定結果（True/False）に応じて、次に進むルートの線（エッジ）が動的にアニメーションハイライトされます。
- **データ（Context）のリアルタイム可視化**: ループ処理によって内部の変数（カウント数）が変化していく様子をリアルタイムに確認できます。

## 🛠️ 技術スタック
- **Language**: TypeScript 5.x (Strict Mode / `verbatimModuleSyntax` 対応)
- **Frontend**: React 18.x
- **Flow Engine**: 自作ステートマシンロジック
- **UI/Diagram**: `@xyflow/react` (React Flow)
- **Build Tool**: Vite

## 📦 ディレクトリ構造
```text
src/
├── App.tsx             # メインUIコンポーネント (React Flowの描画・制御)
├── main.tsx            # エントリーポイント
└── vite-env.d.ts
💻 ローカルでの起動方法
リポジトリをクローンし、依存関係をインストールして開発サーバーを起動します。

Bash
# クローン
git clone [https://github.com/あなたのユーザー名/flowchart-sim.git](https://github.com/あなたのユーザー名/flowchart-sim.git)

# フォルダへ移動
cd flowchart-sim

# パッケージのインストール
npm install

# 開発サーバー起動
npm run dev
起動後、ブラウザで http://localhost:5173 にアクセスしてください。

📝 今後の拡張予定（Todo）
[ ] 画面上でノードを動的に追加・編集できるエディタ機能

[ ] JSON形式でのフローデータのインポート/エクスポート

[ ] より複雑な並行処理（Fork / Join）への対応

📄 ライセンス
MIT License
