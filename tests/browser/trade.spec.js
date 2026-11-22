import { expect, test } from '@playwright/test';

const scene = page => page.getByRole('heading', { level: 2 }).filter({ visible: true });
const nav = page => page.getByRole('navigation', { name: '本章页面' });
const active = page => nav(page).locator('[aria-current="page"]');
const btn = (page, name) => page.getByRole('button', { name });
const next = (page, name) => btn(page, name).click();
const chapter = page => nav(page).locator('summary');

async function jump(page, name) {
  if (!await active(page).isVisible()) await chapter(page).click();
  await nav(page).getByRole('button', { name }).click();
  await expect(page.locator('#chapter-navigation')).not.toHaveAttribute('open');
}

async function start(page, seed = 1) {
  await page.addInitScript(value => {
    Object.defineProperty(crypto, 'getRandomValues', {
      value(array) { array[0] = value; return array; },
    });
  }, seed);
  await page.goto('/');
  await expect(page).toHaveTitle('信任链 · The Chain of Trust');
  await expect(page.getByText('The Chain of Trust', { exact: true })).toBeVisible();
  await next(page, '开始游戏');
  await expect(scene(page)).toHaveText('第一章：陌生人的集市');
  await expect(page.locator('#story')).toHaveText('晨雾还没散，你背着一只木箱走进了镇口的集市。');
  await expect(page.locator('#story-more')).toContainText('早春的风带着一点薄寒');
  await expect(active(page)).toBeHidden();
  await chapter(page).click();
  await expect(active(page)).toHaveAttribute('aria-label', '第 2 页，晨雾');
  await expect(active(page)).toHaveText('');
  await expect(nav(page).getByRole('button', { name: '第 3 页，尚未到达' })).toBeDisabled();
  await expect(nav(page).getByRole('button', { name: '第 28 页，尚未到达' })).toBeDisabled();
  await chapter(page).click();
  await next(page, '走进晨雾');
  await expect(page.locator('#story-more')).toContainText('铜币在箱底轻轻碰了一下');
  await next(page, '看看石台');
  await expect(scene(page)).toHaveText('石台上的旧规矩');
  await expect(page.locator('#story-more')).toContainText('一齐交出，一齐掀开');
  await next(page, '读石沿上的账');
  await expect(page.locator('#rule-board li')).toHaveText([
    '两边是货，各得二枚。', '我给货，他给石：我失一枚，他得三枚。', '我给石，他给货：我得三枚，他失一枚。', '两边是石，各得零枚。',
  ]);
  await next(page, '走到石台');
}

async function fiveTrades(page, lineup, moves) {
  for (const [index, name] of lineup.entries()) {
    await expect(scene(page)).toHaveText(`第 ${index + 1} 笔 · ${name}`);
    await page.locator('#merchant').evaluate(img => img.decode());
    await expect(page.locator('.reveal').first()).toBeHidden();
    await next(page, new RegExp(`^${moves[index]}$`));
    await expect(page.getByRole('status')).toContainText('两人净收益合计');
    await page.locator('.reveal:visible').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    await next(page, '听听钱包的声音');
    await expect(scene(page)).toHaveText('钱包的声音');
    await expect(page.locator('#story')).not.toBeEmpty();
    await next(page, index < 4 ? '下一位' : '散集');
  }
  await expect(scene(page)).toHaveText('散集');
  await expect(page.locator('#story')).toContainText('雾早已散尽');
  await next(page, '听长老算账');
  await expect(scene(page)).toHaveText('长老的账');
  await expect(page.locator('#story')).toContainText('木珠被摩挲得发黑');
  await page.locator('#merchant').evaluate(img => img.decode());
  await next(page, '看看谁在做生意');
}

test('plays the revised scenes, unlocks navigation and does not settle a trade again when revisiting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await start(page);
  await fiveTrades(page, ['斗笠人', '挎竹篮的女人', '磨刀匠', '提鱼篓的老汉', '挑水的汉子'],
    ['发货', '发石头', '发货', '发货', '发货']);
  await expect(scene(page)).toHaveText('认识集市上的商人');
  await expect(page.locator('.prediction-count')).toHaveText(Array(4).fill('开市 5 人'));
  await expect(btn(page, '下一季度')).toBeHidden();
  await next(page, '确认预测，开始推演');
  await expect(scene(page)).toHaveText('认识集市上的商人');

  await jump(page, '第 6 页，第 1 笔 · 出场');
  await expect(page.locator('#player-wallet')).toHaveText('10');
  await expect(btn(page, /^发货$/)).toBeHidden();
  await next(page, '查看揭晓');
  await expect(page.locator('#player-wallet')).toHaveText('9');
  await expect(active(page)).toHaveAttribute('aria-label', '第 7 页，第 1 笔 · 揭晓');
  await jump(page, '第 23 页，认识商人与竞猜');
  await page.getByRole('radio', { name: '骗子' }).check();
  await next(page, '确认预测，开始推演');

  await expect(page.locator('#wealth-value')).toHaveText('200');
  await expect(page.locator('.strategy-strip').first().locator('span')).toHaveCount(20);
  await next(page, '下一季度');
  await expect(page.locator('#rate-value')).toHaveText('75%');
  await expect(page.locator('#season-copy')).toContainText('还有一多半的人愿意发货');
  await next(page, '运行至第六季');
  await expect(page.locator('#prediction-heading')).toHaveText('猜中了');
  await expect(page.locator('#rate-value')).toHaveText('0%');
  await expect(page.locator('#income-value')).toHaveText('0');
  await expect(page.locator('#wealth-value')).toHaveText('314');
  await expect(page.locator('.strategy-strip').last().locator('[data-strategy="always-stone"]')).toHaveCount(20);
  await page.getByText('回看各季见闻').click();
  await expect(page.locator('#season-notes-list li')).toHaveCount(5);
  await page.getByText('查看各季账目').click();
  const history = await page.locator('#season-rows').innerText();
  await next(page, '重置推演');
  await expect(page.locator('#prediction-heading')).toHaveText('你的预测');
  for (let i = 0; i < 6; i++) await next(page, '下一季度');
  await page.getByText('查看各季账目').click();
  expect(await page.locator('#season-rows').innerText()).toBe(history);
  await next(page, '听长老说完');
  await expect(page.locator('#story')).toContainText('谁也没亏，可谁也没赚');
  await next(page, '现实对照');
  await expect(page.locator('#reality-copy')).toContainText('在一次性、匿名的交易里');
  await next(page, '回到集市');
  await expect(page.locator('#story')).toContainText('闻得到松脂味');
  await chapter(page).click();
  await expect(nav(page).getByRole('button', { name: '第 28 页，尚未到达' })).toBeDisabled();
  await next(page, '走近看看');
  await expect(page.locator('#story')).toHaveText('你走近了一步。');
  await expect(active(page)).toHaveAttribute('aria-label', '第 28 页，木牌前');
  await jump(page, '第 24 页，看演化');
  await expect(btn(page, '重置推演')).toBeDisabled();
  await expect(page.locator('#wealth-value')).toHaveText('314');
  await jump(page, '第 28 页，木牌前');
  await next(page, '再玩一次');
  await expect(nav(page)).toBeHidden();
  await expect(btn(page, '开始游戏')).toBeFocused();
  expect(errors).toEqual([]);
});

test('skips a reveal, settles rapid input once and does not advance after leaving during a reveal', async ({ page }) => {
  await start(page);
  await btn(page, /^发货$/).evaluate(button => { button.click(); button.click(); });
  await btn(page, '跳过动画').press('Enter');
  await expect(page.locator('#story')).toContainText('压了压帽檐');
  await expect(page.locator('#player-wallet')).toHaveText('9');
  await next(page, '听听钱包的声音');
  await next(page, '下一位');
  await chapter(page).click();
  await btn(page, /^发石头$/).evaluate(button => {
    button.click();
    document.querySelector('#page-links button:nth-of-type(1)').click();
  });
  await expect(btn(page, '开始游戏')).toBeVisible();
  await jump(page, '第 9 页，第 2 笔 · 出场');
  await expect(page.locator('#player-wallet')).toHaveText('9');
  await next(page, '查看揭晓');
  await expect(page.locator('#player-wallet')).toHaveText('12');
  await expect(active(page)).toHaveAttribute('aria-label', '第 10 页，第 2 笔 · 揭晓');
});

test('plays the alternate strangers and wrong guess at mobile width with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page, 2);
  await fiveTrades(page, ['斗笠人', '挎竹篮的女人', '推独轮车的年轻人', '背药箱的游方郎中', '卖花的老妇'],
    ['发石头', '发石头', '发石头', '发石头', '发石头']);
  await page.getByRole('radio', { name: '记仇者' }).check();
  await next(page, '确认预测，开始推演');
  await next(page, '运行至第六季');
  await expect(page.locator('#prediction-heading')).toHaveText('这次没猜中');
  await expect(page.locator('#prediction-result')).toContainText('你选的「记仇者」在第六季末有 0 人');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await chapter(page).click();
  const contentBounds = await page.locator('#main').boundingBox();
  const navBounds = await nav(page).boundingBox();
  expect(contentBounds.y + contentBounds.height).toBeLessThanOrEqual(navBounds.y);
  expect(await page.locator('#page-links').evaluate(list => list.scrollWidth)).toBeLessThanOrEqual(
    await page.locator('#page-links').evaluate(list => list.clientWidth));
});
