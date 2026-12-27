import { type ButtonProps } from "@romardoinog/harmos-ui/Button";
import Menu, { MenuCheckboxItem } from "@romardoinog/harmos-ui/Menu";

import { useTable, useTableValue } from "../../core/table-context";
import { type Density } from "../../features/row-layout/types";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";

import { DensityIcon } from "./icons";

const DENSITIES: ReadonlyArray<Density> = [
  "compact",
  "standard",
  "comfortable",
];

/**
 * The button with a menu of the row heights. It takes the props of its button, and draws nothing
 * with `disableDensitySelector`.
 */
export default function DensityMenu({ children, ...props }: ButtonProps) {
  const { api } = useTable();
  const labels = useLabels();
  const current = useTableValue((table) => table.api.getDensity());
  const isDisabled = useTableValue(
    ({ store }) => store.getProps().disableDensitySelector === true,
  );
  if (isDisabled) return null;
  return (
    <Menu
      trigger={
        <ToolbarButton
          startIcon={<DensityIcon />}
          {...getTriggerContent(children, labels.density)}
          {...props}
        />
      }
    >
      {DENSITIES.map((density) => (
        <MenuCheckboxItem
          key={density}
          closeOnClick
          checked={density === current}
          onChange={() => api.setDensity(density)}
        >
          {labels.densities[density]}
        </MenuCheckboxItem>
      ))}
    </Menu>
  );
}
