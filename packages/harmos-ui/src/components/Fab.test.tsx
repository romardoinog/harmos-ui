import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Fab from "./Fab";

afterEach(cleanup);

describe("Fab size classes", () => {
  const circularSizes = [
    { size: "small", expected: ["circle", "h-11", "min-w-11", "text-lg"] },
    { size: "medium", expected: ["circle", "h-12", "min-w-12", "text-xl"] },
    { size: "large", expected: ["circle", "h-14", "min-w-14", "text-2xl"] },
  ] as const;

  it.each(circularSizes)(
    "keeps origin/main circular classes for size $size",
    ({ size, expected }) => {
      render(
        <Fab size={size} aria-label="Add">
          +
        </Fab>,
      );
      const classes = [
        ...screen.getByRole("button", { name: "Add" }).classList,
      ];

      for (const token of expected) {
        expect(classes).toContain(token);
      }
    },
  );

  const extendedSizes = [
    {
      size: "small",
      expected: ["rounded-2xl", "px-5", "h-11", "min-w-11", "text-sm"],
      excluded: ["text-lg"],
    },
    {
      size: "medium",
      expected: ["rounded-2xl", "px-5", "h-12", "min-w-12", "text-sm"],
      excluded: ["text-xl"],
    },
    {
      size: "large",
      expected: ["rounded-2xl", "px-5", "h-14", "min-w-14", "text-sm"],
      excluded: ["text-2xl"],
    },
  ] as const;

  it.each(extendedSizes)(
    "keeps origin/main extended classes for size $size",
    ({ size, expected, excluded }) => {
      render(
        <Fab variant="extended" size={size}>
          Create
        </Fab>,
      );
      const classes = [
        ...screen.getByRole("button", { name: "Create" }).classList,
      ];

      for (const token of expected) {
        expect(classes).toContain(token);
      }
      for (const token of excluded) {
        expect(classes).not.toContain(token);
      }
    },
  );
});
