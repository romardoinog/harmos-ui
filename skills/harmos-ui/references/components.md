# Components of HARMOS UI

Every name in brackets is an export of `@romardoinog/harmos-ui`. The first one is the main one.

## Inputs

- **Autocomplete** (`Autocomplete`): A field that filters a long list while a person types. The person must select one of the options. For a short list, use `Select`.
- **Button** (`Button`): A button starts an action, for example Save or Delete. For a button with only an icon, use `IconButton`.
- **ButtonGroup** (`ButtonGroup`): A button group joins related buttons in one block. Each button starts its own action. If a button must stay selected, use `ToggleButtonGroup`.
- **Calendar** (`Calendar`): A calendar shows a month of days on the page. Use it to select one date or a range. For a field that opens a calendar, use `DatePicker`.
- **Checkbox** (`Checkbox`, `FormControlLabel`, `FormGroup`): Use a checkbox to let a person select several items or accept a rule. For a setting that has an immediate effect, use `Switch`. For one selection from a few options, use `RadioGroup`.
- **DatePicker** (`DatePicker`): A date picker is a field that opens a calendar, where a person selects a date or a range. Use it in a form. For a calendar that stays on the page, use `Calendar`.
- **Fab** (`Fab`): A floating action button is a round button above the page that starts the main action of a screen. Use one per screen. For several actions in one floating button, use `SpeedDial`.
- **FormControl** (`FormControl`, `FormControlLabel`, `FormGroup`): A form control gives a group of checkboxes, radio buttons or switches one label, one help text and one error state. `TextField`, `Select`, `Autocomplete` and `NumberField` already have these parts.
- **IconButton** (`IconButton`): An icon button shows only an icon. If people know the icon well and the space is small, use this button, for example in a toolbar. If the action needs a text, use `Button`.
- **InputOTP** (`InputOTP`): `InputOTP` is a field for a one-time code, with one box per character. A person can type the code or paste it. For a password or other text, use `TextField`.
- **Label** (`Label`): A label is the name of a control, and `htmlFor` links them. A click on the label also goes to the control. Fields such as `TextField` and `Select` have their own `label`, and `FormControlLabel` puts a text next to a checkbox or a switch.
- **NativeSelect** (`NativeSelect`): A native select is a field with the select list of the browser. Use it for a form that a person completes on a phone, because the phone shows its own picker. To choose several options, or for a list with the look of the app, use `Select`.
- **NumberField** (`NumberField`): A number field is a field for a number, with one button to decrease it and one to increase it. If the exact number is less important, use `Slider`. For a phone number or a code, use `TextField`.
- **Questionnaire** (`Questionnaire`): A questionnaire shows a few questions, one at a time, with the buttons to go back, skip and submit. Use it for a short survey or the first steps of an app. For steps with your own content, use `Stepper`.
- **RadioGroup** (`RadioGroup`, `Radio`): A radio group shows all its options, and a person chooses one of them. For more than about five options, use `Select`. To choose several options, use `Checkbox`.
- **Rating** (`Rating`): A rating is a score in stars. A person gives a score with it, or reads a score with `readOnly`. For a number from a wide range, use `Slider`.
- **Select** (`Select`): A select is a field where a person chooses from a short list. For a long list, use `Autocomplete`. If there are only a few options and space to show them, use `RadioGroup`.
- **Slider** (`Slider`): A person moves the thumb of a slider to choose a number from a range. If the place in the range is more important than the exact number, use a slider. For an exact number, use `NumberField`.
- **Switch** (`Switch`): A switch enables or disables one setting immediately. If the choice applies only after a person sends the form, use `Checkbox`.
- **TextareaAutosize** (`TextareaAutosize`): `TextareaAutosize` is a text area that grows with its text. It has no look of its own. Use it to build your own field. For a field with a label and an error state, use `TextField` with `multiline`.
- **TextField** (`TextField`): A text field is a field for text, with its label, help text and error state. For a number with steps, use `NumberField`. To choose from a list, use `Select` or `Autocomplete`.
- **ToggleButton** (`ToggleButtonGroup`, `ToggleButton`): A toggle button stays on or off after a click. Use it alone or in a group, for example for the views of a list. For buttons that each start an action, use `ButtonGroup`. For the parts of a page, use `Tabs`.
- **TransferList** (`TransferList`): A transfer list shows two lists. A person chooses items and moves them from one list to the other. If the person must see the chosen items and the other items, use it. If the space is small, use `Autocomplete` with `multiple`.

## Data display

- **Avatar** (`Avatar`, `AvatarGroup`): An avatar shows a person or a team as a small picture, initials or an icon. Use it in lists, comments and menus.
- **Badge** (`Badge`): A badge puts a count or a dot on the corner of its child, for example the number of new messages on an icon. For a separate word, use `Chip`.
- **Chip** (`Chip`): A chip is a short word for a state, a filter or a selected item. For an action, use `Button`. For a count on an icon, use `Badge`.
- **CodeBlock** (`CodeBlock`): A code block shows code with a copy button, and can also show a title and line numbers. It keeps the line breaks and spaces of the code. For one key of the keyboard, use `Kbd`.
- **Divider** (`Divider`): A divider is a thin line between two parts of a page. If empty space already separates the parts, do not use the line.
- **Empty** (`Empty`): `Empty` tells a person why a place has no content yet, for example an empty list, and what they can do. For an error or a warning, use `Alert`. While the content loads, use `Skeleton`.
- **Item** (`Item`, `ItemGroup`): An item is a row with a picture, a title, a text and actions, and it works alone or in an `ItemGroup`. For many short rows, for example a menu of settings, use `List`. For longer content with its own parts, use `Card`.
- **Kbd** (`Kbd`, `KbdGroup`): `Kbd` shows a key of the keyboard, for example in a list of shortcuts. It shows the key only, so the app must listen to the keyboard. For code, use `CodeBlock`.
- **List** (`List`, `ListItem`, `ListItemButton`, `ListItemText`, `ListItemIcon`, `ListItemAvatar`, `ListSubheader`): A list shows items of the same kind below each other, for example messages, people or settings. For items with several columns, use `Table`.
- **SvgIcon** (`SvgIcon`): `SvgIcon` uses the path of your own icon to make a component with a size and a colour. HARMOS UI has no icon set. For common icons, use a library, for example `lucide-react`.
- **Table** (`Table`, `TableContainer`, `TableHead`, `TableBody`, `TableFooter`, `TableRow`, `TableCell`, `TableSortLabel`): A table shows rows and columns that a person compares. You write each row and cell yourself. For search, sorting and pages without your own code, use `DataTable`.
- **TablePagination** (`TablePagination`): `TablePagination` is the footer of a `Table` with many rows. It shows the page size, the shown rows and the page buttons. For the pages of a search result or a blog, use `Pagination`. `DataTable` has its own footer.
- **Tooltip** (`Tooltip`): A tooltip shows a short text on hover and on keyboard focus, for example the name of an icon button. Because a touch screen has no hover, use `Popover` for a text that a person must read.
- **Trace** (`Trace`, `TraceItem`): A trace shows the steps that an agent or a job does automatically, with the status of each step. For steps that a person completes, use `Stepper`. For events with a time, use `Timeline`.
- **Typography** (`Typography`): `Typography` shows a text in one of the sizes of the theme. Use it for headings, paragraphs and small notes. Then the same kind of text looks the same on every page.

## Feedback

- **Alert** (`Alert`, `AlertTitle`): An alert is a message in the page about the result of an action or the state of the page. For a short message that closes automatically, use a snackbar.
- **AlertDialog** (`AlertDialog`): An alert dialog asks for a decision before the app continues, for example before a delete. A click outside it does not close it, but the Escape key does. For a form or a text to read, use `Dialog`.
- **Backdrop** (`Backdrop`): A backdrop dims the page while a person must wait. `Dialog` and `Drawer` have their own backdrop. For content that still loads, use `Skeleton`.
- **Dialog** (`Dialog`, `DialogTitle`, `DialogContent`, `DialogContentText`, `DialogActions`, `DialogClose`): A dialog is a window over the page. Use it for a question or a short form that a person must finish first. For a message that needs no answer, use a snackbar.
- **Progress** (`CircularProgress`, `LinearProgress`): A circle or a bar shows that work is in progress. For content that is not loaded yet, use `Skeleton`. For an action, use `loading` on a `Button`.
- **Skeleton** (`Skeleton`): A skeleton is a grey shape in the place of content that is not loaded yet. It keeps the space free, so the page moves less when the content arrives. For an action in progress, use `CircularProgress`.
- **Snackbar** (`SnackbarProvider`, `useSnackbar`): A snackbar is a short message at the edge of the screen that closes automatically. Put one `SnackbarProvider` around the app. Then call `useSnackbar` in any component inside it. For a message that must stay in the page, use `Alert`.

## Surfaces

- **Accordion** (`Accordion`, `AccordionItem`, `AccordionActions`): An accordion contains sections that open and close. Use it for long content that a person reads in parts, for example a list of questions. For views of equal importance, use `Tabs`.
- **AppBar** (`AppBar`, `Toolbar`): The app bar is the bar at the top of an app. It contains the title, the menu button and the main actions. For the main screens on a phone, add a `BottomNavigation`.
- **Card** (`Card`, `CardHeader`, `CardContent`, `CardActions`, `CardMedia`, `CardActionArea`): A card shows the content and the actions of one thing, for example an order or a book. For a plain block without parts, use `Paper`.
- **Collapsible** (`Collapsible`): A collapsible shows and hides one block of content below a button. Use it for details that few people need. For several blocks below each other, use `Accordion`.
- **Paper** (`Paper`): Paper is a plain raised block for any content. It has no padding of its own. For a block with a title, content and actions, use `Card`.

## Navigation

- **BottomNavigation** (`BottomNavigation`, `BottomNavigationAction`): A bar at the bottom of a phone with the three to five main screens of an app. On a wide screen, use a `Sidebar`.
- **Breadcrumbs** (`Breadcrumbs`): Breadcrumbs show the path from the first page to the current page. Use them in an app with pages inside pages. For the steps of a task, use `Stepper`.
- **Command** (`Command`, `CommandDialog`): `Command` shows a search field above a list of actions or pages. Use it to go to any part of an app with a few letters. To select a value in a form, use `Autocomplete`.
- **ContextMenu** (`ContextMenu`): A context menu opens at the pointer after a right click, or after a long touch on a phone. Many people never find it, so also put each action in another place. For a menu at a button, use `Menu`.
- **Drawer** (`Drawer`, `DrawerClose`): A drawer is a panel at an edge of the screen, for a menu, a filter or a short form. For a question that needs an answer, use `Dialog`.
- **Link** (`Link`): A link opens another page or another part of the page. Use it in a text. For a link that looks like a button, use `Button` with `href`.
- **Menu** (`Menu`, `MenuItem`, `MenuCheckboxItem`, `SubMenu`): A menu is a list of actions that opens at a button. To choose a value in a form, use `Select`. For free content at a button, use `Popover`.
- **Menubar** (`Menubar`, `MenubarMenu`): A menubar is a row of menus, as at the top of a desktop program. Use it for an editor with many commands. For one list of actions, use `Menu`.
- **NavigationMenu** (`NavigationMenu`, `NavigationMenuItem`, `NavigationMenuLink`): A navigation menu is the main menu of a website. It has links, and buttons that open a panel of links. For a list of actions, use `Menu`. For the pages of an app, use `Sidebar`.
- **Pagination** (`Pagination`): Pagination shows the numbers of the pages of a list. For the rows of a table, use `TablePagination`.
- **Sidebar** (`SidebarProvider`, `Sidebar`, `SidebarTrigger`, `SidebarInset`, `SidebarGroup`, `SidebarItem`, `useSidebar`): A sidebar is the side menu of an app, beside the main part of the page. On a phone, it is a drawer that starts closed. The width of the screen decides this, not the width of the box around it. On a screen below 48rem, each example here opens a drawer over the full page. For a panel that is not a menu, use `Drawer`.
- **SpeedDial** (`SpeedDial`, `SpeedDialAction`): A speed dial is a floating button that opens a few actions above it. Use it for three to five actions that a person needs often. For one action, use `Fab`.
- **Stepper** (`Stepper`, `Step`): A stepper shows where a person is in a task of several steps, for example an order. It does not change the step itself. For views in any order, use `Tabs`.
- **Tabs** (`Tabs`, `Tab`, `TabPanel`): Tabs show one of several views in the same place. Use them for views that a person opens in any order. For the steps of a task, use `Stepper`.

## Layout

- **AspectRatio** (`AspectRatio`): A box that keeps the same ratio of width and height at every width. Use it for a picture, a video or a map, so that the page does not move while the file loads. For a gallery, use `ImageList`.
- **Box** (`Box`): A plain element for your own Tailwind classes. For children with equal room between them, use `Stack`.
- **Carousel** (`Carousel`): A carousel shows slides in a row, and a person moves between them with a finger, the arrows or the keyboard. Use it for a few pictures or cards of the same kind. If a person must see all of them at one time, use `ImageList` or `Grid`.
- **Container** (`Container`): A container centres the content of a page and limits its width. Use one around each page. To put blocks side by side in it, use `Grid` or `Stack`.
- **Grid** (`Grid`): A grid is a layout of 12 columns that can change with the width of the screen. Use it for blocks in rows and columns. For one row or one column, use `Stack`.
- **ImageList** (`ImageList`, `ImageListItem`): An image list is a grid of pictures with rows of the same height. Use it for a gallery. For pictures that keep their own height, use `Masonry`.
- **Masonry** (`Masonry`): Masonry puts blocks of different heights in columns, without gaps between them. Use it for notes or pictures. If the blocks must align in rows, use `Grid`.
- **Resizable** (`ResizableGroup`, `ResizablePanel`, `ResizableHandle`): Resizable panels have a line between them, and a person moves the line to resize them. Use it for a work screen with a list next to its content. For columns with a fixed size, use `Grid`.
- **ScrollArea** (`ScrollArea`): A scroll area is a box that scrolls its content. Its thin scrollbar shows on hover and while the content moves. Use it for a long list in a small space. Give it a height. For the messages of a chat, use `MessageScroller`.
- **Stack** (`Stack`): A stack puts its children in one column or one row, with the same space between them. For rows and columns together, use `Grid`.
- **Timeline** (`Timeline`, `TimelineItem`): A timeline shows events in time sequence, for example the history of an order. For the steps of a form, use `Stepper`.

## Chat

- **Attachment** (`Attachment`, `AttachmentGroup`): A card for one file in a chat or a form. It shows the name, a picture or an icon, and the state of the upload. It does not upload the file itself.
- **Bubble** (`Bubble`, `BubbleGroup`): The box around the text of one chat message. It is as wide as its text, to a maximum of 80% of the row. To add the avatar, the name and the time, put it into a `Message`.
- **Marker** (`Marker`): A marker is a short text between the messages of a chat, for example a date, a note or a status. For a line without text outside a chat, use `Divider`.
- **Message** (`Message`, `MessageGroup`): A message is one row of a chat: an avatar, a name, the content and the time. It only sets the position of these parts. The box around the text is a `Bubble`, and the scroll area is a `MessageScroller`.
- **MessageScroller** (`MessageScroller`, `MessageScrollerItem`): The scroll area of a chat starts at the latest message and follows new ones, until the person scrolls up. Give the area a height. Put each message into a `MessageScrollerItem`. For a list that starts at the top, use `ScrollArea`.

## Utilities

- **ClickAwayListener** (`ClickAwayListener`): A click-away listener runs a function when a person clicks outside its children. Use it for your own panel. `Menu`, `Popover` and `Dialog` close after such a click without it.
- **Direction** (`DirectionProvider`, `useDirection`): `DirectionProvider` tells the components the direction of the text. Use it for a language that people read from right to left, for example Arabic or Hebrew. It changes the arrow keys and the placements, but not the page, so also set `dir` on `<html>`.
- **HoverCard** (`HoverCard`): A hover card shows a preview of the page that a link opens, on hover and on keyboard focus. A touch screen has no hover, so show only content that the linked page also has. `Popover` is for content at a button, and `Tooltip` is for one short text.
- **Modal** (`Modal`): A modal is a window above the page with no look of its own. It keeps the focus inside, and the page does not scroll. For a window with a title and buttons, use `Dialog`.
- **NoSsr** (`NoSsr`): `NoSsr` renders its children only in the browser. Use it in an app with server rendering, for a part that needs `window`. An app without a server does not need it.
- **Popover** (`Popover`): A popover is a dropdown for a few details or a short form, and it takes the focus. For a list of actions, use `Menu`. For a short hint, use `Tooltip`.
- **Popper** (`Popper`): A popper keeps its children at an element, with no look and no focus of its own. Use it to build a floating part. For a complete floating part, use `Popover`, `Menu` or `Tooltip`.
- **Portal** (`Portal`): A portal renders its children in another element of the page. Use it for a part that must be outside its parent. `Dialog`, `Menu` and `Popover` already do this.
- **Transitions** (`Fade`, `Grow`, `Slide`, `Zoom`, `Collapse`): Transitions are five components that show and hide their children with a short movement. `in` sets if the children show. If a person asks the system for less motion, the children change immediately.
- **useMediaQuery** (`useMediaQuery`): `useMediaQuery` tells if a media query matches, and it updates the answer when the screen changes. Use it to render another component on a phone. To change only the look, use classes such as `sm:hidden`.
