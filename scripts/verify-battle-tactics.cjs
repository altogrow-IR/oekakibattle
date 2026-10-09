const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const URL = process.env.TEST_URL || 'http://127.0.0.1:5173/oekakibattle/';
const KEY = 'drawing-battle-arena.characters.v1';

(async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.BROWSER_CHANNEL || 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(URL);
    const balance = await page.evaluate(async () => {
      const b = await import('/oekakibattle/src/utils/battle.ts');
      const stats = { hp: 500, attack: 100, defense: 100, speed: 100, critical: 50 };
      const damage = (attack, defense, hp = 500, extra = {}) => b.calculateDamage({
        attackerStats: { ...stats, attack }, defenderStats: { ...stats, defense },
        attackerLevel: 10, defenderMaxHp: hp, mashBonus: 0, random: () => 0.99, ...extra,
      }).damage;
      return {
        attack: [50, 100, 180, 255].map(value => damage(value, 100)),
        defense: [20, 100, 180, 255].map(value => damage(100, value)),
        crit: [0, 40, 100, 200, 255].map(b.getCriticalChance),
        normal: damage(100, 100), critical: damage(100, 100, 500, { random: () => 0 }),
        cappedGrowth: [100, 180, 255].map(value => damage(value, 20, 100)),
        special: damage(100, 100, 500, { powerMultiplier: b.battleRules.specialMultiplier }),
        guarded: damage(100, 100, 500, { damageMultiplier: b.battleRules.guardMultiplier }),
      };
    });
    const increasing = values => values.every((value, index) => !index || value > values[index - 1]);
    assert(increasing(balance.attack));
    assert(increasing([...balance.defense].reverse()));
    assert(increasing(balance.crit));
    assert(increasing(balance.cappedGrowth));
    assert(balance.critical > balance.normal);
    assert(balance.special > balance.normal);
    assert(balance.guarded <= balance.normal * 0.31);
    console.log('PASS attack/defense/critical growth, soft limit, special and guard damage', balance);

    await page.evaluate(key => {
      const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#2563eb'; ctx.fillRect(50, 40, 150, 170);
      localStorage.setItem(key, JSON.stringify([{ id: 'tactics', name: '作戦勇者', level: 1, exp: 0,
        hpScaleVersion: 2, stats: { hp: 1000, attack: 30, defense: 100, speed: 60, critical: 30 },
        imageDataUrl: canvas.toDataURL() }]));
    }, KEY);
    await page.reload();
    await page.getByRole('button', { name: 'CPUと対戦', exact: true }).click();
    await page.getByRole('button', { name: /Lv.50/ }).click();
    await page.evaluate(() => { Math.random = () => 0.99; });
    await page.clock.install();
    await page.clock.pauseAt(new Date());
    await page.getByRole('button', { name: 'バトル開始', exact: true }).click({ force: true });
    const attack = page.getByRole('button', { name: /こうげき。/ });
    const special = page.locator('.special-button');
    const guard = page.locator('.guard-button');
    const warning = page.locator('.battle-tactic-message');
    const hp = async () => Number((await page.locator('.versus-hp strong').first().innerText()).split('/')[0].trim());
    const cpuHp = async () => Number((await page.locator('.versus-hp strong').last().innerText()).split('/')[0].trim());
    assert(await special.isDisabled());
    for (let index = 0; index < 8; index++) await attack.click({ force: true });
    await page.clock.runFor(600);
    assert(!(await special.isDisabled()));
    await page.clock.runFor(2000);
    assert(!(await special.isDisabled()), 'MAX must remain available while waiting');
    const waitCharge = async () => {
      for (let index = 0; index < 100; index++) {
        if ((await warning.innerText()).includes('大技がくる')) return;
        await page.clock.runFor(100);
      }
      throw Error('CPU did not telegraph a big move');
    };
    await waitCharge();
    fs.mkdirSync('qa-output', { recursive: true });
    for (const width of [320, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      const buttons = await page.locator('.battle-action-row button').evaluateAll(elements => elements.map(e => {
        const r = e.getBoundingClientRect(); return { width: r.width, height: r.height, left: r.left, right: r.right };
      }));
      assert(buttons.every(b => b.width >= 44 && b.height >= 44 && b.left >= 0 && b.right <= width));
      await page.screenshot({ path: `qa-output/tactics-${width}.png`, fullPage: true });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const beforeInterrupt = await hp();
    const enemyBefore = await cpuHp();
    await special.click({ force: true });
    assert((await page.locator('.battle-status-message').innerText()).includes('中断'));
    assert(await cpuHp() < enemyBefore);
    assert(await special.isDisabled());
    await page.clock.runFor(1700);
    // Ordinary attacks can resume, but the cancelled special must never appear.
    assert(!(await page.locator('.battle-status-message').innerText()).includes('CPUの大技'));
    assert(await hp() >= beforeInterrupt - 40);
    assert((await warning.innerText()).includes('ためる'));
    console.log('PASS MAX retention, interrupt cancels pending big move, energy consumed, responsive buttons');

    await waitCharge();
    const beforeGuard = await hp();
    await guard.click({ force: true });
    assert(await guard.isDisabled());
    await page.clock.runFor(1600);
    const guardDamage = beforeGuard - await hp();
    assert(guardDamage > 0 && guardDamage < 30, 'big move should be reduced by guard');
    assert((await page.locator('.battle-status-message').innerText()).includes('軽減'));
    await page.clock.runFor(300);
    assert((await guard.innerText()).includes('回復中'));
    await page.clock.runFor(2100);
    assert(!(await guard.isDisabled()));
    await waitCharge();
    const beforeUnprotected = await hp();
    const nextDuration = Number(await page.locator('.cpu-charge-track').getAttribute('data-duration-ms'));
    await page.clock.runFor(nextDuration + 50);
    assert(beforeUnprotected - await hp() > guardDamage * 2, 'expired guard must not reduce next big move');
    console.log('PASS guard damage reduction, duration, cooldown, and unprotected big move');

    await page.getByRole('button', { name: '準備へ戻る', exact: true }).click({ force: true });
    await page.clock.runFor(6000);
    await page.getByRole('button', { name: 'バトル開始', exact: true }).click({ force: true });
    assert.equal(await hp(), 1000);
    assert(await special.isDisabled());
    assert(!(await guard.isDisabled()));
    assert(!(await warning.innerText()).includes('大技がくる'));
    assert.deepEqual(errors, []);
    console.log('PASS navigation clears pending actions; new battle resets tactics; no console/page errors');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
