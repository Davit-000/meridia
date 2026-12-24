import {describe, expect, it} from 'vitest';

import {toolWords} from '#/features/assistant/utils/tool-words';

describe('what a tool call did, in words', () => {
  it.each([
    [
      'compare_instruments',
      {slugs: ['stream-thermometer', 'clarity-tube']},
      'Compared Stream Thermometer and Clarity Tube',
    ],
    [
      'compare_instruments',
      {slugs: ['night-compass', 'slope-clinometer', 'ridge-altimeter']},
      'Compared Night Compass, Slope Clinometer and Ridge Altimeter',
    ],
    ['search_instruments', {}, 'Searched the catalog'],
    [
      'search_instruments',
      {
        query: 'wind',
        environment: 'alpine',
        maxPriceUsd: 150,
        batteryFree: true,
        limit: 3,
      },
      'Searched the catalog for “wind”, alpine, up to $150, no battery',
    ],
    ['get_instrument', {slug: 'tide-gauge-mini'}, 'Read Tide Gauge Mini'],
    [
      'search_guides',
      {query: 'cold batteries'},
      'Searched the guides for “cold batteries”',
    ],
    ['list_reservations', {}, 'Read your reservations'],
    [
      'reserve_kit',
      {items: [{slug: 'night-compass', quantity: 2}]},
      'Reserved 2 × Night Compass',
    ],
    [
      'cancel_reservation',
      {id: 'MR-7K2QXD'},
      'Cancelled reservation MR-7K2QXD',
    ],
    ['get_current_page', {}, 'Checked the open page'],
    ['open_page', {page: 'reservations'}, 'Opened Reservations'],
    [
      'open_page',
      {page: 'instrument', slug: 'tide-gauge-mini'},
      'Opened Tide Gauge Mini',
    ],
  ])('%s with %j', (name, args, words) => {
    expect(toolWords({name, arguments: args}, true)).toBe(words);
  });

  it('claims nothing of a call that did not run', () => {
    expect(
      toolWords(
        {
          name: 'reserve_kit',
          arguments: {items: [{slug: 'night-compass', quantity: 1}]},
        },
        false,
      ),
    ).toBe('Reserve 1 × Night Compass');
  });

  it('never shows what a model made up', () => {
    expect(
      toolWords(
        {name: 'get_instrument', arguments: {slug: '<b>telescope</b>'}},
        true,
      ),
    ).toBe('Read an instrument the shop does not have');
    expect(
      toolWords({name: 'compare_instruments', arguments: {slugs: 7}}, true),
    ).toBe('Compared instruments');
    expect(
      toolWords(
        {name: 'open_page', arguments: {page: 'admin', slug: 'x'}},
        true,
      ),
    ).toBe('Opened a page');
  });
});
