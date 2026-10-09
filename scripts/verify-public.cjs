const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.TEST_URL || 'https://altogrow-ir.github.io/oekakibattle/';
const KEY = 'drawing-battle-arena.characters.v1';

(async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.BROWSER_CHANNEL || 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('requestfailed', r => errors.push(`${r.url()}: ${r.failure()?.errorText}`));
    page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    fs.mkdirSync('qa-output', { recursive: true });
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'キャラクターを描く', exact: true }).click();
    await page.getByRole('textbox', { name: 'キャラクター名' }).pressSequentially('公開確認勇者', { delay: 70 });
    const box = await page.locator('canvas').boundingBox();
    await page.mouse.move(box.x + box.width * .65, box.y + box.height * .5);
    await page.mouse.down();
    for (let i = 1; i <= 40; i++) {
      const angle = i / 40 * Math.PI * 2;
      await page.mouse.move(box.x + box.width * (.5 + .15 * Math.cos(angle)), box.y + box.height * (.5 + .15 * Math.sin(angle)));
    }
    await page.mouse.up();
    await page.reload();
    await page.getByRole('button', { name: 'キャラクターを描く', exact: true }).click();
    assert.equal(await page.getByRole('textbox', { name: 'キャラクター名' }).inputValue(), '公開確認勇者');
    await page.waitForFunction(() => document.querySelector('canvas').getContext('2d').getImageData(0, 0, 512, 512).data.some((v, i) => i % 4 === 3 && v > 0));
    await page.getByRole('button', { name: 'ステータス解析', exact: true }).click();
    await page.getByRole('button', { name: 'キャラクター登録', exact: true }).click();
    const initial = await page.evaluate(key => JSON.parse(localStorage.getItem(key))[0], KEY);
    assert.equal(initial.name, '公開確認勇者');
    await page.getByRole('button', { name: 'CPUと対戦', exact: true }).click();
    assert((await page.locator('.cpu-style-hint').innerText()).includes('ゆっくり練習型'));
    await page.getByRole('button', { name: 'よわい', exact: true }).click();
    await page.getByRole('button', { name: 'バトル開始', exact: true }).click();
    await page.locator('.guard-button').click();
    assert.equal(await page.getByRole('img', { name: '防御中の盾' }).count(), 1);
    await page.locator('.cpu-charge-track').waitFor({ timeout: 20000 });
    const attack = page.getByRole('button', { name: /こうげき。/ });
    for (let i = 0; i < 8; i++) await attack.click();
    await page.locator('.special-button:enabled').waitFor();
    await page.locator('.special-button').click();
    assert.equal(await page.locator('.combat-effect--interrupt').count(), 1);
    for (const width of [320, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (let i = 0; i < 220 && await attack.count(); i++) {
      await attack.click(); await page.waitForTimeout(100);
    }
    await page.getByRole('button', { name: '同じ相手と再戦', exact: true }).waitFor();
    assert.equal(await page.locator('#battle-result h2').innerText(), '勝利！');
    const grown = await page.evaluate(key => JSON.parse(localStorage.getItem(key))[0], KEY);
    assert.deepEqual(grown.defeatedCpuIds, ['cpu-lv-5']);
    assert.equal(grown.id, initial.id);
    await page.screenshot({ path: 'qa-output/public-result-mobile.png', fullPage: true });
    await page.getByRole('button', { name: '同じ相手と再戦', exact: true }).click();
    assert.equal(await page.locator('.fighter-guard, .combat-effect, .cpu-charge-track').count(), 0);
    await page.getByRole('button', { name: '準備へ戻る', exact: true }).click();
    await page.getByRole('button', { name: 'ホームへ', exact: true }).click();
    await page.reload();
    assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key))[0], KEY), grown);
    await page.getByRole('button', { name: 'キャラクター一覧', exact: true }).click();
    await page.getByRole('heading', { name: '公開確認勇者', exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS public URL: drawing/draft restore/registration, CPU style, guard, special interruption, victory/medal, rematch, growth reload, 320/390/430/1280px, HTTP/console/page errors');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
