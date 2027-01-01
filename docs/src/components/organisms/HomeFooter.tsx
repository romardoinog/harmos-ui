import { type ReactElement, useId } from "react";
import { IconButton, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import {
  AUTHOR,
  COPYRIGHT_YEAR,
  LINKEDIN,
  REPOSITORY,
  TAGLINE,
} from "../../constants/site";
import { NAV_CATEGORIES } from "../../content/navCategories";
import {
  COMPONENT_PAGES_BY_GROUP,
  DATA_TABLE_PAGES_BY_SECTION,
} from "../../content/pageGroups";
import { getPageLink } from "../../utils/getPageLink";
import { getSlug } from "../../utils/getSlug";
import { toTitleCase } from "../../utils/toTitleCase";
import GitHubIcon from "../atoms/GitHubIcon";
import LinkedInIcon from "../atoms/LinkedInIcon";
import { FooterBrand } from "../molecules/PageFooter";
import PageLinks, { type PageLinksProps } from "../molecules/PageLinks";

const GUIDE_LINKS =
  NAV_CATEGORIES.find(({ key }) => key === "guides")?.pages ?? [];

// An empty slug is the overview page itself. Every other slug is the id of a heading on that page.
const OVERVIEW_LINK = { slug: "", title: "Overview" };

const COMPONENT_LINKS = [
  OVERVIEW_LINK,
  ...COMPONENT_PAGES_BY_GROUP.map(({ group }) => ({
    slug: getSlug(group),
    title: group,
  })),
];

const DATA_TABLE_LINKS = [
  OVERVIEW_LINK,
  ...DATA_TABLE_PAGES_BY_SECTION.map(({ title }) => ({
    slug: getSlug(title),
    title,
  })),
];

const renderGuideLink = (slug: string) => (
  <Link {...getPageLink("guide", slug)} />
);

const renderComponentLink = (slug: string) => (
  <Link {...getPageLink("overview", "components")} hash={slug} />
);

const renderDataTableLink = (slug: string) => (
  <Link {...getPageLink("overview", "data-table")} hash={slug} />
);

interface FooterColumnProps extends Pick<PageLinksProps, "docs"> {
  title: string;
  /** Returns the router link of an entry. */
  renderLink: (slug: string) => ReactElement;
}

const FooterColumn = ({ title, docs, renderLink }: FooterColumnProps) => {
  const titleId = useId();

  return (
    <nav aria-labelledby={titleId} className="flex flex-col gap-4">
      <Typography
        id={titleId}
        variant="subtitle1"
        render={<h2 />}
        className="font-semibold"
      >
        {toTitleCase(title)}
      </Typography>
      <PageLinks docs={docs} renderLink={renderLink} layout="paired" />
    </nav>
  );
};

/** The footer of the start page: the brand with its social links, the links to each part of the site, and the copyright. */
export default function HomeFooter() {
  return (
    <footer className="px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-[100rem]">
        {/* Three sections of two columns need about 1000px, so the brand stands beside them only from `xl`. */}
        <div className="flex flex-col gap-10 xl:flex-row xl:justify-between">
          <div className="flex flex-col items-start gap-3">
            <FooterBrand size="large" className="font-semibold text-accent" />
            <Typography variant="body1" color="muted">
              {TAGLINE}
            </Typography>
            <div className="flex gap-2">
              <IconButton
                aria-label={`Open ${REPOSITORY.name} on GitHub`}
                size="small"
                render={<a href={REPOSITORY.href} />}
              >
                <GitHubIcon />
              </IconButton>
              <IconButton
                aria-label={`Open the LinkedIn profile of ${AUTHOR}`}
                size="small"
                render={<a href={LINKEDIN} />}
              >
                <LinkedInIcon />
              </IconButton>
            </div>
          </div>
          {/* `text-accent` is cobalt. Each selector names the element, so it wins over the hover colour and the text size that `PageLinks` sets on the element itself. The gap between the sections grows with the window, so the three sections keep one row at 1024px and at 1280px. */}
          <div className="flex flex-col gap-8 sm:flex-row sm:flex-wrap sm:gap-x-6 xl:gap-x-10 min-[90rem]:gap-x-16 [&_a:hover]:text-accent [&_ul]:text-base">
            <FooterColumn
              title="Guides"
              docs={GUIDE_LINKS}
              renderLink={renderGuideLink}
            />
            <FooterColumn
              title="Components"
              docs={COMPONENT_LINKS}
              renderLink={renderComponentLink}
            />
            <FooterColumn
              title="Data table"
              docs={DATA_TABLE_LINKS}
              renderLink={renderDataTableLink}
            />
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-4 text-[0.6875rem] text-muted sm:flex-row sm:justify-between">
          <p className="uppercase">
            {`© ${COPYRIGHT_YEAR} HARMOS UI. All rights reserved.`}
          </p>
          <p>
            made by <span className="uppercase">{AUTHOR}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
