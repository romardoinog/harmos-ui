import { useEffect, useState } from "react";
import {
  Bubble,
  Button,
  FormControlLabel,
  Message,
  MessageScroller,
  MessageScrollerItem,
  Switch,
} from "@romardoinog/harmos-ui";

const STEP =
  "Fill a pot with fresh soil. Make a small hole and put one seed into it. Cover the seed and add a little water. Place the pot near a window. ";
const WORDS = STEP.repeat(5).trim().split(" ");

export default function StreamedAnswer() {
  const [count, setCount] = useState(WORDS.length);
  const [isFollowing, setIsFollowing] = useState(true);
  useEffect(() => {
    if (count >= WORDS.length) return;
    const timer = setTimeout(() => setCount(count + 1), 50);
    return () => clearTimeout(timer);
  }, [count]);
  return (
    <>
      <div className="h-80 w-full max-w-lg rounded-2xl border border-line bg-card">
        <MessageScroller
          aria-label="Chat with the assistant"
          disableFollow={!isFollowing}
        >
          <MessageScrollerItem messageId="question">
            <Message align="end">
              <Bubble color="primary">How do I grow basil?</Bubble>
            </Message>
          </MessageScrollerItem>
          <MessageScrollerItem messageId="answer">
            <Bubble variant="text">{WORDS.slice(0, count).join(" ")}</Bubble>
          </MessageScrollerItem>
        </MessageScroller>
      </div>
      <div className="flex w-full flex-wrap items-center gap-4">
        <Button variant="outlined" onClick={() => setCount(1)}>
          Ask again
        </Button>
        <FormControlLabel
          label="Follow the answer"
          control={
            <Switch
              checked={isFollowing}
              onChange={(_, checked) => setIsFollowing(checked)}
            />
          }
        />
      </div>
    </>
  );
}
