import ts from "typescript";

import { type ApiElement, type ApiLook } from "../src/types/api.types";

const FORMAT =
  ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;

/**
 * A type file of the two packages. An installed package is in a folder with the scope, and a
 * package of this workspace is a link, so the compiler names its real folder in `packages`.
 * The workspace form needs `dist`, because the folder of a clone can have the name of a package.
 */
export const PACKAGE_FILE =
  /@romardoinog\/harmos-ui|\/packages\/harmos-ui(-data-table)?\/dist\//;
const DATA_TABLE_FILE =
  /\/@romardoinog\/harmos-ui-data-table\/|\/packages\/harmos-ui-data-table\/dist\//;
/** A type file of the packages or of Base UI. Every other prop comes from React. */
const OWN_FILE = new RegExp(`${PACKAGE_FILE.source}|@base-ui`);

/** They get a row if a component has several elements, because their event type differs per element. */
const ELEMENT_HANDLERS: ReadonlySet<string> = new Set(["onChange"]);

/** The tag of each React interface whose name differs from its tag. */
const TAGS: Readonly<Record<string, string>> = { anchor: "a", image: "img" };

/** A prop that the packages or Base UI define. */
interface OwnProp {
  symbol: ts.Symbol;
  /** The prop in each set of props that has it. `ToggleButtonGroup` has two sets. */
  variants: ReadonlyArray<ts.Symbol>;
  isRequired: boolean;
}

interface PropList {
  own: ReadonlyArray<OwnProp>;
  elements: ReadonlyArray<ApiElement>;
  parts: ReadonlyArray<string>;
}

/** The props of one member of a props union, or of the whole type if it is not a union. */
interface PropSet {
  own: ReadonlyMap<string, ts.Symbol>;
  /** The `ELEMENT_HANDLERS` that come from the native element. */
  handlers: ReadonlyArray<ts.Symbol>;
  /** The native element. Null if the set has no native props. */
  tag: string | null;
}

/** Returns the comment above a declaration, on one line. */
export function readDocs(checker: ts.TypeChecker, symbol: ts.Symbol): string {
  const text = ts.displayPartsToString(symbol.getDocumentationComment(checker));
  return text.replace(/\s+/g, " ").trim();
}

function getPropType(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Type {
  return checker.getNonNullableType(checker.getTypeOfSymbol(symbol));
}

/** Returns the fixed values of a type, or null if it also takes other values. */
function getValues(type: ts.Type): ReadonlyArray<string> | null {
  const types = type.isUnion() ? type.types : [type];
  const values: Array<string> = [];
  for (const member of types) {
    if (member.isStringLiteral()) values.push(JSON.stringify(member.value));
    else if (member.isNumberLiteral()) values.push(String(member.value));
    else return null;
  }
  return values;
}

/** Puts a type on one line, without the comments inside it. */
function toOneLine(typeCode: string): string {
  return typeCode
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/^\| /, "");
}

/** Whether every declaration of a member has the same code. The comment above it does not count. */
function haveOneCode(declarations: ReadonlyArray<ts.Declaration>): boolean {
  const code = declarations[0]?.getText() ?? null;
  for (let i = 1, len = declarations.length; i < len; i++) {
    if (declarations[i]?.getText() !== code) return false;
  }
  return true;
}

/**
 * Returns the type of a data table member as the package writes it, or null for another package.
 * The data table names its shapes, so `SortModel` says more here than `readonly SortItem[]`.
 */
function getWrittenType(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
): string | null {
  const declarations = symbol.declarations ?? [];
  const [declaration] = declarations;
  if (declaration == null) return null;
  if (!DATA_TABLE_FILE.test(declaration.getSourceFile().fileName)) return null;
  if (ts.isMethodSignature(declaration)) {
    const { typeParameters, parameters, type } = declaration;
    const generics = typeParameters?.map((node) => node.getText()).join(", ");
    const params = parameters.map((node) => node.getText()).join(", ");
    const start = generics == null ? "" : `<${generics}>`;
    return toOneLine(`${start}(${params}) => ${type?.getText() ?? "void"}`);
  }
  if (!ts.isPropertySignature(declaration) || declaration.type == null) {
    return null;
  }
  // A member of a union has one declaration per case. The type of the first case is wrong for
  // the others, so the compiler joins them.
  if (!haveOneCode(declarations)) return null;
  const { type } = declaration;
  const hasValues = getValues(getPropType(checker, symbol)) != null;
  if (!hasValues || !ts.isTypeReferenceNode(type)) {
    return toOneLine(type.getText());
  }
  // `Density` stands for a choice between fixed values, so this shows the values.
  const alias = checker.getTypeFromTypeNode(type).aliasSymbol;
  const [source] = alias?.declarations ?? [];
  const isAlias = source != null && ts.isTypeAliasDeclaration(source);
  return toOneLine((isAlias ? source.type : type).getText());
}

/** Returns the type of a prop as text. It leaves out the `undefined` of an optional prop. */
export function getTypeText(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
): string {
  const written = getWrittenType(checker, symbol);
  if (written != null) return written;
  const declared = checker.getTypeOfSymbol(symbol);
  const type = checker.getNonNullableType(declared);
  // `multiline` is `true` in one set of props and `false` in the other.
  if ((type.flags & ts.TypeFlags.BooleanLiteral) !== 0) return "boolean";
  const declaredText = checker.typeToString(declared, undefined, FORMAT);
  const values = getValues(type);
  // A name such as `ReactNode` says more than its ten members.
  if (values == null && declared.aliasSymbol != null) return declaredText;
  let text = values?.join(" | ");
  text ??= checker.typeToString(type, undefined, FORMAT);
  if (/\| null( \| undefined)?$/.test(declaredText)) text += " | null";
  return text.replaceAll(
    "ReactElement<unknown, string | JSXElementConstructor<any>>",
    "ReactElement",
  );
}

/**
 * Joins the types that a prop has in the sets of props: `string | null` with `exclusive` and
 * `readonly string[]` without it → `string | null | readonly string[]`.
 */
export function getJoinedType(
  checker: ts.TypeChecker,
  variants: ReadonlyArray<ts.Symbol>,
): string {
  const texts = new Set(variants.map((prop) => getTypeText(checker, prop)));
  if (texts.size === 1) return [...texts].join("");
  // Without brackets, the result of the first function would include the second function.
  return [...texts]
    .map((text) => (text.includes("=>") ? `(${text})` : text))
    .join(" | ");
}

/** Returns a prop with fixed values as a look, or null for every other prop. */
export function getLook(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
): ApiLook | null {
  const values = getValues(getPropType(checker, symbol));
  if (values == null || values.length < 2) return null;
  return { name: symbol.name, values };
}

/** Reads `button` from the React interface `ButtonHTMLAttributes`. */
function getElement(declaration: ts.Declaration): string | null {
  const { parent } = declaration;
  if (!ts.isInterfaceDeclaration(parent)) return null;
  const match = /^(\w+?)HTMLAttributes$/.exec(parent.name.text);
  const name = match?.[1]?.toLowerCase() ?? null;
  return name == null ? null : (TAGS[name] ?? name);
}

function isDeprecated(checker: ts.TypeChecker, symbol: ts.Symbol): boolean {
  return (
    symbol.getJsDocTags(checker).some(({ name }) => name === "deprecated") ||
    readDocs(checker, symbol).startsWith("Deprecated")
  );
}

/** Reads one set of props: the whole props type, or one member of a union. */
function readPropSet(checker: ts.TypeChecker, props: ts.Type): PropSet {
  const own = new Map<string, ts.Symbol>();
  const handlers: Array<ts.Symbol> = [];
  let tag: string | null = null;
  let takesElement = false;
  for (const symbol of checker.getPropertiesOfType(props)) {
    const [declaration] = symbol.declarations ?? [];
    const type = checker.getTypeOfSymbol(symbol);
    const isNever = (type.flags & ts.TypeFlags.Undefined) !== 0;
    if (declaration == null || isNever) continue;
    if (!OWN_FILE.test(declaration.getSourceFile().fileName)) {
      tag ??= getElement(declaration);
      takesElement = true;
      if (ELEMENT_HANDLERS.has(symbol.name)) handlers.push(symbol);
    } else if (!isDeprecated(checker, symbol)) own.set(symbol.name, symbol);
  }
  if (takesElement) tag ??= "html";
  return { own, handlers, tag };
}

/** Returns the value of a prop that takes only `true` or only `false`, or null for another prop. */
function getFixedBoolean(
  checker: ts.TypeChecker,
  symbol: ts.Symbol | null,
): boolean | null {
  if (symbol == null) return null;
  const type = getPropType(checker, symbol);
  if ((type.flags & ts.TypeFlags.BooleanLiteral) === 0) return null;
  return checker.typeToString(type) === "true";
}

/** Finds the prop that has another fixed boolean in each set, for example `multiline`. */
function findSwitchProp(
  checker: ts.TypeChecker,
  sets: ReadonlyArray<PropSet>,
): string | null {
  const [first] = sets;
  for (const name of first?.own.keys() ?? []) {
    const values = new Set(
      sets.map(({ own }) => getFixedBoolean(checker, own.get(name) ?? null)),
    );
    if (values.size === sets.length && !values.has(null)) return name;
  }
  return null;
}

/** Lists the native elements of a component: one, or one per set of props if they differ. */
function listElements(
  checker: ts.TypeChecker,
  props: ts.Type,
  sets: ReadonlyArray<PropSet>,
): ReadonlyArray<ApiElement> {
  const tags = new Set(sets.map(({ tag }) => tag));
  if (tags.size === 1) {
    const [tag] = tags;
    if (tag == null) return [];
    return [{ tag, switchProp: null, switchValue: false, onlyProps: [] }];
  }
  const switchProp = findSwitchProp(checker, sets);
  return sets.map((set): ApiElement => {
    const { own, tag } = set;
    const symbol = switchProp == null ? null : (own.get(switchProp) ?? null);
    const switchValue = getFixedBoolean(checker, symbol);
    if (tag == null || switchValue == null) {
      throw new Error(
        `${checker.typeToString(props)} takes different elements. Each member of the union needs an element and a boolean prop that picks it.`,
      );
    }
    const others = sets.filter((other) => other !== set);
    const onlyProps = [...own.keys()].filter((name) =>
      others.every((other) => !other.own.has(name)),
    );
    return { tag, switchProp, switchValue, onlyProps };
  });
}

/**
 * Splits the props of a component. The props of the packages and of Base UI are `own`. The many
 * props that React gives to every HTML element become one entry in `elements`.
 */
export function listProps(
  checker: ts.TypeChecker,
  parameter: ts.Symbol | null,
): PropList {
  if (parameter == null) return { own: [], elements: [], parts: [] };
  const own = new Map<string, OwnProp>();
  const parts = new Set<string>();
  const props = checker.getTypeOfSymbol(parameter);
  // `TextField` takes one of two sets of props, so every member of a union counts.
  const members = props.isUnion() ? props.types : [props];
  const sets = members.map((member) => readPropSet(checker, member));
  const elements = listElements(checker, props, sets);
  for (const set of sets) {
    // With one element, the note about its other props covers the handlers.
    const handlers = elements.length > 1 ? set.handlers : [];
    for (const symbol of [...set.own.values(), ...handlers]) {
      if (symbol.name === "classes") {
        for (const part of getPropType(checker, symbol).getProperties()) {
          parts.add(part.name);
        }
      }
      const isOptional = (symbol.flags & ts.SymbolFlags.Optional) !== 0;
      const known = own.get(symbol.name);
      const isRequired = !isOptional && (known?.isRequired ?? true);
      const variants = [...(known?.variants ?? []), symbol];
      own.set(symbol.name, { symbol, variants, isRequired });
    }
  }
  return { own: [...own.values()], elements, parts: [...parts] };
}
