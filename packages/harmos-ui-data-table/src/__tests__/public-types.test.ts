import { describe, expectTypeOf, it } from "vitest";

import {
  type DataTableApi,
  type EventHandler,
  type TableDomEvent,
  type useDataTable,
} from "../index";

type Person = { id: number; name: string };

/** Never runs. The type-check reads the rows of each event. */
function listenToCells(api: DataTableApi<Person>) {
  api.subscribeEvent("cellClick", ({ params }) => {
    expectTypeOf(params.row).toEqualTypeOf<Person>();
  });
  api.subscribeEvent("cellDoubleClick", ({ params }) => {
    expectTypeOf(params.row).toEqualTypeOf<Person>();
  });
  api.subscribeEvent("cellKeyDown", ({ params }) => {
    expectTypeOf(params.row).toEqualTypeOf<Person>();
  });
  api.subscribeEvent("cellEditStart", ({ row }) => {
    expectTypeOf(row).toEqualTypeOf<Person>();
  });
  api.subscribeEvent("cellEditStop", ({ row }) => {
    expectTypeOf(row).toEqualTypeOf<Person>();
  });
}

/** Never runs. The type-check reads the rows of each event. */
function listenToRows(api: DataTableApi<Person>) {
  api.subscribeEvent("rowClick", ({ params }) => {
    expectTypeOf(params.row).toEqualTypeOf<Person>();
  });
  api.subscribeEvent("rowDoubleClick", ({ params }) => {
    expectTypeOf(params.row).toEqualTypeOf<Person>();
  });
  api.subscribeEvent("rowEditStart", ({ row }) => {
    expectTypeOf(row).toEqualTypeOf<Person>();
  });
  api.subscribeEvent("rowEditStop", ({ row }) => {
    expectTypeOf(row).toEqualTypeOf<Person>();
  });
  api.subscribeEvent("rowUpdateSaved", ({ oldRow, newRow, editedFields }) => {
    expectTypeOf(oldRow).toEqualTypeOf<Person>();
    expectTypeOf(newRow).toEqualTypeOf<Person>();
    expectTypeOf(editedFields).toEqualTypeOf<ReadonlyArray<string>>();
  });
  api.subscribeEvent("clipboardPasteEnd", ({ oldRows, createdRows }) => {
    expectTypeOf(oldRows.get(1)).toEqualTypeOf<Person | undefined>();
    expectTypeOf(createdRows.get(1)).toEqualTypeOf<Person | undefined>();
  });
}

describe("public types", () => {
  it("exports EventHandler", () => {
    expectTypeOf<EventHandler<number>>().parameters.toEqualTypeOf<
      [number, TableDomEvent | null]
    >();
  });

  it("gives useDataTable the row type", () => {
    type OwnApi = ReturnType<typeof useDataTable<Person>>;

    expectTypeOf<ReturnType<OwnApi["getRow"]>>().toEqualTypeOf<Person | null>();
  });

  it("gives the rows of the events the row type of the api", () => {
    expectTypeOf(listenToCells).toBeFunction();
    expectTypeOf(listenToRows).toBeFunction();
  });
});
