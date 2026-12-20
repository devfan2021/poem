// T12 时长提醒 e2e（真实应用）：默认关、家长设置往返、非打断。
import { test, expect } from '@playwright/test';

async function unlockParent(page: import('@playwright/test').Page, pin = '1234') {
  await page.goto('/#/parent');
  const input = page.locator('input[type="password"]');
  await input.fill(pin);
  const setup = page.getByRole('button', { name: '设置并进入' });
  if ((await setup.count()) > 0) {
    await setup.click(); // 首次：设置密码
  } else {
    await page.getByRole('button', { name: '进入' }).click();
  }
  await expect(page.getByText('备份与恢复').first()).toBeVisible();
}

test.describe('T12 家长时长提醒', () => {
  test('默认关闭：不提醒（0 分钟默认选中）', async ({ page }) => {
    await unlockParent(page);
    const radio = page.locator('[data-testid="reminder-0"]');
    await expect(radio).toBeChecked();
  });

  test('设置 5 分钟 → 保存 → 刷新后仍为 5 分钟', async ({ page }) => {
    await unlockParent(page);
    // 点 label（等价于选 radio），用带重试的断言等状态落定
    await page.locator('label:has-text("5 分钟")').click();
    await expect(page.locator('[data-testid="reminder-5"]')).toBeChecked();

    await page.reload();
    await unlockParent(page);
    await expect(page.locator('[data-testid="reminder-5"]')).toBeChecked();
  });

  test('小院无打断：默认关闭时不出现提醒横幅', async ({ page }) => {
    await page.goto('/#/pet');
    await page.waitForTimeout(300);
    // 关闭状态：横幅不应出现（含加载后的首帧）
    await expect(page.locator('[data-testid="pet-reminder"]')).toHaveCount(0);
  });
});
