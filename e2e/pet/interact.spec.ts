// T09 轻互动 e2e（真实应用）：摸头 / 连点 / 玩一下解锁门槛 / 三性格对话。
import { test, expect, type Page } from '@playwright/test';

/** 原始 IndexedDB 写入 petDays（先让应用完成 Dexie 建库，再注入） */
async function seedCompanionDays(page: Page, n: number) {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(400);
  await page.evaluate(
    (count) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('poem-study');
        req.onsuccess = () => {
          const idb = req.result;
          const tx = idb.transaction(['petDays'], 'readwrite');
          const store = tx.objectStore('petDays');
          const today = new Date();
          for (let i = 0; i < count; i += 1) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const date =
              `${d.getFullYear()}-` +
              `${String(d.getMonth() + 1).padStart(2, '0')}-` +
              `${String(d.getDate()).padStart(2, '0')}`;
            store.put({ date, completed: true, source: 'auto' });
          }
          tx.oncomplete = () => {
            idb.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    n,
  );
}

const CURIOUS_PETHEAD = [
  '好痒，但是很舒服。',
  '被你摸得有点好奇。',
  '再摸一次嘛。',
  '我记住这个感觉了。',
  '嗯嗯，再来一下。',
];
const LIVELY_PETHEAD = ['嘿嘿，再来！', '痒痒的，好开心！', '我最喜欢你摸头！', '转个圈庆祝一下！'];

test.describe('T09 摸头与玩一下', () => {
  test('新用户：玩一下锁定（L3 解锁）；摸头出气泡，连点不失控', async ({ page }) => {
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="pet-home"]')).toBeVisible();

    const play = page.locator('[data-testid="play-btn"]');
    await expect(play).toBeDisabled();
    await expect(play).toContainText('L3 解锁');

    const head = page.locator('[data-testid="pet-head-btn"]');
    await head.click();
    const bubble = page.locator('[data-testid="pet-bubble"]');
    await expect(bubble).toBeVisible();
    expect(CURIOUS_PETHEAD).toContain((await bubble.textContent())?.trim());

    // 连点 5 次：气泡仍在、仍是合法文案（不排队、不叠加）
    for (let i = 0; i < 5; i += 1) {
      await head.click({ delay: 30 });
    }
    await expect(bubble).toBeVisible();
    const text = (await bubble.textContent())?.trim();
    expect(CURIOUS_PETHEAD).toContain(text);
  });

  test('12 天（L4）：玩一下已解锁（L3 起），动作结束出对应短句', async ({ page }) => {
    await seedCompanionDays(page, 12);
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="play-btn"]')).toBeEnabled();

    await page.locator('[data-testid="play-btn"]').click();
    // signature1 = 360ms；结束回调出气泡
    await expect(page.locator('[data-testid="pet-bubble"]')).toBeVisible({ timeout: 4_000 });
  });

  test('换性格后摸头对话随性格变化', async ({ page }) => {
    await seedCompanionDays(page, 12);
    await page.goto('/#/pet');
    await page.locator('[data-testid="tab-custom"]').click();
    const selects = page.locator('.pet-home-tab select');
    await selects.nth(0).selectOption('lively');
    await page.locator('[data-testid="save-custom"]').click();
    await expect(page.locator('[data-testid="custom-saved"]')).toBeVisible();
    await page.waitForTimeout(600); // 落库

    await page.locator('[data-testid="tab-growth"]').click();
    await page.locator('[data-testid="pet-head-btn"]').click();
    const bubble = page.locator('[data-testid="pet-bubble"]');
    await expect(bubble).toBeVisible();
    const text = (await bubble.textContent())?.trim();
    expect(LIVELY_PETHEAD).toContain(text);
  });
});
