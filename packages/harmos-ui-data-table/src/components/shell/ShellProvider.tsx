import { type ReactNode, useMemo, useRef, useState } from "react";
import useSlotClasses from "@romardoinog/harmos-ui/useSlotClasses";

import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import hasStripedRows from "../../features/row-layout/utils/has-striped-rows";
import { DATA_TABLE_STYLES } from "../../styles";
import isSameObject from "./is-same-object";
import { ShellContext } from "./shell-context";
import useTableProps from "./use-table-props";

/** Picks the props that a variant of the theme can match. An object or a function matches none. */
function getPlainProps(props: object) {
  const plainProps: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      plainProps[key] = value;
    }
  }
  return plainProps;
}

/** Gives the parts of the table their classes and the way to speak to a screen reader. */
export default function ShellProvider({ children }: { children: ReactNode }) {
  const { className, classes, loading = false, ...props } = useTableProps();
  const density = useTableValue((table) => table.api.getDensity());
  const layout = useTableValue((table) =>
    showsCards(table) ? "cards" : "table",
  );
  const hasColumns = useTableValue(
    ({ selectors }) => selectors.columns().visibleFields.length > 0,
  );
  const hasStripes = useTableValue(hasStripedRows);
  const nextSlots = useSlotClasses(
    "DataTable",
    DATA_TABLE_STYLES,
    { className, classes },
    {
      // The values that the table computes win over the props.
      ...getPlainProps(props),
      density,
      layout,
      loading,
      hasFiller: layout === "table" && hasColumns && props.listView !== true,
      hasCellLines: layout === "table" && props.showCellVerticalBorder === true,
      hasColumnLines:
        layout === "table" && props.showColumnVerticalBorder === true,
      hasStripes,
    },
  );
  // Every cell reads the classes, so an equal set must stay the same object.
  const [slots, setSlots] = useState(nextSlots);
  if (!isSameObject(slots, nextSlots)) setSlots(nextSlots);

  const liveRegionRef = useRef<HTMLDivElement | null>(null);
  // The text of this moment. An addition never lands here, so a second one replaces the first.
  const freshTextRef = useRef("");
  const shell = useMemo(
    () => ({
      slots,
      liveRegionRef,
      announce(text: string, isAddition = false) {
        const region = liveRegionRef.current;
        if (region == null) return;
        let spoken = text;
        if (!isAddition) {
          freshTextRef.current = text;
          // The timer runs after React has drawn the change and run its effects.
          setTimeout(() => {
            if (freshTextRef.current === text) freshTextRef.current = "";
          });
        } else if (freshTextRef.current !== "") {
          spoken = `${freshTextRef.current}. ${text}`;
        }
        // The same text again is no change, and a screen reader would stay silent.
        const isRepeated = region.textContent === spoken;
        region.textContent = isRepeated ? `${spoken}\u00a0` : spoken;
      },
    }),
    [slots],
  );
  return <ShellContext value={shell}>{children}</ShellContext>;
}
