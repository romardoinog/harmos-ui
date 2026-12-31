## Server contract

The table calls `getRows` with one object, and your code sends it to the server in the form that your API uses. This is the object as JSON, for the second page of 25 rows, with one sort, one rule and one search word:

```json
{
  "sortModel": [{ "field": "name", "sort": "asc" }],
  "filterModel": {
    "items": [
      { "id": 1, "field": "status", "operator": "is", "value": "active" }
    ],
    "quickFilterValues": ["cruz"]
  },
  "paginationModel": { "page": 1, "pageSize": 25 },
  "start": 25,
  "end": 49,
  "groupKeys": [],
  "groupFields": [],
  "aggregationModel": {},
  "pivotModel": null
}
```

| Field                                                        | What the server does                                                                                                                    |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `sortModel`                                                  | Sort by the first item. The next item decides between rows that the first one finds equal. An empty list means the order of the server. |
| `filterModel.items`                                          | The rules of the filter. The next table lists the operators.                                                                            |
| `filterModel.logicOperator`                                  | With `"or"`, a row must match one rule. With `"and"` or no value, a row must match all of them.                                         |
| `filterModel.quickFilterValues`                              | The words of the search box. A row must hold each word in one of its columns.                                                           |
| `start`, `end`                                               | The first and the last row to return. Both count from 0, and `end` is part of the range.                                                |
| `paginationModel`                                            | The same range as a page number and a page size.                                                                                        |
| `groupKeys`, `groupFields`, `aggregationModel`, `pivotModel` | Only for [groups from the server](/data-table/server-groups).                                                                           |

Return the `rows` of the range. Return as `rowCount` the number of all rows that match the filter.

### Filter operators

The `type` of a column decides which operators a person can pick. The server gets the name in `operator` and the typed value in `value`.

| Column `type`                                                           | `operator`                                                                       | `value`                     |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------- |
| `string` (the default), `longText`, `custom`                            | `contains`, `doesNotContain`, `equals`, `doesNotEqual`, `startsWith`, `endsWith` | a text                      |
| `number`                                                                | `=`, `!=`, `>`, `>=`, `<`, `<=`                                                  | a number                    |
| `date`                                                                  | `is`, `not`, `after`, `onOrAfter`, `before`, `onOrBefore`                        | a day as text, `YYYY-MM-DD` |
| `dateTime`                                                              | the same as `date`                                                               | a moment as UTC text        |
| `boolean`                                                               | `is`                                                                             | `true` or `false`           |
| `singleSelect`                                                          | `is`, `not`                                                                      | the value of one option     |
| `multiSelect`                                                           | `contains`, `doesNotContain`                                                     | the value of one option     |
| `string`, `longText`, `custom`, `number`, `singleSelect`, `multiSelect` | `isAnyOf`                                                                        | a list of such values       |
| every type but `boolean` and `singleSelect`                             | `isEmpty`, `isNotEmpty`                                                          | no value                    |

- A rule can arrive with no `value`, or with `null`, while a person has not typed one yet. Ignore such a rule, unless its operator is `isEmpty` or `isNotEmpty`.
- In the types, `operator` is a `string` and `value` is `unknown`, and a column with `filterOperators` can send its own names. Accept only the fields and the operators that the server knows, and answer every other one with an error.
- The table ignores the letter case of a text when it filters in the browser. Do the same on the server, so both ways give the same rows.

### Dates

A `date` rule holds a calendar day, `YYYY-MM-DD`, with no time and no time zone. The table sends no time zone. If the server stores moments, it needs the time zone of the person to know where that day starts and ends. Send it in your own `getRows`, for example `Intl.DateTimeFormat().resolvedOptions().timeZone`.

A `dateTime` rule that a person typed holds a moment as UTC text, for example `2026-12-30T16:00:00.000Z`. The person picks a local day and time, and the table turns it into UTC. A rule that the app sets itself keeps the value that the app gave it.

### Cap the range

`end` is `Number.MAX_SAFE_INTEGER` when the table asks for every row: for the rows of a group, with `pagination={false}`, and with a page size of -1. With [lazy loading](/data-table/lazy-loading), the table always asks for a real range. A server that reads `end - start + 1` rows would read the whole table for such a request. Set the largest number of rows on the server, and never return more.

### Export

With a `dataSource`, a CSV export holds only the rows that the table has loaded: the open page and the open groups, or with lazy loading each range that the table has loaded. Excel and print read the same rows. The table asks the server for no other page. For a file with every row, build the file on the server.

### Stop an old request

`getRows` gets `{ signal }` as its second argument. Pass it to `fetch`. The table aborts the signal when a new sort, a new filter, a new page or a new `dataSource` replaces the request. The table does not abort it when the table leaves the page.

```ts
const dataSource: DataSource<User> = {
  async getRows(params, { signal }) {
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal,
    });
    if (!response.ok) throw new Error(`Users: ${response.status}`);
    return response.json();
  },
};
```

### A reference handler

This handler reads the object from the body of a `POST` request. It accepts only the fields and the operators that it knows, ignores a rule without a value, and caps the range. `findUsers` stands for the query of your database, which must pass each value as a parameter. The sample trusts the shape of the body, so check the body first with the schema library of your server.

```ts
/** Each field that a person may sort or filter, with the operators that this server answers. */
const FIELDS = new Map([
  ["name", new Set(["contains", "equals", "startsWith", "isEmpty"])],
  ["status", new Set(["is", "not", "isAnyOf"])],
  ["joined", new Set(["is", "after", "before"])],
]);
const NO_VALUE = new Set(["isEmpty", "isNotEmpty"]);
const MAX_ROWS = 500;

const refuse = (message: string) => Response.json({ message }, { status: 400 });

export async function getUsers(request: Request): Promise<Response> {
  const { sortModel, filterModel, start, end } = await request.json();

  const rules = [];
  for (const { field, operator, value = null } of filterModel.items) {
    if (FIELDS.get(field)?.has(operator) !== true)
      return refuse("Unknown filter");
    // A person has not typed the value of this rule yet.
    if (value == null && !NO_VALUE.has(operator)) continue;
    rules.push({ field, operator, value });
  }

  const sorts = [];
  for (const { field, sort } of sortModel) {
    if (!FIELDS.has(field)) return refuse("Unknown sort");
    sorts.push({ field, isDescending: sort === "desc" });
  }

  const isRange = Number.isInteger(start) && Number.isInteger(end);
  if (!isRange || start < 0 || end < start) return refuse("Unknown range");
  // `end` is part of the range, and it can be `Number.MAX_SAFE_INTEGER`.
  const limit = Math.min(end - start + 1, MAX_ROWS);

  const { rows, rowCount } = await findUsers({
    rules,
    isAnyRule: filterModel.logicOperator === "or",
    words: filterModel.quickFilterValues ?? [],
    sorts,
    offset: start,
    limit,
  });
  return Response.json({ rows, rowCount });
}
```
