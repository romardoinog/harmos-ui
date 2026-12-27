import { type ComponentType } from "react";

const components = import.meta.glob<ComponentType>("../examples/**/*.tsx", {
  import: "default",
});
const codes = import.meta.glob<string>("../examples/**/*.tsx", {
  import: "default",
  query: "?raw",
});

/** An example: the component that runs, and the text of its file. */
export interface LoadedExample {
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
  const [Component, code] = await Promise.all([loadComponent(), loadCode()]);
  return { Component, code: code.trimEnd() };
}

/**
 * Loads an example. It returns the same promise for the same file, because React's `use` needs
 * one stable promise per example.
 */
export function loadExample(folder: string, file: string) {
  const path = `../examples/${folder}/${file}.tsx`;
  const example = cache.get(path) ?? load(path);
  cache.set(path, example);
  return example;
}
