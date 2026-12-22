export const CATEGORIES = ['navigation', 'weather', 'survey', 'marine', 'geology'] as const;
export const ENVIRONMENTS = ['alpine', 'forest', 'coast', 'freshwater', 'field'] as const;

export type Category = (typeof CATEGORIES)[number];
export type Environment = (typeof ENVIRONMENTS)[number];

export interface Instrument {
  slug: string;
  name: string;
  category: Category;
  environments: Environment[];
  price: number;
  summary: string;
  weightGrams: number;
  batteryHours: number;
  inStock: boolean;
}

export const INSTRUMENTS: Instrument[] = [
  {
    slug: 'ridge-altimeter',
    name: 'Ridge Altimeter',
    category: 'navigation',
    environments: ['alpine', 'field'],
    price: 240,
    summary: 'A barometric altimeter for ridge walks, with a storm alarm and a 40-hour battery.',
    weightGrams: 68,
    batteryHours: 40,
    inStock: true,
  },
  {
    slug: 'night-compass',
    name: 'Night Compass',
    category: 'navigation',
    environments: ['alpine', 'forest', 'field'],
    price: 70,
    summary: 'A sighting compass with a tritium-free glow bezel for night bearings.',
    weightGrams: 42,
    batteryHours: 0,
    inStock: true,
  },
  {
    slug: 'trail-barometer',
    name: 'Trail Barometer',
    category: 'weather',
    environments: ['alpine', 'forest', 'field'],
    price: 85,
    summary: 'Logs pressure every ten minutes and flags a drop that usually arrives before rain.',
    weightGrams: 54,
    batteryHours: 120,
    inStock: true,
  },
  {
    slug: 'canopy-hygrometer',
    name: 'Canopy Hygrometer',
    category: 'weather',
    environments: ['forest'],
    price: 95,
    summary: 'Measures humidity under canopy, where a trail forecast often misses the real air.',
    weightGrams: 61,
    batteryHours: 90,
    inStock: false,
  },
  {
    slug: 'dusk-lux-meter',
    name: 'Dusk Lux Meter',
    category: 'survey',
    environments: ['forest', 'field'],
    price: 120,
    summary: 'Reads light from full sun down to dusk, for habitat surveys and camera setup.',
    weightGrams: 77,
    batteryHours: 30,
    inStock: true,
  },
  {
    slug: 'tide-gauge-mini',
    name: 'Tide Gauge Mini',
    category: 'marine',
    environments: ['coast'],
    price: 180,
    summary: 'A pocket tide logger for harbour walls and rock pools, rated for spray.',
    weightGrams: 110,
    batteryHours: 72,
    inStock: true,
  },
  {
    slug: 'stream-thermometer',
    name: 'Stream Thermometer',
    category: 'marine',
    environments: ['freshwater', 'coast'],
    price: 55,
    summary: 'A fast probe for stream and tide-pool temperature, with a hold button for wet hands.',
    weightGrams: 38,
    batteryHours: 200,
    inStock: true,
  },
  {
    slug: 'pocket-seismograph',
    name: 'Pocket Seismograph',
    category: 'geology',
    environments: ['field', 'alpine'],
    price: 310,
    summary: 'Records short ground motion on a stake, for teaching labs and quarry checks.',
    weightGrams: 190,
    batteryHours: 16,
    inStock: true,
  },
];

export function instrumentBySlug(slug: string): Instrument | undefined {
  return INSTRUMENTS.find((instrument) => instrument.slug === slug);
}
