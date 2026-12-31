import { type ReactNode } from "react";
import Button from "@romardoinog/harmos-ui/Button";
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
});
