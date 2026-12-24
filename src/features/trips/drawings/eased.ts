/** Moves a number to its target and slows down before it, at any frame rate. */
export class Eased {
  value: number;
  target: number;
  private speed = 0;

  constructor(
    value: number,
    /** Seconds it takes, about. */
    public seconds: number,
    /** A difference this small, in its own unit, is not seen on the map. */
    private readonly unseen = 0.002,
  ) {
    this.value = value;
    this.target = value;
  }

  jump(to = this.target) {
    this.value = this.target = to;
    this.speed = 0;
  }

  /** So close to its target that nobody would see it move. */
  get settled() {
    return (
      Math.abs(this.value - this.target) + Math.abs(this.speed) < this.unseen
    );
  }

  step(delta: number) {
    const pull = 2 / this.seconds;
    const x = pull * delta;
    const slow = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const away = this.value - this.target;
    const push = (this.speed + pull * away) * delta;
    this.speed = (this.speed - pull * push) * slow;
    this.value = this.target + (away + push) * slow;
  }
}
