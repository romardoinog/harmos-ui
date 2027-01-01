import ts from "typescript";

/**
 * Returns the names that the declaration of `self` uses, also through the other declarations of the
 * file. The set is empty if the file does not declare `self` at its top level.
 */
const getUsedNames = (
  file: ts.SourceFile,
  self: string,
): ReadonlySet<string> => {
  const declarations = new Map<string, ts.Node>();
  for (const statement of file.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name != null) {
      declarations.set(statement.name.text, statement);
    }
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name)) continue;
      declarations.set(declaration.name.text, declaration);
    }
  }
  const own = declarations.get(self) ?? null;
  if (own == null) return new Set();
  // `self` is in the set from the start, so a component that calls itself ends the walk.
  const used = new Set([self]);
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node) && !used.has(node.text)) {
      used.add(node.text);
      const local = declarations.get(node.text) ?? null;
      if (local != null) visit(local);
    }
    ts.forEachChild(node, visit);
  };
  visit(own);
  return used;
};

/**
 * Returns each name of `names` that the code of a component imports from a relative path, in
 * import order and without repeats. `self` is the component of the code, which is left out. A file
 * can hold several components, so an import counts only if the declaration of `self` uses it,
 * directly or through another declaration of the file. Code that does not declare `self` gives none.
 * @example
 * const code = 'import Fab from "./Fab.js"; function SpeedDial() { return jsx(Fab, {}); }';
 * getBuiltWith(code, new Set(["Fab"]), "SpeedDial") // → ["Fab"]
 */
export function getBuiltWith(
  code: string,
  names: ReadonlySet<string>,
  self: string,
): ReadonlyArray<string> {
  // The parent links are off, because the walk only goes down.
  const file = ts.createSourceFile("code.js", code, ts.ScriptTarget.ESNext);
  const used = getUsedNames(file, self);
  const found = new Set<string>();
  const add = (local: string, imported: string) => {
    if (imported === self || !names.has(imported)) return;
    if (used.has(local)) found.add(imported);
  };
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const { moduleSpecifier, importClause } = statement;
    if (!ts.isStringLiteral(moduleSpecifier)) continue;
    if (!moduleSpecifier.text.startsWith(".")) continue;
    const defaultName = importClause?.name ?? null;
    if (defaultName != null) add(defaultName.text, defaultName.text);
    const bindings = importClause?.namedBindings ?? null;
    if (bindings == null || !ts.isNamedImports(bindings)) continue;
    // `{ Calendar as C }` imports `Calendar`, and the code uses `C`.
    for (const { name, propertyName } of bindings.elements) {
      add(name.text, (propertyName ?? name).text);
    }
  }
  return [...found];
}
