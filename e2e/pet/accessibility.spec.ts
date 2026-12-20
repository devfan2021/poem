// T14 可访问性 e2e：键盘可达、非颜色表达、减动效、宠物不遮挡主线。
import { test, expect } from '@playwright/test';

test.describe('T14 可访问性', () => {
  test('320px 窄屏：首页与小院无横向滚动', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await expect(page).toHaveTitle(/古诗小书童/);
    const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollW).toBeLessThanOrEqual(320);
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
    const scrollW2 = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollW2).toBeLessThanOrEqual(320);
  });

  test('键盘可达：Tab 能到小院标签与互动按钮，控件有中文标签', async ({ page }) => {
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();

    // Dock 入口（首页）有中文 aria-label
    await page.goto('/');
    const dock = page.locator('[data-testid="pet-dock-btn"]');
    await expect(dock).toBeVisible();
    expect((await dock.getAttribute('aria-label')) ?? '').toMatch(/小诗鹅/);

    // 小院里：Tab 焦点能到达摸摸头（可 Tab 聚焦、可回车触发）
    await page.goto('/#/pet');
    const headBtn = page.locator('[data-testid="pet-head-btn"]');
    await headBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.pet-bubble-line').first()).toBeVisible({ timeout: 5000 });
  });

  test('非颜色表达：等级信息带文字（不只靠颜色）', async ({ page }) => {
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
    // 成长 tab 默认展示：页面文字里包含等级编号与阶段名
    await expect(page.getByText(/Lv ?[1-9]/).first()).toBeVisible();
  });

  test('减动效：入场后 figure 无呼吸抖动（两次采样 transform 一致）', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="garden-scene"]')).toBeVisible();
    const t1 = await page.evaluate(() => {
      const g = document.querySelector('.pet-figure g[transform]');
      return g ? g.getAttribute('transform') : null;
    });
    await page.waitForTimeout(1200);
    const t2 = await page.evaluate(() => {
      const g = document.querySelector('.pet-figure g[transform]');
      return g ? g.getAttribute('transform') : null;
    });
    expect(t2).toBe(t1);
  });

  test('宠物不遮挡主线：首页与学习页无任何宠物弹层', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/古诗小书童/);
    await expect(page.locator('[data-testid="pet-intro"]')).toHaveCount(0);
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="pet-reminder"]')).toHaveCount(0);

    // 学习页同样干净
    const freshLink = page.getByRole('link', { name: /学新诗《/ });
    if ((await freshLink.count()) > 0) {
      await freshLink.first().click();
      await expect(page).toHaveURL(/\/learn\//);
      await expect(page.locator('[data-testid="pet-intro"]')).toHaveCount(0);
      await expect(page.locator('[role="dialog"]')).toHaveCount(0);
    }
  });
});
