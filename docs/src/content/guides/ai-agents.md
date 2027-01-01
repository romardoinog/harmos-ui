An agent learns HARMOS UI in two steps. The skill gives it the look, the list of components and the install, before the app has the packages. After the install, the guide inside each package gives it the details of that version.

## Install the skill

The skill works in Claude Code, Codex and Antigravity. Codex is the coding agent of OpenAI. It comes with every ChatGPT plan, also Free and Go. Codex Cloud needs a higher plan.

Run this command in the folder of the app. Name each agent that you use with `-a`:

```bash
npx skills add romardoinog/harmos-ui -a claude-code -a codex -a antigravity
```

| Agent       | Name for `-a` | Folder of the skill in the app |
| ----------- | ------------- | ------------------------------ |
| Claude Code | `claude-code` | `.claude/skills/harmos-ui/`    |
| Codex       | `codex`       | `.agents/skills/harmos-ui/`    |
| Antigravity | `antigravity` | `.agents/skills/harmos-ui/`    |

Without `-a`, the command looks for the agents on your computer. If it finds more than one, it asks which agents you use.

The skill is in a public repository, so the command needs no sign-in. The install of the packages needs a GitHub token with the scope `read:packages`, as [Installation](/guides/installation) describes.

To install the skill for every app on your computer, add `-g` to the command. The skill then goes into the user folder that each agent reads:

| Agent       | Folder of the skill with `-g`        |
| ----------- | ------------------------------------ |
| Claude Code | `~/.claude/skills/harmos-ui/`        |
| Codex       | `~/.agents/skills/harmos-ui/`        |
| Antigravity | `~/.gemini/config/skills/harmos-ui/` |

In Claude Code, you can install the skill as a plugin instead:

```bash
claude plugin marketplace add romardoinog/harmos-ui
claude plugin install harmos-ui@harmos-ui-skill
```

## The guide in each package

With the guide, an agent selects the correct component, avoids the usual mistakes and keeps the look in the theme.

| Package                             | Its guide                             |
| ----------------------------------- | ------------------------------------- |
| `@romardoinog/harmos-ui`            | [Components](/guides/agent-guide)     |
| `@romardoinog/harmos-ui-data-table` | [Data table](/data-table/agent-guide) |

## Tell the agent where the guides are

An agent does not search `node_modules` automatically. Do this step after you install the packages. Add these lines to the instructions file that your agent reads in the app. If the app has no data table, do not add the second line.

```md
Before you write or change UI, read `node_modules/@romardoinog/harmos-ui/AGENTS.md` and follow it.
Before you write or change a table, read `node_modules/@romardoinog/harmos-ui-data-table/AGENTS.md` and follow it.
```

| Agent       | Instructions file          |
| ----------- | -------------------------- |
| Claude Code | `CLAUDE.md`                |
| Codex       | `AGENTS.md`                |
| Antigravity | `AGENTS.md` or `GEMINI.md` |

If Claude Code and another agent work on the app, add the lines to `AGENTS.md`. Then add the line `@AGENTS.md` to `CLAUDE.md`, so that Claude Code reads `AGENTS.md` too.

## The files

| File             | What it contains                                                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`      | The setup, the rules, the component to select for each need, and the names to use                                                                                                                             |
| `EXAMPLES.md`    | Complete code. Components: a form with errors, a list with details, a confirmation, and a row of settings. Data table: a list with actions, rows from a server, editing, groups, and a cell with its own text |
| `CUSTOMIZING.md` | Only the components: variables, the theme, new variants and colours, and the parts of each component                                                                                                          |
| `llms.txt`       | A short list of the other files                                                                                                                                                                               |

The files are part of the installed version, so they always match the components of the app.

## Without the package

An agent that cannot read `node_modules` can read the same files on this site. `/llms.txt` lists their addresses. The type files in `./dist` that the guides name are only in the installed package, not on this site.

## Hand a page to an agent

Each guide, each component page and each data table page has the button Copy as prompt beside or below its title. The two overviews do not have it. The button copies one instruction and the Markdown text of the page. Paste the text into the chat of an agent.

The arrow beside the button opens a menu. The items Open in Claude and Open in ChatGPT copy the same text, then open a new chat in a new tab. Paste the text there. The item View as Markdown shows the Markdown text of the page in a new tab.

## The main rule for an agent

The theme controls the look. A page only selects components and props.

```tsx
// Wrong: the look is on the page, and the next page must copy it.
<Button className="rounded-lg bg-blue-600 px-6 text-white">Save</Button>

// Right: the props pick a look, and the theme decides what it is.
<Button variant="contained">Save</Button>
```

If you ask an agent for a new design, it changes two files. These are the CSS file with the [style settings](/guides/style-settings), and the file with [the theme](/guides/theme).
