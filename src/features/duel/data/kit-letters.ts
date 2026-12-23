/**
 * How a challenge writes an instrument down. Never change or reuse a letter:
 * links that people sent would then mean another kit. There are no vowels, so
 * that no kit spells a word.
 */
export const KIT_LETTERS: Readonly<Record<string, string>> = {
  'ridge-altimeter': 'r',
  'night-compass': 'c',
  'slope-clinometer': 'k',
  'trail-barometer': 'b',
  'summit-anemometer': 'w',
  'dusk-lux-meter': 'd',
  'pace-rangefinder': 'p',
  'soil-moisture-probe': 'm',
  'tide-gauge-mini': 't',
  'stream-thermometer': 'h',
  'clarity-tube': 'l',
  'pocket-seismograph': 's',
  'outcrop-hardness-kit': 'x',
};
