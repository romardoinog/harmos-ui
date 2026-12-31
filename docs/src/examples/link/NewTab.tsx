import { Link } from "@romardoinog/harmos-ui";

import { ExternalLink } from "lucide-react";

export default function NewTab() {
  return (
    <Link
      href="https://github.com/romardoinog/harmos-ui"
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5"
    >
      Source code
      <ExternalLink size="1em" aria-label="(opens a new tab)" />
    </Link>
  );
}
