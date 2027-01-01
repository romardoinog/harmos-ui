import { type ReactNode } from "react";
import { Typography } from "@romardoinog/harmos-ui";

import { toTitleCase } from "../../utils/toTitleCase";
import CodeBlock from "./CodeBlock";

/** One step of a `StepList`. */
export interface Step {
  title: string;
  text: ReactNode;
  code?: { code: string; language: string } | null;
}

interface StepListProps {
  steps: ReadonlyArray<Step>;
}

/** A numbered vertical list of steps. Each step has a title and a text, and can have a code block under the text. */
export default function StepList({ steps }: StepListProps) {
  return (
    <ol className="flex flex-col gap-8">
      {steps.map(({ title, text, code = null }, index) => (
        <li key={title} className="flex gap-4">
          {/* A screen reader reads the number too: Safari can drop the list when it has no markers. */}
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/10 text-sm font-semibold">
            {index + 1}
          </span>
          {/* `min-w-0` lets a long line of code scroll inside its block instead of widening the page. */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Typography variant="h6" render={<h3 />}>
              {toTitleCase(title)}
            </Typography>
            <Typography color="muted">{text}</Typography>
            {code == null ? null : (
              <CodeBlock code={code.code} language={code.language} />
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
