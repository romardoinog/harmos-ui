# HARMOS UI

A design system for React, built on Base UI and Tailwind CSS. This repository holds its two packages, its documentation site, and the skill that teaches an AI agent to use it.

## Where things are

| Folder | Content |
|---|---|
| [`packages/harmos-ui`](packages/harmos-ui) | The package `@romardoinog/harmos-ui`: the components and the theme |
| [`packages/harmos-ui-data-table`](packages/harmos-ui-data-table) | The package `@romardoinog/harmos-ui-data-table`: the data table. It needs `@romardoinog/harmos-ui` |
| [`docs`](docs) | The documentation site: guides, live examples with their code, and the API |
| [`skills/harmos-ui`](skills/harmos-ui), `.claude-plugin` | The skill for AI agents, and the file that lets Claude Code install it as a plugin |
| `.github/workflows/publish.yml` | The `Publish` workflow, which sends one package to the registry |

Each of the three folders `packages/harmos-ui`, `packages/harmos-ui-data-table` and `docs` has its own README.

## Install the packages in an app

The packages are in GitHub Packages, the npm registry of GitHub. The public npm registry, npmjs.org, does not have them. The install needs a GitHub personal access token (classic) with the scope `read:packages`.

1. Add a `.npmrc` file to the app. It sends only the `@romardoinog` packages to GitHub.

   ```ini
   @romardoinog:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
   ```

2. Set `GITHUB_PACKAGES_TOKEN` in the environment. Never write the token into the file.
3. Install the components. Add the data table if the app needs it.

   ```bash
   bun add @romardoinog/harmos-ui
   bun add @romardoinog/harmos-ui-data-table
   ```

The README of each package shows how to use it in an app.

## Work on this repository

The repository is one bun workspace. The data table and the site use the two packages from `packages`, and not from the registry. So the install needs no token.

1. Run `bun install` in the root folder.
2. Run `bun run build`. The data table and the site read the built files of the packages in `dist`.
3. Run `bun run dev`, and open `http://localhost:4350`.

Run every command in the root folder.

| Command | What it does |
|---|---|
| `bun run check` | Runs every step below, in this order: `build`, `api`, `typecheck`, `examples`, `lint`, `skill:stale`, `skill:check`, `size`, `test`, `pages`. No check runs on GitHub, so run this command locally before each merge |
| `bun run build` | Writes `dist` of both packages: one JavaScript file and one type file per source file. Run it again after a change to a package |
| `bun run api` | Writes the API data of the site from the built packages, the data of each page, the agent guides and the Markdown files of the pages |
| `bun run typecheck` | Type-checks both packages and the site |
| `bun run examples` | Type-checks the code of `AGENTS.md` and `EXAMPLES.md` of both packages, and of `CUSTOMIZING.md` of `harmos-ui`, against their source |
| `bun run lint` | Checks the format, the imports and the lint rules of all code. `bun run format` corrects what it can |
| `bun run skill:stale`, `bun run skill:check` | Check the skill. See [The skill for AI agents](#the-skill-for-ai-agents) |
| `bun run size` | Bundles one import from each built package and fails if a bundle is over its byte limit |
| `bun run test` | Runs the tests of both packages and of the site |
| `bun run pages` | Builds the site into `docs/dist/client` and checks its files |
| `bun run dev` | Writes the API data and starts the site |

To run one step for one folder, run its script in that folder, for example `bun run test` in `packages/harmos-ui`.

## Build the site

1. Run `bun run build`.
2. Run `bun run api`.
3. Run `bun run pages`. It writes one HTML file per page into `docs/dist/client`.
4. Run `bun run preview` to serve `docs/dist/client` at `http://localhost:4350` as a static host does.

[`docs/README.md`](docs/README.md) describes the site and how to add a page or an example.

## Publish a package

1. Change `version` in the `package.json` of the package.
2. If the new version of `@romardoinog/harmos-ui` is outside the range in `peerDependencies` of the data table, change that range in the same commit.
3. Run `bun install`, and commit `bun.lock`.
4. Merge the change.
5. Start the `Publish` workflow on GitHub, and pick the package. If both versions changed, publish `harmos-ui` first, because the data table names it as a peer.

The workflow runs `bun run check` first. It fails on a version that the registry already has.

## The skill for AI agents

`skills/harmos-ui` holds a skill that teaches an AI agent to install HARMOS UI, pick its components and write screens with it. The agent can read it before the app has the packages. After the install, the skill sends the agent to the guide inside the installed package.

### Install it

Run this command in the folder of the app. Name each agent that you use:

```bash
npx skills add romardoinog/harmos-ui -a claude-code -a codex -a antigravity
```

| Agent | Name for `-a` | Folder in the app | Instructions file of the app |
|---|---|---|---|
| Claude Code | `claude-code` | `.claude/skills/harmos-ui/` | `CLAUDE.md` |
| Codex | `codex` | `.agents/skills/harmos-ui/` | `AGENTS.md` |
| Antigravity | `antigravity` | `.agents/skills/harmos-ui/` | `AGENTS.md` or `GEMINI.md` |

Codex is the coding agent of OpenAI. It comes with every ChatGPT plan, also Free and Go. Codex Cloud needs a higher plan. After the install of the packages, the skill tells the agent to add one line for each installed package to the instructions file, so that the next agent finds the guides inside the packages.

With `-g`, the skill goes into your user folder and works in every app: `~/.claude/skills/harmos-ui/` for Claude Code, `~/.agents/skills/harmos-ui/` for Codex and `~/.gemini/config/skills/harmos-ui/` for Antigravity.

In Claude Code, you can install it as a plugin instead:

```bash
claude plugin marketplace add romardoinog/harmos-ui
claude plugin install harmos-ui@harmos-ui-skill
```

`harmos-ui-skill` is the name of the marketplace in `.claude-plugin/marketplace.json`. The plugin is the folder `skills/harmos-ui`, so Claude Code copies only that folder into its plugin folder, and not the code of the packages or of the site.

### What it contains

| File | Content |
|---|---|
| `skills/harmos-ui/SKILL.md` | The default look, the install, the main rule, and where to read next. Written by hand |
| `skills/harmos-ui/references/` | Every component, every data table feature, the server contract of the data table, the theme, and complete examples. Written by `bun run skill:build` |
| `skills/harmos-ui/.claude-plugin/plugin.json` | The name and the version of the plugin |
| `.claude-plugin/marketplace.json` | The list of plugins of this repository. Claude Code reads it to find the plugin |

### Rebuild it

`bun run skill:build` writes `references/` from four sources:

- The component pages and the data table pages in `docs/src/content`.
- The text of the data source page, `docs/src/content/data-table/data-source.md`.
- The example `docs/src/examples/dialog/WithForm.tsx`.
- `EXAMPLES.md` of both packages, and `CUSTOMIZING.md` of `harmos-ui`.

| Command | What it does |
|---|---|
| `bun run skill:build` | Writes `references/` again. Run it after a change to one of these: `EXAMPLES.md` or `CUSTOMIZING.md` of a package, `data-source.md`, `WithForm.tsx`, or the title, the summary, the group or the `api` of a page of the site |
| `bun run skill:stale` | Writes nothing. It fails if a file in `references/` differs from the file that `bun run skill:build` writes |
| `bun run skill:check` | Compares `SKILL.md` with the two packages. It fails if a link, a file, an import path, an export or a prop does not exist, or if a code sample does not compile. In `references/`, it checks each link, each import path and each complete code sample |

After a change to the skill, raise `version` in `skills/harmos-ui/.claude-plugin/plugin.json`. Claude Code updates an installed plugin only when its version changes.

## Copyright

Copyright © 2026 Romar George Doinog. All rights reserved.

Romar George Doinog owns this code. The repository is public so that people can read it. It has no licence. Do not copy, change or publish the code without written permission from the owner.
