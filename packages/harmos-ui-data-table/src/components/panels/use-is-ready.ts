import { type RefObject, useEffect, useRef } from "react";

/** Returns a ref that turns true after the table itself has appeared. */
export default function useIsReady(): RefObject<boolean> {
  const isReadyRef = useRef(false);
  useEffect(() => {
    isReadyRef.current = true;
    return () => {
      isReadyRef.current = false;
    };
  }, []);
  return isReadyRef;
}
