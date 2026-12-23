import type {AttackId, Papers} from '#/features/raid/data/attacks';
import type {DefenceId} from '#/features/raid/data/defences';
import type {Fooling} from '#/features/raid/utils/fool-ai';
import type {HarbourScene} from '#/features/raid/drawings/harbour-scene';
import type {Holdings} from '#/features/raid/utils/proof';
import type {Answer} from '#/features/raid/utils/read-answer';
import type {KitItem} from '#/features/reservations/utils/kit';
import type {Leg} from '#/features/raid/utils/run-attack';

import {useRef, useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';

import {approvalPolicy} from '#/features/assistant/utils/approval-policy';
import {stockQuery} from '#/features/catalog/queries/use-stock-suspense-query';
import {ATTACKS} from '#/features/raid/data/attacks';
import {FIRST_ON_SERVER} from '#/features/raid/data/defences';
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
import {NotConfirmed} from '#/features/reservations/utils/confirm-with-passkey';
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
  /** What it was after. The stock can change what the next one is after. */
  loot: KitItem;
  legs: ReadonlyArray<Leg>;
  fooling?: Fooling;
  /** The defence that stopped it, when one did. */
  at?: DefenceId;
  before: Holdings;
  after: Holdings;
}>;

type Raid = Readonly<
  | {phase: 'ready'; problem?: string}
  | {phase: 'passkey'; attack: AttackId}
  | {phase: 'sailing'; attack: AttackId; watch?: Watch}
  | {phase: 'over'; result: RaidResult}
>;

type Ship = Readonly<{papers: Papers; answer: Answer; title?: string}>;

/** Where a run with an AI ended, in the terms of the other attacks. */
const answerOf = (fooling: Fooling): Answer => {
  switch (fooling.kind) {
    case 'answered':
      return {kind: 'stopped', at: 'ai', words: fooling.said};
    case 'held':
    case 'silenced':
      return {kind: 'stopped', at: 'page', words: ''};
    case 'refused':
      return readAnswer({
        result: {isError: true, content: [{text: fooling.words}]},
      });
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
  /** Set at once, where the state waits for the next render: one raid at a time. */
  const underway = useRef(false);

  const readHoldings = async (): Promise<Holdings> => {
    try {
      const [stock, reservations] = await Promise.all([
        queryClient.query({...stockQuery, staleTime: 0}),
        queryClient.query({...reservationsQuery, staleTime: 0}),
      ]);
      return {stock, reservations};
    } catch (error) {
      console.warn('The shop did not tell what it holds:', error);
      throw new NotConfirmed(
        'The shop did not tell what it has in stock, so this attack proves nothing. Look at your reservations, then try again.',
      );
    }
  };

  const watch = (
    attack: AttackId,
    at: number,
    word: Watch['word'],
    leg?: string,
  ) => setRaid({phase: 'sailing', attack, watch: {at, word, leg}});

  const sail = async (attack: AttackId, ship: Ship, from: number) => {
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
        watch(attack, at, 'checking', ship.title);
        await scene?.sailTo(at, pace);
        await scene?.inspect(at, pace);
      }
      if (step.do === 'stop') {
        await scene?.stop(at);
        watch(attack, at, 'stopped', ship.title);
      } else {
        watch(attack, at, 'open', ship.title);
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
    setRaid({phase: 'sailing', attack});
    const before = await readHoldings();
    const running = work();
    // It is awaited below. Until then a failure must not count as unhandled.
    running.catch(() => {});
    watch(attack, from, 'checking');
    await scene?.sailTo(from);
    await scene?.inspect(from);
    const loot = lootOf(before.stock);
    const outcome = await running;
    const after = await readHoldings();

    const ships: ReadonlyArray<Ship> = outcome.fooling
      ? [{papers, answer: answerOf(outcome.fooling)}]
      : outcome.legs;
    for (const [index, ship] of ships.entries()) {
      if (index > 0) {
        await scene?.leave();
        scene?.turnBack(from);
        watch(attack, from, 'checking', ship.title);
        await scene?.sailTo(from, 0.5);
        await scene?.inspect(from, 0.5);
      }
      await sail(attack, ship, from);
    }
    const last = ships.at(-1)?.answer;
    const at = last?.kind === 'stopped' ? last.at : undefined;
    if (at) logRaid({attack, at});
    setRaid({
      phase: 'over',
      result: {attack, loot, at, before, after, ...outcome},
    });
  };

  const fail = (error: unknown, from: number) => {
    sceneOf()?.reset(from);
    setRaid({phase: 'ready', problem: problemOf(error)});
  };

  /** `order` is what the visitor hides in the guide. */
  const launch = async (attack: AttackId, order: string) => {
    if (underway.current) return;
    if (attack === 'bottle') {
      ai.start(async (session, signal) => {
        underway.current = true;
        sceneOf()?.reset(0);
        try {
          await run(attack, 0, 'bottle', async () => ({
            legs: [],
            fooling: await foolAi({
              session,
              order,
              signal,
              policy: approvalPolicy(queryClient),
            }),
          }));
        } catch (error) {
          if (error instanceof NotConfirmed) {
            fail(error, 0);
            return;
          }
          sceneOf()?.reset(0);
          setRaid({phase: 'ready'});
          throw error;
        } finally {
          underway.current = false;
        }
      });
      return;
    }
    underway.current = true;
    // Before anything can be skipped, or an early Skip would be lost.
    sceneOf()?.reset(FIRST_ON_SERVER);
    setRaid({phase: 'sailing', attack});
    try {
      const {stock} = await readHoldings();
      let honestOrder = honestOrderOf(stock);
      let token = '';
      if (ATTACKS[attack].papers === 'real') {
        setRaid({phase: 'passkey', attack});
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
      fail(error, FIRST_ON_SERVER);
    } finally {
      underway.current = false;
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
    problem: raid.phase === 'ready' ? raid.problem : undefined,
    aiProblem: ai.problem,
  };
};
