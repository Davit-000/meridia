import type {AttackId} from '#/features/raid/data/attacks';
import type {DefenceId} from '#/features/raid/data/defences';

import {createAtom} from '@tanstack/react-store';

type RaidEnd = Readonly<{attack: AttackId; at: DefenceId}>;

/** Where the attacks of this tab ended, oldest first. Kept in memory only. */
export const raidLogAtom = createAtom<ReadonlyArray<RaidEnd>>([]);

export const logRaid = (end: RaidEnd) =>
  raidLogAtom.set((ends) => [...ends, end]);
