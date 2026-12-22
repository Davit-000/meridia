export interface DocPage {
  slug: string;
  title: string;
  summary: string;
  body: string;
}

export const DOC_PAGES: DocPage[] = [
  {
    slug: 'choosing-an-instrument',
    title: 'Choosing an instrument',
    summary: 'Match the instrument to the question you need answered in the field.',
    body: [
      'Start with the reading you need, then the place you will take it.',
      'Navigation instruments answer where you are and how high you stand.',
      'Weather instruments answer what the air is doing around you.',
      'Survey, marine, and geology instruments answer a measurement a map cannot give.',
      'If two instruments fit, pick the one whose environments include your trip.',
    ].join(' '),
  },
  {
    slug: 'calibration',
    title: 'Calibration',
    summary: 'How to check a Meridian instrument before a trip.',
    body: [
      'Calibrate the Ridge Altimeter at a known elevation before you leave the trailhead.',
      'The Trail Barometer needs no field calibration; leave it on for ten minutes so the log starts.',
      'The Stream Thermometer reads correctly after the probe sits in the water for twenty seconds.',
      'Send any instrument back if a known reference is off by more than the figure on its card.',
    ].join(' '),
  },
  {
    slug: 'battery-and-cold',
    title: 'Battery and cold',
    summary: 'What cold does to battery life, and which instruments need no battery.',
    body: [
      'Battery hours on each card are measured at 20°C.',
      'Below freezing, expect about two thirds of the listed hours.',
      'The Night Compass needs no battery.',
      'Carry a spare cell for the Pocket Seismograph on trips longer than a day.',
    ].join(' '),
  },
  {
    slug: 'reading-the-ridge-altimeter',
    title: 'Reading the Ridge Altimeter',
    summary: 'Storm alarm, elevation hold, and when to recalibrate on a ridge.',
    body: [
      'The Ridge Altimeter shows elevation, a three-hour pressure trend, and a storm alarm.',
      'Hold the lower button to lock elevation while you take a bearing.',
      'Recalibrate when you reach a signed summit or a lake whose height you know.',
      'The storm alarm sounds when pressure falls faster than 1.5 hPa in an hour.',
    ].join(' '),
  },
  {
    slug: 'shipping-and-returns',
    title: 'Shipping and returns',
    summary: 'Dispatch times, stock, and the return window.',
    body: [
      'In-stock instruments leave the workshop within two working days.',
      'The Canopy Hygrometer is between batches; the card marks it out of stock.',
      'Returns are accepted within 30 days if the instrument is unused.',
      'Calibration drift inside the published tolerance is covered for two years.',
    ].join(' '),
  },
];

export function docBySlug(slug: string): DocPage | undefined {
  return DOC_PAGES.find((page) => page.slug === slug);
}
