import { useEffect, useRef, useState } from "react";

import { loadExample } from "../utils/loadExample";

/** The promise of an example, which a component reads with `use`. */
export type LoadingExample = ReturnType<typeof loadExample>;

/**
 * By default, an example starts to load 1500 pixels before it is in view. A table with a server shows grey rows for
 * up to 1200 milliseconds, and its height can change when its rows arrive. The distance gives it time
 * to do that before the reader sees it.
 */
const LOAD_MARGIN = "1500px 0px";

/**
 * The examples that came near the viewport since the site opened. When the reader goes back to a
 * page, they render at once, so the page has its old height and the router restores the scroll position.
 * All callers share the set, so an example that ran on one page also renders at once on another.
 */
const openedExamples = new Set<string>();

/**
 * Loads the example `file` of `folder` when the element that holds `ref` comes within `margin` of
 * the viewport. `loadingExample` is null until then, and stays null if `file` is null.
 */
export default function useExampleLoad<Target extends Element>(
  folder: string,
  file: string | null,
  margin = LOAD_MARGIN,
) {
  const exampleKey = `${folder}/${file}`;
  const ref = useRef<Target>(null);
  // Null until the example comes near the viewport.
  const [loadingExample, setLoadingExample] = useState<LoadingExample | null>(
    () => {
      if (file == null || !openedExamples.has(exampleKey)) return null;
      return loadExample(folder, file);
    },
  );
  const isOpened = loadingExample != null;
  useEffect(() => {
    const target = ref.current;
    if (isOpened || file == null || target == null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        observer.disconnect();
        openedExamples.add(exampleKey);
        setLoadingExample(loadExample(folder, file));
      },
      { rootMargin: margin },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [exampleKey, folder, file, isOpened, margin]);
  return { ref, loadingExample };
}
