import {
  type ComponentType,
  createElement,
  type LazyExoticComponent,
  lazy,
  useEffect,
  useState,
} from "react";

const Nothing = () => null;

/**
 * Like `lazy`, for a part of the table whose code loads on demand. If that code does not arrive,
 * for example after a new release of the app, the part shows `Missing` and the console has the
 * error. `lazy` alone would throw the error into the app, which takes the whole table away. React
 * keeps the result, so the part stays `Missing` until the page loads again.
 */
export default function lazyPart<Props extends object>(
  load: () => Promise<{ default: ComponentType<Props> }>,
  Missing: ComponentType<Props> = Nothing,
): LazyExoticComponent<ComponentType<Props>> {
  return lazy(async () => {
    try {
      return await load();
    } catch (error) {
      console.error(error);
      return { default: Missing };
    }
  });
}

/**
 * Like `lazyPart`, for a part that a person opens with a button. After a failed load, the next mount
 * tries again, so a short loss of the network does not turn the button off. `Missing` must take the
 * part away, because a mounted part never tries again.
 */
export function retriedPart<Props extends object>(
  load: () => Promise<{ default: ComponentType<Props> }>,
  Missing: ComponentType<Props>,
): ComponentType<Props> {
  let Part = lazyPart(load, Failed);

  function Failed(props: Props) {
    // Only after `Missing` shows: React renders a waiting part again when its load ends, and a new
    // part at that moment would load without an end.
    useEffect(() => {
      Part = lazyPart(load, Failed);
    }, []);
    return createElement(Missing, props);
  }

  return function Retried(props: Props) {
    const [Shown] = useState(() => Part);
    return createElement(Shown, props);
  };
}
