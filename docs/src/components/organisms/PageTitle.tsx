import { Typography } from "@romardoinog/harmos-ui";

import AgentButton from "./AgentButton";

/** The heading of a page, with the button that hands the page to an AI agent. On a phone, the button wraps below it. */
export default function PageTitle({ title }: { title: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <Typography
        variant="h3"
        render={<h1 />}
        className="min-w-0 wrap-break-word"
      >
        {title}
      </Typography>
      {/* The key drops the "Copied" of the last page after a press on a link to the next one. */}
      <AgentButton key={title} title={title} />
    </div>
  );
}
