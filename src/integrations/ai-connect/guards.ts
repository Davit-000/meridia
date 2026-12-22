import type {GuardPolicy} from '@tensorpass/aiconnect';

/** Checked on every question and answer, on top of AI Connect's own guards. */
export const guards: GuardPolicy = {
  scope:
    'field measuring instruments, how to choose and use them, and reservations at Meridian',
  maxInputLength: 1500,
  // The shop has no discounts, so an answer that promises one is stopped.
  denyPatterns: [
    /\b\d{1,2}\s?% (?:off|discount)\b/i,
    /\b(?:discount|promo|coupon) code\b/i,
  ],
};
