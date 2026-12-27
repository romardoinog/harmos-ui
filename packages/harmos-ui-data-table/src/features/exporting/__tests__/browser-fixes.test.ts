import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type CsvExportOptions } from "../types";

const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:table");

beforeEach(() => {
  createObjectURL.mockClear();
  // jsdom has no downloads. These stand for the download of the browser.
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: createObjectURL,
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: () => {},
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Returns the bytes of a file, because a reader of text removes the byte order mark. */
function readBytes(blob: Blob) {
  return new Promise<Array<number>>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const { result } = reader;
      // No `instanceof`: the buffer of jsdom can come from another realm.
      if (result == null || typeof result === "string") {
        reject(new Error("no bytes"));
      } else resolve([...new Uint8Array(result)]);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

async function downloadCsv(options?: CsvExportOptions) {
  const { table } = createTable({
    label: "Items",
    columns: [{ field: "name", headerName: "Name" }],
    rows: [{ id: 1, name: "Apple" }],
  });
  // The download frees its URL after a delay.
  vi.useFakeTimers();
  await table.api.exportDataAsCsv(options);
  vi.runAllTimers();
  vi.useRealTimers();
  const [file] = createObjectURL.mock.calls[0] ?? [];
  if (file === undefined) throw new Error("no file");
  return readBytes(file);
}

const BYTE_ORDER_MARK = [0xef, 0xbb, 0xbf];
const FIRST_LETTER = "N".charCodeAt(0);

describe("the downloaded CSV file", () => {
  it("starts with a byte order mark by default", async () => {
    const bytes = await downloadCsv();

    expect(bytes.slice(0, 4)).toEqual([...BYTE_ORDER_MARK, FIRST_LETTER]);
  });

  it("has no byte order mark with utf8WithBom: false", async () => {
    const bytes = await downloadCsv({ utf8WithBom: false });

    expect(bytes[0]).toBe(FIRST_LETTER);
  });
});
