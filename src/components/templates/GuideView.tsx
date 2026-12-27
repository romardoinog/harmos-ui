import { Button, Typography } from "@romardoinog/harmos-ui";
import { Link, useParams } from "@tanstack/react-router";

import { GUIDE_DOCS, getGuideDoc } from "../../content/guideDocs";
import { getPageLink } from "../../utils/getPageLink";
import { getToc } from "../../utils/getToc";
import PageToc, { PageTocPicker } from "../molecules/PageToc";
import GuideText from "../organisms/GuideText";
import NotFoundView from "./NotFoundView";

import { ArrowRight } from "lucide-react";

const TEXTS = import.meta.glob<string>("../../content/guides/*.md", {
  eager: true,
  import: "default",
  query: "?raw",
});

/** The page of one guide, with a link to the next one. */
export default function GuideView() {
  const { slug } = useParams({ from: "/_docs/guides/$slug" });
  const guide = getGuideDoc(slug);
  const text = TEXTS[`../../content/guides/${slug}.md`] ?? null;
  if (guide == null || text == null) return <NotFoundView />;
  const next = GUIDE_DOCS[GUIDE_DOCS.indexOf(guide) + 1] ?? null;
  const toc = getToc(text);
  return (
    <div className="flex gap-12">
      <title>{`${guide.title} | Harmos UI`}</title>
      <article className="mx-auto flex min-w-0 max-w-3xl flex-1 flex-col gap-4">
        {/* The next guide uses the same component, so the key closes an open list. */}
        <PageTocPicker key={slug} items={toc} />
        <Typography variant="h3" render={<h1 />}>
          {guide.title}
        </Typography>
        <Typography color="muted" gutterBottom>
          {guide.summary}
        </Typography>
        <GuideText text={text} />
        {next == null ? null : (
          <Button
            variant="outlined"
            endIcon={<ArrowRight />}
            render={<Link {...getPageLink("guide", next.slug)} />}
            className="mt-8 self-start"
          >
            {next.title}
          </Button>
        )}
      </article>
      <PageToc items={toc} />
    </div>
  );
}
