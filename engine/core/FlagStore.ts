import type { Condition, FlagAdds, FlagsFile, FlagValue, FlagWrites, NumericTest } from './types.ts';

/**
 * Flat key-value state: booleans and integers. Dialogue gates, hotspot
 * variants and puzzle state all read from this one store, and it is also
 * the entire save file.
 */
export class FlagStore {
  private values = new Map<string, FlagValue>();
  private readonly definitions = new Map<string, FlagsFile['flags'][number]>();
  /**
   * `fingerprint()`'s string, kept until the next write. Every write goes through `reset`, `set` or `restore`, and
   * each clears it (the check review, 2027-01-01: the purity guard rebuilt it twice a choice, half the dialogue walk).
   */
  private printed: string | null = null;

  constructor(file: FlagsFile) {
    for (const def of file.flags) {
      this.definitions.set(def.id, def);
    }
    this.reset();
  }

  reset(): void {
    this.printed = null;
    this.values.clear();
    for (const [id, def] of this.definitions) {
      this.values.set(id, def.initial);
    }
  }

  isDefined(id: string): boolean {
    return this.definitions.has(id);
  }

  /**
   * Every flag id the registry declares.
   *
   * The gauntlet's `flags` control refuses anything not in here, which is what
   * keeps it a NARROW control rather than a general state setter: an id no
   * content gates on cannot put the game into a state a player could reach, so
   * writing one would produce a panel of a state that does not exist.
   */
  declaredIds(): string[] {
    return [...this.definitions.keys()];
  }

  /** The ids currently true. Identifiers, for the probe. Never content. */
  trueIds(): string[] {
    return [...this.values.entries()].filter(([, value]) => value === true).map(([id]) => id);
  }

  /**
   * Every numeric flag and its value.
   *
   * SEPARATE FROM `trueIds` BECAUSE A COUNTER HAS NO TRUE. Errata 60 makes ACT
   * a number written at exactly four places, and a proof that has to establish
   * "the room is in Act III" cannot do it from a list of booleans -- it would
   * read ACT's absence from that list as ACT being false, which is not a state
   * ACT has.
   */
  counters(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [id, value] of this.values) if (typeof value === 'number') out[id] = value;
    return out;
  }

  get(id: string): FlagValue {
    const value = this.values.get(id);
    if (value === undefined) {
      throw new Error(`Undefined flag read: ${id}`);
    }
    return value;
  }

  getBoolean(id: string): boolean {
    return this.get(id) === true;
  }

  getNumber(id: string): number {
    const value = this.get(id);
    return typeof value === 'number' ? value : 0;
  }

  set(id: string, value: FlagValue): void {
    if (!this.definitions.has(id)) {
      throw new Error(`Undefined flag write: ${id}`);
    }
    this.printed = null;
    this.values.set(id, value);
  }

  applyWrites(writes?: FlagWrites): void {
    if (!writes) return;
    for (const [id, value] of Object.entries(writes)) {
      this.set(id, value);
    }
  }

  applyAdds(adds?: FlagAdds): void {
    if (!adds) return;
    for (const [id, delta] of Object.entries(adds)) {
      this.set(id, this.getNumber(id) + delta);
    }
  }

  /** Every key must pass. An absent or empty condition holds. */
  test(condition?: Condition): boolean {
    if (!condition) return true;
    for (const [id, expected] of Object.entries(condition)) {
      if (!this.testOne(id, expected)) return false;
    }
    return true;
  }

  private testOne(id: string, expected: Condition[string]): boolean {
    const actual = this.get(id);
    if (typeof expected === 'boolean') return actual === expected;
    if (typeof expected === 'number') return actual === expected;
    return this.testNumeric(typeof actual === 'number' ? actual : 0, expected);
  }

  private testNumeric(actual: number, test: NumericTest): boolean {
    if (test.atLeast !== undefined && actual < test.atLeast) return false;
    if (test.atMost !== undefined && actual > test.atMost) return false;
    if (test.equals !== undefined && actual !== test.equals) return false;
    return true;
  }

  snapshot(): Record<string, FlagValue> {
    return Object.fromEntries(this.values);
  }

  /** Every flag and its value as one string: equal exactly when `snapshot()` would be. Recomputed only after a write. */
  fingerprint(): string {
    this.printed ??= JSON.stringify(this.snapshot());
    return this.printed;
  }

  /**
   * Restores a snapshot. Flags absent from the snapshot fall back to their
   * declared initial value, so a save written before a flag existed still
   * loads cleanly. Unknown keys are dropped rather than trusted.
   */
  restore(snapshot: Record<string, FlagValue>): void {
    this.reset();
    for (const [id, value] of Object.entries(snapshot)) {
      if (this.definitions.has(id)) {
        this.printed = null;
        this.values.set(id, value);
      }
    }
  }
}
