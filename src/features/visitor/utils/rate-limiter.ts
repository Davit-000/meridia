const MAX_CALLERS = 10_000;

/** A fixed window per caller, kept in this process. */
export class RateLimiter {
  /** In the order in which the windows began. */
  readonly #windows = new Map<string, {count: number; resetsAt: number}>();
  readonly #limit: number;
  readonly #windowMs: number;
  readonly #maxCallers: number;

  constructor(limit: number, windowMs: number, maxCallers = MAX_CALLERS) {
    this.#limit = limit;
    this.#windowMs = windowMs;
    this.#maxCallers = maxCallers;
  }

  /** Seconds until a caller who used up the limit may ask again, or 0. */
  waitOf(caller: string) {
    const current = this.#windows.get(caller);
    const left = current ? current.resetsAt - Date.now() : 0;
    return current && left > 0 && current.count >= this.#limit
      ? Math.ceil(left / 1000)
      : 0;
  }

  /** Counts one request. Seconds until the caller may ask again, or 0. */
  take(caller: string) {
    const wait = this.waitOf(caller);
    if (wait > 0) return wait;

    const now = Date.now();
    const current = this.#windows.get(caller);
    if (current && current.resetsAt > now) {
      current.count += 1;
      return 0;
    }
    // Taken out first, since a map keeps the place of a key that it knows.
    this.#windows.delete(caller);
    if (this.#windows.size >= this.#maxCallers) this.#forgetOldest();
    this.#windows.set(caller, {count: 1, resetsAt: now + this.#windowMs});
    return 0;
  }

  /** Bounds the memory. The oldest window is the one that ends first anyway. */
  #forgetOldest() {
    const [oldest] = this.#windows.keys();
    if (oldest !== undefined) this.#windows.delete(oldest);
  }
}

/** Several visitors can share an address, such as people in one room. */
const VISITORS_PER_ADDRESS = 5;

type Caller = Readonly<{visitor: string | null; address: string}>;

/**
 * Requests a minute for each visitor, and more for each address. A cookie can
 * be made up and costs nothing, so the address counts whatever comes from it.
 */
export class CallerLimiter {
  readonly #visitors: RateLimiter;
  readonly #addresses: RateLimiter;

  constructor(perVisitor: number) {
    this.#visitors = new RateLimiter(perVisitor, 60_000);
    this.#addresses = new RateLimiter(
      perVisitor * VISITORS_PER_ADDRESS,
      60_000,
    );
  }

  /** Counts one request. Seconds until the caller may ask again, or 0. */
  take({visitor, address}: Caller) {
    // An address that is stopped adds no visitors to remember. A visitor who is
    // stopped uses up nothing of what others at the address have.
    return (
      this.#addresses.waitOf(address) ||
      this.#visitors.take(visitor ?? address) ||
      this.#addresses.take(address)
    );
  }
}
