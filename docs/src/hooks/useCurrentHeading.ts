import { useSyncExternalStore } from "react";

import {
  getCurrentHeading,
  type HeadingPosition,
} from "../utils/getCurrentHeading";

/** A press on a link at the end of the page changes the address and scrolls nothing, so `hashchange` counts too. */
const EVENTS = ["scroll", "resize", "hashchange"] as const;

function subscribe(onChange: () => void): () => void {
  for (const event of EVENTS) {
    window.addEventListener(event, onChange, { passive: true });
  }
  return () => {
    for (const event of EVENTS) window.removeEventListener(event, onChange);
  };
}

function readCurrentHeading(ids: ReadonlyArray<string>): string | null {
  const headings: Array<HeadingPosition> = [];
  for (const id of ids) {
    const element = document.getElementById(id);
    if (element == null) continue;
    headings.push({ id, top: element.getBoundingClientRect().top });
  }
  // One pixel of room, because `scrollY` can have a fraction and the two heights are whole numbers.
  const end = document.documentElement.scrollHeight - 1;
  return getCurrentHeading({
    headings,
    isAtEnd: window.scrollY + window.innerHeight >= end,
    targetId: window.location.hash.slice(1),
  });
}

/** Returns the id of the heading that a person reads now. Null in the prerendered page and above the first heading. */
export default function useCurrentHeading(
  ids: ReadonlyArray<string>,
): string | null {
  return useSyncExternalStore(
    subscribe,
    // React compares the returned id, so a scroll inside one section renders nothing.
    () => readCurrentHeading(ids),
    () => null,
  );
}
