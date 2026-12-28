import { type ComponentType, Suspense, useEffect, useState } from "react";
import createTheme from "@romardoinog/harmos-ui/createTheme";
import ThemeProvider from "@romardoinog/harmos-ui/theme";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { retriedPart } from "../lazy-part";

const PEOPLE = [
  { id: 1, name: "Ann" },
  { id: 2, name: "Ben" },
];

const COLUMNS = [{ field: "name", headerName: "Name" }];

const VARIANT_CLASS = "theme-of-striped-rows";

const THEME = createTheme({
  components: {
    DataTable: {
      variants: [
        { props: { stripedRows: true }, classes: { root: VARIANT_CLASS } },
      ],
    },
  },
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("a theme variant on a prop of the table", () => {
  it.each([
    { stripedRows: true, count: 1 },
    { stripedRows: false, count: 0 },
    { stripedRows: undefined, count: 0 },
  ])(
    "adds its class to $count elements with stripedRows $stripedRows",
    ({ stripedRows, count }) => {
      render(
        <ThemeProvider theme={THEME}>
          <DataTable
            label="People"
            rows={PEOPLE}
            columns={COLUMNS}
            stripedRows={stripedRows}
          />
        </ThemeProvider>,
      );

      expect(document.querySelectorAll(`.${VARIANT_CLASS}`)).toHaveLength(
        count,
      );
    },
  );
});

interface PartProps {
  /** Runs if the code of the part did not load. */
  onMissing: () => void;
}

const LoadedPart = () => <p>The loaded part</p>;

/** Stands in for the part and closes it, like the stand-in of a panel. */
function MissingPart({ onMissing }: PartProps) {
  useEffect(() => onMissing(), [onMissing]);
  return null;
}

/** A button that opens the part, like a panel button of the toolbar. */
function PartWithButton({ Part }: { Part: ComponentType<PartProps> }) {
  const [isOpen, setIsOpen] = useState(false);
  const [close] = useState(() => () => setIsOpen(false));
  return (
    <>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        Open
      </button>
      {isOpen ? (
        <Suspense fallback={null}>
          <Part onMissing={close} />
        </Suspense>
      ) : null}
    </>
  );
}

describe("a part whose code did not load", () => {
  it("loads again at the next press and opens", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = new Error("No network.");
    const load = vi
      .fn<() => Promise<{ default: ComponentType<PartProps> }>>()
      .mockRejectedValueOnce(error)
      .mockResolvedValue({ default: LoadedPart });
    const user = userEvent.setup();
    render(<PartWithButton Part={retriedPart(load, MissingPart)} />);
    const button = screen.getByRole("button", { name: "Open" });

    await user.click(button);
    await waitFor(() => expect(log).toHaveBeenCalledWith(error));
    await waitFor(() =>
      expect(button.getAttribute("aria-expanded")).toBe("false"),
    );
    expect(load).toHaveBeenCalledTimes(1);

    await user.click(button);

    expect(await screen.findByText("The loaded part")).toBeDefined();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(load).toHaveBeenCalledTimes(2);
  });
});
