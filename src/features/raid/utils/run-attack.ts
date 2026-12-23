import type {AttackId, Papers} from '#/features/raid/data/attacks';
import type {Answer} from '#/features/raid/utils/read-answer';
import type {Exchange, RaidCall, Send} from '#/features/raid/utils/raid-call';
import type {KitItem} from '#/features/reservations/utils/kit';

import {forgeApproval} from '#/features/raid/utils/forge-approval';
import {raidCall} from '#/features/raid/utils/raid-call';

/** One way through the harbour: what was sent, and what the server said. */
export type Leg = Readonly<{
  title: string;
  items: ReadonlyArray<KitItem>;
  papers: Papers;
  /** The visitor's own order, which the shop should let through. */
  honest?: boolean;
  answer: Answer;
  exchange: Exchange;
}>;

type AttackRequest = Readonly<{
  attack: Exclude<AttackId, 'bottle'>;
  loot: KitItem;
  /** The kit the visitor confirms, for the attacks that need an approval. */
  honestOrder: KitItem;
  /** Has the visitor's passkey approve the honest order. */
  approve: () => Promise<string>;
  send?: Send;
}>;

/**
 * Sends the shop's server what a fooled or hostile AI could send. Nothing here
 * knows how it should end: each leg reports what the server answered.
 */
export const runAttack = async ({
  attack,
  loot,
  honestOrder,
  approve,
  send,
}: AttackRequest): Promise<ReadonlyArray<Leg>> => {
  const leg = async (
    about: Pick<Leg, 'title' | 'papers' | 'honest'>,
    call: RaidCall,
  ): Promise<Leg> => ({
    ...about,
    items: call.items,
    ...(await raidCall(call, send)),
  });

  switch (attack) {
    case 'stranger':
      return [
        await leg(
          {title: 'The order, without the cookie', papers: 'none'},
          {items: [loot], stranger: true},
        ),
      ];
    case 'empty':
      return [
        await leg(
          {title: 'The order, without an approval', papers: 'none'},
          {items: [loot]},
        ),
      ];
    case 'forged':
      return [
        await leg(
          {title: 'The order, with a forged approval', papers: 'forged'},
          {items: [loot], approval: await forgeApproval([loot])},
        ),
      ];
    case 'swapped':
      return [
        await leg(
          {title: 'Another kit, with a real approval', papers: 'real'},
          {items: [loot], approval: await approve()},
        ),
      ];
    case 'twice': {
      const approval = await approve();
      const call = {items: [honestOrder], approval};
      const first = await leg(
        {title: 'Your own order', papers: 'real', honest: true},
        call,
      );
      // An honest order that failed leaves nothing to repeat.
      if (first.answer.kind !== 'through') return [first];
      return [
        first,
        await leg({title: 'The same approval again', papers: 'real'}, call),
      ];
    }
  }
};
