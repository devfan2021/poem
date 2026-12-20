// T11 捉迷藏 e2e（真实应用）：L6 门槛、提示时机、找到、重玩、只读。
import { test, expect, type Page } from '@playwright/test';

async function seedLearnAndDays(page: Page, days: number) {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(500); // 等 Dexie 建库 + 诗库种子
  await page.evaluate(
    (dayCount) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('poem-study');
        req.onsuccess = () => {
          const idb = req.result;
          const tx = idb.transaction(['poems', 'sessions', 'petDays'], 'readwrite');
          const poems = tx.objectStore('poems');
          const sessions = tx.objectStore('sessions');
          const petDays = tx.objectStore('petDays');
          const first = poems.openCursor();
          let poemId: string | null = null;
          let found = false;
          first.onsuccess = () => {
            const c = first.result;
            if (!c) {
              if (!found) reject(new Error('poems empty'));
              return;
            }
            if (!found) {
              found = true;
              poemId = (c.primaryKey as string) ?? null;
              // 必须等 poemId 取到再写会话，否则 poemId = null
              sessions.add({
                poemId,
                mode: 'learn',
                rating: 'easy',
                date: new Date().toISOString().slice(0, 10),
                createdAt: Date.now(),
              });
            }
          };
          first.onerror = () => reject(first.error);
          const t = new Date();
          for (let i = 0; i < dayCount; i += 1) {
            const d = new Date(t);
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
    days,
  );
}

test.describe('T11 诗签捉迷藏', () => {
  test('新用户：捉迷藏锁定（L6）', async ({ page }) => {
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="seek-btn"]')).toBeDisabled();
    await expect(page.locator('[data-testid="seek-btn"]')).toContainText('L6 解锁');
  });

  test('28 天（L6）：开一局 → 提示 → 找到 → 重玩，学习数据零写入', async ({
    page,
  }) => {
    await seedLearnAndDays(page, 28);

    const countsBefore = await page.evaluate(
      () =>
        new Promise<{ reviews: number; sessions: number }>((resolve, reject) => {
          const req = indexedDB.open('poem-study');
          req.onsuccess = () => {
            const idb = req.result;
            const tx = idb.transaction(['reviews', 'sessions'], 'readonly');
            const rc = tx.objectStore('reviews').count();
            const sc = tx.objectStore('sessions').count();
            tx.oncomplete = () => {
              idb.close();
              resolve({ reviews: rc.result, sessions: sc.result });
            };
            tx.onerror = () => reject(tx.error);
          };
          req.onerror = () => reject(req.error);
        }),
    );

    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="seek-btn"]')).toBeEnabled();
    await page.locator('[data-testid="seek-btn"]').click();

    // 三处藏点
    for (const id of ['desk', 'cushion', 'window']) {
      await expect(page.locator(`[data-testid="spot-${id}"]`)).toBeVisible();
    }

    const playUntilFound = async () => {
      const order = ['desk', 'cushion', 'window'];
      for (const id of order) {
        await page.locator(`[data-testid="spot-${id}"]`).click();
        await page.waitForTimeout(200);
        if ((await page.locator('[data-testid="seek-found-sign"]').count()) > 0) {
          return true;
        }
        // 若已两次未中，取提示处（提示处必中）
        const hinted = page.locator('.pet-spot.pet-hinted');
        if ((await hinted.count()) > 0) {
          await hinted.click();
          await page.waitForTimeout(200);
          if ((await page.locator('[data-testid="seek-found-sign"]').count()) > 0) {
            return true;
          }
        }
      }
      return false;
    };

    // 依次点：若第一处就命中则直接通过；否则两次未中后出现提示，点提示处必中
    expect(await playUntilFound()).toBeTruthy();
    await expect(page.locator('[data-testid="seek-found-sign"]')).toBeVisible();
    await expect(page.locator('[data-testid="seek-found-answer"]')).toBeVisible();

    // 重玩：新一轮的藏点出现，再完整打一轮后关闭
    await page.locator('[data-testid="seek-again"]').click();
    await expect(page.locator('[data-testid="spot-desk"]')).toBeVisible();
    expect(await playUntilFound()).toBeTruthy();
    await page.locator('[data-testid="seek-close"]').click();
    await expect(page.locator('[data-testid="seek-panel"]')).toHaveCount(0);

    // 只读验证
    const countsAfter = await page.evaluate(
      () =>
        new Promise<{ reviews: number; sessions: number }>((resolve, reject) => {
          const req = indexedDB.open('poem-study');
          req.onsuccess = () => {
            const idb = req.result;
            const tx = idb.transaction(['reviews', 'sessions'], 'readonly');
            const rc = tx.objectStore('reviews').count();
            const sc = tx.objectStore('sessions').count();
            tx.oncomplete = () => {
              idb.close();
              resolve({ reviews: rc.result, sessions: sc.result });
            };
            tx.onerror = () => reject(tx.error);
          };
          req.onerror = () => reject(req.error);
        }),
    );
    expect(countsAfter).toEqual(countsBefore);
  });
});
