import { useLayoutEffect, useRef, useState } from "react";

// The browser rounds each size, so one pixel counts as equal.
const ROUNDING = 1;

// The indicator stands past the edge during its overshoot, so it does not count.
const getContent = (list: HTMLElement) => {
  const content: Array<HTMLElement> = [];
  for (const child of list.children) {
    if (!(child instanceof HTMLElement)) continue;
    if (child.getAttribute("role") !== "presentation") content.push(child);
  }
  return content;
};

const doesContentFit = (list: HTMLElement) => {
  const { clientWidth, clientHeight } = list;
  // A hidden list has no size yet.
  if (clientWidth === 0 || clientHeight === 0) return false;
  let left = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const child of getContent(list)) {
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = child;
    if (offsetWidth === 0 && offsetHeight === 0) continue;
    left = Math.min(left, offsetLeft);
    right = Math.max(right, offsetLeft + offsetWidth);
    top = Math.min(top, offsetTop);
    bottom = Math.max(bottom, offsetTop + offsetHeight);
  }
  return (
    right - left <= clientWidth + ROUNDING &&
    bottom - top <= clientHeight + ROUNDING
  );
};

/**
 * Says whether all tabs fit inside their list. Returns the ref for the list and `fits`. `fits`
 * is false until the browser has measured the list, and while the list is hidden.
 */
export default function useTabsFit() {
  const listRef = useRef<HTMLDivElement>(null);
  const syncRef = useRef<(() => void) | null>(null);
  const [fits, setFits] = useState(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (list == null) return;
    const measure = () => setFits(doesContentFit(list));
    // jsdom has no `ResizeObserver`, so the tests of an app work without a stub.
    const sizes =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    sizes?.observe(list);
    const sync = () => {
      // A tab changes its size alone if its label changes.
      for (const child of getContent(list)) sizes?.observe(child);
      measure();
    };
    syncRef.current = sync;
    // A component inside `tabs` can add tabs without a render of `Tabs`.
    const changes = new MutationObserver(sync);
    changes.observe(list, { childList: true });
    return () => {
      syncRef.current = null;
      sizes?.disconnect();
      changes.disconnect();
    };
  }, []);

  // New tabs count before the browser paints them.
  useLayoutEffect(() => syncRef.current?.());

  return { listRef, fits };
}
