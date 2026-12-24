export const CATEGORIES = [
  'navigation',
  'weather',
  'survey',
  'marine',
  'geology',
] as const;
export const ENVIRONMENTS = [
  'alpine',
  'forest',
  'coast',
  'freshwater',
  'field',
] as const;

type Category = (typeof CATEGORIES)[number];
export type Environment = (typeof ENVIRONMENTS)[number];

/** What the instrument reads. The scale drawn on every card comes from these numbers. */
export type Measure = Readonly<{
  quantity: string;
  unit: string;
  min: number;
  max: number;
  /** Distance between two labelled marks on the scale. */
  majorStep: number;
  resolution: number;
  accuracy: string;
}>;

export type Instrument = Readonly<{
  slug: string;
  name: string;
  category: Category;
  environments: ReadonlyArray<Environment>;
  priceUsd: number;
  summary: string;
  /** Everyday words for what it reads, where its own texts have others. */
  searchWords: string;
  measure: Measure;
  weightGrams: number;
  /** Hours at 20 °C, or 0 when the instrument needs no battery. */
  batteryHours: number;
  ipRating: string;
  operatingC: readonly [number, number];
  /** Units on the shelf before any reservation. */
  units: number;
}>;

export const INSTRUMENTS: ReadonlyArray<Instrument> = [
  {
    slug: 'ridge-altimeter',
    name: 'Ridge Altimeter',
    category: 'navigation',
    environments: ['alpine', 'field'],
    priceUsd: 240,
    summary:
      'Barometric altimeter for ridge walks, with a three-hour pressure trend and a storm alarm.',
    searchWords: 'altitude height high',
    measure: {
      quantity: 'Elevation',
      unit: 'm',
      min: 0,
      max: 9000,
      majorStep: 1500,
      resolution: 1,
      accuracy: '±5 m after calibration',
    },
    weightGrams: 68,
    batteryHours: 40,
    ipRating: 'IP67',
    operatingC: [-20, 50],
    units: 9,
  },
  {
    slug: 'night-compass',
    name: 'Night Compass',
    category: 'navigation',
    environments: ['alpine', 'forest', 'field'],
    priceUsd: 70,
    summary:
      'Sighting compass with a tritium-free glow bezel, for bearings taken in the dark.',
    searchWords: 'north direction navigate way',
    measure: {
      quantity: 'Bearing',
      unit: '°',
      min: 0,
      max: 360,
      majorStep: 60,
      resolution: 1,
      accuracy: '±0.5°',
    },
    weightGrams: 42,
    batteryHours: 0,
    ipRating: 'IP68',
    operatingC: [-30, 60],
    units: 24,
  },
  {
    slug: 'slope-clinometer',
    name: 'Slope Clinometer',
    category: 'navigation',
    environments: ['alpine', 'field'],
    priceUsd: 48,
    summary:
      'Reads slope angle along a ski pole or a rock face, with the avalanche band marked on the dial.',
    searchWords: 'steep steepness incline gradient inclination',
    measure: {
      quantity: 'Slope angle',
      unit: '°',
      min: 0,
      max: 90,
      majorStep: 15,
      resolution: 1,
      accuracy: '±1°',
    },
    weightGrams: 31,
    batteryHours: 0,
    ipRating: 'IP68',
    operatingC: [-40, 60],
    units: 18,
  },
  {
    slug: 'trail-barometer',
    name: 'Trail Barometer',
    category: 'weather',
    environments: ['alpine', 'forest', 'field'],
    priceUsd: 85,
    summary:
      'Logs pressure every ten minutes and flags the kind of drop that usually comes before rain.',
    searchWords: 'weather forecast storm rain',
    measure: {
      quantity: 'Air pressure',
      unit: 'hPa',
      min: 300,
      max: 1100,
      majorStep: 200,
      resolution: 0.1,
      accuracy: '±0.5 hPa',
    },
    weightGrams: 54,
    batteryHours: 120,
    ipRating: 'IP65',
    operatingC: [-20, 50],
    units: 14,
  },
  {
    slug: 'canopy-hygrometer',
    name: 'Canopy Hygrometer',
    category: 'weather',
    environments: ['forest'],
    priceUsd: 95,
    summary:
      'Measures humidity under the canopy, where a trail forecast often misses the real air.',
    searchWords: 'damp dampness moist air moisture',
    measure: {
      quantity: 'Relative humidity',
      unit: '%',
      min: 0,
      max: 100,
      majorStep: 20,
      resolution: 0.5,
      accuracy: '±2%',
    },
    weightGrams: 61,
    batteryHours: 90,
    ipRating: 'IP54',
    operatingC: [-10, 50],
    units: 0,
  },
  {
    slug: 'summit-anemometer',
    name: 'Summit Anemometer',
    category: 'weather',
    environments: ['alpine', 'coast'],
    priceUsd: 130,
    summary:
      'Folding cup anemometer that reads gusts and a ten-minute mean, usable with gloves on.',
    searchWords: 'windy breeze gale storm',
    measure: {
      quantity: 'Wind speed',
      unit: 'm/s',
      min: 0,
      max: 60,
      majorStep: 10,
      resolution: 0.1,
      accuracy: '±3%',
    },
    weightGrams: 96,
    batteryHours: 60,
    ipRating: 'IP66',
    operatingC: [-30, 50],
    units: 7,
  },
  {
    slug: 'dusk-lux-meter',
    name: 'Dusk Lux Meter',
    category: 'survey',
    environments: ['forest', 'field'],
    priceUsd: 120,
    summary:
      'Reads light from full sun down to dusk, for habitat surveys and camera setup.',
    searchWords: 'brightness bright sunlight',
    measure: {
      quantity: 'Illuminance',
      unit: 'klx',
      min: 0,
      max: 120,
      majorStep: 20,
      resolution: 0.001,
      accuracy: '±4%',
    },
    weightGrams: 77,
    batteryHours: 30,
    ipRating: 'IP54',
    operatingC: [0, 45],
    units: 11,
  },
  {
    slug: 'pace-rangefinder',
    name: 'Pace Rangefinder',
    category: 'survey',
    environments: ['field', 'alpine', 'forest'],
    priceUsd: 210,
    summary:
      'Laser rangefinder with a slope-corrected distance, for transects and tree heights.',
    searchWords: 'far away length range',
    measure: {
      quantity: 'Distance',
      unit: 'm',
      min: 0,
      max: 600,
      majorStep: 100,
      resolution: 0.1,
      accuracy: '±0.3 m',
    },
    weightGrams: 165,
    batteryHours: 25,
    ipRating: 'IP65',
    operatingC: [-10, 45],
    units: 6,
  },
  {
    slug: 'soil-moisture-probe',
    name: 'Soil Moisture Probe',
    category: 'survey',
    environments: ['field', 'forest'],
    priceUsd: 75,
    summary:
      'A 20 cm steel probe for volumetric water content, with a slot for sample labels.',
    searchWords: 'wet damp dry ground garden',
    measure: {
      quantity: 'Water content',
      unit: '%',
      min: 0,
      max: 60,
      majorStep: 10,
      resolution: 0.5,
      accuracy: '±3%',
    },
    weightGrams: 142,
    batteryHours: 150,
    ipRating: 'IP67',
    operatingC: [0, 50],
    units: 12,
  },
  {
    slug: 'tide-gauge-mini',
    name: 'Tide Gauge Mini',
    category: 'marine',
    environments: ['coast'],
    priceUsd: 180,
    summary:
      'Pocket tide logger for harbour walls and rock pools, rated for spray and a short soaking.',
    searchWords: 'deep depth sea height',
    measure: {
      quantity: 'Water level',
      unit: 'm',
      min: 0,
      max: 12,
      majorStep: 2,
      resolution: 0.01,
      accuracy: '±1 cm',
    },
    weightGrams: 110,
    batteryHours: 72,
    ipRating: 'IP67',
    operatingC: [-5, 45],
    units: 5,
  },
  {
    slug: 'stream-thermometer',
    name: 'Stream Thermometer',
    category: 'marine',
    environments: ['freshwater', 'coast'],
    priceUsd: 55,
    summary:
      'Fast probe for stream and tide-pool temperature, with a hold button for wet hands.',
    searchWords: 'warm cold hot heat river lake sea',
    measure: {
      quantity: 'Water temperature',
      unit: '°C',
      min: -5,
      max: 45,
      majorStep: 10,
      resolution: 0.1,
      accuracy: '±0.2 °C',
    },
    weightGrams: 38,
    batteryHours: 200,
    ipRating: 'IP68',
    operatingC: [-10, 50],
    units: 21,
  },
  {
    slug: 'clarity-tube',
    name: 'Clarity Tube',
    category: 'marine',
    environments: ['freshwater', 'coast'],
    priceUsd: 40,
    summary:
      'Folding turbidity tube with a printed target, for water clarity without a battery.',
    searchWords: 'murky cloudy clear muddy visibility',
    measure: {
      quantity: 'Water clarity',
      unit: 'cm',
      min: 0,
      max: 120,
      majorStep: 20,
      resolution: 1,
      accuracy: '±2 cm',
    },
    weightGrams: 180,
    batteryHours: 0,
    ipRating: 'IP68',
    operatingC: [0, 60],
    units: 16,
  },
  {
    slug: 'pocket-seismograph',
    name: 'Pocket Seismograph',
    category: 'geology',
    environments: ['field', 'alpine'],
    priceUsd: 310,
    summary:
      'Records short ground motion from a stake, for teaching labs and quarry checks.',
    searchWords: 'earthquake quake tremor vibration shaking volcano',
    measure: {
      quantity: 'Ground velocity',
      unit: 'mm/s',
      min: 0,
      max: 100,
      majorStep: 20,
      resolution: 0.01,
      accuracy: '±5%',
    },
    weightGrams: 190,
    batteryHours: 16,
    ipRating: 'IP65',
    operatingC: [-10, 45],
    units: 3,
  },
  {
    slug: 'outcrop-hardness-kit',
    name: 'Outcrop Hardness Kit',
    category: 'geology',
    environments: ['alpine', 'field', 'coast'],
    priceUsd: 65,
    summary:
      'Eight double-ended picks covering the Mohs scale in half steps, in a canvas roll.',
    searchWords: 'mineral stone hard scratch',
    measure: {
      quantity: 'Mohs hardness',
      unit: 'Mohs',
      min: 1,
      max: 9,
      majorStep: 1,
      resolution: 0.5,
      accuracy: '±0.5',
    },
    weightGrams: 210,
    batteryHours: 0,
    ipRating: 'IP68',
    operatingC: [-40, 80],
    units: 10,
  },
];

const BY_SLUG = new Map(
  INSTRUMENTS.map((instrument) => [instrument.slug, instrument]),
);

export const MAX_PRICE_USD = Math.max(
  ...INSTRUMENTS.map((instrument) => instrument.priceUsd),
);
export const MAX_WEIGHT_GRAMS = Math.max(
  ...INSTRUMENTS.map((instrument) => instrument.weightGrams),
);

export const instrumentBySlug = (slug: string) => BY_SLUG.get(slug);
