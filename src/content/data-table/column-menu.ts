import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "column-menu",
  title: "Column titles and menu",
  group: "Columns",
  order: 8,
  summary:
    "Each column has a column title and a menu with its actions, for example to sort, pin or hide it. You can explain a column title, draw it yourself, and add your own actions to the menu.",
  api: ["DataTable", "ColumnMenuItems"],
  props: [
    "disableColumnMenu",
    "columnHeaderHeight",
    "onColumnHeaderClick",
    "onColumnHeaderDoubleClick",
    "slots",
  ],
  columnOptions: [
    "headerName",
    "description",
    "renderHeader",
    "headerClassName",
    "headerAlign",
    "disableColumnMenu",
  ],
  methods: ["showColumnMenu", "hideColumnMenu"],
  types: ["ColumnHeaderParams"],
  examples: [
    {
      file: "Description",
      title: "Explain a title",
      text: "`description` shows a tooltip on the column title. A touch screen has no tooltip, so the column menu also starts with this text. Without a `description`, the tooltip shows the full column title if the title is cut off.",
    },
    {
      file: "OwnTitle",
      title: "Your own title",
      text: "`renderHeader` returns the content of the column title, here with an icon. A click on the column title still sorts the rows. Keep `headerName`, because the menu, the dropdowns and the cards use it.",
    },
    {
      file: "Look",
      title: "Height and classes",
      text: "`columnHeaderHeight` sets the height of the column titles in pixels. `headerClassName` adds classes to one column title. It can also be a function that returns the classes.",
    },
    {
      file: "ShortMenu",
      title: "A shorter menu, or none",
      text: "Each action has a prop that removes it, for example `disableColumnPinning`. `disableColumnMenu` on a column removes its menu button. On the table, this prop removes all menu buttons. With a mouse, the menu button shows only while the pointer is on the column title.",
    },
    {
      file: "OwnMenu",
      title: "Add your own action",
      text: "Pass a component as `columnMenu` in `slots`. It gets the `field` of the column. `ColumnMenuItems` shows the actions of the table below your own actions. Define the component outside the render.",
    },
  ],
} satisfies DataTableDoc;
