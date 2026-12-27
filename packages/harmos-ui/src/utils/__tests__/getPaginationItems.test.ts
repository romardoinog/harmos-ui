import { describe, expect, it } from "vitest";

import getPaginationItems, { type PaginationItem } from "../getPaginationItems";

const pagesUpTo = (count: number) =>
  Array.from({ length: count }, (_, index) => index + 1);

const itemsOf = (
  page: number,
  count: number,
  siblingCount = 1,
  boundaryCount = 1,
) => getPaginationItems({ page, count, siblingCount, boundaryCount });

describe("getPaginationItems", () => {
  it.each<{ page: number; expected: Array<PaginationItem> }>([
    { page: 5, expected: [1, "start-gap", 4, 5, 6, "end-gap", 10] },
    { page: 1, expected: [1, 2, 3, 4, 5, "end-gap", 10] },
    { page: 10, expected: [1, "start-gap", 6, 7, 8, 9, 10] },
    { page: 4, expected: [1, 2, 3, 4, 5, "end-gap", 10] },
    { page: 7, expected: [1, "start-gap", 6, 7, 8, 9, 10] },
  ])("shows the pages around page $page of 10", ({ page, expected }) => {
    expect(itemsOf(page, 10)).toEqual(expected);
  });

  it.each([
    { page: 1, count: 7, expected: [1, 2, 3, 4, 5, 6, 7] },
    { page: 7, count: 7, expected: [1, 2, 3, 4, 5, 6, 7] },
    { page: 1, count: 1, expected: [1] },
    { page: 1, count: 0, expected: [] },
  ])(
    "shows every page on page $page of $count",
    ({ page, count, expected }) => {
      expect(itemsOf(page, count)).toEqual(expected);
    },
  );

  it.each(pagesUpTo(10))("has 7 items on page %i of 10", (page) => {
    expect(itemsOf(page, 10)).toHaveLength(7);
  });

  it.each(pagesUpTo(8))(
    "leaves pages out on page %i of 8, one more than fit",
    (page) => {
      const items = itemsOf(page, 8);

      expect(items).toHaveLength(7);
      expect(items).toContain(page);
      expect(
        items.some((item) => item === "start-gap" || item === "end-gap"),
      ).toBe(true);
    },
  );

  it.each<{
    title: string;
    page: number;
    count: number;
    siblingCount: number;
    boundaryCount: number;
    expected: Array<PaginationItem>;
  }>([
    {
      title: "no sibling pages",
      page: 5,
      count: 10,
      siblingCount: 0,
      boundaryCount: 1,
      expected: [1, "start-gap", 5, "end-gap", 10],
    },
    {
      title: "no boundary pages",
      page: 5,
      count: 10,
      siblingCount: 1,
      boundaryCount: 0,
      expected: ["start-gap", 4, 5, 6, "end-gap"],
    },
    {
      title: "two boundary pages and two sibling pages",
      page: 10,
      count: 20,
      siblingCount: 2,
      boundaryCount: 2,
      expected: [1, 2, "start-gap", 8, 9, 10, 11, 12, "end-gap", 19, 20],
    },
  ])(
    "keeps to the counts with $title",
    ({ page, count, siblingCount, boundaryCount, expected }) => {
      expect(itemsOf(page, count, siblingCount, boundaryCount)).toEqual(
        expected,
      );
    },
  );
});
