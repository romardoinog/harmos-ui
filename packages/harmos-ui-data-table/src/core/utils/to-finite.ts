/**
 * Returns the fallback for a value that is not a finite number. A saved state or a prop of an app
 * without types can hold any value where the types say `number`.
 */
export default function toFinite<Fallback>(
  value: unknown,
  fallback: Fallback,
): number | Fallback {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
