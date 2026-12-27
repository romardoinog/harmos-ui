import { Breadcrumbs, Link } from "@romardoinog/harmos-ui";

import { ArrowRight } from "lucide-react";

export default function Separators() {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs separator="/" aria-label="Path with a slash">
        <Link href="#api">Books</Link>
        <Link href="#api">Novels</Link>
        <span>Emma</span>
      </Breadcrumbs>
      <Breadcrumbs
        separator={<ArrowRight size="1em" />}
        aria-label="Path with an arrow"
      >
        <Link href="#api">Books</Link>
        <Link href="#api">Novels</Link>
        <span>Emma</span>
      </Breadcrumbs>
    </div>
  );
}
