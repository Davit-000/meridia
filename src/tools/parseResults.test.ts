import { describe, expect, it } from 'vitest';
import { toolError } from '@tensorpass/aiconnect';
import type { ChatTurn } from '@tensorpass/aiconnect-react';
import { INSTRUMENTS } from '../catalog/instruments.ts';
import { SEARCH_CATALOG, SEARCH_DOCS } from './definitions.ts';
import { cardsForTurn, toolFailed } from './parseResults.ts';

const altimeter = INSTRUMENTS[0];
const compass = INSTRUMENTS[1];

function turn(answer: string, tools: ChatTurn['tools']): Pick<ChatTurn, 'answer' | 'tools'> {
  return { answer, tools };
}

describe('cardsForTurn', () => {
  it('reads instrument cards from a search result', () => {
    const cards = cardsForTurn(turn('', [{
      call: { id: '1', name: SEARCH_CATALOG, arguments: {} },
      result: JSON.stringify([altimeter, compass]),
    }]));
    expect(cards.map((card) => card.slug)).toEqual(['ridge-altimeter', 'night-compass']);
  });

  it('keeps the cards the answer names, in the order the answer names them', () => {
    const cards = cardsForTurn(turn('The Night Compass is lighter than the Ridge Altimeter.', [{
      call: { id: '1', name: SEARCH_CATALOG, arguments: {} },
      result: JSON.stringify([altimeter, compass]),
    }]));
    expect(cards.map((card) => card.slug)).toEqual(['night-compass', 'ridge-altimeter']);
  });

  it('ignores a failed tool and malformed JSON', () => {
    const cards = cardsForTurn(turn('Nothing found.', [
      { call: { id: '1', name: SEARCH_CATALOG, arguments: {} }, result: toolError('No such instrument') },
      { call: { id: '2', name: SEARCH_DOCS, arguments: {} }, result: 'not json' },
      { call: { id: '3', name: SEARCH_CATALOG, arguments: {} }, result: null },
    ]));
    expect(cards).toEqual([]);
    expect(toolFailed(toolError('No such instrument'))).toBe(true);
  });

  it('reads a doc card from a search result', () => {
    const cards = cardsForTurn(turn('', [{
      call: { id: '1', name: SEARCH_DOCS, arguments: { text: 'calibration' } },
      result: JSON.stringify([{ slug: 'calibration', title: 'Calibration', summary: 'Check before a trip.' }]),
    }]));
    expect(cards).toEqual([
      { kind: 'doc', slug: 'calibration', title: 'Calibration', summary: 'Check before a trip.' },
    ]);
  });
});
