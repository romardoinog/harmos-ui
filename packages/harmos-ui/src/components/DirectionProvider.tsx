import { type ReactNode } from "react";
import {
  DirectionProvider as BaseDirectionProvider,
  useDirection as useBaseDirection,
} from "@base-ui/react/direction-provider";

/** The props of `DirectionProvider`. */
export interface DirectionProviderProps {
  direction: "ltr" | "rtl";
  children: ReactNode;
}

/**
 * Tells the components inside it how the text runs, for their arrow keys and placements. It does
 * not turn the page itself: the app also sets `dir="rtl"` on `<html>`.
 */
export default function DirectionProvider({
  direction,
  children,
}: DirectionProviderProps) {
  return (
    <BaseDirectionProvider direction={direction}>
      {children}
    </BaseDirectionProvider>
  );
}

/** Returns the direction of the nearest `DirectionProvider`. Without one, it is `"ltr"`. */
export const useDirection = useBaseDirection;
