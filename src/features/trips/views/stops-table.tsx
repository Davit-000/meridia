import type {FC} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';

import {ExternalLink} from '#/components/common/external-link';
import {LoadingButton} from '#/components/common/loading-button';
import {SkeletonOf} from '#/components/common/skeleton-of';
import {Text} from '#/components/common/text';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {useRetry} from '#/hooks/use-retry';
import {cn} from '#/utils/cn';
import {passFocusOn} from '#/utils/focus-heir';
import {formatKilometres} from '#/utils/format';

type StopsTableProps = Readonly<{
  trip: RealTrip;
  days: number;
  conditions?: TripConditions;
  /** The forecast could not be read. */
  failed: boolean;
  onRetry: () => Promise<unknown>;
}>;

type ForecastLineProps = Omit<StopsTableProps, 'trip'> &
  Readonly<{hasSea: boolean}>;

/** Where the forecast comes from and what it says of the sea, or its failure. */
const ForecastLine: FC<ForecastLineProps> = ({
  days,
  conditions,
  failed,
  onRetry,
  hasSea,
}) => {
  const {trying, retry} = useRetry(onRetry);
  const sea = conditions?.sea;

  return (
    // The same height for each, so that nothing below it moves.
    <div
      className={cn(
        'text-sm',
        hasSea ? 'min-h-[3lh]' : 'min-h-[2lh]',
        '@xl/page:min-h-[2lh]',
      )}
    >
      <div role="status">
        {failed ? (
          <Text variant="small">
            Open-Meteo gave no forecast, so the shop checks heights, slopes and
            stock without it.{' '}
            <LoadingButton
              ref={passFocusOn}
              variant="link"
              size="xs"
              loading={trying}
              loadingLabel="Trying again"
              onClick={retry}
            >
              Try again
            </LoadingButton>
          </Text>
        ) : null}
      </div>
      {failed ? null : (
        <Text variant="small">
          Forecast from today on, for {days} {days === 1 ? 'day' : 'days'}, by{' '}
          <ExternalLink href="https://open-meteo.com/">Open-Meteo</ExternalLink>
          .
        </Text>
      )}
      {hasSea && !failed ? (
        <Text asChild variant="small">
          <div>
            {conditions ? (
              sea ? (
                `The tide goes from ${sea.lowM} m to ${sea.highM} m, and the sea has ${sea.coldestC} °C.`
              ) : (
                'It has no tide at the moment.'
              )
            ) : (
              <SkeletonOf>
                The tide goes from -3.0 m to 3.0 m, and the sea has 10 °C.
              </SkeletonOf>
            )}
          </div>
        </Text>
      ) : null}
    </div>
  );
};

/** What is measured on the way, in words and numbers. */
export const StopsTable: FC<StopsTableProps> = ({
  trip,
  days,
  conditions,
  failed,
  onRetry,
}) => (
  <div className="flex flex-col gap-3">
    <Table className="tabular-nums">
      <TableHeader>
        <TableRow>
          <TableHead>Stop</TableHead>
          <TableHead className="text-right">At</TableHead>
          <TableHead className="text-right">Height</TableHead>
          <TableHead className="text-right">Coldest</TableHead>
          <TableHead className="text-right">Gusts</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {trip.stops.map((stop, index) => {
          const weather = conditions?.stops[index];
          const waiting = (sample: string) =>
            failed ? (
              '–'
            ) : (
              <SkeletonOf className="ml-auto">{sample}</SkeletonOf>
            );
          return (
            <TableRow key={stop.kind}>
              <TableCell className="whitespace-normal">
                {index + 1}. {stop.name}
                {stop.slope > 0 ? `, ${stop.slope}°` : null}
              </TableCell>
              <TableCell className="text-right">
                {formatKilometres(stop.metres)}
              </TableCell>
              <TableCell className="text-right">{stop.height} m</TableCell>
              <TableCell className="text-right">
                {weather ? `${weather.coldestC} °C` : waiting('-10 °C')}
              </TableCell>
              <TableCell className="text-right">
                {weather ? `${weather.gustMs} m/s` : waiting('10 m/s')}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
    <ForecastLine
      days={days}
      conditions={conditions}
      failed={failed}
      onRetry={onRetry}
      hasSea={trip.sea !== undefined}
    />
    <Text variant="small">
      Path, water and woods ©{' '}
      <ExternalLink href="https://www.openstreetmap.org/copyright">
        OpenStreetMap contributors
      </ExternalLink>
      . Heights from{' '}
      <ExternalLink href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">
        Terrain Tiles
      </ExternalLink>
      {trip.lift > 1 ? `, drawn ${trip.lift} times higher than real` : null}.
    </Text>
  </div>
);
