import type {FC} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';

import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {Skeleton} from '#/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {formatKilometres} from '#/utils/format';

type StopsTableProps = Readonly<{
  trip: RealTrip;
  days: number;
  conditions?: TripConditions;
  /** The forecast could not be read. */
  failed: boolean;
}>;

/** What is measured on the way, in words and numbers. */
export const StopsTable: FC<StopsTableProps> = ({
  trip,
  days,
  conditions,
  failed,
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
          const waiting = failed ? (
            '–'
          ) : (
            <Skeleton className="ml-auto h-4 w-12" />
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
                {weather ? `${weather.coldestC} °C` : waiting}
              </TableCell>
              <TableCell className="text-right">
                {weather ? `${weather.gustMs} m/s` : waiting}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
    {conditions?.sea ? (
      <Text variant="small">
        The tide goes from {conditions.sea.lowM} m to {conditions.sea.highM} m,
        and the sea has {conditions.sea.coldestC} °C.
      </Text>
    ) : null}
    {failed ? (
      <Text variant="small" role="status">
        The forecast could not be read. The shop checks heights, slopes and
        stock without it.
      </Text>
    ) : null}
    <Text variant="small">
      Forecast from today on, for {days} {days === 1 ? 'day' : 'days'}, by{' '}
      <ExternalLink href="https://open-meteo.com/">Open-Meteo</ExternalLink>.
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
