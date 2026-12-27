import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import Button from "../../components/Button";
import createTheme from "../createTheme";
import ThemeProvider from "../ThemeProvider";

afterEach(cleanup);

const outer = createTheme({
  components: {
    Button: {
      defaultProps: { color: "error", fullWidth: true },
      classes: { root: "italic rounded-none" },
      variants: [
        {
          props: { size: "medium" },
          classes: { root: "border-2 border-dashed" },
        },
      ],
    },
  },
});

const inner = createTheme({
  components: {
    Button: {
      defaultProps: { color: "success" },
      classes: { root: "rounded-sm" },
      variants: [
        {
          props: { size: "medium" },
          classes: { root: "border-solid underline" },
        },
      ],
    },
  },
});

const classesOf = (name: string) => [
  ...screen.getByRole("button", { name }).classList,
];

describe("nested ThemeProvider", () => {
  beforeEach(() => {
    render(
      <ThemeProvider theme={outer}>
        <ThemeProvider theme={inner}>
          <Button>Inner</Button>
        </ThemeProvider>
        <Button>Outer</Button>
      </ThemeProvider>,
    );
  });

  it("merges the inner theme over the outer one", () => {
    const classes = classesOf("Inner");

    expect(classes).toContain("tone-success");
    expect(classes).not.toContain("tone-error");
    expect(classes).toContain("w-full");
    expect(classes).toContain("italic");
    expect(classes).toContain("rounded-sm");
    expect(classes).not.toContain("rounded-none");
    expect(classes).toContain("border-2");
    expect(classes).toContain("underline");
    expect(classes).toContain("border-solid");
    expect(classes).not.toContain("border-dashed");
  });

  it("does not apply the inner theme outside the inner provider", () => {
    const classes = classesOf("Outer");

    expect(classes).toContain("tone-error");
    expect(classes).toContain("rounded-none");
    expect(classes).toContain("border-dashed");
    expect(classes).not.toContain("rounded-sm");
    expect(classes).not.toContain("underline");
  });
});
