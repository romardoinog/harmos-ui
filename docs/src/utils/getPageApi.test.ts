import { describe, expect, it, vi } from "vitest";

import referenceDoc from "../content/data-table/reference";
import sortingDoc from "../content/data-table/sorting";
import { API } from "../generated/api";
import {
  type ApiProp,
  type DataTablePageApi,
  type PageLink,
} from "../types/api.types";
import { getDataTableApi } from "./getDataTableApi";
import { getImportCode } from "./getImportCode";
import { getPageApi } from "./getPageApi";

const DATA_TABLE = "@romardoinog/harmos-ui-data-table";

/** A data table page without tables, for the names that the page lists. */
const NO_TABLES: DataTablePageApi = { tables: [], propPages: null };

function getProp(name: string, isRequired: boolean): ApiProp {
  return {
    name,
    type: "string",
    isRequired,
    defaultValue: null,
    description: "A comment.",
  };
}

describe("the API of a component page", () => {
  it("has no tables, no main component and no prop pages, and writes the import of its names", () => {
    const names = ["Modal"];

    const api = getPageApi(names, null);

    expect(api.tables).toEqual([]);
    expect(api.propPages).toBeNull();
    expect(api.main).toBeNull();
    expect(api.components.map(({ name }) => name)).toEqual(["Modal"]);
    expect(api.importCode).toBe(getImportCode(names, false));
  });

  it.each([
    [
      "Modal",
      "open",
      {
        label: "open",
        isRequired: true,
        description: "Whether it is open. The app keeps the state.",
      },
    ],
    [
      "Button",
      "fullWidth",
      {
        label: "fullWidth",
        isRequired: false,
        description: "Makes it as wide as its parent.",
      },
    ],
  ])(
    "gives a prop without a comment the text of the site: %s %s",
    (component, prop, info) => {
      const [first] = getPageApi([component], null).components;

      expect(first?.props.find(({ name }) => name === prop)).toMatchObject(
        info,
      );
    },
  );

  it("lists a hook as a function and not as a component", () => {
    const api = getPageApi(["useMediaQuery"], null);

    expect(api.functions.map(({ name }) => name)).toEqual(["useMediaQuery"]);
    expect(api.components).toEqual([]);
  });

  it("is empty for a page without names", () => {
    expect(getPageApi([], null)).toEqual({
      importCode: null,
      main: null,
      propPages: null,
      tables: [],
      components: [],
      functions: [],
    });
  });
});

describe("the Built with links of a component", () => {
  // No component of the package is built with `ListItemButton`, so `Button` stands in as one.
  it("link a component of a shared page to the slug of that page", async () => {
    const button = API.components.Button;
    if (button == null) throw new Error('The API has no component "Button".');
    vi.resetModules();
    vi.doMock("../generated/api", () => ({
      API: {
        ...API,
        components: {
          ...API.components,
          Button: { ...button, builtWith: ["ListItemButton"] },
        },
      },
    }));

    try {
      const fresh = await import("./getPageApi");
      const [component] = fresh.getPageApi(["Button"], null).components;

      expect(component?.builtWith).toEqual([
        { name: "ListItemButton", href: "/components/list#api-ListItemButton" },
      ]);
    } finally {
      vi.doUnmock("../generated/api");
      vi.resetModules();
    }
  });
});

describe("the API of a data table page", () => {
  it("has DataTable as the main component of the reference page, with links of only a slug and a title", () => {
    const api = getPageApi(referenceDoc.api, getDataTableApi(referenceDoc));

    expect(api.main?.name).toBe("DataTable");
    expect(api.components.map(({ name }) => name)).not.toContain("DataTable");

    const records = [api.propPages, ...api.tables.map(({ pages }) => pages)];
    expect(api.tables.length).toBeGreaterThan(0);
    for (const record of records) {
      const links = Object.values(record ?? {});
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        expect(Object.keys(link).sort()).toEqual(["slug", "title"]);
      }
    }
  });

  it("has no main component and no pages in its tables on a page that explains its names", () => {
    const api = getPageApi(sortingDoc.api, getDataTableApi(sortingDoc));

    expect(api.main).toBeNull();
    expect(api.propPages).toBeNull();
    expect(api.tables.length).toBeGreaterThan(0);
    expect(api.tables.filter(({ pages }) => pages != null)).toEqual([]);
    expect(api.importCode).toBe(getImportCode(sortingDoc.api, true));
  });

  it("labels the members of a type, keeps the text of the table and cuts each link to a slug and a title", () => {
    const page = { slug: "sorting", title: "Sorting", order: 1 };
    const pages: ReadonlyMap<string, PageLink> = new Map([["sort", page]]);

    const api = getPageApi([], {
      tables: [
        {
          id: "api-SortItem",
          title: "SortItem",
          description: "One column that sorts the table.",
          code: null,
          owner: "SortItem",
          members: [getProp("field", true), getProp("sort", false)],
          pages,
        },
      ],
      propPages: null,
    });

    expect(api.tables).toEqual([
      {
        id: "api-SortItem",
        title: "SortItem",
        description: "One column that sorts the table.",
        code: null,
        members: [
          { ...getProp("field", true), label: "field", isRequired: false },
          { ...getProp("sort", false), label: "sort?" },
        ],
        pages: { sort: { slug: "sorting", title: "Sorting" } },
      },
    ]);
  });

  it.each([
    ["a data table page", NO_TABLES, DATA_TABLE],
    ["a component page", null, "@romardoinog/harmos-ui"],
  ])("takes Toolbar from the package of %s", (_, dataTableApi, packageName) => {
    const { components } = getPageApi(["Toolbar"], dataTableApi);

    expect(components.map((component) => component.packageName)).toEqual([
      packageName,
    ]);
  });
});
