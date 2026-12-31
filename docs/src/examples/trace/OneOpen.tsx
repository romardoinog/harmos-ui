import { useState } from "react";
import { Trace, TraceItem } from "@romardoinog/harmos-ui";

const STEPS = [
  { title: "Read the letter", detail: "It has two pages and one table." },
  { title: "Translated the text", detail: "From Spanish to English." },
  { title: "Checked the names", detail: "All five names are correct." },
] as const;

export default function OneOpen() {
  const [openStep, setOpenStep] = useState<string | null>(STEPS[0].title);
  return (
    <Trace aria-label="Translation of a letter">
      {STEPS.map(({ title, detail }) => (
        <TraceItem
          key={title}
          title={title}
          open={title === openStep}
          onChange={(_, open) => setOpenStep(open ? title : null)}
        >
          <p className="text-muted">{detail}</p>
        </TraceItem>
      ))}
    </Trace>
  );
}
