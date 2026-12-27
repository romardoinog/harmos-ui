import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Command, { CommandDialog } from "../Command";

afterEach(cleanup);

function makeGroups(calls: Array<string> = []) {
  return [
    {
      label: "Files",
      options: [
        {
          value: "new",
          label: "New file",
          shortcut: "Ctrl N",
          icon: <span data-testid="new-icon" />,
          onSelect: () => {
            calls.push("option");
          },
        },
        { value: "open", label: "Open file" },
      ],
    },
    {
      label: "System",
      options: [
        { value: "settings", label: "Settings", keywords: ["Preferences"] },
        { value: "quit", label: "Quit", disabled: true },
      ],
    },
  ];
}

const input = () => screen.getByRole<HTMLInputElement>("combobox");
const names = () =>
  screen.queryAllByRole("option").map((option) => option.textContent);
const option = (name: RegExp) => screen.getByRole("option", { name });
const noOption = (name: RegExp) => screen.queryByRole("option", { name });

async function type(text: string) {
  const user = userEvent.setup();
  await user.click(input());
  await user.keyboard(text);
  return user;
}

describe("Command", () => {
  it("shows the default names and texts", () => {
    render(<Command groups={makeGroups()} />);

    expect(screen.getByRole("combobox", { name: "Commands" })).toBeDefined();
    expect(input().placeholder).toBe("Type a command or search");
    expect(screen.getByRole("listbox")).toBeDefined();
    expect(screen.queryByText("No results")).toBeNull();
  });

  it("takes the aria-label and the placeholder of the app", () => {
    render(
      <Command groups={makeGroups()} aria-label="Actions" placeholder="Find" />,
    );

    expect(screen.getByRole("combobox", { name: "Actions" })).toBeDefined();
    expect(input().placeholder).toBe("Find");
  });

  it("lists every option with its group, icon and shortcut", () => {
    render(<Command groups={makeGroups()} />);

    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(screen.getByText("Files")).toBeDefined();
    expect(screen.getByText("System")).toBeDefined();
    expect(screen.getByText("Ctrl N")).toBeDefined();
    expect(screen.getByTestId("new-icon")).toBeDefined();
  });

  it("lists the options of a group without a label", () => {
    render(
      <Command groups={[{ options: [{ value: "a", label: "Alone" }] }]} />,
    );

    expect(option(/Alone/)).toBeDefined();
  });

  it("shows two groups with the same label without a warning", () => {
    const error = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    try {
      render(
        <Command
          groups={[
            { label: "Recent", options: [{ value: "a", label: "Alpha" }] },
            { label: "Recent", options: [{ value: "b", label: "Beta" }] },
          ]}
        />,
      );

      expect(screen.getAllByText("Recent")).toHaveLength(2);
      expect(names().sort()).toEqual(["Alpha", "Beta"]);
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it.each([
    { case: "a part of the label", text: "ettin" },
    { case: "the label in another case", text: "SETTINGS" },
    { case: "a keyword in another case", text: "prefer" },
  ])("finds an option by $case and hides the other group", async ({ text }) => {
    render(<Command groups={makeGroups()} />);

    await type(text);

    await waitFor(() => expect(names()).toHaveLength(1));
    expect(option(/Settings/)).toBeDefined();
    expect(screen.queryByText("Files")).toBeNull();
    expect(screen.getByText("System")).toBeDefined();
  });

  it("shows the empty text and no group when nothing matches", async () => {
    render(<Command groups={makeGroups()} />);

    await type("zzz");

    await waitFor(() => expect(names()).toHaveLength(0));
    expect(screen.getByText("No results")).toBeDefined();
    expect(screen.queryByText("Files")).toBeNull();
    expect(screen.queryByText("System")).toBeNull();
  });

  it("takes the empty text of the app", async () => {
    render(<Command groups={makeGroups()} emptyText="Nothing here" />);

    await type("zzz");

    expect(await screen.findByText("Nothing here")).toBeDefined();
  });

  it.each([
    { keys: "{Enter}", value: "new" },
    { keys: "{ArrowDown}{Enter}", value: "open" },
    { keys: "{ArrowDown}{ArrowUp}{Enter}", value: "new" },
  ])("picks $value with $keys after typing", async ({ keys, value }) => {
    const onSelect = vi.fn();
    render(<Command groups={makeGroups()} onSelect={onSelect} />);
    const user = await type("file");
    await waitFor(() => expect(names()).toHaveLength(2));

    await user.keyboard(keys);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value }));
  });

  it("runs the onSelect of the option first and then the onSelect of the list", async () => {
    const calls: Array<string> = [];
    render(
      <Command
        groups={makeGroups(calls)}
        onSelect={() => calls.push("command")}
      />,
    );

    await userEvent.setup().click(option(/New file/));

    expect(calls).toEqual(["option", "command"]);
  });

  it("empties the text after a pick and shows every option again", async () => {
    render(<Command groups={makeGroups()} />);
    const user = await type("sett");
    await waitFor(() => expect(names()).toHaveLength(1));

    await user.keyboard("{Enter}");

    await waitFor(() => expect(input().value).toBe(""));
    expect(screen.getAllByRole("option")).toHaveLength(4);
  });

  it("runs the same option again on a second pick", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<Command groups={makeGroups()} onSelect={onSelect} />);

    await user.click(option(/Open file/));
    await user.click(option(/Open file/));

    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(input().value).toBe("");
  });

  it("does not pick a disabled option", async () => {
    const onSelect = vi.fn();
    render(<Command groups={makeGroups()} onSelect={onSelect} />);
    expect(option(/Quit/).getAttribute("aria-disabled")).toBe("true");

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(option(/Quit/));
    await user.click(input());
    await user.keyboard("quit{Enter}");

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("focuses the search field with autoFocus", async () => {
    render(<Command groups={makeGroups()} autoFocus />);

    await waitFor(() => expect(document.activeElement).toBe(input()));
  });
});

const trigger = <button type="button">Open commands</button>;

async function openDialog() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Open commands" }));
  await screen.findByRole("dialog");
  return user;
}

const dialogClosed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe("CommandDialog", () => {
  it("shows nothing before the trigger is pressed", () => {
    render(<CommandDialog groups={makeGroups()} trigger={trigger} />);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it.each([
    { given: undefined, name: "Commands" },
    { given: "Actions", name: "Actions" },
  ])("names the window $name", async ({ given, name }) => {
    render(
      <CommandDialog
        groups={makeGroups()}
        trigger={trigger}
        aria-label={given}
      />,
    );

    await openDialog();

    expect(screen.getByRole("dialog", { name })).toBeDefined();
    expect(screen.getByRole("combobox", { name })).toBeDefined();
  });

  it("opens with the focus in the search field and calls onOpen", async () => {
    const onOpen = vi.fn();
    render(
      <CommandDialog groups={makeGroups()} trigger={trigger} onOpen={onOpen} />,
    );

    await openDialog();

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith();
    await waitFor(() => expect(document.activeElement).toBe(input()));
  });

  it.each(["pointer", "keyboard"])(
    "runs the pick, closes and calls onClose with the %s",
    async (means) => {
      const onSelect = vi.fn();
      const onClose = vi.fn();
      render(
        <CommandDialog
          groups={makeGroups()}
          trigger={trigger}
          onSelect={onSelect}
          onClose={onClose}
        />,
      );
      const user = await openDialog();

      if (means === "pointer") {
        await user.click(option(/Open file/));
      } else {
        await user.click(input());
        await user.keyboard("open{Enter}");
      }

      await dialogClosed();
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ value: "open" }),
      );
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(noOption(/Open file/)).toBeNull();
    },
  );

  it("closes on Escape without a pick", async () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <CommandDialog
        groups={makeGroups()}
        trigger={trigger}
        onSelect={onSelect}
        onClose={onClose}
      />,
    );
    const user = await openDialog();

    await user.keyboard("{Escape}");

    await dialogClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("stays open after a pick while open is true", async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <CommandDialog groups={makeGroups()} open onClose={onClose} />,
    );
    await screen.findByRole("dialog");

    await userEvent.setup().click(option(/Open file/));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeDefined();

    rerender(
      <CommandDialog groups={makeGroups()} open={false} onClose={onClose} />,
    );

    await dialogClosed();
  });
});
