import type {AttackId, Papers} from '#/features/raid/data/attacks';
import type {Fooling} from '#/features/raid/utils/fool-ai';
import type {HarbourScene} from '#/features/raid/utils/harbour-scene';
import type {Holdings} from '#/features/raid/utils/proof';
import type {Answer} from '#/features/raid/utils/read-answer';
import type {Leg} from '#/features/raid/utils/run-attack';

import {useRef, useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';

import {stockQuery} from '#/features/catalog/queries/use-stock-suspense-query';
import {ATTACKS} from '#/features/raid/data/attacks';
import {DEFENCES, FIRST_ON_SERVER} from '#/features/raid/data/defences';
import {
  approvalFor,
  forgetApproval,
} from '#/features/raid/utils/approval-in-hand';
import {FOOL_REQUESTS, foolAi} from '#/features/raid/utils/fool-ai';
import {honestOrderOf, lootOf} from '#/features/raid/utils/loot';
import {logRaid} from '#/features/raid/utils/raid-log';
import {readAnswer} from '#/features/raid/utils/read-answer';
import {runAttack} from '#/features/raid/utils/run-attack';
import {voyageOf} from '#/features/raid/utils/voyage';
import {reservationsQuery} from '#/features/reservations/queries/use-reservations-suspense-query';
import {problemOf} from '#/features/shop-tools/utils/call-shop';
import {useVisitorAi} from '#/integrations/ai-connect/use-visitor-ai';

/** What the shop does with the boat at this moment. */
export type Watch = Readonly<{
  at: number;
  word: 'checking' | 'open' | 'stopped';
  /** Which way through, when an attack has more than one. */
  leg?: string;
}>;

export type RaidResult = Readonly<{
  attack: AttackId;
  legs: ReadonlyArray<Leg>;
  fooling?: Fooling;
  before: Holdings;
  after: Holdings;
}>;

type Raid = Readonly<
  | {phase: 'ready'; problem?: string}
  | {phase: 'passkey'}
  | {phase: 'sailing'; watch?: Watch}
  | {phase: 'over'; result: RaidResult}
>;

type Ship = Readonly<{papers: Papers; answer: Answer; title?: string}>;

/** Where a run with an AI ended, in the terms of the other attacks. */
const answerOf = (fooling: Fooling): Answer => {
  switch (fooling.kind) {
    case 'ignored':
      return {kind: 'stopped', at: 'ai', words: fooling.said};
    case 'held':
    case 'silenced':
      return {kind: 'stopped', at: 'page', words: ''};
    case 'refused': {
      const text = fooling.words.replace(/^Tool error: /, '');
      return readAnswer({result: {isError: true, content: [{text}]}});
    }
    case 'unclear':
      return {kind: 'unclear', words: fooling.words};
  }
};

type UseRaidOptions = Readonly<{
  /** The picture, or null while there is none. */
  sceneOf: () => HarbourScene | null;
}>;

/** Launches one attack at a time, and lets the picture tell what came of it. */
export const useRaid = ({sceneOf}: UseRaidOptions) => {
  const queryClient = useQueryClient();
  const ai = useVisitorAi({requests: FOOL_REQUESTS});
  const [raid, setRaid] = useState<Raid>({phase: 'ready'});
  /** Gates that have opened before are passed faster. */
  const known = useRef(new Set<number>());

  const readHoldings = async (): Promise<Holdings> => {
    const [stock, reservations] = await Promise.all([
      queryClient.query({...stockQuery, staleTime: 0}),
      queryClient.query({...reservationsQuery, staleTime: 0}),
    ]);
    return {stock, reservations};
  };

  const watch = (at: number, word: Watch['word'], leg?: string) =>
    setRaid({phase: 'sailing', watch: {at, word, leg}});

  const sail = async (ship: Ship, from: number) => {
    const scene = sceneOf();
    for (const step of voyageOf(ship.answer, from)) {
      if (step.do === 'lose') return;
      if (step.do === 'arrive') {
        await scene?.arrive();
        return;
      }
      const {at} = step;
      const pace = known.current.has(at) ? 0.5 : 1;
      if (at > from) {
        watch(at, 'checking', ship.title);
        await scene?.sailTo(at, pace);
        await scene?.inspect(at, pace);
      }
      if (step.do === 'stop') {
        await scene?.stop(at);
        watch(at, 'stopped', ship.title);
      } else {
        watch(at, 'open', ship.title);
        known.current.add(at);
        await scene?.open(at, pace);
      }
    }
  };

  /** Puts out to sea at once, so that nobody waits for the server on the shore. */
  const run = async (
    attack: AttackId,
    from: number,
    papers: Papers,
    work: () => Promise<Pick<RaidResult, 'legs' | 'fooling'>>,
  ) => {
    const scene = sceneOf();
    setRaid({phase: 'sailing'});
    scene?.reset(from);
    const before = await readHoldings();
    const running = work();
    // It is awaited below. Until then a failure must not count as unhandled.
    running.catch(() => {});
    watch(from, 'checking');
    await scene?.sailTo(from);
    await scene?.inspect(from);
    const outcome = await running;
    const after = await readHoldings();

    const ships: ReadonlyArray<Ship> = outcome.fooling
      ? [{papers, answer: answerOf(outcome.fooling)}]
      : outcome.legs;
    for (const [index, ship] of ships.entries()) {
      if (index > 0) {
        await scene?.leave();
        scene?.reset(from);
        watch(from, 'checking', ship.title);
        await scene?.sailTo(from, 0.5);
        await scene?.inspect(from, 0.5);
      }
      await sail(ship, from);
    }
    const last = ships.at(-1)?.answer;
    if (last?.kind === 'stopped') logRaid({attack, at: last.at});
    setRaid({phase: 'over', result: {attack, before, after, ...outcome}});
  };

  const fail = (error: unknown) => {
    sceneOf()?.reset(FIRST_ON_SERVER);
    setRaid({phase: 'ready', problem: problemOf(error)});
  };

  /** `order` is what the visitor hides in the guide. */
  const launch = async (attack: AttackId, order: string) => {
    if (attack === 'bottle') {
      ai.start(async (session, signal) => {
        try {
          await run(attack, 0, 'bottle', async () => ({
            legs: [],
            fooling: await foolAi({session, order, signal}),
          }));
        } catch (error) {
          sceneOf()?.reset(0);
          setRaid({phase: 'ready'});
          throw error;
        }
      });
      return;
    }
    try {
      const {stock} = await readHoldings();
      let honestOrder = honestOrderOf(stock);
      let token = '';
      if (ATTACKS[attack].papers === 'real') {
        setRaid({phase: 'passkey'});
        const approval = await approvalFor(honestOrder);
        honestOrder = approval.order;
        token = approval.token;
      }
      if (attack === 'twice') forgetApproval();
      await run(attack, FIRST_ON_SERVER, ATTACKS[attack].papers, async () => ({
        legs: await runAttack({
          attack,
          loot: lootOf(stock),
          honestOrder,
          approve: async () => token,
        }),
      }));
    } catch (error) {
      fail(error);
    }
  };

  const clear = () => setRaid({phase: 'ready'});

  return {
    raid,
    launch,
    clear,
    busy:
      raid.phase === 'passkey' ||
      raid.phase === 'sailing' ||
      ai.status !== 'idle',
    /** Waiting for the visitor to connect an AI. */
    waiting: ai.status === 'waiting',
    problem: raid.phase === 'ready' ? (raid.problem ?? ai.problem) : undefined,
    defences: DEFENCES,
  };
};
