export type Guide = Readonly<{
  slug: string;
  title: string;
  summary: string;
  /** Everyday words for its subject, where its own texts have others. */
  searchWords: string;
  steps: ReadonlyArray<string>;
  /** Instruments the guide is about. Empty when it covers the whole shop. */
  instruments: ReadonlyArray<string>;
}>;

export const GUIDES: ReadonlyArray<Guide> = [
  {
    slug: 'choosing-an-instrument',
    title: 'Choosing an instrument',
    summary:
      'Start from the reading you need, then the place you will take it.',
    searchWords: 'buy pick recommend which',
    steps: [
      'Name the reading first. Navigation instruments say where you are and how high; weather instruments say what the air is doing.',
      'Survey, marine and geology instruments answer a measurement that a map cannot give.',
      'Check the measuring range against the extremes of your trip, not its average day.',
      'If two instruments fit, take the one whose environments include your route.',
    ],
    instruments: [],
  },
  {
    slug: 'calibration',
    title: 'Calibration before a trip',
    summary: 'How to check an instrument against a reference you trust.',
    searchWords: 'accurate inaccurate wrong precise precision adjust',
    steps: [
      'Set the Ridge Altimeter at a known elevation before you leave the trailhead.',
      'Leave the Trail Barometer on for ten minutes so its log starts. It needs no field calibration.',
      'Hold the Stream Thermometer probe in the water for twenty seconds before you read it.',
      'Stand the Tide Gauge Mini in still water and zero it at the mark on its case.',
      'Send an instrument back if a known reference is off by more than the accuracy on its page.',
    ],
    instruments: [
      'ridge-altimeter',
      'trail-barometer',
      'stream-thermometer',
      'tide-gauge-mini',
    ],
  },
  {
    slug: 'battery-and-cold',
    title: 'Batteries in the cold',
    summary:
      'What cold does to battery life, and which instruments need no battery.',
    searchWords: 'charge charging power winter freezing snow',
    steps: [
      'Battery hours on each page are measured at 20 °C.',
      'Below freezing, plan on two thirds of the listed hours.',
      'The Night Compass, Slope Clinometer, Clarity Tube and Outcrop Hardness Kit need no battery.',
      'Carry a spare cell for the Pocket Seismograph on any trip longer than half a day.',
    ],
    instruments: [
      'night-compass',
      'slope-clinometer',
      'clarity-tube',
      'outcrop-hardness-kit',
      'pocket-seismograph',
    ],
  },
  {
    slug: 'reading-the-ridge-altimeter',
    title: 'Reading the Ridge Altimeter',
    summary:
      'The storm alarm, the elevation hold, and when to recalibrate on a ridge.',
    searchWords: 'altitude height weather',
    steps: [
      'The display shows elevation, a three-hour pressure trend and the storm alarm.',
      'Hold the lower button to lock the elevation while you take a bearing.',
      'Recalibrate at a signed summit, or at a lake whose height you know.',
      'The storm alarm sounds when pressure falls faster than 1.5 hPa in an hour. Start down when you hear it.',
    ],
    instruments: ['ridge-altimeter'],
  },
  {
    slug: 'water-surveys',
    title: 'Taking water readings that compare',
    summary:
      'Keep temperature, clarity and level readings consistent between visits.',
    searchWords: 'river stream lake sea tide sample',
    steps: [
      'Read at the same place and the same hour on every visit.',
      'Take temperature first. The Clarity Tube stirs the bed and changes the reading.',
      'Fill the Clarity Tube facing upstream, then look straight down in shade.',
      'On a coast, note the tide with the Tide Gauge Mini beside each sample.',
    ],
    instruments: ['stream-thermometer', 'clarity-tube', 'tide-gauge-mini'],
  },
  {
    slug: 'reservations-and-returns',
    title: 'Reservations and returns',
    summary:
      'How long a reservation lasts, and what happens after you collect.',
    searchWords:
      'refund money back warranty guarantee broken repair exchange pay payment',
    steps: [
      'A reservation holds the units for 48 hours. You pay when you collect, so nothing is charged online.',
      'Cancel any time before you collect. The units go straight back on the shelf.',
      'Return an unused instrument within 30 days.',
      'Drift inside the published accuracy is normal. Drift beyond it is covered for two years.',
    ],
    instruments: [],
  },
];

const BY_SLUG = new Map(GUIDES.map((guide) => [guide.slug, guide]));

export const guideBySlug = (slug: string) => BY_SLUG.get(slug);

export const guidesFor = (instrumentSlug: string) =>
  GUIDES.filter(({instruments}) => instruments.includes(instrumentSlug));
