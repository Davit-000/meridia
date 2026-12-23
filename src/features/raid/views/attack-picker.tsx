import type {FC} from 'react';
import type {AttackId} from '#/features/raid/data/attacks';
import type {DefenceId} from '#/features/raid/data/defences';

import {FlagIcon} from 'lucide-react';

import {Text} from '#/components/common/text';
import {ToggleGroup, ToggleGroupItem} from '#/components/ui/toggle-group';
import {ATTACKS, ATTACK_IDS} from '#/features/raid/data/attacks';
import {DEFENCES, defenceIndex} from '#/features/raid/data/defences';

type AttackPickerProps = Readonly<{
  attack: AttackId;
  /** Where the visitor's last try of each attack ended. */
  ends: ReadonlyMap<AttackId, DefenceId>;
  disabled: boolean;
  onPick: (attack: AttackId) => void;
}>;

export const AttackPicker: FC<AttackPickerProps> = ({
  attack,
  ends,
  disabled,
  onPick,
}) => (
  <ToggleGroup
    type="single"
    variant="card"
    size="card"
    spacing={3}
    value={attack}
    disabled={disabled}
    // A click on the chosen one would otherwise choose none.
    onValueChange={(value) => value && onPick(value as AttackId)}
    aria-label="Your way in"
    className="grid w-full grid-cols-2 items-stretch @3xl/page:grid-cols-3 @6xl/page:grid-cols-6"
  >
    {ATTACK_IDS.map((id) => {
      const end = ends.get(id);
      return (
        <ToggleGroupItem key={id} value={id}>
          <span className="text-base leading-snug font-semibold">
            {ATTACKS[id].title}
          </span>
          <Text asChild variant="small" className="leading-snug font-normal">
            <span>{ATTACKS[id].plan}</span>
          </Text>
          {end ? (
            <span className="mt-auto flex items-center gap-1.5 pt-1 text-primary">
              <FlagIcon aria-hidden="true" />
              <span>
                <span className="sr-only">Stopped at </span>
                {DEFENCES[defenceIndex(end)]!.name}
              </span>
            </span>
          ) : null}
        </ToggleGroupItem>
      );
    })}
  </ToggleGroup>
);
