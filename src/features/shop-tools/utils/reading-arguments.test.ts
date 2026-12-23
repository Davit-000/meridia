import {expect, it} from 'vitest';

import {argumentsFor} from '#/features/shop-tools/utils/reading-arguments';
import {TOOL, ToolInputs} from '#/features/shop-tools/schemas/tool-schemas';

it('drops null from the call of a reading tool, which would refuse it', () => {
  const written = {query: 'wind', category: null, maxPriceUsd: null, limit: 3};
  expect(ToolInputs.searchInstruments.safeParse(written).success).toBe(false);

  const sent = argumentsFor(TOOL.searchInstruments, written);

  expect(sent).toEqual({query: 'wind', limit: 3});
  expect(ToolInputs.searchInstruments.safeParse(sent).success).toBe(true);
});

it.each([TOOL.reserveKit, TOOL.cancelReservation, 'unknown'])(
  'leaves %s as it came, since an approval covers it exactly',
  (name) => {
    const written = {items: [], note: null};

    expect(argumentsFor(name, written)).toBe(written);
  },
);
