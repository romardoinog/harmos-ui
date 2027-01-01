# HARMOS UI data table

The data table of HARMOS UI. The package is `@romardoinog/harmos-ui-data-table`.

Its code is in the folder `packages/harmos-ui-data-table` of the repository [harmos-ui](https://github.com/romardoinog/harmos-ui). The documentation site is in the folder [`docs`](https://github.com/romardoinog/harmos-ui/tree/main/docs) of the same repository.

## Install it

The package is in GitHub Packages, the npm registry of GitHub. Its base, `@romardoinog/harmos-ui`, is there too. The public npm registry, npmjs.org, does not have them. The install needs a GitHub personal access token (classic) with the scope `read:packages`.

The app needs React 19.3.1 or later and Tailwind CSS 4.1 or later.

1. Add a `.npmrc` file to the app. It sends only the `@romardoinog` packages to GitHub.

   ```ini
   @romardoinog:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
   ```

2. Set `GITHUB_PACKAGES_TOKEN` in the environment. Never write the token into the file.
3. Install the package and its base.

   ```bash
   bun add @romardoinog/harmos-ui @romardoinog/harmos-ui-data-table
   ```

### Add the styles

Import the styles after the ones of HARMOS UI.

```css
@import "tailwindcss";
@import "@romardoinog/harmos-ui/styles.css";
/* The page rules: page colours, squircle corners and the default focus ring. Leave this line out only if the app has its own page rules. */
@import "@romardoinog/harmos-ui/baseline.css";
@import "@romardoinog/harmos-ui-data-table/styles.css";
```

## Show a table

```tsx
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  customer: string;
  total: number;
  orderedOn: Date;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
  { field: "orderedOn", headerName: "Ordered on", type: "date" },
];

export default function OrderTable({
  orders,
}: {
  orders: ReadonlyArray<Order>;
}) {
  return (
    <DataTable label="Orders" rows={orders} columns={COLUMNS} showToolbar />
  );
}
```

[EXAMPLES.md](./EXAMPLES.md) has complete code for larger screens, for example rows from a server and editing.

## Let an AI agent use it

The package brings a guide for AI agents, for example Claude Code, Codex or Antigravity: [AGENTS.md](./AGENTS.md), [EXAMPLES.md](./EXAMPLES.md) and `llms.txt`. Add this line to the `AGENTS.md` or `CLAUDE.md` file of the app:

```md
Before you write or change a table, read `node_modules/@romardoinog/harmos-ui-data-table/AGENTS.md` and follow it.
```

## Change the language

The texts are English. `locales` has them in Arabic, Filipino, French, German, Japanese and Spanish. An app loads only the languages that it imports.

For one table, set `localeText`:

```tsx
import { DataTable } from "@romardoinog/harmos-ui-data-table";
import filipino from "@romardoinog/harmos-ui-data-table/locales/filipino";

<DataTable label="Orders" rows={rows} columns={columns} localeText={filipino} />;
```

For every table, set it once in the theme:

```tsx
import { createTheme, ThemeProvider } from "@romardoinog/harmos-ui";

const theme = createTheme({
  components: { DataTable: { defaultProps: { localeText: filipino } } },
});

<ThemeProvider theme={theme}>{app}</ThemeProvider>;
```

- To change one text, spread the language: `{ ...filipino, noRows: "Walang order" }`. Create the object outside of the component.
- Arabic also needs `dir="rtl"` on the `html` element, and `DirectionProvider` of `@romardoinog/harmos-ui` around the app.
- The dates and the numbers in the cells follow the language of the browser. A `valueFormatter` changes them.
- The built-in messages about an error in a formula follow the language. The text `formulaErrorText` of `localeText` writes them. An error text of the app shows as the app wrote it: the text of an error that a function of `formulaFunctions` throws or returns.
- The descriptions of the built-in functions stay English, unless the app replaces the functions with `formulaFunctions`.

## Work on it

Run `bun install` in the root folder of the repository. It installs the workspace, and it needs no token. The tests and the type-check use `@romardoinog/harmos-ui` from the folder `packages/harmos-ui`, through the workspace link in `devDependencies`. They read its built files, so run `bun run build` in the root folder first, and again after a change to `@romardoinog/harmos-ui`.

If you change a prop, a column option or a default, correct `AGENTS.md`, `EXAMPLES.md` and `llms.txt` in the same change.

`peerDependencies` holds the range of `@romardoinog/harmos-ui` that an app may install. If a new version of `@romardoinog/harmos-ui` is outside that range, change the range in the same commit.

`bun run check` in the root folder runs every check of the repository, and the [README of the repository](https://github.com/romardoinog/harmos-ui#readme) lists its steps. Run these commands in this folder:

| Command | Effect |
|---|---|
| `bun run typecheck` | Type-checks the source, the tests and the scripts |
| `bun run test` | Runs the tests |
| `bun run build` | Writes `dist`: one JavaScript file and one type file per source file |
| `bun run size` | Bundles a plain table from `dist` and fails over the byte limit in `scripts/check-size.ts` |
| `bun run examples` | Type-checks each complete example of `AGENTS.md` and `EXAMPLES.md` against the source |

`DataTable` loads these parts with `import()` at their first use: the side panels, the formula bar, the formula engine, the formula editor of a cell, the menu of the sort button, and the print, CSV and Excel export. If a change imports one of them statically, the size check fails.

A table with a formula column or a computed column waits for the formula engine before it starts. If the engine is missing, the table asks for the engine and the formula editor together and waits until both requests have ended. If the engine is here, the table starts at once, also while the formula editor is still on its way. Until it starts, it shows its frame and its column titles in the loading state, no control of it works, and `apiRef.current` is `null`. A table without formulas starts at once. A table with a `dataSource` never waits, because it computes no formula.

An edit never waits for the formula editor. If its code is not here when a cell opens, the cell takes the formula in a plain text field for that edit, and the table asks for the code again. This happens after a failed load of the formula editor. It also happens in a table that started with the engine here and the editor still on its way, for example a table with a `dataSource`. That field has no list of functions and no colors, and a click on a cell writes no reference there.

With `formulaReferencePicking`, the plain field keeps a formula that a click cannot finish. If the save would change the formula of the cell, a click on a cell that a formula can read saves nothing and leaves the edit open, and Enter saves the text as it stands. Any other click acts as it does in the formula editor. So these clicks end the edit: a click on a pinned row, a group, the checkbox column or an `actions` column, a click outside of the cells, and any click in a table with a `dataSource` or an active pivot.

`DataTable` waits in its own `Suspense` boundary. That boundary also catches a component of the app that suspends inside a cell, so the table then shows its loading state and not the fallback of the app. `apiRef.current` is `null` for that time too.

`restoreState` with computed columns waits for the engine too, if the page has not loaded it and the table has no `dataSource`. The state is then applied after the call returns, also while the table waits in its `Suspense` boundary. A table in a hidden `Activity` gets the state when it shows again. A table that has left the page for good does not get it. `addComputedColumn` and `setComputedColumns` do not wait: the first computed column of a table shows when the engine is here, and a filter that the app sets on it before that counts no row. To set a computed column together with a filter, a page or a selection, use `restoreState`.

To publish a new version, follow "Publish a package" in the README of the repository.

## Copyright

Copyright © 2026 Romar George Doinog. All rights reserved.

Romar George Doinog owns this code. The repository is public so that people can read it. It has no licence. Do not copy, change or publish the code without written permission from the owner.
