import { Typography } from "@romardoinog/harmos-ui";

import { type PageTable } from "../../types/page.types";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import PropList from "../molecules/PropList";
import SectionTitle from "../molecules/SectionTitle";

/** One table of a data table page, for example its column options or one of its types. */
export default function ApiTableSection({ table }: { table: PageTable }) {
  const { id, title, description, members, code, pages } = table;
  const heading = toTitleCase(title);
  return (
    <section id={id} className="flex flex-col gap-4">
      <SectionTitle id={id} title={heading}>
        <Typography variant="h6" render={<h3 />}>
          {heading}
        </Typography>
      </SectionTitle>
      {description === "" ? null : (
        <Typography variant="body2" color="muted">
          <InlineText text={description} />
        </Typography>
      )}
      {code == null ? null : <CodeBlock code={code} />}
      {members.length === 0 ? null : (
        <PropList id={id} props={members} pages={pages} />
      )}
    </section>
  );
}
