import {chromium, expect} from '@playwright/test';

const origin = new URL(process.env.FOLDSCOPE_URL || 'http://127.0.0.1:5180').origin;
const browser = await chromium.launch({
  channel: 'msedge', headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});
const page = await browser.newPage({
  baseURL: origin, viewport: {width: 1440, height: 1000}, reducedMotion: 'reduce'
});
const errors = [], checks = [];
page.on('pageerror', error => errors.push(error.message));
await page.route('**/*', route =>
  new URL(route.request().url()).origin === origin ? route.continue() : route.abort());

// Use the rendered controls and keyboard only, with no application state injected.
const find = selector => page.locator(selector);
async function activate(selector) {
  await find(selector).focus();
  await page.keyboard.press('Enter');
}

try {
  await page.goto('/');
  await expect(find('.opening-title .title-word')).toHaveCount(4);
  await expect(find('.opening-title button')).toHaveAccessibleName('折叠之间，生命成形。');
  expect(await find('.hero-structure').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
  })).toBe(true);
  await activate('.tidal-enter');
  await expect(find('.home-stage')).toHaveClass(/intro-entered/);
  await expect(find('.story-title button')).toHaveAccessibleName('肌肉如何储存氧气？');
  const vertical = find('.story-title .word-2 .word-face span');
  await expect(vertical).toHaveText(['如', '何']);
  const [top, bottom] = await vertical.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
  expect(Math.abs(top.x - bottom.x)).toBeLessThan(1);
  expect(bottom.y).toBeGreaterThanOrEqual(top.bottom);
  checks.push('Four-part title leaves the model interactive and keeps the story question readable in order');
  await page.keyboard.press('PageDown');
  const buttons = find('.probe-keys button');
  await expect(buttons).toHaveCount(21, {timeout: 15000});
  await find('.probe-keys [aria-pressed=true]').focus();
  await page.keyboard.press('ArrowDown');
  await expect(buttons.nth(18)).toBeFocused(); // 31 + 7 = 38
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(buttons.nth(12)).toBeFocused();
  await expect(find('.probe-keys [aria-pressed=true]')).toHaveText('R');
  await expect(find('.probe-readout [role=status]')).toContainText('ARG · 32');
  await expect(find('.probe-marker')).toBeVisible({timeout: 30000});
  await expect(find('.probe-marker')).toHaveText('32');
  await page.keyboard.press('Tab');
  await expect(find('.probe-model')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(find('.canvas-caption')).toContainText('INTERACTIVE 3D', {timeout: 45000});
  await expect(find('.molecular-canvas canvas')).toBeVisible();
  await expect(find('.residue')).toHaveCount(154);
  await expect(find('.selected-residue')).toHaveCount(1);
  await expect(find('.selected-residue')).toHaveAttribute('title', /^R32 · pLDDT /);
  checks.push('Opening → arrow-key selection and 3D preview → lab highlights only myoglobin R32');

  await activate('#main-navigation [href="/proteins"]');
  const search = find('.catalog-search input');
  await expect(find('#library-results')).toHaveAttribute('aria-busy', 'false', {timeout: 15000});
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await page.keyboard.type('P02144');
  await expect(find('.atlas-key-tip')).toContainText('打开词条', {timeout: 15000});
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(origin + '/proteins/P02144');
  await expect(find('main h1')).toContainText('肌红蛋白');
  await activate('.back-link');
  await expect(search).toHaveValue('P02144');
  await expect(find('#library-results a[href="/proteins/P02144"]')).toBeVisible({timeout: 15000});
  checks.push('Atlas shortcut → single-result Enter → detail → filtered atlas');

  await page.setViewportSize({width: 390, height: 844});
  await activate('.mobile-menu');
  await expect(find('#main-navigation a[aria-current=page]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(find('.mobile-menu')).toHaveAttribute('aria-expanded', 'false');
  await expect(find('.mobile-menu')).toBeFocused();
  await expect(find('#main-navigation')).toBeHidden();
  checks.push('Mobile menu Escape closes navigation and restores focus');

  await activate('.mobile-menu');
  await activate('#main-navigation [href="/learn"]');
  await activate('.folio-index [href="/learn/dna"]');
  await activate('.folio-jump [href="#observe"]');
  await expect(find('.folio-jump [href="#observe"]')).toHaveAttribute('aria-current', 'location');
  await expect(find('#observe .task-link')).toBeInViewport();
  await activate('.folio-toolbar a');
  await page.reload();
  await expect(find('.folio-trail a')).toHaveAttribute('href', '/learn/dna#observe');
  await activate('.folio-trail a');
  await expect(find('#observe')).toBeFocused();
  await expect(find('#observe .task-link')).toBeInViewport();
  await activate('.folio-completion button');
  await expect(find('.folio-completion button')).toHaveAttribute('aria-pressed', 'true');
  await activate('.folio-toolbar a');
  await expect(find('.folio-trail a')).toHaveAttribute('href', '/learn/protein');
  await expect(find('.folio-index em')).toHaveCount(1);
  await activate('.folio-index [href="/learn/dna"]');
  await activate('.folio-completion button');
  await expect(find('.folio-completion button')).toHaveAttribute('aria-pressed', 'false');
  await activate('.folio-toolbar a');
  await expect(find('.folio-progress')).toContainText('0 / 6');
  await expect(find('.folio-index em')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  checks.push('Mobile observation shortcut, resume after reload, mark read, next unread and undo');

  expect(errors).toEqual([]);
  console.log(JSON.stringify({status: 'PASS', origin, checks}, null, 2));
} catch (error) {
  console.error({url: page.url(), checks, errors});
  throw error;
} finally {
  await browser.close();
}
