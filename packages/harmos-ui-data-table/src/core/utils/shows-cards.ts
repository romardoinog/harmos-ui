import { CARD_LAYOUT_WIDTH } from "../../features/row-layout/constants";
import { type Table } from "../table";

/** Whether each row shows as a card. A card is as high as its content. */
export default function showsCards(table: Table): boolean {
  const { layout = "auto", listView } = table.store.getProps();
  if (layout !== "auto") return layout === "cards";
  const { viewportWidth } = table.store.getState();
  const isNarrow = viewportWidth > 0 && viewportWidth < CARD_LAYOUT_WIDTH;
  return isNarrow && listView !== true;
}
