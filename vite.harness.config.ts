// Vite 测试 harness 配置（T05）：独立构建 tests/pet/preview 资产预览页。
// 不进 App 路由、不进生产入口（§12.4 / T06 约束）；仅本地与 CI 的 e2e 视觉比对使用。
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./tests/pet/preview', import.meta.url));

export default defineConfig({
  root,
  plugins: [react()],
  server: { port: 4174, strictPort: true },
  preview: { port: 4174, strictPort: true },
  build: { outDir: '../../../dist-harness', emptyOutDir: true },
});
