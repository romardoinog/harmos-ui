---
name: harmos-ui
description: Build React screens with HARMOS UI, the design system in `@romardoinog/harmos-ui` and `@romardoinog/harmos-ui-data-table`. Use it to install HARMOS UI in an app, to pick a component, to write or change a screen, form, dialog or data table, or to change the theme of an app that uses HARMOS UI.
---

# HARMOS UI

HARMOS UI is a design system for React 19, built on Base UI and Tailwind CSS 4. The components and the theme hold the class names, so a screen stays short and a new look is a small edit. It has two packages:

- `@romardoinog/harmos-ui`: the components and the theme
- `@romardoinog/harmos-ui-data-table`: `DataTable`, for many rows that a person sorts, filters, edits, groups or exports

## Start here

Look for `node_modules/@romardoinog/harmos-ui/AGENTS.md` in the app.

- **The file is there.** Read it and follow it. It belongs to the installed version, so it wins if this skill says something else. Before you write a table, also read `node_modules/@romardoinog/harmos-ui-data-table/AGENTS.md`.
- **The file is not there.** Use this skill to plan the screen, then [install the package](#install). After the install, read that file before you write code.

## What it looks like

| Part | Default |
|---|---|
| Page and text | An almost white page `#f6f8fc` with almost black text `#0b0d17`. Dark mode swaps the two |
| Blocks | White cards, `#171922` in dark mode, with a thin line and no shadow. Only windows and menus have a shadow |
| Accent | Cobalt blue `#1d3bff` on the main button, `#6f86ff` as text in dark mode |
| Status | Green, amber and red, each as text and as a fill |
| Corners | 16px on buttons and fields, 24px on cards and dialogs. With `baseline.css`, a browser that supports it draws squircles |
| Font | Mona Sans. Titles have a weight of 600, buttons and labels 500 |
| Phone | Controls grow to 44px for a finger. The rows of a `DataTable` become cards |

An app changes all of this in its CSS variables and its theme, and not on a screen.

## Pick the parts

Read the list before you build a part yourself:

- [Components](references/components.md): each component by group, with the need it fits
- [Data table](references/data-table.md): each feature of `DataTable`

Then copy the closest example and change its content:

- [Examples of screens](references/examples.md): a form with errors, a list with details, a confirmation before a delete, and a row of settings
- [A form in a dialog](references/dialog-form.md): the form goes inside `DialogContent`. A form around all parts of the dialog stops the scroll of a long form
- [Examples of tables](references/data-table-examples.md): a list with actions, filters above the table, rows from a server, editing, and groups with totals

## Install

Ask the user before you add a package. Add the data table only if a screen needs it.

**No app yet?** HARMOS UI needs an app with React 19 and Tailwind CSS 4. Ask the user before you create one. If the user names no other tool, create a Vite app:

```bash
bun create vite my-app --template react-ts
cd my-app
bun install
bun add tailwindcss @tailwindcss/vite
```

Add `tailwindcss()` from `@tailwindcss/vite` to the plugins in `vite.config.ts`. If the app calls an API on another port with a relative address such as `/api`, add `server: { proxy: { "/api": "http://localhost:3000" } }` to the same file, with the port of the API.

1. The packages are on GitHub Packages and not on npmjs.org. An install needs a GitHub token. Add this `.npmrc` to the app:

   ```ini
   @romardoinog:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
   ```

   `GITHUB_PACKAGES_TOKEN` is a GitHub token with the scope `read:packages`. The user sets it in the environment. Never ask for the token in the chat, print it, or write it into a file.

   If the install answers 401, 403 or 404, stop the install and tell the user what the registry answered. The token may be missing, or it may lack the scope `read:packages`. Don't look for the packages in another registry.

2. Install with the package manager of the app, for example:

   ```bash
   bun add @romardoinog/harmos-ui
   ```

3. Import the styles in the CSS file of the app, after Tailwind. Without them, the components have no look, and no build error tells you. Leave the last line out if the app has no data table.

   ```css
   @import "tailwindcss";
   @import "@romardoinog/harmos-ui/styles.css";
   @import "@romardoinog/harmos-ui/baseline.css";
   @import "@romardoinog/harmos-ui-data-table/styles.css";
   ```

4. Install `@fontsource-variable/mona-sans` and add `@import "@fontsource-variable/mona-sans";` to the same file, or set `--font-sans` to the font of the app.

5. If the app shows snackbars, put one `SnackbarProvider` around it. `useSnackbar` throws an error without it, and the type-check does not find that. If the app has its own theme, put `<ThemeProvider theme={theme}>` around both. The other components need no provider.

6. Add these lines to the instructions file of the app, so that the next agent finds the guides of the installed version. Codex reads `AGENTS.md`, Antigravity reads `AGENTS.md` or `GEMINI.md`, and Claude Code reads `CLAUDE.md`. If the app has both `AGENTS.md` and `CLAUDE.md`, add the lines to `AGENTS.md` and make sure that `CLAUDE.md` holds the line `@AGENTS.md`. Leave the second line out if the app has no data table:

   ```md
   Before you write or change UI, read `node_modules/@romardoinog/harmos-ui/AGENTS.md` and follow it.
   Before you write or change a table, read `node_modules/@romardoinog/harmos-ui-data-table/AGENTS.md` and follow it.
   ```

## The main rule

**The theme owns the look. A screen only picks components and props.**

```tsx
// Wrong: the look is on the screen, and the next screen must copy it.
<Button className="rounded-lg bg-blue-600 px-6 text-white">Save</Button>

// Right: the props pick a look, and the theme decides what it is.
<Button variant="contained">Save</Button>
```

- Pick a look with `variant`, `color` and `size`. Use `className` only for the width, the margin and the place.
- Align blocks with `spacing`, `alignItems`, `justifyContent` and `flexWrap` of `Stack`, and not with classes. One step of `spacing` is 4px.
- Put a button of your own into the toolbar of a `DataTable` with `toolbarActions`. It needs `showToolbar`.
- Change a colour, a corner or the font in the CSS variables of the app, and the look of one component in the theme. [The theme](references/theme.md) shows each step: the variables, `createTheme`, a new variant, a new colour, and the parts of each component.
- If a part must look entirely different, write an own component with `createStyles`. Don't replace the look of a component with a long `className`.
- Change the element with `render`, for example `<Button render={<Link to="/orders" />}>`.
- Read the type file of a component before you use a prop that you have not seen. Don't guess a prop from another library.

## Rows from a server

A `DataTable` with a `dataSource` asks the server for each range of rows. Before you write the server, read [the server contract](references/server-contract.md): the request as JSON, the filter operators of each column type, and a reference handler. These three rules hold for the screen and for the server:

- **Export.** The export holds only the rows that the table has loaded, also where the list of features says "the rows of every page". The CSV file, the Excel file and the print read the same rows. The table fetches no other page for an export.
- **Date filter.** A filter rule of a column with `type: "date"` holds a text such as `2026-12-30`: a calendar day with no time zone. The table sends no time zone. If the server compares a moment with that day, send `Intl.DateTimeFormat().resolvedOptions().timeZone` to the server in `getRows(params)`. A rule of a column with `type: "dateTime"` that a person typed holds a moment as UTC text, such as `2026-12-30T16:00:00.000Z`.
- **Range.** `params.end` is `Number.MAX_SAFE_INTEGER` when the table asks for every row. Cap the range on the server.

## Icons

HARMOS UI has no icon set of its own. If the app already has one, use that. Otherwise ask the user before you add one, and use one set on a screen:

- **Default: [Lucide](https://lucide.dev/icons/)**, icons without motion, from `lucide-react`. Import each icon by its name, for example `import { Bell } from "lucide-react"`, and pass it to a prop such as `startIcon` of a `Button`.
- **With motion: [Generative Icons](https://generativeicons.com/)**, animated icons with round lines. Use it only if the user asks for animated icons. Find an icon with `npx generative-icons search <meaning>`. Save it with `npx generative-icons export <id> --weight 2.5 --out src/icons/<id>.svg`. In an app with Vite, `vite-plugin-svgr` turns the file into a component: `import Bell from "./icons/bell.svg?react"`. It takes the colour and the size of the control around it. With TypeScript, add `/// <reference types="vite-plugin-svgr/client" />` to a `.d.ts` file of the app. If one page shows an icon more than once, export one file for each place, each with its own `--id-prefix`, because the motion uses the ids in the file.

Keep the round style: the default line of Lucide, and `outline` in Generative Icons. Give each `IconButton` an `aria-label` or an `aria-labelledby`, also inside a `Tooltip`: the type requires one of them.

## Check your work

1. Run the type-check of the app.
2. Look for a colour, a corner, a font or a shadow in each `className` that you wrote. Move it to the theme.
3. Look at the screen at 375 pixels and on a computer, in light and in dark mode.
