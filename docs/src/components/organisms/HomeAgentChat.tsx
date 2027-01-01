import { Bubble, Message, Trace, TraceItem } from "@romardoinog/harmos-ui";

import InlineCode from "../atoms/InlineCode";
import WindowFrame from "../molecules/WindowFrame";

/** A static example of a chat, in which a coding agent builds a page with HARMOS UI. */
export default function HomeAgentChat() {
  return (
    <figure aria-label="Example of a chat with an agent">
      <WindowFrame title="Claude Code">
        <div className="flex flex-col gap-4 p-4">
          <Message align="end">
            <Bubble>Add a settings page with a switch for dark mode.</Bubble>
          </Message>
          <Message>
            <Trace>
              <TraceItem
                title="Read the guide"
                description={
                  <InlineCode>
                    node_modules/@romardoinog/harmos-ui/AGENTS.md
                  </InlineCode>
                }
              />
              <TraceItem
                title="Picked the components"
                description={
                  <>
                    <InlineCode>Card</InlineCode> and{" "}
                    <InlineCode>Switch</InlineCode>
                  </>
                }
              />
            </Trace>
            <Bubble variant="text">
              The settings page is ready. It only selects components and props,
              so the theme controls the look.
            </Bubble>
          </Message>
        </div>
      </WindowFrame>
    </figure>
  );
}
