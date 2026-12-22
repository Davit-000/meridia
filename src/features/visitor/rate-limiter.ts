const MAX_CALLERS = 10_000;

/** A fixed window per caller, kept in this process. */
export class RateLimiter {
  readonly #windows = new Map<string, {count: number; resetsAt: number}>();
  readonly #limit: number;
  readonly #windowMs: number;

  constructor(limit: number, windowMs: number) {
    this.#limit = limit;
    this.#windowMs = windowMs;
  }

  /** Seconds until the caller may ask again, or 0. */
  take(caller: string) {
    const now = Date.now();
    const current = this.#windows.get(caller);
    if (!current || current.resetsAt <= now) {
      // Forgetting everyone bounds the memory a flood of addresses can take.
      if (this.#windows.size >= MAX_CALLERS) this.#windows.clear();
      this.#windows.set(caller, {count: 1, resetsAt: now + this.#windowMs});
      return 0;
    }
    current.count += 1;
    return current.count > this.#limit
      ? Math.ceil((current.resetsAt - now) / 1000)
      : 0;
  }
}
