// @vitest-environment jsdom
import { CalendarDateTime } from "@internationalized/date";
import { describe, expect, it, vi } from "vitest";
import { DateTimeField } from "./DateTimeField.js";
import { render, screen, user, within } from "./render.harness.js";

const shown = () => screen.getAllByRole("spinbutton").map((s) => s.textContent);
const posted = () => new FormData(screen.getByRole<HTMLFormElement>("form")).get("at");
const opened = () => screen.getByRole("grid", { name: "December 2026" });
const day = (name: RegExp) => within(opened()).getByRole("button", { name });

describe("DateTimeField calendar", () => {
  it("opens the calendar from its button", async () => {
    render(<DateTimeField calendar aria-label="Starts" locale="en-GB" />);
    expect(screen.queryByRole("grid")).toBeNull();
    await user().click(screen.getByRole("button", { name: /^Calendar/ }));
    expect(screen.getByRole("grid")).not.toBeNull();
  });

  it("keeps the typed time when a day is picked, and posts both", async () => {
    const onChange = vi.fn<(value: CalendarDateTime | null) => void>();
    render(
      <form aria-label="Booking">
        <DateTimeField
          calendar
          defaultOpen
          aria-label="Starts"
          locale="en-GB"
          name="at"
          defaultValue={new CalendarDateTime(2026, 12, 3, 14, 30)}
          onChange={onChange}
        />
      </form>,
    );
    await user().click(day(/\b10 December 2026\b/));
    expect(shown()).toEqual(["10", "12", "2026", "14", "30"]);
    expect(onChange.mock.lastCall?.[0]?.toString()).toBe("2026-12-10T14:30:00");
    expect(posted()).toBe("2026-12-10T14:30");
  });

  it("picks a day at 00:00 on an empty field", async () => {
    const onChange = vi.fn<(value: CalendarDateTime | null) => void>();
    render(
      <DateTimeField calendar defaultOpen aria-label="Starts" locale="en-GB" onChange={onChange} />,
    );
    // An empty field opens on today's month: move to December 2026 with the dropdowns.
    const u = user();
    await u.selectOptions(screen.getByRole("combobox", { name: "Year" }), "2026");
    await u.selectOptions(screen.getByRole("combobox", { name: "Month" }), "12");
    await u.click(day(/\b10 December 2026\b/));
    expect(shown()).toEqual(["10", "12", "2026", "00", "00"]);
    expect(onChange.mock.lastCall?.[0]?.toString()).toBe("2026-12-10T00:00:00");
  });

  it("clears the date and time from the calendar footer, and posts nothing", async () => {
    const onChange = vi.fn<(value: CalendarDateTime | null) => void>();
    render(
      <form aria-label="Booking">
        <DateTimeField
          calendar
          defaultOpen
          aria-label="Starts"
          locale="en-GB"
          name="at"
          defaultValue={new CalendarDateTime(2026, 12, 3, 14, 30)}
          onChange={onChange}
        />
      </form>,
    );
    await user().click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(posted()).toBe("");
  });

  it("names the dropdowns and Clear with monthLabel, yearLabel and clearLabel", () => {
    render(
      <DateTimeField
        calendar
        defaultOpen
        aria-label="Beginnt"
        locale="en-GB"
        defaultValue={new CalendarDateTime(2026, 12, 3, 14, 30)}
        monthLabel="Monat"
        yearLabel="Jahr"
        clearLabel="Leeren"
      />,
    );
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Monat" }).value).toBe("12");
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Jahr" }).value).toBe("2026");
    expect(screen.getByRole("button", { name: "Leeren" })).not.toBeNull();
  });
});
