// @vitest-environment happy-dom
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import { act, cleanup, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import ComponentCard from "../components/molecules/ComponentCard";
import ExampleCard from "../components/organisms/ExampleCard";
import { loadExample } from "../utils/loadExample";
import { renderInRouter } from "./renderInRouter";

/** happy-dom never reports an element as in view, so a test reports it. */
class IntersectionObserverStub {
  static readonly active = new Set<IntersectionObserverStub>();
  private readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
  }

  observe() {
    IntersectionObserverStub.active.add(this);
  }

  unobserve() {}

  disconnect() {
    IntersectionObserverStub.active.delete(this);
  }

  report(isIntersecting: boolean) {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

// The examples load before the tests, so no test waits for the files of an example.
beforeAll(async () => {
  await Promise.all([
    loadExample("button", "Variants"),
    loadExample("checkbox", "SelectAll"),
  ]);
});

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
});

afterEach(() => {
  cleanup();
  IntersectionObserverStub.active.clear();
  vi.unstubAllGlobals();
});

const reportInView = async () => {
  await act(async () => {
    for (const observer of [...IntersectionObserverStub.active]) {
      observer.report(true);
    }
  });
};

const renderExampleCard = (folder: string, file: string) => {
  render(
    <SnackbarProvider>
      <ExampleCard
        folder={folder}
        example={{ file, title: file, text: "What it shows." }}
        kind="component"
        height={null}
      />
    </SnackbarProvider>,
  );
};

// The set of opened examples lasts as long as the file, so each test opens another example.
describe("an example that was opened on one page", () => {
  it("shows at once on its component page after the overview card opened it", async () => {
    await renderInRouter(
      <ComponentCard
        card={{
          slug: "button",
          title: "Button",
          group: "Inputs",
          summary: "A button starts an action.",
          example: "Variants",
        }}
      />,
    );
    await reportInView();
    await screen.findByRole("button", { name: "Contained", hidden: true });
    cleanup();

    renderExampleCard("button", "Variants");

    expect(
      await screen.findByRole("button", { name: "Show code" }),
    ).toBeDefined();
  });

  it("shows at once on the overview card after its component page opened it", async () => {
    renderExampleCard("checkbox", "SelectAll");
    await reportInView();
    await screen.findByRole("button", { name: "Show code" });
    cleanup();

    await renderInRouter(
      <ComponentCard
        card={{
          slug: "checkbox",
          title: "Checkbox",
          group: "Inputs",
          summary: "A checkbox turns one option on or off.",
          example: "SelectAll",
        }}
      />,
    );

    expect(
      await screen.findByRole("checkbox", { name: "All tasks", hidden: true }),
    ).toBeDefined();
  });
});
