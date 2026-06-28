import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // GitHub Pagesで公開する場合、リポジトリ名に合わせて変更してください。
  // 例: https://ユーザー名.github.io/oekakibattle/ なら base: "/oekakibattle/"
  base: "/oekakibattle/",
});
