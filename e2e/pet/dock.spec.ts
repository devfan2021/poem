// T07 Dock e2e：安静静置 / 无强制弹层 / 首次可选认识流程 / 陪伴卡片 / 认识后进小院。
import { test, expect } from '@playwright/test';

test.describe('T07 首页安静入口', () => {
  test('加载后无强制弹层；静置 30s 仍无自动表演', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-testid="pet-dock"]')).toBeVisible();
    // 3.5s 内：无介绍浮层、无气泡、无对话框
    await page.waitForTimeout(3500);
    await expect(page.locator('[data-testid="pet-intro"]')).toHaveCount(0);
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);

    // 静置满 30s：不自动发光、不自动说话、不弹层（§6.1 取消随机表演）
    await page.waitForTimeout(27_000);
    await expect(page.locator('.pet-glow-bloom')).toHaveCount(0);
    await expect(page.locator('[data-testid="pet-intro"]')).toHaveCount(0);
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  });

  test('首次点击 → 可选认识浮层；跳过后再点开陪伴卡片', async ({ page }) => {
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

    // 认识后点击 → 轻量陪伴卡片（§6.3），不直接跳页
    await page.locator('[data-testid="pet-dock-btn"]').click();
    const card = page.locator('[data-testid="pet-card"]');
    await expect(card).toBeVisible();
    await expect(page.locator('[data-testid="pet-card-next"]')).not.toBeEmpty();
    await page.locator('[data-testid="dock-garden-btn"]').click();
    await expect(page).toHaveURL(/#\/pet/);
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
  });

  test('「就这样认识吧」直接进小院', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-testid="pet-dock-btn"]').click();
    await page.locator('[data-testid="pet-intro-start"]').click();
    await expect(page).toHaveURL(/#\/pet/);
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
  });

  test('认识流程可改名字与性格，跳过也保存并持久化', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-testid="pet-dock-btn"]').click();
    await page.locator('[data-testid="pet-intro-name"]').fill('阿墨');
    await page.locator('[data-testid="intro-personality-lively"]').click();
    await page.locator('[data-testid="pet-intro-dismiss"]').click();
    await page.waitForTimeout(500);
    await page.reload();
    await page.locator('[data-testid="pet-dock-btn"]').click();
    await expect(page.locator('[data-testid="pet-card"]')).toContainText('阿墨');
  });
});
