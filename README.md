# Harmos UI documentation site

The site shows how to use the Harmos UI components and the data table: guides, live examples with their code, and the API. It installs `@romardoinog/harmos-ui` and `@romardoinog/harmos-ui-data-table` as any other app does.

The site is a TanStack Start app. The build writes one HTML file per page, so a static host serves it and no server runs.

## Run it

The packages are not published yet, so `vendor` holds them as files. The install needs no token.

1. Run `bun install`.
2. Run `bun run dev`, and open `http://localhost:4350`.

| Command | What it does |
|---|---|
| `bun run dev` | Writes the API data and starts the site |
| `bun run api` | Writes only the API data and the agent guides |
| `bun run build` | Writes the API data and the site into `dist/client`, and checks that every page and `404.html` have their HTML file |
| `bun run pages` | The build without the API data: `vite build`, then `404.html`, then the check of the files |
| `bun run preview` | Serves `dist/client` at `http://localhost:4350` as a static host does |
| `bun run check` | Runs the API data, the types, the lint, the tests and the build, as the `Check` workflow does |

## Where things are

| Folder | Content |
|---|---|
| `src/routes` | One file per address. A file names the address and the page component, and holds no other code. The router plugin writes `src/routeTree.gen.ts` from these files. Commit it. |
| `src/components` | The components of the site. `templates` holds one component per kind of page. |
| `src/content/guides` | One Markdown file per guide |
| `src/content/components` | One file per component page: its title, its summary and its list of examples |
| `src/content/data-table` | One file per page of the data table: the same, and the props, column options, methods and types that belong to the page |
| `src/examples/<page>` | One component per example. The site runs the file and shows the same file as code. The examples of the data table are in `src/examples/data-table/<page>`. |
| `src/generated`, `public/harmos-ui*` | The API data and the agent guides. `bun run api` writes them from the installed packages, so git ignores them. |

## How a page reaches the browser

1. The build renders each page without a browser and writes it to `dist/client/<address>/index.html`. It starts at the addresses without a parameter and follows every link, so a page that no other page links to gets no file.
2. The browser shows the HTML file. Then React takes over the page, and a link opens the next page without a new document.
3. An example loads when its card comes near the viewport, so the HTML file holds a placeholder for it.

A component that the build renders must not read `window`, `document`, `navigator` or `localStorage` while it renders. Read them in an event handler, in an effect, or with `useSyncExternalStore`, as `src/hooks/useColorMode.ts` does. An example is free of this rule, because only the browser renders it.

The host must serve `dist/client`. `vite build` writes a file only for an address that answers 200. So `scripts/writeNotFoundPage.ts` asks the built server for an address without a route, and writes the page of `src/components/templates/NotFoundView.tsx` to `dist/client/404.html`. A static host serves that file for an address without an HTML file, and `bun run preview` does the same.

The data table had its page at `/components/data-table`. No page links to that address, so the build writes no file for it. `public/components/data-table/index.html` sends an old link to `/data-table`.

## Add an example

1. Add `src/examples/<page>/<Name>.tsx` with a default export that takes no props.
2. Add `{ file: "<Name>", title, text }` to `examples` in `src/content/components/<page>.ts`.

A page of the data table works the same way, in the two `data-table` folders. List its names in `props`, `columnOptions`, `methods` and `types`. If a name does not exist in the package, `bun run api` stops and says which page has it.

## Show a new version of Harmos UI

1. Raise the `version` in the `package.json` of each package that changed. With the same version, `bun install` keeps the old build, and the frozen install of the `Check` workflow fails.
2. Run `bun pm pack` in `packages/harmos-ui` of [harmos-ui](https://github.com/romardoinog/harmos-ui), and in [harmos-ui-data-table](https://github.com/romardoinog/harmos-ui-data-table).
3. Put the new `.tgz` files into `vendor`, beside the old ones. Write the new file names in `package.json`, in `dependencies` and in `overrides`.
4. Run `bun install` while the old files are still there, because `bun.lock` names them. Then delete the old files.
5. Run `bun run dev`. The API tables follow the new types.
6. If the version adds a component, add its page as above.
