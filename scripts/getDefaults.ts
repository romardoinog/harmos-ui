import ts from "typescript";

import { readFileSync } from "node:fs";

const PLAIN_VALUES: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NumericLiteral,
  ts.SyntaxKind.TrueKeyword,
  ts.SyntaxKind.FalseKeyword,
]);

/** Adds `size → "medium"` for `const { size = "medium" } = …`. It skips computed defaults. */
function readPattern(
  pattern: ts.ObjectBindingPattern,
  defaults: Map<string, string>,
) {
  for (const { name, propertyName, initializer } of pattern.elements) {
    if (initializer == null || !PLAIN_VALUES.has(initializer.kind)) continue;
    const prop = propertyName ?? name;
    // `getText` keeps the quotes of a name such as "aria-label", and `text` does not.
    const propName = ts.isStringLiteral(prop) ? prop.text : prop.getText();
    defaults.set(propName, initializer.getText());
  }
}

/**
 * Finds the code of a component. A type file has no code, so this reads the JavaScript file
 * that the package ships beside it.
 */
function findCode(component: ts.Symbol): ts.FunctionDeclaration | null {
  const declaration = component.valueDeclaration;
  if (declaration == null || !ts.isFunctionDeclaration(declaration)) {
    return null;
  }
  const codeFile = declaration
    .getSourceFile()
    .fileName.replace(/\.d\.ts$/, ".js");
  const code = ts.createSourceFile(
    codeFile,
    readFileSync(codeFile, "utf8"),
    ts.ScriptTarget.ESNext,
    true,
  );
  for (const statement of code.statements) {
    if (!ts.isFunctionDeclaration(statement)) continue;
    if (statement.name?.text === declaration.name?.text) return statement;
  }
  return null;
}

/** Returns the default of each prop, read from the code of the component. */
export function getDefaults(component: ts.Symbol): ReadonlyMap<string, string> {
  const defaults = new Map<string, string>();
  const code = findCode(component);
  if (code == null) return defaults;
  const [parameter] = code.parameters;
  if (parameter != null && ts.isObjectBindingPattern(parameter.name)) {
    readPattern(parameter.name, defaults);
  }
  for (const statement of code.body?.statements ?? []) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const { name, initializer } of statement.declarationList
      .declarations) {
      const isProps = /^(useThemeProps\(|props$)/.test(
        initializer?.getText() ?? "",
      );
      if (isProps && ts.isObjectBindingPattern(name)) {
        readPattern(name, defaults);
      }
    }
  }
  return defaults;
}
