import ts from "typescript";

import { type ApiProp, type ApiType } from "../src/types/api.types";
import { getTypeText, PACKAGE_FILE, readDocs } from "./readTypes";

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

/**
 * Whether every case of a union takes a member from one declaration and gives it one type. Only
 * then is the written type right for every case. `item: T` in `Held<string>` and `Held<number>`
 * is one text for two types, and `key: K` and `key: N` can be two texts for one type.
 */
const haveOneSource = (
  checker: ts.TypeChecker,
  cases: ReadonlyArray<ts.Type>,
  name: string,
): boolean => {
  const types = new Set<ts.Type>();
  const declarations = new Set<ts.Declaration>();
  for (const part of cases) {
    const member = checker.getPropertyOfType(part, name);
    if (member == null) continue;
    types.add(checker.getTypeOfSymbol(member));
    const [declaration] = member.declarations ?? [];
    if (declaration != null) declarations.add(declaration);
  }
  return types.size <= 1 && declarations.size <= 1;
};

/** Lists the members of a type, the inherited ones too. Of a union, the ones that every case has. */
function listMembers(
  checker: ts.TypeChecker,
  type: ts.Type,
): ReadonlyArray<ApiProp> {
  const members: Array<ApiProp> = [];
  const cases = type.isUnion() ? type.types : [];
  const addMember = (symbol: ts.Symbol, name: string, isJoined: boolean) => {
    members.push({
      name,
      type: getTypeText(checker, symbol, isJoined),
      isRequired: (symbol.flags & ts.SymbolFlags.Optional) === 0,
      defaultValue: null,
      description: readDocs(checker, symbol),
    });
  };
  for (const symbol of checker.getPropertiesOfType(type)) {
    const [declaration] = symbol.declarations ?? [];
    const file = declaration?.getSourceFile().fileName ?? "";
    // The members of an array or a function come from TypeScript, and they explain nothing here.
    if (!PACKAGE_FILE.test(file)) continue;
    const isJoined = !haveOneSource(checker, cases, symbol.name);
    // The methods of the first case would be wrong for a case with another group.
    const methods = isJoined ? [] : getGroupMethods(checker, symbol);
    if (methods.length === 0) addMember(symbol, symbol.name, isJoined);
    for (const method of methods) {
      addMember(method, `${symbol.name}.${method.name}`, false);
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

/**
 * Whether every case of a union is an interface, for example
 * `OwnRowCellParams | MadeRowCellParams`. The code of such a union shows only the names of its cases.
 */
function isInterfaceUnion(type: ts.UnionType): boolean {
  return type.types.every((part) => {
    const declarations = part.getSymbol()?.declarations ?? [];
    return declarations.some(ts.isInterfaceDeclaration);
  });
}

/**
 * Reads an exported interface or type alias with its members and comments. A union of interfaces
 * gets its code and the members that every case has, because its code names no member.
 */
export function readExportedType(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
): ApiType {
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  const isUnion = type.isUnion();
  // The code of any other union shows its cases in full, so a member list would repeat a part of it.
  const hasMembers = !isUnion || isInterfaceUnion(type);
  const members = hasMembers ? listMembers(checker, type) : [];
  return {
    name: symbol.name,
    description: readDocs(checker, symbol),
    members,
    code: isUnion || members.length === 0 ? getAliasCode(symbol) : null,
  };
}
