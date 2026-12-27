import { Component, type ComponentType, type ReactNode, Suspense } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import lazyPart from "../lazy-part";

interface PartProps {
  name: string;
}

interface BoundaryState {
  hasError: boolean;
}

/** Stands for the app around the table: it catches what a part throws. */
class Boundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return <p>The app caught an error</p>;
    return this.props.children;
  }
}

const Part = ({ name }: PartProps) => <p>Part of {name}</p>;
const Missing = ({ name }: PartProps) => <p>No part of {name}</p>;

const failWith = (error: Error) => async () => {
  throw error;
};

async function renderPart(LazyPart: ComponentType<PartProps>) {
  let container: HTMLElement | null = null;
  await act(async () => {
    ({ container } = render(
      <Boundary>
        <Suspense fallback={<p>Waiting</p>}>
          <LazyPart name="Items" />
        </Suspense>
      </Boundary>,
    ));
  });
  return () => container?.textContent ?? null;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("lazyPart", () => {
  it("shows the part that loads", async () => {
    const LazyPart = lazyPart<PartProps>(async () => ({ default: Part }));

    await renderPart(LazyPart);

    expect(await screen.findByText("Part of Items")).toBeDefined();
  });

  it("shows `Missing` for a part that does not load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const LazyPart = lazyPart<PartProps>(
      failWith(new Error("No network.")),
      Missing,
    );

    await renderPart(LazyPart);

    expect(await screen.findByText("No part of Items")).toBeDefined();
    expect(screen.queryByText("The app caught an error")).toBeNull();
  });

  it("shows nothing for a part that does not load and has no `Missing`", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const LazyPart = lazyPart<PartProps>(failWith(new Error("No network.")));

    const readText = await renderPart(LazyPart);

    await vi.waitFor(() => expect(readText()).toBe(""));
  });

  it("writes the error of a failed load to the console", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = new Error("No network.");
    const LazyPart = lazyPart<PartProps>(failWith(error));

    await renderPart(LazyPart);

    await vi.waitFor(() => expect(log).toHaveBeenCalledWith(error));
  });
});
