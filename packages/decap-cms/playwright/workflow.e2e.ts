import { authedTest as test, expect, gotoRoute } from './fixtures';

/**
 * dev-test/config.yml sets `publish_mode: editorial_workflow`, so the shell
 * exposes the workflow board at #/workflow.
 */
test.describe('editorial workflow', () => {
  test('renders the workflow board with its status columns', async ({ page }) => {
    await gotoRoute(page, '/workflow');

    await expect(page.getByRole('heading', { name: 'Editorial Workflow' })).toBeVisible();

    for (const column of ['Drafts', 'In Review', 'Ready']) {
      await expect(page.getByRole('heading', { name: column, exact: true })).toBeVisible();
    }

    // On the workflow board the create action is a button (it's a link in the
    // collection list view).
    await expect(page.getByRole('button', { name: /New Post/i })).toBeVisible();
  });

  test('is reachable from the header Workflow link', async ({ page }) => {
    await gotoRoute(page, '/');

    await page.getByRole('link', { name: 'Workflow' }).click();

    await expect(page).toHaveURL(/#\/workflow$/);
    await expect(page.getByRole('heading', { name: 'Editorial Workflow' })).toBeVisible();
  });

  test('publishing leaves the entry opened meanwhile alone', async ({ page }) => {
    const path = '_posts/2026-01-01-ready.md';
    await page.addInitScript(
      ({ path }) => {
        Object.assign(window, {
          repoFilesUnpublished: {
            'posts/2026-01-01-ready': {
              slug: '2026-01-01-ready',
              collection: 'posts',
              status: 'pending_publish',
              diffs: [{
                id: path,
                path,
                originalPath: path,
                newFile: true,
                content: '---\ntitle: Ready post\ndate: 2026-01-01 10:00\n---\nBody',
              }],
              updatedAt: '2026-01-01T10:00:00.000Z',
            },
          },
        });
      },
      { path },
    );
    await gotoRoute(page, '/workflow');
    // The test backend publishes at once; a real one takes seconds. Patched on
    // the class, since the app already has its instance.
    await page.evaluate(() => {
      const backend = Object.getPrototypeOf(
        (window as any).CMS.getBackend('test-repo').init({ media_folder: '_' }, {}),
      );
      const publish = backend.publishUnpublishedEntry;
      backend.publishUnpublishedEntry = function(...args: unknown[]) {
        return new Promise(resolve => ((window as any).finishPublishing = () => resolve(publish.apply(this, args))));
      };
    });

    await page.getByRole('button', { name: 'Publish new entry' }).click({ force: true });
    await page.getByRole('alertdialog').getByRole('button', { name: 'OK' }).click();
    await page.waitForFunction(() => 'finishPublishing' in window);

    await page.getByRole('link', { name: 'Contents' }).click();
    await page.getByRole('link', { name: /This is post # 20/ }).first().click();
    const title = page.locator('[id^="title-field"]').first();
    await expect(title).toHaveValue(/This is post # 20/);
    await title.fill('Typed while publishing');

    await page.evaluate(() => (window as any).finishPublishing());
    await expect(page.getByText('Entry published')).toBeVisible();
    // Give a late reload the time to land.
    await page.waitForTimeout(1000);
    await expect(title).toHaveValue('Typed while publishing');
  });
});
