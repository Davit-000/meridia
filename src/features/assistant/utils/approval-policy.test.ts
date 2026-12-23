import {decideApproval} from '@tensorpass/aiconnect/approval';
import {QueryClient} from '@tanstack/react-query';
import {expect, it} from 'vitest';

import {approvalPolicy} from '#/features/assistant/utils/approval-policy';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

const verdictFor = (name: string, args: Record<string, unknown>) =>
  decideApproval({
    call: {id: '1', name, arguments: args},
    tool: {name, description: '', inputSchema: {}},
    policy: approvalPolicy(new QueryClient()),
    approvedKinds: new Set(),
  }).verdict;

const compasses = (quantity: number) => ({
  items: [{slug: 'night-compass', quantity}],
});

it('asks for a passkey to reserve and a click to cancel', () => {
  expect(verdictFor(TOOL.reserveKit, compasses(1))).toBe('verify');
  expect(verdictFor(TOOL.cancelReservation, {id: 'MR-7K2QXD'})).toBe('ask');
});

it('asks a second person after the passkey above the limit', () => {
  const items = ['night-compass', 'pace-rangefinder', 'ridge-altimeter'].map(
    (slug) => ({slug, quantity: 1}),
  );
  // 70 + 210 + 240 dollars.
  expect(verdictFor(TOOL.reserveKit, {items})).toBe('verifyAndCosign');
  // 210 + 240 dollars.
  expect(verdictFor(TOOL.reserveKit, {items: items.slice(1)})).toBe('verify');
});

it('leaves a kit the shop does not allow to the server', () => {
  expect(verdictFor(TOOL.reserveKit, compasses(5))).toBe('run');
});
