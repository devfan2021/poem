import { test, expect } from '@playwright/test';

test('首页可加载，宠物入口与主要内容可见', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('古诗小书童');
  await expect(page.locator('[data-testid="pet-dock"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: '今日古诗' })).toBeVisible();
});
