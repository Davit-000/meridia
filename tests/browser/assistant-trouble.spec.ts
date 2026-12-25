import {addPasskeyDevice, ask, assistant, expect, header, test} from './site';
import {
  connectTalker,
  offerFreeReplies,
  requestsToAi,
  signInWithoutPlan,
} from './stand-in-ai';

const SEARCH = {
  calls: [['search_instruments', {query: 'compass'}]],
} as const;
const RESERVE = {
  calls: [['reserve_kit', {items: [{slug: 'night-compass', quantity: 1}]}]],
} as const;

test('asks again on the same account after a lookup', async ({page}) => {
  const panel = assistant(page);
  await connectTalker(page, [
    SEARCH,
    {fails: 'provider_down'},
    {content: 'Take the Night Compass.'},
  ]);
  await page.goto('/', {waitUntil: 'networkidle'});
  await ask(page, 'Which compass works at night?');

  await expect(panel.getByRole('alert')).toContainText(
    'is not answering right now',
  );
  await expect(panel).toContainText('Searched the catalog for “compass”');
  await expect(
    panel.getByRole('button', {name: 'Connect your AI'}),
  ).toHaveCount(0);
  // Nobody answered, so nobody is said to have paid.
  await expect(panel).not.toContainText('Meridian paid $0');

  await panel.getByRole('button', {name: 'Ask again'}).click();
  await expect(panel).toContainText('Take the Night Compass.');
  await expect(panel).toContainText(
    'Answered by your account. Meridian paid $0.',
  );
  await expect(panel.getByRole('alert')).toHaveCount(0);
});

test('offers to connect when the free answers end after a lookup', async ({
  page,
}) => {
  const panel = assistant(page);
  await page.goto('/', {waitUntil: 'networkidle'});
  await expect(
    header(page).getByRole('button', {name: 'Connect your AI'}),
  ).toBeVisible();
  await offerFreeReplies(page, 2, [
    {content: 'We have several.'},
    SEARCH,
    {fails: 'free_used'},
  ]);
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  await expect(panel).toContainText('2 free answers left.');
  await ask(page, 'Do you have a compass?');
  await expect(panel).toContainText(
    'Answered by a free model, covered by TensorPass. Meridian paid $0.',
  );
  await expect(panel).toContainText('1 free answer left.');
  await ask(page, 'Which compass works at night?');

  await expect(panel.getByRole('alert')).toBeVisible();
  await expect(panel.getByRole('button', {name: 'Ask again'})).toHaveCount(0);
  await panel.getByRole('button', {name: 'Connect your AI'}).click();
  await expect(
    page.getByRole('dialog', {name: 'Connect your AI'}),
  ).toBeVisible();
  await expect(panel).toContainText('your question goes out on its own');
});

test('looks things up with the last free answer', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/', {waitUntil: 'networkidle'});
  await offerFreeReplies(page, 1, [
    SEARCH,
    {content: 'Take the Night Compass.'},
  ]);
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  await expect(panel).toContainText('1 free answer left.');
  await ask(page, 'Which compass works at night?');

  await expect(panel).toContainText('Searched the catalog for “compass”');
  await expect(panel).toContainText('Take the Night Compass.');
  await expect(panel.getByRole('alert')).toHaveCount(0);
});

test('offers the plans to an account without one, and gives the question back', async ({
  page,
}) => {
  const panel = assistant(page);
  const offer = panel.getByRole('region', {name: 'Your TensorPass plan'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await signInWithoutPlan(page, {
    code: 'free_week_used',
    status: 429,
    subscription: 'none',
  });
  await ask(page, 'Which compass works at night?');

  await expect(panel.getByRole('alert')).toContainText(
    "You have used this week's free answers.",
  );
  await expect(offer).toContainText('Plan One');
  await expect(panel.getByRole('button', {name: 'Ask again'})).toHaveCount(1);
  await expect(
    panel.getByRole('button', {name: 'Connect your AI'}),
  ).toHaveCount(0);

  await offer.getByRole('button', {name: 'Use another AI'}).click();
  await expect(
    page.getByRole('dialog', {name: 'Connect your AI'}),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  // The account is gone and its conversation too. The question is not, and it
  // waits for a press, since free answers could take it otherwise.
  await expect(panel.getByLabel('Ask about an instrument')).toHaveValue(
    'Which compass works at night?',
  );
  await expect(panel.getByRole('log')).toHaveCount(0);
});

test('gives the question back when another sign-in takes over', async ({
  page,
}) => {
  const panel = assistant(page);
  const field = panel.getByLabel('Ask about an instrument');
  const refusing = {code: 'free_week_used', status: 429};
  await page.goto('/', {waitUntil: 'networkidle'});
  await signInWithoutPlan(page, {...refusing, signInId: 'one'});
  await ask(page, 'Which compass works at night?');
  await expect(panel.getByRole('alert')).toBeVisible();

  await signInWithoutPlan(page, {...refusing, signInId: 'two'});
  await expect(field).toHaveValue('Which compass works at night?');
  await expect(panel.getByRole('log')).toHaveCount(0);

  // A new chat is no end of a sign-in, so it brings nothing back.
  await field.press('Enter');
  await expect(panel.getByRole('alert')).toBeVisible();
  await panel.getByRole('button', {name: 'New chat'}).click();
  await expect(panel.getByRole('log')).toHaveCount(0);
  await expect(field).toHaveValue('');
});

test('never asks again for something it may have done', async ({page}) => {
  const panel = assistant(page);
  await addPasskeyDevice(page);
  await connectTalker(page, [RESERVE, {fails: 'provider_down'}]);
  await page.goto('/reservations', {waitUntil: 'networkidle'});
  await ask(page, 'Reserve the Night Compass');
  await panel.getByRole('button', {name: 'Confirm with a passkey'}).click();

  await expect(panel.getByRole('alert')).toBeVisible();
  await expect(panel).toContainText('Reserved 1 × Night Compass');
  await expect(
    panel.getByRole('region', {name: /^Reservation MR-/}),
  ).toHaveCount(1);
  await expect(panel).toContainText('so this is not asked again');
  await expect(panel.getByRole('button', {name: 'Ask again'})).toHaveCount(0);
  expect(await requestsToAi(page)).toBe(2);
  await expect(
    page.getByRole('main').getByRole('region', {name: /^MR-/}),
  ).toHaveCount(1);
});
