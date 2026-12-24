import type {FC, ReactNode} from 'react';
import type {NoteChoice} from '#/features/duel/data/notes';
import type {Challenge} from '#/features/duel/schemas/challenge-schema';
import type {DuelRun, Rival} from '#/features/duel/utils/duel-run';
import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {Screen} from '#/features/duel/utils/kept-duel';
import type {TripSlug} from '#/features/trips/data/trips';
import type {Answered} from '#/features/visitor-ai/utils/answerer';
import type {ModelRequest} from '#/integrations/ai-connect/trace';
import type {VisitorAiTask} from '#/integrations/ai-connect/use-visitor-ai';

import {createContext, use, useEffect, useState} from 'react';
import {useRouter} from '@tanstack/react-router';

import {noteFor} from '#/features/duel/data/notes';
import {DUEL_REQUESTS} from '#/features/duel/utils/duel-run';
import {arrivalsC, kitProblem} from '#/features/duel/utils/duel-rules';
import {
  NOTHING_KEPT,
  keepDuel,
  keptDuel,
} from '#/features/duel/utils/kept-duel';
import {announceGame} from '#/features/duel/utils/game-notice';
import {packByRules} from '#/features/duel/utils/pack-by-rules';
import {TRIP_SLUGS} from '#/features/trips/data/trips';
import {choosePlace} from '#/features/trips/hooks/use-chosen-place';
import {answererOf} from '#/features/visitor-ai/utils/answerer';
import {useVisitorAi} from '#/integrations/ai-connect/use-visitor-ai';

type DuelContext = Readonly<{
  /** Missing until the browser has said what the tab kept. */
  screen?: Screen;
  show: (screen: Screen) => void;
  kitFor: (place: TripSlug) => DuelKit;
  pack: (place: TripSlug, kit: DuelKit) => void;
  /** The visitor has seen this night, so the AI is told of it too. */
  knows: (place: TripSlug) => boolean;
  /** The note that their AI finds in its sheet, for one game. */
  note?: NoteChoice;
  slip: (note: NoteChoice | undefined) => void;
  /** What they wrote for a note of their own. It stays in this tab. */
  ownNote?: string;
  writeNote: (text: string) => void;
  /** Who packs now. */
  packer?: Answered;
  /** The path that they pack for, or will once the visitor has connected. */
  packsAt?: TripSlug;
  /** The path of `left`, the game that waited when the page was left. */
  leftAt?: TripSlug;
  challengeAi: (place: TripSlug) => void;
  challengeRules: (place: TripSlug) => void;
  /** Tests the visitor's kit against the one in a friend's link. */
  answerFriend: (challenge: Challenge) => void;
  stop: () => void;
  /** The game on a path: the one against a friend, or against an AI or rules. */
  gameAt: (place: TripSlug, withFriend: boolean) => DuelRun | undefined;
  /** Takes a game off the map. The visitor's kit stays. */
  clear: (run: DuelRun) => void;
}>;

const Context = createContext<(DuelContext & VisitorAiTask) | null>(null);

export const useDuel = () => {
  const duel = use(Context);
  if (!duel) throw new Error('useDuel needs a DuelProvider');
  return duel;
};

let lastRun = 0;

const isAt = ({duel, rival}: DuelRun, place: TripSlug, withFriend: boolean) =>
  duel.place === place && (rival === 'friend') === withFriend;

type DuelProviderProps = Readonly<{children: ReactNode}>;

/** Holds the game for all pages, so a visitor who looks around loses nothing. */
export const DuelProvider: FC<DuelProviderProps> = ({children}) => {
  const router = useRouter();
  const [kept, setKept] = useState(NOTHING_KEPT);
  const [restored, setRestored] = useState(false);
  /**
   * One for each path, and one with a friend beside it. A visitor can go on to
   * another path or a friend's link before they saw what their AI packed.
   */
  const [games, setGames] = useState<ReadonlyArray<DuelRun>>([]);
  const [packer, setPacker] = useState<Answered>();
  const [packsAt, setPacksAt] = useState<TripSlug>();
  const {start, stop, ...ai} = useVisitorAi({
    name: 'game',
    requests: DUEL_REQUESTS,
  });

  // After the first render, which has to match what the server sent.
  useEffect(() => {
    setKept(keptDuel());
    setRestored(true);
  }, []);

  const keep = (change: Partial<typeof kept>) =>
    setKept((current) => {
      const next = {...current, ...change};
      keepDuel(next);
      return next;
    });
  const kitFor = (place: TripSlug) => {
    const kit = kept.kits[place] ?? [];
    // The missions can have changed since the tab was opened.
    return kitProblem(place, kit) === null ? kit : [];
  };
  const knows = (place: TripSlug) => kept.seen.includes(place);

  const setOff = (
    place: TripSlug,
    mine: DuelKit,
    rival: Rival,
    theirs: DuelKit,
    more: Partial<
      Pick<DuelRun, 'by' | 'packed' | 'requests' | 'note' | 'refused'>
    > = {},
  ) => {
    const run: DuelRun = {
      id: ++lastRun,
      duel: {place, mine, theirs},
      rival,
      packed: [],
      requests: [],
      refused: [],
      ...more,
    };
    setGames((current) => [
      ...current.filter((game) => !isAt(game, place, rival === 'friend')),
      run,
    ]);
    keep({
      seen: [...new Set([...kept.seen, place])],
      // The next game has no note unless they choose one again.
      ...(more.note && {note: undefined}),
    });
  };

  const challengeAi = (place: TripSlug) => {
    const mine = kitFor(place);
    setPacksAt(place);
    const note = kept.note && {
      choice: kept.note,
      ...noteFor(place, kept.note, kept.ownNote ?? ''),
    };
    start(async (session, signal, by) => {
      const answerer = answererOf(by);
      setPacker({answerer, by});
      const requests = new Map<number, ModelRequest>();
      const {packWithAi} = await import('#/features/duel/utils/pack-with-ai');
      const {items: packed, refused} = await packWithAi({
        session,
        place,
        nightIsKnown: knows(place),
        note: note?.text,
        signal,
        onRequest: (request) => requests.set(request.id, request),
      });
      signal.throwIfAborted();
      setOff(
        place,
        mine,
        answerer,
        packed.map(({slug}) => slug),
        {by, packed, requests: [...requests.values()], note, refused},
      );
      if (router.state.location.pathname !== '/') {
        announceGame(place, () => {
          choosePlace(place);
          void router.navigate({to: '/'});
        });
      }
    }, place);
  };

  const challengeRules = (place: TripSlug) => {
    stop();
    const theirs = packByRules(
      place,
      knows(place) ? Math.min(...arrivalsC(place)) : undefined,
    );
    setOff(place, kitFor(place), 'scripted', theirs);
  };

  const answerFriend = ({place, kit}: Challenge) =>
    setOff(place, kitFor(place), 'friend', kit);

  return (
    <Context
      value={{
        screen: restored ? kept.screen : undefined,
        show: (screen) => keep({screen}),
        kitFor,
        pack: (place, kit) => keep({kits: {...kept.kits, [place]: [...kit]}}),
        knows,
        note: kept.note,
        slip: (note) => keep({note}),
        ownNote: kept.ownNote,
        writeNote: (ownNote) =>
          keep({
            ownNote,
            // An empty note is none.
            ...(kept.note === 'own' && !ownNote.trim() && {note: undefined}),
          }),
        ...ai,
        packer,
        packsAt: ai.status === 'idle' ? undefined : packsAt,
        leftAt: TRIP_SLUGS.find((slug) => slug === ai.left?.detail),
        challengeAi,
        challengeRules,
        answerFriend,
        stop,
        gameAt: (place, withFriend) =>
          games.find((game) => isAt(game, place, withFriend)),
        clear: ({id}) =>
          setGames((current) => current.filter((game) => game.id !== id)),
      }}
    >
      {children}
    </Context>
  );
};
