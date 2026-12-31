import {
  type ComponentProps,
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";
import {
  hide,
  moveToEnd,
  moveToMessage,
  readScroll,
  type ScrollState,
  START_STATE,
  settle,
  takeOver,
} from "../utils/MessageScrollerPosition";

import { ChevronDownIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "relative flex h-full min-h-0 w-full min-w-0 flex-col",
    // Some browsers keep the message in view themselves. Two corrections would add up, so
    // `overflow-anchor` turns that off.
    viewport:
      "relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl [overflow-anchor:none] motion-safe:data-smooth:scroll-smooth focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-(--focus-color,var(--color-ink))",
    content: "flex min-w-0 flex-col gap-4 p-4",
    jump: `absolute inset-x-0 bottom-4 mx-auto grid size-10 place-items-center rounded-2xl border border-line bg-card text-xl text-ink shadow-md transition-colors hover:bg-panel motion-reduce:transition-none pointer-coarse:size-11 ${FOCUS_RING}`,
  },
});

/** What `actionsRef` of a `MessageScroller` holds. */
export interface MessageScrollerActions {
  scrollToEnd: () => void;
  /** Scrolls to the `MessageScrollerItem` with this `messageId`. */
  scrollToMessage: (id: string) => void;
}

/** The props of `MessageScroller`. */
export interface MessageScrollerProps
  extends Styled<
    // The root never scrolls, so an `onScroll` on it would never run.
    Omit<ComponentProps<"div">, "onScroll">,
    "root" | "viewport" | "content" | "jump"
  > {
  /**
   * Runs when the person scrolls near the top, for example to load older messages. Nobody can
   * scroll a chat that does not fill its height, so load enough messages for that first.
   */
  onReachStart?: () => void;
  /** The name of the button that goes to the end, for a screen reader. */
  jumpLabel?: string;
  /** Keeps the view in its place when new content comes in at the end. */
  disableFollow?: boolean;
  /** Gives the app the functions that scroll the chat: `scrollToEnd` and `scrollToMessage`. */
  actionsRef?: Ref<MessageScrollerActions>;
}

/** Returns the viewport and the callback for its `ref`, which also notes when React hides it. */
function useViewport(scroll: RefObject<ScrollState>) {
  const viewportRef = useRef<HTMLDivElement>(null);
  // `Activity` and `Suspense` hide the chat without a render of it. Both run this cleanup, and set
  // the ref again when they show the chat. `Suspense` does not run the cleanup of a `useEffect`.
  const setViewport = useCallback(
    (viewport: HTMLDivElement) => {
      viewportRef.current = viewport;
      return () => {
        viewportRef.current = null;
        hide(scroll.current);
      };
    },
    [scroll],
  );
  return { viewportRef, setViewport };
}

function useMessageScroller({
  disableFollow = false,
  onReachStart,
  actionsRef,
}: Pick<
  MessageScrollerProps,
  "disableFollow" | "onReachStart" | "actionsRef"
>) {
  const scroll = useRef<ScrollState>({ ...START_STATE });
  const { viewportRef, setViewport } = useViewport(scroll);
  const [isAtEnd, setIsAtEnd] = useState(true);

  /** Runs a function that can change the place, and then shows or hides the jump button. */
  const update = useCallback(
    (change: (viewport: HTMLElement, state: ScrollState) => void) => {
      if (viewportRef.current == null) return;
      change(viewportRef.current, scroll.current);
      setIsAtEnd(scroll.current.isAtEnd);
    },
    [viewportRef],
  );
  const settleView = useCallback(
    () => update((viewport, state) => settle(viewport, state, !disableFollow)),
    [update, disableFollow],
  );

  // New messages settle in the same step in which React adds them. A scroll event before that
  // would look as if the person had left the end.
  useLayoutEffect(settleView);

  // The observer covers what grows without a new render here: a streamed answer or a picture.
  useEffect(() => {
    const viewport = viewportRef.current;
    // jsdom has no `ResizeObserver`, so the tests of an app work without a stub.
    if (viewport == null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(settleView);
    observer.observe(viewport);
    for (const content of viewport.children) observer.observe(content);
    return () => observer.disconnect();
  }, [viewportRef, settleView]);

  const handleScroll = () => {
    update((viewport, state) => {
      if (readScroll(viewport, state)) onReachStart?.();
    });
  };
  const handleTakeOver = () => update(takeOver);
  const scrollToEnd = () =>
    update((viewport, state) => moveToEnd(viewport, state, true));
  useImperativeHandle(actionsRef, () => ({
    scrollToEnd,
    scrollToMessage: (id) =>
      update((viewport, state) => moveToMessage(viewport, state, id, true)),
  }));

  const viewportProps = {
    ref: setViewport,
    onScroll: handleScroll,
    onTouchStart: handleTakeOver,
    onWheel: handleTakeOver,
  };
  return { viewportRef, viewportProps, isAtEnd, scrollToEnd };
}

/**
 * The scroll area of a chat. It starts at the end and stays there while new messages come in,
 * until the person scrolls up. Give it a height, and put each message in a `MessageScrollerItem`.
 */
export default function MessageScroller(inProps: MessageScrollerProps) {
  const {
    "aria-label": label = "Messages",
    // These three belong to the log, and not to the box around it.
    "aria-busy": busy,
    "aria-live": live,
    "aria-relevant": relevant,
    onReachStart,
    jumpLabel = "Jump to the latest message",
    disableFollow,
    actionsRef,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("MessageScroller", inProps);
  const slot = useSlotClasses(
    "MessageScroller",
    styles,
    { className, classes },
    {},
  );
  const { viewportRef, viewportProps, isAtEnd, scrollToEnd } =
    useMessageScroller({ disableFollow, onReachStart, actionsRef });

  const jump = () => {
    scrollToEnd();
    // The button goes away now, and the focus would go away with it.
    viewportRef.current?.focus({ preventScroll: true });
  };

  return (
    <div {...props} className={slot.root}>
      <div
        {...viewportProps}
        role="log"
        aria-label={label}
        aria-busy={busy}
        aria-live={live}
        aria-relevant={relevant}
        // It takes the focus, so that the arrow keys can scroll it.
        tabIndex={0}
        className={slot.viewport}
      >
        <div className={slot.content}>{children}</div>
      </div>
      {isAtEnd ? null : (
        <button
          type="button"
          aria-label={jumpLabel}
          onClick={jump}
          className={slot.jump}
        >
          <ChevronDownIcon />
        </button>
      )}
    </div>
  );
}

const itemStyles = createStyles({ slots: { root: "w-full min-w-0" } });

/** The props of `MessageScrollerItem`. */
export interface MessageScrollerItemProps
  extends Styled<ComponentProps<"div">, "root"> {
  /** The id for `scrollToMessage`. Each message has its own. */
  messageId: string;
}

/** The place of one message in a `MessageScroller`. */
export function MessageScrollerItem(inProps: MessageScrollerItemProps) {
  const { messageId, className, classes, ...props } = useThemeProps(
    "MessageScrollerItem",
    inProps,
  );
  const slot = useSlotClasses(
    "MessageScrollerItem",
    itemStyles,
    { className, classes },
    {},
  );
  return <div {...props} data-message-id={messageId} className={slot.root} />;
}
