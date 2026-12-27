import { type ReactNode } from "react";

/** Keeps the items of one subject together, with a line above it if something stands before. */
export default function MenuSection({ children }: { children: ReactNode }) {
  return (
    <div className="border-line empty:hidden [:not(:empty)~&]:mt-1.5 [:not(:empty)~&]:border-t [:not(:empty)~&]:pt-1.5">
      {children}
    </div>
  );
}
