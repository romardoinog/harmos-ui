# Harmos UI documentation site

The site shows how to use the Harmos UI components and the data table: guides, live examples with their code, and the API. It installs `@romardoinog/harmos-ui` and `@romardoinog/harmos-ui-data-table` as any other app does.

The site is a TanStack Start app. The build writes one HTML file per page, so a static host serves it and no server runs.

## Run it

The two packages are private packages in GitHub Packages, the npm registry of GitHub. The install needs a GitHub token with the scope `read:packages`, and read access to both packages. The `.npmrc` of this repository reads the token from `GITHUB_PACKAGES_TOKEN`. Pass the token in the environment of the one command, for example with the GitHub CLI. Never write the token into a file.

1. Install the packages:

   ```bash
   GITHUB_PACKAGES_TOKEN=$(gh auth token) bun install
   ```

2. Run `bun run dev`, and open `http://localhost:4350`.

| Command | What it does |
|---|---|
| `bun run dev` | Writes the API data and starts the site |
| `bun run api` | Writes only the API data, the data of each page, the agent guides and the Markdown files of the pages |
| `bun run build` | Writes the API data and the site into `dist/client`, and checks that every page has its HTML file and its Markdown file, and that `404.html` exists |
| `bun run pages` | The build without the API data: `vite build`, then `404.html`, then the check of the files |
| `bun run preview` | Serves `dist/client` at `http://localhost:4350` as a static host does |
| `bun run check` | Runs the API data, the types, the lint, the tests and the build. No check runs on GitHub, so run this command locally before each merge |

## Where things are

| Folder | Content |
|---|---|
| `src/routes` | One file per address. A file names the address, the page component and the loader of its data, and holds no other code. The router plugin writes `src/routeTree.gen.ts` from these files. Commit it. |
| `src/components` | The components of the site. `templates` holds one component per kind of page. |
| `src/content/guides` | One Markdown file per guide |
| `src/content/components` | One file per component page: its title, its summary and its list of examples |
| `src/content/data-table` | One file per page of the data table: the same, and the props, column options, methods and types that belong to the page. A page with a longer text has a Markdown file of the same name beside it, and the page shows that text between its examples and its API. |
| `src/examples/<page>` | One component per example. The site runs the file and shows the same file as code. The examples of the data table are in `src/examples/data-table/<page>`. |
| `src/content/exampleHeights.json` | The height of each example, for the box that stands in its place until it loads. See [The height of an example](#the-height-of-an-example). |
| `src/generated`, `public/harmos-ui*` | The API data and the agent guides. `bun run api` writes them from the installed packages, so git ignores them. `src/generated/pages` holds one file per page with only the API and the example heights of that page, `pageList.ts` the list of the pages for the menu, and `searchEntries.ts` what the search finds. |
| `<file>.test.ts`, `__tests__` | The test of one file stands next to that file. A test that covers several files stands in a `__tests__` folder. Put no test in `src/content/components` or `src/content/data-table`, because `harmos-ui-skill` loads every `.ts` file there as a page. |
| `<file>.press.test.tsx` | A test that presses. Its first line, `// @vitest-environment happy-dom`, gives it a page to press on. Every other test runs without a browser, as the build does. happy-dom has no layout, so check a size or a position in a real browser. |
| `public/components/*.md`, `public/data-table/*.md`, `public/guides/*.md` | One Markdown file per page, for an AI agent. `bun run api` writes them from the pages, so git ignores them. The button beside the title of a page copies its file as a prompt. If you change a text or an example, run `bun run api` again. |

## How a page reaches the browser

1. The build renders each page without a browser and writes it to `dist/client/<address>/index.html`. It starts at the addresses without a parameter and follows every link, so a page that no other page links to gets no file.
2. The browser shows the HTML file. Then React takes over the page, and a link opens the next page without a new document.
3. An example loads when its card comes near the viewport, so the HTML file holds a grey box for it. The box has the height of the example.

A page with examples gets its texts and its API from the loader of its route, `src/utils/loadPage.ts`. The build writes the result of the loader into the HTML file. When a person follows a link, the browser loads the file of the next page only. So no component may import `src/generated/api.ts`, `src/content/componentDocs.ts` or `src/content/dataTableDocs.ts`: each one holds the data of every page, and all of it would go into the JavaScript of the site.

A component that the build renders must not read `window`, `document`, `navigator` or `localStorage` while it renders. Read them in an event handler, in an effect, or with `useSyncExternalStore`, as `src/hooks/useColorMode.ts` does. The rule counts for an example too: only the browser renders it on the site, but `everyExample.test.tsx` renders each one without a browser.

The host must serve `dist/client`. `vite build` writes a file only for an address that answers 200. So `scripts/writeNotFoundPage.ts` asks the built server for an address without a route, and writes the page of `src/components/templates/NotFoundView.tsx` to `dist/client/404.html`. A static host serves that file for an address without an HTML file, and `bun run preview` does the same.

The data table had its page at `/components/data-table`. No page links to that address, so the build writes no file for it. `public/components/data-table/index.html` sends an old link to `/data-table`.

## Add an example

1. Add `src/examples/<page>/<Name>.tsx` with a default export that takes no props.
2. Add `{ file: "<Name>", title, text }` to `examples` in `src/content/components/<page>.ts`.

`bun run dev` shows a changed text or example at once. If you add a page, or change its title, its summary, its group or its `api`, run `bun run api` again, because the menu, the search and the API tables come from `src/generated`.

A page of the data table works the same way, in the two `data-table` folders. List its names in `props`, `columnOptions`, `methods` and `types`. If a name does not exist in the package, `bun run api` stops and says which page has it.

### The height of an example

A grey box stands in the place of an example until it loads. `src/content/exampleHeights.json` holds the height of each example, so the page does not move when the example takes the place of its box. An example without an entry gets a box of 320 pixels. If you add an example, or change how high one is, measure its page again:

1. Open the page in a window of 1440 pixels, for `wide`. Then open it in the phone mode of the developer tools with a width of 375 pixels, for `phone`.
2. Scroll slowly to the end each time, so that every example loads. Press nothing in the examples. Then wait two seconds, because a table with a server has another height while its rows load.
3. Run this code in the console. It lists the height of each example.

   ```js
   Object.fromEntries(
     Array.from(
       document.querySelectorAll('article section[id]:not([id^="api-"])'),
       (section) => [section.id, Math.round(section.lastElementChild.getBoundingClientRect().height)],
     ),
   );
   ```

4. Write the two numbers of the example into `src/content/exampleHeights.json`, and run `bun run api`.

## Show a new version of Harmos UI

1. Publish the new version from the repository of the package: [harmos-ui](https://github.com/romardoinog/harmos-ui) or [harmos-ui-data-table](https://github.com/romardoinog/harmos-ui-data-table). The registry holds a version only after its publish.
2. Write the new version in `dependencies` in `package.json`, as an exact version.
3. Run `bun install` with the token, as in [Run it](#run-it). Commit `package.json` and `bun.lock`.
4. Run `bun run dev`. The API tables follow the new types.
5. If the version adds a component, add `src/content/components/<slug>.ts` with its `slug`, `title`, `group`, `summary`, `api` and `examples`, and add its examples as above.
