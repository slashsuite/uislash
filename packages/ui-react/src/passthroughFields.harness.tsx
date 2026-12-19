import { CalendarDate, CalendarDateTime } from "@internationalized/date";
import type { ReactElement } from "react";
import * as ui from "./index.js";

/** The sign-off and fields' cases of `CASES` (`passthrough.harness.tsx`), each given the probe attributes `a`. */
export function fieldCases(a: Record<string, string>): Record<string, () => ReactElement> {
  return {
    DateField: () => (
      <ui.DateField label="Day" defaultValue={new CalendarDate(2026, 1, 2)} {...a} />
    ),
    DateTimeField: () => (
      <ui.DateTimeField label="At" defaultValue={new CalendarDateTime(2026, 1, 2, 9, 30)} {...a} />
    ),
    Combobox: () => <ui.Combobox label="Pick" items={[]} {...a} />,
    NumberField: () => <ui.NumberField label="Count" {...a} />,
    Slider: () => <ui.Slider aria-label="Level" {...a} />,
    SignOff: () => <ui.SignOff role="Owner" subject="Plan" version="v3" {...a} />,
  };
}
