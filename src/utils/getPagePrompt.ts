/** Writes the prompt that hands a page to an AI agent: one instruction, then the Markdown of the page. */
export function getPagePrompt(title: string, markdown: string): string {
  return `Here is the page "${title}" of the Harmos UI documentation. Read it, and use it to answer my questions and to write code.\n\n${markdown}`;
}
