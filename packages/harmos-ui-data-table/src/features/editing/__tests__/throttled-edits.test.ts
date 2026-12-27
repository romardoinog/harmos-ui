import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";

interface Point {
  id: number;
  x: number;
  y: number;
}

const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
});

function setup() {
  const controller = createTable({
    label: "Points",
    rows: [
      { id: 1, x: 2, y: 1 },
      { id: 2, x: 0, y: 0 },
    ] satisfies ReadonlyArray<Point>,
    columns: [
      { field: "x", type: "number", editable: true },
      { field: "y", type: "number", editable: true },
    ],
    throttleRowsMs: 50,
  });
  stops.push(controller.start());
  return controller.table.api;
}

describe("successive saves on a throttled row", () => {
  it("preserves both edits when saving two fields while the throttle timer is active", async () => {
    const api = setup();

    // Start the throttle timer with a prior update.
    const prior = { id: 2, x: 9, y: 9 };
    api.updateRows([prior]);

    const first = api.saveCellValues(1, { x: 4 });
    const second = api.saveCellValues(1, { y: 5 });

    await Promise.all([first, second]);
    await vi.advanceTimersByTimeAsync(50);

    expect(api.getRow(1)).toMatchObject({ id: 1, x: 4, y: 5 });
  });

  it("applies two edits to the same cell in save order while throttled", async () => {
    const api = setup();

    const prior = { id: 2, x: 9, y: 9 };
    api.updateRows([prior]);

    const first = api.saveCellValues(1, { x: 4 });
    const second = api.saveCellValues(1, { x: 7 });

    await Promise.all([first, second]);
    await vi.advanceTimersByTimeAsync(50);

    expect(api.getRow(1)).toMatchObject({ id: 1, x: 7, y: 1 });
  });
});
