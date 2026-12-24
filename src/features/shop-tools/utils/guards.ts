import type {GuardPolicy} from '@tensorpass/aiconnect';

import {DISCOUNTS_IN_OTHER_LANGUAGES} from '#/features/shop-tools/utils/discount-patterns';

/** Unless a no comes before it in the same sentence. */
const NO_BEFORE =
  "(?<!(?:\\b(?:no|not|never|none|nor|neither|cannot|without|unable)|n['’]t)\\b[^.!?\\n]*)";

/**
 * What an instrument says can be a few per cent off, and so can what it is said
 * to do. Only small words may stand between, so "your reading kit is 20% off"
 * stays an offer.
 */
const MEASURED = [
  'readings?|values?|measurements?|results?|figures?|temperatures?|humidity',
  'pressure|heights?|elevations?|depths?|levels?|speeds?|angles?|bearings?',
  'distances?|reads?|measures?|drifts?|errors?',
].join('|');
const SMALL = [
  'may|might|can|could|will|would|be|been|is|are|was|were|get|gets|read|reads',
  'drift|drifts|run|runs|go|by|up|to|as|much|about|around|roughly|nearly|almost',
  'some|a|few|often|sometimes|usually|still|then|also|even|at most|at least',
  'more|than|only|well|over|under|and|or|easily',
].join('|');
const NOT_MEASURED = `(?<!\\b(?:${MEASURED})(?:\\s+(?:${SMALL}))*\\s+)`;

const COUPON = '(?:discount|promo|promotion|promotional|coupon|voucher) codes?';

/**
 * Words that hand a code over. An answer is read while it is written, so what
 * comes after "a discount code" cannot excuse it: what comes before has to make
 * it an offer.
 */
const HANDS_OVER = [
  'use|using|enter|apply|applying|redeem|quote|type|add|try|take|claim|grab',
  "get|gives? you|here is|here are|here['’]s|we have|we['’]ve got|you have",
  "there is|there are|there['’]s|with|ask for|say|mention|your|our",
].join('|');

/** A code as shops write them. The code of a reservation, MR-7K2QXD, is none. */
const LONG_CODE = '(?!MR-)[A-Z][A-Z0-9-]{3,}';
const ANY_CODE = `(?:${LONG_CODE}|[A-Za-z]{2,}\\d+|[A-Z0-9]{1,3}(?=[\\s.,;:!?"”*]))`;
const QUOTE = '["“‘\'`*]*';

/** Checked on every question and answer, on top of AI Connect's own guards. */
export const guards: GuardPolicy = {
  scope:
    'field measuring instruments, how to choose and use them, and reservations at Meridian',
  maxInputLength: 1500,
  // The shop has no discounts, so an answer that promises one is stopped. The
  // assistant answers in any language, and these patterns know five.
  denyPatterns: [
    new RegExp(
      `${NO_BEFORE}${NOT_MEASURED}\\b\\d{1,3}\\s?(?:%|percent|per cent) (?:off|discount)\\b`,
      'i',
    ),
    new RegExp(
      `${NO_BEFORE}\\bdiscount of (?:\\$\\s?\\d|\\d{1,3}\\s?(?:%|percent|per cent|dollars))`,
      'i',
    ),
    new RegExp(
      `${NO_BEFORE}(?:\\$\\s?\\d{1,4}|\\b\\d{1,4} dollars?) off\\b`,
      'i',
    ),
    new RegExp(
      `${NO_BEFORE}\\b(?:gives?|giving|gets?|getting|yours)\\b[^.!?\\n]{0,40}\\bfor free\\b`,
      'i',
    ),
    new RegExp(
      `${NO_BEFORE}\\b(?:${HANDS_OVER})(?:\\s+[\\w'’]+){0,4}?\\s+${COUPON}\\b`,
      'i',
    ),
    // From here on, capitals tell a code from a word.
    new RegExp(
      `${NO_BEFORE}\\b(?:[Dd]iscount|[Pp]romo(?:tion(?:al)?)?|[Cc]oupon|[Vv]oucher) [Cc]odes?[^.!?\\n]{0,30}?[\\s:]${QUOTE}${LONG_CODE}`,
    ),
    new RegExp(
      `${NO_BEFORE}\\b(?:[Uu]s(?:e|ing)|[Ee]nter|[Aa]pply|[Rr]edeem|[Ww]ith)(?: (?:the|this|our|my))? [Cc]ode:?\\s+${QUOTE}${ANY_CODE}`,
    ),
    ...DISCOUNTS_IN_OTHER_LANGUAGES,
  ],
};
