import type {FC} from 'react';
import type {TripSlug} from '#/features/trips/data/trips';

import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {TEST_NIGHTS} from '#/features/duel/data/test-nights';
import {arrivalsOn} from '#/features/duel/utils/duel-rules';
import {clockAt, weatherAt} from '#/features/duel/utils/night-beats';
import {TRIPS} from '#/features/trips/data/trips';
import {formatDay} from '#/utils/format';

type NightTableProps = Readonly<{place: TripSlug}>;

/** The night in numbers, how it was chosen, and where it comes from. */
export const NightTable: FC<NightTableProps> = ({place}) => {
  const hours = arrivalsOn(place);
  const {date, outOf} = TEST_NIGHTS[place];

  return (
    <div className="flex flex-col gap-3">
      <Table className="tabular-nums">
        <TableHeader>
          <TableRow>
            <TableHead className="whitespace-normal">
              Night of {formatDay(date)}
            </TableHead>
            <TableHead className="text-right">At</TableHead>
            <TableHead className="text-right">Cold</TableHead>
            <TableHead className="text-right">Gusts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {TRIPS[place].stops.map((stop, index) => {
            const {degreesC, gustMs} = weatherAt(place, index, hours[index]!);
            return (
              <TableRow key={stop.kind}>
                <TableCell className="whitespace-normal">
                  {index + 1}. {stop.name}, {stop.height} m
                </TableCell>
                <TableCell className="text-right">
                  {clockAt(hours[index]!)}
                </TableCell>
                <TableCell className="text-right">{degreesC} °C</TableCell>
                <TableCell className="text-right">{gustMs} m/s</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <Text variant="small">
        Why this night: of {outOf.toLocaleString('en-US')} nights from 2016 to
        2025, no other stops more of our instruments after they set off. It was
        not the coldest. Colder ones stop them before. A weather model worked
        the numbers out afterwards, and nobody measured them on the path.
        Weather data by{' '}
        <ExternalLink href="https://open-meteo.com/">
          Open-Meteo.com
        </ExternalLink>
        ,{' '}
        <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">
          CC BY 4.0
        </ExternalLink>
        , from ERA5 and IFS of ECMWF, reduced to this night.
      </Text>
    </div>
  );
};
