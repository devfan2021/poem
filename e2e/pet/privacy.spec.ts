// T14 隐私：宠物交互全程零第三方请求（纯本机，无任何上报）。
import { test, expect, type Page, type Request } from '@playwright/test';

function trackExternal(page: Page) {
  const external: string[] = [];
  page.on('request', (req: Request) => {
    const url = new URL(req.url());
    if (url.protocol.startsWith('http') && !url.hostname.startsWith('localhost') && url.hostname !== '127.0.0.1') {
      external.push(req.url());
    }
  });
  return external;
}

test('小院全部互动零第三方请求', async ({ page }) => {
  const external = trackExternal(page);

  await page.goto('/#/pet');
  await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();

  // 摸头 ×3（触发对话气泡）
  const head = page.locator('[data-testid="pet-head-btn"]');
  await head.click();
  await page.waitForTimeout(800);
  await head.click();
  await page.waitForTimeout(800);
  await head.click();
  await page.waitForTimeout(1500);

  // 切 tab（小院 → 装扮 → 成长）
  await page.locator('[data-testid="tab-decor"]').click();
  await page.waitForTimeout(500);
  await page.locator('[data-testid="tab-growth"]').click();

  // 首页 Dock 认识浮层（可选流程）也全程本机
  await page.goto('/');
  await expect(page.locator('[data-testid="pet-dock-btn"]')).toBeVisible();
  await page.locator('[data-testid="pet-dock-btn"]').click();
  await expect(page.locator('[data-testid="pet-intro"]')).toBeVisible();
  await page.locator('[data-testid="pet-intro-dismiss"]').click();

  // 家长页（提醒设置 + 备份导出，纯本机）
  await page.goto('/#/parent');
  await page.waitForTimeout(600);

  expect(external).toEqual([]);
});
