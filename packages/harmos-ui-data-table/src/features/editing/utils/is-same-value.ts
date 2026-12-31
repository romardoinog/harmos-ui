/** The pairs of objects that the running comparison has reached. */
type ReachedPairs = Map<object, Set<object>>;

/**
 * Whether a value is an object without a class. An instance of a class can hold private state, so
 * its keys do not tell whether it is equal.
 */
export function isPlainObject(value: unknown): value is object {
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** Whether the comparison has the pair already. A value can hold itself, which would never end. */
function isReached(value: object, other: object, reached: ReachedPairs) {
  const partners = reached.get(value) ?? new Set();
  if (partners.has(other)) return true;
  reached.set(value, partners.add(other));
  return false;
}

function isEqual(
  value: unknown,
  other: unknown,
  reached: ReachedPairs,
): boolean {
  if (Object.is(value ?? null, other ?? null)) return true;
  if (value instanceof Date && other instanceof Date) {
    return Object.is(value.getTime(), other.getTime());
  }
  if (Array.isArray(value) && Array.isArray(other)) {
    if (value.length !== other.length) return false;
    if (isReached(value, other, reached)) return true;
    return value.every((item, index) => isEqual(item, other[index], reached));
  }
  if (!isPlainObject(value) || !isPlainObject(other)) return false;
  const keys = Object.keys(value);
  if (keys.length !== Object.keys(other).length) return false;
  if (isReached(value, other, reached)) return true;
  return keys.every(
    (key) =>
      Object.hasOwn(other, key) &&
      isEqual(Reflect.get(value, key), Reflect.get(other, key), reached),
  );
}

/**
 * Whether two values of a cell are equal. Two dates count by their time, two lists by their items
 * and two plain objects by their keys, because an editor or a server creates a new object for the
 * same value. `undefined` counts as null.
 */
export default function isSameValue(value: unknown, other: unknown): boolean {
  return isEqual(value, other, new Map());
}
