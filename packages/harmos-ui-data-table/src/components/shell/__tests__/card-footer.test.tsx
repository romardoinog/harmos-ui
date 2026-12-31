import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type DataSource,
  type GetRowsResponse,
} from "../../../features/data-source/types";
import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Order {
  id: number;
  customer: string;
  total: number;
}

const TWENTY_ORDERS: ReadonlyArray<Order> = Array.from(
  { length: 20 },
  (_, index) => ({
    id: index + 1,
    customer: `Order ${index + 1}`,
    total: (index + 1) * 10,
  }),
);

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
];

function setViewportWidth(width: number) {
  const viewport = screen.getByRole("grid").parentElement;
  if (viewport == null) throw new Error("no viewport");
  Object.defineProperty(viewport, "clientWidth", {
    configurable: true,
    get: () => width,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function getFooter() {
  const footer = document.querySelector<HTMLElement>("[data-table-footer]");
  if (footer == null) throw new Error("no footer");
  return footer;
}

function isDisabled(button: HTMLElement) {
  return (
    button.hasAttribute("disabled") ||
    button.getAttribute("aria-disabled") === "true"
  );
}

function createSource() {
  const answers: Array<{
    resolve: (response: GetRowsResponse<Order>) => void;
    reject: (error: Error) => void;
  }> = [];
  const getRows = vi.fn<DataSource<Order>["getRows"]>(
    () =>
      new Promise((resolve, reject) => {
        answers.push({ resolve, reject });
      }),
  );
  const answer = (index: number) => {
    const found = answers[index];
    if (found == null) throw new Error(`no request ${index}`);
    return found;
  };
  return { dataSource: { getRows }, getRows, answer };
}

function renderOrders(props: Partial<DataTableProps<Order>> = {}) {
  const apiRef = createRef<DataTableApi<Order>>();
  render(
    <DataTable<Order>
      label="Orders"
      rows={TWENTY_ORDERS}
      columns={COLUMNS}
      layout="cards"
      pageSizeOptions={[5, 10, 25]}
      initialState={{
        pagination: { paginationModel: { page: 0, pageSize: 5 } },
      }}
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user: userEvent.setup() };
}

afterEach(cleanup);

describe("card footer selected count", () => {
  it("omits the selected count without a selection and renders '2 rows selected' in the start block with two selected", async () => {
    const { api } = renderOrders({ checkboxSelection: true });

    const footer = getFooter();
    expect(within(footer).queryByText(/selected/i)).toBeNull();

    act(() => {
      api().selectRow(1, true);
      api().selectRow(2, true);
    });

    const content = footer.firstElementChild;
    const startBlock = content?.firstElementChild;
    if (!(startBlock instanceof HTMLElement)) {
      throw new Error("no start block");
    }
    expect(within(startBlock).getByText("1–5 of 20")).toBeDefined();
    expect(within(startBlock).getByText("2 rows selected")).toBeDefined();
  });
});

describe("narrow footer page-size menu", () => {
  it("replaces the select with a menu on '1–5 of 20' at 320 px and updates to '1–10 of 20' when choosing 10", async () => {
    const { user } = renderOrders();
    setViewportWidth(320);

    const footer = getFooter();
    expect(
      within(footer).queryByRole("combobox", {
        name: SHELL_LABELS.rowsPerPage,
      }),
    ).toBeNull();

    const rangeButton = within(footer).getByRole("button", {
      name: /1–5 of 20/,
    });
    await user.click(rangeButton);

    const options = await screen.findAllByRole("menuitemcheckbox");
    expect(options.map((item) => item.textContent)).toEqual(["5", "10", "25"]);

    await user.click(screen.getByRole("menuitemcheckbox", { name: "10" }));

    expect(
      within(footer).getByRole("button", { name: /1–10 of 20/ }),
    ).toBeDefined();
  });

  it("shows an icon button for the page-size menu at 320 px when hideFooterRowCount is set", async () => {
    const { user } = renderOrders({ hideFooterRowCount: true });
    setViewportWidth(320);

    const footer = getFooter();
    const trigger = within(footer).getByRole("button", {
      name: SHELL_LABELS.rowsPerPage,
    });
    await user.click(trigger);

    expect(
      await screen.findByRole("menuitemcheckbox", { name: "10" }),
    ).toBeDefined();
  });

  it("omits the page-size menu when autoPageSize is enabled", () => {
    renderOrders({ autoPageSize: true });
    setViewportWidth(320);

    const footer = getFooter();
    expect(
      within(footer).queryByRole("button", { name: /Rows per page/ }),
    ).toBeNull();
    expect(
      within(footer).queryByRole("combobox", {
        name: SHELL_LABELS.rowsPerPage,
      }),
    ).toBeNull();
  });

  it("disables Next while loading with rowCount={-1} and keeps the range text", async () => {
    const user = userEvent.setup();
    const { dataSource, getRows, answer } = createSource();
    render(
      <DataTable<Order>
        label="Orders"
        columns={COLUMNS}
        dataSource={dataSource}
        layout="cards"
        rowCount={-1}
        pageSizeOptions={[5, 10]}
        initialState={{
          pagination: { paginationModel: { page: 0, pageSize: 5 } },
        }}
      />,
    );

    const nextButton = screen.getByRole("button", {
      name: SHELL_LABELS.nextPage,
    });
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    expect(isDisabled(nextButton)).toBe(true);

    await act(async () => {
      answer(0).resolve({ rows: TWENTY_ORDERS.slice(0, 5), rowCount: -1 });
    });

    expect(screen.getByText("1–5 of more than 5")).toBeDefined();
    expect(isDisabled(nextButton)).toBe(false);

    await user.click(nextButton);
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));
    expect(isDisabled(nextButton)).toBe(true);
  });

  it("applies whitespace-nowrap to the estimated range '1–5 of around 20'", () => {
    renderOrders({
      rows: TWENTY_ORDERS.slice(0, 5),
      paginationMode: "server",
      rowCount: -1,
      estimatedRowCount: 20,
    });

    const range = screen.getByText("1–5 of around 20");
    expect(range.classList.contains("whitespace-nowrap")).toBe(true);
  });
});

describe("scrollToPageStart on page change", () => {
  function mockScrollEnvironment(options: {
    rootTop: number;
    clientHeight: number;
    scrollHeight: number;
  }) {
    const root = document.querySelector<HTMLElement>("[data-table-root]");
    const viewport = screen.getByRole("grid").parentElement;
    if (root == null || viewport == null) {
      throw new Error("no root or viewport");
    }
    const scrollIntoView = vi.fn();
    root.scrollIntoView = scrollIntoView;
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue({
      top: options.rootTop,
      bottom: options.rootTop + options.clientHeight,
      left: 0,
      right: 320,
      width: 320,
      height: options.clientHeight,
      x: 0,
      y: options.rootTop,
      toJSON: () => {},
    });
    Object.defineProperty(viewport, "clientHeight", {
      configurable: true,
      get: () => options.clientHeight,
    });
    Object.defineProperty(viewport, "scrollHeight", {
      configurable: true,
      get: () => options.scrollHeight,
    });
    return { root, viewport, scrollIntoView };
  }

  it("calls scrollIntoView once on the root when Next is pressed with root top at -300 and keeps focus on Next", async () => {
    const { user } = renderOrders();
    const { scrollIntoView } = mockScrollEnvironment({
      rootTop: -300,
      clientHeight: 600,
      scrollHeight: 600,
    });

    const nextButton = screen.getByRole("button", {
      name: SHELL_LABELS.nextPage,
    });
    await user.click(nextButton);

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    expect(document.activeElement).toBe(nextButton);
  });

  it("does not call scrollIntoView when Next is pressed with root top at 100", async () => {
    const { user } = renderOrders();
    const { scrollIntoView } = mockScrollEnvironment({
      rootTop: 100,
      clientHeight: 600,
      scrollHeight: 600,
    });

    const nextButton = screen.getByRole("button", {
      name: SHELL_LABELS.nextPage,
    });
    await user.click(nextButton);

    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(nextButton);
  });

  it("resets scrollTop to 0 without calling scrollIntoView when height is 400", async () => {
    const { user } = renderOrders({ height: 400 });
    const { viewport, scrollIntoView } = mockScrollEnvironment({
      rootTop: -300,
      clientHeight: 400,
      scrollHeight: 1200,
    });
    viewport.scrollTop = 250;

    const nextButton = screen.getByRole("button", {
      name: SHELL_LABELS.nextPage,
    });
    await user.click(nextButton);

    expect(viewport.scrollTop).toBe(0);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(nextButton);
  });

  it("does not scroll when api.setPage(1) is called programmatically", () => {
    const { api } = renderOrders();
    const { scrollIntoView } = mockScrollEnvironment({
      rootTop: -300,
      clientHeight: 600,
      scrollHeight: 600,
    });

    act(() => api().setPage(1));
    expect(scrollIntoView).not.toHaveBeenCalled();

    cleanup();

    const withHeight = renderOrders({ height: 400 });
    const inner = mockScrollEnvironment({
      rootTop: -300,
      clientHeight: 400,
      scrollHeight: 1200,
    });
    inner.viewport.scrollTop = 250;

    act(() => withHeight.api().setPage(1));
    expect(inner.viewport.scrollTop).toBe(250);
    expect(inner.scrollIntoView).not.toHaveBeenCalled();
  });
});
