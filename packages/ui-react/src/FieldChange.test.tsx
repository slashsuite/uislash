// @vitest-environment jsdom
import { expect, it } from "vitest";
import { FieldChange } from "./FieldChange.js";
import { Timeline, TimelineItem } from "./Timeline.js";
import { render, screen } from "./render.harness.js";

it("names the field and marks the old and new values in reading order", () => {
  render(<FieldChange field="Due date" from="3 March 2026" to="10 March 2026" />);
  const line = screen.getByRole("paragraph");
  expect(line.tagName).toBe("P");
  expect(line.textContent).toBe("Due date: Was 3 March 2026 → Now 10 March 2026");
  const old = screen.getByRole("deletion");
  expect(old.tagName).toBe("DEL");
  expect(old.textContent).toBe("Was 3 March 2026");
  expect(screen.getByText("→").getAttribute("aria-hidden")).toBe("true");
  const current = screen.getByRole("insertion");
  expect(current.tagName).toBe("INS");
  expect(current.textContent).toBe("Now 10 March 2026");
});

it("names missing and empty values on either side", () => {
  const { rerender } = render(<FieldChange field="Owner" to="Alex" />);
  expect(screen.getByRole("deletion").textContent).toBe("Was None");
  rerender(<FieldChange field="Owner" from="" to="Alex" />);
  expect(screen.getByRole("deletion").textContent).toBe("Was None");
  rerender(<FieldChange field="Owner" from="Alex" />);
  expect(screen.getByRole("insertion").textContent).toBe("Now None");
  rerender(<FieldChange field="Owner" from="Alex" to="" />);
  expect(screen.getByRole("insertion").textContent).toBe("Now None");
});

it("uses the supplied words for both values and an empty field", () => {
  render(
    <FieldChange field="Nombre" from="Alex" fromLabel="Antes" toLabel="Ahora" noneLabel="Nada" />,
  );
  expect(screen.getByRole("paragraph").textContent).toBe("Nombre: Antes Alex → Ahora Nada");
});

it("follows the actor and sentence in an activity item", () => {
  render(
    <Timeline label="Activity">
      <TimelineItem title="Intake agent for Alex Morgan">
        Assigned the review.
        <FieldChange field="Owner" to="Sam" />
      </TimelineItem>
    </Timeline>,
  );
  expect(screen.getByRole("listitem").textContent).toBe(
    "Intake agent for Alex MorganAssigned the review.Owner: Was None → Now Sam",
  );
});
