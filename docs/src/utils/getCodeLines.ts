import { generate, parse } from "sugar-high/core";
import { lang, languages } from "sugar-high/lang";

/** One coloured piece of a line of code. */
export interface CodeToken {
  text: string;
  /** The kind of the token, for example `keyword`. */
  kind: string;
}

/** Splits code into lines of coloured tokens. An unknown language stays plain. */
export function getCodeLines(
  code: string,
  language: string,
): ReadonlyArray<ReadonlyArray<CodeToken>> {
  const id = lang(language) ?? "plaintext";
  const config = languages.find((entry) => entry.id === id)?.config;
  return generate(parse(code, config)).map((line) =>
    line.children.map((token) => ({
      text: token.children.map(({ value }) => value).join(""),
      kind: token.tokenType,
    })),
  );
}
