const codes = import.meta.glob<string>(
  // The tests of the examples do not belong in the built site.
  ["../examples/**/*.tsx", "!../examples/**/*.test.tsx"],
  { import: "default", query: "?raw" },
);

/** Loads the text of the file of an example. `folder` is the folder inside `src/examples`. */
export async function loadExampleCode(
  folder: string,
  file: string,
): Promise<string> {
  const path = `../examples/${folder}/${file}.tsx`;
  const loadCode = codes[path];
  if (loadCode == null) throw new Error(`There is no example at ${path}`);
  return (await loadCode()).trimEnd();
}
