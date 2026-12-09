// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "./Combobox.js";
import { render, screen, user } from "./render.harness.js";

const COUNTRIES = [
  { value: "nl", label: "Netherlands" },
  { value: "nz", label: "New Zealand" },
  { value: "no", label: "Norway", disabled: true },
  { value: "za", label: "South Africa" },
];
const field = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Country" });
const options = () => screen.getAllByRole("option").map((option) => option.textContent);

describe("Combobox", () => {
  it("is a combobox named by its label, showing the chosen item's label", () => {
    render(<Combobox label="Country" items={COUNTRIES} defaultValue="za" />);
    expect(field().value).toBe("South Africa");
  });

  it("filters the list by what is typed", async () => {
    render(<Combobox label="Country" items={COUNTRIES} />);
    await user().type(field(), "Ne");
    expect(options()).toEqual(["Netherlands", "New Zealand"]);
  });

  it("reports the chosen item's value", async () => {
    const onChange = vi.fn<(value: string | null) => void>();
    render(<Combobox label="Country" items={COUNTRIES} onChange={onChange} />);
    await user().type(field(), "Zea");
    await user().click(screen.getByRole("option", { name: "New Zealand" }));
    expect(field().value).toBe("New Zealand");
    expect(onChange).toHaveBeenLastCalledWith("nz");
  });

  it("says so when nothing matches, in the given words", async () => {
    render(<Combobox label="Country" items={COUNTRIES} emptyLabel="Geen" />);
    await user().type(field(), "xyz");
    expect(screen.getByText("Geen")).toBeTruthy();
  });

  it("opens the whole list from its button", async () => {
    render(<Combobox label="Country" items={COUNTRIES} />);
    await user().click(screen.getByRole("button"));
    expect(options()).toEqual(["Netherlands", "New Zealand", "Norway", "South Africa"]);
  });

  it("keeps a disabled item unpickable", async () => {
    render(<Combobox label="Country" items={COUNTRIES} />);
    await user().click(screen.getByRole("button"));
    expect(screen.getByRole("option", { name: "Norway" }).getAttribute("aria-disabled")).toBe(
      "true",
    );
  });

  it("posts the chosen value under name", () => {
    render(
      <form aria-label="Address">
        <Combobox label="Country" items={COUNTRIES} defaultValue="nl" name="country" />
      </form>,
    );
    const data = new FormData(screen.getByRole<HTMLFormElement>("form", { name: "Address" }));
    expect(data.get("country")).toBe("nl");
  });

  it("describes the field by its hint, and with an error marks it invalid", () => {
    render(<Combobox label="Country" items={COUNTRIES} hint="Where you live" error="Pick one" />);
    expect(
      screen.getByRole("combobox", { name: "Country", description: "Where you live Pick one" }),
    ).not.toBeNull();
    expect(field().getAttribute("aria-invalid")).toBe("true");
  });

  it("disables the field", () => {
    render(<Combobox label="Country" items={COUNTRIES} disabled />);
    expect(field().disabled).toBe(true);
  });
});

describe("Combobox with multiple", () => {
  it("with multiple, picks many and reports them as a string[]", async () => {
    const onChange = vi.fn<(value: string[]) => void>();
    render(<Combobox label="Country" items={COUNTRIES} multiple onChange={onChange} />);
    await user().click(screen.getByRole("button"));
    await user().click(screen.getByRole("option", { name: "Netherlands" }));
    await user().click(screen.getByRole("option", { name: "South Africa" }));
    expect(onChange).toHaveBeenLastCalledWith(["nl", "za"]);
  });

  it("with multiple, Enter toggles the keyed option and keeps the list open", async () => {
    const onChange = vi.fn<(value: string[]) => void>();
    render(<Combobox label="Country" items={COUNTRIES} multiple onChange={onChange} />);
    await user().click(field());
    await user().keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(["nl"]);
    expect(screen.getByRole("listbox")).toBeTruthy();
    await user().keyboard("{Enter}");
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("with multiple, Backspace in an empty input drops the last pick", async () => {
    const onChange = vi.fn<(value: string[]) => void>();
    render(
      <Combobox
        label="Country"
        items={COUNTRIES}
        multiple
        defaultValue={["nl", "za"]}
        onChange={onChange}
      />,
    );
    await user().click(field());
    await user().keyboard("{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith(["nl"]);
  });

  it("with multiple, the listbox is aria-multiselectable and each pick aria-selected", async () => {
    render(<Combobox label="Country" items={COUNTRIES} multiple defaultValue={["nz"]} />);
    await user().click(field());
    expect(screen.getByRole("listbox").getAttribute("aria-multiselectable")).toBe("true");
    expect(screen.getByRole("option", { name: "New Zealand" }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(screen.getByRole("option", { name: "Netherlands" }).getAttribute("aria-selected")).toBe(
      "false",
    );
  });

  it("with multiple, a chip's remove button drops that pick", async () => {
    const onChange = vi.fn<(value: string[]) => void>();
    render(
      <Combobox
        label="Country"
        items={COUNTRIES}
        multiple
        defaultValue={["nl", "za"]}
        onChange={onChange}
      />,
    );
    await user().click(screen.getByRole("button", { name: "Remove Netherlands" }));
    expect(onChange).toHaveBeenLastCalledWith(["za"]);
    expect(screen.queryByRole("button", { name: "Remove Netherlands" })).toBeNull();
  });

  it("with multiple, posts one value per pick under name, and nothing when none", () => {
    render(
      <>
        <form aria-label="Many">
          <Combobox
            label="Country"
            items={COUNTRIES}
            multiple
            defaultValue={["nl", "za"]}
            name="c"
          />
        </form>
        <form aria-label="None">
          <Combobox label="Other" items={COUNTRIES} multiple name="c" />
        </form>
      </>,
    );
    const data = (name: string) =>
      new FormData(screen.getByRole<HTMLFormElement>("form", { name })).getAll("c");
    expect(data("Many")).toEqual(["nl", "za"]);
    expect(data("None")).toEqual([]);
  });

  it("with multiple and required, an empty field is invalid", async () => {
    render(
      <form aria-label="Pick">
        <Combobox label="Country" items={COUNTRIES} multiple required />
        <button type="submit">Send</button>
      </form>,
    );
    await user().click(screen.getByRole("button", { name: "Send" }));
    expect(field().getAttribute("aria-invalid")).toBe("true");
    const describedBy = field().getAttribute("aria-describedby") ?? "";
    const said = describedBy.split(" ").map((id) => document.getElementById(id)?.textContent ?? "");
    expect(said.join("").length).toBeGreaterThan(0);
  });

  it("with multiple, a pick clears the typed filter", async () => {
    render(<Combobox label="Country" items={COUNTRIES} multiple />);
    await user().type(field(), "Zea");
    await user().click(screen.getByRole("option", { name: "New Zealand" }));
    expect(field().value).toBe("");
    await user().keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Remove New Zealand" })).toBeTruthy();
  });
});
