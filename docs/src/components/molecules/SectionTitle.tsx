import { type ReactNode } from "react";

import SectionLink from "./SectionLink";

interface SectionTitleProps {
  /** The id of the section that the link opens. */
  id: string;
  /** The name of the section, for the name of the link. */
  title: string;
  className?: string;
  /** The heading element. */
  children: ReactNode;
}

/** A heading with the link to its section beside it. The link shows while the row has hover. */
export default function SectionTitle({
  id,
  title,
  className = "",
  children,
}: SectionTitleProps) {
  return (
    // The link stands outside the heading, so the name of the heading stays the title.
    <div className={`group flex items-center gap-1 wrap-anywhere ${className}`}>
      {children}
      <SectionLink id={id} title={title} />
    </div>
  );
}
