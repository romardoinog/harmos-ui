import { Fragment, type ReactNode } from "react";
import { Chip, Link, Paper } from "@romardoinog/harmos-ui";
import { Link as RouterLink } from "@tanstack/react-router";

import { DATA_TABLE_DESCRIPTIONS } from "../../constants/dataTableDescriptions";
import { PROP_DESCRIPTIONS } from "../../constants/propDescriptions";
import { API } from "../../generated/api";
import { type ApiProp, type PageLink } from "../../types/api.types";
import InlineText from "../atoms/InlineText";

/** Returns the comment of the code, or else a text of the site. */
function getDescription(owner: string, { name, description }: ApiProp): string {
  if (description !== "") return description;
  const dataTableText = DATA_TABLE_DESCRIPTIONS[owner]?.[name] ?? null;
  const ownText = dataTableText ?? PROP_DESCRIPTIONS[`${owner}.${name}`];
  if (ownText != null) return ownText;
  // The shared texts are about props. `children` of a component is not `children` of a row node.
  const isComponent = API.components[owner] != null;
  return isComponent ? (PROP_DESCRIPTIONS[name] ?? "") : "";
}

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
  const { name, type, isRequired, defaultValue } = prop;
  const text = getDescription(owner, prop);
  // A person sets a prop or a column option. In every other type, `?` marks an optional member.
  const isSetting =
    API.components[owner] != null || owner === "DataTableColumn";
  return (
    <div
      id={id}
      className="grid scroll-mt-24 gap-x-8 gap-y-2 border-t border-line px-6 py-4 md:grid-cols-[13rem_1fr]"
    >
      <dt className="flex flex-wrap items-center gap-2 self-start">
        <code className="font-mono text-sm font-semibold">
          <PropName>{isSetting || isRequired ? name : `${name}?`}</PropName>
        </code>
        {isSetting && isRequired ? (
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
        {text === "" ? null : (
          <span>
            <InlineText text={text} />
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
