import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import NativeSelect from "./NativeSelect";

afterEach(cleanup);

const OPTIONS = [
  { value: "ph", label: "Philippines" },
  { value: "jp", label: "Japan" },
  { value: "xx", label: "Closed", disabled: true },
];

const select = () => screen.getByRole<HTMLSelectElement>("combobox");
const texts = () =>
  screen.getAllByRole<HTMLOptionElement>("option").map((o) => o.textContent);

describe("NativeSelect", () => {
  it.each([
    {
      by: "label",
      element: <NativeSelect label="Country" options={OPTIONS} />,
    },
    {
      by: "aria-label",
      element: <NativeSelect aria-label="Country" options={OPTIONS} />,
    },
  ])("is a select of the browser named by $by", ({ element }) => {
    render(element);

    expect(screen.getByRole("combobox", { name: "Country" })).toBeDefined();
    expect(select().tagName).toBe("SELECT");
  });

  it("lists the options in order and starts with the first one", () => {
    render(<NativeSelect options={OPTIONS} />);

    expect(texts()).toEqual(["Philippines", "Japan", "Closed"]);
    expect(select().value).toBe("ph");
  });

  it("starts empty with a placeholder as first option", () => {
    render(<NativeSelect options={OPTIONS} placeholder="Choose one" />);

    expect(texts()).toEqual(["Choose one", "Philippines", "Japan", "Closed"]);
    expect(screen.getAllByRole<HTMLOptionElement>("option")[0]?.value).toBe("");
    expect(select().value).toBe("");
  });

  it("starts from defaultValue even with a placeholder", () => {
    render(
      <NativeSelect options={OPTIONS} placeholder="Choose" defaultValue="jp" />,
    );

    expect(select().value).toBe("jp");
  });

  it("changes by itself and gives the event and the value", async () => {
    const onChange = vi.fn();
    render(<NativeSelect options={OPTIONS} onChange={onChange} />);

    await userEvent.setup().selectOptions(select(), "jp");

    expect(select().value).toBe("jp");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(expect.anything(), "jp");
    expect(onChange.mock.lastCall?.[0]?.target).toBe(select());
  });

  it("shows the value of the app until the app changes it", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <NativeSelect options={OPTIONS} value="ph" onChange={onChange} />,
    );

    await userEvent.setup().selectOptions(select(), "jp");

    expect(onChange).toHaveBeenCalledWith(expect.anything(), "jp");
    expect(select().value).toBe("ph");

    rerender(<NativeSelect options={OPTIONS} value="jp" onChange={onChange} />);
    expect(select().value).toBe("jp");
  });

  it("shows the placeholder for an empty value of the app", () => {
    render(<NativeSelect options={OPTIONS} placeholder="Choose" value="" />);

    expect(select().selectedOptions[0]?.textContent).toBe("Choose");
  });

  it("does not choose a disabled option", async () => {
    const onChange = vi.fn();
    render(<NativeSelect options={OPTIONS} onChange={onChange} />);

    await userEvent.setup().selectOptions(select(), "xx");

    expect(select().value).toBe("ph");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("cannot be changed when disabled", async () => {
    const onChange = vi.fn();
    render(<NativeSelect options={OPTIONS} disabled onChange={onChange} />);

    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .selectOptions(select(), "jp");

    expect(select().disabled).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("is required and keeps the star out of its name", () => {
    render(<NativeSelect label="Country" required options={OPTIONS} />);

    expect(select().required).toBe(true);
    expect(screen.getByRole("combobox", { name: "Country" })).toBeDefined();
  });

  it("is described by the help text", () => {
    render(
      <NativeSelect options={OPTIONS} helperText="Where you live." error />,
    );

    expect(
      screen.getByRole("combobox", { description: "Where you live." }),
    ).toBeDefined();
    expect(select().getAttribute("aria-invalid")).toBe("true");
  });

  it("sends the value under its name", async () => {
    render(
      <form aria-label="Address">
        <NativeSelect name="country" options={OPTIONS} />
      </form>,
    );

    await userEvent.setup().selectOptions(select(), "jp");

    const form = screen.getByRole<HTMLFormElement>("form");
    expect(new FormData(form).get("country")).toBe("jp");
  });

  it("uses ps-3.5, pe-10, icon end-3.5, and box px-0 for medium size", () => {
    render(<NativeSelect label="Country" options={OPTIONS} size="medium" />);
    const control = select();
    const box = control.parentElement;
    const icon = box?.querySelector("span");
    if (box == null || icon == null) {
      throw new Error("The select has no box or icon");
    }

    expect([...control.classList]).toContain("ps-3.5");
    expect([...control.classList]).toContain("pe-10");
    expect([...control.classList]).not.toContain("ps-4");
    expect([...control.classList]).not.toContain("pe-10.5");
    expect([...icon.classList]).toContain("end-3.5");
    expect([...icon.classList]).not.toContain("end-4");
    expect([...box.classList]).toContain("px-0");
  });
});

describe("NativeSelect field props", () => {
  it("gives its id to the select", () => {
    render(<NativeSelect id="country" options={OPTIONS} />);

    expect(select().id).toBe("country");
  });

  it("gives its ref to the select", () => {
    const ref = createRef<HTMLSelectElement>();
    render(<NativeSelect ref={ref} options={OPTIONS} />);

    expect(ref.current).toBe(select());
  });

  it("runs onBlur once when the focus leaves the select", async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(
      <>
        <NativeSelect options={OPTIONS} onBlur={onBlur} />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(select());
    expect(onBlur).not.toHaveBeenCalled();

    await user.tab();

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Next" }),
    );
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("is described by the help text and by aria-describedby", () => {
    render(
      <>
        <NativeSelect
          options={OPTIONS}
          helperText="Help"
          aria-describedby="extra"
        />
        <p id="extra">More</p>
      </>,
    );
    const described = (description: RegExp) =>
      screen.queryByRole("combobox", { description });

    expect(described(/Help/)).not.toBeNull();
    expect(described(/More/)).not.toBeNull();
  });
});
