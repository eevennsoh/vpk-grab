import { describe, expect, it } from "vite-plus/test";
import { getAnchoredDropdownPosition } from "../src/utils/get-anchored-dropdown-position.js";

const dropdownOptions = {
  anchor: { x: 250, y: 440, edge: "bottom" },
  measuredWidth: 160,
  measuredHeight: 140,
  viewportWidth: 500,
  viewportHeight: 500,
  anchorGapPx: 8,
  viewportPaddingPx: 8,
  offscreenPosition: { left: -9999, top: -9999 },
} satisfies Parameters<typeof getAnchoredDropdownPosition>[0];

describe("getAnchoredDropdownPosition", () => {
  it("keeps the toolbar anchor when the selector label is clear", () => {
    expect(
      getAnchoredDropdownPosition({
        ...dropdownOptions,
        avoidBounds: { left: 20, right: 140, top: 100, bottom: 128 },
      }),
    ).toEqual({ left: 170, top: 292 });
  });

  it("moves above a colliding selector label when neither side has room", () => {
    expect(
      getAnchoredDropdownPosition({
        ...dropdownOptions,
        avoidBounds: { left: 60, right: 440, top: 320, bottom: 348 },
      }),
    ).toEqual({ left: 170, top: 172 });
  });

  it("moves sideways when the selector label blocks the available vertical space", () => {
    expect(
      getAnchoredDropdownPosition({
        ...dropdownOptions,
        measuredHeight: 300,
        avoidBounds: { left: 210, right: 290, top: 210, bottom: 238 },
      }),
    ).toEqual({ left: 42, top: 132 });
  });

  it("keeps collision avoidance inside an offset viewport", () => {
    expect(
      getAnchoredDropdownPosition({
        ...dropdownOptions,
        anchor: { x: 350, y: 490, edge: "bottom" },
        viewportLeft: 100,
        viewportTop: 50,
        avoidBounds: { left: 160, right: 540, top: 370, bottom: 398 },
      }),
    ).toEqual({ left: 270, top: 222 });
  });
});
