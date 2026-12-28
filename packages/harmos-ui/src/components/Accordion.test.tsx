import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Accordion, { AccordionItem, type AccordionProps } from "./Accordion";

afterEach(cleanup);

/** Three sections. The last one is disabled. */
function Questions(props: Omit<AccordionProps, "children">) {
  return (
    <Accordion {...props}>
      <AccordionItem value="shipping" summary="Shipping">
        Two days
      </AccordionItem>
      <AccordionItem value="returns" summary="Returns">
        Thirty days
      </AccordionItem>
      <AccordionItem value="repairs" summary="Repairs" disabled>
        One year
      </AccordionItem>
    </Accordion>
  );
}

const title = (name: string) => screen.getByRole("button", { name });

const TITLES = ["Shipping", "Returns", "Repairs"];

const openTitles = () =>
  TITLES.filter((name) => title(name).getAttribute("aria-expanded") === "true");

const expectGone = (text: string) =>
  waitFor(() => expect(screen.queryByText(text)).toBeNull());

describe("Accordion", () => {
  it("starts with every section closed", () => {
    render(<Questions />);

    expect(openTitles()).toEqual([]);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("shows the content in a region with the name of its title", async () => {
    render(<Questions />);

    await userEvent.setup().click(title("Shipping"));

    const region = await screen.findByRole("region", { name: "Shipping" });
    expect(region.textContent).toBe("Two days");
  });

  it("closes the open section when another one opens", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questions onChange={onChange} />);

    await user.click(title("Shipping"));
    await user.click(title("Returns"));

    expect(openTitles()).toEqual(["Returns"]);
    expect(await screen.findByText("Thirty days")).toBeDefined();
    await expectGone("Two days");
    expect(onChange.mock.calls).toEqual([[["shipping"]], [["returns"]]]);
  });

  it("closes the open section on a second press", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questions onChange={onChange} />);

    await user.click(title("Shipping"));
    await user.click(title("Shipping"));

    expect(openTitles()).toEqual([]);
    await expectGone("Two days");
    expect(onChange.mock.calls).toEqual([[["shipping"]], [[]]]);
  });

  it("keeps several sections open with multiple", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questions multiple onChange={onChange} />);

    await user.click(title("Shipping"));
    await user.click(title("Returns"));

    expect(openTitles()).toEqual(["Shipping", "Returns"]);

    await user.click(title("Shipping"));

    expect(openTitles()).toEqual(["Returns"]);
    expect(onChange.mock.calls).toEqual([
      [["shipping"]],
      [["shipping", "returns"]],
      [["returns"]],
    ]);
  });

  it("opens the sections of defaultValue without a call of onChange", () => {
    const onChange = vi.fn();
    render(<Questions defaultValue={["returns"]} onChange={onChange} />);

    expect(openTitles()).toEqual(["Returns"]);
    expect(screen.getByText("Thirty days")).toBeDefined();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps the sections of value until the app changes them", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Questions value={["shipping"]} onChange={onChange} />,
    );

    await userEvent.setup().click(title("Returns"));

    expect(onChange.mock.calls).toEqual([[["returns"]]]);
    expect(openTitles()).toEqual(["Shipping"]);

    rerender(<Questions value={["returns"]} onChange={onChange} />);

    expect(openTitles()).toEqual(["Returns"]);
  });

  it("does not open a disabled section", async () => {
    const onChange = vi.fn();
    render(<Questions onChange={onChange} />);

    await userEvent.setup().click(title("Repairs"));

    expect(openTitles()).toEqual([]);
    expect(screen.queryByText("One year")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
