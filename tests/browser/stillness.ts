import type {Page} from '@playwright/test';

declare global {
  interface Window {
    shifts?: Array<string>;
    seen?: Array<string>;
  }
}

/**
 * Notes each part that the page moves by itself. Before the page opens. Less
 * than a hair does not count: the site's letters are not quite as wide as those
 * that stand in for them, and can arrive at any time.
 */
export const watchShifts = (page: Page) =>
  page.addInitScript(() => {
    type Shift = PerformanceEntry & {
      hadRecentInput: boolean;
      value: number;
      sources: ReadonlyArray<{node?: Node}>;
    };
    const shifts: Array<string> = [];
    window.shifts = shifts;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<Shift>) {
        if (entry.hadRecentInput || entry.value < 0.001) continue;
        const moved = entry.sources.map(({node}) =>
          node?.textContent?.slice(0, 40),
        );
        shifts.push(`${entry.value.toFixed(4)}: ${moved.join(' | ')}`);
      }
    }).observe({type: 'layout-shift', buffered: true});
  });

/** What has moved until now, once the browser has drawn all that it was told. */
export const shiftsOf = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 3; frame += 1) {
      await new Promise(requestAnimationFrame);
    }
    return window.shifts;
  });

/** Notes what a part of the page says, each time that it says something else. */
export const watchWords = (page: Page, selector: string) =>
  page.evaluate((part) => {
    const seen: Array<string> = [];
    window.seen = seen;
    const look = () => {
      const words = document.querySelector<HTMLElement>(part)?.innerText ?? '';
      if (seen.at(-1) !== words) seen.push(words);
      requestAnimationFrame(look);
    };
    look();
  }, selector);

export const wordsOf = (page: Page) => page.evaluate(() => window.seen ?? []);
