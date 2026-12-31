/** Whether two objects of one shape have the same values, so the older one can stay in use. */
export default function isSameObject<Value extends object>(
  a: Value,
  b: Value,
): boolean {
  if (Object.is(a, b)) return true;
  for (const key in b) if (!Object.is(a[key], b[key])) return false;
  return true;
}
