import { useRef } from "react";
import {
  Bubble,
  Button,
  MessageScroller,
  type MessageScrollerActions,
  MessageScrollerItem,
} from "@romardoinog/harmos-ui";

const DAYS = Array.from({ length: 14 }, (_, index) => ({
  id: `day-${index + 1}`,
  text: `Day ${index + 1}: we walked ${index + 8} kilometres.`,
}));

export default function GoToMessage() {
  const actions = useRef<MessageScrollerActions>(null);
  return (
    <>
      <div className="h-80 w-full max-w-lg rounded-2xl border border-line bg-card">
        <MessageScroller aria-label="Notes of the trip" actionsRef={actions}>
          {DAYS.map(({ id, text }) => (
            <MessageScrollerItem key={id} messageId={id}>
              <Bubble>{text}</Bubble>
            </MessageScrollerItem>
          ))}
        </MessageScroller>
      </div>
      <div className="flex w-full flex-wrap gap-4">
        <Button
          variant="outlined"
          onClick={() => actions.current?.scrollToMessage("day-5")}
        >
          Go to day 5
        </Button>
        <Button
          variant="outlined"
          onClick={() => actions.current?.scrollToEnd()}
        >
          Go to the end
        </Button>
      </div>
    </>
  );
}
