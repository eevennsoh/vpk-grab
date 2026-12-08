import { describe, expect, it } from "vite-plus/test";
import type { ElementSpecRow, ElementSpecSection } from "../src/types.js";
import { groupSpecRows } from "../src/utils/group-spec-rows.js";

const row = (
  property: string,
  sectionTitle: string,
  isApplied: boolean,
  override?: ElementSpecRow["override"],
): ElementSpecRow => ({ property, sectionTitle, value: "0px", isApplied, override });

const createSections = (): ElementSpecSection[] => [
  {
    title: "Appearance",
    rows: [row("background-color", "Appearance", true), row("opacity", "Appearance", false)],
  },
  {
    title: "Spacing",
    rows: [row("margin", "Spacing", false), row("padding", "Spacing", true)],
  },
  { title: "Layout", rows: [row("display", "Layout", true)] },
];

const properties = (rows: ElementSpecRow[]) => rows.map((specRow) => specRow.property);

describe("groupSpecRows", () => {
  it("returns only applied rows in section order", () => {
    const grouped = groupSpecRows(createSections(), null);
    expect(properties(grouped)).toEqual(["background-color", "padding", "display"]);
  });

  it("keeps a row switched off among the applied rows", () => {
    const sections = createSections();
    sections[1].rows[1] = row("padding", "Spacing", true, {
      isOff: true,
      value: null,
      token: null,
    });
    expect(properties(groupSpecRows(sections, null))).toContain("padding");
  });

  it("omits overridden rows that were not originally applied", () => {
    const sections = createSections();
    sections[1].rows[0] = row("margin", "Spacing", false, {
      isOff: false,
      value: "4px",
      token: null,
    });
    expect(properties(groupSpecRows(sections, null))).toEqual([
      "background-color",
      "padding",
      "display",
    ]);
  });

  it("keeps the original order and membership while pinned", () => {
    const sections = createSections();
    sections[1].rows[0] = row("margin", "Spacing", true);
    const grouped = groupSpecRows(sections, ["padding", "display", "background-color"]);
    expect(properties(grouped)).toEqual(["padding", "display", "background-color"]);
  });

  it("skips frozen properties the element no longer lists", () => {
    const grouped = groupSpecRows(createSections(), ["gap", "padding"]);
    expect(properties(grouped)).toEqual(["padding"]);
  });
});
