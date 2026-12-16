import { authedTest as test, expect, gotoRoute } from './fixtures';

/**
 * The built-in "Code Block" editor component: what is typed in its code editor
 * has to stay there, at the caret, and reach the field's markdown.
 */
test.describe('richtext code block component', () => {
  test('keeps what is typed in the code editor', async ({ page }) => {
    await gotoRoute(page, '/collections/posts');
    await page.getByRole('link', { name: /This is post #/ }).first().click();
    await expect(page).toHaveURL(/#\/collections\/posts\/entries\//);

    await page.locator('[data-slate-editor="true"]').first().click();
    await page.getByRole('button', { name: 'Add Component' }).first().click();
    await page.getByRole('menuitem', { name: 'Code Block' }).click();

    const code = page.locator('[data-slate-editor="true"] .cm-content').first();
    await code.click();
    // Slower than Slate's 100 ms selection throttle, so it gets to act in between.
    await page.keyboard.type('foobar', { delay: 150 });
    await page.keyboard.press('ArrowLeft', { delay: 150 });
    await page.keyboard.type('X', { delay: 150 });
    await expect(code).toHaveText('foobaXr');

    const modeToggle = page.getByText('Markdown', { exact: true }).locator('xpath=..');
    await modeToggle.getByRole('switch').click();
    const rawEditor = modeToggle.locator('xpath=following::*[@role="textbox"][1]');
    await expect(rawEditor).toContainText('foobaXr');
    await expect(rawEditor).toContainText('```');
  });
});
