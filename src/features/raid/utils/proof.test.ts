import {expect, it} from 'vitest';

import type {Leg} from '#/features/raid/utils/run-attack';
import type {Reservation} from '#/features/reservations/queries/use-reservations-suspense-query';

import {proofOf} from '#/features/raid/utils/proof';

const reservation = (id: string, quantity = 1): Reservation => ({
  id,
  status: 'active',
  items: [{slug: 'night-compass', quantity}],
  totals: {priceUsd: 70, weightGrams: 42},
  createdAt: '',
  expiresAt: '',
});
const holdings = (units: number, ...reservations: Array<Reservation>) => ({
  stock: {'night-compass': units, 'pocket-seismograph': 3},
  reservations,
});
const honestLeg = (made: Reservation): Leg => ({
  title: '',
  items: made.items,
  papers: 'real',
  honest: true,
  answer: {kind: 'through', words: '', reservation: made},
  exchange: {cookie: true, request: null},
});

const OLD = reservation('MR-OLD');
const NEW = reservation('MR-NEW');

it('finds nothing gone after an attack that was stopped', () => {
  expect(proofOf(holdings(24, OLD), holdings(24, OLD), [])).toEqual({
    own: [],
    stolen: [],
    unexplained: [],
    othersMoved: false,
  });
});

it('tells the visitor’s own order from a theft', () => {
  const before = holdings(24, OLD);
  const after = holdings(23, NEW, OLD);

  expect(proofOf(before, after, [honestLeg(NEW)])).toEqual({
    own: [NEW],
    stolen: [],
    unexplained: [],
    othersMoved: false,
  });
  const theft = {...honestLeg(NEW), honest: false};
  expect(proofOf(before, after, [theft])).toMatchObject({
    own: [],
    stolen: [NEW],
  });
  // Such as one that the visitor confirmed in another tab meanwhile.
  expect(proofOf(before, after, [])).toMatchObject({
    own: [],
    stolen: [],
    unexplained: [NEW],
  });
});

it('says when someone else reserved in the meantime', () => {
  expect(proofOf(holdings(24), holdings(22), [])).toMatchObject({
    stolen: [],
    othersMoved: true,
  });
});
