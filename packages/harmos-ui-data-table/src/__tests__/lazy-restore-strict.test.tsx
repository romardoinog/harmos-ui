import {
  createRef,
  type RefObject,
  StrictMode,
  useEffect,
  useRef,
} from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type ComputedColumnsModel } from "../features/computed-columns/types";
import { type SortModel } from "../features/sorting/types";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number;
  price: number;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5 },
  { id: 2, price: 7 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
];

const MODEL: ComputedColumnsModel = [
  { field: "x", headerName: "X", formula: "=price*2", type: "number" },
];

const BY_PRICE_DOWN: SortModel = [{ field: "price", sort: "desc" }];

afterEach(cleanup);

interface AppProps {
  apiRef: RefObject<DataTableApi<Item> | null>;
  onMountEffect: () => void;
}

/** An app that restores a saved view one time, from an effect of its mount. */
function App({ apiRef, onMountEffect }: AppProps) {
  const hasRestored = useRef(false);

  useEffect(() => {
    onMountEffect();
    if (hasRestored.current) return;
    hasRestored.current = true;
    apiRef.current?.restoreState({
      computedColumns: { model: MODEL },
      sorting: { sortModel: BY_PRICE_DOWN },
    });
  }, [apiRef, onMountEffect]);

  return (
    <DataTable label="Items" rows={ITEMS} columns={COLUMNS} apiRef={apiRef} />
  );
}

describe("`restoreState` from a mount effect in `StrictMode`", () => {
  it("applies the state after the load", async () => {
    const apiRef = createRef<DataTableApi<Item>>();
    const onMountEffect = vi.fn();

    render(
      <StrictMode>
        <App apiRef={apiRef} onMountEffect={onMountEffect} />
      </StrictMode>,
    );

    // React ran the effects two times, and the state still waits for the code.
    expect(onMountEffect).toHaveBeenCalledTimes(2);
    expect(apiRef.current?.getSortModel()).toEqual([]);
    expect(apiRef.current?.getComputedColumns()).toEqual([]);

    await act(async () => {
      await vi.dynamicImportSettled();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(apiRef.current?.getSortModel()).toEqual(BY_PRICE_DOWN);
    expect(apiRef.current?.getComputedColumns()).toEqual(MODEL);
  });
});
