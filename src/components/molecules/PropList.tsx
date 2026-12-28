import { Fragment, type ReactNode } from "react";
import { Chip, Link, Paper } from "@romardoinog/harmos-ui";
import { Link as RouterLink } from "@tanstack/react-router";

import { type ApiProp, type PageLink } from "../../types/api.types";
import { getPropInfo } from "../../utils/getPropInfo";
import InlineText from "../atoms/InlineText";

/** Returns the page of a name. The page of `history` also explains `history.undo`. */
function getPage(
  pages: ReadonlyMap<string, PageLink> | null,
  name: string,
): PageLink | null {
  if (pages == null) return null;
  const [group = name] = name.split(".");
  return pages.get(name) ?? pages.get(group) ?? null;
}

/** The start of each new word in a name, for example before the `C` of `onChange`. */
const WORD_START = /(?<=[a-z\d])(?=[A-Z])/;

/** A name that breaks only between its words. A `<wbr>` adds no character to a copied name. */
function PropName({ children }: { children: string }) {
  return children.split(WORD_START).map((word, index) => (
    <Fragment key={index}>
      {index === 0 ? null : <wbr />}
      {word}
    </Fragment>
  ));
}

function DataTablePageLink({ page: { slug, title } }: { page: PageLink }) {
  return (
    <Link
      underline="always"
      render={<RouterLink to="/data-table/$slug" params={{ slug }} />}
    >
      {title}
    </Link>
  );
}

function PropRow({
  id,
  owner,
  prop,
  page,
  note,
}: {
  id: string;
  owner: string;
  prop: ApiProp;
  page: PageLink | null;
  note: string | null;
}) {
  const { type, defaultValue } = prop;
  const { label, isRequired, description } = getPropInfo(owner, prop);
  return (
    <div
      id={id}
      className="grid scroll-mt-24 gap-x-8 gap-y-2 border-t border-line px-6 py-4 md:grid-cols-[13rem_1fr]"
    >
      <dt className="flex flex-wrap items-center gap-2 self-start">
        <code className="font-mono text-sm font-semibold">
          <PropName>{label}</PropName>
        </code>
        {isRequired ? (
          <Chip label="Required" size="small" color="primary" />
        ) : null}
      </dt>
      <dd className="flex min-w-0 flex-col gap-1.5 text-sm">
        <code className="font-mono text-[13px] text-(--code-string) wrap-anywhere">
          {type}
        </code>
        {defaultValue == null ? null : (
          <span className="text-muted">
            Default: <code className="font-mono text-ink">{defaultValue}</code>
          </span>
        )}
        {description === "" ? null : (
          <span>
            <InlineText text={description} />
          </span>
        )}
        {note == null ? null : (
          <span className="text-muted">
            <InlineText text={note} />
          </span>
        )}
        {page == null ? null : (
          <span className="text-muted">
            Page: <DataTablePageLink page={page} />
          </span>
        )}
      </dd>
    </div>
  );
}

/** A box with one row per prop, option, method or member: its type, its default and its text. */
export default function PropList({
  id,
  owner,
  props,
  pages = null,
  notes = null,
  children,
}: {
  /** The id of the section. The id of a row is `<id>-<name>`. */
  id: string;
  /** The component or the type that has the names. */
  owner: string;
  props: ReadonlyArray<ApiProp>;
  /** The page of each name, if each row links to it. */
  pages?: ReadonlyMap<string, PageLink> | null;
  /** The condition of each name that works only with another prop, for example `minRows`. */
  notes?: ReadonlyMap<string, string> | null;
  /** Shown under the last row. */
  children?: ReactNode;
}) {
  return (
    <Paper className="overflow-hidden">
      <dl className="-mt-px">
        {props.map((prop) => (
          <PropRow
            key={prop.name}
            id={`${id}-${prop.name}`}
            owner={owner}
            prop={prop}
            page={getPage(pages, prop.name)}
            note={notes?.get(prop.name) ?? null}
          />
        ))}
      </dl>
      {children}
    </Paper>
  );
}
