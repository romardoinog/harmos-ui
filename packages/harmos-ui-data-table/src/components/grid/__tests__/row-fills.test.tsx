import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { DATA_TABLE_STYLES } from "../../../styles";
import { type DataTableColumn } from "../../../types/column";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

const HOVER_FILL =
  "hover:[--row-bg:color-mix(in_srgb,var(--color-ink)_6%,var(--color-card))]";
const SELECTED_FILL =
  "data-selected:[--row-bg:color-mix(in_srgb,var(--color-accent)_14%,var(--color-card))]";
const OLD_ACCENT_MIX = "color-mix(in_srgb,var(--color-accent)_9%";

afterEach(cleanup);

describe("row hover and selection fills", () => {
  it.each(["table", "cards"] as const)(
    "uses 6% ink hover and 14% accent selected fills with no 9% accent mix in the %s layout",
    (layout) => {
      const slotClasses = DATA_TABLE_STYLES({ layout }).row;
      expect(slotClasses).toContain(HOVER_FILL);
      expect(slotClasses).toContain(SELECTED_FILL);
      expect(slotClasses).not.toContain(OLD_ACCENT_MIX);

      render(
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          layout={layout}
        />,
      );

      const rows = document.querySelectorAll<HTMLElement>(
        '[role="row"][data-type]',
      );
      expect(rows.length).toBe(PEOPLE.length);
      for (const { classList, className } of rows) {
        expect(classList.contains(HOVER_FILL)).toBe(true);
        expect(classList.contains(SELECTED_FILL)).toBe(true);
        expect(className).not.toContain(OLD_ACCENT_MIX);
      }
    },
  );
});
