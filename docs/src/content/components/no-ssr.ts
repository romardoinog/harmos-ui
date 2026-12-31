import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "no-ssr",
  title: "NoSsr",
  group: "Utilities",
  summary:
    "`NoSsr` renders its children only in the browser. Use it in an app with server rendering, for a part that needs `window`. An app without a server does not need it.",
  api: ["NoSsr"],
  examples: [
    {
      file: "BrowserValue",
      title: "A value of the browser",
      text: "If the children read `window` or `navigator`, pass a function. The server never calls the function, so the function cannot fail there.",
    },
    {
      file: "WithFallback",
      title: "Fallback",
      text: "The server sends the `fallback`, and the browser replaces it. Give it the size of the content, so that the page does not move. This site loads each example only in the browser, so you see only the content.",
    },
  ],
} satisfies ComponentDoc;
