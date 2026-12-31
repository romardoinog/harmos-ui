import { useRef, useState } from "react";
import {
  Bubble,
  Marker,
  MessageScroller,
  MessageScrollerItem,
} from "@romardoinog/harmos-ui";

const PAGE_SIZE = 10;

const MESSAGES = Array.from({ length: 30 }, (_, index) => ({
  id: `message-${index + 1}`,
  text: `Message ${index + 1} of 30`,
}));

export default function OlderMessages() {
  const [count, setCount] = useState(PAGE_SIZE);
  const isLoading = useRef(false);
  const hasMore = count < MESSAGES.length;
  const loadOlder = () => {
    if (isLoading.current || !hasMore) return;
    isLoading.current = true;
    // Stands for the request to your server.
    setTimeout(() => {
      setCount(count + PAGE_SIZE);
      isLoading.current = false;
    }, 1000);
  };
  return (
    <div className="h-80 w-full max-w-lg rounded-2xl border border-line bg-card">
      <MessageScroller aria-label="Old chat" onReachStart={loadOlder}>
        <Marker loading={hasMore}>
          {hasMore ? "Loading older messages" : "The chat starts here"}
        </Marker>
        {MESSAGES.slice(-count).map(({ id, text }) => (
          <MessageScrollerItem key={id} messageId={id}>
            <Bubble>{text}</Bubble>
          </MessageScrollerItem>
        ))}
      </MessageScroller>
    </div>
  );
}
