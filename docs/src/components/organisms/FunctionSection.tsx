import { Typography } from "@romardoinog/harmos-ui";

import { type ApiFunction } from "../../types/api.types";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import SectionLink from "../molecules/SectionLink";

/** What a hook or a function does, what it takes and what it returns. */
export default function FunctionSection({ item }: { item: ApiFunction }) {
  const { name, description, signature } = item;
  const id = `api-${name}`;
  return (
    <section id={id} className="flex flex-col gap-4">
      <div className="group flex items-center gap-1 wrap-anywhere">
        <Typography variant="h6" render={<h3 />}>
          {name}
        </Typography>
        <SectionLink id={id} title={name} />
      </div>
      <Typography variant="body2" color="muted">
        <InlineText text={description} />
      </Typography>
      <CodeBlock code={signature} />
    </section>
  );
}
