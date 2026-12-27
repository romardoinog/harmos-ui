import { type ComponentType, type LazyExoticComponent, lazy } from "react";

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
