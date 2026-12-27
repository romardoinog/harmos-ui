import { useState } from "react";
import {
  Button,
  Collapsible,
  Link,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from "@romardoinog/harmos-ui";

import { ChevronDown } from "lucide-react";

/** One heading of a page. */
export interface TocItem {
  id: string;
  title: string;
}

interface PageTocProps {
  items: ReadonlyArray<TocItem>;
}

const TITLE = "On this page";

/** The headings of the page, at the right edge of a wide screen. `PageTocPicker` shows them on a narrower one. */
export default function PageToc({ items }: PageTocProps) {
  return (
    <nav
      aria-label={TITLE}
      // Below 85rem, this column would leave an example less room than a `DataTable` needs. The margin
      // takes back the padding of the page, and the width is the one of the menu on the other side.
      className="sticky top-24 -me-12 hidden max-h-[calc(100dvh-7rem)] w-64 shrink-0 pe-6 self-start overflow-y-auto text-sm min-[85rem]:block"
    >
      <p className="pb-2 font-semibold">{TITLE}</p>
      <ul className="flex flex-col gap-2">
        {items.map(({ id, title }) => (
          <li key={id}>
            <Link href={`#${id}`} color="inherit" className="text-muted">
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The headings of the page behind a button, for a screen below 85rem, where `PageToc` is hidden. */
export function PageTocPicker({ items }: PageTocProps) {
  const [pressCount, setPressCount] = useState(0);
  return (
    <nav aria-label={TITLE} className="min-[85rem]:hidden">
      <Collapsible
        // A new key mounts the list again, closed and without an animation. The browser jumps to the
        // heading right after the press, and a list that still shrinks would move the heading away.
        key={pressCount}
        trigger={
          <Button
            fullWidth
            variant="outlined"
            color="secondary"
            className="group justify-between"
            endIcon={
              <ChevronDown className="transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none" />
            }
          >
            {TITLE}
          </Button>
        }
      >
        <List className="px-0 pb-0">
          {items.map(({ id, title }) => (
            <ListItem key={id} disablePadding>
              <ListItemButton
                dense
                onClick={() => setPressCount((count) => count + 1)}
                render={<a href={`#${id}`} />}
              >
                <ListItemText primary={title} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Collapsible>
    </nav>
  );
}
