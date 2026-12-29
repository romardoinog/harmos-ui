import { describe, expect, it } from "vitest";

import { COMPONENT_DOCS } from "./componentDocs";
import { COMPONENT_PAGES_BY_GROUP } from "./pageGroups";

const RENAMED: ReadonlyArray<
  readonly [slug: string, oldTitle: string, newTitle: string]
> = [
  ["alert-dialog", "Alert dialog", "AlertDialog"],
  ["app-bar", "App bar", "AppBar"],
  ["aspect-ratio", "Aspect ratio", "AspectRatio"],
  ["bottom-navigation", "Bottom navigation", "BottomNavigation"],
  ["button-group", "Button group", "ButtonGroup"],
  ["click-away-listener", "Click-away listener", "ClickAwayListener"],
  ["code-block", "Code block", "CodeBlock"],
  ["context-menu", "Context menu", "ContextMenu"],
  ["date-picker", "Date picker", "DatePicker"],
  ["fab", "Floating action button", "Fab"],
  ["form-control", "Form control", "FormControl"],
  ["hover-card", "Hover card", "HoverCard"],
  ["icon-button", "Icon button", "IconButton"],
  ["image-list", "Image list", "ImageList"],
  ["input-otp", "Input OTP", "InputOTP"],
  ["message-scroller", "Message scroller", "MessageScroller"],
  ["native-select", "Native select", "NativeSelect"],
  ["navigation-menu", "Navigation menu", "NavigationMenu"],
  ["number-field", "Number field", "NumberField"],
  ["radio-group", "Radio group", "RadioGroup"],
  ["scroll-area", "Scroll area", "ScrollArea"],
  ["speed-dial", "Speed dial", "SpeedDial"],
  ["svg-icon", "SVG icon", "SvgIcon"],
  ["table-pagination", "Table pagination", "TablePagination"],
  ["text-field", "Text field", "TextField"],
  ["textarea-autosize", "Textarea autosize", "TextareaAutosize"],
  ["toggle-button", "Toggle button", "ToggleButton"],
  ["transfer-list", "Transfer list", "TransferList"],
];

const SLUGS_BEFORE: ReadonlyArray<string> = [
  "accordion",
  "alert",
  "alert-dialog",
  "app-bar",
  "aspect-ratio",
  "attachment",
  "autocomplete",
  "avatar",
  "backdrop",
  "badge",
  "bottom-navigation",
  "box",
  "breadcrumbs",
  "bubble",
  "button",
  "button-group",
  "calendar",
  "card",
  "carousel",
  "checkbox",
  "chip",
  "click-away-listener",
  "code-block",
  "collapsible",
  "command",
  "container",
  "context-menu",
  "date-picker",
  "dialog",
  "direction",
  "divider",
  "drawer",
  "empty",
  "fab",
  "form-control",
  "grid",
  "hover-card",
  "icon-button",
  "image-list",
  "input-otp",
  "item",
  "kbd",
  "label",
  "link",
  "list",
  "marker",
  "masonry",
  "menu",
  "menubar",
  "message",
  "message-scroller",
  "modal",
  "native-select",
  "navigation-menu",
  "no-ssr",
  "number-field",
  "pagination",
  "paper",
  "popover",
  "popper",
  "portal",
  "progress",
  "questionnaire",
  "radio-group",
  "rating",
  "resizable",
  "scroll-area",
  "select",
  "sidebar",
  "skeleton",
  "slider",
  "snackbar",
  "speed-dial",
  "stack",
  "stepper",
  "svg-icon",
  "switch",
  "table",
  "table-pagination",
  "tabs",
  "text-field",
  "textarea-autosize",
  "timeline",
  "toggle-button",
  "tooltip",
  "trace",
  "transfer-list",
  "transitions",
  "typography",
  "use-media-query",
];

describe("COMPONENT_DOCS", () => {
  it("no title holds a space", () => {
    expect(
      COMPONENT_DOCS.filter((doc) => doc.title.includes(" ")).map(
        (doc) => doc.title,
      ),
    ).toEqual([]);
  });

  it.each(RENAMED)(
    "gives %s the alias %s and title %s",
    (slug, oldTitle, newTitle) => {
      const doc = COMPONENT_DOCS.find((entry) => entry.slug === slug);

      expect(doc).toBeDefined();
      expect(doc?.title).toBe(newTitle);
      expect(doc?.aliases).toEqual([oldTitle]);
    },
  );

  it("gives the other 62 pages no aliases", () => {
    const renamedSlugs = new Set(RENAMED.map(([slug]) => slug));
    const others = COMPONENT_DOCS.filter((doc) => !renamedSlugs.has(doc.slug));

    expect(others.length).toBe(62);
    expect(
      others
        .filter((doc) => (doc.aliases ?? []).length > 0)
        .map((doc) => doc.slug),
    ).toEqual([]);
  });

  it("keeps the slugs from before the change", () => {
    expect([...COMPONENT_DOCS.map((doc) => doc.slug)].sort()).toEqual(
      SLUGS_BEFORE,
    );
  });

  it("orders TextareaAutosize before TextField in the Inputs group", () => {
    const titles =
      COMPONENT_PAGES_BY_GROUP.find(
        (entry) => entry.group === "Inputs",
      )?.docs.map((doc) => doc.title) ?? [];

    expect(titles).toContain("TextareaAutosize");
    expect(titles).toContain("TextField");
    expect(titles.indexOf("TextareaAutosize")).toBeLessThan(
      titles.indexOf("TextField"),
    );
  });
});
