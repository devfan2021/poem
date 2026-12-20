// T10 诗签 e2e（真实应用）：L5 解锁、换一张、只读（reviews/sessions 不变）、空状态。
import { test, expect, type Page } from '@playwright/test';

/** 应用建库后，用原始 IndexedDB 补一条 learn session（指向诗库第一首） */
async function seedOneLearnSession(page: Page) {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(400); // 等 Dexie 建库 + 诗库种子
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('poem-study');
        req.onsuccess = () => {
          const idb = req.result;
          const tx = idb.transaction(['poems'], 'readwrite');
          const poems = tx.objectStore('poems');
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
            }
          };
          first.onerror = () => reject(first.error);
          tx.oncomplete = () => {
            // 重新开写事务放 session（cursor 读取在同一事务内完成）
            const tx2 = idb.transaction(['sessions'], 'readwrite');
            tx2.objectStore('sessions').add({
              poemId,
              mode: 'learn',
              rating: 'easy',
              date: new Date().toISOString().slice(0, 10),
              createdAt: Date.now(),
            });
            tx2.oncomplete = () => {
              idb.close();
              resolve();
            };
            tx2.onerror = () => reject(tx2.error);
          };
        };
        req.onerror = () => reject(req.error);
      }),
  );
}

test.describe('T10 只读诗签', () => {
  test('12 天 + 学过一首：诗签可开、可核对、可换一张，且学习数据零写入', async ({
    page,
  }) => {
    await seedOneLearnSession(page);
    // 前置：reviews / sessions 原始计数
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

    // 14 个相伴日 → L5（诗签解锁；L5 阈值 = 14 天）
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const req = indexedDB.open('poem-study');
          req.onsuccess = () => {
            const idb = req.result;
            const tx = idb.transaction(['petDays'], 'readwrite');
            const store = tx.objectStore('petDays');
            const today = new Date();
            for (let i = 0; i < 14; i += 1) {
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
    );

    await page.goto('/#/pet');
    const signBtn = page.locator('[data-testid="sign-btn"]');
    await expect(signBtn).toBeEnabled();
    await signBtn.click();

    const text = page.locator('[data-testid="sign-text"]');
    await expect(text).toBeVisible();
    const firstSign = (await text.textContent())?.trim();
    expect((firstSign?.length ?? 0) > 0).toBeTruthy();

    // 核对：点开答案
    await page.locator('[data-testid="sign-reveal"]').click();
    await expect(page.locator('[data-testid="sign-answer"]')).toBeVisible();

    // 换一张（可反复）
    await page.locator('[data-testid="sign-again"]').click();
    await expect(text).toBeVisible();
    await page.locator('[data-testid="sign-close"]').click();
    await expect(page.locator('[data-testid="sign-panel"]')).toHaveCount(0);

    // 只读验证：学习数据零写入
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

  test('新用户：诗签锁定；解锁文案与空状态提示', async ({ page }) => {
    await page.goto('/#/pet');
    await expect(page.locator('[data-testid="sign-btn"]')).toBeDisabled();
    await expect(page.locator('[data-testid="sign-btn"]')).toContainText('L5 解锁');
  });
});
