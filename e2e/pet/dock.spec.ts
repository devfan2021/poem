// T07 Dock e2e：安静静置 / 无强制弹层 / 首次可选认识流程 / 认识后进小院 / 30s 呼吸光。
import { test, expect } from '@playwright/test';

test.describe('T07 首页安静入口', () => {
  test('加载后无强制弹层；静置 30s 仅一次呼吸光', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-testid="pet-dock"]')).toBeVisible();
    // 3.5s 内：无介绍浮层、无气泡、无对话框
    await page.waitForTimeout(3500);
    await expect(page.locator('[data-testid="pet-intro"]')).toHaveCount(0);
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);

    // 静置到 30s 后：出现一次呼吸光（bloom 中点→结束，~0.5s 窗口，轮询捕获）
    await page.waitForTimeout(27_000);
    await expect
      .poll(() => page.locator('.pet-glow-bloom').count(), { timeout: 6_000 })
      .toBeGreaterThan(0);
    // 光结束后回稳定（元素卸载）
    await expect(page.locator('.pet-glow-bloom')).toHaveCount(0, { timeout: 4_000 });
  });

  test('首次点击 → 可选认识浮层；「知道了」后不再出现；再点进小院', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-testid="pet-dock-btn"]').click();
    const intro = page.locator('[data-testid="pet-intro"]');
    await expect(intro).toBeVisible();
    // 可一键跳过（非强制）
    await page.locator('[data-testid="pet-intro-dismiss"]').click();
    await expect(intro).toHaveCount(0);
    await page.waitForTimeout(500); // 等 petIntroDismissed 落库，避免 reload 打断 put

    // 刷新：无强制弹层；等设置行加载完再点
    await page.reload();
    await expect(page.locator('[data-testid="pet-intro"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="pet-dock"]')).toBeVisible();
    await expect(page.locator('[data-testid="pet-dock"]')).toHaveAttribute('data-ready', 'true');

    // 认识后点击 → 进小院
    await page.locator('[data-testid="pet-dock-btn"]').click();
    await expect(page).toHaveURL(/#\/pet/);
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
  });

  test('「去小院看看」直接进小院', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-testid="pet-dock-btn"]').click();
    await page.locator('[data-testid="pet-intro-start"]').click();
    await expect(page).toHaveURL(/#\/pet/);
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
  });
});
