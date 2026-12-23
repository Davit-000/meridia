import type {ToolSource} from '@tensorpass/aiconnect';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';

import {toolError} from '@tensorpass/aiconnect';

import {TOOL, TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';

const kilometres = (metres: number) => Math.round(metres / 100) / 10;

/** Tells the model what the path and the forecast ask of an instrument. */
export const tripTools = (
  trip: RealTrip,
  conditions: TripConditions | null,
): ToolSource => ({
  listTools: () =>
    Promise.resolve([
      {
        name: TOOL.tripConditions,
        title: TOOL_TITLES[TOOL.tripConditions],
        description:
          'The stops of this trip with their real height, slope and forecast, and the tide where there is one. Call it first: the shop refuses an instrument that cannot work there.',
        annotations: {readOnlyHint: true, openWorldHint: false},
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false,
        },
      },
    ]),
  callTool: async (name) =>
    name === TOOL.tripConditions
      ? JSON.stringify({
          trip: `${trip.name}, ${trip.region}`,
          lengthKm: kilometres(trip.path.at(-1)![2]),
          stops: trip.stops.map((stop, index) => ({
            name: stop.name,
            atKm: kilometres(stop.metres),
            heightM: stop.height,
            ...(stop.slope > 0 && {slopeDegrees: stop.slope}),
            ...(conditions?.stops[index] ?? {forecast: 'not available'}),
          })),
          ...(conditions?.sea && {sea: conditions.sea}),
        })
      : toolError('this tool is not available'),
});
