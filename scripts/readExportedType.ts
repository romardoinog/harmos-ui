import ts from "typescript";

import { type ApiProp, type ApiType } from "../src/types/api.types";
import { getTypeText, readDocs } from "./readTypes";

/**
 * Returns the methods of a group, for example the ones of `history` in `DataTableApi`. The list
 * is empty for a member that is not such a group.
 */
function getGroupMethods(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
): ReadonlyArray<ts.Symbol> {
  const [declaration] = symbol.declarations ?? [];
  if (declaration == null || !ts.isPropertySignature(declaration)) return [];
  const { type } = declaration;
  if (type == null || !ts.isTypeLiteralNode(type)) return [];
  if (!type.members.every(ts.isMethodSignature)) return [];
  return checker.getTypeFromTypeNode(type).getProperties();
}

/** Lists the members of a type, the inherited ones too. */
function listMembers(
  checker: ts.TypeChecker,
  type: ts.Type,
): ReadonlyArray<ApiProp> {
  const members: Array<ApiProp> = [];
  const addMember = (symbol: ts.Symbol, name: string) => {
    members.push({
      name,
      type: getTypeText(checker, symbol),
      isRequired: (symbol.flags & ts.SymbolFlags.Optional) === 0,
      defaultValue: null,
      description: readDocs(checker, symbol),
    });
  };
  for (const symbol of checker.getPropertiesOfType(type)) {
    const [declaration] = symbol.declarations ?? [];
    const file = declaration?.getSourceFile().fileName ?? "";
    // The members of an array or a function come from TypeScript, and they explain nothing here.
    if (!file.includes("@romardoinog/harmos-ui")) continue;
    const methods = getGroupMethods(checker, symbol);
    if (methods.length === 0) addMember(symbol, symbol.name);
    for (const method of methods) {
      addMember(method, `${symbol.name}.${method.name}`);
    }
  }
  return members;
}

/** Returns the declaration of a type alias, for example `type SortDirection = "asc" | "desc"`. */
function getAliasCode(symbol: ts.Symbol): string | null {
  const [declaration] = symbol.declarations ?? [];
  if (declaration == null || !ts.isTypeAliasDeclaration(declaration)) {
    return null;
  }
  return (
    declaration
      .getText()
      .replace(/^(export |declare )+/, "")
      // The compiler indents with 4 spaces, and the site shows code with 2.
      .replace(/^ +/gm, (spaces) => spaces.slice(spaces.length / 2))
  );
}

/** Reads an exported interface or type alias with its members and comments. */
export function readExportedType(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
): ApiType {
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  // The shared members of a union would hide what differs between its cases.
  const members = type.isUnion() ? [] : listMembers(checker, type);
  return {
    name: symbol.name,
    description: readDocs(checker, symbol),
    members,
    code: members.length === 0 ? getAliasCode(symbol) : null,
  };
}
