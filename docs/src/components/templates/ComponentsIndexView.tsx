import { Typography } from "@romardoinog/harmos-ui";

import { GROUPS } from "../../constants/groups";
import { COMPONENT_CARDS } from "../../generated/componentCards";
import { getSlug } from "../../utils/getSlug";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineCode from "../atoms/InlineCode";
import PageHead from "../atoms/PageHead";
import ComponentCard from "../molecules/ComponentCard";
import PageToc, { PageTocPicker, type TocItem } from "../molecules/PageToc";

/** The cards of each group, in the order of the menu. The home footer links to the ids. */
const SECTIONS = GROUPS.map((group) => ({
  id: getSlug(group),
  title: toTitleCase(group),
  cards: COMPONENT_CARDS.filter((card) => card.group === group),
}));

const TOC: ReadonlyArray<TocItem> = SECTIONS.map(({ id, title }) => ({
  id,
  title,
  depth: 0,
}));

/** The overview of the components: a card for every component, by group. */
export default function ComponentsIndexView() {
  return (
    <div className="flex gap-12">
      <PageHead
        title="Components"
        description="Every component of HARMOS UI by group, with live examples, their code and the API."
      />
      <article className="mx-auto flex min-w-0 max-w-4xl flex-1 flex-col gap-10">
        <PageTocPicker items={TOC} />
        <header className="flex flex-col gap-3">
          <Typography variant="h3" render={<h1 />}>
            Components
          </Typography>
          <Typography color="muted">
            {COMPONENT_CARDS.length} components of the package{" "}
            <InlineCode>@romardoinog/harmos-ui</InlineCode>, by group.
          </Typography>
        </header>
        {SECTIONS.map(({ id, title, cards }) => (
          <section key={id} className="flex flex-col gap-4">
            <Typography variant="h5" render={<h2 id={id} />}>
              {title}
            </Typography>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {cards.map((card) => (
                <ComponentCard key={card.slug} card={card} />
              ))}
            </div>
          </section>
        ))}
      </article>
      <PageToc items={TOC} />
    </div>
  );
}
