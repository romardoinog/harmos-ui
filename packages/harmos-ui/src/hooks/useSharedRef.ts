import { type Ref, type RefCallback, type RefObject, useCallback } from "react";

/**
 * Returns a ref that gives the element to the component and to the `ref` of the app. It is a
 * stable callback, because React detaches and attaches a ref again if the function changes.
 */
export default function useSharedRef<T>(
  ownRef: RefObject<T | null>,
  appRef: Ref<T> | undefined,
): RefCallback<T> {
  return useCallback(
    (element: T | null) => {
      ownRef.current = element;
      if (typeof appRef === "function") return appRef(element);
      if (appRef != null) appRef.current = element;
    },
    [ownRef, appRef],
  );
}
