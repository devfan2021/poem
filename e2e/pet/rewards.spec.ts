// T13 升级反馈 / 五次进化 / 满级纪念 e2e（真实应用，原始 IndexedDB 播种）。
import { test, expect, type Page } from '@playwright/test';

async function seedDaysAndLastSeen(page: Page, days: number, lastSeen?: number) {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(500); // 等 Dexie 建库 + 设置行
  await page.evaluate(
    ([dayCount, seen]) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('poem-study');
        req.onsuccess = () => {
          const idb = req.result;
          const tx = idb.transaction(['petDays', 'settings'], 'readwrite');
          const petDays = tx.objectStore('petDays');
          const settings = tx.objectStore('settings');
          for (let i = 0; i < dayCount; i += 1) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const date =
              `${d.getFullYear()}-` +
              `${String(d.getMonth() + 1).padStart(2, '0')}-` +
              `${String(d.getDate()).padStart(2, '0')}`;
            petDays.put({ date, completed: true, source: 'auto' });
          }
          if (seen !== undefined) {
            const g = settings.get('app');
            g.onsuccess = () => {
              if (g.result) {
                settings.put({ ...g.result, petLastSeenBondLevel: seen });
              }
            };
          }
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    [days, lastSeen] as [number, number | undefined],
  );
}

test.describe('T13 升级反馈', () => {
  test('新用户：无升级卡、Dock 无圆点', async ({ page }) => {
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="reward-summary"]')).toHaveCount(0);
    await page.goto('/');
    await expect(page.locator('[data-testid="pet-dock-dot"]')).toHaveCount(0);
  });

  test('单级（L2→L5）：小院出合并卡 + Dock 圆点；跳过 → 落库 → 刷新不重复', async ({
    page,
  }) => {
    await seedDaysAndLastSeen(page, 14, 2);
    // Dexie 感知不到外部连接的写入 → 重新加载让 live query 读到新值
    await page.goto('/');

    // 首页 Dock 不再出现红点 / 角标（§6.1）
    await expect(page.locator('[data-testid="pet-dock-dot"]')).toHaveCount(0);
    // 今日计划完成 → 首页只开心一次：写入当日标记，刷新不重复
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              new Promise<string>((resolve) => {
                const req = indexedDB.open('poem-study');
                req.onsuccess = () => {
                  const idb = req.result;
                  const g = idb.transaction('settings').objectStore('settings').get('app');
                  g.onsuccess = () => {
                    const row = g.result as { petLastCelebratedDate?: string } | undefined;
                    idb.close();
                    resolve(row?.petLastCelebratedDate ?? '');
                  };
                };
              }),
          ),
        { timeout: 5_000 },
      )
      .not.toBe('');

    // 进入小院：一张合并卡（L5）
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="reward-summary"]')).toBeVisible();
    await expect(page.locator('[data-testid="summary-level-5"]')).toBeVisible();
    // 进化奖励有真实轮廓预览（study 阶段新轮廓）
    await expect(page.locator('.pet-reward-preview-figure').first()).toBeVisible();

    // 跳过 → 刷新后不再出现（petLastSeenBondLevel 已更新）
    await page.locator('[data-testid="summary-skip"]').click();
    await page.waitForTimeout(300);
    await page.reload();
    await expect(page.locator('[data-testid="reward-summary"]')).toHaveCount(0);
  });

  test('跨级（L3→L7）：一张卡合并 4 个等级，不连播多张', async ({ page }) => {
    await seedDaysAndLastSeen(page, 45, 3);
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="reward-summary"]')).toHaveCount(1);
    for (const l of [4, 5, 6, 7]) {
      await expect(page.locator(`[data-testid="summary-level-${l}"]`)).toBeVisible();
    }
  });

  test('满级（250 天）：纪念页按钮可开可关；251 天仍显示纪念、无下一等级', async ({
    page,
  }) => {
    await seedDaysAndLastSeen(page, 250);
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="commemorate-btn"]')).toBeVisible();
    await page.locator('[data-testid="commemorate-btn"]').click();
    await expect(page.locator('[data-testid="commemoration"]')).toBeVisible();
    await page.locator('[data-testid="commem-close"]').click();
    await expect(page.locator('[data-testid="commemoration"]')).toHaveCount(0);

    // 251 天：仍满级（不越界）
    await seedDaysAndLastSeen(page, 251, 12);
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="commemorate-btn"]')).toBeVisible();
    await expect(page.locator('[data-testid="reward-summary"]')).toHaveCount(0);
  });

  test('减动效：升级摘要仍完整展示（静态替代动画）', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seedDaysAndLastSeen(page, 14, 2);
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="reward-summary"]')).toBeVisible();
    await expect(page.locator('[data-testid="summary-level-5"]')).toBeVisible();
    await expect(page.locator('[data-testid="summary-skip"]')).toBeVisible();
  });
});
