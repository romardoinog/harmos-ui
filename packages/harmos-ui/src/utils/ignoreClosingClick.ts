/** Why a floating part closes, as Base UI reports it. */
interface CloseDetails {
  reason: string;
  event: Event;
}

/** Finds the element that a person pressed, or that took the focus, if this closed the part. */
function getClosingTarget({ reason, event }: CloseDetails): EventTarget | null {
  if (reason === "outside-press") return event.target;
  if (reason === "focus-out" && event instanceof FocusEvent) {
    return event.relatedTarget;
  }
  return null;
}

function isInside(target: EventTarget | null, element: Element) {
  return target instanceof Node && element.contains(target);
}

function ignore(event: Event) {
  event.preventDefault();
  event.stopPropagation();
}

/**
 * Keeps a click from the own button of an app if that same press closed the part. The button
 * opens the part in its click handler, so without this the part would open again at once.
 */
export default function ignoreClosingClick(
  details: CloseDetails,
  anchorEl: Element | null | undefined,
): void {
  if (anchorEl == null || !isInside(getClosingTarget(details), anchorEl)) {
    return;
  }
  if (details.event.type === "click") {
    ignore(details.event);
    return;
  }
  // The part closed at the start of the press, so its click is still to come. A new press or a
  // key ends the wait, because the first press may end elsewhere and then gives no click.
  const waiting = new AbortController();
  const options = { capture: true, signal: waiting.signal };
  const stopWaiting = () => waiting.abort();
  window.addEventListener("pointerdown", stopWaiting, options);
  window.addEventListener("keydown", stopWaiting, options);
  window.addEventListener(
    "click",
    (event) => {
      stopWaiting();
      // `detail` is 0 for a click without a pointer, for example from a screen reader.
      if (event.detail > 0 && isInside(event.target, anchorEl)) ignore(event);
    },
    options,
  );
}
