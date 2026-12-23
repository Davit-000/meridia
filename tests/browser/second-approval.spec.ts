import type {Browser, Page} from '@playwright/test';

import AxeBuilder from '@axe-core/playwright';

import {
  addPasskeyDevice,
  ask,
  assistant,
  expect,
  test,
  testWithAi,
} from './site';

const harbour = (page: Page) => page.getByRole('dialog');

/** Confirms the ready kit on the laptop, and returns the link in its code. */
const askSecondPerson = async (page: Page) => {
  await page.goto('/reservations', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Reserve it with someone'}).click();
  await expect(harbour(page)).toContainText('This kit needs a second person');
  return linkOn(page);
};

const linkOn = async (page: Page) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: new URL(page.url()).origin,
  });
  await harbour(page).getByRole('button', {name: 'Copy the link'}).click();
  await expect(
    harbour(page).getByRole('button', {name: 'Copied'}),
  ).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
};

/** Another browser with cookies of its own, the size of a phone. */
const openPhone = async (browser: Browser, link: string, address: string) => {
  const context = await browser.newContext({
    viewport: {width: 390, height: 844},
    hasTouch: true,
    extraHTTPHeaders: {'cf-connecting-ip': address},
  });
  const phone = await context.newPage();
  await phone.goto(link);
  return phone;
};

const slide = async (phone: Page) => {
  const knob = await phone.locator('[data-slot=slider-thumb]').boundingBox();
  const track = await phone
    .locator('[data-slot=slide-to-confirm]')
    .boundingBox();
  if (!knob || !track) throw new Error('There is nothing to slide');
  const y = knob.y + knob.height / 2;
  await phone.mouse.move(knob.x + knob.width / 2, y);
  await phone.mouse.down();
  await phone.mouse.move(track.x + track.width / 2, y, {steps: 5});
  await phone.mouse.move(track.x + track.width, y, {steps: 5});
  await phone.mouse.up();
};

const reservations = (page: Page) =>
  page.getByRole('main').getByRole('region', {name: /^MR-/});

test('a phone approves, and the laptop finishes by itself', async ({
  page,
  browser,
}) => {
  await addPasskeyDevice(page);
  const link = await askSecondPerson(page);
  const phone = await openPhone(browser, link, '2001:db8:1::1');

  await expect(phone.getByRole('heading', {level: 1})).toHaveText(
    'Someone asks for your approval',
  );
  await expect(phone.getByRole('main')).toContainText('$519');
  await expect(phone.getByRole('table')).toContainText('3 × Night Compass');
  await expect(harbour(page)).toContainText('Someone has it open');
  await expect(reservations(page)).toHaveCount(0);
  const {violations} = await new AxeBuilder({page: phone}).analyze();
  expect(violations).toEqual([]);

  // A tap beside the knob is no slide.
  await phone.locator('[data-slot=slide-to-confirm]').click();
  await expect(phone.getByRole('heading', {level: 1})).toHaveText(
    'Someone asks for your approval',
  );
  await slide(phone);
  await expect(phone.getByRole('heading', {level: 1})).toHaveText(
    'In line. You approved it.',
  );
  await expect(harbour(page)).toContainText('Both lights in line');
  await expect(harbour(page)).toContainText(/MR-[A-Z2-9]{6}/);

  await harbour(page)
    .getByRole('button', {name: 'See your reservations'})
    .click();
  await expect(reservations(page)).toHaveCount(1);
  await expect(reservations(page)).toContainText('Night Compass');

  // Someone else with the same link learns that it is over, and not the kit.
  const late = await openPhone(browser, link, '2001:db8:1::2');
  await expect(late.getByRole('heading', {level: 1})).toHaveText(
    'Someone already approved it',
  );
  await expect(late.getByRole('main')).not.toContainText('$519');
});

test('the browser that asked cannot approve', async ({page}) => {
  await addPasskeyDevice(page);
  const link = await askSecondPerson(page);
  const second = await page.context().newPage();
  await second.goto(link);

  await expect(second.getByRole('heading', {level: 1})).toHaveText(
    'This is your own request',
  );
  await expect(second.getByRole('slider')).toHaveCount(0);
  await expect(harbour(page)).toContainText('This kit needs a second person');
});

test('a phone without a connection sends its answer again', async ({
  page,
  browser,
}) => {
  await addPasskeyDevice(page);
  const phone = await openPhone(
    browser,
    await askSecondPerson(page),
    '2001:db8:1::3',
  );
  await expect(phone.getByRole('slider')).toBeVisible();
  // The laptop is closed meanwhile, and told as soon as it is back.
  await page.goto('about:blank');

  await phone.context().setOffline(true);
  await slide(phone);
  await expect(phone.getByRole('alert')).toContainText('did not arrive');
  await phone.context().setOffline(false);
  await slide(phone);
  await expect(phone.getByRole('heading', {level: 1})).toHaveText(
    'In line. You approved it.',
  );

  await page.goto('/guides');
  await expect(page.getByText(/^Approved, and reserved as MR-/)).toBeVisible();
  await page.getByRole('button', {name: 'View'}).click();
  await expect(reservations(page)).toHaveCount(1);
});

test('the phone sees that the visitor withdrew', async ({page, browser}) => {
  await addPasskeyDevice(page);
  const phone = await openPhone(
    browser,
    await askSecondPerson(page),
    '2001:db8:1::4',
  );
  await expect(harbour(page)).toContainText('Someone has it open');

  await page.keyboard.press('Escape');
  await expect(harbour(page)).toBeHidden();
  await page.getByRole('button', {name: 'Show the code'}).click();
  await harbour(page).getByRole('button', {name: 'Withdraw'}).click();

  await expect(harbour(page)).toContainText('The request is withdrawn');
  await expect(phone.getByRole('heading', {level: 1})).toHaveText(
    'The request was withdrawn',
  );
  await harbour(page).getByRole('button', {name: 'Close'}).first().click();
  await expect(harbour(page)).toBeHidden();
  await expect(reservations(page)).toHaveCount(0);
});

test('someone alone rehearses both sides, and reserves nothing', async ({
  page,
}) => {
  await page.goto('/reservations', {waitUntil: 'networkidle'});
  await expect(
    page.getByRole('region', {name: 'A kit that takes two people'}),
  ).toContainText('The approval in between is AI Connect’s');
  await page.getByRole('button', {name: 'Rehearse both sides here'}).click();
  const phone = harbour(page).getByRole('group', {
    name: 'The second person’s phone',
  });
  // By keyboard this time.
  await phone.getByRole('slider', {name: 'Slide to approve'}).press('End');

  await expect(harbour(page)).toContainText('so nothing is reserved');
  const {violations} = await new AxeBuilder({page}).analyze();
  expect(violations).toEqual([]);
  await harbour(page).getByRole('button', {name: 'End the rehearsal'}).click();
  await expect(harbour(page)).toBeHidden();
  await page.reload();
  await expect(page.getByText('You have none yet')).toBeVisible();
});

test('the link gives nothing away to search engines and previews', async ({
  request,
}) => {
  const response = await request.get('/approve', {
    headers: {accept: 'text/html'},
  });

  expect(response.headers()).toMatchObject({
    'cache-control': 'no-store',
    'x-robots-tag': expect.stringContaining('noindex'),
    'referrer-policy': 'no-referrer',
  });
  expect(await response.text()).toMatch(/<meta name="robots" content="noindex/);
});

testWithAi(
  'the assistant hands a dear kit to a second person, who refuses',
  async ({page, browser}) => {
    const panel = assistant(page);
    await page.goto('/reservations');
    await ask(page, 'Reserve three pace rangefinders');
    await expect(panel).toContainText('AI Connect holds this call');
    await panel.getByRole('button', {name: 'Confirm with a passkey'}).click();
    const window = page.getByRole('dialog', {
      name: 'This kit needs a second person',
    });
    await expect(window).toContainText('$630');
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write'], {
        origin: new URL(page.url()).origin,
      });
    await window.getByRole('button', {name: 'Copy the link'}).click();
    const link = await page.evaluate(() => navigator.clipboard.readText());

    const phone = await openPhone(browser, link, '2001:db8:1::5');
    await phone.getByRole('button', {name: 'Refuse'}).click();
    await expect(phone.getByRole('heading', {level: 1})).toHaveText(
      'You refused it',
    );

    await page
      .getByRole('dialog', {name: 'The second person refused'})
      .getByRole('button', {name: 'Close'})
      .first()
      .click();
    const card = panel.getByRole('region', {name: 'A second person decides'});
    await expect(card).toContainText('The second person refused');
    await expect(panel).toContainText('nothing is reserved yet');
    await expect(reservations(page)).toHaveCount(0);

    await page.getByRole('link', {name: 'Under the hood'}).first().click();
    const activity = page.getByRole('region', {name: 'Activity in this tab'});
    await expect(activity).toContainText('Ask a second person');
    await expect(activity).toContainText('refused');
  },
);
