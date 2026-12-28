import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Tabs, { Tab } from "../Tabs";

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
