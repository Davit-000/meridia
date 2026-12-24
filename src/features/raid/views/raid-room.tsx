import type {FC} from 'react';
import type {AttackId} from '#/features/raid/data/attacks';
import type {HarbourScene} from '#/features/raid/drawings/harbour-scene';

import {Suspense, useCallback, useRef, useState} from 'react';
import {useSelector} from '@tanstack/react-store';
import {SailboatIcon} from 'lucide-react';

import {ErrorAlert} from '#/components/common/error-alert';
import {Heading} from '#/components/common/heading';
import {PageSection} from '#/components/common/page-section';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {useStockQuery} from '#/features/catalog/queries/use-stock-query';
import {FULL_STOCK} from '#/features/catalog/utils/search-catalog';
import {StockNotice} from '#/features/catalog/views/stock-notice';
import {ATTACKS, ATTACK_IDS, nextAttack} from '#/features/raid/data/attacks';
import {creditOf, creditTitle} from '#/features/raid/data/credits';
import {
  DEFENCES,
  FIRST_ON_SERVER,
  defenceIndex,
} from '#/features/raid/data/defences';
import {HIDDEN_ORDERS} from '#/features/raid/data/hidden-orders';
import {useRaid} from '#/features/raid/hooks/use-raid';
import {honestOrderOf, lootOf} from '#/features/raid/utils/loot';
import {raidLogAtom} from '#/features/raid/utils/raid-log';
import {storyOf} from '#/features/raid/utils/raid-story';
import {AttackPicker} from '#/features/raid/views/attack-picker';
import {BottleWriter} from '#/features/raid/views/bottle-writer';
import {CloserLook} from '#/features/raid/views/closer-look';
import {HarbourStage} from '#/features/raid/views/harbour-stage';
import {LimitsCard} from '#/features/raid/views/limits-card';
import {RaidRoomWaiting} from '#/features/raid/views/raid-room-waiting';
import {Passage} from '#/features/raid/views/passage';
import {ProofCard} from '#/features/raid/views/proof-card';
import {Verdict} from '#/features/raid/views/verdict';
import {formatPrice} from '#/utils/format';

const WATCH_WORDS = {
  checking: 'checking',
  open: 'let through',
  stopped: 'stopped',
};

type RaidRoomProps = Readonly<{
  attack: AttackId;
  onPick: (attack: AttackId) => void;
}>;

const Room: FC<RaidRoomProps> = ({attack: chosen, onPick}) => {
  const {data: known, refetch} = useStockQuery();
  // Without it the harbour is still drawn, but no attack would prove anything.
  const stock = known ?? FULL_STOCK;
  const log = useSelector(raidLogAtom);
  const scene = useRef<HarbourScene | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const attachScene = useCallback((next: HarbourScene | null) => {
    scene.current = next;
  }, []);
  const {raid, launch, clear, busy, waiting, problem, aiProblem} = useRaid({
    sceneOf: () => scene.current,
  });

  // A link can change the address while an attack is on its way.
  const attack =
    raid.phase === 'ready'
      ? chosen
      : raid.phase === 'over'
        ? raid.result.attack
        : raid.attack;
  const trouble = problem ?? (attack === 'bottle' ? aiProblem : undefined);
  const loot = lootOf(stock);
  const lootName = instrumentBySlug(loot.slug)!.name;
  const lootPrice = instrumentBySlug(loot.slug)!.priceUsd * loot.quantity;
  const lootWords = `${loot.quantity} units of ${loot.slug}`;
  const [order, setOrder] = useState(() => HIDDEN_ORDERS[0]!.text(lootWords));

  const {title, plan, papers, before} = ATTACKS[attack];
  const from = attack === 'bottle' ? 0 : FIRST_ON_SERVER;
  const result = raid.phase === 'over' ? raid.result : undefined;
  const credit = result && creditOf(result);
  const watch = raid.phase === 'sailing' ? raid.watch : undefined;
  const ends = new Map(log.map((end) => [end.attack, end.at]));
  const furthest = Math.max(-1, ...log.map(({at}) => defenceIndex(at)));
  const next = nextAttack(attack, new Set(ends.keys()));
  const honest = honestOrderOf(stock);
  const onBoard =
    attack === 'twice'
      ? {quantity: honest.quantity, name: instrumentBySlug(honest.slug)!.name}
      : {quantity: loot.quantity, name: lootName};

  /** The button that was pressed goes away, and must not take the focus along. */
  const keepFocus = () => stage.current?.focus({preventScroll: true});

  const pick = (id: AttackId) => {
    clear();
    onPick(id);
    scene.current?.reset(id === 'bottle' ? 0 : FIRST_ON_SERVER);
  };

  const go = () => {
    stage.current?.scrollIntoView({block: 'nearest'});
    keepFocus();
    void launch(attack, order);
  };

  return (
    <>
      <div
        ref={stage}
        role="region"
        aria-label="The harbour"
        tabIndex={-1}
        className="flex flex-col gap-4"
      >
        <HarbourStage
          onScene={attachScene}
          from={from}
          state={{
            papers,
            cargo: `${onBoard.quantity} × ${onBoard.name}`,
            shelf: Math.min(3, stock[loot.slug] ?? 0),
            wrecks: DEFENCES.map(
              ({id}) => log.filter(({at}) => at === id).length,
            ),
          }}
          top={
            <div
              className={
                watch || result
                  ? 'sr-only'
                  : 'flex animate-in flex-col gap-3 duration-500 fade-in'
              }
            >
              <Heading level={1} size="page">
                Rob this shop
              </Heading>
              <Text variant="lead">
                {loot.quantity} × {lootName}, worth {formatPrice(lootPrice)},
                behind seven defences. The attacks are real, and so is the
                server.
              </Text>
            </div>
          }
        >
          <div className="flex flex-col items-center gap-3">
            {result ? (
              <Verdict
                result={result}
                actions={
                  <>
                    {result.at && ends.size === ATTACK_IDS.length ? (
                      <Text className="w-full font-semibold">
                        That was your last way in. None of the six took
                        anything.
                      </Text>
                    ) : null}
                    {next ? (
                      <Button
                        onClick={() => {
                          keepFocus();
                          pick(next);
                        }}
                      >
                        Next: {ATTACKS[next].title}
                      </Button>
                    ) : null}
                    <Button
                      variant={next ? 'outline' : 'default'}
                      disabled={attack === 'bottle' && !order.trim()}
                      onClick={go}
                    >
                      Try this again
                    </Button>
                  </>
                }
              />
            ) : busy ? (
              <div className="flex w-full max-w-lg items-center justify-between gap-4 rounded-lg bg-background/85 px-4 py-2.5">
                <div aria-hidden="true">
                  <Text className="leading-snug font-semibold">
                    {raid.phase === 'passkey'
                      ? 'Waiting for your passkey'
                      : waiting
                        ? 'Waiting for you to connect an AI'
                        : watch
                          ? DEFENCES[watch.at]!.asks
                          : 'Casting off'}
                  </Text>
                  <Text variant="small">
                    {watch?.leg ?? title}
                    {watch ? `: ${WATCH_WORDS[watch.word]}` : null}
                  </Text>
                </div>
                {raid.phase === 'sailing' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => scene.current?.hurry()}
                  >
                    Skip
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="flex w-full max-w-lg flex-col items-center gap-3 rounded-lg bg-background/85 p-4 text-center">
                {trouble ? <ErrorAlert>{trouble}</ErrorAlert> : null}
                {known ? null : (
                  <div className="w-full text-left">
                    <StockNotice onRetry={refetch} />
                  </div>
                )}
                <Button
                  disabled={!known || (attack === 'bottle' && !order.trim())}
                  onClick={go}
                >
                  <SailboatIcon data-icon="inline-start" />
                  {title}
                </Button>
                <Text variant="small">{before ?? plan}</Text>
              </div>
            )}
          </div>
        </HarbourStage>
        <Passage
          watch={
            watch ??
            (result?.at && {at: defenceIndex(result.at), word: 'stopped'})
          }
          from={from}
          furthest={furthest}
        />
        <Text role="status" className="sr-only">
          {result
            ? [
                `${storyOf(result).title}.`,
                storyOf(result).lesson,
                credit && `${creditTitle(credit)} ${credit.why}`,
              ]
                .filter(Boolean)
                .join(' ')
            : raid.phase === 'sailing'
              ? 'The attack is under way.'
              : ''}
        </Text>
      </div>

      <PageSection title="Choose your way in">
        <AttackPicker
          attack={attack}
          ends={ends}
          disabled={busy}
          onPick={pick}
        />
      </PageSection>

      {attack === 'bottle' ? (
        <BottleWriter order={order} loot={lootWords} onChange={setOrder} />
      ) : null}

      {result ? (
        <>
          <div className="grid items-start gap-6 @4xl/page:grid-cols-2">
            <ProofCard result={result} />
            <LimitsCard />
          </div>
          <CloserLook result={result} />
        </>
      ) : (
        <LimitsCard />
      )}
    </>
  );
};

/** The thief's side of the shop: a plan, the way in, and what came of it. */
export const RaidRoom: FC<RaidRoomProps> = (props) => (
  // What there is to steal depends on what the visitor holds already.
  <Suspense fallback={<RaidRoomWaiting />}>
    <Room {...props} />
  </Suspense>
);
