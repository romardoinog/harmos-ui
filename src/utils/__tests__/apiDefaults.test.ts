import { describe, expect, it } from "vitest";

import { API } from "../../generated/api";
import { type ApiComponent } from "../../types/api.types";

/** Returns the default of a prop as code, for example `"medium"`, or null if the code gives none. */
function getDefault(componentName: string, propName: string): string | null {
  const component: ApiComponent | undefined = API.components[componentName];
  if (component == null) {
    throw new Error(`The API has no component "${componentName}".`);
  }
  const prop = component.props.find(({ name }) => name === propName);
  if (prop == null) {
    throw new Error(`${componentName} has no prop "${propName}".`);
  }
  return prop.defaultValue;
}

describe("the defaults of the API", () => {
  it.each([
    ["CodeBlock", "wrap", "false"],
    ["CodeBlock", "hideCopy", "false"],
    ["CodeBlock", "copyLabel", '"Copy"'],
    ["CodeBlock", "copiedLabel", '"Copied"'],
    ["ToggleButtonGroup", "orientation", '"horizontal"'],
    ["Button", "variant", '"text"'],
  ])("%s has %s = %s", (component, prop, value) => {
    expect(getDefault(component, prop)).toBe(value);
  });
});
