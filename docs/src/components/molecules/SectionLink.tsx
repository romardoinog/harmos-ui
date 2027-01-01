import { useSnackbar } from "@romardoinog/harmos-ui";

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
      // One rule in `styles.css` holds the look and the icon: a reference page has some hundred of these links.
      className="section-link"
    />
  );
}
