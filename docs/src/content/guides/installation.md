HARMOS UI has two packages. Each package has its own versions. An app needs React 19 and Tailwind CSS 4.1 or later. The data table needs React 19.3.1 or later. If your app does not have Tailwind, [install it](https://tailwindcss.com/docs/installation) first.

| Package                             | Content                       |
| ----------------------------------- | ----------------------------- |
| `@romardoinog/harmos-ui`            | The components and the theme  |
| `@romardoinog/harmos-ui-data-table` | The [data table](/data-table) |

This site documents version {{version:harmos-ui}} of `@romardoinog/harmos-ui` and version {{version:harmos-ui-data-table}} of `@romardoinog/harmos-ui-data-table`.

## No app yet?

Create a React app with Vite, and add Tailwind CSS to it. If the app exists, skip this step.

```bash
bun create vite my-app --template react-ts
cd my-app
bun add tailwindcss @tailwindcss/vite
```

Then add the plugin `tailwindcss()` to `vite.config.ts`, as [the Vite guide of Tailwind](https://tailwindcss.com/docs/installation/using-vite) shows.

If the app calls an API on another port with a relative address such as `/api`, add `server: { proxy: { "/api": "http://localhost:3000" } }` to the same file, with the port of your API. The dev server of Vite then sends each such request to the API.

## Get access

The code of both packages is in one public repository on GitHub, [harmos-ui](https://github.com/romardoinog/harmos-ui), so anyone can read it. The packages are in GitHub Packages, the npm registry of GitHub, and npmjs.org does not have them. The install needs a GitHub token with the scope `read:packages`.

1. Create a personal access token (classic) with the scope `read:packages`. GitHub describes the steps in [Managing your personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens).

2. Add a `.npmrc` file to the app. It sends only the `@romardoinog` packages to GitHub.

   ```ini
   @romardoinog:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
   ```

3. Set `GITHUB_PACKAGES_TOKEN` in the environment. Never write the token into the file.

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

| File                                           | Content                                                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `@romardoinog/harmos-ui/styles.css`            | The theme variables. It also tells Tailwind to read the components.                                                             |
| `@romardoinog/harmos-ui/baseline.css`          | The page rules: page colours, squircle corners and the default focus ring. Leave it out only if the app has its own page rules. |
| `@romardoinog/harmos-ui-data-table/styles.css` | Only for the data table.                                                                                                        |

A squircle is a rounded corner with a smoother curve than the arc of a circle. With `baseline.css`, a browser that draws squircles shows them. Every other browser shows a round corner of the same visual size, so the app needs no second set of radii.

The packages contain no built CSS. The Tailwind build of your app writes each class that the components use, one time.

## Load a font

The default font is Mona Sans, and the package does not include it. Without it, the page shows the system font. Install the font, and import it after Tailwind:

```bash
bun add @fontsource-variable/mona-sans
```

```css
@import "@fontsource-variable/mona-sans";
```

To use another font, set `--font-sans` as in [Colours and dark mode](/guides/colours).

## Add the providers

If the app shows snackbars, put one `SnackbarProvider` around it. `useSnackbar` throws an error without it, and the type-check does not find that. The other components need no provider. In the sample, `Pages` is the component that holds the pages of your app.

```tsx
import { SnackbarProvider } from "@romardoinog/harmos-ui";

export default function App() {
  return (
    <SnackbarProvider>
      <Pages />
    </SnackbarProvider>
  );
}
```

If the app has its own theme, put `ThemeProvider` around `SnackbarProvider`. [Theme](/guides/theme#create-a-theme) shows how to create the theme and pass it.

## Use a component

```tsx
import { Button, Stack, TextField } from "@romardoinog/harmos-ui";

export default function NameForm() {
  return (
    <Stack spacing={4} render={<form />}>
      <TextField label="Name" name="name" />
      <Button type="submit" variant="contained">
        Save
      </Button>
    </Stack>
  );
}
```

Next, read [Usage](/guides/usage) for the props that most components share.
