import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

const READS: ReadonlyArray<string> = [
  TOOL.searchInstruments,
  TOOL.getInstrument,
  TOOL.compareInstruments,
  TOOL.searchGuides,
  TOOL.getGuide,
  TOOL.listReservations,
];

/**
 * What goes to the shop for a call. Some models write null for each field that
 * they leave out, and the reading tools refuse that. A write is never touched:
 * its approval covers exactly these arguments.
 */
export const argumentsFor = (
  name: string,
  args: Record<string, unknown>,
): Record<string, unknown> =>
  READS.includes(name)
    ? Object.fromEntries(
        Object.entries(args).filter(([, value]) => value !== null),
      )
    : args;
