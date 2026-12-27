# Harmos UI data table

The data table of Harmos UI, in the way of the MUI X Data Grid. The package is `@romardoinog/harmos-ui-data-table`. It is private.

The documentation is on the documentation site, in the repository [harmos-ui-docs](https://github.com/romardoinog/harmos-ui-docs).

## Install it

### Before it is published

The package is not published yet. Until then, install it from a file:

1. Run `bun pm pack` in this repository, and in `packages/harmos-ui` of [harmos-ui](https://github.com/romardoinog/harmos-ui). Each command writes a `.tgz` file.
2. Put the two files into a folder `vendor` in the app.
3. Name them in `package.json`, and run `bun install`. The entry in `overrides` gives the data table the same file. Without it, Bun looks for `@romardoinog/harmos-ui` in the npm registry.

   ```json
   {
     "dependencies": {
       "@romardoinog/harmos-ui": "file:vendor/romardoinog-harmos-ui-0.2.4.tgz",
       "@romardoinog/harmos-ui-data-table": "file:vendor/romardoinog-harmos-ui-data-table-0.2.4.tgz"
     },
     "overrides": {
       "@romardoinog/harmos-ui": "file:vendor/romardoinog-harmos-ui-0.2.4.tgz"
     }
   }
   ```

To take a newer build of `@romardoinog/harmos-ui`, raise its `version` before you pack it, and change the file name everywhere in `package.json` (the dependency and `overrides`). With the same version, Bun keeps the old build, and a frozen install fails because `bun.lock` holds the old checksum. Keep the old file until `bun install` has run, because `bun.lock` still names it. Then delete it.

### After it is published

The package will be in GitHub Packages, the npm registry of GitHub. A person needs a GitHub token with the scope `read:packages`, and read access to this repository and to [harmos-ui](https://github.com/romardoinog/harmos-ui).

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

Import the styles after the ones of Harmos UI.

```css
@import "tailwindcss";
@import "@romardoinog/harmos-ui/styles.css";
@import "@romardoinog/harmos-ui-data-table/styles.css";
```

## Let an AI agent use it

The package brings a guide for AI agents, for example Claude Code: [AGENTS.md](./AGENTS.md), [EXAMPLES.md](./EXAMPLES.md) and `llms.txt`. Add this line to the `AGENTS.md` or `CLAUDE.md` file of the app:

```md
Before you write or change a table, read `node_modules/@romardoinog/harmos-ui-data-table/AGENTS.md` and follow it.
```

If you change a prop, a column option or a default, correct these files in the same change.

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
- Arabic also needs `dir="rtl"` on the page.
- The dates and the numbers in the cells follow the language of the browser. A `valueFormatter` changes them.
- The messages about an error in a formula stay English. The descriptions of the built-in functions also stay English, unless the app replaces the functions with `formulaFunctions`.

## Work on it

`vendor` holds the packed `@romardoinog/harmos-ui` for the tests and the type-check, because that package is not published yet. To test against a newer one, replace the file as in [Before it is published](#before-it-is-published). Here the dependency stands in `devDependencies`.

| Command | Effect |
|---|---|
| `bun run check` | Runs the type-check, the lint, the tests, the build and the size check |
| `bun run build` | Writes `dist`: one JavaScript file and one type file per source file |
| `bun run size` | Bundles a plain table from `dist` and fails over the byte limit in `scripts/check-size.ts` |

`DataTable` loads these parts with `import()` at their first use: the side panels, the formula bar, the formula engine, the formula editor of a cell, and the print and CSV export. If a change imports one of them statically, the size check fails.

A table with a formula column or a computed column waits for the formula engine before it starts. If the engine is missing, the table asks for the engine and the formula editor together and waits until both requests have ended. If the engine is here, the table starts at once, also while the formula editor is still on its way. Until it starts, it shows its frame and its column titles in the loading state, no control of it works, and `apiRef.current` is `null`. A table without formulas starts at once. A table with a `dataSource` never waits, because it computes no formula.

An edit never waits for the formula editor. If its code is not here when a cell opens, the cell takes the formula in a plain text field for that edit, and the table asks for the code again. This happens after a failed load of the formula editor. It also happens in a table that started with the engine here and the editor still on its way, for example a table with a `dataSource`. That field has no list of functions and no colors, and a click on a cell writes no reference there.

With `formulaReferencePicking`, the plain field keeps a formula that a click cannot finish. If the save would change the formula of the cell, a click on a cell that a formula can read saves nothing and leaves the edit open, and Enter saves the text as it stands. Any other click acts as it does in the formula editor. So these clicks end the edit: a click on a pinned row, a group, the checkbox column or an `actions` column, a click outside of the cells, and any click in a table with a `dataSource` or an active pivot.

`DataTable` waits in its own `Suspense` boundary. That boundary also catches a component of the app that suspends inside a cell, so the table then shows its loading state and not the fallback of the app. `apiRef.current` is `null` for that time too.

`restoreState` with computed columns waits for the engine too, if the page has not loaded it and the table has no `dataSource`. The state is then applied after the call returns, also while the table waits in its `Suspense` boundary. A table in a hidden `Activity` gets the state when it shows again. A table that has left the page for good does not get it. `addComputedColumn` and `setComputedColumns` do not wait: the first computed column of a table shows when the engine is here, and a filter that the app sets on it before that counts no row. To set a computed column together with a filter, a page or a selection, use `restoreState`.

To publish a new version:

1. Change `version` in `package.json`.
2. Merge the change.
3. Start the `Publish` workflow on GitHub. It runs the full check first, and it skips a version that is already published.
