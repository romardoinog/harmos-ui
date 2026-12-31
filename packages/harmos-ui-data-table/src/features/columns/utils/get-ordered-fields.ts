/**
 * Returns every field in order. The fields of `columnOrder` come first, and a new column of the app
 * goes to the end. A new column of the table goes behind the added column before it, or to the start.
 */
export default function getOrderedFields(
  addedFields: ReadonlyArray<string>,
  appFields: ReadonlyArray<string>,
  columnOrder: ReadonlyArray<string>,
): ReadonlyArray<string> {
  if (columnOrder.length === 0) return [...addedFields, ...appFields];
  const known = new Set([...addedFields, ...appFields]);
  const ordered = new Set<string>();
  for (const field of columnOrder) if (known.has(field)) ordered.add(field);
  for (const field of appFields) ordered.add(field);

  const fields = [...ordered];
  let nextIndex = 0;
  for (const field of addedFields) {
    if (!ordered.has(field)) fields.splice(nextIndex, 0, field);
    nextIndex = fields.indexOf(field) + 1;
  }
  return fields;
}
