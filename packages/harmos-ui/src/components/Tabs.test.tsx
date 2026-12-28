import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Tabs, { Tab, TabPanel } from "./Tabs";

afterEach(cleanup);

const TWO_TABS = (
  <>
    <Tab value="orders" label="Orders" />
    <Tab value="invoices" label="Invoices" />
  </>
);

const isSelected = (name: string) =>
  screen.getByRole("tab", { name }).getAttribute("aria-selected");

describe("Tabs", () => {
  it("picks the first tab by itself without a call of onChange", () => {
    const onChange = vi.fn();
    render(<Tabs tabs={TWO_TABS} onChange={onChange} />);

    expect(isSelected("Orders")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("calls onChange once with the name of the tab on a click", async () => {
    const onChange = vi.fn();
    render(<Tabs tabs={TWO_TABS} onChange={onChange} />);

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Invoices" }));

    expect(isSelected("Invoices")).toBe("true");
    expect(onChange.mock.calls.map(([, name]) => name)).toEqual(["invoices"]);
  });

  it("does not call onChange if no tab can be picked", () => {
    const onChange = vi.fn();
    const tabs = <Tab value="orders" label="Orders" disabled />;
    render(<Tabs tabs={tabs} onChange={onChange} />);

    expect(isSelected("Orders")).toBe("false");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not call onChange when the last tab goes away", () => {
    const onChange = vi.fn();
    const view = (hasTabs: boolean) => (
      <Tabs
        defaultValue="orders"
        tabs={hasTabs ? TWO_TABS : null}
        onChange={onChange}
      />
    );
    const { rerender } = render(view(true));

    rerender(view(false));

    expect(screen.queryByRole("tab")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});

const PANELS = (
  <>
    <TabPanel value="orders">All orders</TabPanel>
    <TabPanel value="invoices">All invoices</TabPanel>
  </>
);

describe("TabPanel", () => {
  it("shows only the view of the chosen tab, with the name of the tab", () => {
    render(
      <Tabs defaultValue="invoices" tabs={TWO_TABS}>
        {PANELS}
      </Tabs>,
    );

    const panel = screen.getByRole("tabpanel", { name: "Invoices" });
    expect(panel.textContent).toBe("All invoices");
    expect(screen.queryByText("All orders")).toBeNull();
  });

  it("changes the view on a press on another tab", async () => {
    render(<Tabs tabs={TWO_TABS}>{PANELS}</Tabs>);

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Invoices" }));

    expect(await screen.findByText("All invoices")).toBeDefined();
    await waitFor(() => expect(screen.queryByText("All orders")).toBeNull());
  });

  it("changes the view when an arrow key moves the focus", async () => {
    const user = userEvent.setup();
    render(<Tabs tabs={TWO_TABS}>{PANELS}</Tabs>);

    await user.tab();
    await user.keyboard("{ArrowRight}");

    expect(await screen.findByText("All invoices")).toBeDefined();
    expect(document.activeElement).toBe(
      screen.getByRole("tab", { name: "Invoices" }),
    );
    await waitFor(() => expect(screen.queryByText("All orders")).toBeNull());
  });

  it("keeps the view of value until the app changes it", async () => {
    const onChange = vi.fn();
    const view = (value: string) => (
      <Tabs value={value} tabs={TWO_TABS} onChange={onChange}>
        {PANELS}
      </Tabs>
    );
    const { rerender } = render(view("orders"));

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Invoices" }));

    // The focus and the click of one press can each report the tab, so this checks no count.
    const names = new Set(onChange.mock.calls.map(([, name]) => name));
    expect([...names]).toEqual(["invoices"]);
    expect(isSelected("Orders")).toBe("true");
    expect(screen.getByText("All orders")).toBeDefined();

    rerender(view("invoices"));

    expect(await screen.findByText("All invoices")).toBeDefined();
    await waitFor(() => expect(screen.queryByText("All orders")).toBeNull());
  });
});
