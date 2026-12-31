import { type ReactNode } from "react";
import Button from "@romardoinog/harmos-ui/Button";
import Checkbox from "@romardoinog/harmos-ui/Checkbox";
import Chip from "@romardoinog/harmos-ui/Chip";
import DatePicker from "@romardoinog/harmos-ui/DatePicker";
import Menu, { MenuItem } from "@romardoinog/harmos-ui/Menu";
import NumberField from "@romardoinog/harmos-ui/NumberField";
import Switch from "@romardoinog/harmos-ui/Switch";
import TextField from "@romardoinog/harmos-ui/TextField";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableColumn } from "../../../types/column";

interface Person {
  id: number;
  name: string;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ann" },
  { id: 2, name: "Ben" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

// Under 480 pixels, a table of cards moves `toolbarActions` into More.
function setViewportWidth(width: number) {
  const viewport = screen.getByRole("grid").parentElement;
  if (viewport == null) throw new Error("no viewport");
  Object.defineProperty(viewport, "clientWidth", {
    configurable: true,
    get: () => width,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function openMore(onAdd: () => void) {
  return openMoreWith(<Button onClick={onAdd}>Add user</Button>);
}

async function openMoreWith(actions: ReactNode) {
  const user = userEvent.setup();
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      layout="cards"
      showToolbar
      toolbarActions={actions}
    />,
  );
  setViewportWidth(320);
  await user.click(
    screen.getByRole("button", { name: ROWS_LABELS.moreActions }),
  );
  return user;
}

// The popover can leave the page after its state changes, so the state of its button counts too.
function expectMoreOpen(action: Element) {
  const more = screen.getByRole("button", {
    name: ROWS_LABELS.moreActions,
    hidden: true,
  });
  expect(more.getAttribute("aria-expanded")).toBe("true");
  expect(action.isConnected).toBe(true);
}

afterEach(cleanup);

describe("More popover of the toolbar", () => {
  it("closes after a press on an action of the app", async () => {
    const onAdd = vi.fn();
    const user = await openMore(onAdd);

    await user.click(await screen.findByRole("button", { name: "Add user" }));

    expect(onAdd).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Add user", hidden: true }),
      ).toBeNull();
    });
  });

  it("stays open after a press on Density", async () => {
    const user = await openMore(vi.fn());
    const densityItem = await screen.findByRole("button", {
      name: PANELS_LABELS.density,
    });

    await user.click(densityItem);
    await screen.findByRole("menu");

    expect(densityItem.isConnected).toBe(true);
  });

  it("stays open after a press on an action of the app that opens a menu", async () => {
    const onViews = vi.fn();
    const user = await openMoreWith(
      <>
        <Button aria-haspopup="menu" onClick={onViews}>
          Views
        </Button>
        <TextField aria-label="Code" />
      </>,
    );
    const views = await screen.findByRole("button", { name: "Views" });

    await user.click(views);

    expect(onViews).toHaveBeenCalledTimes(1);
    expect(views.isConnected).toBe(true);
  });

  it("stays open after a click into a text field of the app", async () => {
    const user = await openMoreWith(
      <>
        <Button aria-haspopup="menu">Views</Button>
        <TextField aria-label="Code" />
      </>,
    );
    const field = await screen.findByRole("textbox", { name: "Code" });

    await user.click(field);

    expect(document.activeElement).toBe(field);
    expect(field.isConnected).toBe(true);
  });

  it("stays open after a click on the wrapper beside the actions of the app", async () => {
    await openMore(vi.fn());
    const addButton = await screen.findByRole("button", { name: "Add user" });
    const wrapper = addButton.parentElement;
    if (wrapper == null) throw new Error("no wrapper");

    fireEvent.click(wrapper);

    expect(addButton.isConnected).toBe(true);
  });

  it.each([
    { element: "a link", role: "link", name: "New user" },
    {
      element: "an element with the role button",
      role: "button",
      name: "Import",
    },
    {
      element: "an element with the role menuitem",
      role: "menuitem",
      name: "Archive",
    },
  ])("closes after a press on $element of the app", async ({ role, name }) => {
    const user = await openMoreWith(
      <>
        <a href="#new">New user</a>
        <div role="button" tabIndex={0}>
          Import
        </div>
        <div role="menuitem" tabIndex={-1}>
          Archive
        </div>
      </>,
    );
    const action = await screen.findByRole(role, { name });

    await user.click(action);

    await waitFor(() => {
      expect(action.isConnected).toBe(false);
    });
  });

  it.each([
    { control: "a checkbox", role: "checkbox", name: "Only mine" },
    { control: "a switch", role: "switch", name: "Show archived" },
  ])(
    "stays open after a click on $control of the app",
    async ({ role, name }) => {
      const user = await openMoreWith(
        <>
          <Checkbox aria-label="Only mine" />
          <Switch aria-label="Show archived" />
        </>,
      );
      const control = await screen.findByRole(role, { name });

      await user.click(control);

      expect(control.getAttribute("aria-checked")).toBe("true");
      expectMoreOpen(control);
    },
  );

  it("stays open after a click on a disabled button of the app", async () => {
    await openMoreWith(<Button disabled>Archive</Button>);
    const archive = await screen.findByRole("button", { name: "Archive" });

    fireEvent.click(archive);

    expectMoreOpen(archive);
  });

  it("stays open after a press on an item of a menu of the app", async () => {
    const user = await openMoreWith(
      <Menu trigger={<Button>Views</Button>}>
        <MenuItem>Compact</MenuItem>
      </Menu>,
    );
    const views = await screen.findByRole("button", { name: "Views" });
    await user.click(views);
    const compact = await screen.findByRole("menuitem", { name: "Compact" });

    await user.click(compact);

    expectMoreOpen(views);
  });

  it("closes after a press on one of two buttons and calls only that one", async () => {
    const onAdd = vi.fn();
    const onImport = vi.fn();
    const user = await openMoreWith(
      <>
        <Button onClick={onAdd}>Add user</Button>
        <Button onClick={onImport}>Import</Button>
      </>,
    );
    const importButton = await screen.findByRole("button", { name: "Import" });

    await user.click(importButton);

    expect(onImport).toHaveBeenCalledTimes(1);
    expect(onAdd).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(importButton.isConnected).toBe(false);
    });
  });

  it("stays open after a press on the increase button of a number field", async () => {
    const user = await openMoreWith(
      <NumberField aria-label="Year" defaultValue={2026} />,
    );
    const field = await screen.findByRole("textbox", { name: "Year" });

    await user.click(screen.getByRole("button", { name: "Increase" }));

    expectMoreOpen(field);
  });

  it("stays open after a press on a button that shares an element with a field", async () => {
    const user = await openMoreWith(
      <div>
        <TextField aria-label="Code" />
        <Button>Go</Button>
      </div>,
    );
    const go = await screen.findByRole("button", { name: "Go" });

    await user.click(go);

    expectMoreOpen(go);
  });

  it("stays open after a press on a button beside a field as a direct action", async () => {
    const user = await openMoreWith(
      <>
        <TextField aria-label="Code" />
        <Button>Go</Button>
      </>,
    );
    const go = await screen.findByRole("button", { name: "Go" });

    await user.click(go);

    expectMoreOpen(go);
  });

  it("stays open after a press on a button in an element of the app without a field", async () => {
    const user = await openMoreWith(
      <div>
        <Button>Add user</Button>
        <Button>Import</Button>
      </div>,
    );
    const importButton = await screen.findByRole("button", { name: "Import" });

    await user.click(importButton);

    expectMoreOpen(importButton);
  });

  it("stays open after a press on the clear button of a date picker", async () => {
    const user = await openMoreWith(
      <DatePicker
        aria-label="Due"
        defaultValue={new Date(2026, 11, 31)}
        clearable
      />,
    );
    const field = await screen.findByRole("button", { name: "Due" });

    await user.click(screen.getByRole("button", { name: "Clear" }));

    expectMoreOpen(field);
  });

  it("stays open after a press on a button beside a hidden file input", async () => {
    const user = await openMoreWith(
      <>
        <Button>Import</Button>
        <input type="file" hidden aria-label="File" />
      </>,
    );
    const importButton = await screen.findByRole("button", { name: "Import" });
    const fileInput = screen.getByLabelText("File");

    await user.click(importButton);

    expectMoreOpen(importButton);
    expect(fileInput.isConnected).toBe(true);
  });

  it("stays open after a press on the remove button of a chip", async () => {
    const onDelete = vi.fn();
    const user = await openMoreWith(<Chip label="Open" onDelete={onDelete} />);
    const remove = await screen.findByRole("button", { name: "Remove" });

    await user.click(remove);

    expect(onDelete).toHaveBeenCalledTimes(1);
    expectMoreOpen(remove);
  });

  it("stays open after a press on a button beside a button with a menu", async () => {
    const user = await openMoreWith(
      <>
        <Menu trigger={<Button>Views</Button>}>
          <MenuItem>Compact</MenuItem>
        </Menu>
        <Button>Add user</Button>
      </>,
    );
    const addButton = await screen.findByRole("button", { name: "Add user" });

    await user.click(addButton);

    expectMoreOpen(addButton);
  });

  it("closes after a press on a button that is a link", async () => {
    const user = await openMoreWith(
      <>
        <Button>Add user</Button>
        <Button href="#help">Help</Button>
      </>,
    );
    const help = await screen.findByRole("link", { name: "Help" });

    await user.click(help);

    await waitFor(() => {
      expect(help.isConnected).toBe(false);
    });
  });
});
