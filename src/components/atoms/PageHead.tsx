interface PageHeadProps {
  /** The name of the page, without the name of the site. */
  title: string;
  /** One or two sentences for a search engine. Code can be in backticks. */
  description: string;
}

/** Sets the title and the description of a page. React moves both into the `head`. */
export default function PageHead({ title, description }: PageHeadProps) {
  return (
    <>
      <title>{`${title} | HARMOS UI`}</title>
      <meta name="description" content={description.replaceAll("`", "")} />
    </>
  );
}
