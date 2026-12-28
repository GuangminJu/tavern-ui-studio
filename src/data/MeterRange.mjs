// Module-private token stands in for C++ private constructors in JavaScript ESM.
const ConstructToken = Symbol('MeterRange.Construct');

export class MeterRange {
  constructor(token, current, max) {
    if (token !== ConstructToken) {
      throw new TypeError('MeterRange can only be constructed via MeterRange.parse()');
    }
    this.#current = current;
    this.#max = max;
    Object.freeze(this);
  }

  #current;
  #max;

  static parse(current, max) {
    if (typeof current !== 'number' || !Number.isFinite(current)) {
      return Object.freeze({ ok: false, error: 'NonFiniteCurrent' });
    }
    if (typeof max !== 'number' || !Number.isFinite(max)) {
      return Object.freeze({ ok: false, error: 'NonFiniteMax' });
    }
    const normalizedCurrent = Object.is(current, -0) ? 0 : current;
    const normalizedMax = Object.is(max, -0) ? 0 : max;
    return Object.freeze({
      ok: true,
      value: new MeterRange(ConstructToken, normalizedCurrent, normalizedMax),
    });
  }

  getCurrent() {
    return this.#current;
  }

  getMax() {
    return this.#max;
  }

  withBounds(nextCurrent, nextMax) {
    return MeterRange.parse(nextCurrent, nextMax);
  }

  equals(other) {
    return (
      other instanceof MeterRange &&
      other.#current === this.#current &&
      other.#max === this.#max
    );
  }
}
