import { Fragment } from "react";
import { Link, Typography } from "@romardoinog/harmos-ui";
import { Link as RouterLink } from "@tanstack/react-router";

import { type ApiComponentCore } from "../../types/api.types";
import {
  type BuiltWithLink,
  type PageComponent,
  type PageLinks,
} from "../../types/page.types";
import { getElementNote } from "../../utils/getElementNote";
import { getPropNotes } from "../../utils/getPropNotes";
import { getThemeCode } from "../../utils/getThemeCode";
import InlineCode from "../atoms/InlineCode";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import PropList from "../molecules/PropList";
import SectionLink from "../molecules/SectionLink";

function ThemeNote({ component }: { component: ApiComponentCore }) {
  const { themeName, parts } = component;
  if (themeName == null) {
    return (
      <Typography variant="body2" color="muted">
        The theme has no entry for it, because it has no look of its own.
      </Typography>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Parts:</span>
        {parts.map((part) => (
          <InlineCode key={part}>{part}</InlineCode>
        ))}
      </div>
      <Typography variant="body2" color="muted">
        <InlineText
          text={`Change every \`${themeName}\` from the theme. The classes here are only a sample.`}
        />
      </Typography>
      <CodeBlock code={getThemeCode(component)} />
    </div>
  );
}

/** The line that links each component that this one is built with. */
function BuiltWith({ links }: { links: ReadonlyArray<BuiltWithLink> }) {
  return (
    <Typography variant="body2" color="muted">
      Built with:{" "}
      {links.map(({ name, href }, index) => {
        // The router takes the slug and the hash apart, and `href` holds both.
        const [path = "", hash] = href.split("#");
        const slug = path.slice(path.lastIndexOf("/") + 1);
        return (
          <Fragment key={name}>
            {index === 0 ? null : ", "}
            <Link
              underline="always"
              render={
                <RouterLink
                  to="/components/$slug"
                  params={{ slug }}
                  hash={hash}
                />
              }
            >
              {name}
            </Link>
          </Fragment>
        );
      })}
    </Typography>
  );
}

/** The props, the parts and the theme entry of one component. */
export default function ApiSection({
  component,
  propPages = null,
}: {
  component: PageComponent;
  /** The page that explains each prop, if the rows link to it. */
  propPages?: PageLinks | null;
}) {
  const { name, description, props, elements, builtWith } = component;
  const elementNote = getElementNote(elements);
  const id = `api-${name}`;
  return (
    <section id={id} className="flex flex-col gap-4">
      <div className="group flex items-center gap-1 wrap-anywhere">
        <Typography variant="h6" render={<h3 />}>
          {name}
        </Typography>
        <SectionLink id={id} title={name} />
      </div>
      <Typography variant="body2" color="muted">
        <InlineText text={description} />
      </Typography>
      {builtWith.length === 0 ? null : <BuiltWith links={builtWith} />}
      {props.length === 0 && elementNote == null ? null : (
        <PropList
          id={id}
          props={props}
          pages={propPages}
          notes={getPropNotes(elements)}
        >
          {elementNote == null ? null : (
            <p className="border-t border-line px-6 py-4 text-sm text-muted">
              <InlineText text={elementNote} />
            </p>
          )}
        </PropList>
      )}
      <ThemeNote component={component} />
    </section>
  );
}
