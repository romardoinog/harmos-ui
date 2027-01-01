import { useEffect, useRef, useState } from "react";
import {
  Button,
  Collapsible,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from "@romardoinog/harmos-ui";

import useCurrentHeading from "../../hooks/useCurrentHeading";
import { showActiveEntry } from "../../utils/showActiveEntry";
import { toTitleCase } from "../../utils/toTitleCase";

import { ChevronDown } from "lucide-react";

/** One heading of a page. */
export interface TocItem {
  id: string;
  title: string;
  /** 1 for an entry below another one, which the list indents. */
  depth: 0 | 1;
}

interface PageTocProps {
  items: ReadonlyArray<TocItem>;
}

const TITLE = toTitleCase("On this page");

interface TocListProps extends PageTocProps {
  /** The id of the heading that a person reads now. */
  currentId?: string | null;
  /** Runs before the browser jumps to the heading. */
  onPress?: () => void;
}

/** The links to the headings. Only their text changes colour, so the list is quieter than the menu of the site. */
const TocList = ({ items, currentId = null, onPress }: TocListProps) => (
  <List className="px-0 py-0">
    {items.map(({ id, title, depth }) => (
      <ListItem key={id} disablePadding>
        <ListItemButton
          dense
          aria-current={id === currentId ? "location" : undefined}
          onClick={onPress}
          className={`hover:bg-transparent ${depth === 1 ? "ps-6" : ""} ${id === currentId ? "text-(--tone-text)" : "text-muted hover:text-ink"}`}
          render={<a href={`#${id}`} />}
        >
          {/* A heading can be longer than the column, and a cut heading does not tell where its link goes. */}
          <ListItemText
            primary={title}
            classes={{ primary: "whitespace-normal wrap-anywhere" }}
          />
        </ListItemButton>
      </ListItem>
    ))}
  </List>
);

/**
 * The headings of the page, at the right edge of a wide screen, with a mark on the one that a person reads.
 * `PageTocPicker` shows them on a narrower screen.
 */
export default function PageToc({ items }: PageTocProps) {
  const navRef = useRef<HTMLElement>(null);
  const currentId = useCurrentHeading(items.map(({ id }) => id));

  // A long list scrolls on its own, so it follows the mark.
  useEffect(() => {
    const nav = navRef.current;
    if (nav == null) return;
    if (currentId == null) nav.scrollTop = 0;
    else showActiveEntry(nav);
  }, [currentId]);

  return (
    <nav
      ref={navRef}
      aria-label={TITLE}
      // Below 85rem, this column would leave an example less room than a `DataTable` needs. The margin
      // takes back the padding of the page, and the width is the one of the menu on the other side.
      className="sticky top-24 -me-12 hidden max-h-[calc(100dvh-7rem)] w-64 shrink-0 pe-6 self-start overflow-y-auto text-sm min-[85rem]:block"
    >
      {/* The padding of the links, so the title stands above their text. */}
      <p className="px-3 pb-2 font-semibold">{TITLE}</p>
      <TocList items={items} currentId={currentId} />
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
        <div className="pt-2">
          <TocList
            items={items}
            onPress={() => setPressCount((count) => count + 1)}
          />
        </div>
      </Collapsible>
    </nav>
  );
}
