# Harmos UI

A design system for React, built on Base UI and Tailwind CSS. Its components work in the browser of a phone and of a computer.

The components and the theme hold the class names, so the screens of an app stay short. A small change of the look is an edit of a prop, a CSS variable or the theme. For an entirely different look, the app writes its own component with `createStyles`, and a screen uses it by its name.

The package is `@romardoinog/harmos-ui`. Its code is in the folder `packages/harmos-ui` of the repository [harmos-ui](https://github.com/romardoinog/harmos-ui).

The documentation site is in the folder [`docs`](https://github.com/romardoinog/harmos-ui/tree/main/docs) of the same repository. It has a page with live examples and the API for each component.

## Install it

The package is in GitHub Packages, the npm registry of GitHub. The public npm registry, npmjs.org, does not have it. The install needs a GitHub token with the scope `read:packages`.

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

[CUSTOMIZING.md](./CUSTOMIZING.md) shows how to change colours, defaults and variants without editing a component. It also lists the parts of each component.

### For AI agents

The package ships [AGENTS.md](./AGENTS.md), a guide for AI agents, and `llms.txt`, which points to it. An agent does not look inside `node_modules` by itself, so add this line to the `AGENTS.md` or `CLAUDE.md` of the app:

```md
Before you write or change UI, read `node_modules/@romardoinog/harmos-ui/AGENTS.md` and follow it.
```

## Icons

Any icon library works, for example `startIcon={<Plus />}` from `lucide-react`. Harmos UI brings no full icon set: `@romardoinog/harmos-ui/icons` holds only the icons that its components draw themselves.

## Work on Harmos UI

Run `bun install` in the root folder of the repository. It installs the workspace. `bun run check` in the root folder runs every check of the repository, and the [README of the repository](https://github.com/romardoinog/harmos-ui#readme) lists its steps. Run these commands in this folder:

| Command | Effect |
|---|---|
| `bun run typecheck` | Type-checks the source, the tests and the scripts |
| `bun run test` | Runs the tests |
| `bun run build` | Writes `dist`: one JavaScript file and one type file per source file |
| `bun run size` | Bundles one import of `Button` from `dist` and fails if the bundle is over the byte limit in `scripts/checkSize.ts` |
| `bun run examples` | Type-checks the complete examples of `AGENTS.md` and `EXAMPLES.md` against the source, and names the guide and the line of each error |

To publish a new version, follow "Publish a package" in the README of the repository.

To add a component:

1. Write it in `src/components`, with `createStyles`, `useThemeProps` and `useSlotClasses`.
2. Add its props to `src/theme/components.ts`.
3. Export it from `src/index.ts`.
4. Add it to the table in `CUSTOMIZING.md`. If it replaces another choice, also add it to the table in `AGENTS.md`.
5. Add its page with examples to the site, as [`docs/README.md`](https://github.com/romardoinog/harmos-ui/blob/main/docs/README.md) describes.

## Copyright

Copyright © 2026 Romar George Doinog. All rights reserved.

Romar George Doinog owns this code. The repository is public so that people can read it. It has no licence. Do not copy, change or publish the code without written permission from the owner.
