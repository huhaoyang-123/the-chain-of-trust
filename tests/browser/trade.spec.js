import { expect, test } from '@playwright/test';

const merchants = [
  '戴斗笠的陌生人', '挎竹篮的女人', '推独轮车的年轻人', '提鱼篓的老汉', '背药箱的游方郎中',
];
const scene = page => page.getByRole('heading', { level: 2 }).filter({ visible: true });

async function start(page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('信任链');
  await expect(page.getByText('The Chain of Trust', { exact: true })).toBeVisible();
  await expect(page).toHaveTitle('信任链 · The Chain of Trust');
  await expect(page.getByText('第一章：陌生人的集市', { exact: true })).toBeHidden();
  await page.getByRole('button', { name: '开始游戏' }).click();
  await expect(scene(page)).toHaveText('第一章：陌生人的集市');
  await expect(page.locator('#story')).toContainText('晨雾还没散，你背着一只木箱走进了镇口的集市。');
  await expect(page.locator('#trade-rules')).toBeVisible();
  await expect(page.locator('#trade-rules')).toContainText('同时交出包裹，再同时打开。揭开前，谁也看不到对方的选择。');
  await page.getByRole('button', { name: '走到石台' }).click();
  await expect(page.locator('#trade-rules')).toBeHidden();
}

async function fiveTrades(page, play = ['发货', '发石头', '发货', '发货', '发货']) {
  for (const [i, name] of merchants.entries()) {
    await expect(scene(page)).toHaveText(`第 ${i + 1} 笔 · ${name}`);
    await expect(page.locator('#merchant')).toBeVisible();
    await expect(page.locator('#merchant')).toHaveJSProperty('complete', true);
    expect(await page.locator('#merchant').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('.reveal').first()).toBeHidden();
    await page.getByRole('button', { name: play[i], exact: true }).click();
    await expect(page.getByRole('status')).toContainText('两人净收益合计');
    await page.getByRole('button', { name: i < 4 ? '下一位' : '散集' }).click();
  }
  await expect(scene(page)).toHaveText('散集');
  await page.getByRole('button', { name: '看集市演化' }).click();
}

async function predict(page, name) {
  await page.getByRole('radio', { name, exact: true }).check();
  await page.getByRole('button', { name: '确认预测，开始推演' }).click();
  await expect(scene(page)).toHaveText('看演化');
  await expect(page.locator('#prediction-heading')).toHaveText('你的预测');
  await expect(page.locator('#prediction-result')).toContainText(name);
}

test('plays the original opening, all five encounters, six seasons and the noticeboard ending', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await start(page);
  await expect(page.locator('#speech')).toBeHidden();
  await fiveTrades(page);
  await expect(page.locator('#player-wallet')).toHaveText('15');
  await expect(scene(page)).toHaveText('认识集市上的商人');
  await expect(page.getByRole('radio')).toHaveCount(4);
  await expect(page.locator('.prediction-count')).toHaveText(Array(4).fill('开市 3 人'));
  await expect(page.getByRole('radio', { name: '以牙还牙' }))
    .toHaveAccessibleDescription(/对方上次的做法/);
  await expect(page.getByRole('radio', { name: '记仇者' }))
    .toHaveAccessibleDescription(/往后遇见这个人就一直发石头/);
  await page.getByRole('button', { name: '确认预测，开始推演' }).click();
  await expect(scene(page)).toHaveText('认识集市上的商人');
  await expect(page.getByRole('button', { name: '下一季度' })).toBeHidden();
  await predict(page, '始终发石头');
  await expect(page.locator('#wealth-value')).toHaveText('120');
  await expect(page.locator('.strategy-strip').first().locator('span')).toHaveCount(12);
  await page.getByRole('button', { name: '下一季度' }).click();
  await expect(page.locator('#rate-value')).toHaveText('75%');
  await expect(page.locator('#wealth-value')).toHaveText('156');
  await expect(page.locator('#prediction-heading')).toHaveText('你的预测');
  await page.getByRole('button', { name: '运行至第六季' }).click();
  await expect(page.locator('#prediction-feedback')).toBeFocused();
  await expect(page.locator('#prediction-heading')).toHaveText('猜中了');
  await expect(page.locator('#prediction-result')).toContainText('「始终发石头」以 12 人排在第一');
  await expect(page.locator('#quarter-value')).toHaveText('6 / 6');
  await expect(page.locator('#rate-value')).toHaveText('0%');
  await expect(page.locator('#income-value')).toHaveText('0');
  await expect(page.locator('#wealth-value')).toHaveText('200');
  await expect(page.locator('.strategy-strip').last().locator('[data-strategy="always-stone"]')).toHaveCount(12);
  await page.getByText('查看各季账目').click();
  const history = await page.locator('#season-rows').innerText();
  expect(history).toContain('第 6 季');
  await page.getByRole('button', { name: '重置推演' }).click();
  await expect(page.locator('#wealth-value')).toHaveText('120');
  await expect(page.locator('#prediction-heading')).toHaveText('你的预测');
  await expect(page.locator('#prediction-result')).toContainText('始终发石头');
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: '下一季度' }).click();
  expect(await page.locator('#season-rows').innerText()).toBe(history);
  await page.getByRole('button', { name: '现实对照' }).click();
  await expect(page.locator('#lesson-result')).toContainText('本季净收益为 0 铜币，市场总财富从开市的 120 枚变为 200 枚');
  await page.getByRole('button', { name: '回到集市' }).click();
  await expect(scene(page)).toHaveText('空白的木牌');
  await expect(page.locator('#story')).toContainText('只钉着一排空白的格子');
  await expect(page.locator('#scene-bg')).toHaveAttribute('src', /dusk\.webp$/);
  await expect(page.locator('#scene-bg')).toHaveJSProperty('complete', true);
  expect(await page.locator('#scene-bg').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: '再玩一次' }).click();
  await expect(page.getByRole('button', { name: '开始游戏' })).toBeFocused();
  expect(errors).toEqual([]);
});

test('skips a reveal, settles rapid input just once and resets a pending disclosure', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '发货', exact: true }).evaluate(button => {
    button.click();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await page.getByRole('button', { name: '跳过动画' }).press('Enter');
  await expect(page.locator('#story')).toContainText('压了压帽檐');
  await expect(page.locator('#player-wallet')).toHaveText('9');
  await page.getByRole('button', { name: '下一位' }).click();
  await expect(page.locator('#speech')).toContainText('借个地方摆篮子');
  await page.getByRole('button', { name: '发石头' }).evaluate(button => {
    button.click();
    document.getElementById('reset').click();
  });
  await expect(page.getByRole('button', { name: '开始游戏' })).toBeVisible();
  await page.getByRole('button', { name: '开始游戏' }).click();
  await page.getByRole('button', { name: '走到石台' }).click();
  await expect(page.locator('#player-wallet')).toHaveText('10');
  await page.getByRole('button', { name: '发石头' }).click();
  await expect(page.getByRole('status')).toContainText('两人净收益合计 0');
  await expect(page.locator('#player-wallet')).toHaveText('10');
});

test('runs five stone choices and the market charts on a narrow viewport with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page);
  await expect(page.locator('#stage')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await fiveTrades(page, Array(5).fill('发石头'));
  await expect(page.locator('#player-wallet')).toHaveText('19');
  await predict(page, '记仇者');
  await page.getByRole('button', { name: '运行至第六季' }).click();
  await expect(page.locator('#wealth-value')).toHaveText('200');
  await expect(page.locator('#prediction-heading')).toHaveText('这次没猜中');
  await expect(page.locator('#prediction-result')).toContainText('你选的「记仇者」在第六季末有 0 人');
  await expect(page.locator('#prediction-result')).toContainText('「始终发石头」以 12 人排在第一');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: '重开本关' }).click();
  await page.getByRole('button', { name: '开始游戏' }).click();
  await page.getByRole('button', { name: '走到石台' }).click();
  await fiveTrades(page, Array(5).fill('发石头'));
  await expect(page.getByRole('radio', { name: '记仇者' })).not.toBeChecked();
});
