import { expect, test } from '@playwright/test';

const scene = page => page.getByRole('heading', { level: 2 }).filter({ visible: true });
const nav = page => page.getByRole('navigation', { name: '本章页面' });
const active = page => nav(page).locator('[aria-current="page"]');
const btn = (page, name) => page.getByRole('button', { name });
const next = (page, name) => btn(page, name).click();
const chapter = page => page.locator('#chapter-navigation summary');
const chartPanel = scope => scope.getByRole('region', { name: '图表解析' });

async function readGuide(scope, steps) {
  await scope.getByRole('button', { name: '查看解析' }).click();
  const panel = chartPanel(scope);
  for (const [index, line] of steps.entries()) {
    await expect(panel).toContainText(line);
    await expect(scope.locator('.chart-guide-target')).toHaveCount(1);
    await panel.getByRole('button', { name: index === steps.length - 1 ? '完成解析' : '下一步' }).click();
  }
  await expect(panel).toBeHidden();
}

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
  await expect(page.locator('#season-movement')).toContainText(/第 1 季.*→/);
  await expect(page.locator('.strategy-strip').first().locator('[data-previous]').first()).toBeAttached();
  await next(page, '查看解析');
  const marketGuide = page.getByRole('region', { name: '图表解析' });
  await expect(marketGuide).toContainText('每个格子对应一位商人');
  await marketGuide.getByRole('button', { name: '下一步' }).click();
  await expect(marketGuide).toContainText('发货率');
  await marketGuide.getByRole('button', { name: '关闭解析' }).click();
  await expect(marketGuide).toBeHidden();
  await expect(page.locator('#season-copy')).toContainText('还有一多半的人愿意发货');
  await next(page, '运行至第六季');
  await expect(page.locator('#prediction-heading')).toHaveText('猜中了！');
  await expect(page.locator('#rate-value')).toHaveText('0%');
  await expect(page.locator('#income-value')).toHaveText('0');
  await expect(page.locator('#wealth-value')).toHaveText('314');
  await expect(page.locator('.strategy-strip').first().locator('[data-strategy="always-stone"]')).toHaveCount(20);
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
  await page.locator('#lesson .reflection-banner img').evaluate(image => image.decode());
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
  await expect(page.locator('#chapter-two-navigation')).toBeHidden();
  await next(page, '重开本关');
  await expect(nav(page)).toBeHidden();
  await expect(btn(page, '开始游戏')).toBeFocused();
  expect(errors).toEqual([]);
});

test('skips a reveal, settles rapid input once and does not advance after leaving during a reveal', async ({ page }) => {
  await start(page);
  const tradeHeight = (await page.locator('#stage').boundingBox()).height;
  expect(await btn(page, /^发货$/).evaluate(button => {
    button.click(); button.click();
    return button.hasAttribute('data-chosen');
  })).toBe(true);
  await btn(page, '跳过动画').press('Enter');
  await expect(page.locator('#story')).toContainText('压了压帽檐');
  await expect(page.locator('#player-wallet')).toHaveText('9');
  await expect(page.locator('#wallet-delta')).toHaveText('本笔 −1');
  expect((await page.locator('#stage').boundingBox()).height).toBe(tradeHeight);
  await next(page, '听听钱包的声音');
  expect((await page.locator('#stage').boundingBox()).height).toBe(tradeHeight);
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
  await expect(page.locator('#prediction-heading')).toHaveText('这次猜错了');
  await expect(page.locator('#prediction-result')).toContainText('你选的「记仇者」在第六季末有 0 人');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await chapter(page).click();
  const contentBounds = await page.locator('#main').boundingBox();
  const navBounds = await nav(page).boundingBox();
  expect(contentBounds.y + contentBounds.height).toBeLessThanOrEqual(navBounds.y);
  expect(await page.locator('#page-links').evaluate(list => list.scrollWidth)).toBeLessThanOrEqual(
    await page.locator('#page-links').evaluate(list => list.clientWidth));
});

async function enterChapterTwo(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page);
  await fiveTrades(page, ['斗笠人', '挎竹篮的女人', '磨刀匠', '提鱼篓的老汉', '挑水的汉子'],
    Array(5).fill('发货'));
  await page.getByRole('radio', { name: '骗子' }).check();
  for (const name of ['确认预测，开始推演', '运行至第六季', '听长老说完', '现实对照', '回到集市', '走近看看']) {
    await next(page, name);
  }
  await expect(page.locator('#chapter-two-navigation')).toBeHidden();
  await next(page, '走进第二章');
  await expect(scene(page)).toHaveText('第二章：公示牌');
  await expect(page.locator('#chapter-two-navigation')).toBeVisible();
  await expect(page.locator('#chapter-two')).toContainText('一夜春雨');
  for (const name of ['听长老说', '看看牌面', '看看谁在记账', '走到石台']) await next(page, name);
}

const chapterTwo = page => page.locator('#chapter-two');
const playerMarks = page => chapterTwo(page).getByRole('img', { name: /还没有记录|发货|发石头/ }).first();

async function playNoticeTrades(page, moves, reactions) {
  let balance;
  const prose = chapterTwo(page).locator('.chapter-prose');
  for (const [index, move] of moves.entries()) {
    if (reactions && index > 0) await expect(prose.first()).toContainText(reactions[index - 1]);
    await chapterTwo(page).locator('.notice-character').evaluate(image => image.decode());
    await next(page, new RegExp(`^${move}$`));
    await expect(chapterTwo(page).getByRole('status')).toContainText('双方各添了一格');
    balance = await chapterTwo(page).locator('.notice-wallet').innerText();
    if (reactions && index === moves.length - 1) await expect(prose.last()).toContainText(reactions[index]);
    await chapterTwo(page).locator('.notice-parcel').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await next(page, index < 5 ? '下一位' : '听长老推演');
  }
  await next(page, '推演两个集市');
  return balance;
}

async function finishComparison(page, expected) {
  await next(page, '快进到第四季');
  await expect(chapterTwo(page).getByRole('region', { name: '私下记录' })).toContainText('342');
  await expect(chapterTwo(page).getByRole('region', { name: '公开记录' })).toContainText('420');
  await expect(chapterTwo(page).getByRole('region', { name: '公开记录' })).toContainText('骗子 0 人');
  if (expected) expect(await chapterTwo(page).locator('.market-comparison').innerText()).toBe(expected);
  for (const name of ['合上季账', '等夜色降下', '走到账簿前']) await next(page, name);
}

test('plays the noticeboard, red-ink choice and three actual seal checks', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await enterChapterTwo(page);
  const chapterNav = page.locator('#chapter-two-navigation');
  await chapterNav.locator('summary').click();
  await expect(chapterNav.getByRole('button', { name: '第 6 页，尚未到达' })).toBeDisabled();
  await chapterNav.locator('summary').click();
  await expect(playerMarks(page)).toHaveAccessibleName('还没有记录');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await btn(page, /^发石头$/).evaluate(control => {
    control.click();
    return control.hasAttribute('data-chosen');
  })).toBe(true);
  await expect(playerMarks(page)).toHaveAccessibleName('发石头');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(chapterTwo(page).locator('.notice-wallet')).toHaveText('13 铜币');
  await expect(chapterTwo(page).locator('.wallet-delta')).toHaveText('本笔 +3');
  await next(page, '下一位');
  await expect(scene(page)).toContainText('货郎阿福');
  await expect(chapterTwo(page)).toContainText('他盯着你名字后面的红格');
  await next(page, /^发货$/);
  await expect(chapterTwo(page).getByRole('status')).toContainText('包裹里是石头');
  await expect(chapterTwo(page).locator('.notice-wallet')).toHaveText('12 铜币');
  await next(page, '下一位');

  for (let round = 3; round <= 6; round += 1) {
    await next(page, /^发石头$/);
    await next(page, round < 6 ? '下一位' : '听长老推演');
  }
  await next(page, '推演两个集市');
  await next(page, '下一季度');
  await expect(chapterTwo(page)).toContainText('骗子靠欺负老好人赚了几笔');
  for (let quarter = 2; quarter <= 4; quarter += 1) await next(page, '下一季度');
  const manually = await chapterTwo(page).locator('.market-comparison').innerText();
  await next(page, '重置对照');
  await finishComparison(page, manually);
  await next(page, '刮掉红格，改成绿色');
  await expect(playerMarks(page)).toHaveAccessibleName('发货、发货、发货、发货、发货、发货');
  await next(page, '等到天亮');
  await expect(chapterTwo(page)).toContainText('没人知道是谁动的手');
  for (const name of ['听听长老怎么说', '看看长老的新办法', '看看印纹怎样相接', '翻看封印牌']) await next(page, name);
  const rows = chapterTwo(page).locator('.seal-entries li');
  await expect(rows).toHaveCount(5);
  await expect(chapterTwo(page).getByRole('status')).toContainText('独立末印 · 相合');
  await next(page, '试着改一条');
  await expect(chapterTwo(page).locator('[data-valid="no"]')).toHaveCount(4);
  await expect(rows.nth(1)).toContainText('内容与印不符');
  await next(page, '重算本条');
  await expect(rows.nth(2)).toContainText('前一枚印对不上');
  await next(page, '重算后续封印');
  await expect(chapterTwo(page).getByRole('status')).toContainText('本地链 · 印纹相合');
  await expect(chapterTwo(page).getByRole('status')).toContainText('独立末印 · 对不上');
  await next(page, '复原封印牌');
  await expect(chapterTwo(page).getByRole('status')).toContainText('独立末印 · 相合');
  await next(page, '试着改一条');
  for (const name of ['收起刻刀', '现实对照', '回到夏初的集市']) await next(page, name);
  await expect(chapterTwo(page)).toContainText('牌子前新来的面孔');
  const navHeight = (await nav(page).boundingBox()).height;
  await next(page, '查看上一章目录');
  expect((await nav(page).boundingBox()).height).toBe(navHeight);
  await expect(scene(page)).toHaveText('夏天的第一阵热风');
  await expect(btn(page, '查看上一章目录')).toBeDisabled();
  await expect(btn(page, '查看下一章目录')).toBeEnabled();
  await page.locator('#chapter-navigation summary').click();
  await next(page, '查看下一章目录');
  await expect(page.locator('#chapter-two-navigation')).toHaveAttribute('open', '');
  await next(page, '查看上一章目录');
  await page.locator('#chapter-navigation').getByRole('button', { name: '第 28 页，木牌前' }).click();
  await expect(scene(page)).toHaveText('木牌前');
  await next(page, '走进第二章');
  await expect(scene(page)).toHaveText('第二章：公示牌');
  await expect(errors).toEqual([]);
});

test('preserves a clean public record and reaches summer on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterChapterTwo(page);
  await playNoticeTrades(page, Array(6).fill('发货'), [
    '你名下的第一格还泛着湿光', '一位挎篮的妇人', '下回赶集，你还来吗',
    '挪开了半空的竹篮', '就听见有人叫你的名字', '六个绿格挨得很近',
  ]);
  await chapterTwo(page).getByRole('button', { name: '查看解析' }).click();
  const guide = chartPanel(chapterTwo(page));
  await expect(guide).toContainText('每轮配对也相同');
  await guide.getByRole('button', { name: '下一步' }).click();
  await expect(guide).toContainText('公示牌上');
  await next(page, '下一季度');
  await expect(guide).toContainText('公示牌上');
  await guide.getByRole('button', { name: '下一步' }).click();
  await expect(guide).toContainText('第 1 季');
  await guide.getByRole('button', { name: '完成解析' }).click();
  await finishComparison(page);
  await expect(btn(page, '刮掉红格，改成绿色')).toBeDisabled();
  await next(page, '不动它，悄悄离开');
  await expect(chapterTwo(page)).toContainText('你把簿子轻轻合上');
  for (const name of ['等到天亮', '听听长老怎么说', '看看长老的新办法', '看看印纹怎样相接', '翻看封印牌', '试着改一条',
    '收起刻刀', '现实对照', '回到夏初的集市']) await next(page, name);
  await page.locator('#chapter-two-navigation summary').click();
  const content = await page.locator('#main').boundingBox();
  const bar = await nav(page).boundingBox();
  expect(content.y + content.height).toBeLessThanOrEqual(bar.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await next(page, '重玩第二章');
  await expect(scene(page)).toHaveText('第二章：公示牌');
  await page.locator('#chapter-two-navigation summary').click();
  await expect(page.locator('#chapter-two-navigation').getByRole('button', { name: '第 2 页，尚未到达' })).toBeDisabled();
});

const chapterThree = page => page.locator('#chapter-three');

async function enterChapterThree(page) {
  await enterChapterTwo(page);
  const balance = await playNoticeTrades(page, Array(6).fill('发货'));
  await finishComparison(page);
  for (const name of ['不动它，悄悄离开', '等到天亮', '听听长老怎么说', '看看长老的新办法', '看看印纹怎样相接',
    '翻看封印牌', '试着改一条', '收起刻刀', '现实对照', '回到夏初的集市']) await next(page, name);
  await expect(page.locator('#chapter-three-navigation')).toBeHidden();
  await next(page, '走进第三章');
  await expect(scene(page)).toHaveText('第三章：换马甲');
  await expect(page.locator('#chapter-three-navigation')).toBeVisible();
  await chapterThree(page).locator('.notice-scenery').evaluate(image => image.decode());
  await next(page, '去河边打水');
  await expect(chapterThree(page)).toContainText('手背上有一块烧伤的疤');
  await chapterThree(page).locator('.notice-scenery').evaluate(image => image.decode());
  for (const name of ['看那块新木牌', '回到集市', '看看谁在石台前']) await next(page, name);
  await expect(chapterThree(page).locator('.notice-wallet')).toHaveText(balance);
}

async function meetNewcomers(page, moves) {
  const seen = new Set();
  for (let round = 0; round < 4; round += 1) {
    const portrait = chapterThree(page).locator('.notice-character');
    const person = await portrait.getAttribute('data-character');
    await portrait.evaluate(image => image.decode());
    seen.add(person);
    await expect(chapterThree(page).getByRole('complementary')).toContainText('空白');
    const cash = await chapterThree(page).locator('.notice-wallet').innerText();
    const move = moves[person] ?? '发货';
    await next(page, new RegExp(`^${move}$`));
    const result = chapterThree(page).getByRole('status');
    if (move === '拒绝交易') {
      await expect(result).toContainText('包裹没有打开');
      await expect(chapterThree(page).locator('.notice-wallet')).toHaveText(cash);
      await expect(chapterThree(page).getByRole('complementary')).toContainText('空白');
    } else {
      await expect(result).toContainText('这笔交易');
      await chapterThree(page).locator('.notice-parcel').evaluateAll(images =>
        Promise.all(images.map(image => image.decode())));
    }
    await next(page, round === 3 ? '试试怎样对待新人' : '下一位');
  }
  expect(seen).toEqual(new Set(['xiaoman', 'ayin', 'sun-er', 'new-hat']));
}

async function changeDeposit(page, amount) {
  const range = chapterThree(page).getByRole('slider', { name: '开户押金' });
  await range.press('Home');
  for (let index = 0; index < amount; index += 1) await range.press('ArrowRight');
  await expect(range).toHaveValue(String(amount));
}

test('plays identity reset, rejected newcomers and the two genuine deposit curves', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await enterChapterThree(page);
  const thirdNav = page.locator('#chapter-three-navigation');
  await thirdNav.locator('summary').click();
  await expect(thirdNav.getByRole('button', { name: /尚未到达/ }).first()).toBeDisabled();
  await thirdNav.locator('summary').click();
  await meetNewcomers(page, { xiaoman: '拒绝交易', ayin: '发石头' });
  await next(page, '一律拒绝新人');
  for (let season = 1; season <= 4; season += 1) await next(page, '推进一季');
  await expect(chapterThree(page).locator('.cold-quarter')).toHaveCount(4);
  await expect(chapterThree(page).locator('.cold-quarter').last()).toContainText('新人被拒8');
  await readGuide(chapterThree(page), ['诚实新人进场 0 人、被拒 8 人', '诚实新人也进不来']);
  await next(page, '去看看小满');
  await expect(chapterThree(page)).toContainText('第二天，他开始站在台前');
  await next(page, '再过几天');
  await expect(chapterThree(page)).toContainText('第四天，石台空了');
  await next(page, '去集市口找长老');
  await chapterThree(page).locator('.notice-scenery').evaluate(image => image.decode());
  await next(page, '试着定一笔押金');
  await changeDeposit(page, 3);
  await changeDeposit(page, 4);
  await expect(chapterThree(page).locator('.deposit-stats')).toContainText('总财富964');
  await expect(chapterThree(page).locator('.deposit-signal')).toContainText('集市财富增加');
  await next(page, '查看解析');
  const depositGuide = chapterThree(page).getByRole('region', { name: '图表解析' });
  await expect(depositGuide).toContainText('现在是 4 铜币');
  await depositGuide.getByRole('button', { name: '下一步' }).click();
  await expect(depositGuide).toContainText('诚实新人');
  await depositGuide.getByRole('button', { name: '下一步' }).click();
  await expect(depositGuide).toContainText('共 964 铜币');
  await depositGuide.getByRole('button', { name: '完成解析' }).click();
  await expect(depositGuide).toBeHidden();
  await expect(chapterThree(page).locator('.deposit-signal')).toBeEmpty();
  await chapterThree(page).getByText('看看木匣里的钱去了哪儿').click();
  await expect(chapterThree(page)).toContainText('两笔都发货后取回 4 枚');
  await next(page, '到夜里看看');
  await expect(chapterThree(page)).toContainText('这盏灯，照不了整条街');
  const nightScene = chapterThree(page).locator('[data-scene="watch-post"] > img');
  await expect(nightScene).toHaveCount(1);
  await expect(nightScene).toHaveAttribute('src', /\/level-three\/watch-post\.webp$/);
  await nightScene.evaluate(image => image.decode());
  await next(page, '试试漏查时的押金');
  await changeDeposit(page, 6);
  await expect(chapterThree(page)).toContainText('预期罚没 3 枚');
  await changeDeposit(page, 7);
  await expect(chapterThree(page).locator('.deposit-stats')).toContainText('总财富836');
  await expect(chapterThree(page).locator('.deposit-note')).toContainText('没有进来');
  const capture = chapterThree(page).getByRole('combobox', { name: '查获概率' });
  await capture.selectOption('25');
  await readGuide(chapterThree(page), ['从 50% 换到 25%', '平均会被罚没 1.75 枚', '同一档押金下']);
  await capture.selectOption('50');
  await next(page, '以这档押金结算');
  await expect(chapterThree(page)).toContainText('最高点在押金 7 枚');
  await next(page, '读现实对照');
  await expect(chapterThree(page)).toContainText('女巫攻击');
  await next(page, '听镇口的车轮声');
  await chapterThree(page).locator('.notice-scenery').evaluate(image => image.decode());
  await next(page, '望向镇口');
  await expect(chapterThree(page)).toContainText('镇口传来车轮声');
  await thirdNav.locator('summary').click();
  await thirdNav.getByRole('button', { name: /页，开户押金$/ }).click();
  await expect(chapterThree(page).getByRole('slider')).toBeDisabled();
  await expect(chapterThree(page).getByRole('slider')).toHaveValue('4');
  expect(errors).toEqual([]);
});

test('supports trusting newcomers, low detection and chapter replay at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterChapterThree(page);
  await meetNewcomers(page, {});
  await next(page, '给所有新人机会');
  await next(page, '看到第四季');
  await expect(chapterThree(page).locator('.cold-quarter').last()).toContainText('换名行骗10');
  for (const name of ['去看看小满', '再过几天', '去集市口找长老', '试着定一笔押金', '到夜里看看', '试试漏查时的押金']) {
    await next(page, name);
  }
  await chapterThree(page).getByLabel('查获概率').selectOption('25');
  await changeDeposit(page, 10);
  await expect(chapterThree(page)).toContainText('预期罚没 2.5 枚');
  const footer = await nav(page).boundingBox();
  const body = await page.locator('#main').boundingBox();
  expect(body.y + body.height).toBeLessThanOrEqual(footer.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await next(page, '以这档押金结算');
  await expect(chapterThree(page)).toContainText('还拿得起押金的换名者');
  for (const name of ['读现实对照', '听镇口的车轮声', '望向镇口', '重玩第三章']) await next(page, name);
  await expect(scene(page)).toHaveText('第三章：换马甲');
  await expect(btn(page, '查看上一章目录')).toBeEnabled();
});


const chapterFour = page => page.locator('#chapter-four');
const cabinetRule = (page, label) => chapterFour(page).getByRole('checkbox', { name: label, exact: true });

async function enterChapterFour(page) {
  await enterChapterThree(page);
  await meetNewcomers(page, {});
  for (const name of [
    '给所有新人机会', '看到第四季', '去看看小满', '再过几天', '去集市口找长老', '试着定一笔押金',
    '到夜里看看', '试试漏查时的押金', '以这档押金结算', '读现实对照', '听镇口的车轮声', '望向镇口',
  ]) await next(page, name);
  await expect(page.locator('#chapter-four-navigation')).toBeHidden();
  await next(page, '走进第四章');
  await expect(scene(page)).toHaveText('布商');
  for (const name of ['看看围观的人', '去酒棚看看', '去铁匠铺找长老', '等天亮', '坐到柜门前']) {
    await chapterFour(page).locator('.cabinet-stage img').evaluate(image => image.decode());
    await next(page, name);
  }
}

async function reachOrder(page, expectedWaiting) {
  await next(page, '看看第一季的账');
  await expect(chapterFour(page).getByRole('table').locator('tbody tr')).toHaveCount(2);
  await next(page, '看看磨洋工');
  await expect(chapterFour(page)).toContainText(expectedWaiting);
  await expect(chapterFour(page).locator('.feedback-note')).toContainText('挑战一');
  await chapterFour(page).locator('.cabinet-stage img').evaluate(image => image.decode());
  await next(page, '记下第二季的账');
  await next(page, '推进至第三季');
  await next(page, '看看布商的大单');
  await expect(chapterFour(page).locator('.cabinet-order')).toBeHidden();
  await expect(chapterFour(page).locator('.feedback-note')).toContainText('挑战二');
}

async function finishCabinet(page) {
  for (const name of ['记下第四季的账', '推进至第五季', '听听长老的评语']) await next(page, name);
  await expect(scene(page)).toHaveText('长老的评语');
}

test('chapter four locks the engraving and allows a new cabinet after a failed rule set', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await enterChapterFour(page);
  const fourth = page.locator('#chapter-four-navigation');
  await expect(fourth).toBeVisible();
  await expect(cabinetRule(page, '超时退款')).toBeDisabled();
  await expect(chapterFour(page).getByRole('cell', { name: '−1 / +3' })).toBeVisible();
  await next(page, '部署并封柜');
  await fourth.locator('summary').click();
  await expect(fourth.getByRole('button', { name: /尚未到达/ }).first()).toBeDisabled();
  await fourth.getByRole('button', { name: /页，柜门上的字$/ }).click();
  await expect(cabinetRule(page, '托管 + 验货')).toBeDisabled();
  await expect(cabinetRule(page, '托管 + 验货')).not.toBeChecked();
  await next(page, '回看封条');
  await reachOrder(page, '十一笔买卖没有开张');
  await next(page, '揭开包裹');
  await expect(scene(page)).toHaveText('空了的车');
  await expect(chapterFour(page).locator('.cabinet-order')).toContainText('被骗子取走');
  await expect(chapterFour(page).locator('.cabinet-numbers')).toContainText('布商 −6 / 对方 +6');
  await chapterFour(page).locator('[data-scene="empty-cart"] img').evaluate(image => image.decode());
  await finishCabinet(page);
  await expect(chapterFour(page)).toContainText('失守，绸缎被取走');
  await expect(chapterFour(page).locator('.feedback-note')).toContainText('本次规则过松');
  await expect(btn(page, '读现实对照')).toBeHidden();

  await next(page, '另铸一只铁柜');
  await expect(cabinetRule(page, '托管 + 验货')).toBeEnabled();
  await fourth.locator('summary').click();
  await expect(fourth.getByRole('button', { name: /尚未到达/ })).toHaveCount(13);
  await fourth.locator('summary').click();
  await cabinetRule(page, '托管 + 验货').press('Space');
  await next(page, '只来一包');
  await expect(chapterFour(page).getByRole('status')).toContainText('锁在柜中');
  await readGuide(chapterFour(page), ['只来一包', '没有刻超时退款', '另收力钱 1 枚']);
  await next(page, '部署并封柜');
  await reachOrder(page, '第三天，十一件');
  await next(page, '听柜门的动静');
  await expect(chapterFour(page).locator('.cabinet-order')).toContainText('原卷退回');
  await finishCabinet(page);
  await expect(chapterFour(page)).toContainText('失守，11 件货仍冻结');
  await chapterFour(page).getByText('比一比历次封柜').click();
  await expect(chapterFour(page).getByRole('table', { name: '每只柜从 120 铜币开市' }).locator('tbody tr')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('chapter four compares costly and passing cabinets and reaches the tea cup on mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await enterChapterFour(page);
  await expect(chapterFour(page).locator('.feedback-note')).toContainText('五季财富须每季增长');
  for (const rule of ['托管 + 验货', '超时退款', '违约罚没']) await cabinetRule(page, rule).check();
  await next(page, '货遇石头');
  await expect(chapterFour(page).getByRole('status')).toContainText('3 枚履约保证金赔给你');
  await expect(chapterFour(page).getByRole('status')).toContainText('力钱 5 铜币');
  await next(page, '部署并封柜');
  await reachOrder(page, '没有剩下一件');
  await next(page, '听柜门的动静');
  await expect(chapterFour(page).locator('.cabinet-numbers')).toContainText('布商 +3 / 对方 −3');
  await expect(chapterFour(page).locator('.feedback-note')).toContainText('挑战二已守住');
  await finishCabinet(page);
  await expect(chapterFour(page)).toContainText('财富增长 0 / 5 季');
  await expect(chapterFour(page).locator('.feedback-note')).toContainText('本次力钱过高');
  await readGuide(chapterFour(page), ['先看两次挑战', '第 1 季普通买卖添了 32 枚', '每次封柜都从 120 枚开市']);
  await expect(chapterFour(page)).toContainText('柜子太贵了');
  await next(page, '另铸一只铁柜');

  await cabinetRule(page, '违约罚没').uncheck();
  await next(page, '只来一包');
  await expect(chapterFour(page).getByRole('status')).toContainText('退回原主');
  await next(page, '部署并封柜');
  await reachOrder(page, '没有剩下一件');
  await next(page, '听柜门的动静');
  await expect(chapterFour(page).locator('.cabinet-order')).toContainText('原卷退回');
  await chapterFour(page).locator('[data-scene="returned-silk"] img').evaluate(image => image.decode());
  await finishCabinet(page);
  await expect(chapterFour(page)).toContainText('财富增长 5 / 5 季 · 力钱共 116 铜币');
  await expect(chapterFour(page).getByRole('cell', { name: '188', exact: true })).toBeVisible();
  await expect(chapterFour(page).locator('.feedback-note')).toContainText('已通关');
  await expect(btn(page, '另铸一只铁柜')).toHaveCount(0);
  await next(page, '读现实对照');
  await expect(chapterFour(page)).toContainText('预言机或仲裁');
  await next(page, '往公示牌那边走');
  await chapterFour(page).locator('[data-scene="tea"] img').evaluate(image => image.decode());
  await next(page, '再看一眼');
  await expect(scene(page)).toHaveText('杯边的钱袋');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const footer = await nav(page).boundingBox();
  const body = await page.locator('#main').boundingBox();
  expect(body.y + body.height).toBeLessThanOrEqual(footer.y);
  await next(page, '重玩第四章');
  await expect(scene(page)).toHaveText('布商');
  await expect(btn(page, '查看上一章目录')).toBeEnabled();
});


const chapterFive = page => page.locator('#chapter-five');
const finale = page => page.locator('#chapter-finale');

async function setRange(scope, name, value) {
  const range = scope.getByRole('slider', { name, exact: true });
  await range.press('Home');
  const minimum = Number(await range.getAttribute('min'));
  for (let position = minimum; position < value; position += 1) await range.press('ArrowRight');
  await expect(range).toHaveValue(String(value));
}

async function enterChapterFive(page) {
  await enterChapterFour(page);
  for (const rule of ['托管 + 验货', '超时退款']) await cabinetRule(page, rule).check();
  await next(page, '部署并封柜');
  await reachOrder(page, '没有剩下一件');
  await next(page, '听柜门的动静');
  await finishCabinet(page);
  await next(page, '读现实对照');
  await next(page, '往公示牌那边走');
  await next(page, '再看一眼');
  await expect(page.locator('#chapter-five-navigation')).toBeHidden();
  await next(page, '走进第五章');
  await expect(scene(page)).toHaveText('记账先生的最后一页');
  await chapterFive(page).locator('img').evaluate(image => image.decode());
}

async function prepareConsensus(page) {
  await next(page, '等等记账先生');
  await next(page, '听长老说磨石');
  await expect(btn(page, '验石')).toBeHidden();
  await next(page, '试磨一石');
  await expect(chapterFive(page).getByRole('status')).toContainText('余数 13');
  await next(page, '磨到命中');
  await next(page, '验石');
  await expect(chapterFive(page).getByRole('status')).toContainText('验算通过');
  await next(page, '看看做这门活的人');
  for (const name of ['老算盘', '懒书生', '袖中人']) {
    await next(page, name);
    await chapterFive(page).locator('.finale-profile img').evaluate(image => image.decode());
    await expect(btn(page, name)).toHaveAttribute('aria-pressed', 'true');
  }
  await next(page, '拨一拨报酬和罚没');
  await expect(chapterFive(page)).toContainText('抄书的人越来越多');
  await setRange(chapterFive(page), '每页报酬', 5);
  await setRange(chapterFive(page), '违规罚没', 4);
  await expect(chapterFive(page)).toContainText('商人每季净收益 +14 铜币');
  await expect(chapterFive(page).locator('.finale-legend')).toHaveText('老算盘懒书生袖中人未入场');
  await expect(chapterFive(page).locator('.recorder-key')).toContainText('逐页核验');
  await readGuide(chapterFive(page), ['保证金就是 8 枚', '末季有', '净收益是 +14 枚']);
  await next(page, '试试袖中人的拐点');
  await chapterFive(page).getByRole('button', { name: '查看解析' }).click();
  const threshold = chartPanel(chapterFive(page));
  await expect(threshold).toContainText('三分之一拐点');
  await threshold.getByRole('button', { name: '下一步' }).click();
  await expect(threshold).toContainText('从 7 席到 8 席');
  await threshold.getByRole('button', { name: '下一步' }).click();
  await expect(threshold).toContainText('从 4 个候选名额开场');
  await next(page, '从八席开场');
  await expect(threshold).toContainText('从 8 个候选名额开场');
  await threshold.getByRole('button', { name: '完成解析' }).click();
  await expect(chapterFive(page).getByRole('table')).toContainText('8/24 席');
  await next(page, '从四席开场');
  await next(page, '看看谁在多雇人');
  await expect(chapterFive(page).locator('.feedback-note')).toContainText('一成的记账工作量');
  await next(page, '试试单号上限');
  await next(page, '立下两成上限');
  await expect(chapterFive(page).getByRole('table')).toContainText('51%');
  await next(page, '给不同买卖定页数');
}

async function playFiveSeasons(page, defend) {
  if (defend) await chapterFive(page).getByRole('checkbox', { name: '每份记账权缴纳真实成本' }).check();
  await expect(chapterFive(page).locator('.feedback-note')).toContainText(defend ? '满足要求，可以通关' : '未满足要求');
  await next(page, '按这套规矩开账');
  await chapterFive(page).locator('[data-scene="snow"] img').evaluate(image => image.decode());
  await next(page, '公布第一季的两摞账');
  await expect(chapterFive(page).getByRole('region', { name: '两条有效账' })).toBeVisible();
  await next(page, '看完五季');
  await expect(chapterFive(page)).toContainText(defend ? '付款保留' : '付款撤回');
  await expect(chapterFive(page).locator('.finale-branch[data-winner="true"] h3')).toContainText(defend ? '公开账' : '私下账');
  await expect(chapterFive(page).locator('.finale-branch[data-winner="true"] .finale-pages li').nth(1)).toHaveAccessibleName(defend
    ? '付款页保留在正式账上' : '正式账采用此页，大单付款被省略');
  await next(page, '合上五季账本');
}

async function enterFinale(page) {
  await expect(page.locator('#chapter-finale-navigation')).toBeHidden();
  for (const name of ['读记账的现实对照', '听听长老的话', '接过木箱', '走进终章']) await next(page, name);
  await expect(scene(page)).toHaveText('开春');
  await finale(page).locator('img').evaluate(image => image.decode());
  await next(page, '摆上石台');
}

test('plays chapters one through five, compares a losing fork and a valid defense, then reaches the ending', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await enterChapterFive(page);
  await prepareConsensus(page);
  await readGuide(chapterFive(page), ['第 5 季，大庄家手里有', '本实验中最终追过的概率', '至少要留下 10 笔']);
  await playFiveSeasons(page, false);
  await expect(chapterFive(page).locator('.feedback-note')).toContainText('未通关');
  await expect(btn(page, '读记账的现实对照')).toBeHidden();
  await next(page, '重定记账规矩');
  await expect(chapterFive(page).getByRole('slider', { name: '每页报酬' })).toHaveValue('5');
  await chapterFive(page).getByRole('checkbox', { name: '每份记账权缴纳真实成本' }).check();
  const preflight = chapterFive(page).locator('.feedback-note');
  await expect(preflight).toContainText('满足要求，可以通关');
  await chapterFive(page).getByRole('button', { name: '查看解析' }).click();
  const guide = chartPanel(chapterFive(page));
  await guide.getByRole('button', { name: '下一步' }).click();
  await setRange(chapterFive(page), '大单确认', 6);
  await expect(guide).toContainText('大单要等 6 页');
  await expect(chapterFive(page).locator('.show-probability-change.chart-guide-target')).toBeVisible();
  await guide.getByRole('button', { name: '下一步' }).click();
  await setRange(chapterFive(page), '小单确认', 4);
  await expect(preflight).toContainText('未达标 · 每季小单 8／12 笔');
  await expect(guide).toContainText('每季预计留下 8 笔');
  await expect(chapterFive(page).locator('.metric-change.chart-guide-target')).toBeVisible();
  await guide.getByRole('button', { name: '完成解析' }).click();
  await setRange(chapterFive(page), '小单确认', 2);
  await playFiveSeasons(page, true);
  await expect(scene(page)).toHaveText('这回，账守住了');
  await expect(chapterFive(page).locator('.feedback-note')).toContainText('已通关');
  await enterFinale(page);
  await next(page, '按这些规矩开市');
  await next(page, '推进一季度');
  await expect(finale(page)).toContainText('1 / 6 季');
  await readGuide(finale(page), ['新商人至今带来的', '本季扣掉新来的本金后', '没有计入双方发货']);
  await next(page, '看到第 6 季');
  await next(page, '看看集市走到了哪里');
  await expect(scene(page)).toHaveText('集市崩溃');
  await expect(finale(page).locator('.feedback-note')).toContainText('低于一成半');
  await next(page, '重新布置集市');
  await finale(page).getByRole('checkbox', { name: /托管/ }).check();
  await next(page, '按这些规矩开市');
  await next(page, '看到第 6 季');
  await next(page, '看看集市走到了哪里');
  await expect(scene(page)).toHaveText('集市萧条');
  await expect(finale(page).locator('.feedback-note')).toContainText('件冻货');
  await next(page, '走到雾里');
  await expect(finale(page)).toContainText('一个背着木箱的人');
  await finale(page).locator('[data-scene="return"] img').evaluate(image => image.decode());
  await next(page, '回到封面');
  await expect(btn(page, '开始游戏')).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile sandbox compares a failed challenge with its retry and preserves earlier chapters', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await enterChapterFive(page);
  await prepareConsensus(page);
  await playFiveSeasons(page, true);
  await enterFinale(page);
  const action = btn(page, '按这些规矩开市');
  await expect(finale(page).locator('.feedback-note')).toContainText('再改一条');
  await finale(page).getByRole('spinbutton', { name: '老好人' }).fill('20');
  await expect(action).toBeDisabled();
  await finale(page).getByLabel('集市场景').selectOption('cheats');
  await expect(finale(page).locator('.feedback-note')).toContainText('谁能查到旧记录');
  await finale(page).getByLabel('集市场景').selectOption('broker');
  await expect(finale(page).locator('.feedback-note')).toContainText('记账权的真实成本');
  await finale(page).getByLabel('集市场景').selectOption('goods');
  await expect(finale(page).locator('.feedback-note')).toContainText('给等不到另一包的货定个退回时限');
  await expect(finale(page).getByRole('spinbutton', { name: '老好人' })).toBeDisabled();
  await action.click();
  await next(page, '看到第 6 季');
  await next(page, '看看集市走到了哪里');
  await expect(finale(page)).toContainText('本场挑战未达成');
  await next(page, '重新布置集市');
  await finale(page).getByLabel('账本', { exact: true }).selectOption('ink');
  await setRange(finale(page), '开户押金', 5);
  await finale(page).getByRole('checkbox', { name: /托管/ }).check();
  await finale(page).getByRole('checkbox', { name: /超时退款/ }).check();
  await next(page, '按这些规矩开市');
  await next(page, '看到第 6 季');
  await finale(page).getByText('各季账目与见闻', { exact: true }).click();
  await expect(finale(page)).toContainText('铁柜把 4 件没人接的货退给原主');
  const contentBounds = await page.locator('#main').boundingBox();
  const navBounds = await nav(page).boundingBox();
  expect(contentBounds.y + contentBounds.height).toBeLessThanOrEqual(navBounds.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await next(page, '看看集市走到了哪里');
  await expect(scene(page)).toHaveText('集市繁荣');
  await expect(finale(page)).toContainText('本场挑战已达成');
  await expect(finale(page)).toContainText('收摊时柜里没有冻货');
  await expect(finale(page).getByRole('table', { name: '同一个集市的历次结果' }).locator('tbody tr')).toHaveCount(2);
  await next(page, '走到雾里');
  await next(page, '重新布置集市');
  await expect(finale(page).getByLabel('集市场景')).toHaveValue('goods');
  await expect(btn(page, '查看上一章目录')).toBeEnabled();
});

test('plays interaction cues and keeps sound muted after reload', async ({ page }) => {
  await page.addInitScript(() => {
    window.playedWaveforms = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.playedWaveforms.push(this.type);
      return start.apply(this, args);
    };
  });

  await page.goto('/');
  await page.locator('#start').click();
  const sound = page.getByRole('button', { name: '音效', exact: true });
  const waveforms = () => page.evaluate(() => window.playedWaveforms);
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(waveforms).toEqual(['sine', 'sine']);
  await sound.click();
  await page.locator('#next').click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  expect(await waveforms()).toEqual(['sine', 'sine']);

  await page.reload();
  await page.locator('#start').click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  expect(await waveforms()).toEqual([]);
  await sound.focus();
  await page.keyboard.press('Space');
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(waveforms).toEqual(['sine']);
  for (let step = 0; step < 4; step += 1) await page.locator('#next').click();
  await page.locator('#ship').click();
  await expect.poll(async () => (await waveforms()).slice(-2)).toEqual(['triangle', 'sine']);
});

test('loops music across pages and remembers its own toggle', async ({ page }) => {
  await page.goto('/');
  const track = page.locator('#background-music');
  const music = page.getByRole('button', { name: '音乐', exact: true });
  const sound = page.getByRole('button', { name: '音效', exact: true });
  const playing = () => track.evaluate(audio => !audio.paused && audio.currentTime > 0);

  expect(await track.evaluate(audio => audio.paused && audio.loop)).toBe(true);
  await page.locator('#start').click();
  await expect.poll(playing).toBe(true);
  const position = await track.evaluate(audio => audio.currentTime);
  await page.locator('#next').click();
  await expect.poll(() => track.evaluate(audio => audio.currentTime)).toBeGreaterThan(position);

  await sound.click();
  await expect.poll(playing).toBe(true);
  await music.click();
  await expect(music).toHaveAttribute('aria-pressed', 'false');
  expect(await track.evaluate(audio => audio.paused)).toBe(true);

  await page.reload();
  await page.locator('#start').click();
  await expect(music).toHaveAttribute('aria-pressed', 'false');
  expect(await track.evaluate(audio => audio.paused)).toBe(true);
  await music.click();
  await expect.poll(playing).toBe(true);
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test('plays the four seasonal phrases over the running music and restores the mix', async ({ page }) => {
  test.setTimeout(45_000);
  await page.addInitScript(() => {
    window.seasonPlays = [];
    document.addEventListener('playing', event => {
      if (event.target.id === 'season-music') window.seasonPlays.push(event.target.currentSrc);
    }, true);
  });

  await enterChapterFive(page);
  const bed = page.locator('#background-music');
  const cue = page.locator('#season-music');
  const music = page.getByRole('button', { name: '音乐', exact: true });
  const sound = page.getByRole('button', { name: '音效', exact: true });
  const seasons = () => page.evaluate(() => window.seasonPlays.map(src => src.match(/season-([a-z]+)/)?.[1]));

  await expect.poll(seasons).toEqual(['spring', 'summer', 'autumn', 'winter']);
  await expect.poll(() => bed.evaluate(audio => audio.volume)).toBeLessThan(.25);
  await sound.click();
  expect(await cue.evaluate(audio => !audio.paused && !audio.loop)).toBe(true);
  await next(page, '等等记账先生');
  const before = await bed.evaluate(audio => audio.currentTime);
  await expect.poll(() => cue.evaluate(audio => audio.ended), { timeout: 6500 }).toBe(true);
  await expect.poll(() => bed.evaluate(audio => audio.volume)).toBeCloseTo(.45);
  expect(await bed.evaluate(audio => !audio.paused && audio.currentTime > 0)).toBe(true);
  expect(await bed.evaluate(audio => audio.currentTime)).not.toBe(before);
  await expect.poll(seasons).toHaveLength(4);

  await next(page, '重开本关');
  await expect.poll(seasons).toHaveLength(5);
  await music.click();
  expect(await cue.evaluate(audio => audio.paused)).toBe(true);
  expect(await bed.evaluate(audio => audio.paused)).toBe(true);
  await next(page, '等等记账先生');
  await next(page, '重开本关');
  expect(await cue.evaluate(audio => audio.paused)).toBe(true);
  expect(await seasons()).toHaveLength(5);
});
