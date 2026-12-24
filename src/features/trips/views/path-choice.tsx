import type {FC} from 'react';
import type {TripSlug} from '#/features/trips/data/trips';

import {ToggleGroup, ToggleGroupItem} from '#/components/ui/toggle-group';
import {TRIPS, TRIP_SLUGS} from '#/features/trips/data/trips';
import {usePathPreload} from '#/features/trips/hooks/use-path-preload';

type PathChoiceProps = Readonly<{
  place: TripSlug;
  /** An AI is at work on the chosen one. */
  disabled: boolean;
  onChoose: (place: TripSlug) => void;
}>;

export const PathChoice: FC<PathChoiceProps> = ({
  place,
  disabled,
  onChoose,
}) => {
  const preload = usePathPreload();

  return (
    <ToggleGroup
      type="single"
      variant="chart"
      spacing={2}
      aria-label="Choose a real path"
      disabled={disabled}
      value={place}
      onValueChange={(next) => {
        // Empty when the chosen one is pressed again.
        if (next) onChoose(next as TripSlug);
      }}
      className="flex-wrap"
    >
      {TRIP_SLUGS.map((slug) => (
        <ToggleGroupItem
          key={slug}
          value={slug}
          data-early-tap="path"
          onPointerEnter={() => preload(slug)}
          onFocus={() => preload(slug)}
        >
          {TRIPS[slug].name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
};
