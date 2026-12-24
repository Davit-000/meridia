/** More seconds than this between two pictures are too many. */
const SLOW = 1 / 33;
/** So many slow ones in a row, about, before anything is done about it. */
const PATIENCE = 24;
const MOST_PATIENCE = 384;
/** A picture that is done in this time could be drawn 60 times a second. */
const QUICK_MS = 16;

/**
 * Tells a machine that cannot keep up from one that is held back: a phone that
 * saves its battery, or a browser, gives 30 pictures a second however quick
 * they are drawn. Fewer pixels help only the first. So when the pictures come
 * slowly, one of them is timed.
 */
export const watchPace = (timePicture: () => number) => {
  let slow = 0;
  let patience = PATIENCE;

  /** Whether the pictures should have fewer pixels, after so many seconds. */
  return (seconds: number) => {
    slow = seconds > SLOW ? slow + 1 : Math.max(0, slow - 1);
    if (slow < patience) return false;
    slow = 0;
    const tooSlow = timePicture() > QUICK_MS;
    // Timing one costs one, so a limit is not looked into again and again.
    patience = tooSlow ? PATIENCE : Math.min(patience * 2, MOST_PATIENCE);
    return tooSlow;
  };
};
