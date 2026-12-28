import { useState } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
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

/** Draws tabs whose `value` the app keeps at `orders`, and returns the names that it receives. */
const renderKeptTabs = () => {
  const names: Array<string> = [];
  render(
    <Tabs
      value="orders"
      tabs={TWO_TABS}
      onChange={(_event, name) => names.push(name)}
    />,
  );
  return { user: userEvent.setup(), names };
};

const getInvoices = () => screen.getByRole("tab", { name: "Invoices" });

/** An app that sets `value` as soon as it receives a name. */
function FollowingTabs({ onChange }: { onChange: (name: string) => void }) {
  const [value, setValue] = useState("orders");
  return (
    <Tabs
      value={value}
      tabs={TWO_TABS}
      onChange={(_event, name) => {
        onChange(name);
        setValue(name);
      }}
    />
  );
}

describe("Tabs with a value that the app controls", () => {
  it("calls onChange once for one press if the app keeps the value", async () => {
    const { user, names } = renderKeptTabs();

    await user.click(getInvoices());

    expect(names).toEqual(["invoices"]);
  });

  it("calls onChange once more for a second press on the same tab", async () => {
    const { user, names } = renderKeptTabs();

    await user.click(getInvoices());
    await user.click(getInvoices());

    expect(names).toEqual(["invoices", "invoices"]);
  });

  it.each([
    {
      next: "a press",
      choose: (user: UserEvent) => user.click(getInvoices()),
    },
    {
      next: "Enter",
      choose: (user: UserEvent) => user.keyboard("{Enter}"),
    },
  ])(
    "calls onChange once more for $next on a tab that an arrow key focused",
    async ({ choose }) => {
      const { user, names } = renderKeptTabs();
      await user.tab();
      await user.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(getInvoices());
      expect(names).toEqual(["invoices"]);

      await choose(user);

      expect(names).toEqual(["invoices", "invoices"]);
    },
  );

  it("calls onChange once more for a click of a screen reader after a press that ended elsewhere", async () => {
    const { user, names } = renderKeptTabs();
    await user.pointer([
      { keys: "[MouseLeft>]", target: getInvoices() },
      { target: document.body },
      { keys: "[/MouseLeft]" },
    ]);
    expect(names).toEqual(["invoices"]);

    // A screen reader clicks without a pointer, so the click has a `detail` of 0.
    fireEvent.click(getInvoices());

    expect(names).toEqual(["invoices", "invoices"]);
  });

  it("calls onChange once for one press if the app sets the value at once", async () => {
    const onChange = vi.fn();
    render(<FollowingTabs onChange={onChange} />);

    await userEvent.setup().click(getInvoices());

    expect(onChange.mock.calls).toEqual([["invoices"]]);
    expect(isSelected("Invoices")).toBe("true");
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

    expect(onChange.mock.calls.map(([, name]) => name)).toEqual(["invoices"]);
    expect(isSelected("Orders")).toBe("true");
    expect(screen.getByText("All orders")).toBeDefined();

    rerender(view("invoices"));

    expect(await screen.findByText("All invoices")).toBeDefined();
    await waitFor(() => expect(screen.queryByText("All orders")).toBeNull());
  });
});
