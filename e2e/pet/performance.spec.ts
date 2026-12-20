// T14 性能：宠物动效单循环、离园后无残留 rAF、首页无图片请求。
import { test, expect, type Page } from '@playwright/test';

/** 在页面加载前注入 rAF 存活计数（跟踪当前存活的 requestAnimationFrame 回调） */
async function trackRaf(page: Page) {
  await page.addInitScript(() => {
    const origRAF = window.requestAnimationFrame.bind(window);
    const origCAF = window.cancelAnimationFrame.bind(window);
    const live = new Map<number, FrameRequestCallback>();
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      const id = origRAF((t) => {
        live.delete(id);
        cb(t);
      });
      live.set(id, cb);
      return id;
    };
    window.cancelAnimationFrame = (id: number) => {
      live.delete(id);
      origCAF(id);
    };
    (window as unknown as { __liveRAF: () => number }).__liveRAF = () => live.size;
  });
  return (page: Page) => page.evaluate(() => (window as unknown as { __liveRAF: () => number }).__liveRAF());
}

test.describe('T14 性能', () => {
  test('小院动效运行中；离开小院后 rAF 循环停止（无残留计时器）', async ({ page }) => {
    const live = await trackRaf(page);

    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
    await page.waitForTimeout(1200); // 让动效循环跑起来
    expect(await live(page)).toBeGreaterThanOrEqual(1);

    await page.goto('/');
    await expect(page).toHaveTitle(/古诗小书童/);
    await page.waitForTimeout(1500);
    expect(await live(page)).toBe(0);

    // 再进一次小院仍正常（循环可重建，不泄漏）
    await page.goto('/#/pet');
    await page.waitForTimeout(800);
    expect(await live(page)).toBeGreaterThanOrEqual(1);
  });

  test('首页宠物 Dock 为内联 SVG：无任何 SVG/图片请求', async ({ page }) => {
    const imgRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (req.resourceType() === 'img' || url.includes('assets/pet')) {
        imgRequests.push(url);
      }
    });
    await page.goto('/');
    await expect(page.locator('[data-testid="pet-dock-btn"]')).toBeVisible();
    await page.waitForTimeout(1000);
    expect(imgRequests).toEqual([]);
  });
});
