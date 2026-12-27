import { Link } from "@romardoinog/harmos-ui";

/** One heading of a page. */
export interface TocItem {
  id: string;
  title: string;
}

/** The headings of the page, at the right edge of a wide screen. */
export default function PageToc({ items }: { items: ReadonlyArray<TocItem> }) {
  return (
    <nav
      aria-label="On this page"
      // Below 85rem, this column would leave an example less room than a `DataTable` needs. The margin
      // takes back the padding of the page, and the width is the one of the menu on the other side.
      className="sticky top-24 -me-12 hidden max-h-[calc(100dvh-7rem)] w-64 shrink-0 pe-6 self-start overflow-y-auto text-sm min-[85rem]:block"
    >
      <p className="pb-2 font-semibold">On this page</p>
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
