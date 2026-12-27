import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";

afterEach(cleanup);

describe("card cell label width limit with long unbroken labels", () => {
  it("limits card cellLabel width to three fifths with wrap-anywhere while keeping values visible", () => {
    render(
      <DataTable
        label="Accounts"
        layout="cards"
        rows={[
          {
            id: 1,
            account: "42",
            status: "Active",
          },
        ]}
        columns={[
          {
            field: "account",
            headerName: "CustomerAccountIdentificationNumber",
          },
          { field: "status", headerName: "Status" },
        ]}
      />,
    );

    const [accountCell] = screen.getAllByRole("gridcell");
    expect(accountCell).toBeDefined();
    if (accountCell === undefined) return;

    const longLabel = within(accountCell).getByText(
      "CustomerAccountIdentificationNumber",
    );
    expect(longLabel.classList.contains("max-w-3/5")).toBe(true);
    expect(longLabel.classList.contains("wrap-anywhere")).toBe(true);
    expect(within(accountCell).getByText("42")).toBeDefined();
    expect(screen.getByText("Active")).toBeDefined();
  });
});
