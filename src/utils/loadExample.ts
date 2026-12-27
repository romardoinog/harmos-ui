import { type ComponentType } from "react";

const components = import.meta.glob<ComponentType>("../examples/**/*.tsx", {
  import: "default",
});
const codes = import.meta.glob<string>("../examples/**/*.tsx", {
  import: "default",
  query: "?raw",
});

/** An example: the component that runs, and the text of its file. */
interface LoadedExample {
  Component: ComponentType;
  code: string;
}

const cache = new Map<string, Promise<LoadedExample>>();

async function load(path: string): Promise<LoadedExample> {
  const loadComponent = components[path];
  const loadCode = codes[path];
  if (loadComponent == null || loadCode == null) {
    throw new Error(`There is no example at ${path}`);
  }
  try {
    const [Component, code] = await Promise.all([loadComponent(), loadCode()]);
    return { Component, code: code.trimEnd() };
  } catch (error) {
    // Without this, each later call would get the same failed promise.
    cache.delete(path);
    throw error;
  }
}

/**
 * Loads an example. It returns the same promise for the same file until the load fails, and the
 * next call after a failure loads again. Keep the promise in state, and do not call this function
 * on each render: `use` renders again after a failure, so the calls would load without an end.
 */
export function loadExample(folder: string, file: string) {
  const path = `../examples/${folder}/${file}.tsx`;
  const example = cache.get(path) ?? load(path);
  cache.set(path, example);
  return example;
}
