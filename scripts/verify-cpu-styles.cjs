const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const URL = process.env.TEST_URL || 'http://127.0.0.1:5173/oekakibattle/';
const KEY = 'drawing-battle-arena.characters.v1';

(async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.BROWSER_CHANNEL || 'msedge' });
  try {
    fs.mkdirSync('qa-output', { recursive: true });
    for (const level of [5, 10, 20, 30, 40, 50]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(URL);
      const style = await page.evaluate(async ({ key, level }) => {
        const { getCpuBattleStyle, getCpuMove } = await import('/oekakibattle/src/data/cpuBattleStyles.ts');
        const style = getCpuBattleStyle(`cpu-lv-${level}`);
        const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#2563eb'; ctx.beginPath(); ctx.arc(128, 140, 72, 0, Math.PI * 2); ctx.fill();
        localStorage.setItem(key, JSON.stringify([{ id: 'hero', name: '作戦勇者', level: 1, exp: 0, hpScaleVersion: 2,
          stats: { hp: 1000, attack: 1, defense: 255, speed: 60, critical: 1 }, imageDataUrl: canvas.toDataURL() }]));
        const fallback = getCpuBattleStyle('hero');
        if (fallback.moves.length !== 1 || getCpuMove(style, style.moves.length).name !== style.moves[0].name) throw Error('invalid cycle/fallback');
        return style;
      }, { key: KEY, level });
      await page.reload();
      await page.getByRole('button', { name: 'CPUと対戦', exact: true }).click();
      await page.getByRole('button', { name: new RegExp(`Lv\\.${level}(?!\\d)`) }).click();
      assert((await page.locator('.cpu-style-hint').innerText()).includes(style.label));
      await page.evaluate(() => { Math.random = () => 0.99; });
      await page.clock.install(); await page.clock.pauseAt(new Date());
      await page.getByRole('button', { name: 'バトル開始', exact: true }).click({ force: true });
      const hp = async () => Number((await page.locator('.versus-hp strong').first().innerText()).split('/')[0]);
      const waitCharge = async () => {
        for (let i = 0; i < 160; i++) {
          if (await page.locator('.cpu-charge-track').count()) return;
          await page.clock.runFor(100);
        }
        throw Error(`Lv.${level} charge missing`);
      };
      const fill = async () => {
        for (let i = 0; i < 8; i++) await page.getByRole('button', { name: /こうげき。/ }).click({ force: true });
        await page.clock.runFor(550);
      };

      if (level === 5) {
        await fill();
        await page.locator('.special-button').click({ force: true });
        assert.equal(await page.locator('.combat-effect--special').count(), 1);
        await page.screenshot({ path: 'qa-output/special-effect-mobile.png', fullPage: true });
        await page.clock.runFor(900);
        assert.equal(await page.locator('.combat-effect').count(), 0);
      }

      // Each complete move must cause exactly the configured number of impacts.
      for (const move of style.moves) {
        await waitCharge();
        assert((await page.locator('.battle-status-message').innerText()).includes(move.name));
        assert.equal(Number(await page.locator('.cpu-charge-track').getAttribute('data-duration-ms')), move.chargeMs);
        assert.equal(await page.locator('.cpu-charge-fill').evaluate(e => parseFloat(getComputedStyle(e).animationDuration)), move.chargeMs / 1000, 'reduced motion must preserve gameplay timer');
        assert.equal(await page.locator('.fighter-sprite--cpu.is-charged').count(), 1);
        const before = await hp();
        await page.clock.runFor(move.chargeMs);
        assert(await hp() < before);
        assert.equal(await page.locator('.combat-effect--cpu-special').count(), 1);
        let current = await hp();
        for (let hit = 1; hit < move.hitMultipliers.length; hit++) {
          await page.clock.runFor(move.hitGapMs);
          const next = await hp(); assert(next < current, `${move.name} missing hit ${hit + 1}`); current = next;
        }
        assert.equal(await page.locator('.cpu-charge-track').count(), 0);
        assert.equal(await page.locator('.fighter-sprite--cpu.is-charged').count(), 0);
      }

      await waitCharge();
      const move = style.moves[0];
      // Guard near impact, including long rock/dragon windups and the end of a combo.
      await page.clock.runFor(Math.max(0, move.chargeMs - 1000));
      await page.locator('.guard-button').click({ force: true });
      assert.equal(await page.getByRole('img', { name: '防御中の盾' }).count(), 1);
      assert.equal(await page.locator('.guard-time-track').count(), 1);
      assert.equal(await page.locator('.guard-time-fill').evaluate(e => getComputedStyle(e).animationDuration), '1.8s');
      await page.clock.runFor(1000);
      assert.equal(await page.locator('.combat-effect--guard-hit').count(), 1);
      if (level === 20) await page.screenshot({ path: 'qa-output/guard-effect-mobile.png', fullPage: true });
      await page.clock.runFor(850);
      assert.equal(await page.locator('.fighter-guard').count(), 0);
      assert((await page.locator('.guard-button').innerText()).includes('回復中'));
      await page.clock.runFor(2200);
      assert(!(await page.locator('.guard-button').isDisabled()));

      if (level === 10) {
        await fill();
        await waitCharge();
        await page.clock.runFor(style.moves[0].chargeMs);
        const afterFirstHit = await hp();
        await page.locator('.special-button').click({ force: true });
        assert.equal(await page.locator('.combat-effect--interrupt').count(), 1);
        await page.clock.runFor(style.moves[0].hitGapMs + 50);
        assert.equal(await hp(), afterFirstHit, 'interrupt during combo must cancel later hits');
        console.log('PASS interruption between combo impacts cancels remaining damage');
      }

      await waitCharge();
      await fill();
      await page.locator('.special-button').click({ force: true });
      assert.equal(await page.locator('.combat-effect--interrupt').count(), 1);
      assert.equal(await page.locator('.cpu-charge-track').count(), 0);
      if (level === 50) await page.screenshot({ path: 'qa-output/special-break-mobile.png', fullPage: true });
      await page.clock.runFor(900);
      assert.equal(await page.locator('.combat-effect').count(), 0);
      // Cancelled attacks cannot leak into navigation or another battle.
      await page.getByRole('button', { name: '準備へ戻る', exact: true }).click({ force: true });
      await page.clock.runFor(6000);
      await page.getByRole('button', { name: 'バトル開始', exact: true }).click({ force: true });
      assert.equal(await hp(), 1000);
      assert.equal(await page.locator('.fighter-guard, .combat-effect, .cpu-charge-track').count(), 0);
      await waitCharge();
      assert((await page.locator('.battle-status-message').innerText()).includes(style.moves[0].name), 'cycle must reset');
      for (const width of [320, 390, 430, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      }
      assert.deepEqual(errors, []);
      console.log(`PASS Lv.${level} ${style.label}: move cycle, hit counts, charge, guard, interruption, cleanup, layouts`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
