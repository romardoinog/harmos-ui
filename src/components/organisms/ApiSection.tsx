import { Typography } from "@romardoinog/harmos-ui";

import {
  type ApiComponent,
  type ApiElement,
  type PageLink,
} from "../../types/api.types";
import { getThemeCode } from "../../utils/getThemeCode";
import InlineCode from "../atoms/InlineCode";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import PropList from "../molecules/PropList";

/** Returns a note for each prop that works with one element only, for example `minRows`. */
function getPropNotes(
  elements: ReadonlyArray<ApiElement>,
): ReadonlyMap<string, string> {
  const notes = new Map<string, string>();
  for (const { switchProp, switchValue, onlyProps } of elements) {
    const word = switchValue ? "with" : "without";
    for (const name of onlyProps) {
      notes.set(name, `Only ${word} \`${switchProp}\`.`);
    }
  }
  return notes;
}

function ElementNote({ elements }: { elements: ReadonlyArray<ApiElement> }) {
  let name = "native element";
  const conditions: Array<string> = [];
  for (const { tag, switchProp, switchValue } of elements) {
    const tagName = tag === "html" ? "HTML element" : `\`${tag}\` element`;
    if (switchProp == null) name = tagName;
    else {
      const value = switchValue ? "true" : "false or not set";
      conditions.push(
        `If \`${switchProp}\` is ${value}, it is the ${tagName}.`,
      );
    }
  }
  const text = `It also takes every other prop of its ${name}, for example \`id\`, \`aria-label\` and event handlers.`;
  return (
    <p className="border-t border-line px-6 py-4 text-sm text-muted">
      <InlineText text={[text, ...conditions].join(" ")} />
    </p>
  );
}

function ThemeNote({ component }: { component: ApiComponent }) {
  const { name, parts, isInTheme } = component;
  if (!isInTheme) {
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
          text={`Change every \`${name}\` from the theme. The classes here are only a sample.`}
        />
      </Typography>
      <CodeBlock code={getThemeCode(component)} />
    </div>
  );
}

/** The props, the parts and the theme entry of one component. */
export default function ApiSection({
  component,
  propPages = null,
}: {
  component: ApiComponent;
  /** The page that explains each prop, if the rows link to it. */
  propPages?: ReadonlyMap<string, PageLink> | null;
}) {
  const { name, description, props, elements } = component;
  const hasElement = elements.length > 0;
  const id = `api-${name}`;
  return (
    <section id={id} className="flex flex-col gap-4">
      <Typography variant="h6" render={<h3 />}>
        {name}
      </Typography>
      <Typography variant="body2" color="muted">
        <InlineText text={description} />
      </Typography>
      {props.length === 0 && !hasElement ? null : (
        <PropList
          id={id}
          owner={name}
          props={props}
          pages={propPages}
          notes={getPropNotes(elements)}
        >
          {hasElement ? <ElementNote elements={elements} /> : null}
        </PropList>
      )}
      <ThemeNote component={component} />
    </section>
  );
}
