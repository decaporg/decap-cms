import { authedTest as test, expect } from './fixtures';

/** Caret behaviour of the rich text editor that only a real browser shows. */
test.describe('richtext editing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html#/collections/posts/new');
    await page.locator('[data-slate-editor="true"]').first().click();
  });

  test('the caret moves past a line break, and typing lands where it is', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));

    await page.keyboard.type('ab');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('cd');
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('ArrowLeft');
      // Slate reads the selection from the browser at most every 100 ms.
      await page.waitForTimeout(150);
    }
    await page.keyboard.type('X');

    const lines = page.locator('[data-slate-editor="true"] [data-slate-string]');
    await expect(lines).toHaveText(['abX', 'cd']);
    expect(errors).toEqual([]);
  });

  test('Backspace at the start of a heading merges it into the block before', async ({ page }) => {
    await page.keyboard.type('a');
    await page.keyboard.press('Enter');
    await page.keyboard.type('b');
    await page.keyboard.press('ControlOrMeta+2');
    const editor = page.locator('[data-slate-editor="true"]').first();
    await expect(editor.locator('h2')).toHaveText('b');

    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(150);
    await page.keyboard.press('Backspace');
    await expect(editor.locator('h2')).toHaveCount(0);
    await expect(editor.locator('p')).toHaveText(['ab']);
  });
});
