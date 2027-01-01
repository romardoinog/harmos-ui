import { describe, expect, it } from "vitest";

import { getCurrentHeading } from "./getCurrentHeading";

describe("getCurrentHeading", () => {
  it("returns the last heading whose top is 128 or less", () => {
    expect(
      getCurrentHeading({
        headings: [
          { id: "overview", top: -120 },
          { id: "install", top: 128 },
          { id: "usage", top: 129 },
        ],
        isAtEnd: false,
        targetId: null,
      }),
    ).toBe("install");
  });

  it.each([false, true])(
    "returns null when no heading has reached 128 (isAtEnd: %s)",
    (isAtEnd) => {
      expect(
        getCurrentHeading({
          headings: [
            { id: "install", top: 129 },
            { id: "usage", top: 400 },
          ],
          isAtEnd,
          targetId: null,
        }),
      ).toBeNull();
    },
  );

  it("returns the last heading at the end of the page when at least one heading is at 128 or less", () => {
    expect(
      getCurrentHeading({
        headings: [
          { id: "install", top: 128 },
          { id: "usage", top: 129 },
          { id: "props", top: 320 },
        ],
        isAtEnd: true,
        targetId: null,
      }),
    ).toBe("props");
  });

  it("returns targetId at the end of the page when that heading sits below 128", () => {
    expect(
      getCurrentHeading({
        headings: [
          { id: "install", top: -120 },
          { id: "usage", top: 128 },
          { id: "examples", top: 129 },
          { id: "props", top: 320 },
        ],
        isAtEnd: true,
        targetId: "examples",
      }),
    ).toBe("examples");
  });

  it.each([95, 96, 128])(
    "returns targetId at the end of the page when its top is 95 or more (top: %i)",
    (top) => {
      expect(
        getCurrentHeading({
          headings: [
            { id: "install", top: -120 },
            { id: "usage", top },
            { id: "examples", top: 129 },
            { id: "props", top: 320 },
          ],
          isAtEnd: true,
          targetId: "usage",
        }),
      ).toBe("usage");
    },
  );

  it("returns the last heading at the end of the page when targetId has a top below 95", () => {
    expect(
      getCurrentHeading({
        headings: [
          { id: "install", top: -120 },
          { id: "usage", top: 94 },
          { id: "examples", top: 129 },
          { id: "props", top: 320 },
        ],
        isAtEnd: true,
        targetId: "usage",
      }),
    ).toBe("props");
  });

  it("ignores targetId when not at the end of the page", () => {
    expect(
      getCurrentHeading({
        headings: [
          { id: "install", top: -120 },
          { id: "usage", top: 128 },
          { id: "examples", top: 129 },
          { id: "props", top: 320 },
        ],
        isAtEnd: false,
        targetId: "examples",
      }),
    ).toBe("usage");
  });

  it("ignores a targetId that is not in the headings list", () => {
    expect(
      getCurrentHeading({
        headings: [
          { id: "install", top: 128 },
          { id: "usage", top: 129 },
          { id: "props", top: 320 },
        ],
        isAtEnd: true,
        targetId: "missing",
      }),
    ).toBe("props");
  });

  it.each([
    { passed: "api", apiTop: 100, buttonTop: 400 },
    { passed: "api-Button", apiTop: -200, buttonTop: 100 },
  ])(
    "marks $passed of the API entries when it is the last one at 128 or less",
    ({ passed, apiTop, buttonTop }) => {
      expect(
        getCurrentHeading({
          headings: [
            { id: "a", top: -400 },
            { id: "api", top: apiTop },
            { id: "api-Button", top: buttonTop },
          ],
          isAtEnd: false,
          targetId: null,
        }),
      ).toBe(passed);
    },
  );

  it.each([
    { isAtEnd: false, targetId: null },
    { isAtEnd: true, targetId: "usage" },
  ])(
    "returns null for an empty headings list (isAtEnd: $isAtEnd, targetId: $targetId)",
    ({ isAtEnd, targetId }) => {
      expect(
        getCurrentHeading({
          headings: [],
          isAtEnd,
          targetId,
        }),
      ).toBeNull();
    },
  );
});
