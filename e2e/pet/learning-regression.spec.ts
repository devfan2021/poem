// T14 主线回归：学新诗全流程（含背诵抽查）不被宠物打扰，
// 多次练习只记一天相伴，今日计划正常更新。
import { test, expect, type Page } from '@playwright/test';

/** 背诵抽查逐题作答：四选一点击第一个选项；拼句按序点字（错了自动再给一次机会） */
async function driveQuiz(page: Page) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if ((await page.getByText('这一次练习记下了').count()) > 0) return;
    const isOrder = (await page.getByText('拼句').count()) > 0;
    const enabled = page.locator('button.font-poem:not([disabled])');
    if (isOrder) {
      // 拼句：把可用字全部点掉；若顺序错了 UI 会重置，下一轮再点
      for (let i = 0; i < 10; i++) {
        const first = page.locator('button.font-poem:not([disabled])').first();
        if ((await first.count()) === 0) break;
        await first.click();
        await page.waitForTimeout(100);
      }
    } else if ((await page.getByText('给自己打个分').count()) > 0) {
      // 抽查结束 → 自评（固定选中间档）；点击后结果卡替换按钮，失败也无妨
      await page.getByRole('button', { name: '想了一下' }).click({ timeout: 5_000 }).catch(() => {});
      break;
    } else {
      // 接龙 / 填空：四选一，点第一个
      if ((await enabled.count()) > 0) {
        await enabled.first().click();
      }
    }
    await page.waitForTimeout(600);
  }
  if ((await page.getByText('给自己打个分').count()) > 0) {
    await page.getByRole('button', { name: '想了一下' }).click({ timeout: 5_000 }).catch(() => {});
  }
  await expect(page.getByText('这一次练习记下了')).toBeVisible({ timeout: 15_000 });
}

async function dbCounts(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ sessions: number; petDaysToday: number }>((resolve, reject) => {
        const req = indexedDB.open('poem-study');
        req.onsuccess = () => {
          const idb = req.result;
          const tx = idb.transaction(['sessions', 'petDays'], 'readonly');
          const done = { sessions: 0, petDaysToday: 0 };
          let pending = 2;
          const finish = () => {
            if (--pending === 0) {
              idb.close();
              resolve(done);
            }
          };
          const today = new Date().toISOString().slice(0, 10);
          const sc = tx.objectStore('sessions').count();
          sc.onsuccess = () => {
            done.sessions = sc.result;
            finish();
          };
          const dr = tx.objectStore('petDays').openCursor();
          dr.onsuccess = () => {
            const c = dr.result;
            if (!c) {
              finish();
              return;
            }
            if (c.primaryKey === today) done.petDaysToday += 1;
            c.continue();
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
  );
}

test.describe('T14 主线回归', () => {
  test('学新诗全流程不被宠物遮挡；两次练习只记一天相伴', async ({ page }) => {
    test.setTimeout(180_000);
    // 首页：今日计划正常展示，无宠物弹层
    await page.goto('/');
    await expect(page.getByText('今日古诗')).toBeVisible();
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="pet-intro"]')).toHaveCount(0);
    // Dock 静静待着（不弹、不叫）
    await expect(page.locator('[data-testid="pet-dock-btn"]')).toBeVisible();

    const before = await dbCounts(page);

    // 第一首新诗：study → 背诵 → 抽查 → 记录
    await page.getByRole('link', { name: /学新诗《/ }).first().click();
    await expect(page).toHaveURL(/\/learn\//);
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);

    await page.getByRole('button', { name: '背一遍，开始抽查' }).click();
    await page.getByRole('button', { name: '背完了，开始抽查' }).click();
    await driveQuiz(page);

    await page.getByRole('button', { name: /返回/ }).click();
    await expect(page).toHaveURL(/\/$/);

    let after = await dbCounts(page);
    expect(after.sessions).toBe(before.sessions + 1);
    // 每天最多记一天相伴（首页访问已自动记今天的话，练习不再加第二行）
    expect(after.petDaysToday).toBe(Math.max(before.petDaysToday, 1));

    // 第二首新诗（额外练习）：会话 +1，但相伴天数不再 +1（每天只记一天）
    await page.getByRole('link', { name: /学新诗《/ }).first().click();
    await expect(page).toHaveURL(/\/learn\//);
    await page.getByRole('button', { name: '背一遍，开始抽查' }).click();
    await page.getByRole('button', { name: '背完了，开始抽查' }).click();
    await driveQuiz(page);
    await page.getByRole('button', { name: /返回/ }).click();
    await expect(page).toHaveURL(/\/$/);

    after = await dbCounts(page);
    expect(after.sessions).toBe(before.sessions + 2);
    expect(after.petDaysToday).toBe(Math.max(before.petDaysToday, 1)); // 仍只一天

    // 今日计划已更新（今日已练 ≥ 2）
    const practiced = await page
      .locator('.tabular-nums')
      .allTextContents()
      .then((t) => t.find((x) => parseInt(x, 10) >= 2));
    expect(practiced).toBeDefined();
  });

  test('今日计划：无到期复习时复习入口隐藏，数字显示正常', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('今日古诗')).toBeVisible();
    // 新库：0 到期 → 无「开始复习」入口；新诗入口在
    await expect(page.getByRole('link', { name: /开始复习/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /学新诗《/ }).first()).toBeVisible();
  });

  test('漏学不降级：中断学习后等级不下降', async ({ page }) => {
    test.setTimeout(90_000);
    // 先有 7 天相伴（L3），中断今天
    await page.goto('/');
    await page.waitForTimeout(500);
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const req = indexedDB.open('poem-study');
          req.onsuccess = () => {
            const idb = req.result;
            const tx = idb.transaction('petDays', 'readwrite');
            const store = tx.objectStore('petDays');
            for (let i = 0; i < 8; i++) {
              const d = new Date();
              d.setDate(d.getDate() - i - 1); // 昨天起的 8 天（今天漏学）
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
    // 8 天 → L4；今天漏学：天数不减少，等级不降
    await expect(page.locator('[data-testid="growth-level"]')).toHaveText('4');
  });
});
