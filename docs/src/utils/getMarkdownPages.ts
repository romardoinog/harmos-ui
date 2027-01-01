import { AGENT_GUIDES, type AgentGuide } from "../content/agentGuides";
import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";
import { GUIDE_DOCS } from "../content/guideDocs";
import {
  type ApiComponent,
  type ApiFunction,
  type ApiProp,
  type ApiTable,
  type DataTablePageApi,
} from "../types/api.types";
import {
  type DataTableDoc,
  type GuideDoc,
  type PageDoc,
} from "../types/docs.types";
import { getBuiltWithLinks } from "./getBuiltWithLinks";
import { getDataTableApi } from "./getDataTableApi";
import { getElementNote } from "./getElementNote";
import { getExports } from "./getExports";
import { getGuideText } from "./getGuideText";
import { getImportCode } from "./getImportCode";
import { getPropInfo } from "./getPropInfo";
import { getPropNotes } from "./getPropNotes";
import { loadExampleCode } from "./loadExampleCode";

/** A page of the site as Markdown. */
export interface MarkdownPage {
  /** The address of the file, for example `/components/button.md`. */
  path: string;
  text: string;
}

const AGENT_GUIDE_SLUG = "agent-guide";

const TABLE_HEAD: ReadonlyArray<string> = [
  "| Name | Type | Default | Description |",
  "|---|---|---|---|",
];

/** Joins the parts of a text with an empty line between them, and leaves out the empty parts. */
function joinParts(parts: ReadonlyArray<string>): string {
  return parts.filter((part) => part !== "").join("\n\n");
}

function getCodeBlock(code: string): string {
  let fence = "```";
  // A fence inside the code must be shorter than the one around it, or it ends the block.
  while (code.includes(fence)) fence += "`";
  return `${fence}tsx\n${code}\n${fence}`;
}

/** Keeps a text inside its cell: a line break ends a row, and a `|` ends a cell, also inside of code. */
function getCell(text: string): string {
  return text.replace(/\s*[\r\n]\s*/g, " ").replaceAll("|", "\\|");
}

function getPropTable(
  owner: string,
  props: ReadonlyArray<ApiProp>,
  notes: ReadonlyMap<string, string> | null = null,
): string {
  if (props.length === 0) return "";
  const lines = [...TABLE_HEAD];
  for (const prop of props) {
    const { label, isRequired, description } = getPropInfo(owner, prop);
    const { name, type, defaultValue } = prop;
    const texts = [isRequired ? "Required." : "", description];
    texts.push(notes?.get(name) ?? "");
    const cells = [
      `\`${label}\``,
      `\`${type}\``,
      defaultValue == null ? "" : `\`${defaultValue}\``,
      texts.filter((text) => text !== "").join(" "),
    ];
    lines.push(`| ${cells.map(getCell).join(" | ")} |`);
  }
  return lines.join("\n");
}

function getComponentText(component: ApiComponent): string {
  const { name, description, props, elements, parts, builtWith } = component;
  const heading = `### ${name}`;
  const links = getBuiltWithLinks(builtWith)
    .map(({ name, slug }) => `[${name}](/components/${slug}#api-${name})`)
    .join(", ");
  const builtNote = links === "" ? "" : `Built with: ${links}`;
  const table = getPropTable(name, props, getPropNotes(elements));
  const elementNote = getElementNote(elements) ?? "";
  const partNames = parts.map((part) => `\`${part}\``).join(", ");
  const partNote = partNames === "" ? "" : `Parts: ${partNames}.`;
  const texts = [description, builtNote, table, elementNote, partNote];
  return joinParts([heading, ...texts]);
}

function getTableText(table: ApiTable): string {
  const { title, description, owner, members, code } = table;
  return joinParts([
    `### ${title}`,
    description,
    code == null ? "" : getCodeBlock(code),
    getPropTable(owner, members),
  ]);
}

function getFunctionText({ name, description, signature }: ApiFunction) {
  return joinParts([`### ${name}`, description, getCodeBlock(signature)]);
}

/** Returns the parts of the API in the order of the page, or nothing if the page has no API. */
function getApiParts(
  names: ReadonlyArray<string>,
  dataTableApi: DataTablePageApi | null,
): ReadonlyArray<string> {
  const { main, components, functions } = getExports(names, dataTableApi);
  const parts = [
    main == null ? "" : getComponentText(main),
    ...(dataTableApi?.tables ?? []).map(getTableText),
    ...components.map(getComponentText),
    ...functions.map(getFunctionText),
  ].filter((part) => part !== "");
  return parts.length === 0 ? [] : ["## API Reference", ...parts];
}

/** Writes a page with examples. `folder` is the folder of the examples inside `src/examples`. */
async function getDocText(
  { title, summary, api, examples, guide = "" }: PageDoc<string>,
  folder: string,
  dataTableApi: DataTablePageApi | null,
): Promise<string> {
  const importCode = getImportCode(api, dataTableApi != null);
  const exampleParts = await Promise.all(
    examples.map(async (example) => {
      const code = await loadExampleCode(folder, example.file);
      const heading = `### ${example.title}`;
      return joinParts([heading, example.text, getCodeBlock(code)]);
    }),
  );
  const parts = [
    `# ${title}`,
    summary,
    importCode == null ? "" : getCodeBlock(importCode),
    exampleParts.length === 0 ? "" : "## Examples",
    ...exampleParts,
    guide.trim(),
    ...getApiParts(api, dataTableApi),
  ];
  return `${joinParts(parts)}\n`;
}

function getGuidePageText(
  { slug, title, summary }: GuideDoc,
  text: string | null,
): string {
  if (text == null) throw new Error(`The guide "${slug}" has no text.`);
  return `${joinParts([`# ${title}`, summary, text.trim()])}\n`;
}

/** Returns the text of an agent guide. A link to a file beside it, `./EXAMPLES.md`, leads to the folder of the package. */
function getAgentGuideText({ text, folder }: AgentGuide): string {
  return text.replaceAll("](./", `](${folder}/`);
}

function getGuidePage(guide: GuideDoc): MarkdownPage {
  const { slug } = guide;
  let text = getGuideText(slug);
  if (slug === AGENT_GUIDE_SLUG) {
    text = getAgentGuideText(AGENT_GUIDES.components);
  }
  return { path: `/guides/${slug}.md`, text: getGuidePageText(guide, text) };
}

async function getDataTablePage(doc: DataTableDoc): Promise<MarkdownPage> {
  const { slug } = doc;
  const path = `/data-table/${slug}.md`;
  if (slug === AGENT_GUIDE_SLUG) {
    const text = getAgentGuideText(AGENT_GUIDES.dataTable);
    return { path, text: getGuidePageText(doc, text) };
  }
  const folder = `data-table/${slug}`;
  return { path, text: await getDocText(doc, folder, getDataTableApi(doc)) };
}

/**
 * Writes each guide, component page and data table page as Markdown, for an AI agent.
 * It holds the text of every page, so only a script and a test call it: an import in a component
 * would add all of that text to the JavaScript of the site.
 */
export async function getMarkdownPages(): Promise<ReadonlyArray<MarkdownPage>> {
  const [componentPages, dataTablePages] = await Promise.all([
    Promise.all(
      COMPONENT_DOCS.map(async (doc) => ({
        path: `/components/${doc.slug}.md`,
        text: await getDocText(doc, doc.slug, null),
      })),
    ),
    Promise.all(DATA_TABLE_DOCS.map(getDataTablePage)),
  ]);
  const guidePages = GUIDE_DOCS.map(getGuidePage);
  return [...guidePages, ...componentPages, ...dataTablePages];
}
