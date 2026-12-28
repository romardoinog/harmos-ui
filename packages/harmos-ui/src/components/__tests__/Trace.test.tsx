import { type ReactNode } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Trace, { TraceItem } from "../Trace";

afterEach(cleanup);

/** The label of a status, as text or as the name of an element, that a screen reader gets. */
const readerLabel = (label: string) => {
  const found = screen.queryByText(label) ?? screen.queryByLabelText(label);
  return found?.closest('[aria-hidden="true"]') == null ? found : null;
};

/** The details can be out of the page or in it and hidden. */
const isShown = (text: string) => {
  const element = screen.queryByText(text);
  return (
    element !== null &&
    element.closest('[hidden], [inert], [aria-hidden="true"]') === null
  );
};

const title = (name: string) =>
  screen.getByRole("button", { name: new RegExp(name) });

const expanded = (name: string) => title(name).getAttribute("aria-expanded");

const trace = (children: ReactNode) => <Trace>{children}</Trace>;

const change = () => vi.fn((_event: Event, _open: boolean) => {});

const changes = (onChange: ReturnType<typeof change>) =>
  onChange.mock.calls.map(([, open]) => open);

describe("Trace", () => {
  it("is an ordered list with one item for each step", () => {
    render(
      trace(
        <>
          <TraceItem title="Fetch" description="12 rows" />
          <TraceItem title="Build" icon={<span>icon</span>} />
        </>,
      ),
    );

    expect(screen.getByRole("list").tagName).toBe("OL");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("12 rows")).toBeDefined();
    expect(screen.getByText("icon")).toBeDefined();
  });

  it("is an explicit list", () => {
    render(<Trace />);

    expect(screen.getByRole("list").getAttribute("role")).toBe("list");
  });

  it("takes the role of the app", () => {
    render(<Trace role="log" />);

    expect(screen.getByRole("log").tagName).toBe("OL");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it.each([
    { status: undefined, label: "Done" },
    { status: "done", label: "Done" },
    { status: "running", label: "Running" },
    { status: "error", label: "Error" },
    { status: "pending", label: "Pending" },
  ] as const)(
    "tells a screen reader $label for the status $status",
    ({ status, label }) => {
      render(trace(<TraceItem title="Build" status={status} />));

      expect(readerLabel(label)).not.toBeNull();
    },
  );

  it("keeps the status label with an own icon", () => {
    render(
      trace(
        <TraceItem title="Build" status="error" icon={<span>icon</span>} />,
      ),
    );

    expect(readerLabel("Error")).not.toBeNull();
  });

  it("takes some status labels and keeps the other defaults", () => {
    const labels = { running: "Läuft" };
    render(
      trace(
        <>
          <TraceItem title="Fetch" statusLabels={labels} />
          <TraceItem title="Build" status="running" statusLabels={labels} />
        </>,
      ),
    );

    expect(readerLabel("Done")).not.toBeNull();
    expect(readerLabel("Läuft")).not.toBeNull();
    expect(readerLabel("Running")).toBeNull();
  });

  it("changes the label with the status", () => {
    const { rerender } = render(
      trace(<TraceItem title="Build" status="running" />),
    );

    rerender(trace(<TraceItem title="Build" status="done" />));

    expect(readerLabel("Done")).not.toBeNull();
    expect(readerLabel("Running")).toBeNull();
  });

  it.each([
    { details: "no children", children: undefined },
    { details: "children that are false", children: false },
  ])("has no button with $details", ({ children }) => {
    render(trace(<TraceItem title="Build">{children}</TraceItem>));

    expect(screen.getByText("Build")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("opens and closes its details, and reports each change", async () => {
    const onChange = change();
    const user = userEvent.setup();
    render(
      trace(
        <TraceItem title="Build" onChange={onChange}>
          Log of the build
        </TraceItem>,
      ),
    );
    expect(expanded("Build")).toBe("false");
    expect(isShown("Log of the build")).toBe(false);

    await user.click(title("Build"));
    expect(expanded("Build")).toBe("true");
    expect(isShown("Log of the build")).toBe(true);

    await user.click(title("Build"));
    expect(expanded("Build")).toBe("false");
    await waitFor(() => expect(isShown("Log of the build")).toBe(false));

    expect(changes(onChange)).toEqual([true, false]);
    expect(onChange.mock.calls[0]?.[0]).toBeInstanceOf(Event);
  });

  it("opens with the keyboard", async () => {
    const user = userEvent.setup();
    render(trace(<TraceItem title="Build">Log of the build</TraceItem>));

    await user.tab();
    await user.keyboard("{Enter}");

    expect(expanded("Build")).toBe("true");
    expect(isShown("Log of the build")).toBe(true);
  });

  it("starts open with defaultOpen and can close", async () => {
    render(
      trace(
        <TraceItem title="Build" defaultOpen>
          Log of the build
        </TraceItem>,
      ),
    );
    expect(isShown("Log of the build")).toBe(true);

    await userEvent.setup().click(title("Build"));

    expect(expanded("Build")).toBe("false");
    await waitFor(() => expect(isShown("Log of the build")).toBe(false));
  });

  it.each([
    { from: "closed", open: false, asked: true },
    { from: "open", open: true, asked: false },
  ])(
    "stays $from while the app holds it, and asks for the change",
    async ({ open, asked }) => {
      const onChange = change();
      render(
        trace(
          <TraceItem title="Build" open={open} onChange={onChange}>
            Log of the build
          </TraceItem>,
        ),
      );

      await userEvent.setup().click(title("Build"));

      expect(changes(onChange)).toEqual([asked]);
      expect(expanded("Build")).toBe(String(open));
      expect(isShown("Log of the build")).toBe(open);
    },
  );

  it("follows the open prop without a report", async () => {
    const onChange = change();
    const step = (open: boolean) =>
      trace(
        <TraceItem title="Build" open={open} onChange={onChange}>
          Log of the build
        </TraceItem>,
      );
    const { rerender } = render(step(false));

    rerender(step(true));
    expect(expanded("Build")).toBe("true");
    expect(isShown("Log of the build")).toBe(true);

    rerender(step(false));
    await waitFor(() => expect(isShown("Log of the build")).toBe(false));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("opens one step without the others", async () => {
    render(
      trace(
        <>
          <TraceItem title="Fetch">Log of the fetch</TraceItem>
          <TraceItem title="Build">Log of the build</TraceItem>
        </>,
      ),
    );

    await userEvent.setup().click(title("Build"));

    expect(isShown("Log of the build")).toBe(true);
    expect(isShown("Log of the fetch")).toBe(false);
    expect(expanded("Fetch")).toBe("false");
  });
});
