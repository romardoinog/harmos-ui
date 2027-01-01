/** One prop of a component, as `scripts/generateApi.ts` reads it from the types. */
export interface ApiProp {
  name: string;
  /** The type as text. A choice between fixed values lists every value. */
  type: string;
  isRequired: boolean;
  /** The default as code, for example `"medium"`. It is null if the code gives none. */
  defaultValue: string | null;
  description: string;
}

/** A prop with fixed values that a theme variant can match, for example `size`. */
export interface ApiLook {
  name: string;
  values: ReadonlyArray<string>;
}

/** A native element whose other props a component takes too. */
export interface ApiElement {
  /** The tag, for example `button`. `html` stands for an element that the types do not name. */
  tag: string;
  /** The boolean prop that picks this element, for example `multiline`. Null if there is no choice. */
  switchProp: string | null;
  /** The value of `switchProp` that picks this element. `false` also stands for a prop that is not set. */
  switchValue: boolean;
  /** The props that the component takes only with this element, for example `minRows`. */
  onlyProps: ReadonlyArray<string>;
}

/** Everything that the site shows about one component. */
export interface ApiComponent {
  name: string;
  description: string;
  packageName: string;
  props: ReadonlyArray<ApiProp>;
  /** Empty if the component takes no props of a native element. `TextField` has two elements. */
  elements: ReadonlyArray<ApiElement>;
  /** The keys of `classes`. */
  parts: ReadonlyArray<string>;
  looks: ReadonlyArray<ApiLook>;
  /** The name that `createTheme` knows, or null if the theme cannot change the component. */
  themeName: string | null;
  /** The documented components that its code imports, in import order. */
  builtWith: ReadonlyArray<string>;
}

/** A component without the names in `builtWith`, which a page holds as links. */
export type ApiComponentCore = Omit<ApiComponent, "builtWith">;

/** A hook or a function of the packages. */
export interface ApiFunction {
  name: string;
  description: string;
  packageName: string;
  signature: string;
}

/** An exported type of the data table, for example `SortModel`. */
export interface ApiType {
  name: string;
  description: string;
  /**
   * Empty for a type that is not an object with named members, for example a union of texts. A
   * union of interfaces lists the members that every case has.
   */
  members: ReadonlyArray<ApiProp>;
  /**
   * The declaration of a union, or of a type without members, for example
   * `type LogicOperator = "and" | "or"`.
   */
  code: string | null;
}

/**
 * The content of `src/generated/api.ts`. If both packages export the same name, the data table's
 * key has the package in front: `@romardoinog/harmos-ui-data-table/Toolbar`.
 */
export interface Api {
  components: Readonly<Record<string, ApiComponent>>;
  functions: Readonly<Record<string, ApiFunction>>;
  types: Readonly<Record<string, ApiType>>;
}

/** The page of the data table that explains a name. */
export interface PageLink {
  slug: string;
  title: string;
}

/** One table with names of the data table: props, column options, methods, events or a type. */
export interface ApiTable {
  /** The id of the heading. The id of a row starts with it. */
  id: string;
  title: string;
  description: string;
  /** The export that the names belong to, for example `DataTableColumn`. */
  owner: string;
  members: ReadonlyArray<ApiProp>;
  code: string | null;
  /** The pages that explain the names. Null on a page that explains them itself. */
  pages: ReadonlyMap<string, PageLink> | null;
}

/** The API of a data table page. */
export interface DataTablePageApi {
  tables: ReadonlyArray<ApiTable>;
  /** Set only on the page that lists every prop of `DataTable`: the page that explains each one. */
  propPages: ReadonlyMap<string, PageLink> | null;
}
