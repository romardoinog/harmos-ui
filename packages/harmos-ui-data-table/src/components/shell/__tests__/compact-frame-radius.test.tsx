import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableColumn } from "../../../types/column";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [{ id: 1, name: "Alice" }];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

afterEach(cleanup);

function getFrame() {
  const root = document.querySelector<HTMLElement>("[data-table-root]");
  const frame = root?.firstElementChild;
  if (!(frame instanceof HTMLElement)) throw new Error("no frame");
  return frame;
}

describe("compact density frame radius", () => {
  it("uses rounded-2xl and a matching --frame-corner for compact density", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        density="compact"
      />,
    );

    const { classList } = getFrame();
    expect(classList.contains("rounded-2xl")).toBe(true);
    expect(classList.contains("rounded-3xl")).toBe(false);
    expect(
      classList.contains(
        "[--frame-corner:calc(var(--radius-2xl)-var(--default-border-width)*var(--corner-scale,1))]",
      ),
    ).toBe(true);
  });

  it.each(["standard", "comfortable"] as const)(
    "keeps rounded-3xl for %s density",
    (density) => {
      render(
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          density={density}
        />,
      );

      const { classList } = getFrame();
      expect(classList.contains("rounded-3xl")).toBe(true);
      expect(classList.contains("rounded-2xl")).toBe(false);
    },
  );

  it("lets classes.frame override the compact radius", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        density="compact"
        classes={{ frame: "rounded-none" }}
      />,
    );

    const { classList } = getFrame();
    expect(classList.contains("rounded-none")).toBe(true);
    expect(classList.contains("rounded-2xl")).toBe(false);
  });
});
