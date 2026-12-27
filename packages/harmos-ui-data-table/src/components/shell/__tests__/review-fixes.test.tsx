import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ann" },
  { id: 2, name: "Ben" },
  { id: 3, name: "Cid" },
  { id: 4, name: "Dee" },
];

const COLUMNS = [{ field: "name", headerName: "Name" }];

afterEach(cleanup);

/** Shows two pages of two rows, and opens the page `page`. */
function renderPage(page: number) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      pageSizeOptions={[2]}
      initialState={{
        pagination: { paginationModel: { page, pageSize: 2 } },
      }}
    />,
  );
  const shownPage = () => apiRef.current?.getPaginationModel().page;
  return { user, shownPage };
}

/** The button of a case, with the page that shows before its press and after it. */
interface PageCase {
  name: string;
  from: number;
  to: number;
}

const CASES: ReadonlyArray<PageCase> = [
  { name: SHELL_LABELS.nextPage, from: 0, to: 1 },
  { name: SHELL_LABELS.previousPage, from: 1, to: 0 },
];

describe("a page button that its own press turns off", () => {
  it.each(CASES)("keeps the focus on $name", async ({ name, from, to }) => {
    const { user, shownPage } = renderPage(from);
    const button = screen.getByRole("button", { name });

    button.focus();
    await user.keyboard("{Enter}");

    expect(shownPage()).toBe(to);
    // A browser moves the focus to the page if the focused button gets `disabled`. jsdom does not.
    expect(button.getAttribute("disabled")).toBeNull();
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(button);
  });

  it.each(CASES)(
    "changes no page at another press of $name",
    async ({ name, from, to }) => {
      const { user, shownPage } = renderPage(from);
      const button = screen.getByRole("button", { name });
      await user.click(button);

      await user.click(button);
      button.focus();
      await user.keyboard("{Enter}");
      await user.keyboard(" ");

      expect(shownPage()).toBe(to);
    },
  );
});
