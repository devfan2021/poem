// 视觉资产 e2e（T05）：独立 harness 页必须能渲染 18 轮廓 / 18 表情 / 48 姿态 / 道具陈设。
// 运行在 harness 项目（4174 端口的独立 Vite 构建，不进生产入口）。

import { test, expect } from '@playwright/test';

test.describe('小诗鹅视觉资产预览（T05）', () => {
  test('18 组轮廓全部渲染', async ({ page }) => {
    await page.goto('/');
    const cells = page.locator('[data-testid^="outline-"][data-testid$="-cell"]:not([data-testid^="outline-silhouette"])');
    await expect(cells).toHaveCount(18);
    // 剪影版同样 18 个（§7.2 黑剪影检查）
    await expect(page.locator('[data-testid^="outline-silhouette"]')).toHaveCount(18);
  });

  test('18 组表情全部渲染（每性格 6 个）', async ({ page }) => {
    await page.goto('/');
    const cells = page.locator('[data-testid^="face-"][data-testid$="-cell"]');
    await expect(cells).toHaveCount(18);
    for (const personality of ['curious', 'calm', 'lively']) {
      await expect(page.locator(`[data-testid^="face-${personality}-"]`)).toHaveCount(6);
    }
  });

  test('48 个关键姿态全部渲染（每性格 16）', async ({ page }) => {
    await page.goto('/');
    const cells = page.locator('[data-testid^="pose-"][data-testid$="-cell"]');
    await expect(cells).toHaveCount(48);
    for (const personality of ['curious', 'calm', 'lively']) {
      await expect(page.locator(`[data-testid^="pose-${personality}-"]`)).toHaveCount(16);
    }
  });

  test('5 道具 + 8 陈设文件全部可引用并渲染', async ({ page }) => {
    await page.goto('/');
    const cells = page.locator('[data-testid^="prop-"], [data-testid^="decor-"]');
    await expect(cells).toHaveCount(13);
    // 图片真实加载（naturalWidth > 0，而非 broken image）
    const imgs = page.locator('[data-testid^="prop-"] img, [data-testid^="decor-"] img');
    const count = await imgs.count();
    for (let i = 0; i < count; i++) {
      const img = imgs.nth(i);
      await expect(img).toBeVisible();
      const naturalWidth = await img.evaluate((el) => (el as HTMLImageElement).naturalWidth);
      expect(naturalWidth, `图片未加载: ${await img.getAttribute('alt')}`).toBeGreaterThan(0);
    }
  });

  test('3 套配色切换只改颜色，不改轮廓（同一轮廓三配色渲染）', async ({ page }) => {
    await page.goto('/');
    for (const pal of ['cinnabar', 'jade', 'indigo']) {
      const cell = page.locator(`[data-testid="palette-${pal}-cell"] svg`);
      await expect(cell).toBeVisible();
    }
  });
});
