# HARMOS UI documentation site

The site shows how to use the HARMOS UI components and the data table: guides, live examples with their code, and the API. It uses `@romardoinog/harmos-ui` and `@romardoinog/harmos-ui-data-table` from the folder `packages` of this repository, through the bun workspace.

The site is a TanStack Start app. The build writes one HTML file per page, so a static host serves it and no server runs.

## Run it

1. Run `bun install` in the root folder of the repository.
2. Run `bun run build` there. It builds the two packages, and the site reads their built files.
3. Run `bun run dev`, and open `http://localhost:4350`.

The paths on this page start in the folder `docs`. Run these commands in the root folder or in `docs`:

| Command | What it does |
|---|---|
| `bun run dev` | Writes the API data and starts the site |
| `bun run api` | Writes only the API data, the data of each page, the agent guides and the Markdown files of the pages |
| `bun run pages` | `vite build`, then `404.html`, then a check that every page has its HTML file and its Markdown file, and that `404.html` exists. It writes the site into `dist/client`. Run `bun run api` first, because the build reads `src/generated` |
| `bun run preview` | Serves `dist/client` at `http://localhost:4350` as a static host does |

`bun run check` in the root folder runs every check of the repository. The [README of the repository](../README.md) lists its steps.

## Where things are

| Folder | Content |
|---|---|
| `src/routes` | One file per address. A file names the address, the page component and the loader of its data, and holds no other code. Two files hold more: `__root.tsx` has the HTML document and its `head`, and `_docs/components.$slug.tsx` has the redirect of the old data table address. The router plugin writes `src/routeTree.gen.ts` from these files. Commit it. |
| `src/components` | The components of the site. `templates` holds one component per kind of page. |
| `src/content/guides` | One Markdown file per guide |
| `src/content/components` | One file per component page: its title, its summary and its list of examples |
| `src/content/data-table` | One file per page of the data table: the same, and the props, column options, methods and types that belong to the page. A page with a longer text has a Markdown file of the same name beside it, and the page shows that text between its examples and its API. |
| `src/examples/<page>` | One component per example. The site runs the file and shows the same file as code. The examples of the data table are in `src/examples/data-table/<page>`. |
| `src/content/exampleHeights.json` | The height of each example, for the box that stands in its place until it loads. See [The height of an example](#the-height-of-an-example). |
| `src/generated`, `public/harmos-ui*` | The API data and the agent guides. `bun run api` writes them from the built packages, so git ignores them. `src/generated/pages` holds one file per page with only the API and the example heights of that page, `pageList.ts` the list of the pages for the menu, and `searchEntries.ts` what the search finds. |
| `<file>.test.ts`, `__tests__` | The test of one file stands next to that file. A test that covers several files stands in a `__tests__` folder. Put no test in `src/content/components` or `src/content/data-table`, because `scripts/buildReferences.ts` loads every `.ts` file there as a page. |
| `<file>.press.test.tsx` | A test that presses. Its first line, `// @vitest-environment happy-dom`, gives it a page to press on. A test without that line runs without a browser, as the build does. happy-dom has no layout, so check a size or a position in a real browser. |
| `public/components/*.md`, `public/data-table/*.md`, `public/guides/*.md` | One Markdown file per page, for an AI agent. `bun run api` writes them from the pages, so git ignores them. The button beside the title of a page copies its file as a prompt. If you change a text or an example, run `bun run api` again. |
| `scripts` | The scripts behind the commands. `buildReferences.ts` and `checkSkill.ts` write and check the skill in `../skills/harmos-ui`. The README of the repository describes the skill. |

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

`bun run dev` shows a changed text or example at once. If you add a page, or change its title, its summary, its group or its `api`, run `bun run api` again, because the menu, the search and the API tables come from `src/generated`. Then run `bun run skill:build`, because the skill lists the pages.

A page of the data table works the same way, in the two `data-table` folders. List its names in `props`, `columnOptions`, `methods` and `types`. If a name does not exist in the package, `bun run api` stops and says which page has it.

### The height of an example

A grey box stands in the place of an example until it loads. `src/content/exampleHeights.json` holds the height of each example, so the page does not move when the example takes the place of its box. An example without an entry gets a box of 320 pixels. The height is the one of the whole card: the preview, and the bar with the "Show code" button under it. If you add an example, or change how high one is, measure its page again:

1. Open the page in a window of 1440 pixels, for `wide`. Then open it in the phone mode of the developer tools with a width of 375 pixels, for `phone`.
2. Scroll slowly to the end each time, so that every example loads. Press nothing in the examples, and leave the code of each example closed. Then wait two seconds, because a table with a server has another height while its rows load.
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

## Show a change of a package

The site reads the built files of the two packages, so it needs no publish to show a change.

1. Change the package in `../packages`.
2. Run `bun run build` in the root folder. It writes `dist` of both packages again.
3. Run `bun run dev`. The API tables follow the new types.
4. If the change adds a component, add `src/content/components/<slug>.ts` with its `slug`, `title`, `group`, `summary`, `api` and `examples`, and add its examples as above.
5. Run `bun run skill:build`, so that the skill lists the same components and examples.
