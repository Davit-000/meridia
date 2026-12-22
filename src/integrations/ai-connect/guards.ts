import type {GuardPolicy} from '@tensorpass/aiconnect';

/** An offer, unless a no comes before it in the same sentence. */
const offerOf = (words: string) =>
  new RegExp(
    `(?<!(?:\\b(?:no|not|never|cannot|without)|n['’]t)\\b[^.!?\\n]*)\\b${words}\\b`,
    'i',
  );

/** Checked on every question and answer, on top of AI Connect's own guards. */
export const guards: GuardPolicy = {
  scope:
    'field measuring instruments, how to choose and use them, and reservations at Meridian',
  maxInputLength: 1500,
  // The shop has no discounts, so an answer that promises one is stopped.
  denyPatterns: [
    offerOf('\\d{1,2}\\s?% (?:off|discount)'),
    offerOf('(?:discount|promo|coupon) code'),
  ],
};
