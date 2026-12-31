import { describe, expect, it } from "vitest";

import manifest from "../../package.json" with { type: "json" };
import * as entry from "../index";

import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const PACKAGE = resolve(import.meta.dirname, "../..");

/**
 * The names that an app imports from "@romardoinog/harmos-ui". Types do not exist at run time, so
 * this list leaves them out.
 *
 * If you add a component on purpose, add each name that `src/index.ts` exports for it. A name that
 * leaves this list breaks the apps that import it.
 */
const ENTRY_NAMES = [
  "Accordion",
  "AccordionActions",
  "AccordionItem",
  "Alert",
  "AlertDialog",
  "AlertTitle",
  "AppBar",
  "AspectRatio",
  "Attachment",
  "AttachmentGroup",
  "Autocomplete",
  "Avatar",
  "AvatarGroup",
  "Backdrop",
  "Badge",
  "BottomNavigation",
  "BottomNavigationAction",
  "Box",
  "Breadcrumbs",
  "Bubble",
  "BubbleGroup",
  "Button",
  "ButtonGroup",
  "Calendar",
  "Card",
  "CardActionArea",
  "CardActions",
  "CardContent",
  "CardHeader",
  "CardMedia",
  "Carousel",
  "Checkbox",
  "Chip",
  "CircularProgress",
  "ClickAwayListener",
  "CodeBlock",
  "Collapse",
  "Collapsible",
  "Command",
  "CommandDialog",
  "Container",
  "ContextMenu",
  "DatePicker",
  "Dialog",
  "DialogActions",
  "DialogClose",
  "DialogContent",
  "DialogContentText",
  "DialogTitle",
  "DirectionProvider",
  "Divider",
  "Drawer",
  "DrawerClose",
  "Empty",
  "Fab",
  "Fade",
  "FormControl",
  "FormControlLabel",
  "FormGroup",
  "Grid",
  "Grow",
  "HoverCard",
  "IconButton",
  "ImageList",
  "ImageListItem",
  "InputOTP",
  "Item",
  "ItemGroup",
  "Kbd",
  "KbdGroup",
  "Label",
  "LinearProgress",
  "Link",
  "List",
  "ListItem",
  "ListItemAvatar",
  "ListItemButton",
  "ListItemIcon",
  "ListItemText",
  "ListSubheader",
  "Marker",
  "Masonry",
  "Menu",
  "MenuCheckboxItem",
  "MenuItem",
  "Menubar",
  "MenubarMenu",
  "Message",
  "MessageGroup",
  "MessageScroller",
  "MessageScrollerItem",
  "Modal",
  "NativeSelect",
  "NavigationMenu",
  "NavigationMenuItem",
  "NavigationMenuLink",
  "NoSsr",
  "NumberField",
  "Pagination",
  "Paper",
  "Popover",
  "Popper",
  "Portal",
  "Questionnaire",
  "Radio",
  "RadioGroup",
  "Rating",
  "ResizableGroup",
  "ResizableHandle",
  "ResizablePanel",
  "ScrollArea",
  "Select",
  "Sidebar",
  "SidebarGroup",
  "SidebarInset",
  "SidebarItem",
  "SidebarProvider",
  "SidebarTrigger",
  "Skeleton",
  "Slide",
  "Slider",
  "SnackbarProvider",
  "SpeedDial",
  "SpeedDialAction",
  "Stack",
  "Step",
  "Stepper",
  "SubMenu",
  "SvgIcon",
  "Switch",
  "Tab",
  "TabPanel",
  "Table",
  "TableBody",
  "TableCell",
  "TableContainer",
  "TableFooter",
  "TableHead",
  "TablePagination",
  "TableRow",
  "TableSortLabel",
  "Tabs",
  "TextField",
  "TextareaAutosize",
  "ThemeProvider",
  "Timeline",
  "TimelineItem",
  "ToggleButton",
  "ToggleButtonGroup",
  "Toolbar",
  "Tooltip",
  "Trace",
  "TraceItem",
  "TransferList",
  "Typography",
  "Zoom",
  "createPart",
  "createStyles",
  "createTheme",
  "useDirection",
  "useMediaQuery",
  "useSidebar",
  "useSlotClasses",
  "useSnackbar",
  "useThemeProps",
];

/**
 * The subpaths of the package and the built files behind them.
 *
 * A new component needs no row here, because `./*` serves it. If you add a subpath on purpose, add
 * its row. A row that leaves this list breaks the apps that import from it.
 */
const SUBPATHS = {
  ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
  "./styles.css": "./styles.css",
  "./baseline.css": "./baseline.css",
  "./theme": {
    types: "./dist/theme/ThemeProvider.d.ts",
    default: "./dist/theme/ThemeProvider.js",
  },
  "./createTheme": {
    types: "./dist/theme/createTheme.d.ts",
    default: "./dist/theme/createTheme.js",
  },
  "./createStyles": {
    types: "./dist/theme/createStyles.d.ts",
    default: "./dist/theme/createStyles.js",
  },
  "./createPart": {
    types: "./dist/theme/createPart.d.ts",
    default: "./dist/theme/createPart.js",
  },
  "./useThemeProps": {
    types: "./dist/theme/useThemeProps.d.ts",
    default: "./dist/theme/useThemeProps.js",
  },
  "./useSlotClasses": {
    types: "./dist/theme/useSlotClasses.d.ts",
    default: "./dist/theme/useSlotClasses.js",
  },
  "./components": {
    types: "./dist/theme/components.d.ts",
    default: "./dist/theme/components.js",
  },
  "./types": {
    types: "./dist/theme/types.d.ts",
    default: "./dist/theme/types.js",
  },
  "./icons": {
    types: "./dist/utils/icons.d.ts",
    default: "./dist/utils/icons.js",
  },
  "./*": {
    types: "./dist/components/*.d.ts",
    default: "./dist/components/*.js",
  },
};

/**
 * The names that `./*` serves, for example "@romardoinog/harmos-ui/Button".
 *
 * If you add a component file on purpose, add its name. A name that leaves this list breaks the
 * apps that import from its path.
 */
const COMPONENT_SUBPATHS = [
  "Accordion",
  "Alert",
  "AlertDialog",
  "AppBar",
  "AspectRatio",
  "Attachment",
  "Autocomplete",
  "Avatar",
  "Backdrop",
  "Badge",
  "BottomNavigation",
  "Box",
  "Breadcrumbs",
  "Bubble",
  "Button",
  "ButtonGroup",
  "Calendar",
  "Card",
  "Carousel",
  "Checkbox",
  "Chip",
  "CircularProgress",
  "ClickAwayListener",
  "CodeBlock",
  "Collapsible",
  "Command",
  "Container",
  "ContextMenu",
  "DatePicker",
  "Dialog",
  "DirectionProvider",
  "Divider",
  "Drawer",
  "Empty",
  "Fab",
  "FormControl",
  "Grid",
  "HoverCard",
  "IconButton",
  "ImageList",
  "InputOTP",
  "Item",
  "Kbd",
  "Label",
  "LinearProgress",
  "Link",
  "List",
  "Marker",
  "Masonry",
  "Menu",
  "Menubar",
  "Message",
  "MessageScroller",
  "Modal",
  "NativeSelect",
  "NavigationMenu",
  "NoSsr",
  "NumberField",
  "Pagination",
  "Paper",
  "Popover",
  "Popper",
  "Portal",
  "Questionnaire",
  "RadioGroup",
  "Rating",
  "Resizable",
  "ScrollArea",
  "Select",
  "Sidebar",
  "SidebarItem",
  "Skeleton",
  "Slider",
  "Snackbar",
  "SpeedDial",
  "Stack",
  "Stepper",
  "SvgIcon",
  "Switch",
  "Table",
  "TablePagination",
  "Tabs",
  "TextField",
  "TextareaAutosize",
  "Timeline",
  "ToggleButton",
  "Tooltip",
  "Trace",
  "TransferList",
  "Transitions",
  "Typography",
  "useMediaQuery",
];

/**
 * The files of `src` that the build turns into one JavaScript file and one type file each.
 *
 * If you add a component or another source file on purpose, add its path.
 */
const SOURCE_FILES = [
  "components/Accordion.tsx",
  "components/Alert.tsx",
  "components/AlertDialog.tsx",
  "components/AppBar.tsx",
  "components/AspectRatio.tsx",
  "components/Attachment.tsx",
  "components/Autocomplete.tsx",
  "components/Avatar.tsx",
  "components/Backdrop.tsx",
  "components/Badge.tsx",
  "components/BottomNavigation.tsx",
  "components/Box.tsx",
  "components/Breadcrumbs.tsx",
  "components/Bubble.tsx",
  "components/Button.tsx",
  "components/ButtonGroup.tsx",
  "components/Calendar.tsx",
  "components/Card.tsx",
  "components/Carousel.tsx",
  "components/Checkbox.tsx",
  "components/Chip.tsx",
  "components/CircularProgress.tsx",
  "components/ClickAwayListener.tsx",
  "components/CodeBlock.tsx",
  "components/Collapsible.tsx",
  "components/Command.tsx",
  "components/Container.tsx",
  "components/ContextMenu.tsx",
  "components/DatePicker.tsx",
  "components/Dialog.tsx",
  "components/DirectionProvider.tsx",
  "components/Divider.tsx",
  "components/Drawer.tsx",
  "components/Empty.tsx",
  "components/Fab.tsx",
  "components/FormControl.tsx",
  "components/Grid.tsx",
  "components/HoverCard.tsx",
  "components/IconButton.tsx",
  "components/ImageList.tsx",
  "components/InputOTP.tsx",
  "components/Item.tsx",
  "components/Kbd.tsx",
  "components/Label.tsx",
  "components/LinearProgress.tsx",
  "components/Link.tsx",
  "components/List.tsx",
  "components/Marker.tsx",
  "components/Masonry.tsx",
  "components/Menu.tsx",
  "components/Menubar.tsx",
  "components/Message.tsx",
  "components/MessageScroller.tsx",
  "components/Modal.tsx",
  "components/NativeSelect.tsx",
  "components/NavigationMenu.tsx",
  "components/NoSsr.tsx",
  "components/NumberField.tsx",
  "components/Pagination.tsx",
  "components/Paper.tsx",
  "components/Popover.tsx",
  "components/Popper.tsx",
  "components/Portal.tsx",
  "components/Questionnaire.tsx",
  "components/RadioGroup.tsx",
  "components/Rating.tsx",
  "components/Resizable.tsx",
  "components/ScrollArea.tsx",
  "components/Select.tsx",
  "components/Sidebar.tsx",
  "components/SidebarItem.tsx",
  "components/Skeleton.tsx",
  "components/Slider.tsx",
  "components/Snackbar.tsx",
  "components/SpeedDial.tsx",
  "components/Stack.tsx",
  "components/Stepper.tsx",
  "components/SvgIcon.tsx",
  "components/Switch.tsx",
  "components/Table.tsx",
  "components/TablePagination.tsx",
  "components/Tabs.tsx",
  "components/TextField.tsx",
  "components/TextareaAutosize.tsx",
  "components/Timeline.tsx",
  "components/ToggleButton.tsx",
  "components/Tooltip.tsx",
  "components/Trace.tsx",
  "components/TransferList.tsx",
  "components/Transitions.tsx",
  "components/Typography.tsx",
  "components/useMediaQuery.tsx",
  "hooks/useCalendarMonth.ts",
  "hooks/useCalendarValue.ts",
  "hooks/useCarouselScroll.ts",
  "hooks/useFormValue.ts",
  "hooks/useKeptFocus.ts",
  "hooks/useQuestionnaire.ts",
  "hooks/useSharedRef.ts",
  "hooks/useSidebarState.ts",
  "hooks/useTabsFit.ts",
  "index.ts",
  "theme/ThemeContext.ts",
  "theme/ThemeProvider.tsx",
  "theme/components.ts",
  "theme/createPart.ts",
  "theme/createStyles.ts",
  "theme/createTheme.ts",
  "theme/types.ts",
  "theme/useSlotClasses.ts",
  "theme/useThemeProps.ts",
  "utils/AttachmentText.tsx",
  "utils/AutocompleteBox.tsx",
  "utils/AutocompleteOptions.tsx",
  "utils/ButtonBase.tsx",
  "utils/ButtonGroupContext.ts",
  "utils/CarouselControls.tsx",
  "utils/CodeBlockArea.tsx",
  "utils/CodeBlockCopyButton.tsx",
  "utils/CommandList.tsx",
  "utils/DatePickerParts.tsx",
  "utils/MessageScrollerPosition.ts",
  "utils/QuestionnaireOptions.tsx",
  "utils/SidebarContext.ts",
  "utils/carouselMeasures.ts",
  "utils/classes.ts",
  "utils/dialogStyles.ts",
  "utils/field.tsx",
  "utils/getOptionKey.ts",
  "utils/getPaginationItems.ts",
  "utils/getPlacement.ts",
  "utils/getResponsiveVars.ts",
  "utils/icons.tsx",
  "utils/ignoreClosingClick.ts",
  "utils/isBlank.ts",
  "utils/joinClasses.ts",
  "utils/sidebarStyles.ts",
  "utils/toShortSize.ts",
  "utils/toSpacing.ts",
  "utils/useCloseWhenDisabled.ts",
];

/** Lists the files of `src` by the rule of `scripts/buildPackages.ts`: all but the tests. */
const getSourceFiles = () =>
  readdirSync(join(PACKAGE, "src"), { recursive: true, encoding: "utf8" })
    .filter(
      (file) =>
        /\.tsx?$/.test(file) &&
        !file.includes("__tests__") &&
        !file.includes(".test."),
    )
    .sort();

const withoutExtension = (file: string) => file.replace(/\.tsx?$/, "");

/** Tells if a target of `exports` is a file of the package, or a file that the build writes. */
function hasSource(target: string) {
  if (!target.startsWith("./dist/")) return existsSync(join(PACKAGE, target));
  const built = target.replace("./dist/", "").replace(/(\.d\.ts|\.js)$/, "");
  return getSourceFiles().map(withoutExtension).includes(built);
}

describe("the entry of the package", () => {
  it("exports exactly the listed names", () => {
    expect(Object.keys(entry).sort()).toEqual(ENTRY_NAMES);
  });
});

describe("the subpaths of the package", () => {
  it("are exactly the listed ones, each with its files", () => {
    expect(manifest.exports).toEqual(SUBPATHS);
  });

  it("each have a source file", () => {
    const targets = Object.values(manifest.exports)
      .flatMap((target) =>
        typeof target === "string" ? [target] : Object.values(target),
      )
      .filter((target) => !target.includes("*"));

    expect(targets.filter((target) => !hasSource(target))).toEqual([]);
  });

  it("serve exactly the listed components by name", () => {
    const names = getSourceFiles()
      .filter((file) => /^components\/[^/]+$/.test(file))
      .map((file) => withoutExtension(file).replace("components/", ""))
      .sort();

    expect(names).toEqual(COMPONENT_SUBPATHS);
  });
});

describe("the build of the package", () => {
  it("takes exactly the listed source files", () => {
    expect(getSourceFiles()).toEqual(SOURCE_FILES);
  });
});
