import { describe, expect, it } from "vitest";

import { API } from "../generated/api";
import { type ApiComponent } from "../types/api.types";
import { getThemeCode } from "./getThemeCode";

function getComponent(name: string): ApiComponent {
  const component = API.components[name];
  if (component == null) throw new Error(`The API has no component "${name}".`);
  return component;
}

describe("the theme name of a component", () => {
  it("SnackbarProvider changes through the theme entry Snackbar", () => {
    expect(getComponent("SnackbarProvider").themeName).toBe("Snackbar");
  });

  it("Portal has no theme entry", () => {
    expect(getComponent("Portal").themeName).toBeNull();
  });

  it("the theme code of SnackbarProvider writes Snackbar and never SnackbarProvider", () => {
    const code = getThemeCode(getComponent("SnackbarProvider"));

    expect(code).toContain("    Snackbar: {");
    expect(code).not.toContain("SnackbarProvider");
  });

  it("the theme code of a component with the same theme name writes its name", () => {
    expect(getThemeCode(getComponent("Button"))).toContain("    Button: {");
  });
});

/** A component whose looks all have the values "a", "b" and "c". */
function makeComponent(
  defaults: ReadonlyArray<[look: string, defaultValue: string]>,
  parts: ReadonlyArray<string> = ["root"],
): ApiComponent {
  return {
    name: "Sample",
    description: "",
    packageName: "@romardoinog/harmos-ui",
    props: defaults.map(([name, defaultValue]) => ({
      name,
      type: "string",
      isRequired: false,
      defaultValue,
      description: "",
    })),
    elements: [],
    parts,
    looks: defaults.map(([name]) => ({ name, values: ['"a"', '"b"', '"c"'] })),
    themeName: "Sample",
    builtWith: [],
  };
}

describe("the sample look of the theme code", () => {
  it("sets the look in the default props and in a variant", () => {
    const code = getThemeCode(makeComponent([["variant", '"a"']]));

    expect(code).toBe(`const theme = createTheme({
  components: {
    Sample: {
      defaultProps: { variant: "b" },
      classes: { root: "shadow-sm" },
      variants: [{ props: { variant: "b" }, classes: { root: "border-2" } }],
    },
  },
});`);
  });

  it.each<[string, ReadonlyArray<[string, string]>, string]>([
    [
      "the first value when the default is another one",
      [["variant", '"b"']],
      'defaultProps: { variant: "a" }',
    ],
    [
      "`variant` before the other looks",
      [
        ["color", '"a"'],
        ["size", '"a"'],
        ["variant", '"a"'],
      ],
      'defaultProps: { variant: "b" }',
    ],
    [
      "another look before `color` without a `variant`",
      [
        ["color", '"a"'],
        ["size", '"a"'],
      ],
      'defaultProps: { size: "b" }',
    ],
  ])("takes %s", (_, defaults, line) => {
    expect(getThemeCode(makeComponent(defaults))).toContain(line);
  });

  it.each<[string, ReadonlyArray<[string, string]>]>([
    ["no looks", []],
    ["only a color", [["color", '"a"']]],
  ])("is left out for a component with %s", (_, defaults) => {
    expect(
      getThemeCode(makeComponent(defaults)),
    ).toBe(`const theme = createTheme({
  components: {
    Sample: {
      classes: { root: "shadow-sm" },
    },
  },
});`);
  });

  it.each([
    [["input", "label"], 'classes: { input: "shadow-sm" }'],
    [[], 'classes: { root: "shadow-sm" }'],
  ])("styles the first part of %j, or else the root", (parts, line) => {
    expect(getThemeCode(makeComponent([], parts))).toContain(line);
  });
});

describe("the sample look of a component whose default the API does not name", () => {
  it.each([
    ["DataTable", 'density: "compact"'],
    ["InputOTP", 'characters: "alphanumeric"'],
  ])("of %s differs from its default with %s", (name, look) => {
    const code = getThemeCode(getComponent(name));

    expect(code).toContain(`defaultProps: { ${look} }`);
    expect(code).toContain(`variants: [{ props: { ${look} }, `);
  });

  it("of DataTable does not repeat the client sorting", () => {
    expect(getThemeCode(getComponent("DataTable"))).not.toContain(
      "sortingMode",
    );
  });
});

/** Every component with a theme entry whose theme code sets a sample look. */
const SAMPLE_LOOKS = Object.entries(API.components).flatMap(
  ([key, component]) => {
    if (component.themeName == null) return [];
    const [, name, value] =
      getThemeCode(component).match(/defaultProps: \{ (\w+): (.+?) \},/) ?? [];
    return name == null || value == null
      ? []
      : [{ key, component, name, value }];
  },
);

describe("each sample look of the theme code", () => {
  it.each(SAMPLE_LOOKS)(
    "of $key is a look in the API with a value other than the default",
    ({ component, name, value }) => {
      const look = component.looks.find((option) => option.name === name);
      const prop = component.props.find((option) => option.name === name);

      expect(look?.values).toContain(value);
      expect(value).not.toBe(prop?.defaultValue);
    },
  );
});
