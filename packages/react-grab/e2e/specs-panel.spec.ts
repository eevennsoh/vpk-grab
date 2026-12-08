import type { Locator, Page } from "@playwright/test";
import {
  DROPDOWN_ANCHOR_GAP_PX,
  DROPDOWN_VIEWPORT_PADDING_PX,
  SPECS_PANEL_CURSOR_GAP_PX,
} from "../src/constants.js";
// The specs panel: the design tokens it names for applied properties, the
// Shift pin that lets the pointer reach it, and the checkbox, value field and
// token menu a pinned panel gives every row.
import { test, expect } from "./fixtures.js";
import {
  PANEL_SELECTOR,
  PINNED_PANEL_SELECTOR,
  STYLE_ACTION_SELECTOR,
  STYLE_TOGGLE_SELECTOR,
  STYLE_SHORTCUT,
  HIERARCHY_MENU_SELECTOR,
  RESET_SELECTOR,
  RATIO_LOCK_SELECTOR,
  AWAY_POSITION,
  installSpecsFixture,
  openStylePalette,
  specRow,
  getStyle,
  getCenter,
  inspect,
  pinAndReach,
  specToggle,
  clickInside,
  toggle,
  toggleRatioLock,
  typeValue,
  expandSpecRow,
  prepareBoxSpecs,
  resetSpecRow,
  expectStyles,
  getRenderedSize,
  expectRenderedRatio,
  moveToSpecsElement,
} from "./specs-panel-fixture.js";

const expectRestingPaletteGap = async (page: Page, surface: Locator) => {
  const action = page.locator(STYLE_ACTION_SELECTOR);
  await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y);
  await expect
    .poll(async () => {
      const [button, panel] = await Promise.all([action.boundingBox(), surface.boundingBox()]);
      return button && panel ? button.y - panel.y - panel.height : Number.NaN;
    })
    .toBeCloseTo(DROPDOWN_ANCHOR_GAP_PX, 0);
};

const expectStyleActionAligned = async (action: Locator) => {
  const alignment = await action.evaluate((button) => {
    const label = button.parentElement;
    if (!label) return null;
    const pill = label.querySelector("[data-react-grab-completion]") ?? label;
    const buttonBounds = button.getBoundingClientRect();
    const pillBounds = pill.getBoundingClientRect();
    return {
      isLeftOfPill: buttonBounds.right < pillBounds.left,
      centerOffset:
        (buttonBounds.top + buttonBounds.bottom - pillBounds.top - pillBounds.bottom) / 2,
    };
  });
  expect(alignment?.isLeftOfPill).toBe(true);
  expect(alignment?.centerOffset).toBeCloseTo(0, 1);
};

const expectStylePaletteBelow = async (page: Page, action: Locator) => {
  const button = await action.boundingBox();
  const surface = await page.locator(PANEL_SELECTOR).locator(":scope > div").first().boundingBox();
  if (!button || !surface) throw new Error("Expected a visible Style button and palette");
  expect(Math.abs(surface.x - button.x)).toBeLessThanOrEqual(1);
  expect(
    Math.abs(surface.y - button.y - button.height - DROPDOWN_ANCHOR_GAP_PX),
  ).toBeLessThanOrEqual(1);
};

const expectStyleIconColor = async (action: Locator, token: string) => {
  await expect
    .poll(() =>
      action.locator("svg").evaluate((svg, colorToken) => {
        const computedStyle = getComputedStyle(svg);
        const colorParser = document.createElement("canvas").getContext("2d");
        if (!colorParser) return false;
        colorParser.fillStyle = computedStyle.color;
        const iconColor = colorParser.fillStyle;
        colorParser.fillStyle = computedStyle.getPropertyValue(colorToken);
        return colorParser.fillStyle === iconColor;
      }, token),
    )
    .toBe(true);
};

const expectSelectionLabelClear = (
  page: Page,
  label = page.locator("[data-react-grab-selection-label]:not([data-react-grab-label-instance])"),
) =>
  expect
    .poll(async () => {
      const [palette, labelBounds] = await Promise.all([
        page.locator(PANEL_SELECTOR).boundingBox(),
        label.boundingBox(),
      ]);
      if (!palette || !labelBounds) return false;
      return (
        palette.x + palette.width <= labelBounds.x ||
        labelBounds.x + labelBounds.width <= palette.x ||
        palette.y + palette.height <= labelBounds.y ||
        labelBounds.y + labelBounds.height <= palette.y
      );
    })
    .toBe(true);

const openSpecValueMenu = async (page: Page, property: string) => {
  await specRow(page, property).locator("[data-react-grab-spec-menu-trigger]").click();
  const menu = page.getByRole("dialog", { name: `${property} values`, exact: true });
  await expect(menu).toBeVisible();
  return menu;
};

const expectAppliedTokens = async (page: Page, property: string, tokenNames: string[]) => {
  const menu = await openSpecValueMenu(page, property);
  await expect
    .poll(() =>
      menu
        .locator("[data-react-grab-spec-current-token]")
        .evaluateAll((options) =>
          options.map((option) => option.getAttribute("data-react-grab-spec-option")).sort(),
        ),
    )
    .toEqual([...tokenNames].sort());
  await expect(menu.getByRole("option", { selected: true })).toHaveCount(
    tokenNames.length === 1 ? 1 : 0,
  );
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
};

test.describe("specs panel", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect.poll(() => reactGrab.isToolbarVisible(), { timeout: 3000 }).toBe(true);
    await installSpecsFixture(page);
    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y);
    await reactGrab.activate();
  });

  test("the toolbar and 1 toggle the palette as it follows the hovered element", async ({
    reactGrab,
    page,
  }) => {
    await reactGrab.hoverUntilTargetSelected('[data-testid="specs-token-button"]');
    const toggle = page.locator(STYLE_TOGGLE_SELECTOR);
    const palette = page.locator(PANEL_SELECTOR);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(PANEL_SELECTOR)).toHaveCount(0);
    await page.keyboard.press(STYLE_SHORTCUT);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(palette).toBeVisible();
    await expect(page.locator(STYLE_ACTION_SELECTOR)).toHaveCount(0);
    await expect(rowValue(page, "border-radius")).toHaveText("6px");

    await reactGrab.hoverUntilTargetSelected('[data-testid="specs-plain-button"]');
    await expect(palette).toBeVisible();
    await expect(specRow(page, "border-radius")).toHaveCount(0);
    await expect(page.locator(STYLE_ACTION_SELECTOR)).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(palette).toHaveCount(0);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await reactGrab.hoverUntilTargetSelected('[data-testid="specs-token-button"]');
    await expect(palette).toBeVisible();
    await page.keyboard.press(STYLE_SHORTCUT);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(palette).toHaveCount(0);
  });

  test("the hover palette follows the cursor and keeps the tooltip clear at viewport edges", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const target = '[data-testid="specs-box-button"]';
    const palette = page.locator(PANEL_SELECTOR);
    const expectNearCursor = (pointerX: number, side: "left" | "right") =>
      expect
        .poll(async () => {
          const panel = await palette.boundingBox();
          if (!panel) return false;
          const gap = side === "right" ? panel.x - pointerX : pointerX - panel.x - panel.width;
          return gap >= SPECS_PANEL_CURSOR_GAP_PX - 1 && gap <= 96;
        })
        .toBe(true);

    await inspect(page, "specs-box-button");
    const center = await getCenter(page, target);
    await expectNearCursor(center.x, "right");
    await expectSelectionLabelClear(page);
    const movedPointer = { x: center.x + 30, y: center.y + 18 };
    await page.mouse.move(movedPointer.x, movedPointer.y);
    await expectNearCursor(movedPointer.x, "right");
    await expectSelectionLabelClear(page);

    await page.getByTestId("specs-box-button").evaluate((element) => {
      element.style.left = "1060px";
    });
    await inspect(page, "specs-box-button");
    const edgeCenter = await getCenter(page, target);
    await expectNearCursor(edgeCenter.x, "left");
    await expectSelectionLabelClear(page);

    await page.setViewportSize({ width: 480, height: 550 });
    await page.getByTestId("specs-box-button").evaluate((element) => {
      element.style.left = "140px";
    });
    await inspect(page, "specs-box-button");
    await expectSelectionLabelClear(page);
  });

  test("the open Style palette clears the wider Copied pill after selection", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await inspect(page, "specs-box-button");
    await expectSelectionLabelClear(page);

    await clickInside(page, '[data-testid="specs-box-button"]');
    const pill = page.locator("[data-react-grab-completion]");
    await expectSelectionLabelClear(page, pill);

    await page.keyboard.down("Shift");
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toBeVisible();
    await expectSelectionLabelClear(page, pill);
    await page.keyboard.up("Shift");
  });

  test("the round Style button previews on hover and toggles the pin on click", async ({
    reactGrab,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    const target = '[data-testid="specs-plain-button"]';
    await reactGrab.hoverUntilSelected(target);
    await clickInside(page, target);
    const action = page.locator(STYLE_ACTION_SELECTOR);
    const palette = page.locator(PANEL_SELECTOR);
    const pill = page.locator("[data-react-grab-completion]");
    const styleIcon = action.locator("svg");
    await expect(pill).toBeVisible();
    await expectStyleIconColor(action, "--rg-text-secondary");
    await expect(styleIcon).toHaveCSS("opacity", "0.5");

    await action.hover();
    await expect(palette).toBeVisible();
    await expect(palette).not.toHaveAttribute("data-pinned");
    await expectStylePaletteBelow(page, action);
    await expectStyleIconColor(action, "--rg-text-primary");
    await expect(styleIcon).toHaveCSS("opacity", "1");
    const button = await action.boundingBox();
    if (!button) throw new Error("Expected a visible Style button");
    await page.mouse.move(
      button.x + button.width / 2,
      button.y + button.height + DROPDOWN_ANCHOR_GAP_PX,
    );
    await expect(palette).toBeVisible();
    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y);
    await expect(palette).toHaveCount(0);
    await expect(styleIcon).toHaveCSS("opacity", "0.5");

    await action.hover();
    await expect(palette).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(palette).toHaveCount(0);
    await expect(pill).toBeVisible();
    await action.click();
    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y);
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toBeVisible();
    await expectStylePaletteBelow(page, action);
    await expectStyleIconColor(action, "--rg-accent");
    await expect(styleIcon).toHaveCSS("opacity", "1");

    await action.click();
    await expect(palette).toHaveCount(0);
    await expect(action).toHaveAttribute("aria-expanded", "false");
    await expect(pill).toBeVisible();
    await openStylePalette(page);
  });

  test("the Copied pill opens editable styles with Grab inactive", async ({ reactGrab, page }) => {
    const target = '[data-testid="specs-plain-button"]';
    await reactGrab.hoverUntilSelected(target);
    await clickInside(page, target);
    const pill = page.locator("[data-react-grab-completion]");
    const action = page.locator(STYLE_ACTION_SELECTOR);
    await expect(pill).toBeVisible();
    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await expect(action).toBeVisible();
    await expectStyleActionAligned(action);

    await openStylePalette(page);
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toBeFocused();
    await expect(action).toHaveAttribute("aria-expanded", "true");
    await toggle(page, "padding");
    await expect(specToggle(page, "padding")).toHaveAttribute("aria-checked", "false");
    await expect(pill).toBeVisible();
    await toggle(page, "padding");
    await expect(specToggle(page, "padding")).toHaveAttribute("aria-checked", "true");
    await specRow(page, "padding").locator("[data-react-grab-spec-value]").click();
    await specRow(page, "padding").locator("[data-react-grab-spec-input]").press("Escape");
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toBeVisible();
    await expect(pill).toBeVisible();
  });

  test("reveals applied tokens only in the value menu", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "padding");

    await expect(rowValue(page, "padding")).toHaveText("8px");
    await expect(specRow(page, "padding")).not.toContainText("--ds-space-050");
    await expectAppliedTokens(page, "padding", ["--ds-space-050"]);
    await expectAppliedTokens(page, "background-color", ["--ds-background-brand-bold"]);
    await expectAppliedTokens(page, "color", ["--ds-text-inverse"]);
  });

  test("marks the applied token behind overlapping utilities and Tailwind variables", async ({
    page,
  }) => {
    await inspect(page, "specs-token-button");
    await pinAndReach(page, "padding");

    await expect(rowValue(page, "padding")).toHaveText("8px 12px");
    await expectAppliedTokens(page, "padding", ["--ds-space-050"]);
    await expectAppliedTokens(page, "border-radius", ["--ds-radius-medium"]);
    await expectAppliedTokens(page, "box-shadow", ["--ds-shadow-raised"]);
  });

  test("a literal matching a token value opens without a selection", async ({ page }) => {
    await page.getByTestId("specs-token-button").evaluate((element) => {
      element.classList.add("tk-literal-radius");
    });
    await inspect(page, "specs-token-button");
    await pinAndReach(page, "border-radius");
    await expect(rowValue(page, "border-radius")).toHaveText("6px");

    const menu = await openSpecValueMenu(page, "border-radius");
    await expect(menu.locator('[data-react-grab-spec-option="--ds-radius-medium"]')).toBeVisible();
    await expect(menu.getByRole("option", { selected: true })).toHaveCount(0);
    const filter = menu.getByRole("textbox", { name: "Filter tokens and values" });
    await expect(filter).not.toHaveAttribute("aria-activedescendant");
    await filter.press("Enter");
    await expect(menu).toBeVisible();
    await expect(specRow(page, "border-radius")).not.toHaveAttribute("data-overridden");
  });

  test("Shift pins the panel instead of opening the element tree", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    await inspect(page, "specs-token-button");
    await expect(page.locator(PANEL_SELECTOR)).toHaveCSS("pointer-events", "none");

    await page.keyboard.down("Shift");
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(1);
    await expect(page.locator(PANEL_SELECTOR)).toHaveCSS("pointer-events", "auto");
    await expect(page.locator(HIERARCHY_MENU_SELECTOR)).toHaveCount(0);

    await page.keyboard.up("Shift");
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
  });

  test("a pinned panel holds its element while the pointer travels to it", async ({ page }) => {
    await inspect(page, "specs-token-button");
    // The component name is looked up after the panel opens and makes its
    // header a line taller, so measure once the panel has stopped resizing.
    const panel = page.locator(PANEL_SELECTOR);
    let panelBefore = await panel.boundingBox();
    await expect
      .poll(async () => {
        const box = await panel.boundingBox();
        const isSettled = JSON.stringify(box) === JSON.stringify(panelBefore);
        panelBefore = box;
        return isSettled;
      })
      .toBe(true);

    await pinAndReach(page, "padding");

    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(1);
    expect(await page.locator(PANEL_SELECTOR).boundingBox()).toEqual(panelBefore);
    await expectSelectionLabelClear(page);
    await expect(rowValue(page, "border-radius")).toHaveText("6px");

    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y, { steps: 8 });
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
  });

  test("the checkbox switches an applied property off and on again", async ({
    reactGrab,
    page,
  }) => {
    await inspect(page, "specs-token-button");
    await pinAndReach(page, "padding");
    expect(await getStyle(page, "specs-token-button", "padding-left")).toBe("12px");

    await toggle(page, "padding");
    expect(await getStyle(page, "specs-token-button", "padding-left")).toBe("0px");
    await expect(specRow(page, "padding")).toHaveAttribute("data-off", "");
    await expect(specToggle(page, "padding")).toHaveAttribute("aria-checked", "false");
    await expect(specRow(page, "padding").locator("[data-react-grab-spec-value]")).toHaveText(
      "8px 12px",
    );
    expect(await reactGrab.isOverlayVisible()).toBe(true);

    await toggle(page, "padding");
    expect(await getStyle(page, "specs-token-button", "padding-left")).toBe("12px");
    await expect(specRow(page, "padding")).not.toHaveAttribute("data-off");
  });

  test("the palette lists only applied styles", async ({ page }) => {
    await inspect(page, "specs-token-button");

    const applied = page.locator("[data-react-grab-specs-applied]");
    await expect(applied.locator('[data-react-grab-spec-row="padding"]')).toHaveCount(1);
    await expect(applied.locator('[data-react-grab-spec-row="background-color"]')).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Appearance", exact: true })).toHaveCount(0);
    await expect(specRow(page, "border-width")).toHaveCount(0);
    await expect(specRow(page, "opacity")).toHaveCount(0);
    await expect(specRow(page, "gap")).toHaveCount(0);
  });

  test("display falls back to the tag's default rather than inline", async ({ page }) => {
    await inspect(page, "specs-token-button");
    await pinAndReach(page, "display");

    await toggle(page, "display");
    expect(await getStyle(page, "specs-token-button", "display")).toBe("inline-block");
  });

  test("a typed value is applied and can be reset", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "padding");

    await typeValue(page, "padding", "20px");
    expect(await getStyle(page, "specs-plain-button", "padding-left")).toBe("20px");
    await expect(specRow(page, "padding")).toHaveAttribute("data-overridden", "");

    await clickInside(page, '[data-react-grab-spec-row="padding"] [data-react-grab-spec-reset]');
    expect(await getStyle(page, "specs-plain-button", "padding-left")).toBe("8px");
    await expect(specRow(page, "padding")).not.toHaveAttribute("data-overridden");
  });

  test("a value the browser rejects is not applied", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "padding");

    await typeValue(page, "padding", "solidd");
    const input = specRow(page, "padding").locator("[data-react-grab-spec-input]");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    expect(await getStyle(page, "specs-plain-button", "padding-left")).toBe("8px");

    await input.press("Escape");
    await expect(input).toHaveCount(0);
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(1);
  });

  test("Shift typed into a value does not re-pin or open the element tree", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "background-color");

    await clickInside(
      page,
      '[data-react-grab-spec-row="background-color"] [data-react-grab-spec-value]',
    );
    const input = specRow(page, "background-color").locator("[data-react-grab-spec-input]");
    await input.pressSequentially("RED");
    await expect(input).toHaveValue("RED");
    await expect(page.locator(HIERARCHY_MENU_SELECTOR)).toHaveCount(0);
    await input.press("Enter");
    expect(await getStyle(page, "specs-plain-button", "background-color")).toBe("rgb(255, 0, 0)");
  });

  test("clicking the same chevron closes and reopens its token menu", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "background-color");

    const chevron = specRow(page, "background-color").locator(
      "[data-react-grab-spec-menu-trigger]",
    );
    const menu = page.getByRole("dialog", { name: "background-color values", exact: true });
    const filter = menu.getByRole("textbox", { name: "Filter tokens and values" });

    await chevron.hover();
    const insets = await chevron.evaluate((button) => {
      const row = button.closest("[data-react-grab-spec-row]");
      if (!row) throw new Error("Expected the chevron inside a Style row");
      const rowBounds = row.getBoundingClientRect();
      const buttonBounds = button.getBoundingClientRect();
      return {
        top: buttonBounds.top - rowBounds.top,
        bottom: rowBounds.bottom - buttonBounds.bottom,
        right: rowBounds.right - buttonBounds.right,
      };
    });
    expect(insets.right).toBeCloseTo(insets.top, 2);
    expect(insets.right).toBeCloseTo(insets.bottom, 2);

    await chevron.click();
    await expect(chevron).toHaveAttribute("aria-expanded", "true");
    await expect(filter).toBeFocused();
    await filter.fill("hovered");

    await chevron.click();
    await expect(menu).toHaveCount(0);
    await expect(chevron).toHaveAttribute("aria-expanded", "false");

    await chevron.click();
    await expect(menu).toBeVisible();
    await expect(filter).toHaveValue("");
  });

  test("picking a token from the menu applies it", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "background-color");

    await clickInside(
      page,
      '[data-react-grab-spec-row="background-color"] [data-react-grab-spec-menu-trigger]',
    );
    const filter = page.locator("[data-react-grab-spec-value-filter]");
    await expect(filter).toBeFocused();
    await expect(
      page.locator('[data-react-grab-spec-option="--ds-background-brand-bold"]'),
    ).toHaveAttribute("aria-selected", "true");

    await filter.fill("hovered");
    await page
      .locator('[data-react-grab-spec-option="--ds-background-brand-bold-hovered"]')
      .click();
    await expect(page.locator("[data-react-grab-spec-value-menu]")).toHaveCount(0);
    expect(await getStyle(page, "specs-plain-button", "background-color")).toBe("rgb(0, 85, 204)");
    await expect(specRow(page, "background-color")).toHaveAttribute("data-overridden", "");
    await expectAppliedTokens(page, "background-color", ["--ds-background-brand-bold-hovered"]);
  });

  test("Enter chooses a Specs value without copying an element", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "background-color");
    await clickInside(
      page,
      '[data-react-grab-spec-row="background-color"] [data-react-grab-spec-menu-trigger]',
    );
    const filter = page.locator("[data-react-grab-spec-value-filter]");
    await filter.pressSequentially("hovered");
    await filter.press("Enter");
    await expect(page.locator("[data-react-grab-spec-value-menu]")).toHaveCount(0);
    expect(await getStyle(page, "specs-plain-button", "background-color")).toBe("rgb(0, 85, 204)");
    await expect(page.locator("[data-react-grab-completion]")).toHaveCount(0);
  });

  test("the menu offers keywords for keyword properties", async ({ page }) => {
    await inspect(page, "specs-token-button");
    await pinAndReach(page, "display");

    await clickInside(
      page,
      '[data-react-grab-spec-row="display"] [data-react-grab-spec-menu-trigger]',
    );
    await page.locator("[data-react-grab-spec-value-filter]").fill("flex");
    await page.locator('[data-react-grab-spec-option="flex"]').click();
    expect(await getStyle(page, "specs-token-button", "display")).toBe("flex");
  });

  test("the pin button keeps the panel open until Escape", async ({ page }) => {
    await inspect(page, "specs-token-button");
    await pinAndReach(page, "padding");

    await clickInside(page, "[data-react-grab-specs-pin]");
    await expect(page.locator("[data-react-grab-specs-pin]")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y, { steps: 8 });
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(1);

    await page.keyboard.press("Escape");
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
  });

  test("Reset switches everything back on", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "background-color");
    await expect(page.locator(RESET_SELECTOR)).toHaveCount(0);

    await toggle(page, "background-color");
    expect(await getStyle(page, "specs-plain-button", "background-color")).toBe("rgba(0, 0, 0, 0)");
    await toggle(page, "padding");
    expect(await getStyle(page, "specs-plain-button", "padding-left")).toBe("0px");

    await page.locator(RESET_SELECTOR).click();
    expect(await getStyle(page, "specs-plain-button", "background-color")).toBe(
      "rgb(12, 102, 228)",
    );
    expect(await getStyle(page, "specs-plain-button", "padding-left")).toBe("8px");
    await expect(page.locator(RESET_SELECTOR)).toHaveCount(0);
    expect(
      await page.locator("[data-testid='specs-plain-button']").getAttribute("style"),
    ).not.toContain("unset");
  });

  test("a property left off stays in Applied when inspected again", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "background-color");
    await toggle(page, "background-color");

    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y, { steps: 8 });
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
    await inspect(page, "specs-plain-button");

    const offRow = page.locator(
      '[data-react-grab-specs-applied] [data-react-grab-spec-row="background-color"]',
    );
    await expect(offRow).toHaveAttribute("data-off", "");
    await pinAndReach(page, "background-color");
    await expectAppliedTokens(page, "background-color", []);
    await toggle(page, "background-color");
    await expectAppliedTokens(page, "background-color", ["--ds-background-brand-bold"]);
  });
});

const PADDING_PROPERTIES = ["padding-top", "padding-right", "padding-bottom", "padding-left"];
const CORNER_PROPERTIES = [
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
];
const rowValue = (page: Page, property: string) =>
  specRow(page, property).locator("[data-react-grab-spec-value]");

test.describe("expanded specs and ratio lock", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect.poll(() => reactGrab.isToolbarVisible(), { timeout: 3000 }).toBe(true);
    await installSpecsFixture(page);
    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y);
    await reactGrab.activate();
  });

  test("expands padding in side order and collapses without changing the shorthand", async ({
    page,
  }) => {
    await prepareBoxSpecs(page);
    const children = page.locator('[data-react-grab-spec-row^="padding-"]');
    await expect(children.locator("[data-react-grab-spec-value]")).toHaveText([
      "4px",
      "8px",
      "12px",
      "16px",
    ]);
    await expect(children.locator("span.font-mono")).toHaveText(["Top", "Right", "Bottom", "Left"]);
    await expect(rowValue(page, "padding")).toHaveText("4px 8px 12px 16px");
    await specRow(page, "padding").locator("[data-react-grab-spec-expand]").click();
    await expect(children).toHaveCount(0);
    await expect(rowValue(page, "padding")).toHaveText("4px 8px 12px 16px");
  });

  test("collapsing commits valid side drafts, discards invalid drafts and releases focus", async ({
    page,
  }) => {
    await prepareBoxSpecs(page);
    const expandControl = specRow(page, "padding").locator("[data-react-grab-spec-expand]");
    await rowValue(page, "padding-top").click();
    await specRow(page, "padding-top").locator("[data-react-grab-spec-input]").fill("22px");
    await expandControl.click();
    await expect(specRow(page, "padding-top")).toHaveCount(0);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "22px",
      "8px",
      "12px",
      "16px",
    ]);
    await expandSpecRow(page, "padding");
    await rowValue(page, "padding-top").click();
    await specRow(page, "padding-top").locator("[data-react-grab-spec-input]").fill("invalid");
    await expandControl.click();
    await expect(specRow(page, "padding-top")).toHaveCount(0);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "22px",
      "8px",
      "12px",
      "16px",
    ]);
    await page.mouse.move(0, 0, { steps: 8 });
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
  });

  test("editing one side updates only that side and the applied shorthand", async ({ page }) => {
    await prepareBoxSpecs(page);
    await typeValue(page, "padding-right", "24px");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "4px",
      "24px",
      "12px",
      "16px",
    ]);
    await expect(rowValue(page, "padding")).toHaveText("4px 24px 12px 16px");
    await expect(
      page.locator('[data-react-grab-specs-applied] [data-react-grab-spec-row="padding"]'),
    ).toHaveAttribute("data-overridden", "");
  });

  test("the last shorthand or side edit wins without changing other sides", async ({ page }) => {
    await prepareBoxSpecs(page);
    await typeValue(page, "padding-right", "24px");
    await typeValue(page, "padding", "20px");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "20px",
      "20px",
      "20px",
    ]);
    await expect(
      page.locator('[data-react-grab-spec-row^="padding-"] [data-react-grab-spec-value]'),
    ).toHaveText(["20px", "20px", "20px", "20px"]);
    await typeValue(page, "padding-bottom", "30px");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "20px",
      "30px",
      "20px",
    ]);
    await expect(rowValue(page, "padding")).toHaveText("20px 20px 30px");
    await typeValue(page, "padding", "var(--ds-space-050)");
    await typeValue(page, "padding-bottom", "30px");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, ["2px", "2px", "30px", "2px"]);
  });

  test("side and row resets restore originals and undo and redo each move one edit", async ({
    reactGrab,
    page,
  }) => {
    await prepareBoxSpecs(page);
    await typeValue(page, "padding", "20px");
    await typeValue(page, "padding-right", "30px");
    await page.keyboard.press(`${reactGrab.modifierKey}+z`);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "20px",
      "20px",
      "20px",
    ]);
    await page.keyboard.press(`${reactGrab.modifierKey}+Shift+z`);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "30px",
      "20px",
      "20px",
    ]);
    await resetSpecRow(page, "padding-right");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "8px",
      "20px",
      "20px",
    ]);
    await page.keyboard.press(`${reactGrab.modifierKey}+z`);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "30px",
      "20px",
      "20px",
    ]);
    await page.keyboard.press(`${reactGrab.modifierKey}+Shift+z`);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "8px",
      "20px",
      "20px",
    ]);
    await resetSpecRow(page, "padding");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "4px",
      "8px",
      "12px",
      "16px",
    ]);
    await expect(specRow(page, "padding")).not.toHaveAttribute("data-overridden");
  });

  test("the shorthand toggle preserves side overrides", async ({ page }) => {
    await prepareBoxSpecs(page);
    await typeValue(page, "padding-left", "40px");
    await toggle(page, "padding");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, ["0px", "0px", "0px", "0px"]);
    await toggle(page, "padding");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "4px",
      "8px",
      "12px",
      "40px",
    ]);
  });

  test("a side toggle restores its value and removes its override when turned back on", async ({
    page,
  }) => {
    await prepareBoxSpecs(page);
    await toggle(page, "padding-top");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "0px",
      "8px",
      "12px",
      "16px",
    ]);
    await toggle(page, "padding-top");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "4px",
      "8px",
      "12px",
      "16px",
    ]);
    await expect(specRow(page, "padding")).not.toHaveAttribute("data-overridden");
  });

  test("radius corners follow clockwise order and edit independently", async ({ page }) => {
    await prepareBoxSpecs(page, "border-radius");
    await expect(
      page
        .locator('[data-react-grab-spec-row$="-radius"] [data-react-grab-spec-value]')
        .filter({ hasText: /^\d+px$/ }),
    ).toHaveText(["2px", "4px", "6px", "8px"]);
    await expect(page.locator('[data-react-grab-spec-row$="-radius"] span.font-mono')).toHaveText([
      "border-radius",
      "Top left",
      "Top right",
      "Bottom right",
      "Bottom left",
    ]);
    await typeValue(page, "border-bottom-right-radius", "25px");
    await expectStyles(page, "specs-box-button", CORNER_PROPERTIES, ["2px", "4px", "25px", "8px"]);
    await expect(rowValue(page, "border-radius")).toHaveText("2px 4px 25px 8px");
    await typeValue(page, "border-top-left-radius", "10px 20px");
    await expectStyles(page, "specs-box-button", CORNER_PROPERTIES, [
      "10px 20px",
      "4px",
      "25px",
      "8px",
    ]);
    await expect(rowValue(page, "border-radius")).toHaveText(
      "10px 4px 25px 8px / 20px 4px 25px 8px",
    );
  });

  test("applied margin and border width expose their individual sides", async ({ page }) => {
    await prepareBoxSpecs(page, "margin");
    await typeValue(page, "margin-left", "18px");
    await expectStyles(
      page,
      "specs-box-button",
      ["margin-top", "margin-right", "margin-bottom", "margin-left"],
      ["2px", "4px", "6px", "18px"],
    );
    await expandSpecRow(page, "border-width");
    await typeValue(page, "border-left-width", "9px");
    await expectStyles(
      page,
      "specs-box-button",
      ["border-top-width", "border-right-width", "border-bottom-width", "border-left-width"],
      ["1px", "2px", "3px", "9px"],
    );
    await moveToSpecsElement(page, "specs-plain-button");
    await expect(specRow(page, "border-width")).toHaveCount(0);
  });

  test("expanded rows stay open on another element", async ({ page }) => {
    await prepareBoxSpecs(page);
    await moveToSpecsElement(page, "specs-plain-button");
    await expect(specRow(page, "padding").locator("[data-react-grab-spec-expand]")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(
      page.locator('[data-react-grab-spec-row^="padding-"] [data-react-grab-spec-value]'),
    ).toHaveText(["8px", "8px", "8px", "8px"]);
  });

  test("sub-row input validates, cancels, commits on blur and tabs in side order", async ({
    page,
  }) => {
    await prepareBoxSpecs(page);
    await typeValue(page, "padding-top", "invalid");
    const input = specRow(page, "padding-top").locator("[data-react-grab-specs-input]");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await input.press("Escape");
    await expect(input).toHaveCount(0);
    await rowValue(page, "padding-top").click();
    await input.fill("invalid");
    await input.press("Tab");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "4px",
      "8px",
      "12px",
      "16px",
    ]);
    for (const property of ["padding-right", "padding-bottom", "padding-left"]) {
      const sideInput = specRow(page, property).locator("[data-react-grab-specs-input]");
      await expect(sideInput).toBeFocused();
      await sideInput.press("Tab");
    }
    await rowValue(page, "padding-top").click();
    await input.fill("22px");
    await rowValue(page, "padding-right").click();
    await expect(input).toHaveCount(0);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "22px",
      "8px",
      "12px",
      "16px",
    ]);
    await rowValue(page, "padding-top").click();
    await input.fill("invalid");
    await rowValue(page, "padding-right").click();
    await expect(input).toHaveCount(0);
    await expect(rowValue(page, "padding-top")).toHaveText("22px");
  });

  test("sub-row token menu changes only that side", async ({ page }) => {
    await prepareBoxSpecs(page);
    await specRow(page, "padding-left").locator("[data-react-grab-spec-menu-trigger]").click();
    await page.locator("[data-react-grab-spec-value-filter]").fill("--ds-space-050");
    await page.locator('[data-react-grab-spec-option="--ds-space-050"]').click();
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, ["4px", "8px", "12px", "2px"]);
  });

  test("ratio connector is clickable and stays visible while locked", async ({ page }) => {
    await inspect(page, "specs-ratio-button");
    await pinAndReach(page, "display");
    const lock = page.locator(RATIO_LOCK_SELECTOR);
    const widthRow = specRow(page, "width");
    const heightRow = specRow(page, "height");
    const heightLabel = heightRow.getByText("height", { exact: true });
    const connectorColors = () =>
      lock.evaluate((button) => [
        getComputedStyle(button.querySelector("svg") ?? button).color,
        getComputedStyle(button, "::before").borderBlockStartColor,
        getComputedStyle(button, "::after").borderBlockEndColor,
      ]);
    const dimmedColor = await heightRow
      .locator("[data-react-grab-spec-menu-trigger]")
      .evaluate((button) => getComputedStyle(button).color);
    const hoverColor = await heightLabel.evaluate((label) => getComputedStyle(label).color);
    const lockedColor = "rgb(252, 167, 0)";
    const widthAtRest = await widthRow.boundingBox();
    const heightAtRest = await heightRow.boundingBox();
    await expect(lock).toHaveCSS("opacity", "0");

    await widthRow.getByText("width", { exact: true }).hover();
    await expect(lock).toHaveCSS("opacity", "1");
    await expect(lock).toHaveAccessibleName("Lock width and height ratio");
    await expect(lock).toHaveAttribute("aria-pressed", "false");
    expect(await connectorColors()).toEqual([dimmedColor, dimmedColor, dimmedColor]);
    const lockBounds = await lock.boundingBox();
    const labelBounds = await heightLabel.boundingBox();
    if (!widthAtRest || !heightAtRest || !lockBounds || !labelBounds) {
      throw new Error("Expected the dimension rows, label, and lock to be visible");
    }
    expect(await widthRow.boundingBox()).toEqual(widthAtRest);
    expect(await heightRow.boundingBox()).toEqual(heightAtRest);
    expect(lockBounds.x).toBeGreaterThan(labelBounds.x + labelBounds.width);
    expect(lockBounds.y + lockBounds.height / 2).toBeCloseTo(heightAtRest.y, 0);
    expect(
      await lock.evaluate((button) => [
        getComputedStyle(button, "::before").borderBlockStartWidth,
        getComputedStyle(button, "::after").borderBlockEndWidth,
      ]),
    ).toEqual(["1px", "1px"]);

    const connectorX = await lock.evaluate((button) => {
      const line = getComputedStyle(button, "::before");
      return (
        button.getBoundingClientRect().right -
        parseFloat(line.insetInlineEnd) -
        parseFloat(line.inlineSize) +
        1
      );
    });
    const upperLineY = widthAtRest.y + widthAtRest.height / 2;
    const lowerLineY = heightAtRest.y + heightAtRest.height / 2 - 1;
    await page.mouse.move(connectorX, upperLineY, { steps: 8 });
    await expect(lock).toHaveCSS("opacity", "1");
    await expect(lock).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    expect(await connectorColors()).toEqual([hoverColor, hoverColor, hoverColor]);
    await page.mouse.click(connectorX, upperLineY);
    await expect(lock).toHaveAttribute("aria-pressed", "true");
    expect(await connectorColors()).toEqual([lockedColor, hoverColor, hoverColor]);
    await expect(lock).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

    await specRow(page, "display").hover();
    await expect(lock).toHaveCSS("opacity", "1");
    expect(await connectorColors()).toEqual([lockedColor, dimmedColor, dimmedColor]);
    await page.mouse.click(connectorX, lowerLineY);
    await expect(lock).toHaveAttribute("aria-pressed", "false");
    await specRow(page, "display").hover();
    await expect(lock).toHaveCSS("opacity", "0");
    await heightLabel.hover();
    await expect(lock).toHaveCSS("opacity", "1");
  });

  test("ratio lock scales width and height and undo and redo restore both together", async ({
    reactGrab,
    page,
  }) => {
    await inspect(page, "specs-ratio-button");
    await pinAndReach(page, "width");
    const originalSize = await getRenderedSize(page, "specs-ratio-button");
    const ratio = originalSize.width / originalSize.height;
    const lock = page.locator(RATIO_LOCK_SELECTOR);
    await rowValue(page, "width").click();
    const widthInput = specRow(page, "width").locator("[data-react-grab-spec-input]");
    await expect(widthInput).toBeFocused();
    await expect(lock).toHaveCSS("opacity", "1");
    await lock.click();
    await expect(widthInput).toBeFocused();
    await expect(lock).toHaveAttribute("aria-pressed", "true");
    await widthInput.fill("300px");
    await widthInput.press("Enter");
    await specRow(page, "display").hover();
    await expect(lock).toHaveCSS("opacity", "1");
    await expectStyles(page, "specs-ratio-button", ["width"], ["300px"]);
    await expectRenderedRatio(page, "specs-ratio-button", ratio);
    const widthEditSize = await getRenderedSize(page, "specs-ratio-button");
    await page.keyboard.press(`${reactGrab.modifierKey}+z`);
    await expectStyles(page, "specs-ratio-button", ["width", "height"], ["200px", "100px"]);
    await page.keyboard.press(`${reactGrab.modifierKey}+Shift+z`);
    await expectRenderedRatio(page, "specs-ratio-button", ratio);
    expect(await getRenderedSize(page, "specs-ratio-button")).toEqual(widthEditSize);
    await rowValue(page, "height").click();
    const heightInput = specRow(page, "height").locator("[data-react-grab-spec-input]");
    await expect(lock).toHaveCSS("opacity", "1");
    await heightInput.fill("200px");
    await heightInput.press("Enter");
    await expectStyles(page, "specs-ratio-button", ["height"], ["200px"]);
    await expectRenderedRatio(page, "specs-ratio-button", ratio);
  });

  test("ratio lock resolves relative units, skips auto and zero and resets rows independently", async ({
    page,
  }) => {
    await inspect(page, "specs-ratio-button");
    await pinAndReach(page, "width");
    const originalSize = await getRenderedSize(page, "specs-ratio-button");
    const ratio = originalSize.width / originalSize.height;
    await toggleRatioLock(page);
    await typeValue(page, "width", "10rem");
    await expectRenderedRatio(page, "specs-ratio-button", ratio);
    await typeValue(page, "width", "50%");
    await expectRenderedRatio(page, "specs-ratio-button", ratio);
    const pairedHeight = await getStyle(page, "specs-ratio-button", "height");
    await typeValue(page, "width", "auto");
    expect(await getStyle(page, "specs-ratio-button", "height")).toBe(pairedHeight);
    await typeValue(page, "width", "0px");
    expect(await getStyle(page, "specs-ratio-button", "height")).toBe(pairedHeight);
    await resetSpecRow(page, "width");
    await expectStyles(page, "specs-ratio-button", ["width"], ["200px"]);
    expect(await getStyle(page, "specs-ratio-button", "height")).toBe(pairedHeight);
    await expect(page.locator(RATIO_LOCK_SELECTOR)).toHaveAttribute("aria-pressed", "true");
  });

  test("ratio lock skips pairing when the previous rendered box has a zero dimension", async ({
    page,
  }) => {
    await inspect(page, "specs-box-button");
    await pinAndReach(page, "width");
    await typeValue(page, "padding", "0px");
    await typeValue(page, "border-width", "0px");
    await typeValue(page, "width", "0px");
    await expect.poll(async () => (await getRenderedSize(page, "specs-box-button")).width).toBe(0);
    await toggleRatioLock(page);
    await typeValue(page, "width", "200px");
    await expectStyles(page, "specs-box-button", ["width", "height"], ["200px", "100px"]);
    await expect(page.locator(RATIO_LOCK_SELECTOR)).toHaveAttribute("aria-pressed", "true");
  });

  test("dimensions are independent with ratio lock off and another element starts unlocked", async ({
    page,
  }) => {
    await inspect(page, "specs-ratio-button");
    await pinAndReach(page, "width");
    await expect(page.locator(RATIO_LOCK_SELECTOR)).toHaveAttribute("aria-pressed", "false");
    await typeValue(page, "width", "300px");
    await expectStyles(page, "specs-ratio-button", ["width", "height"], ["300px", "100px"]);
    await toggleRatioLock(page);
    await moveToSpecsElement(page, "specs-box-button");
    await pinAndReach(page, "width");
    await expect(page.locator(RATIO_LOCK_SELECTOR)).toHaveAttribute("aria-pressed", "false");
    await typeValue(page, "height", "120px");
    await expectStyles(page, "specs-box-button", ["width", "height"], ["200px", "120px"]);
  });

  test("the Copied palette flips above the button and fits near the viewport edge", async ({
    reactGrab,
    page,
  }) => {
    await page.setViewportSize({ width: 1600, height: 1200 });
    await page.getByTestId("specs-box-button").evaluate((element) => {
      element.style.left = "1300px";
      element.style.top = "100px";
      element.style.height = "1000px";
    });
    const target = '[data-testid="specs-box-button"]';
    await reactGrab.hoverUntilTargetSelected(target);
    await clickInside(page, target);
    await openStylePalette(page);
    const surface = page.locator(PANEL_SELECTOR).locator(":scope > div").first();
    await expectRestingPaletteGap(page, surface);
    const panel = await surface.boundingBox();
    const viewport = page.viewportSize();
    if (!panel || !viewport) throw new Error("Expected the Style palette and viewport");
    expect(panel.x + panel.width).toBeLessThanOrEqual(
      viewport.width - DROPDOWN_VIEWPORT_PADDING_PX,
    );
  });

  test("the Copied palette clears the docked toolbar and scrolls in a short viewport", async ({
    reactGrab,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.getByTestId("specs-box-button").evaluate((element) => {
      element.style.left = "550px";
      element.style.top = "345px";
    });
    const target = '[data-testid="specs-box-button"]';
    await reactGrab.hoverUntilTargetSelected(target);
    await clickInside(page, target);
    await openStylePalette(page);

    const surface = page.locator(PANEL_SELECTOR).locator(":scope > div").first();
    const toolbar = page.locator("[data-react-grab-toolbar]");
    const toolbarClearance = async () => {
      const [panelBounds, toolbarBounds] = await Promise.all([
        surface.boundingBox(),
        toolbar.boundingBox(),
      ]);
      return panelBounds && toolbarBounds
        ? toolbarBounds.y - panelBounds.y - panelBounds.height
        : Number.NEGATIVE_INFINITY;
    };
    await expect.poll(toolbarClearance).toBeGreaterThanOrEqual(DROPDOWN_VIEWPORT_PADDING_PX - 1);
    await expectRestingPaletteGap(page, surface);

    await page.getByTestId("specs-box-button").evaluate((element) => {
      element.style.top = "110px";
    });
    await page.setViewportSize({ width: 1280, height: 420 });
    await expect.poll(toolbarClearance).toBeGreaterThanOrEqual(DROPDOWN_VIEWPORT_PADDING_PX - 1);
    const body = page.locator("[data-react-grab-specs-body]");
    await expect(body).toHaveCSS("scrollbar-width", "thin");
    await expect(body).toHaveCSS("scrollbar-color", /rgba\(0, 0, 0, 0\)$/u);
    await expect
      .poll(() => body.evaluate((element) => element.scrollHeight - element.clientHeight))
      .toBeGreaterThan(0);
    await body.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(page.locator("[data-react-grab-specs-header]")).toBeInViewport();
    await expect(page.locator("[data-react-grab-specs-footer]")).toBeInViewport();
  });

  test("returning to a previously locked element starts unlocked", async ({ page }) => {
    await inspect(page, "specs-ratio-button");
    await pinAndReach(page, "width");
    const lock = page.locator(RATIO_LOCK_SELECTOR);
    await rowValue(page, "width").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(lock).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(lock).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await moveToSpecsElement(page, "specs-box-button");
    await expect(page.locator(RATIO_LOCK_SELECTOR)).toHaveAttribute("aria-pressed", "false");
    await moveToSpecsElement(page, "specs-ratio-button");
    await expect(page.locator(RATIO_LOCK_SELECTOR)).toHaveAttribute("aria-pressed", "false");
  });

  test("an off shorthand disables every side and preserves its base and patches", async ({
    page,
    reactGrab,
  }) => {
    await prepareBoxSpecs(page);
    await typeValue(page, "padding", "20px");
    await typeValue(page, "padding-left", "40px");
    await rowValue(page, "padding-left").click();
    await specRow(page, "padding-left").locator("[data-react-grab-spec-input]").fill("50px");
    await toggle(page, "padding");
    await expect(page.locator("[data-react-grab-spec-input]")).toHaveCount(0);
    for (const property of PADDING_PROPERTIES) {
      await expect(specRow(page, property)).toHaveAttribute("data-off", "");
      await expect(specToggle(page, property)).toHaveCount(0);
      await expect(rowValue(page, property)).toHaveText(
        property === "padding-left" ? "40px" : "20px",
      );
      await expect(rowValue(page, property)).not.toHaveRole("button");
      await expect(
        specRow(page, property).locator("[data-react-grab-spec-menu-trigger]"),
      ).toHaveCount(0);
    }
    await toggle(page, "padding");
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "20px",
      "20px",
      "40px",
    ]);
    await page.keyboard.press(`${reactGrab.modifierKey}+z`);
    await expect(specRow(page, "padding-left")).toHaveAttribute("data-off", "");
    await expect(rowValue(page, "padding-left")).toHaveText("40px");
    await page.keyboard.press(`${reactGrab.modifierKey}+Shift+z`);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "20px",
      "20px",
      "20px",
      "40px",
    ]);
  });

  test("ratio lock leaves height untouched when max-width prevents a width change", async ({
    page,
  }) => {
    await page.getByTestId("specs-ratio-button").evaluate((element) => {
      element.style.maxWidth = "200px";
    });
    await inspect(page, "specs-ratio-button");
    await pinAndReach(page, "width");
    await toggleRatioLock(page);
    await typeValue(page, "width", "400px");
    await expectStyles(page, "specs-ratio-button", ["width", "height"], ["200px", "100px"]);
    expect(
      await page
        .getByTestId("specs-ratio-button")
        .evaluate((element) => element.style.getPropertyPriority("height")),
    ).toBe("");
    await expect(specRow(page, "height")).not.toHaveAttribute("data-overridden");
  });

  test("editing width preserves an unapplied auto height", async ({ page }) => {
    await page.getByTestId("specs-box-button").evaluate((element) => {
      element.style.height = "auto";
      element.style.aspectRatio = "2 / 1";
    });
    await inspect(page, "specs-box-button");
    await pinAndReach(page, "width");
    await expect(page.locator(RATIO_LOCK_SELECTOR)).toHaveCount(0);
    await typeValue(page, "width", "300px");
    await expectStyles(page, "specs-box-button", ["width", "height"], ["300px", "150px"]);
    expect(
      await page.getByTestId("specs-box-button").evaluate((element) => element.style.height),
    ).toBe("auto");
    await expect(specRow(page, "height")).toHaveCount(0);
  });

  test("ratio lock preserves the layout ratio of a rotated element", async ({ page }) => {
    await page.getByTestId("specs-box-button").evaluate((element) => {
      element.style.transform = "rotate(30deg) scale(0.8)";
    });
    await inspect(page, "specs-box-button");
    await pinAndReach(page, "width");
    await toggleRatioLock(page);
    await typeValue(page, "width", "300px");
    await expect
      .poll(() =>
        page
          .getByTestId("specs-box-button")
          .evaluate((element) =>
            element instanceof HTMLElement ? element.offsetWidth / element.offsetHeight : null,
          ),
      )
      .toBeCloseTo(2, 2);
  });

  test("picking the same side token again adds no undo step", async ({ page, reactGrab }) => {
    await prepareBoxSpecs(page);
    const pickTopToken = async () => {
      await specRow(page, "padding-top").locator("[data-react-grab-spec-menu-trigger]").click();
      await page.locator("[data-react-grab-spec-value-filter]").fill("--ds-space-050");
      await page.locator('[data-react-grab-spec-option="--ds-space-050"]').click();
      await expect(page.locator("[data-react-grab-spec-value-menu]")).toHaveCount(0);
    };
    await pickTopToken();
    await typeValue(page, "padding-right", "30px");
    await pickTopToken();
    await page.keyboard.press(`${reactGrab.modifierKey}+z`);
    await expectStyles(page, "specs-box-button", PADDING_PROPERTIES, [
      "2px",
      "8px",
      "12px",
      "16px",
    ]);
  });

  test("keyboard expansion keeps focus and the panel pinned", async ({ page }) => {
    await inspect(page, "specs-box-button");
    await pinAndReach(page, "padding");
    await rowValue(page, "padding").click();
    await page.keyboard.press("Shift+Tab");
    const expandControl = specRow(page, "padding").locator("[data-react-grab-spec-expand]");
    await expect(expandControl).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(expandControl).toHaveAttribute("aria-expanded", "true");
    await expect(expandControl).toBeFocused();
    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y, { steps: 8 });
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(1);
  });

  test("Tab crosses expanded row boundaries in both directions", async ({ page }) => {
    await prepareBoxSpecs(page);
    const nextProperty = await specRow(page, "padding-left").evaluate((element) =>
      element.nextElementSibling?.getAttribute("data-react-grab-spec-row"),
    );
    expect(nextProperty).toBeTruthy();
    await rowValue(page, "padding-left").click();
    await page.keyboard.press("Tab");
    const nextInput = specRow(page, nextProperty ?? "").locator("[data-react-grab-spec-input]");
    await expect(nextInput).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(
      specRow(page, "padding-left").locator("[data-react-grab-spec-input]"),
    ).toBeFocused();
    await rowValue(page, "padding-top").click();
    await page.keyboard.press("Shift+Tab");
    await expect(specRow(page, "padding").locator("[data-react-grab-spec-input]")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      specRow(page, "padding-top").locator("[data-react-grab-spec-input]"),
    ).toBeFocused();
  });

  test("the value menus of expanded sides show their applied token", async ({ page }) => {
    await inspect(page, "specs-plain-button");
    await pinAndReach(page, "padding");
    await expect(specRow(page, "padding-top")).toHaveCount(0);
    await expandSpecRow(page, "padding");
    for (const property of PADDING_PROPERTIES)
      await expectAppliedTokens(page, property, ["--ds-space-050"]);
  });

  test("expanded side tokens follow overlapping logical and physical padding", async ({ page }) => {
    await inspect(page, "specs-token-button");
    await pinAndReach(page, "padding");
    await expandSpecRow(page, "padding");
    await expect(rowValue(page, "padding-top")).toHaveText("8px");
    await expect(rowValue(page, "padding-right")).toHaveText("12px");
    await expect(rowValue(page, "padding-bottom")).toHaveText("8px");
    await expect(rowValue(page, "padding-left")).toHaveText("12px");
    for (const property of PADDING_PROPERTIES)
      await expectAppliedTokens(page, property, ["--ds-space-050"]);
  });

  test("expanded sides name only their component of a two-token shorthand", async ({ page }) => {
    await inspect(page, "specs-split-padding-button");
    await pinAndReach(page, "padding");
    await expectAppliedTokens(page, "padding", ["--vertical", "--horizontal"]);
    await expandSpecRow(page, "padding");
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(1);
    await expectAppliedTokens(page, "padding-top", ["--vertical"]);
    await expectAppliedTokens(page, "padding-bottom", ["--vertical"]);
    await expectAppliedTokens(page, "padding-left", ["--horizontal"]);
    await expectAppliedTokens(page, "padding-right", ["--horizontal"]);
  });

  test("reopening Changes pinned keeps a corner clear of its element", async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1200 });
    await page.getByTestId("specs-box-button").evaluate((element) => {
      element.style.left = "1300px";
      element.style.top = "100px";
      element.style.height = "1000px";
    });
    await inspect(page, "specs-box-button");
    await pinAndReach(page, "padding");
    await typeValue(page, "padding", "20px");
    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await page.locator('[data-react-grab-toolbar-action="style-changes"]').click();
    await page.locator("[data-react-grab-changes-configure]").click();
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveAttribute("data-pin-locked", "");
    await expect(page.locator(PANEL_SELECTOR)).toHaveCSS("left", "12px");
  });
});
