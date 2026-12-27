Harmos UI has two packages. Each package has its own repository and its own versions. An app needs React 19 and Tailwind CSS 4.1 or later. The data table needs React 19.3.1 or later. If your app does not have Tailwind, [install it](https://tailwindcss.com/docs/installation) first.

| Package                             | Content                       |
| ----------------------------------- | ----------------------------- |
| `@romardoinog/harmos-ui`            | The components and the theme  |
| `@romardoinog/harmos-ui-data-table` | The [data table](/data-table) |

## Install from a file

The packages are private and not published yet. Until then, an app installs them from files. If your app shows no data table, omit its repository, its file, its line in `dependencies` and the full `overrides` block.

1. Clone the repositories `romardoinog/harmos-ui` and `romardoinog/harmos-ui-data-table`. Run `bun install` in each repository.
2. Run `bun pm pack` in the folder `packages/harmos-ui` of `harmos-ui`. Also run it in the main folder of `harmos-ui-data-table`. Each command builds the package and writes a `.tgz` file into the folder where you run it.
3. Put the files into a folder `vendor` in your app.
4. Add these lines to the `package.json` of your app, with the names of your files. Then run `bun install`. The entry in `overrides` gives the data table the same file. Without this entry, Bun searches for `@romardoinog/harmos-ui` in the npm registry.

   ```json
   {
     "dependencies": {
       "@romardoinog/harmos-ui": "file:vendor/romardoinog-harmos-ui-0.2.3.tgz",
       "@romardoinog/harmos-ui-data-table": "file:vendor/romardoinog-harmos-ui-data-table-0.2.3.tgz"
     },
     "overrides": {
       "@romardoinog/harmos-ui": "file:vendor/romardoinog-harmos-ui-0.2.3.tgz"
     }
   }
   ```

Then continue with [the styles](#add-the-styles). The next two sections apply when the packages are published.

If a package changes later, increase the `version` in its `package.json` before you pack it again. Then write the new file name everywhere in the `package.json` of your app. If the version stays the same, `bun install` keeps the old build. Then `bun install --frozen-lockfile` also fails on another computer. Keep the old file until `bun install` is complete, because `bun.lock` still names it. Then delete the old file.

## Get access

The packages will be in GitHub Packages, the npm registry of GitHub. You need read access to both repositories and a GitHub token with the scope `read:packages`. Without the data table, access to `romardoinog/harmos-ui` is enough.

1. Add a `.npmrc` file to the app. It sends only the `@romardoinog` packages to GitHub.

   ```ini
   @romardoinog:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
   ```

2. Set `GITHUB_PACKAGES_TOKEN` in the environment. Never write the token into the file.

## Install the packages

```bash
bun add @romardoinog/harmos-ui
```

The data table is a separate package, and it needs `@romardoinog/harmos-ui`. Install it only for an app that shows a data table:

```bash
bun add @romardoinog/harmos-ui-data-table
```

`npm install` and `pnpm add` work the same way.

## Add the styles

Import the styles in the CSS file of the app, after Tailwind. If the app has no data table, do not add the last line. In a new app, delete the CSS rules of the starter template. A rule outside `@layer`, for example `button { padding: 1px }`, overrides the classes of the components.

```css
@import "tailwindcss";
@import "@romardoinog/harmos-ui/styles.css";
@import "@romardoinog/harmos-ui/baseline.css";
@import "@romardoinog/harmos-ui-data-table/styles.css";
```

| File                                           | Content                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| `@romardoinog/harmos-ui/styles.css`            | The theme variables. It also tells Tailwind to read the components. |
| `@romardoinog/harmos-ui/baseline.css`          | Optional: page colours, squircle corners and the focus ring.        |
| `@romardoinog/harmos-ui-data-table/styles.css` | Only for the data table.                                            |

With `baseline.css`, a browser that draws squircles shows them. Every other browser shows a round corner of the same visual size, so the app needs no second set of radii.

The packages contain no built CSS. The Tailwind build of your app writes each class that the components use, one time.

## Load a font

The default font is Mona Sans, and the package does not include it. Without it, the page shows the font of the system. Install the font, and import it after Tailwind:

```bash
bun add @fontsource-variable/mona-sans
```

```css
@import "@fontsource-variable/mona-sans";
```

To use another font, set `--font-sans` as in [Colours and dark mode](/guides/colours).

## Use a component

```tsx
import { Button, TextField } from "@romardoinog/harmos-ui";

export default function NameForm() {
  return (
    <form className="flex flex-col gap-4">
      <TextField label="Name" name="name" />
      <Button type="submit" variant="contained">
        Save
      </Button>
    </form>
  );
}
```

Next, read [Usage](/guides/usage) for the props that every component shares.
