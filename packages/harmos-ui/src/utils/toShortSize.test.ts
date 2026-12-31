import { describe, expect, expectTypeOf, it } from "vitest";

import { type TextFieldProps } from "../components/TextField";
import { type ControlSize, type Size } from "../theme/types";
import toShortSize from "./toShortSize";

describe("toShortSize", () => {
  it.each([
    { input: "small", expected: "sm" },
    { input: "medium", expected: "md" },
    { input: "large", expected: "lg" },
    { input: "xs", expected: "xs" },
    { input: "lg", expected: "lg" },
  ] as const)("turns $input into $expected", ({ input, expected }) => {
    expect(toShortSize(input)).toBe(expected);
  });
});

describe("ControlSize and Size", () => {
  it("accepts xs in ControlSize", () => {
    expectTypeOf<"xs">().toExtend<ControlSize>();
  });

  it("rejects xs in Size", () => {
    // @ts-expect-error Size only allows small, medium, and large.
    const size: Size = "xs";
    void size;
  });

  it("rejects xs as the size prop of TextField", () => {
    // @ts-expect-error TextField uses Size, so xs is not allowed.
    const props: TextFieldProps = { size: "xs" };
    void props;
  });
});
