import { Typography } from "@romardoinog/harmos-ui";

import { type ApiFunction } from "../../types/api.types";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import SectionTitle from "../molecules/SectionTitle";

/** What a hook or a function does, what it takes and what it returns. */
export default function FunctionSection({ item }: { item: ApiFunction }) {
  const { name, description, signature } = item;
  const id = `api-${name}`;
  return (
    <section id={id} className="flex flex-col gap-4">
      <SectionTitle id={id} title={name}>
        <Typography variant="h6" render={<h3 />}>
          {name}
        </Typography>
      </SectionTitle>
      <Typography variant="body2" color="muted">
        <InlineText text={description} />
      </Typography>
      <CodeBlock code={signature} />
    </section>
  );
}
