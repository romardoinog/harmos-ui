import { describe, expect, it } from "vitest";

import { API } from "../../generated/api";
import { type ApiComponent } from "../../types/api.types";
import { getThemeCode } from "../getThemeCode";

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
