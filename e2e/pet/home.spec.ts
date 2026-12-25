// T08 小院 e2e（真实应用）：三标签 / 成长展示 / 装扮保存与持久化 / 陈设槽位、等级门控与 8 件上限。
import { test, expect, type Page } from '@playwright/test';

const SLOT_IDS = ['left', 'right', 'back', 'head', 'bottom'];

/** 直接写入 petDays（伴随之日），用于解锁等级相关能力 */
async function seedCompanionDays(page: Page, dayCount: number) {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(500);
  await page.evaluate(
    (count) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('poem-study');
        req.onsuccess = () => {
          const idb = req.result;
          const tx = idb.transaction(['petDays'], 'readwrite');
          const petDays = tx.objectStore('petDays');
          for (let i = 0; i < count; i += 1) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const date =
              `${d.getFullYear()}-` +
              `${String(d.getMonth() + 1).padStart(2, '0')}-` +
              `${String(d.getDate()).padStart(2, '0')}`;
            petDays.put({ date, completed: true, source: 'auto' });
          }
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    dayCount,
  );
}

test.describe('T08 小院', () => {
  test('三标签齐全；成长页展示等级 / 阶段时间线 / 奖励列表', async ({ page }) => {
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
    for (const t of ['yard', 'growth', 'decor']) {
      await expect(page.locator(`[data-testid="tab-${t}"]`)).toBeVisible();
    }
    // 默认落在小院标签：场景与互动按钮直接可用（§6.4）
    await expect(page.locator('[data-testid="pet-actions"]')).toBeVisible();

    await page.locator('[data-testid="tab-growth"]').click();
    // 新用户 0 天：Lv1 绒绒期
    await expect(page.locator('[data-testid="growth-level"]')).toHaveText('1');
    await expect(page.locator('[data-testid="growth-stage"]')).toContainText('绒绒');
    await expect(page.locator('[data-testid="stage-fluff"]')).toHaveClass(/current/);
    await expect(page.locator('[data-testid="stage-ease"]')).not.toHaveClass(/current/);
    const rewards = page.locator('[data-testid^="reward-"]');
    expect((await rewards.count()) > 0).toBeTruthy();
    // 回看按钮可点（bloom 动作）
    await page.locator('[data-testid="replay-animation"]').click();
    await page.waitForTimeout(900);
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();
  });

  test('装扮：改名 + 改性格 → 保存 → 刷新后持久化', async ({ page }) => {
    await page.goto('/#/pet');
    await page.locator('[data-testid="tab-decor"]').click();
    await expect(page.locator('[data-testid="save-custom"]')).toBeVisible();

    await page.locator('[data-testid="custom-name"]').fill('小墨');
    const selects = page.locator('.pet-home-tab select');
    await selects.nth(0).selectOption('lively'); // 性格
    await selects.nth(1).selectOption('jade'); // 强调色
    await page.locator('[data-testid="save-custom"]').click();
    await expect(page.locator('[data-testid="custom-saved"]')).toBeVisible();
    await page.waitForTimeout(500); // 等 IndexedDB 落库，避免 reload 与 put 竞态

    await page.reload();
    await page.locator('[data-testid="tab-decor"]').click();
    expect(await page.locator('[data-testid="custom-name"]').inputValue()).toBe('小墨');
    expect(await selects.nth(0).inputValue()).toBe('lively');
    expect(await selects.nth(1).inputValue()).toBe('jade');
  });

  test('陈设：0 天时全部未解锁，不能放置', async ({ page }) => {
    await page.goto('/#/pet');
    await page.locator('[data-testid="tab-decor"]').click();
    await expect(page.locator('[data-testid="decor-count"]')).toContainText('0 / 8');
    const options = page.locator('[data-testid="slot-add-left"] option:enabled');
    // 只剩占位项，没有任何可选陈设
    expect(await options.count()).toBe(1);
  });

  test('陈设：解锁后可放到固定槽位、8 件上限后不可再加', async ({ page }) => {
    await seedCompanionDays(page, 140); // 解锁到 L10（纸灯）
    await page.goto('/#/pet');
    await page.locator('[data-testid="tab-decor"]').click();
    await expect(page.locator('[data-testid="garden-scene"]')).toBeVisible();
    await expect(page.locator('[data-testid="decor-count"]')).toContainText('0 / 8');

    for (let i = 0; i < 8; i++) {
      const slot = SLOT_IDS[i % SLOT_IDS.length];
      const sel = page.locator(`[data-testid="slot-add-${slot}"]`);
      // 第 0 个是占位项（value=""）；:enabled 排除已放置项，取第一个真实可选项
      const options = sel.locator('option:enabled');
      expect(await options.count(), '槽位应有可选陈设').toBeGreaterThan(1);
      const value = await options.nth(1).getAttribute('value');
      assertNonEmpty(value);
      await sel.selectOption(value!);
      await page.waitForTimeout(120); // 等落库 + 重渲染
    }

    await expect(page.locator('[data-testid="decor-count"]')).toContainText('8 / 8');
    // 满 8 件：所有槽位的添加下拉禁用
    for (const slot of SLOT_IDS) {
      await expect(page.locator(`[data-testid="slot-add-${slot}"]`)).toBeDisabled();
    }
    // 场景中应渲染出 8 件陈设图
    await expect(page.locator('.pet-decor')).toHaveCount(8);

    // 移除一件后再次可加
    const removeBtn = page.locator('[data-testid^="decor-remove-"]').first();
    await removeBtn.click();
    await expect(page.locator('[data-testid="decor-count"]')).toContainText('7 / 8');
  });
});

function assertNonEmpty(v: string | null) {
  if (!v) throw new Error('槽位下拉没有可选陈设');
}
