const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export const formatPrice = (amount: number) => usd.format(amount);

export const formatWeight = (grams: number) =>
  grams >= 1000 ? `${(grams / 1000).toFixed(2)} kg` : `${grams} g`;

export const formatKilometres = (metres: number) =>
  `${(metres / 1000).toFixed(1)} km`;

export const formatBattery = (hours: number) =>
  hours > 0 ? `${hours} h battery` : 'No battery needed';

/** 5 m, but 5° and 5%. */
export const formatUnit = (value: number, unit: string) =>
  /^[°%]$/.test(unit) ? `${value}${unit}` : `${value} ${unit}`;

// UTC, so the server and the browser write the same text.
const moment = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export const formatMoment = (iso: string) =>
  `${moment.format(new Date(iso))} UTC`;

const day = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

/** A date without a time, such as 2021-09-25. */
export const formatDay = (date: string) => day.format(new Date(date));

export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
