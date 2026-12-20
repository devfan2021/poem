// T06 视觉矩阵 e2e（harness 工程）：
// - 18 组轮廓 / 18 组表情 / 48 个关键姿态实际渲染
// - 每阶段至少一个完整标志动作：播放 → 中途姿态变化 → 播完回 idle
import { test, expect } from '@playwright/test';

const STAGES = ['fluff', 'curious', 'study', 'recite', 'elegant', 'ease'];

/** 全身姿态签名：头 + 左翅 + 右翅 + 身体组 的 transform 拼接（避免单部位关键帧为零的误判） */
async function figureTransforms(cell: import('@playwright/test').Locator): Promise<string> {
  return Promise.all([
    cell.locator('svg .pf-head').getAttribute('transform'),
    cell.locator('svg .pf-wing-l').getAttribute('transform'),
    cell.locator('svg .pf-wing-r').getAttribute('transform'),
    cell.locator('svg > g').first().getAttribute('transform'),
  ]).then((ts) => ts.join('|'));
}


test.describe('T06 视觉矩阵与标志动作', () => {
  test('18 组轮廓 / 18 组表情 / 48 关键姿态渲染矩阵完整', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-testid="outline-cell"]')).toHaveCount(18);
    await expect(page.locator('[data-testid="outline-silhouette-cell"]')).toHaveCount(18);
    await expect(page.locator('[data-testid^="face-"]')).toHaveCount(18);
    await expect(page.locator('[data-testid^="pose-"]')).toHaveCount(48);
    // 每个轮廓卡片里的 SVG 真实渲染（非空）
    const figs = page.locator('[data-testid="outline-cell"] svg.pet-figure path.pf-body');
    expect(await figs.count()).toBeGreaterThan(0);
  });

  test('每阶段至少一个完整标志动作：播放 → 姿态变化 → 回 idle', async ({ page }) => {
    await page.goto('/');
    for (const stage of STAGES) {
      const cell = page.locator(`[data-testid="stagesig-${stage}-cell"]`);
      await expect(cell).toBeVisible();
      const before = await figureTransforms(cell);

      await cell.locator(`[data-testid="stagesig-${stage}-play"]`).click();
      // 播放中途：姿态 transform 应发生变化（头/翅/身任一部位）
      await page.waitForTimeout(300);
      const mid = await figureTransforms(cell);
      expect(mid, `${stage} 标志动作中途姿态应变化`).not.toBe(before);

      // 播完（380×3+280 ≈ 1.4s，留足余量）→ 回 idle 基准姿态
      await expect(cell.locator(`[data-testid="stagesig-${stage}-kind"]`)).toContainText('idle', { timeout: 5000 });
      const after = await figureTransforms(cell);
      expect(after, `${stage} 播完应回到基准姿态`).toBe(before);
    }
  });
});
