// T06 动作状态机浏览器验证：摸头 / 连点 / 减动效 / 页面隐藏 / 进化转场。
import { test, expect } from '@playwright/test';

/** 全身姿态签名：头 + 左翅 + 右翅 + 身体组 的 transform 拼接 */
async function figureTransforms(cell: import('@playwright/test').Locator): Promise<string> {
  return Promise.all([
    cell.locator('svg .pf-head').getAttribute('transform'),
    cell.locator('svg .pf-wing-l').getAttribute('transform'),
    cell.locator('svg .pf-wing-r').getAttribute('transform'),
    cell.locator('svg > g').first().getAttribute('transform'),
  ]).then((ts) => ts.join('|'));
}


test.describe('T06 动作状态机（浏览器）', () => {
  test('摸头：姿态变化 → 播完回基准', async ({ page }) => {
    await page.goto('/');
    const demo = page.locator('[data-testid="motion-demo"]');
    const before = await figureTransforms(demo);

    await demo.locator('[data-testid="play-headpat"]').click();
    await expect(demo.locator('[data-testid="motion-kind"]')).not.toHaveText('idle');
    await page.waitForTimeout(250);
    expect(await figureTransforms(demo), '播放中途姿态应变化').not.toBe(before);

    await expect(demo.locator('[data-testid="motion-kind"]')).toHaveText('idle', { timeout: 8000 });
    expect(await figureTransforms(demo), '播完应回基准姿态').toBe(before);
  });

  test('快速连点：相同动作重触发、不排队、最终回 idle', async ({ page }) => {
    await page.goto('/');
    const demo = page.locator('[data-testid="motion-demo"]');
    const btn = demo.locator('[data-testid="play-headpat"]');
    const kind = demo.locator('[data-testid="motion-kind"]');

    await btn.click();
    await page.waitForTimeout(120);
    await btn.click(); // 重触发
    await btn.click(); // 再重触发
    await expect(kind).toHaveText('headpat'); // 仍在播放（最后一次触发未满时长）
    await expect(kind).toHaveText('idle', { timeout: 8000 }); // 无排队残留
  });

  test('系统减动效：无呼吸振荡；动作直接切帧后回 idle', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const demo = page.locator('[data-testid="motion-demo"]');
    const t0 = await figureTransforms(demo);
    await page.waitForTimeout(2200);
    expect(await figureTransforms(demo), '减动效下不应有呼吸振荡').toBe(t0);

    await demo.locator('[data-testid="play-headpat"]').click();
    await page.waitForTimeout(120);
    expect(await figureTransforms(demo), '减动效应直接切到末帧').not.toBe(t0);
    await expect(demo.locator('[data-testid="motion-kind"]')).toHaveText('idle', { timeout: 3000 });
    expect(await figureTransforms(demo)).toBe(t0);
  });

  test('页面隐藏：立即稳定 idle；回前台不补播', async ({ page }) => {
    await page.goto('/');
    const demo = page.locator('[data-testid="motion-demo"]');
    const kind = demo.locator('[data-testid="motion-kind"]');
    const t0 = await figureTransforms(demo);

    await demo.locator('[data-testid="play-sig2"]').click();
    await page.waitForTimeout(200);
    expect(await figureTransforms(demo)).not.toBe(t0);

    // 模拟切后台
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(kind).toHaveText('idle', { timeout: 2000 });
    expect(await figureTransforms(demo), '隐藏应立即回到基准').toBe(t0);

    // 回前台：不补播，保持 idle
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(1500);
    await expect(kind).toHaveText('idle');
    expect(await figureTransforms(demo)).not.toBe(null);
  });

  test('进化转场：中点切换阶段、完成后回 idle', async ({ page }) => {
    await page.goto('/');
    const demo = page.locator('[data-testid="motion-demo"]');
    await demo.locator('[data-testid="play-evolve"]').click();
    // 中点（~900ms 转场的 40%+）切换阶段显示
    await expect(demo.locator('[data-testid="motion-stage"]')).toHaveText('curious', { timeout: 4000 });
    await expect(demo.locator('[data-testid="motion-kind"]')).toHaveText('idle', { timeout: 5000 });
    // 新阶段稳定渲染，进化按钮指向下一阶段
    await expect(demo.locator('[data-testid="play-evolve"]')).toHaveText(/学伴/);
  });
});
