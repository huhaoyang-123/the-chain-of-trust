import { expect, test } from '@playwright/test';

test('reveals one transaction on rapid input, then allows the other choice', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#player-wallet')).toHaveText('10');
  await expect(page.locator('#zhou-wallet')).toHaveText('10');
  await expect(page.getByRole('status')).toContainText('等待交易');

  await page.getByRole('button', { name: '发货', exact: true }).evaluate(button => {
    button.click();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await expect(page.getByRole('status')).toContainText('双方都交了货');
  await expect(page.locator('#player-wallet')).toHaveText('12');
  await expect(page.locator('#zhou-wallet')).toHaveText('12');
  await expect(page.locator('[data-pair].chosen')).toHaveText('+2 / +2');
  await expect(page.getByRole('button', { name: '再试一笔' })).toBeFocused();

  await page.getByRole('button', { name: '再试一笔' }).press('Enter');
  await expect(page.locator('#player-wallet')).toHaveText('10');
  await expect(page.getByRole('button', { name: '发货', exact: true })).toBeFocused();
  await page.getByRole('button', { name: '发石头' }).click();
  await expect(page.getByRole('status')).toContainText('你发石头，+3 铜币。老周发货，−1 铜币。');
  await expect(page.locator('#player-wallet')).toHaveText('13');
  await expect(page.locator('#zhou-wallet')).toHaveText('9');
  expect(pageErrors).toEqual([]);
});

test('skip settles, while resetting mid-animation discards the pending run', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '发石头' }).click();
  await page.getByRole('button', { name: '跳过动画' }).press('Enter');
  await expect(page.locator('#player-wallet')).toHaveText('13');

  await page.getByRole('button', { name: '再试一笔' }).click();
  await page.getByRole('button', { name: '发货', exact: true }).evaluate(button => {
    button.click();
    document.getElementById('reset').click();
  });
  await expect(page.getByRole('status')).toContainText('等待交易');
  await expect(page.locator('#player-wallet')).toHaveText('10');
  await page.getByRole('button', { name: '发石头' }).click();
  await expect(page.getByRole('status')).toContainText('你给了老周一块石头');
  await expect(page.locator('#player-wallet')).toHaveText('13');
});

test('reduced-motion narrow view renders assets and settles without a motion step', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const responses = new Map();
  page.on('response', response => responses.set(new URL(response.url()).pathname, response.ok()));
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(responses.get('/assets/merchant-zhou.webp')).toBe(true);
  expect(responses.get('/assets/river-market.webp')).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.getByRole('button', { name: '发货', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('双方都交了货');
  await expect(page.getByRole('button', { name: '跳过动画' })).toBeHidden();
  await expect(page.locator('#player-wallet')).toHaveText('12');
  expect(await page.locator('#stage').evaluate(stage => stage.getAnimations({ subtree: true }).length)).toBe(0);
});
