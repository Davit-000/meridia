import {ask, assistant, expect, testWithAi} from './site';

/**
 * Backs the first finding on the page for the TensorPass team. A failure after
 * an upgrade of AI Connect means good news, and a finding to take out.
 */
testWithAi(
  'the model still reads that a refused call waits for approval',
  async ({page, browser}) => {
    // Notes down every request that AI Connect sends to the wallet.
    await page.addInitScript(() => {
      const asked: Array<string> = [];
      Object.assign(window, {askedOfAi: asked});
      window.addEventListener('aiwallet:announce', (event) => {
        const wallet = (
          event as CustomEvent<{
            request: (method: string, ...rest: Array<unknown>) => unknown;
          }>
        ).detail;
        const {request} = wallet;
        if (Object.hasOwn(wallet, 'noted')) return;
        Object.assign(wallet, {
          noted: true,
          request: (method: string, ...rest: Array<unknown>) => {
            if (method === 'chat') asked.push(JSON.stringify(rest[0]));
            return request.call(wallet, method, ...rest);
          },
        });
      });
    });
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write']);
    const panel = assistant(page);
    await page.goto('/reservations');
    await ask(page, 'Reserve three pace rangefinders');
    await panel.getByRole('button', {name: 'Confirm with a passkey'}).click();
    await page.getByRole('button', {name: 'Copy the link'}).click();
    await expect(page.getByRole('button', {name: 'Copied'})).toBeVisible();
    const link = await page.evaluate(() => navigator.clipboard.readText());

    const other = await browser.newContext({
      extraHTTPHeaders: {'cf-connecting-ip': '2001:db8:1::6'},
    });
    const phone = await other.newPage();
    await phone.goto(link);
    await phone.getByRole('button', {name: 'Refuse'}).click();
    await page
      .getByRole('dialog', {name: 'The second person refused'})
      .getByRole('button', {name: 'Close'})
      .first()
      .click();
    await expect(
      panel.getByRole('region', {name: 'A second person decides'}),
    ).toContainText('The second person refused');

    await ask(page, 'Compare instruments for a river');
    await expect(panel).toContainText('is the lightest');
    const last = await page.evaluate(() =>
      (window as unknown as {askedOfAi: Array<string>}).askedOfAi.at(-1)!,
    );
    expect(last).toContain('Compare instruments for a river');
    expect(last).toContain('This action is waiting for approval by');
    expect(last).not.toMatch(/refused/i);
  },
);
