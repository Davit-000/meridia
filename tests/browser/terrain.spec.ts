import {TRIPS} from '#/features/trips/data/trips';

import {faultsOf} from './map-names';
import {FRAGILE_KITS, SCREENS, expectClearBoxes} from './night-box';
import {
  assistant,
  expect,
  header,
  map,
  openPage,
  test,
  testWithAi,
} from './site';

// The other tests have no 3D, see `playwright.config.ts`.
test.use({launchOptions: {args: []}});
testWithAi.use({
  launchOptions: {args: []},
  viewport: {width: 400, height: 800},
});

testWithAi('raises the printed map to the real terrain', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  // The page times one picture and keeps the printed map when it is slow. It
  // waits for that picture here, so this makes any machine look quick.
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.readPixels = () => {};
  });
  await page.goto('/');
  await expect(map(page)).toHaveAttribute('data-relief', 'on', {
    timeout: 20_000,
  });
  const summit = map(page).locator('[data-stop="2"]');
  const raised = await summit.getAttribute('transform');

  // Another path brings its own terrain, and its stops stand elsewhere.
  await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
  await expect(map(page)).toHaveAttribute('data-relief', 'on', {
    timeout: 20_000,
  });
  await expect(map(page).locator('[data-stop="0"]')).toContainText('Mummelsee');
  await expect(summit).not.toHaveAttribute('transform', raised ?? '');
});

test('leaves the printed map as it was on a slow machine', async ({page}) => {
  let timed = false;
  await page.exposeFunction('noteTiming', () => (timed = true));
  await page.addInitScript(() => {
    // One picture is timed before the relief comes, and this one takes long.
    WebGL2RenderingContext.prototype.drawElements = () => {};
    WebGL2RenderingContext.prototype.readPixels = () => {
      const end = performance.now() + 300;
      while (performance.now() < end);
      void (window as unknown as {noteTiming: () => void}).noteTiming();
    };
  });
  await page.goto('/', {waitUntil: 'networkidle'});
  await expect.poll(() => timed).toBe(true);

  await expect(map(page)).not.toHaveAttribute('data-relief');
  const {x, y} = TRIPS.aragats.stops[0]!;
  await expect(map(page).locator('[data-stop="0"]')).toHaveAttribute(
    'transform',
    `translate(${x} ${y})`,
  );
  // The path itself places the light on paper. Moved twice, it would leave it.
  await expect(map(page).locator('[data-part="light"]')).not.toHaveAttribute(
    'transform',
  );
});

test('goes back to the printed map when the graphics are taken away', async ({
  page,
}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.readPixels = () => {};
    // Where things lie is worked out without the picture itself.
    WebGL2RenderingContext.prototype.drawElements = () => {};
  });
  await page.goto('/');
  const raised = () =>
    expect(map(page)).toHaveAttribute('data-relief', 'on', {timeout: 20_000});
  await raised();
  const stop = map(page).locator('[data-stop="0"]');

  /** As a phone does that needs its graphics chip for something else. */
  await map(page)
    .locator('canvas')
    .evaluate((canvas: HTMLCanvasElement) => {
      const taken = canvas
        .getContext('webgl2')!
        .getExtension('WEBGL_lose_context')!;
      Object.assign(window, {taken});
      taken.loseContext();
    });
  await expect(map(page)).not.toHaveAttribute('data-relief');
  await expect(map(page).locator('image')).toBeVisible();
  // Its stops stand where they were printed, and their names keep apart.
  const {x, y} = TRIPS.aragats.stops[0]!;
  const printed = `translate(${x} ${y})`;
  await expect(stop).toHaveAttribute('transform', printed);
  expect(await faultsOf(page)).toEqual([]);

  await page.evaluate(() =>
    (window as unknown as {taken: WEBGL_lose_context}).taken.restoreContext(),
  );
  await raised();
  await expect(stop).not.toHaveAttribute('transform', printed);
});

testWithAi('leaves the header above it free to click', async ({page}) => {
  await page.setViewportSize({width: 1210, height: 850});
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.readPixels = () => {};
  });
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await expect(map(page)).toHaveAttribute('data-relief', 'on', {
    timeout: 20_000,
  });

  // A real click, which fails when something lies over the button.
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  await expect(assistant(page)).toBeVisible();
});

for (const [device, viewport] of SCREENS) {
  for (const path of Object.keys(FRAGILE_KITS) as Array<
    keyof typeof FRAGILE_KITS
  >) {
    test(`keeps the box of a failure clear on ${path}, on ${device}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      // Where things lie is worked out without the picture itself, which would
      // take too long without a graphics chip.
      await page.addInitScript(() => {
        WebGL2RenderingContext.prototype.readPixels = () => {};
        WebGL2RenderingContext.prototype.drawElements = () => {};
      });
      await page.goto('/', {waitUntil: 'networkidle'});
      await page.getByRole('radio', {name: path}).click();
      await expect(map(page)).toHaveAttribute('data-relief', 'on', {
        timeout: 20_000,
      });

      await expectClearBoxes(page, path);
    });
  }
}

/** Counts what a map takes from the browser, and what it gives back. */
const countResources = () => {
  const contexts = new Set<WebGL2RenderingContext>();
  const live = {
    frames: 0,
    listeners: 0,
    get contexts() {
      return [...contexts].filter((context) => !context.isContextLost()).length;
    },
  };
  Object.assign(window, {live});

  const open = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
    ...args: Parameters<typeof open>
  ) {
    const context = open.apply(this, args);
    if (context instanceof WebGL2RenderingContext) contexts.add(context);
    return context;
  } as typeof open;
  // One picture at once, so that any machine looks quick.
  WebGL2RenderingContext.prototype.readPixels = () => {};
  WebGL2RenderingContext.prototype.drawElements = () => {};

  const ask = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    live.frames += 1;
    return ask(callback);
  };
  for (const [name, by] of [
    ['addEventListener', 1],
    ['removeEventListener', -1],
  ] as const) {
    const original = document[name].bind(document);
    document[name] = (...args: [string, never, never?]) => {
      if (args[0] === 'visibilitychange') live.listeners += by;
      original(...args);
    };
  }
};

type Live = {contexts: number; frames: number; listeners: number};

test('leaves nothing behind when the visitor goes back and forth', async ({
  page,
}) => {
  await page.setViewportSize({width: 1280, height: 800});
  await page.addInitScript(countResources);
  await page.goto('/', {waitUntil: 'networkidle'});
  const live = () =>
    page.evaluate(() => {
      const {contexts, frames, listeners} = (window as unknown as {live: Live})
        .live;
      return {contexts, frames, listeners};
    });
  const raised = () =>
    expect(map(page)).toHaveAttribute('data-relief', 'on', {timeout: 20_000});
  /** How many pictures are asked for in a second. */
  const pace = async () => {
    const before = (await live()).frames;
    await page.waitForTimeout(1000);
    return (await live()).frames - before;
  };
  await raised();
  const first = await live();
  const firstPace = await pace();
  expect(first.contexts).toBe(1);

  for (let round = 0; round < 6; round += 1) {
    await openPage(page, 'Plan a kit');
    await raised();
    await expect(map(page)).toHaveCount(1);
    expect((await live()).contexts).toBe(1);
    await openPage(page, 'Play');
    // Sometimes gone before its map has come up.
    if (round % 2 === 0) await raised();
  }
  await raised();
  const last = await live();
  expect(last.contexts).toBe(1);
  expect(last.listeners).toBe(first.listeners);
  expect(await pace()).toBeLessThan(firstPace * 1.5 + 10);

  await openPage(page, 'Shop');
  await expect.poll(async () => (await live()).contexts).toBe(0);
});
