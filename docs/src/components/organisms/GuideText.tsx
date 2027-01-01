import { isValidElement, type ReactNode } from "react";
import {
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@romardoinog/harmos-ui";
import { Link as RouterLink } from "@tanstack/react-router";
import Markdown, { type Components, defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";

import { getSlug } from "../../utils/getSlug";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineCode from "../atoms/InlineCode";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import SectionLink from "../molecules/SectionLink";

/**
 * Reads the text of a heading or of a code block, whose children are a string or an element.
 * `codeMark` goes before and after each part that is inline code.
 */
function getText(node: ReactNode, codeMark = ""): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) {
    return node.map((child) => getText(child, codeMark)).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    const text = getText(node.props.children, codeMark);
    if (node.type !== COMPONENTS.code) return text;
    return `${codeMark}${text}${codeMark}`;
  }
  return "";
}

function getLanguage(node: ReactNode): string {
  if (!isValidElement<{ className?: string }>(node)) return "plaintext";
  return node.props.className?.replace("language-", "") ?? "plaintext";
}

/** Shows each part of a guide with the components of HARMOS UI. */
const COMPONENTS: Components = {
  // `toTitleCase` keeps the letters in backticks, and `InlineText` shows them as code again.
  h2: ({ children }) => {
    const text = getText(children, "`");
    const id = getSlug(text);
    const title = toTitleCase(text);
    return (
      <div className="group flex items-center gap-1 pt-6 wrap-anywhere">
        <Typography variant="h5" render={<h2 id={id} />}>
          <InlineText text={title} />
        </Typography>
        <SectionLink id={id} title={title.replaceAll("`", "")} />
      </div>
    );
  },
  h3: ({ children }) => {
    const text = getText(children, "`");
    const id = getSlug(text);
    const title = toTitleCase(text);
    return (
      <div className="group flex items-center gap-1 pt-3 wrap-anywhere">
        <Typography variant="h6" render={<h3 id={id} />}>
          <InlineText text={title} />
        </Typography>
        <SectionLink id={id} title={title.replaceAll("`", "")} />
      </div>
    );
  },
  p: ({ children }) => <Typography>{children}</Typography>,
  ul: ({ children }) => (
    <ul className="flex list-disc flex-col gap-2 ps-6">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="flex list-decimal flex-col gap-3 ps-6">{children}</ol>
  ),
  // A step can hold a paragraph and a code block.
  li: ({ children }) => (
    <li className="[&>*+*]:mt-3 marker:text-muted">{children}</li>
  ),
  a: ({ href = "", children }) => {
    // A Markdown file is no page of the site, so the browser must load it.
    const isInside = href.startsWith("/") && !href.endsWith(".md");
    return isInside ? (
      <Link underline="always" render={<RouterLink to={href} />}>
        {children}
      </Link>
    ) : (
      <Link underline="always" href={href}>
        {children}
      </Link>
    );
  },
  code: ({ children }) => <InlineCode>{children}</InlineCode>,
  pre: ({ children }) => (
    <CodeBlock
      code={getText(children).trimEnd()}
      language={getLanguage(children)}
    />
  ),
  table: ({ children }) => (
    <TableContainer>
      <Table>{children}</Table>
    </TableContainer>
  ),
  thead: ({ children }) => <TableHead>{children}</TableHead>,
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children }) => <TableCell className="sm:px-6">{children}</TableCell>,
  // Code in a cell has no box of its own, so it starts on the same line as the header. The
  // first column has room for a file name, so that a name does not break at its hyphen.
  td: ({ children }) => (
    <TableCell className="py-4 align-top leading-6 whitespace-normal sm:px-6 sm:first:min-w-68 [&_code]:bg-transparent [&_code]:px-0">
      {children}
    </TableCell>
  ),
};

/** Shows the Markdown of a guide. A link to a file beside it, `./EXAMPLES.md`, leads to `folder`. */
export default function GuideText({
  text,
  folder = "",
}: {
  text: string;
  folder?: string;
}) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={COMPONENTS}
      urlTransform={(url) =>
        defaultUrlTransform(url.replace(/^\.\//, `${folder}/`))
      }
    >
      {text}
    </Markdown>
  );
}
