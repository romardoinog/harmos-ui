import {
  type AccordionItemProps,
  type AccordionProps,
} from "../components/Accordion";
import { type AlertProps } from "../components/Alert";
import { type AlertDialogProps } from "../components/AlertDialog";
import { type AppBarProps, type ToolbarProps } from "../components/AppBar";
import { type AspectRatioProps } from "../components/AspectRatio";
import { type AttachmentProps } from "../components/Attachment";
import { type AutocompleteProps } from "../components/Autocomplete";
import { type AvatarGroupProps, type AvatarProps } from "../components/Avatar";
import { type BackdropProps } from "../components/Backdrop";
import { type BadgeProps } from "../components/Badge";
import {
  type BottomNavigationActionProps,
  type BottomNavigationProps,
} from "../components/BottomNavigation";
import { type BreadcrumbsProps } from "../components/Breadcrumbs";
import { type BubbleProps } from "../components/Bubble";
import { type ButtonProps } from "../components/Button";
import { type ButtonGroupProps } from "../components/ButtonGroup";
import { type CalendarProps } from "../components/Calendar";
import {
  type CardActionAreaProps,
  type CardHeaderProps,
  type CardProps,
} from "../components/Card";
import { type CarouselProps } from "../components/Carousel";
import { type CheckboxProps } from "../components/Checkbox";
import { type ChipProps } from "../components/Chip";
import { type CircularProgressProps } from "../components/CircularProgress";
import { type CodeBlockProps } from "../components/CodeBlock";
import { type CollapsibleProps } from "../components/Collapsible";
import {
  type CommandDialogProps,
  type CommandProps,
} from "../components/Command";
import { type ContainerProps } from "../components/Container";
import { type ContextMenuProps } from "../components/ContextMenu";
import { type DatePickerProps } from "../components/DatePicker";
import {
  type DialogContentTextProps,
  type DialogProps,
  type DialogTitleProps,
} from "../components/Dialog";
import { type DividerProps } from "../components/Divider";
import { type DrawerProps } from "../components/Drawer";
import { type EmptyProps } from "../components/Empty";
import { type FabProps } from "../components/Fab";
import {
  type FormControlLabelProps,
  type FormControlProps,
} from "../components/FormControl";
import { type GridProps } from "../components/Grid";
import { type HoverCardProps } from "../components/HoverCard";
import { type IconButtonProps } from "../components/IconButton";
import {
  type ImageListItemProps,
  type ImageListProps,
} from "../components/ImageList";
import { type InputOTPProps } from "../components/InputOTP";
import { type ItemGroupProps, type ItemProps } from "../components/Item";
import { type LabelProps } from "../components/Label";
import { type LinearProgressProps } from "../components/LinearProgress";
import { type LinkProps } from "../components/Link";
import {
  type ListItemButtonProps,
  type ListItemProps,
  type ListItemTextProps,
} from "../components/List";
import { type MarkerProps } from "../components/Marker";
import { type MasonryProps } from "../components/Masonry";
import {
  type MenuCheckboxItemProps,
  type MenuItemProps,
  type MenuProps,
  type SubMenuProps,
} from "../components/Menu";
import {
  type MenubarMenuProps,
  type MenubarProps,
} from "../components/Menubar";
import {
  type MessageGroupProps,
  type MessageProps,
} from "../components/Message";
import {
  type MessageScrollerItemProps,
  type MessageScrollerProps,
} from "../components/MessageScroller";
import { type NativeSelectProps } from "../components/NativeSelect";
import {
  type NavigationMenuItemProps,
  type NavigationMenuLinkProps,
  type NavigationMenuProps,
} from "../components/NavigationMenu";
import { type NumberFieldProps } from "../components/NumberField";
import { type PaginationProps } from "../components/Pagination";
import { type PaperProps } from "../components/Paper";
import { type PopoverProps } from "../components/Popover";
import { type QuestionnaireProps } from "../components/Questionnaire";
import {
  type RadioGroupProps,
  type RadioProps,
} from "../components/RadioGroup";
import { type RatingProps } from "../components/Rating";
import {
  type ResizableGroupProps,
  type ResizableHandleProps,
  type ResizablePanelProps,
} from "../components/Resizable";
import { type ScrollAreaProps } from "../components/ScrollArea";
import { type SelectProps } from "../components/Select";
import {
  type SidebarProps,
  type SidebarProviderProps,
  type SidebarTriggerProps,
} from "../components/Sidebar";
import {
  type SidebarGroupProps,
  type SidebarItemProps,
} from "../components/SidebarItem";
import { type SkeletonProps } from "../components/Skeleton";
import { type SliderProps } from "../components/Slider";
import { type SnackbarProviderProps } from "../components/Snackbar";
import {
  type SpeedDialActionProps,
  type SpeedDialProps,
} from "../components/SpeedDial";
import { type StackProps } from "../components/Stack";
import { type StepProps, type StepperProps } from "../components/Stepper";
import { type SvgIconProps } from "../components/SvgIcon";
import { type SwitchProps } from "../components/Switch";
import {
  type TableCellProps,
  type TableProps,
  type TableRowProps,
  type TableSortLabelProps,
} from "../components/Table";
import { type TablePaginationProps } from "../components/TablePagination";
import {
  type TabPanelProps,
  type TabProps,
  type TabsProps,
} from "../components/Tabs";
import { type TextFieldProps } from "../components/TextField";
import { type TimelineItemProps } from "../components/Timeline";
import {
  type ToggleButtonGroupProps,
  type ToggleButtonProps,
} from "../components/ToggleButton";
import { type TooltipProps } from "../components/Tooltip";
import { type TraceItemProps } from "../components/Trace";
import { type TransferListProps } from "../components/TransferList";
import { type TypographyProps } from "../components/Typography";
import { type PartProps } from "./createPart";

/**
 * Every component that a theme can change, by name. Another package adds its own component with
 * module augmentation:
 *
 * @example
 * declare module "@romardoinog/harmos-ui/components" {
 *   interface ThemeComponents { PriceTag: PriceTagProps }
 * }
 */
export interface ThemeComponents {
  Accordion: AccordionProps;
  AccordionActions: PartProps<"div">;
  AccordionItem: AccordionItemProps;
  Alert: AlertProps;
  AlertDialog: AlertDialogProps;
  AlertTitle: PartProps<"div">;
  AppBar: AppBarProps;
  AspectRatio: AspectRatioProps;
  Attachment: AttachmentProps;
  AttachmentGroup: PartProps<"div">;
  Autocomplete: AutocompleteProps<unknown, boolean>;
  Avatar: AvatarProps;
  AvatarGroup: AvatarGroupProps;
  Backdrop: BackdropProps;
  Badge: BadgeProps;
  BottomNavigation: BottomNavigationProps;
  BottomNavigationAction: BottomNavigationActionProps;
  Box: PartProps<"div">;
  Breadcrumbs: BreadcrumbsProps;
  Bubble: BubbleProps;
  BubbleGroup: PartProps<"div">;
  Button: ButtonProps;
  ButtonGroup: ButtonGroupProps;
  Calendar: CalendarProps<boolean>;
  Card: CardProps;
  CardActionArea: CardActionAreaProps;
  CardActions: PartProps<"div">;
  CardContent: PartProps<"div">;
  CardHeader: CardHeaderProps;
  CardMedia: PartProps<"img">;
  Carousel: CarouselProps;
  Checkbox: CheckboxProps;
  Chip: ChipProps;
  CircularProgress: CircularProgressProps;
  CodeBlock: CodeBlockProps;
  Collapsible: CollapsibleProps;
  Command: CommandProps;
  CommandDialog: CommandDialogProps;
  Container: ContainerProps;
  ContextMenu: ContextMenuProps;
  DatePicker: DatePickerProps<boolean>;
  Dialog: DialogProps;
  DialogActions: PartProps<"div">;
  DialogContent: PartProps<"div">;
  DialogContentText: DialogContentTextProps;
  DialogTitle: DialogTitleProps;
  Divider: DividerProps;
  Drawer: DrawerProps;
  Empty: EmptyProps;
  Fab: FabProps;
  FormControl: FormControlProps;
  FormControlLabel: FormControlLabelProps;
  FormGroup: PartProps<"div">;
  Grid: GridProps;
  HoverCard: HoverCardProps;
  IconButton: IconButtonProps;
  ImageList: ImageListProps;
  ImageListItem: ImageListItemProps;
  InputOTP: InputOTPProps;
  Item: ItemProps;
  ItemGroup: ItemGroupProps;
  Kbd: PartProps<"kbd">;
  KbdGroup: PartProps<"span">;
  Label: LabelProps;
  LinearProgress: LinearProgressProps;
  Link: LinkProps;
  List: PartProps<"ul">;
  ListItem: ListItemProps;
  ListItemAvatar: PartProps<"span">;
  ListItemButton: ListItemButtonProps;
  ListItemIcon: PartProps<"span">;
  ListItemText: ListItemTextProps;
  ListSubheader: PartProps<"li">;
  Marker: MarkerProps;
  Masonry: MasonryProps;
  Menu: MenuProps;
  MenuCheckboxItem: MenuCheckboxItemProps;
  MenuItem: MenuItemProps;
  Menubar: MenubarProps;
  MenubarMenu: MenubarMenuProps;
  Message: MessageProps;
  MessageGroup: MessageGroupProps;
  MessageScroller: MessageScrollerProps;
  MessageScrollerItem: MessageScrollerItemProps;
  NativeSelect: NativeSelectProps;
  NavigationMenu: NavigationMenuProps;
  NavigationMenuItem: NavigationMenuItemProps;
  NavigationMenuLink: NavigationMenuLinkProps;
  NumberField: NumberFieldProps;
  Pagination: PaginationProps;
  Paper: PaperProps;
  Popover: PopoverProps;
  Questionnaire: QuestionnaireProps;
  Radio: RadioProps;
  RadioGroup: RadioGroupProps;
  Rating: RatingProps;
  ResizableGroup: ResizableGroupProps;
  ResizableHandle: ResizableHandleProps;
  ResizablePanel: ResizablePanelProps;
  ScrollArea: ScrollAreaProps;
  Select: SelectProps<unknown, boolean>;
  Sidebar: SidebarProps;
  SidebarGroup: SidebarGroupProps;
  SidebarInset: PartProps<"main">;
  SidebarItem: SidebarItemProps;
  SidebarProvider: SidebarProviderProps;
  SidebarTrigger: SidebarTriggerProps;
  Skeleton: SkeletonProps;
  Slider: SliderProps;
  Snackbar: SnackbarProviderProps;
  SpeedDial: SpeedDialProps;
  SpeedDialAction: SpeedDialActionProps;
  Stack: StackProps;
  Step: StepProps;
  Stepper: StepperProps;
  SubMenu: SubMenuProps;
  SvgIcon: SvgIconProps;
  Switch: SwitchProps;
  Tab: TabProps;
  TabPanel: TabPanelProps;
  Table: TableProps;
  TableBody: PartProps<"tbody">;
  TableCell: TableCellProps;
  TableContainer: PartProps<"div">;
  TableFooter: PartProps<"tfoot">;
  TableHead: PartProps<"thead">;
  TablePagination: TablePaginationProps;
  TableRow: TableRowProps;
  TableSortLabel: TableSortLabelProps;
  Tabs: TabsProps;
  TextField: TextFieldProps;
  Timeline: PartProps<"ol">;
  TimelineItem: TimelineItemProps;
  ToggleButton: ToggleButtonProps;
  ToggleButtonGroup: ToggleButtonGroupProps;
  Toolbar: ToolbarProps;
  Tooltip: TooltipProps;
  Trace: PartProps<"ol">;
  TraceItem: TraceItemProps;
  TransferList: TransferListProps;
  Typography: TypographyProps;
}
