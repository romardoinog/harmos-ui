import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Attachment from "../Attachment";

afterEach(cleanup);

const card = () => screen.getByRole("button", { name: /report\.pdf/ });

const button = (name: string) => screen.getByRole("button", { name });

const isInsideAControl = (element: HTMLElement) =>
  element.parentElement?.closest("button, a, [role=button], [role=link]") !=
  null;

describe("Attachment", () => {
  it("shows the title and the description, and is not pressable by itself", () => {
    render(<Attachment title="report.pdf" description="2 MB" />);

    expect(screen.getByText("report.pdf")).toBeDefined();
    expect(screen.getByText("2 MB")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows the image with its alt text", () => {
    render(
      <Attachment title="beach.png" image="/beach.png" imageAlt="A beach" />,
    );

    const image = screen.getByRole("img", { name: "A beach" });

    expect(image.getAttribute("src")).toBe("/beach.png");
  });

  it("presses the card with the pointer and with the keyboard", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Attachment title="report.pdf" onClick={onClick} />);

    await user.click(card());
    card().focus();
    await user.keyboard("{Enter}");

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("is a link with href", () => {
    render(<Attachment title="report.pdf" href="/files/report.pdf" />);

    const link = screen.getByRole("link", { name: /report\.pdf/ });

    expect(link.getAttribute("href")).toBe("/files/report.pdf");
  });

  it("keeps the actions of a pressable card apart from the card", async () => {
    const onClick = vi.fn();
    const onDownload = vi.fn();
    render(
      <Attachment
        title="report.pdf"
        onClick={onClick}
        actions={
          <button type="button" onClick={onDownload}>
            Download
          </button>
        }
      />,
    );

    await userEvent.setup().click(button("Download"));

    expect(onDownload).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
    expect(isInsideAControl(button("Download"))).toBe(false);
  });

  it("keeps the actions of a link card outside the link", () => {
    render(
      <Attachment
        title="report.pdf"
        href="/files/report.pdf"
        actions={<button type="button">Download</button>}
        onRemove={() => {}}
      />,
    );

    expect(isInsideAControl(button("Download"))).toBe(false);
    expect(isInsideAControl(button("Remove"))).toBe(false);
  });

  it("removes without pressing the card", async () => {
    const onClick = vi.fn();
    const onRemove = vi.fn();
    render(
      <Attachment title="report.pdf" onClick={onClick} onRemove={onRemove} />,
    );

    await userEvent.setup().click(button("Remove"));

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
    expect(isInsideAControl(button("Remove"))).toBe(false);
  });

  it("takes its own remove label", () => {
    render(
      <Attachment
        title="report.pdf"
        onRemove={() => {}}
        removeLabel="Delete"
      />,
    );

    expect(button("Delete")).toBeDefined();
  });

  it("has no remove button without onRemove", () => {
    render(<Attachment title="report.pdf" />);

    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
  });

  it.each(["uploading", "processing"] as const)(
    "shows a progress bar while %s",
    (state) => {
      render(<Attachment title="report.pdf" state={state} />);

      expect(screen.getByRole("progressbar")).toBeDefined();
    },
  );

  it.each([undefined, "idle", "error", "done"] as const)(
    "shows no progress bar in the state %s, also with a progress",
    (state) => {
      render(<Attachment title="report.pdf" state={state} progress={40} />);

      expect(screen.queryByRole("progressbar")).toBeNull();
    },
  );

  it.each([
    { upload: "a part", progress: 40, value: "40" },
    { upload: "nothing yet", progress: 0, value: "0" },
    { upload: "an unknown part", progress: null, value: null },
  ])("says how much of an upload is done: $upload", ({ progress, value }) => {
    render(
      <Attachment title="report.pdf" state="uploading" progress={progress} />,
    );

    const bar = screen.getByRole("progressbar");

    expect(bar.getAttribute("aria-valuenow")).toBe(value);
  });

  it("does not give a processing file the progress of its upload", () => {
    render(<Attachment title="report.pdf" state="processing" progress={100} />);

    const bar = screen.getByRole("progressbar");

    expect(bar.getAttribute("aria-valuenow")).toBeNull();
  });

  it.each([
    { errorLabel: undefined, text: "Error" },
    { errorLabel: "Upload failed", text: "Upload failed" },
  ])(
    "says $text in front of the title of a failed upload",
    ({ errorLabel, text }) => {
      render(
        <Attachment title="report.pdf" state="error" errorLabel={errorLabel} />,
      );

      const label = screen.getByText(text);
      const order = label.compareDocumentPosition(
        screen.getByText("report.pdf"),
      );

      expect(label.closest('[aria-hidden="true"], [hidden]')).toBeNull();
      expect(order & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
    },
  );

  it.each([undefined, "idle", "uploading", "processing", "done"] as const)(
    "has no error text in the state %s",
    (state) => {
      render(
        <>
          <Attachment title="report.pdf" state={state} />
          <Attachment
            title="photo.png"
            state={state}
            errorLabel="Upload failed"
          />
        </>,
      );

      expect(screen.queryByText("Error")).toBeNull();
      expect(screen.queryByText("Upload failed")).toBeNull();
    },
  );
});
