import { Breadcrumbs, Link } from "@romardoinog/harmos-ui";

import { FileText, Folder, House } from "lucide-react";

export default function WithIcons() {
  return (
    <Breadcrumbs>
      <Link href="#api" className="flex items-center gap-1.5">
        <House size="1em" />
        Home
      </Link>
      <Link href="#api" className="flex items-center gap-1.5">
        <Folder size="1em" />
        Letters
      </Link>
      <span className="flex items-center gap-1.5">
        <FileText size="1em" />
        March
      </span>
    </Breadcrumbs>
  );
}
