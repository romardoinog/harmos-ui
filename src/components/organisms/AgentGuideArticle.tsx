import { Link as TextLink, Typography } from "@romardoinog/harmos-ui";

import { type AgentGuide } from "../../content/agentGuides";
import { getToc } from "../../utils/getToc";
import { toTitleCase } from "../../utils/toTitleCase";
import PageHead from "../atoms/PageHead";
import CodeBlock from "../molecules/CodeBlock";
import PageToc, { PageTocPicker } from "../molecules/PageToc";
import GuideText from "./GuideText";
import PageTitle from "./PageTitle";

/** The guide for AI agents of one package: how to hand it to an agent, then its whole text. */
export default function AgentGuideArticle({
  title,
  summary,
  guide,
}: {
  title: string;
  summary: string;
  guide: AgentGuide;
}) {
  const { line, text, folder, files } = guide;
  const toc = getToc(text);
  const pageTitle = toTitleCase(title);
  return (
    <div className="flex gap-12">
      <PageHead title={pageTitle} description={summary} />
      <article className="mx-auto flex min-w-0 max-w-3xl flex-1 flex-col gap-4">
        <PageTocPicker items={toc} />
        <PageTitle title={pageTitle} />
        <Typography color="muted" gutterBottom>
          {summary}
        </Typography>
        <Typography>
          Add this line to the AGENTS.md or CLAUDE.md file of your app:
        </Typography>
        <CodeBlock code={line} language="md" />
        <Typography>
          If an agent does not have the package, it can read these files:
        </Typography>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {[
            { name: "AGENTS.md", title: toTitleCase("Agent guide") },
            ...files.map((file) => ({
              ...file,
              title: toTitleCase(file.title),
            })),
          ].map((file) => (
            <li key={file.name}>
              <TextLink underline="always" href={`${folder}/${file.name}`}>
                {file.title} as Markdown
              </TextLink>
            </li>
          ))}
        </ul>
        <hr className="my-4 border-line" />
        <GuideText text={text} folder={folder} />
      </article>
      <PageToc items={toc} />
    </div>
  );
}
