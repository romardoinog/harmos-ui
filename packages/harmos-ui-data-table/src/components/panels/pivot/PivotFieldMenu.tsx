import IconButton from "@romardoinog/harmos-ui/IconButton";
import Menu, { MenuItem } from "@romardoinog/harmos-ui/Menu";

import useLabels from "../../shell/use-labels";
import { PIVOT_AREAS, type PivotArea, type PivotEntryId } from "./pivot-areas";
import { type PivotMoves } from "./use-pivot-moves";

import { KebabIcon } from "../../toolbar/icons";

interface PivotFieldMenuProps {
  entry: PivotEntryId;
  title: string;
  /** The place of the field in its area, from 0. Not needed in the list of unused fields. */
  index?: number;
  /** The number of the fields in the area. */
  count?: number;
  moves: PivotMoves;
}

/** The menu that moves a field without a drag: to an area, up, down, or out of the pivot. */
export default function PivotFieldMenu({
  entry,
  title,
  index = 0,
  count = 0,
  moves: { move, canUseAsValue, getMenuId },
}: PivotFieldMenuProps) {
  const labels = useLabels();
  const { area: current, field } = entry;
  const addLabels: Readonly<Record<PivotArea, string>> = {
    rows: labels.addToRows,
    columns: labels.addToColumns,
    values: labels.addToValues,
  };
  const areas = PIVOT_AREAS.filter(
    (area) => area !== current && (area !== "values" || canUseAsValue(field)),
  );
  return (
    <Menu
      trigger={
        <IconButton
          id={getMenuId(entry)}
          size="small"
          aria-label={labels.pivotFieldMenu(title)}
        >
          <KebabIcon />
        </IconButton>
      }
    >
      {areas.map((area) => (
        <MenuItem key={area} onClick={() => move(entry, area)}>
          {addLabels[area]}
        </MenuItem>
      ))}
      {current == null ? null : (
        <>
          <MenuItem
            disabled={index === 0}
            onClick={() => move(entry, current, index - 1)}
          >
            {labels.moveUp}
          </MenuItem>
          <MenuItem
            disabled={index === count - 1}
            onClick={() => move(entry, current, index + 1)}
          >
            {labels.moveDown}
          </MenuItem>
          <MenuItem color="error" onClick={() => move(entry, null)}>
            {labels.removeField}
          </MenuItem>
        </>
      )}
    </Menu>
  );
}
