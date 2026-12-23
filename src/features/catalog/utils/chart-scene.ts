import type {Mark} from '#/features/catalog/data/chart-marks';

/** What the island shows. Every part of it comes from the page. */
export type ChartScene = Readonly<{
  /** Fog lies over what no light is on. */
  fog: boolean;
  /** Instruments with a light on them. */
  lit: ReadonlySet<string>;
  /** Instruments that stand out on a pin. */
  raised: ReadonlySet<string>;
  /** The AI's own light: where it is, and whether it looks closely. */
  guide?: Readonly<{slug?: string; close: boolean; searching: boolean}>;
  /** Joined by arcs, in this order. */
  route: ReadonlyArray<Mark>;
}>;

export const PLAIN_SCENE: ChartScene = {
  fog: false,
  lit: new Set(),
  raised: new Set(),
  route: [],
};
