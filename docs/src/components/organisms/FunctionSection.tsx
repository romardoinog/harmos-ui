import { Typography } from "@romardoinog/harmos-ui";

import { type ApiFunction } from "../../types/api.types";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";

/** What a hook or a function does, what it takes and what it returns. */
export default function FunctionSection({ item }: { item: ApiFunction }) {
  const { name, description, signature } = item;
  return (
    <section id={`api-${name}`} className="flex flex-col gap-4">
      <Typography variant="h6" render={<h3 />}>
        {name}
      </Typography>
      <Typography variant="body2" color="muted">
        <InlineText text={description} />
      </Typography>
      <CodeBlock code={signature} />
    </section>
  );
}
