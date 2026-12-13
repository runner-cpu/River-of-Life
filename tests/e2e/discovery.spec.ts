import { test, expect, type Page } from '@playwright/test';
import { inquiries } from '../../src/content/inquiries';
import { readFile } from 'node:fs/promises';
import { chapters } from '../../src/content/chapters';
import { species } from '../../src/content/species';
import { questions, reviewHint } from '../../src/content/questions';
import { repeatComparison, repeatComparisonCSV } from '../../src/core/lab-comparison';

test.use({serviceWorkers:'block'});
const saved = (page: Page) => page.evaluate(() => localStorage.getItem('life-museum-save-v1'));

for (const width of [320, 390, 820, 1440]) {
  test(`journey ${width}px keeps all names clear of the title, controls and each other`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    await expect(page.locator('#life-scene .hotspot:visible')).toHaveCount(6);
    await expect(page.locator('#scene-pause')).toBeDisabled();
    const check = () => page.evaluate(() => {
      const stage = document.querySelector('#life-scene')!.getBoundingClientRect();
      const labels = Array.from(document.querySelectorAll('.hotspot'));
      const obstacles = Array.from(document.querySelectorAll('[data-scene-overlay]'));
      return labels.every((el,i) => {
        const a = el.getBoundingClientRect();
        if (a.left < stage.left || a.top < stage.top || a.right > stage.right || a.bottom > stage.bottom || getComputedStyle(el).visibility !== 'visible') return false;
        return [...labels.slice(i+1),...obstacles].every(other => {
          const b = other.getBoundingClientRect();
          return !b.width || !b.height || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        });
      }) && document.documentElement.scrollWidth <= innerWidth;
    });
    await expect.poll(check).toBe(true);
    await page.evaluate(() => document.body.classList.add('projection'));
    await expect.poll(check).toBe(true);
    if (width === 1440) {
      const span = `${(chapters[0].startMya - chapters.at(-1)!.endMya) / 100} 亿年`;
      await expect(page.locator('.welcome h1')).toContainText(span);
      await expect(page.locator('.sidebar-intro')).toContainText(span);
      const [scene, tasks] = await Promise.all([page.locator('.scene-card').boundingBox(), page.locator('.expedition').boundingBox()]);
      expect(scene!.height).toBeCloseTo(tasks!.height,0);
      await expect(page.locator('.scene-live')).toContainText('已减少动态');
    }
  });
}

test('tour labels follow the preview chapter and focus survives the live counter', async ({page}) => {
  await page.setViewportSize({width:320,height:844});
  await page.goto('/');
  await page.clock.install();
  await page.locator('#start-demo').click();
  await page.locator('#take-over').focus();
  await page.clock.fastForward(1000);
  await expect(page.locator('.demo-bar b')).toHaveText('01 / 90 秒');
  await expect(page.locator('#take-over')).toBeFocused({timeout:1500});
  await expect(page.locator('.scene-title h2')).toHaveText(chapters[1].title);
  await expect(page.locator('.scene-title p')).toContainText(chapters[1].range);
  await expect(page.locator('.welcome p')).toContainText('导览');
  await page.keyboard.press('Enter');
  await expect(page.locator('#start-demo')).toBeFocused();
  await expect(page.locator('.scene-title h2')).toHaveText(chapters[0].title);
  await expect(page.locator('.welcome p')).toContainText(chapters[0].name);
  for (const mode of ['journey','lab']) {
    await page.goto(`/#${mode}`);
    await expect(page.locator(`[data-mode="${mode}"]`)).toHaveAttribute('aria-current','page');
    expect(await page.locator('#breadcrumb-current').evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    })).toBe(1);
  }
});

test('jump from a featured specimen into the right inquiry and copy a fresh activity link', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await page.goto('/?personal=omit');
  await page.locator('[data-featured="mosasaurus"]').click();
  await expect(page.locator('.facts')).toContainText(species.find(s => s.id === 'mosasaurus')!.taxonomy);
  await expect(page.locator('#mark-read')).toBeDisabled();
  await page.locator('.copy-link').click();
  await expect(page.getByLabel('手动复制链接')).toHaveValue(new URL('/#species/mosasaurus',page.url()).href);
  await page.locator('#specimen-inquiry').click();
  await expect(page.locator('.inquiry-question h2')).toHaveText(inquiries.find(a => a.speciesId === 'mosasaurus')!.initial.prompt);
  await page.locator('.copy-link').click();
  await expect(page.getByLabel('手动复制链接')).toBeFocused();
  await expect(page.getByLabel('手动复制链接')).toHaveValue(new URL('/#inquiry/sea-and-family',page.url()).href);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-featured="mosasaurus"]')).toBeFocused();
});

test('shared species previews are read-only even for unlocked cards and recover from stale links', async ({page,context}) => {
  await context.grantPermissions(['clipboard-write','clipboard-read']);
  await page.goto('/#species/cyanobacteria');
  await expect(page.getByRole('dialog',{name:'蓝细菌'})).toBeVisible();
  await expect(page.locator('#mark-read')).toBeDisabled();
  await page.locator('#compare-model').click();
  await page.locator('.copy-link').click();
  await expect(page.locator('.exhibit-share [role="status"]')).toContainText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#codex$/);
  await expect(page.locator('#points')).toHaveText('0');
  await page.locator('[data-filter="discovered"]').click();
  await expect(page.locator('.codex-card')).toHaveCount(0);
  await page.goto('/#species/missing');
  await expect(page).toHaveURL(/#journey$/);
  await expect(page.locator('#toasts')).toContainText('没有找到');
});

test('shared inquiry export stays outside the personal ledger and shares no responses', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await page.goto('/#inquiry/feathers-and-evidence');
  await expect(page.locator('.inquiry-question h2')).toHaveText(inquiries[0].initial.prompt);
  const before = await saved(page);
  await page.locator('input[value="2"]').check();
  await page.locator('.inquiry-question button').click();
  await page.locator('#inquiry-text').click();
  await page.locator('#inquiry-continue').click();
  for (const card of inquiries[0].cards) await page.locator(`[data-card="${card.id}"] [data-category="more-information"]`).click();
  await page.locator('#inquiry-show-graph').click();
  await page.locator('#inquiry-transfer').click();
  await page.locator('input[value="0"]').check();
  await page.locator('.inquiry-question button').click();
  await page.locator('#inquiry-explanation').fill('这段文字不随链接分享');
  await page.locator('.copy-link').click();
  await expect(page.getByLabel('手动复制链接')).toHaveValue(page.url());
  const exported = page.waitForEvent('download');
  await page.locator('#inquiry-export-json').click();
  await exported;
  await page.locator('#inquiry-finish').click();
  await expect(page).toHaveURL(/#journey$/);
  expect(await saved(page)).toBe(before);
});

test('catalog combines keywords, chapter and investigation filter with keyboard recovery', async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await page.goto('/#codex');
  await page.locator('[data-filter="inquiry"]').click();
  await expect(page.locator('.codex-card')).toHaveCount(3);
  await page.locator('#codex-search').fill('捕食 海洋');
  await expect(page.locator('[data-codex-id="mosasaurus"]')).toBeVisible();
  await page.locator('#codex-chapter').selectOption('1');
  await page.locator('#clear-filters').press('Enter');
  await expect(page.locator('#codex-search')).toBeFocused();
  await page.locator('[data-example="恐龙 植食"]').click();
  await expect(page.locator('[data-codex-id="stegosaurus"]')).toBeVisible();
  await expect(page.locator('[data-codex-id="mosasaurus"]')).toHaveCount(0);
  await page.locator('#codex-chapter').selectOption('6');
  await page.locator('#codex-search').fill('侏罗纪');
  await expect(page.locator('.codex-card')).toHaveCount(3);
  await expect(page.locator('[data-codex-id="archaeopteryx"]')).toBeVisible();
  await expect(page.locator('[data-codex-id="tyrannosaurus"]')).toHaveCount(0);
  await page.locator('#codex-search').fill('白垩纪');
  await expect(page.locator('[data-codex-id="mosasaurus"]')).toBeVisible();
  await expect(page.locator('[data-codex-id="archaeopteryx"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('without WebGL all six text routes stay available and inactive tools are hidden',async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(this:HTMLCanvasElement, type:string, options?:unknown) {
      return type.startsWith('webgl') ? null : Reflect.apply(get,this,[type,options]);
    } as typeof get;
  });
  await page.goto('/');
  await expect(page.locator('.webgl-message')).toBeVisible();
  await expect(page.locator('.scene-tools')).toBeHidden();
  await expect(page.locator('.hotspot:visible')).toHaveCount(6);
  await page.locator('[data-species="cyanobacteria"]').click();
  await expect(page.locator('#representation')).toHaveText('文字档案');
  await expect(page.locator('#rotate-model')).toBeDisabled();
  await page.locator('#mark-read').click();
  await expect(page.locator('#mark-read')).toHaveText('已阅读');
});

test('repeat comparisons use the completed run even after input edits and reset on a new run', async ({page}) => {
  await page.setViewportSize({width:320,height:820});
  await page.goto('/#lab');
  await page.locator('#comparison-seed').fill('4294967295');
  await page.locator('#comparison-prediction').selectOption('higher');
  await page.locator('#run-comparison').click();
  await page.locator('#drought').press('Home');
  await page.locator('#repeat-comparison').click();
  await page.locator('.repeat-table summary').click();
  const expected = repeatComparison({seed:4294967295,drought:.75,predation:.2,generations:30});
  const differences = await page.locator('.repeat-table tbody td:last-child').allTextContents();
  expect(differences.map(Number)).toEqual(expected.map(row => row.difference));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#comparison-seed').fill('9');
  const downloading = page.waitForEvent('download');
  await page.locator('#export-repeats').click();
  const download = await downloading;
  expect(download.suggestedFilename()).toContain('4294967295');
  expect(await readFile(await download.path(),'utf8')).toBe('\ufeff' + repeatComparisonCSV(expected));
  await page.locator('#run-comparison').click();
  await expect(page.locator('.repeat-table')).toHaveCount(0);
  await expect(page.locator('#export-repeats')).toHaveCount(0);
  await page.locator('#repeat-comparison').click();
  await expect(page.locator('#repeat-summary')).toContainText('相同 10 次');
});

test('shuffled answer feedback follows the original option ID, not the visual position',async ({page}) => {
  await page.goto('/#quiz');
  for (let i=0; i<4; i++) {
    const id = await page.locator('.question-card').getAttribute('data-question-id');
    const q = questions.find(question => question.id === id)!;
    const wrong = (q.correct+1)%4;
    await page.locator(`[data-answer="${wrong}"]`).click();
    await expect(page.locator('.answers .correct')).toContainText(q.options[q.correct]);
    await expect(page.locator('.answers .incorrect')).toContainText(q.options[wrong]);
    await expect(page.locator('#quiz-review')).toHaveText(reviewHint(q,wrong)!);
    await expect(page.locator('#quiz-feedback-heading')).toHaveAttribute('aria-describedby','quiz-review quiz-explanation');
    await page.locator('#next-question').click();
  }
});

test('daily scores can be copied manually without clipboard access and retried', async ({page}) => {
  await page.setViewportSize({width:320, height:760});
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {value: undefined, configurable:true}));
  await page.goto('/#quiz');
  await page.locator('#quiz-tab-daily').click();
  for (let i = 0; i < 5; i++) {
    const id = await page.locator('.question-card').getAttribute('data-question-id');
    const question = questions.find(item => item.id === id)!;
    await page.locator(`[data-answer="${question.correct}"]`).click();
    await page.locator('#next-question').click();
  }
  const copy = page.getByRole('button', {name:'复制成绩码'});
  const score = page.getByLabel('手动复制成绩码');
  await copy.click();
  await expect(score).toHaveValue(/生命长河 .* · 5\/5 · 学习挑战（本地自报成绩）/);
  await expect(score).toBeFocused();
  expect(await score.evaluate((el:HTMLInputElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value:{writeText: async () => { throw new Error('Denied'); }},configurable:true}));
  await copy.click();
  await expect(score).toBeFocused();
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value:{writeText: async () => {}}}));
  await copy.click();
  await expect(score).toBeHidden();
  await expect(page.getByText('成绩码已复制')).toBeVisible();
});
