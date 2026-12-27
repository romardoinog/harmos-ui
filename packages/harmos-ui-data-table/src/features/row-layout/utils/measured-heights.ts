import { type RowId } from "../../rows/types";

type Heights = ReadonlyMap<RowId, number>;

/** How many recent heights each batch copies at most, before they move to the settled ones. */
const MAX_RECENT = 1000;

const NO_IDS: ReadonlyArray<RowId> = [];

function mergeHeights(heights: Heights, added: Heights): Map<RowId, number> {
  const merged = new Map(heights);
  for (const [id, height] of added) merged.set(id, height);
  return merged;
}

/**
 * Measured heights that share the settled ones with the heights before them, so a new batch copies
 * only the recent ones.
 */
class PatchedHeights implements Heights {
  readonly settled: Heights;
  /** They win over the settled ones. */
  readonly recent: Heights;
  private merged: Heights | null = null;

  constructor(settled: Heights, recent: Heights) {
    this.settled = settled;
    this.recent = recent;
  }

  get(id: RowId) {
    return this.recent.get(id) ?? this.settled.get(id);
  }

  has(id: RowId) {
    return this.recent.has(id) || this.settled.has(id);
  }

  /** Copies every height. The table reads by id only, but an app can list the ones in the state. */
  toMap(): Heights {
    this.merged ??= mergeHeights(this.settled, this.recent);
    return this.merged;
  }

  get size() {
    return this.toMap().size;
  }

  forEach(run: (height: number, id: RowId, heights: Heights) => void) {
    this.toMap().forEach(run);
  }

  entries() {
    return this.toMap().entries();
  }

  keys() {
    return this.toMap().keys();
  }

  values() {
    return this.toMap().values();
  }

  [Symbol.iterator]() {
    return this.entries();
  }
}

/** Returns new heights with the added ones, or the same object if there are none to add. */
export function addMeasuredHeights(heights: Heights, added: Heights): Heights {
  if (added.size === 0) return heights;
  const isPatched = heights instanceof PatchedHeights;
  const next = new PatchedHeights(
    isPatched ? heights.settled : heights,
    isPatched ? mergeHeights(heights.recent, added) : added,
  );
  return next.recent.size > MAX_RECENT ? next.toMap() : next;
}

/**
 * Returns the rows whose height differs between two states, where `after` is the later one. Null if
 * they share no settled heights, because every row can then differ.
 */
export function listChangedHeights(
  before: Heights,
  after: Heights,
): ReadonlyArray<RowId> | null {
  if (before === after) return NO_IDS;
  if (!(after instanceof PatchedHeights)) return null;
  const settled = before instanceof PatchedHeights ? before.settled : before;
  if (settled !== after.settled) return null;
  const ids: Array<RowId> = [];
  for (const [id, height] of after.recent) {
    if (before.get(id) !== height) ids.push(id);
  }
  return ids;
}
