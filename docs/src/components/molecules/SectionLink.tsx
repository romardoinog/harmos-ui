import { useSnackbar } from "@romardoinog/harmos-ui";

import { Link2 } from "lucide-react";

const COPY_ERROR =
  "The browser did not copy the link. Copy it from the address bar.";

interface SectionLinkProps {
  id: string;
  title: string;
}

/**
 * A link to one section, which also copies the address of the section at a press. The row around it
 * needs the class `group`, because the link stays hidden until that row has hover.
 */
export default function SectionLink({ id, title }: SectionLinkProps) {
  const { enqueueSnackbar } = useSnackbar();
  // The press keeps its default action, so the browser sets the address and scrolls to the section.
  const copyAddress = async () => {
    // The site is prerendered, so only the press can read the address.
    const { origin, pathname, search } = window.location;
    const address = `${origin}${pathname}${search}#${id}`;
    try {
      // Safari refuses a write that starts after the press, so no `await` comes before this one.
      await navigator.clipboard.writeText(address);
      enqueueSnackbar({ message: "Link copied", severity: "success" });
    } catch {
      enqueueSnackbar({ message: COPY_ERROR, severity: "error" });
    }
  };
  return (
    <a
      href={`#${id}`}
      aria-label={`Copy the link to ${title}`}
      onClick={copyAddress}
      // The negative margins keep the row as high as its title. The tap area is 44px on a touch screen.
      className="relative -my-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted opacity-0 group-hover:opacity-100 hover:text-ink focus-visible:opacity-100 pointer-coarse:-my-3 pointer-coarse:size-11 pointer-coarse:opacity-100"
    >
      <Link2 className="size-4" />
    </a>
  );
}
