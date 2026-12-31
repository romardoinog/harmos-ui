/** Within this distance from the end, in pixels, the person counts as being at the end. */
const NEAR_END = 32;

/** Within this distance from the top, in pixels, the app can load older messages. */
const NEAR_START = 80;

/** The browser rounds the sizes but not `scrollTop`, so the measured end can be this far off. */
const ROUNDING = 1;

const MESSAGE = "[data-message-id]";

/** An element at the top edge of the view, and its distance from the start of the content. */
interface AnchorPart {
  element: Element;
  offset: number;
}

/** What the scroll area remembers between two scroll events. The functions below change it. */
export interface ScrollState {
  isAtEnd: boolean;
  /** Whether the app knows that the person is near the top. */
  isNearStart: boolean;
  /** True while the viewport has no size, for example in a tab that is not shown. */
  isHidden: boolean;
  /** The last known `scrollTop`. */
  top: number;
  /** The `scrollTop` of the end when the view was last settled. */
  lastEndTop: number;
  /** The `scrollTop` that the component itself scrolls to at the moment, or null. */
  endTop: number | null;
  /** Whether the last scroll went up. A message that grows then no longer pulls the person down. */
  isLeaving: boolean;
  /** The last message when the view was last settled. */
  lastMessage: Element | null;
  /** The first message in view and the parts inside it, from the outside in. Null without one. */
  anchor: Array<AnchorPart> | null;
  /** The move that `settle` makes once the viewport has a size and something to show, or null. */
  pendingMove: "end" | { messageId: string } | null;
}

/** The state of a scroll area that has not scrolled yet. */
export const START_STATE: Readonly<ScrollState> = {
  isAtEnd: true,
  isNearStart: false,
  isHidden: false,
  top: 0,
  lastEndTop: 0,
  endTop: null,
  isLeaving: false,
  lastMessage: null,
  anchor: null,
  // The first view is the end, also with `disableFollow`.
  pendingMove: "end",
};

/**
 * Whether a move has to wait for the next `settle`. A viewport that has a size again waits too,
 * because `settle` first brings back its old place and would undo the move.
 */
function isWaiting(viewport: HTMLElement, state: ScrollState) {
  return state.isHidden || viewport.clientHeight === 0;
}

function getEndTop(viewport: HTMLElement) {
  return viewport.scrollHeight - viewport.clientHeight;
}

function isNearEnd(viewport: HTMLElement, top: number) {
  return getEndTop(viewport) - top <= NEAR_END;
}

function getOffset(viewport: HTMLElement, element: Element) {
  const { top } = element.getBoundingClientRect();
  return top - viewport.getBoundingClientRect().top + viewport.scrollTop;
}

function scrollTo(viewport: HTMLElement, top: number, isSmooth: boolean) {
  // The classes of the viewport read the attribute, and ignore it with reduced motion. The
  // browser reads the classes once per scroll, so the attribute can go right after it.
  viewport.toggleAttribute("data-smooth", isSmooth);
  viewport.scrollTop = top;
  viewport.removeAttribute("data-smooth");
}

/**
 * Finds the first element that ends below the top edge of the view. The elements stand in order,
 * so half of them drop out per step.
 */
function findFirst(elements: ArrayLike<Element>, edge: number): Element | null {
  let first = 0;
  let last = elements.length - 1;
  while (first < last) {
    const middle = Math.floor((first + last) / 2);
    const bottom = elements[middle]?.getBoundingClientRect().bottom ?? 0;
    if (bottom > edge) last = middle;
    else first = middle + 1;
  }
  return elements[first] ?? null;
}

/** Whether the content of the element can move while the element stays. */
function canScroll(element: Element) {
  if (element.scrollHeight <= element.clientHeight) return false;
  return getComputedStyle(element).overflowY !== "visible";
}

/**
 * Finds the first message in view and the parts of it at the top edge. With the parts, the text
 * stays in its place if a picture above it loads inside the same message. A part that moves by
 * itself is no anchor: what is inside an own scroll area, and what sticks to the edge.
 */
function getAnchor(viewport: HTMLElement): ScrollState["anchor"] {
  const edge = viewport.getBoundingClientRect().top;
  let element = findFirst(viewport.querySelectorAll(MESSAGE), edge);
  if (element == null) return null;
  const anchor = [{ element, offset: getOffset(viewport, element) }];
  // A part that starts below the edge is in view as a whole, so its own parts add nothing.
  while (element.getBoundingClientRect().top < edge && !canScroll(element)) {
    element = findFirst(element.children, edge);
    if (element == null || getComputedStyle(element).position === "sticky")
      break;
    const { bottom, height } = element.getBoundingClientRect();
    if (height === 0 || bottom <= edge) break;
    anchor.push({ element, offset: getOffset(viewport, element) });
  }
  return anchor;
}

/** Moves the view with its anchor, for example after older messages came in above it. */
function keepAnchor(viewport: HTMLElement, state: ScrollState) {
  // A streamed answer can draw its inner parts again or hide them, and the part around them then
  // takes over. An element that is gone or hidden has no height.
  const part = state.anchor?.findLast(
    ({ element }) => element.getBoundingClientRect().height > 0,
  );
  if (part == null) {
    state.anchor = getAnchor(viewport);
    return;
  }
  const change = getOffset(viewport, part.element) - part.offset;
  if (change === 0) return;
  const { scrollTop } = viewport;
  // When the content shrinks, the browser cuts a place beyond the new end. A count from the cut
  // place would move the view twice.
  const isCut =
    state.top > scrollTop && getEndTop(viewport) - scrollTop <= ROUNDING;
  scrollTo(viewport, (isCut ? state.top : scrollTop) + change, false);
  state.anchor = getAnchor(viewport);
  state.top = viewport.scrollTop;
  // The start is further away now, so the way up to it counts again.
  state.isNearStart = false;
}

/** Scrolls to the end, or remembers to do so once the viewport is shown. */
export function moveToEnd(
  viewport: HTMLElement,
  state: ScrollState,
  isSmooth: boolean,
) {
  state.isAtEnd = true;
  state.isLeaving = false;
  if (isWaiting(viewport, state)) {
    state.pendingMove = "end";
    return;
  }
  const endTop = getEndTop(viewport);
  state.lastEndTop = endTop;
  // A smooth scroll to the same place goes on.
  if (state.endTop === endTop) return;
  scrollTo(viewport, endTop, isSmooth);
  // Without a change of place, no scroll event comes that could set it back to null.
  state.endTop = endTop > state.top ? endTop : null;
  if (!isSmooth) {
    state.top = viewport.scrollTop;
    state.anchor = getAnchor(viewport);
  }
}

/**
 * Scrolls to the message with this id, or remembers to do so once the viewport is shown. Returns
 * whether it has scrolled, because an unknown id does nothing.
 */
export function moveToMessage(
  viewport: HTMLElement,
  state: ScrollState,
  messageId: string,
  isSmooth: boolean,
): boolean {
  if (isWaiting(viewport, state)) {
    state.pendingMove = { messageId };
    return false;
  }
  for (const message of viewport.querySelectorAll<HTMLElement>(MESSAGE)) {
    if (message.dataset.messageId !== messageId) continue;
    const top = getOffset(viewport, message);
    state.isAtEnd = isNearEnd(viewport, top);
    state.endTop = null;
    // The first messages can come in before a `settle`, which would then go to the end instead.
    state.pendingMove = null;
    scrollTo(viewport, top, isSmooth);
    if (!isSmooth) state.top = viewport.scrollTop;
    state.anchor = getAnchor(viewport);
    return true;
  }
  return false;
}

/** Makes the move that waited for a size or a message. Returns whether the view now has its place. */
function makePendingMove(viewport: HTMLElement, state: ScrollState): boolean {
  const move = state.pendingMove;
  if (move == null) return false;
  // An empty chat has no place to go to, so the move waits for the first messages.
  if (getEndTop(viewport) === 0 && viewport.querySelector(MESSAGE) == null) {
    return false;
  }
  state.pendingMove = null;
  if (move !== "end") {
    if (moveToMessage(viewport, state, move.messageId, false)) return true;
    // An unknown id leaves the view in its place. Without an anchor, it has had no place yet, and
    // it starts at the end.
    if (state.anchor != null) return false;
  }
  moveToEnd(viewport, state, false);
  return true;
}

/** Notes that the viewport is hidden, so that the next `settle` with a size restores the place. */
export function hide(state: ScrollState) {
  state.isHidden = true;
  // Hiding stops a scroll that runs.
  state.endTop = null;
}

/**
 * Puts the view in its right place after a render, or after the content or the viewport changed
 * its size.
 */
export function settle(
  viewport: HTMLElement,
  state: ScrollState,
  isFollowing: boolean,
) {
  // A hidden viewport measures 0 everywhere, which would look like another place.
  if (viewport.clientHeight === 0) {
    hide(state);
    return;
  }
  const isShownAgain = state.isHidden;
  state.isHidden = false;
  const endTop = getEndTop(viewport);
  // Without a new end, a person who has scrolled up a little stays there.
  const hasNewEnd = endTop !== state.lastEndTop;
  state.lastEndTop = endTop;
  const messages = viewport.querySelectorAll(MESSAGE);
  const lastMessage = messages[messages.length - 1] ?? null;
  // A new message brings a person who is near the end along, also after a scroll up.
  if (lastMessage !== state.lastMessage) state.isLeaving = false;
  state.lastMessage = lastMessage;
  if (makePendingMove(viewport, state)) return;
  // A slow scroll up takes some steps to get away from the end. A streamed answer would pull the
  // person back after each step.
  if (state.isAtEnd && isFollowing && !state.isLeaving) {
    // As in `keepAnchor`, the way up to the start counts again.
    if (hasNewEnd) state.isNearStart = false;
    if (hasNewEnd || isShownAgain) moveToEnd(viewport, state, false);
    return;
  }
  // Some browsers forget the place of a hidden element.
  if (isShownAgain) scrollTo(viewport, state.top, false);
  // `keepAnchor` can change `state.top`, so this comes first.
  const isEndAbove = state.top - endTop > ROUNDING;
  keepAnchor(viewport, state);
  const isAtNewEnd = hasNewEnd && endTop - viewport.scrollTop <= ROUNDING;
  if (!isNearEnd(viewport, viewport.scrollTop)) state.isAtEnd = false;
  // A higher view or less content has put the person at the end, without a scroll down.
  else if (isEndAbove || isAtNewEnd) state.isAtEnd = true;
}

/**
 * Ends the component's own scroll to the end, because a touch or the wheel stops it in the
 * browser. Without such a scroll, it changes nothing.
 */
export function takeOver(viewport: HTMLElement, state: ScrollState) {
  if (state.endTop == null) return;
  // The scroll has arrived, and only its event is missing. A streamed answer can have a new end by
  // now, and the chat still follows it.
  if (state.endTop - viewport.scrollTop <= ROUNDING) return;
  state.endTop = null;
  state.isAtEnd = isNearEnd(viewport, viewport.scrollTop);
}

/** Reads the new place after a scroll event. Returns whether the person has reached the start. */
export function readScroll(viewport: HTMLElement, state: ScrollState): boolean {
  if (isWaiting(viewport, state)) return false;
  const top = viewport.scrollTop;
  const isDown = top >= state.top;
  // The pull at the end of an iPhone page comes back upwards too, but it stops at the end.
  state.isLeaving = !isDown && getEndTop(viewport) - top > ROUNDING;
  const isOwn = state.endTop != null && isDown;
  if (!isNearEnd(viewport, top)) {
    // On its way to the end, the component itself scrolls and not the person.
    if (!isOwn) {
      state.endTop = null;
      state.isAtEnd = false;
    }
  } else if (isDown) {
    // Only downwards, because a smooth scroll to an older message starts near the end too.
    state.endTop = null;
    state.isAtEnd = true;
  }
  const isNearStart = top <= NEAR_START;
  // Only the way up reaches the start. The pull at the end of an iPhone page comes back upwards
  // too, but from beyond the end, so the place has to be above the end as well.
  const hasReachedStart =
    isNearStart &&
    !state.isNearStart &&
    top < Math.min(state.top, getEndTop(viewport));
  if (hasReachedStart || !isNearStart) state.isNearStart = isNearStart;
  state.top = top;
  state.anchor = getAnchor(viewport);
  return hasReachedStart;
}
