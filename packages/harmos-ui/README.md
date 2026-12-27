# Harmos UI

React components with the API of Material UI, styled with Tailwind CSS. They work in the browser of a phone and of a computer.

The package is `@romardoinog/harmos-ui`. It is private.

The documentation site is the repository [harmos-ui-docs](https://github.com/romardoinog/harmos-ui-docs). It has a page with live examples and the API for each component.

## Install it

### Before it is published

The package is not published yet. Until then, install it from a file:

1. Run `bun pm pack` in `packages/harmos-ui`. It builds the package and writes a `.tgz` file.
2. Run this command in the app, with the path of that file:

   ```bash
   bun add @romardoinog/harmos-ui@file:<path of the file>
   ```

### After it is published

The package will be in GitHub Packages, the npm registry of GitHub. A person needs read access to this repository and a GitHub token with the scope `read:packages`.

1. Add a `.npmrc` file to the app. It sends only the `@romardoinog` packages to GitHub.

   ```ini
   @romardoinog:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
   ```

2. Set `GITHUB_PACKAGES_TOKEN` in the environment. Never write the token into the file.
3. Install the package.

   ```bash
   bun add @romardoinog/harmos-ui
   ```

## Use it in an app

The app needs React 19 and Tailwind CSS 4.

1. Import the styles in the CSS file of the app, after Tailwind.

   ```css
   @import "tailwindcss";
   @import "@romardoinog/harmos-ui/styles.css";
   /* Optional: page colours, squircle corners and the focus ring. */
   @import "@romardoinog/harmos-ui/baseline.css";
   ```

2. Use the components.

   ```tsx
   import { Button, TextField } from "@romardoinog/harmos-ui";

   <TextField label="Name" />
   <Button variant="contained" color="success">Save</Button>
   ```

3. Put a `SnackbarProvider` around the app if it shows snackbars.

The package ships JavaScript with type files, and no built CSS. The Tailwind build of the app writes the classes. Each component also has its own path, for example `@romardoinog/harmos-ui/Button`.

[CUSTOMIZING.md](packages/harmos-ui/CUSTOMIZING.md) shows how to change colours, defaults and variants without editing a component. It also lists the parts of each component.

### For AI agents

The package ships [AGENTS.md](packages/harmos-ui/AGENTS.md), a guide for AI agents, and `llms.txt`, which points to it. An agent does not look inside `node_modules` by itself, so add this line to the `AGENTS.md` or `CLAUDE.md` of the app:

```md
Before you write or change UI, read `node_modules/@romardoinog/harmos-ui/AGENTS.md` and follow it.
```

## Move from Material UI

1. Replace the import `@mui/material` with `@romardoinog/harmos-ui`.
2. Change the props in this table.
3. Move the theme: `styleOverrides` becomes `classes`, and `variants` keeps its shape with `classes` in place of `style`.
4. Move `palette`, `shape` and `typography` to CSS variables.

| Material UI | Harmos UI |
|---|---|
| `sx={{ mt: 2 }}` | `className="mt-4"` |
| `component={Link}` | `render={<Link to="…" />}` |
| `slotProps`, `styleOverrides` | `classes` |
| `spacing={2}` is 16px | `spacing={4}` is 16px |
| `<Select><MenuItem /></Select>` | `<Select options={[{ value, label }]} />` |
| `Select` `onChange={(event) => event.target.value}` | `onChange={(event, value) => …}` |
| `Checkbox` `onChange={(event) => event.target.checked}` | `onChange={(event, checked) => …}` |
| `<Tabs><Tab /></Tabs>` | `<Tabs tabs={<Tab />}>` with a `TabPanel` per tab |
| `<AccordionSummary>` | `<AccordionItem summary="…">` |
| `<Dialog open onClose>` | The same, or `trigger={<Button />}` without own state |
| `<Snackbar open message>` | `useSnackbar().enqueueSnackbar({ message })` |
| `CssBaseline` | `baseline.css` |

Not included: `freeSolo` on `Autocomplete`, the Material icons, and the charts, the time pickers and the tree view of MUI X. Any icon library works, for example `startIcon={<Plus />}` from `lucide-react`.

## Work on Harmos UI

| Command | Effect |
|---|---|
| `bun install` | Installs the workspace |
| `bun run check` | Runs the type-check, the lint, the tests, the build and the size check |
| `bun run build` | Writes `dist`: one JavaScript file and one type file per source file |
| `bun run size` | Bundles one import of `Button` from `dist` and fails if the bundle is over the byte limit in `scripts/checkSize.ts` |

To publish a new version:

1. Change `version` in `packages/harmos-ui/package.json`.
2. Merge the change.
3. Start the `Publish` workflow on GitHub. It runs the full check first, and it skips a version that is already published.

To add a component:

1. Write it in `packages/harmos-ui/src/components`, with `createStyles`, `useThemeProps` and `useSlotClasses`.
2. Add its props to `packages/harmos-ui/src/theme/components.ts`.
3. Export it from `packages/harmos-ui/src/index.ts`.
4. Add it to the table in `packages/harmos-ui/CUSTOMIZING.md`. If it replaces another choice, also add it to the table in `packages/harmos-ui/AGENTS.md`.
5. After the publish, add its page with examples to `harmos-ui-docs`.
