// Shift+drag in the Grab tool copies a PNG of the dragged page area instead
// of the elements in it.
import type { Page } from "@playwright/test";
import { test, expect, type ReactGrabPageObject, type ReactGrabState } from "./fixtures.js";
import {
  GRAB_CLIPBOARD_TYPE,
  IMAGE_AND_GRAB_TYPES,
  IMAGE_AND_TEXT_TYPES,
  IMAGE_ONLY_TYPES,
  WEB_GRAB_CLIPBOARD_TYPE,
  SCREENSHOT_RECTANGLE_HEIGHT_PX,
  SCREENSHOT_RECTANGLE_INTERIOR_INSET_PX,
  KEYBOARD_ACTIVATION_SETTLE_DELAY_MS,
  MARQUEE_SCREENSHOT_MOVE_PX,
  MARQUEE_OUTSET_SIDE_COUNT,
  NON_NATIVE_ACTIVATION_KEY,
  MOTIONLESS_SPECS_VIEWPORT_PX,
  PILL_PAGE_BUTTON_POSITION_PX,
  SCREENSHOT_SELECTION_PADDING_PX,
  PILL_PERSISTENCE_CHECK_MS,
  PILL_ANCHOR_REMOVAL_DISMISS_TIMEOUT_MS,
  PILL_HIDDEN_LABEL_REMOVAL_WAIT_MS,
  PILL_MODIFIER_RELEASE_DELAY_MS,
  PILL_INJECTED_ANCHOR_BOX_PX,
  PILL_PEN_STROKE_START_PX,
  PILL_PEN_STROKE_END_PX,
  PILL_VISIBILITY_CLEANUP_TIMEOUT_MS,
  SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS,
  PILL_ANNOTATION_STROKE_Y_OFFSET_PX,
  PILL_ANNOTATION_STROKE_START_OFFSET_PX,
  PILL_ANNOTATION_STROKE_END_OFFSET_PX,
  SHIFT_LABEL_ANCHORED_COUNT,
  SHIFT_LABEL_SETTLE_DELAY_MS,
} from "./constants.js";
import {
  controlImageEncoding,
  findColorInLastImage,
  getClipboardWriteCallCount,
  getCopyEventCount,
  getImageWrites,
  getPendingImageEncodingCount,
  getRevokedObjectUrls,
  getSettledClipboardWriteCount,
  getUnhandledRejections,
  installClipboardRecorder,
  openClipboardGate,
  openImageEncodingGate,
  sampleLastImagePixel,
} from "./screenshot-fixture.js";
import {
  AWAY_POSITION,
  PINNED_PANEL_SELECTOR,
  getCenter,
  inspect,
  installSpecsFixture,
  openStylePalette,
  pinAndReach,
} from "./specs-panel-fixture.js";

const TODO_ITEM_SELECTOR = "[data-testid='todo-list'] li span";
const STROKE_SELECTOR = "[data-react-grab-annotation-stroke]";
const TEXT_SELECTOR = "[data-react-grab-annotation-text]";
const TEXT_INPUT_SELECTOR = "[data-react-grab-annotation-input]";
const TOOLBAR_SELECTOR = "[data-react-grab-toolbar]";
const MARQUEE_SELECTOR = "[data-react-grab-screenshot-marquee]";
const MARQUEE_SIZE_SELECTOR = "[data-react-grab-screenshot-size]";
const COMPLETION_SELECTOR = "[data-react-grab-completion]";
const ERROR_SELECTOR = "[data-react-grab-error]";
const RETRY_SELECTOR = "[data-react-grab-retry]";
const THUMBNAIL_SELECTOR = "[data-react-grab-screenshot-thumbnail]";
const TOOLBAR_TOGGLE_SELECTOR = "[data-react-grab-toolbar-toggle]";
const CAMERA_BUTTON_SELECTOR = "[data-react-grab-copy-screenshot]";
const COPY_ELEMENT_BUTTON_SELECTOR = "[data-react-grab-copy-element]";
const MORE_OPTIONS_SELECTOR = "[data-react-grab-more-options]";
const CAPTURING_SELECTOR = "[data-react-grab-screenshot-capturing]";
const SCREENSHOT_ERROR_SELECTOR = "[data-react-grab-screenshot-error]";
const FIRST_TODO_SELECTOR = "[data-testid='todo-list'] li:first-child span";
const MAIN_TITLE_SELECTOR = "[data-testid='main-title']";
const TEST_INPUT_SELECTOR = "[data-testid='test-input']";
const CUT_FIELD_TEXT = "Text cut from a page field";
const HOST_COPY_TEXT = "Text a host copied while the image rendered";
const PAGE_BUTTON_ID = "persistent-pill-page-button";
const SPECS_PIN_SELECTOR = "[data-react-grab-specs-pin]";
const PEN_TOOL_SELECTOR = '[data-react-grab-toolbar-action="annotate-pen"]';
const SHADOW_HOST_ID = "persistent-pill-shadow-host";
const SHADOW_ANCHOR_SELECTOR = `#${SHADOW_HOST_ID} button`;
const DETACHING_ANCHOR_ID = "persistent-pill-detaching-anchor";
const SAME_ORIGIN_IFRAME_SELECTOR = "[data-testid='same-origin-iframe']";
const IFRAME_TARGET_SELECTOR = "[data-testid='iframe-target']";
const CAMERA_CURSOR_HOTSPOT = "3 6, crosshair";
const AUTO_SCREENSHOT_TOGGLE_SELECTOR = '[data-react-grab-toolbar-action="auto-screenshot"]';
const PILL_PROMPT_SELECTOR = "[data-react-grab-pill-prompt] textarea";
const PROMPT_TEXT = "make this blue";
const CAPTURE_START = { x: 250, y: 280 };
const CAPTURE_END = { x: 610, y: 380 };
const SECOND_CAPTURE_END = { x: 520, y: 360 };
const LINE_START = { x: 300, y: 320 };
const LINE_END = { x: 520, y: 320 };
const NOTE_POSITION = { x: 300, y: 330 };
const NOTE_TEXT = "Check";
const DRAG_STEPS = 8;
const UNDERSIZED_DRAG_PX = 4;
const DRAG_OUTSET_PX = 20;
// Comfortably past the release grace window, so Shift no longer counts.
const SHIFT_RELEASED_SETTLE_MS = 400;
const NO_IMAGE_SETTLE_MS = 600;
const STROKE_RED_MIN = 180;
const STROKE_GREEN_MAX = 140;
const STROKE_BLUE_MAX = 110;
// Below the overlay host's maximum z-index, above everything on the page.
const INJECTED_BLOCK_Z_INDEX = "2147483000";
const COLOR_BLOCK_PAGE_LEFT = 300;
const COLOR_BLOCK_PAGE_TOP = 300;
const COLOR_BLOCK_SIZE = { width: 240, height: 100 };
const COLOR_BLOCK_INNER_OFFSET = { x: 60, y: 30 };
const COLOR_BLOCK_INNER_SIZE = { width: 80, height: 40 };
const COLOR_BLOCK_CAPTURE_OUTSET = { x: 20, y: 10 };
const COLOR_BLOCK_OUTER_COLOR = { red: 20, green: 90, blue: 230 };
const COLOR_BLOCK_INNER_COLOR = { red: 20, green: 200, blue: 90 };
const TOOLBAR_COVER_COLOR = { red: 220, green: 0, blue: 200 };
const TOOLBAR_COVER_OUTSET_PX = 60;
const TOOLBAR_CAPTURE_OUTSET = { x: 35, y: 36 };
const TOOLBAR_CAPTURE_END_OFFSET = { x: 15, y: 14 };
const SCROLLED_PAGE_Y = 1200;
// Samples sit this far inside or outside an edge, clear of antialiasing.
const EDGE_SAMPLE_INSET_PX = 3;
const SOLID_COLOR_TOLERANCE = 6;
const NOTE_COLOR_TOLERANCE = 40;
const NOTE_POSITION_TOLERANCE_PX = 4;
const NOTE_MIN_MATCHING_PIXELS = 10;

interface ClientBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const getExpectedPixelSize = (page: Page, width: number, height: number) =>
  page.evaluate(
    ({ cssWidth, cssHeight }) => {
      const scale = Math.min(
        Math.max(window.devicePixelRatio, 1),
        2000 / Math.max(cssWidth, cssHeight),
      );
      return {
        width: Math.round(cssWidth * scale),
        height: Math.round(cssHeight * scale),
      };
    },
    { cssWidth: width, cssHeight: height },
  );

const readPageCursor = (page: Page) =>
  page.evaluate(() => document.querySelector("[data-react-grab-cursor]")?.textContent ?? "");

const shiftDrag = async (
  page: Page,
  start: { x: number; y: number },
  end: { x: number; y: number },
) => {
  await page.keyboard.down("Shift");
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: DRAG_STEPS });
  await page.mouse.up();
  await page.keyboard.up("Shift");
};

const getTodoItemCenter = async (page: Page, index: number) => {
  const box = await getTodoItemBox(page, index);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const isReactGrabActive = (page: Page) =>
  page.evaluate(() => window.__REACT_GRAB__?.isActive() ?? false);

const clickToolbarButton = async (page: Page) => {
  const wasActive = await isReactGrabActive(page);
  await page.locator(TOOLBAR_TOGGLE_SELECTOR).click();
  await expect.poll(() => isReactGrabActive(page)).toBe(!wasActive);
};

const getTodoItemBox = async (page: Page, index: number) => {
  const box = await page.locator(TODO_ITEM_SELECTOR).nth(index).boundingBox();
  if (!box) throw new Error(`No box for todo item ${index}`);
  return box;
};

const injectColorBlock = (page: Page, pageTop: number) =>
  page.evaluate(
    ({ top, left, size, innerOffset, innerSize, outerColor, innerColor, zIndex }) => {
      const toCss = (color: { red: number; green: number; blue: number }) =>
        `rgb(${color.red}, ${color.green}, ${color.blue})`;
      const outerBlock = document.createElement("div");
      Object.assign(outerBlock.style, {
        position: "absolute",
        left: `${left}px`,
        top: `${top}px`,
        width: `${size.width}px`,
        height: `${size.height}px`,
        background: toCss(outerColor),
        zIndex,
      });
      const innerBlock = document.createElement("div");
      Object.assign(innerBlock.style, {
        position: "absolute",
        left: `${innerOffset.x}px`,
        top: `${innerOffset.y}px`,
        width: `${innerSize.width}px`,
        height: `${innerSize.height}px`,
        background: toCss(innerColor),
      });
      outerBlock.appendChild(innerBlock);
      document.body.appendChild(outerBlock);
      const toBox = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      };
      return { outerBox: toBox(outerBlock), innerBox: toBox(innerBlock) };
    },
    {
      top: pageTop,
      left: COLOR_BLOCK_PAGE_LEFT,
      size: COLOR_BLOCK_SIZE,
      innerOffset: COLOR_BLOCK_INNER_OFFSET,
      innerSize: COLOR_BLOCK_INNER_SIZE,
      outerColor: COLOR_BLOCK_OUTER_COLOR,
      innerColor: COLOR_BLOCK_INNER_COLOR,
      zIndex: INJECTED_BLOCK_Z_INDEX,
    },
  );

const injectFixedCover = (page: Page, box: ClientBox) =>
  page.evaluate(
    ({ coverBox, color, zIndex }) => {
      const cover = document.createElement("div");
      Object.assign(cover.style, {
        position: "fixed",
        left: `${coverBox.x}px`,
        top: `${coverBox.y}px`,
        width: `${coverBox.width}px`,
        height: `${coverBox.height}px`,
        background: `rgb(${color.red}, ${color.green}, ${color.blue})`,
        zIndex,
      });
      document.body.appendChild(cover);
    },
    { coverBox: box, color: TOOLBAR_COVER_COLOR, zIndex: INJECTED_BLOCK_Z_INDEX },
  );

// The captured inner block must sit exactly where it is on screen, and the
// pixels just past its corners must be the outer block's colour.
const expectColorBlockInLastImage = async (
  page: Page,
  innerBox: ClientBox,
  captureStart: { x: number; y: number },
  captureWidth: number,
) => {
  const innerLeft = innerBox.x - captureStart.x;
  const innerTop = innerBox.y - captureStart.y;
  const innerRight = innerLeft + innerBox.width;
  const innerBottom = innerTop + innerBox.height;
  const samples = [
    { x: innerLeft + EDGE_SAMPLE_INSET_PX, y: innerTop + EDGE_SAMPLE_INSET_PX, isInner: true },
    { x: innerLeft - EDGE_SAMPLE_INSET_PX, y: innerTop - EDGE_SAMPLE_INSET_PX, isInner: false },
    { x: innerRight - EDGE_SAMPLE_INSET_PX, y: innerBottom - EDGE_SAMPLE_INSET_PX, isInner: true },
    { x: innerRight + EDGE_SAMPLE_INSET_PX, y: innerBottom + EDGE_SAMPLE_INSET_PX, isInner: false },
  ];
  for (const sample of samples) {
    const pixel = await sampleLastImagePixel(page, sample.x, sample.y, captureWidth);
    const expectedColor = sample.isInner ? COLOR_BLOCK_INNER_COLOR : COLOR_BLOCK_OUTER_COLOR;
    expect(pixel).not.toBeNull();
    expect(Math.abs(pixel!.red - expectedColor.red)).toBeLessThanOrEqual(SOLID_COLOR_TOLERANCE);
    expect(Math.abs(pixel!.green - expectedColor.green)).toBeLessThanOrEqual(SOLID_COLOR_TOLERANCE);
    expect(Math.abs(pixel!.blue - expectedColor.blue)).toBeLessThanOrEqual(SOLID_COLOR_TOLERANCE);
  }

  const innerMatch = await findColorInLastImage(
    page,
    { x: 0, y: 0, width: captureWidth, height: Number.MAX_SAFE_INTEGER },
    COLOR_BLOCK_INNER_COLOR,
    SOLID_COLOR_TOLERANCE,
    captureWidth,
  );
  expect(innerMatch).not.toBeNull();
  expect(innerMatch!.left).toBeCloseTo(innerLeft, 0);
  expect(innerMatch!.top).toBeCloseTo(innerTop, 0);
  expect(innerMatch!.right).toBeCloseTo(innerRight, 0);
  expect(innerMatch!.bottom).toBeCloseTo(innerBottom, 0);
};

const captureAroundColorBlock = async (page: Page, outerBox: ClientBox) => {
  const captureStart = {
    x: outerBox.x - COLOR_BLOCK_CAPTURE_OUTSET.x,
    y: outerBox.y - COLOR_BLOCK_CAPTURE_OUTSET.y,
  };
  const captureEnd = {
    x: outerBox.x + outerBox.width + COLOR_BLOCK_CAPTURE_OUTSET.x,
    y: outerBox.y + outerBox.height + COLOR_BLOCK_CAPTURE_OUTSET.y,
  };
  await shiftDrag(page, captureStart, captureEnd);
  await expect.poll(() => getImageWrites(page)).toHaveLength(1);
  return { captureStart, captureWidth: captureEnd.x - captureStart.x };
};

const startGatedScreenshot = async (page: Page) => {
  await controlImageEncoding(page, { isGated: true });
  await shiftDrag(page, CAPTURE_START, CAPTURE_END);
  await expect.poll(() => getClipboardWriteCallCount(page)).toBe(1);
  await expect.poll(() => getPendingImageEncodingCount(page)).toBe(1);
};

const expectScreenshotCancelled = async (
  reactGrab: ReactGrabPageObject,
  page: Page,
  pageErrors: string[],
) => {
  await openImageEncodingGate(page);
  await expect.poll(() => getSettledClipboardWriteCount(page)).toBe(1);
  expect(await getImageWrites(page)).toHaveLength(0);
  const overlayHost = reactGrab.getOverlayHost();
  await expect(
    overlayHost.locator(COMPLETION_SELECTOR).filter({ hasText: "Copied image" }),
  ).toHaveCount(0);
  await expect(overlayHost.locator(ERROR_SELECTOR)).toHaveCount(0);
  await expect(overlayHost.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveCount(0);
  expect(await getUnhandledRejections(page)).toEqual([]);
  expect(pageErrors).toEqual([]);
};

const parseRgb = (cssColor: string) => {
  const [red, green, blue] = (cssColor.match(/\d+/g) ?? []).map(Number);
  return { red, green, blue };
};

test.describe("Screenshot capture", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect
      .poll(() => reactGrab.isToolbarVisible(), { timeout: SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS })
      .toBe(true);
    await installClipboardRecorder(page);
    await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
    await reactGrab.activate();
  });

  test("Shift+drag copies a PNG of the area and no text", async ({ reactGrab, page }) => {
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const [imageWrite] = await getImageWrites(page);
    expect(imageWrite.types).toEqual(["image/png"]);

    const expectedSize = await getExpectedPixelSize(
      page,
      CAPTURE_END.x - CAPTURE_START.x,
      CAPTURE_END.y - CAPTURE_START.y,
    );
    expect({ width: imageWrite.width, height: imageWrite.height }).toEqual(expectedSize);

    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);
    await expect(completion).toContainText("Copied image");
    await expect(completion.getByRole("button", { name: "More options", exact: true })).toHaveCount(
      0,
    );
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(1);
    expect(await getCopyEventCount(page)).toBe(0);
  });

  test("a Shift+drag right after a screenshot takes the next one, and Grab stays on", async ({
    reactGrab,
    page,
  }) => {
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    expect(await reactGrab.isOverlayVisible()).toBe(true);
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);
    await expect.poll(() => getImageWrites(page)).toHaveLength(2);
    await expect(getCompletion(reactGrab)).toHaveCount(1);
    expect(await reactGrab.isOverlayVisible()).toBe(true);
  });

  test("holding Shift lights the Screenshot toggle without switching it on", async ({ page }) => {
    const toggle = page.locator(AUTO_SCREENSHOT_TOGGLE_SELECTOR);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await page.keyboard.down("Shift");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await page.mouse.down();
    await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await page.mouse.up();
    await page.keyboard.up("Shift");
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await page.keyboard.press("Escape");
    await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
    await page.keyboard.down("Shift");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.up("Shift");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await switchOnScreenshotToggle(page);
    await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
    await page.keyboard.down("Shift");
    await page.keyboard.up("Shift");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  test("draws the capture marquee with its size while Shift is held", async ({
    reactGrab,
    page,
  }) => {
    await page.keyboard.down("Shift");
    await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
    await page.mouse.down();
    await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });

    const overlayHost = reactGrab.getOverlayHost();
    await expect(overlayHost.locator(MARQUEE_SELECTOR)).toHaveCount(1);
    await expect(overlayHost.locator(MARQUEE_SIZE_SELECTOR)).toHaveText(
      `${CAPTURE_END.x - CAPTURE_START.x} × ${CAPTURE_END.y - CAPTURE_START.y}`,
    );

    await page.keyboard.up("Shift");
    await expect(overlayHost.locator(MARQUEE_SELECTOR)).toHaveCount(0);

    await page.keyboard.down("Shift");
    await expect(overlayHost.locator(MARQUEE_SELECTOR)).toHaveCount(1);

    await page.keyboard.up("Shift");
    await page.keyboard.press("Escape");
  });

  test("draws the capture marquee with only its dashed accent border", async ({
    reactGrab,
    page,
  }) => {
    await page.keyboard.down("Shift");
    await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
    await page.mouse.down();
    await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });

    const overlayHost = reactGrab.getOverlayHost();
    const marqueeStyle = await overlayHost.locator(MARQUEE_SELECTOR).evaluate((marquee) => {
      const computedStyle = getComputedStyle(marquee);
      return {
        boxShadow: computedStyle.boxShadow,
        borderStyle: computedStyle.borderTopStyle,
        borderColor: computedStyle.borderTopColor,
        backgroundColor: computedStyle.backgroundColor,
        outlineStyle: computedStyle.outlineStyle,
      };
    });
    const accentColor = await overlayHost
      .locator(MARQUEE_SIZE_SELECTOR)
      .evaluate((readout) => getComputedStyle(readout).backgroundColor);
    expect(marqueeStyle.boxShadow).toBe("none");
    expect(marqueeStyle.borderStyle).toBe("dashed");
    expect(marqueeStyle.borderColor).toBe(accentColor);
    expect(marqueeStyle.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(marqueeStyle.outlineStyle).toBe("none");

    await page.mouse.up();
    await page.keyboard.up("Shift");
  });

  test("the image-only pill lets body presses through but keeps Dismiss clickable", async ({
    reactGrab,
    page,
  }) => {
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);
    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);
    await expect(completion).toContainText("Copied image");
    const label = page.locator("[data-react-grab-label-instance]");
    await expect(label).toHaveCSS("pointer-events", "none");
    const dismiss = completion.getByRole("button", { name: "Dismiss", exact: true });
    await expect(dismiss).toHaveCSS("pointer-events", "auto");
    await dismiss.click();
    await expect(completion).toHaveCount(0);

    await shiftDrag(page, CAPTURE_START, CAPTURE_END);
    await expect(completion).toContainText("Copied image");
    const bodyCenter = await getCenter(
      page,
      `${COMPLETION_SELECTOR} > div > span:not([data-react-grab-completion-separator])`,
    );
    await page.mouse.move(bodyCenter.x, bodyCenter.y);
    await page.mouse.down();
    await expect(completion).toHaveCount(0);
    await page.mouse.up();
  });

  test("the Copied image pill stays until dismissed and has no camera button", async ({
    reactGrab,
    page,
  }) => {
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);
    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);
    await expect(completion).toContainText("Copied image");
    await expect(completion.getByRole("button", { name: "More options", exact: true })).toHaveCount(
      0,
    );

    await page.waitForTimeout(PILL_PERSISTENCE_CHECK_MS);
    await expect(completion).toContainText("Copied image");
    await expect(completion.getByRole("button", { name: "More options", exact: true })).toHaveCount(
      0,
    );
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(completion).toHaveCount(0);
  });

  test("releasing Shift mid-drag copies the elements instead", async ({ reactGrab, page }) => {
    const firstBox = await getTodoItemBox(page, 0);
    const thirdBox = await getTodoItemBox(page, 2);

    await page.keyboard.down("Shift");
    await page.mouse.move(firstBox.x - DRAG_OUTSET_PX, firstBox.y - DRAG_OUTSET_PX);
    await page.mouse.down();
    await page.mouse.move(
      thirdBox.x + thirdBox.width + DRAG_OUTSET_PX,
      thirdBox.y + thirdBox.height + DRAG_OUTSET_PX,
      { steps: DRAG_STEPS },
    );
    await page.keyboard.up("Shift");
    await page.waitForTimeout(SHIFT_RELEASED_SETTLE_MS);
    await page.mouse.up();

    await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getImageWrites(page)).toHaveLength(0);
  });

  test("pressing Shift mid-drag turns the drag into a screenshot", async ({ page }) => {
    await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
    await page.mouse.down();
    await page.mouse.move(CAPTURE_START.x + 100, CAPTURE_START.y + 50, { steps: DRAG_STEPS });
    await page.keyboard.down("Shift");
    await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });
    await page.mouse.up();
    await page.keyboard.up("Shift");

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    expect(await getCopyEventCount(page)).toBe(0);
  });

  test("Shift let go just before the mouse still takes the screenshot", async ({ page }) => {
    await page.keyboard.down("Shift");
    await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
    await page.mouse.down();
    await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });
    await page.keyboard.up("Shift");
    await page.mouse.up();

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
  });

  test("a pen stroke inside the area is drawn into the image", async ({ reactGrab, page }) => {
    const penButton = page.locator('[data-react-grab-toolbar-action="annotate-pen"]');
    await penButton.click();
    await page.mouse.move(LINE_START.x, LINE_START.y);
    await page.mouse.down();
    await page.mouse.move(LINE_END.x, LINE_END.y, { steps: DRAG_STEPS });
    await page.mouse.up();
    await expect(reactGrab.getOverlayHost().locator(STROKE_SELECTOR)).toHaveCount(1);
    await penButton.click();

    await shiftDrag(page, CAPTURE_START, CAPTURE_END);

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const strokeMidpointX = (LINE_START.x + LINE_END.x) / 2;
    const pixel = await sampleLastImagePixel(
      page,
      strokeMidpointX - CAPTURE_START.x,
      LINE_START.y - CAPTURE_START.y,
      CAPTURE_END.x - CAPTURE_START.x,
    );
    expect(pixel).not.toBeNull();
    expect(pixel!.red).toBeGreaterThan(STROKE_RED_MIN);
    expect(pixel!.green).toBeLessThan(STROKE_GREEN_MAX);
    expect(pixel!.blue).toBeLessThan(STROKE_BLUE_MAX);
  });

  test("a rectangle inside the area is drawn into the image", async ({ reactGrab, page }) => {
    const rectangleButton = page.locator('[data-react-grab-toolbar-action="annotate-rectangle"]');
    await rectangleButton.click();
    await page.mouse.move(LINE_START.x, LINE_START.y);
    await page.mouse.down();
    await page.mouse.move(LINE_END.x, LINE_END.y + SCREENSHOT_RECTANGLE_HEIGHT_PX, {
      steps: DRAG_STEPS,
    });
    await page.mouse.up();
    await expect(reactGrab.getOverlayHost().locator(STROKE_SELECTOR)).toHaveCount(1);
    await rectangleButton.click();

    await shiftDrag(page, CAPTURE_START, CAPTURE_END);

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const strokeMidpointX = (LINE_START.x + LINE_END.x) / 2;
    const pixel = await sampleLastImagePixel(
      page,
      strokeMidpointX - CAPTURE_START.x,
      LINE_START.y - CAPTURE_START.y,
      CAPTURE_END.x - CAPTURE_START.x,
    );
    expect(pixel).not.toBeNull();
    expect(pixel!.red).toBeGreaterThan(STROKE_RED_MIN);
    expect(pixel!.green).toBeLessThan(STROKE_GREEN_MAX);
    expect(pixel!.blue).toBeLessThan(STROKE_BLUE_MAX);
    const interiorPixel = await sampleLastImagePixel(
      page,
      strokeMidpointX - CAPTURE_START.x,
      LINE_START.y - CAPTURE_START.y + SCREENSHOT_RECTANGLE_INTERIOR_INSET_PX,
      CAPTURE_END.x - CAPTURE_START.x,
    );
    expect(interiorPixel).not.toBeNull();
    expect(
      interiorPixel!.red > STROKE_RED_MIN &&
        interiorPixel!.green < STROKE_GREEN_MAX &&
        interiorPixel!.blue < STROKE_BLUE_MAX,
    ).toBe(false);
  });

  test("the camera cursor shows while Shift is held in Grab, not in Pen", async ({ page }) => {
    await page.keyboard.down("Shift");
    await expect.poll(() => readPageCursor(page)).toContain("3 6, crosshair");
    await page.keyboard.up("Shift");
    await expect.poll(() => readPageCursor(page)).not.toContain("3 6, crosshair");

    await page.locator('[data-react-grab-toolbar-action="annotate-pen"]').click();
    await page.keyboard.down("Shift");
    await expect.poll(() => readPageCursor(page)).toContain("4 20, crosshair");
    await page.keyboard.up("Shift");
  });

  test("Shift suspends the camera over Specs and its value menu, then rearms on the page", async ({
    page,
  }) => {
    await installSpecsFixture(page);
    await inspect(page, "specs-token-button");
    const pageCenter = await getCenter(page, "[data-testid='specs-token-button']");
    const grabCursor = await readPageCursor(page);

    await page.keyboard.down("Shift");
    await expect.poll(() => readPageCursor(page)).toContain(CAMERA_CURSOR_HOTSPOT);
    const rowCenter = await getCenter(page, '[data-react-grab-spec-row="background-color"]');
    await page.mouse.move(rowCenter.x, rowCenter.y, { steps: DRAG_STEPS });
    await expect.poll(() => readPageCursor(page)).toBe(grabCursor);

    await page.mouse.move(pageCenter.x, pageCenter.y, { steps: DRAG_STEPS });
    await expect.poll(() => readPageCursor(page)).toContain(CAMERA_CURSOR_HOTSPOT);
    await page.keyboard.up("Shift");
    await expect.poll(() => readPageCursor(page)).toBe(grabCursor);

    await page.keyboard.down("Shift");
    await page.mouse.move(rowCenter.x, rowCenter.y, { steps: DRAG_STEPS });
    const valueMenuTrigger = page.getByRole("button", {
      name: "Choose a background-color token or value",
      exact: true,
    });
    await expect(valueMenuTrigger).toHaveCSS("cursor", "pointer");
    await valueMenuTrigger.click();
    const menuOption = page.locator('[data-react-grab-spec-option="--ds-background-brand-bold"]');
    await menuOption.hover();
    await expect.poll(() => readPageCursor(page)).toBe(grabCursor);
    await expect(page.getByRole("textbox", { name: "Filter tokens and values" })).toHaveCSS(
      "cursor",
      "text",
    );

    await page.keyboard.press("Escape");
    await page.keyboard.up("Shift");
    await expect.poll(() => readPageCursor(page)).toBe(grabCursor);
  });

  for (const isAlreadyPinned of [false, true]) {
    test(`Shift ${isAlreadyPinned ? "over a pinned Specs panel suspends the camera" : "keeps the camera ready when pinning a nearby Specs preview"}`, async ({
      page,
    }) => {
      await installSpecsFixture(page);
      if (!isAlreadyPinned) {
        await page.setViewportSize(MOTIONLESS_SPECS_VIEWPORT_PX);
        await page.getByTestId("specs-token-button").evaluate((element) => {
          Object.assign(element.style, {
            position: "fixed",
            inset: "0",
            width: "100vw",
            height: "100vh",
          });
        });
      }
      await inspect(page, "specs-token-button");
      if (isAlreadyPinned) {
        await pinAndReach(page, "padding");
        await page.locator(SPECS_PIN_SELECTOR).click();
      }
      const panelCenter = isAlreadyPinned
        ? await getCenter(page, "[data-react-grab-specs-panel]")
        : {
            x: MOTIONLESS_SPECS_VIEWPORT_PX.width / 2,
            y: MOTIONLESS_SPECS_VIEWPORT_PX.height / 2,
          };
      await page.mouse.move(panelCenter.x, panelCenter.y);
      await expect(page.locator("[data-react-grab-specs-panel]")).toBeVisible();
      const panelBounds = await page.locator("[data-react-grab-specs-panel]").boundingBox();
      if (!panelBounds) throw new Error("Specs panel has no bounds");
      const isPointerOverPanel =
        panelCenter.x > panelBounds.x &&
        panelCenter.x < panelBounds.x + panelBounds.width &&
        panelCenter.y > panelBounds.y &&
        panelCenter.y < panelBounds.y + panelBounds.height;
      expect(isPointerOverPanel).toBe(isAlreadyPinned);
      const grabCursor = await readPageCursor(page);
      await page.evaluate(() => {
        window.addEventListener(
          "keydown",
          (event) => {
            if (event.code !== "ShiftLeft") return;
            document.documentElement.dataset.specsShiftCursor =
              document.querySelector("[data-react-grab-cursor]")?.textContent ?? "";
          },
          { capture: true },
        );
      });
      await page.keyboard.down("Shift");
      try {
        await expect(page.locator(PINNED_PANEL_SELECTOR)).toBeVisible();
        const expectedCursor = isAlreadyPinned ? grabCursor : new RegExp(CAMERA_CURSOR_HOTSPOT);
        await expect(page.locator("html")).toHaveAttribute(
          "data-specs-shift-cursor",
          expectedCursor,
        );
        await expect.poll(() => readPageCursor(page)).toMatch(expectedCursor);
      } finally {
        await page.keyboard.up("Shift");
      }
      if (!isAlreadyPinned) {
        await page.mouse.move(0, 0);
        await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
      }
    });
  }

  test("a Shift+drag starting on Specs never starts a screenshot", async ({ reactGrab, page }) => {
    await installSpecsFixture(page);
    await inspect(page, "specs-token-button");
    await page.keyboard.down("Shift");
    const panelCenter = await getCenter(page, "[data-react-grab-specs-header]");
    await page.mouse.move(panelCenter.x, panelCenter.y);
    await page.mouse.down();
    await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y, { steps: DRAG_STEPS });
    expect((await reactGrab.getState()).isDragging).toBe(false);
    await expect(page.locator(MARQUEE_SELECTOR)).toHaveCount(0);
    await page.mouse.up();
    await page.keyboard.up("Shift");
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getImageWrites(page)).toHaveLength(0);
  });

  test("a screenshot started on the page continues over Specs and captures on release", async ({
    reactGrab,
    page,
  }) => {
    await installSpecsFixture(page);
    await inspect(page, "specs-token-button");
    await page.keyboard.down("Shift");
    const panelCenter = await getCenter(page, "[data-react-grab-specs-header]");
    await page.mouse.down();
    await page.mouse.move(panelCenter.x, panelCenter.y);
    await expect.poll(() => readPageCursor(page)).toContain(CAMERA_CURSOR_HOTSPOT);
    await expect(page.locator(MARQUEE_SELECTOR)).toHaveCount(1);
    expect((await reactGrab.getState()).isDragging).toBe(true);
    await page.mouse.up();
    await page.keyboard.up("Shift");
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    expect((await reactGrab.getState()).isDragging).toBe(false);
    await expect(page.locator(MARQUEE_SELECTOR)).toHaveCount(0);
  });

  test("a Shift+drag under the minimum size acts as a Shift+click", async ({ reactGrab, page }) => {
    const firstBox = await getTodoItemBox(page, 0);
    const pressX = firstBox.x + firstBox.width / 2;
    const pressY = firstBox.y + firstBox.height / 2;

    await page.keyboard.down("Shift");
    await page.mouse.move(pressX, pressY);
    await page.mouse.down();
    await page.mouse.move(pressX + UNDERSIZED_DRAG_PX, pressY + UNDERSIZED_DRAG_PX, { steps: 2 });
    await page.mouse.up();

    await expect.poll(async () => (await reactGrab.getState()).labelInstances).toHaveLength(0);
    await page.keyboard.up("Shift");

    await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getImageWrites(page)).toHaveLength(0);
  });

  test("Shift+drag adds to a pending multi-selection instead of capturing", async ({
    reactGrab,
    page,
  }) => {
    const firstBox = await getTodoItemBox(page, 0);
    const thirdBox = await getTodoItemBox(page, 2);
    const fourthBox = await getTodoItemBox(page, 3);

    await page.keyboard.down("Shift");
    await page.mouse.click(firstBox.x + firstBox.width / 2, firstBox.y + firstBox.height / 2);
    await page.mouse.move(thirdBox.x - DRAG_OUTSET_PX, thirdBox.y - DRAG_OUTSET_PX / 4);
    await page.mouse.down();
    await page.mouse.move(
      fourthBox.x + fourthBox.width + DRAG_OUTSET_PX,
      fourthBox.y + fourthBox.height + DRAG_OUTSET_PX / 4,
      { steps: DRAG_STEPS },
    );
    await page.mouse.up();
    await page.keyboard.up("Shift");

    await expect
      .poll(async () => (await reactGrab.getClipboardContent()).match(/TodoItem/g)?.length ?? 0)
      .toBeGreaterThanOrEqual(3);
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getImageWrites(page)).toHaveLength(0);
  });

  test("a Shift-pinned specs panel lets go once a screenshot drag moves", async ({ page }) => {
    await installSpecsFixture(page);
    await inspect(page, "specs-token-button");
    const pressPoint = await getCenter(page, "[data-testid='specs-token-button']");

    await page.keyboard.down("Shift");
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(1);
    await page.mouse.down();
    await page.mouse.move(pressPoint.x - 150, pressPoint.y + 80, { steps: DRAG_STEPS });
    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
    await page.mouse.up();
    await page.keyboard.up("Shift");

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
  });
  test("the image shows page pixels at their on-screen position and scale", async ({ page }) => {
    const { outerBox, innerBox } = await injectColorBlock(page, COLOR_BLOCK_PAGE_TOP);
    const { captureStart, captureWidth } = await captureAroundColorBlock(page, outerBox);
    await expectColorBlockInLastImage(page, innerBox, captureStart, captureWidth);
  });

  test("the image follows the page after it has been scrolled", async ({ page }) => {
    await page.evaluate((scrollY) => window.scrollTo(0, scrollY), SCROLLED_PAGE_Y);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(SCROLLED_PAGE_Y);
    const { outerBox, innerBox } = await injectColorBlock(
      page,
      SCROLLED_PAGE_Y + COLOR_BLOCK_PAGE_TOP,
    );
    expect(outerBox.y).toBe(COLOR_BLOCK_PAGE_TOP);

    const { captureStart, captureWidth } = await captureAroundColorBlock(page, outerBox);
    await expectColorBlockInLastImage(page, innerBox, captureStart, captureWidth);
  });

  test("the toolbar does not appear in the image", async ({ reactGrab, page }) => {
    const toolbarBox = await reactGrab.getOverlayHost().locator(TOOLBAR_SELECTOR).boundingBox();
    if (!toolbarBox) throw new Error("No toolbar box");
    await injectFixedCover(page, {
      x: toolbarBox.x - TOOLBAR_COVER_OUTSET_PX,
      y: toolbarBox.y - TOOLBAR_COVER_OUTSET_PX,
      width: toolbarBox.width + TOOLBAR_COVER_OUTSET_PX * 2,
      height: toolbarBox.height + TOOLBAR_COVER_OUTSET_PX,
    });
    const captureStart = {
      x: toolbarBox.x - TOOLBAR_CAPTURE_OUTSET.x,
      y: toolbarBox.y - TOOLBAR_CAPTURE_OUTSET.y,
    };
    const captureEnd = {
      x: toolbarBox.x + toolbarBox.width + TOOLBAR_CAPTURE_END_OFFSET.x,
      y: toolbarBox.y + TOOLBAR_CAPTURE_END_OFFSET.y,
    };
    const captureWidth = captureEnd.x - captureStart.x;

    await shiftDrag(page, captureStart, captureEnd);
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);

    const coveredToolbarMatch = await findColorInLastImage(
      page,
      {
        x: toolbarBox.x - captureStart.x,
        y: toolbarBox.y - captureStart.y,
        width: toolbarBox.width,
        height: captureEnd.y - toolbarBox.y,
      },
      TOOLBAR_COVER_COLOR,
      SOLID_COLOR_TOLERANCE,
      captureWidth,
    );
    expect(coveredToolbarMatch).not.toBeNull();
    expect(coveredToolbarMatch!.pixelCount).toBeGreaterThan(0);
    expect(coveredToolbarMatch!.matchCount).toBe(coveredToolbarMatch!.pixelCount);
  });

  test("a text note inside the area is drawn where it shows on screen", async ({
    reactGrab,
    page,
  }) => {
    const textButton = page.locator('[data-react-grab-toolbar-action="annotate-text"]');
    await textButton.click();
    await page.mouse.click(NOTE_POSITION.x, NOTE_POSITION.y);
    await expect(page.locator(TEXT_INPUT_SELECTOR)).toBeFocused();
    await page.keyboard.type(NOTE_TEXT);
    await page.keyboard.press("Enter");
    const note = reactGrab.getOverlayHost().locator(TEXT_SELECTOR);
    await expect(note).toHaveText(NOTE_TEXT);
    await textButton.click();

    const noteBox = await note.boundingBox();
    if (!noteBox) throw new Error("No note box");
    const noteColor = parseRgb(
      await note.evaluate((noteElement) => getComputedStyle(noteElement).color),
    );
    const captureWidth = CAPTURE_END.x - CAPTURE_START.x;

    await shiftDrag(page, CAPTURE_START, CAPTURE_END);
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);

    const noteMatch = await findColorInLastImage(
      page,
      { x: 0, y: 0, width: captureWidth, height: CAPTURE_END.y - CAPTURE_START.y },
      noteColor,
      NOTE_COLOR_TOLERANCE,
      captureWidth,
    );
    expect(noteMatch).not.toBeNull();
    expect(noteMatch!.matchCount).toBeGreaterThan(NOTE_MIN_MATCHING_PIXELS);
    const noteLeft = noteBox.x - CAPTURE_START.x;
    const noteTop = noteBox.y - CAPTURE_START.y;
    expect(noteMatch!.left).toBeGreaterThanOrEqual(noteLeft - NOTE_POSITION_TOLERANCE_PX);
    expect(noteMatch!.left).toBeLessThanOrEqual(noteLeft + NOTE_POSITION_TOLERANCE_PX);
    expect(noteMatch!.top).toBeGreaterThanOrEqual(noteTop - NOTE_POSITION_TOLERANCE_PX);
    expect(noteMatch!.right).toBeLessThanOrEqual(
      noteLeft + noteBox.width + NOTE_POSITION_TOLERANCE_PX,
    );
    expect(noteMatch!.right).toBeGreaterThanOrEqual(
      noteLeft + noteBox.width - NOTE_POSITION_TOLERANCE_PX * 2,
    );
    expect(noteMatch!.bottom).toBeLessThanOrEqual(
      noteTop + noteBox.height + NOTE_POSITION_TOLERANCE_PX,
    );
  });

  test("a rejected clipboard write shows the copy error without an unhandled rejection", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await installClipboardRecorder(page, { shouldReject: true });

    await shiftDrag(page, CAPTURE_START, CAPTURE_END);

    await expect(reactGrab.getOverlayHost().locator(ERROR_SELECTOR)).toContainText(
      "Couldn't copy image",
    );
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("retrying a failed screenshot keeps the overlay out of the copying state", async ({
    reactGrab,
    page,
  }) => {
    await installClipboardRecorder(page, { shouldReject: true });
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);
    const overlayHost = reactGrab.getOverlayHost();
    await expect(overlayHost.locator(ERROR_SELECTOR)).toContainText("Couldn't copy image");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);

    await installClipboardRecorder(page, { isGated: true });
    await overlayHost.locator(RETRY_SELECTOR).click();
    await expect.poll(() => getClipboardWriteCallCount(page)).toBe(1);
    const stateWhileRetrying = await reactGrab.getState();
    expect(stateWhileRetrying.isActive).toBe(true);
    expect(stateWhileRetrying.isCopying).toBe(false);

    await openClipboardGate(page);
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    await expect(overlayHost.locator(COMPLETION_SELECTOR)).toContainText("Copied image");
  });

  test("a Shift+click made while a capture is in flight survives the capture finishing", async ({
    reactGrab,
    page,
  }) => {
    await installClipboardRecorder(page, { isGated: true });
    const firstBox = await getTodoItemBox(page, 0);

    await page.keyboard.down("Shift");
    await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
    await page.mouse.down();
    await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });
    await page.mouse.up();
    await expect.poll(() => getClipboardWriteCallCount(page)).toBe(1);

    await page.mouse.click(firstBox.x + firstBox.width / 2, firstBox.y + firstBox.height / 2);
    await openClipboardGate(page);
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    await expect(reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR)).toContainText(
      "Copied image",
    );
    expect((await reactGrab.getState()).isActive).toBe(true);

    await page.keyboard.up("Shift");
    await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
  });

  test("Escape while the image renders drops it silently and switches Grab off", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await startGatedScreenshot(page);
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "Dismiss", exact: true }),
    ).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect.poll(() => isReactGrabActive(page)).toBe(false);

    await expectScreenshotCancelled(reactGrab, page, pageErrors);
  });

  test("deactivating Grab through the API while the image renders drops it silently", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await startGatedScreenshot(page);

    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await expect.poll(() => isReactGrabActive(page)).toBe(false);

    await expectScreenshotCancelled(reactGrab, page, pageErrors);
  });

  test("a grab made while the image renders keeps its text and drops the image", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await startGatedScreenshot(page);

    const todoCenter = await getTodoItemCenter(page, 0);
    await page.mouse.click(todoCenter.x, todoCenter.y);
    await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
    const clickedText = await reactGrab.getClipboardContent();

    await expectScreenshotCancelled(reactGrab, page, pageErrors);
    expect(await reactGrab.getClipboardContent()).toBe(clickedText);
    const completion = getCompletion(reactGrab);
    await expect(completion).toHaveCount(1);
    await expect(completion).toContainText("Copied");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
  });

  test("a second Shift+drag while the first image renders delivers only the second", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await startGatedScreenshot(page);

    await shiftDrag(page, CAPTURE_START, SECOND_CAPTURE_END);
    await expect.poll(() => getClipboardWriteCallCount(page)).toBe(2);
    await expect.poll(() => getPendingImageEncodingCount(page)).toBe(2);
    await openImageEncodingGate(page);

    await expect.poll(() => getSettledClipboardWriteCount(page)).toBe(2);
    const completion = getCompletion(reactGrab);
    await expect(completion.filter({ hasText: "Copied image" })).toHaveCount(1);
    const imageWrites = await getImageWrites(page);
    expect(imageWrites).toHaveLength(1);
    const expectedSize = await getExpectedPixelSize(
      page,
      SECOND_CAPTURE_END.x - CAPTURE_START.x,
      SECOND_CAPTURE_END.y - CAPTURE_START.y,
    );
    expect({ width: imageWrites[0].width, height: imageWrites[0].height }).toEqual(expectedSize);
    await expect(reactGrab.getOverlayHost().locator(ERROR_SELECTOR)).toHaveCount(0);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("Shift let go just before an undersized drag ends copies it like a plain drag", async ({
    reactGrab,
    page,
  }) => {
    const firstBox = await getTodoItemBox(page, 0);
    const pressX = firstBox.x + firstBox.width / 2;
    const pressY = firstBox.y + firstBox.height / 2;

    await page.keyboard.down("Shift");
    await page.mouse.move(pressX, pressY);
    await page.mouse.down();
    await page.mouse.move(pressX + UNDERSIZED_DRAG_PX, pressY + UNDERSIZED_DRAG_PX, { steps: 2 });
    await page.keyboard.up("Shift");
    await page.mouse.up();

    await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
    await expect.poll(async () => (await reactGrab.getState()).isActive).toBe(true);
    expect(await getImageWrites(page)).toHaveLength(0);
  });
});

test.describe("Screenshot capture after a real activation", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect
      .poll(() => reactGrab.isToolbarVisible(), { timeout: SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS })
      .toBe(true);
    await installClipboardRecorder(page);
  });

  test("the keyboard shortcut session takes a Shift+drag screenshot", async ({
    reactGrab,
    page,
  }) => {
    await reactGrab.activateViaKeyboard();
    const copyEventCountAfterActivation = await getCopyEventCount(page);
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    await expect(reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR)).toContainText(
      "Copied image",
    );
    expect(await getCopyEventCount(page)).toBe(copyEventCountAfterActivation);
  });

  test.describe("switched on from the toolbar button", () => {
    test("Shift shows the camera cursor and Shift+drag copies an image", async ({
      reactGrab,
      page,
    }) => {
      await clickToolbarButton(page);
      await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
      await page.keyboard.down("Shift");
      await expect.poll(() => readPageCursor(page)).toContain(CAMERA_CURSOR_HOTSPOT);
      await page.keyboard.up("Shift");

      await shiftDrag(page, CAPTURE_START, CAPTURE_END);

      await expect.poll(() => getImageWrites(page)).toHaveLength(1);
      const [imageWrite] = await getImageWrites(page);
      expect(imageWrite.types).toEqual(["image/png"]);
      await expect(reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR)).toContainText(
        "Copied image",
      );
      expect(await getCopyEventCount(page)).toBe(0);
      expect(await reactGrab.getClipboardContent()).toBe("");
    });

    test("the image-only pill consumes one click before the next copy", async ({
      reactGrab,
      page,
    }) => {
      await clickToolbarButton(page);
      await shiftDrag(page, CAPTURE_START, CAPTURE_END);

      await expect.poll(() => getImageWrites(page)).toHaveLength(1);
      await expect.poll(() => isReactGrabActive(page)).toBe(true);
      expect(await reactGrab.getToolbarActionPressed("copy")).toBe(true);

      await expect(getCompletion(reactGrab)).toContainText("Copied image");
      const firstCenter = await getTodoItemCenter(page, 0);
      await page.mouse.click(firstCenter.x, firstCenter.y);
      await expect.poll(() => getLabelInstanceCount(reactGrab)).toBe(0);
      expect(await getCopyEventCount(page)).toBe(0);
      await page.mouse.click(firstCenter.x, firstCenter.y);

      await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
      expect(await getImageWrites(page)).toHaveLength(1);
    });

    test("a removed Comment default falls back to Copy for a Shift+drag", async ({
      reactGrab,
      page,
    }) => {
      await page.evaluate(() => {
        window.__REACT_GRAB__?.setToolbarState({ defaultAction: "comment" });
      });
      await clickToolbarButton(page);
      expect(await reactGrab.getToolbarActionPressed("copy")).toBe(true);

      await shiftDrag(page, CAPTURE_START, CAPTURE_END);

      await expect.poll(() => getImageWrites(page)).toHaveLength(1);
      await expect.poll(() => isReactGrabActive(page)).toBe(true);
      expect(await reactGrab.isPromptModeActive()).toBe(false);
      expect(await reactGrab.getToolbarActionPressed("copy")).toBe(true);
      expect(await getCopyEventCount(page)).toBe(0);
    });

    test("a capture with a removed Comment default leaves Copy pending", async ({
      reactGrab,
      page,
    }) => {
      await page.evaluate(() => {
        window.__REACT_GRAB__?.setToolbarState({ defaultAction: "comment" });
      });
      await clickToolbarButton(page);

      await page.keyboard.down("ControlOrMeta");
      await shiftDrag(page, CAPTURE_START, CAPTURE_END);
      await page.keyboard.up("ControlOrMeta");

      await expect.poll(() => getImageWrites(page)).toHaveLength(1);
      await expect(reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR)).toContainText(
        "Copied image",
      );
      expect(await isReactGrabActive(page)).toBe(true);
      expect(await reactGrab.isPromptModeActive()).toBe(false);
      expect(await reactGrab.getToolbarActionPressed("copy")).toBe(true);

      await page.keyboard.press("Escape");
      const firstCenter = await getTodoItemCenter(page, 0);
      await page.mouse.click(firstCenter.x, firstCenter.y);
      await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
      expect(await reactGrab.isPromptModeActive()).toBe(false);
    });

    test("releasing Shift mid-drag runs the pending action on the elements", async ({
      reactGrab,
      page,
    }) => {
      await clickToolbarButton(page);
      const firstBox = await getTodoItemBox(page, 0);
      const thirdBox = await getTodoItemBox(page, 2);

      await page.keyboard.down("Shift");
      await page.mouse.move(firstBox.x - DRAG_OUTSET_PX, firstBox.y - DRAG_OUTSET_PX);
      await page.mouse.down();
      await page.mouse.move(
        thirdBox.x + thirdBox.width + DRAG_OUTSET_PX,
        thirdBox.y + thirdBox.height + DRAG_OUTSET_PX,
        { steps: DRAG_STEPS },
      );
      await page.keyboard.up("Shift");
      await page.waitForTimeout(SHIFT_RELEASED_SETTLE_MS);
      await page.mouse.up();

      await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
      await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
      expect(await getImageWrites(page)).toHaveLength(0);
    });

    test("a Shift+drag under the minimum size runs the pending action", async ({
      reactGrab,
      page,
    }) => {
      await clickToolbarButton(page);
      const firstCenter = await getTodoItemCenter(page, 0);

      await page.keyboard.down("Shift");
      await page.mouse.move(firstCenter.x, firstCenter.y);
      await page.mouse.down();
      await page.mouse.move(
        firstCenter.x + UNDERSIZED_DRAG_PX,
        firstCenter.y + UNDERSIZED_DRAG_PX,
        { steps: 2 },
      );
      await page.mouse.up();

      await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
      await page.keyboard.up("Shift");
      await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
      expect(await getImageWrites(page)).toHaveLength(0);
    });
  });
});

interface CopiedPillGrab {
  captureRect: ClientBox;
  copiedText: string;
  copiedHtml: string;
  copiedMetadata: string;
}

const waitForGrabbedBoxes = async (
  reactGrab: ReactGrabPageObject,
): Promise<ReactGrabState["grabbedBoxes"]> => {
  let grabbedBoxes: ReactGrabState["grabbedBoxes"] = [];
  await expect
    .poll(async () => {
      ({ grabbedBoxes } = await reactGrab.getState());
      return grabbedBoxes.length;
    })
    .toBeGreaterThan(0);
  return grabbedBoxes;
};

const getGrabbedBoxesUnion = (grabbedBoxes: ReactGrabState["grabbedBoxes"]): ClientBox => {
  const left = Math.min(...grabbedBoxes.map((box) => box.bounds.x));
  const top = Math.min(...grabbedBoxes.map((box) => box.bounds.y));
  const right = Math.max(...grabbedBoxes.map((box) => box.bounds.x + box.bounds.width));
  const bottom = Math.max(...grabbedBoxes.map((box) => box.bounds.y + box.bounds.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
};

const unionBoxes = (firstBox: ClientBox, secondBox: ClientBox): ClientBox => {
  const left = Math.min(firstBox.x, secondBox.x);
  const top = Math.min(firstBox.y, secondBox.y);
  const right = Math.max(firstBox.x + firstBox.width, secondBox.x + secondBox.width);
  const bottom = Math.max(firstBox.y + firstBox.height, secondBox.y + secondBox.height);
  return { x: left, y: top, width: right - left, height: bottom - top };
};

const padBox = (box: ClientBox): ClientBox => ({
  x: box.x - SCREENSHOT_SELECTION_PADDING_PX,
  y: box.y - SCREENSHOT_SELECTION_PADDING_PX,
  width: box.width + SCREENSHOT_SELECTION_PADDING_PX * 2,
  height: box.height + SCREENSHOT_SELECTION_PADDING_PX * 2,
});

const injectPageButton = (page: Page) =>
  page.evaluate(
    ({ buttonId, position }) => {
      const button = document.createElement("button");
      button.id = buttonId;
      button.textContent = "Page button";
      button.dataset.clickCount = "0";
      button.dataset.pointerDownCount = "0";
      button.dataset.enterEventCount = "0";
      Object.assign(button.style, {
        position: "fixed",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: "2147483000",
      });
      button.addEventListener("click", () => {
        button.dataset.clickCount = String(Number(button.dataset.clickCount) + 1);
      });
      button.addEventListener(
        "pointerdown",
        () => {
          button.dataset.pointerDownCount = String(Number(button.dataset.pointerDownCount) + 1);
        },
        { capture: true },
      );
      for (const eventName of ["keydown", "keypress", "keyup"]) {
        button.addEventListener(eventName, (event) => {
          if (!(event instanceof KeyboardEvent) || event.key !== "Enter") return;
          button.dataset.enterEventCount = String(Number(button.dataset.enterEventCount) + 1);
        });
      }
      document.body.appendChild(button);
    },
    { buttonId: PAGE_BUTTON_ID, position: PILL_PAGE_BUTTON_POSITION_PX },
  );

const getPageButtonClickCount = (page: Page) =>
  page.evaluate(
    (buttonId) => Number(document.getElementById(buttonId)?.dataset.clickCount ?? "0"),
    PAGE_BUTTON_ID,
  );

const getPageButtonPointerDownCount = (page: Page) =>
  page.evaluate(
    (buttonId) => Number(document.getElementById(buttonId)?.dataset.pointerDownCount ?? "0"),
    PAGE_BUTTON_ID,
  );

const getLabelInstanceCount = async (reactGrab: ReactGrabPageObject) =>
  (await reactGrab.getState()).labelInstances.length;

const getCompletion = (reactGrab: ReactGrabPageObject) =>
  reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);

const grabKeepingGrabActive = async (
  reactGrab: ReactGrabPageObject,
  page: Page,
  selector: string,
) => {
  await reactGrab.hoverUntilSelected(selector);
  await page.keyboard.down("ControlOrMeta");
  await page.mouse.down();
  await page.mouse.up();
  await expect(getCompletion(reactGrab).locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
  await page.waitForTimeout(PILL_MODIFIER_RELEASE_DELAY_MS);
  await page.keyboard.up("ControlOrMeta");
  await expect.poll(() => isReactGrabActive(page)).toBe(true);
};

// Ctrl+C is the browser's own copy on Linux and Windows, and a native copy during
// the hold defers activation to a key repeat or the release; Playwright sends
// no repeats, so only a non-native key switches Grab on while it is still held.
const pressActivationShortcutInPlace = async (reactGrab: ReactGrabPageObject, page: Page) => {
  await reactGrab.updateOptions({ activationKey: NON_NATIVE_ACTIVATION_KEY });
  await page.keyboard.down(NON_NATIVE_ACTIVATION_KEY);
  try {
    await expect.poll(() => isReactGrabActive(page)).toBe(true);
  } finally {
    await page.keyboard.up(NON_NATIVE_ACTIVATION_KEY);
  }
  await expect.poll(() => isReactGrabActive(page)).toBe(true);
};

const injectShadowAnchor = (page: Page) =>
  page.evaluate(
    ({ hostId, box }) => {
      const host = document.createElement("div");
      host.id = hostId;
      const shadowRoot = host.attachShadow({ mode: "open" });
      const button = document.createElement("button");
      button.textContent = "Shadow anchor";
      Object.assign(button.style, {
        position: "fixed",
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
      });
      shadowRoot.appendChild(button);
      document.body.appendChild(host);
    },
    { hostId: SHADOW_HOST_ID, box: PILL_INJECTED_ANCHOR_BOX_PX },
  );

const injectAnchorThatLeavesOnCopy = (page: Page) =>
  page.evaluate(
    ({ anchorId, box }) => {
      const anchor = document.createElement("button");
      anchor.id = anchorId;
      anchor.textContent = "Leaves on copy";
      Object.assign(anchor.style, {
        position: "fixed",
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
      });
      document.addEventListener(
        "copy",
        () => {
          anchor.remove();
        },
        { capture: true, once: true },
      );
      document.body.appendChild(anchor);
    },
    { anchorId: DETACHING_ANCHOR_ID, box: PILL_INJECTED_ANCHOR_BOX_PX },
  );

const lockSpecsPinWithPill = async (reactGrab: ReactGrabPageObject, page: Page) => {
  await installSpecsFixture(page);
  await grabKeepingGrabActive(reactGrab, page, "[data-testid='specs-plain-button']");
  await openStylePalette(page);
  const pinButton = page.locator(SPECS_PIN_SELECTOR);
  await expect(pinButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(1);
  await expect(getCompletion(reactGrab)).toHaveCount(1);
};

const grabFirstTodo = async (
  reactGrab: ReactGrabPageObject,
  page: Page,
): Promise<CopiedPillGrab> => {
  await reactGrab.hoverUntilSelected(FIRST_TODO_SELECTOR);
  const waitForCopyPayload = await reactGrab.captureNextClipboardWrites();
  await page.mouse.down();
  await page.mouse.up();
  // Grabbed boxes leave the state once their feedback fades, timed from the
  // start of the copy, which a slow runner can outlast before the pill lands.
  const grabbedBoxes = await waitForGrabbedBoxes(reactGrab);
  const copyPayload = await waitForCopyPayload();
  const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);
  await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
  return {
    captureRect: padBox(getGrabbedBoxesUnion(grabbedBoxes)),
    copiedText: copyPayload["text/plain"],
    copiedHtml: copyPayload["text/html"],
    copiedMetadata: copyPayload[GRAB_CLIPBOARD_TYPE],
  };
};

const trackPageErrors = (page: Page) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  return pageErrors;
};

const startGatedCameraCapture = async (reactGrab: ReactGrabPageObject, page: Page) => {
  await controlImageEncoding(page, { isGated: true });
  const completion = getCompletion(reactGrab);
  await completion.locator(CAMERA_BUTTON_SELECTOR).click();
  await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(1);
  return completion;
};

const expectCameraCaptureCancelled = async (
  reactGrab: ReactGrabPageObject,
  page: Page,
  pageErrors: string[],
  expectedClipboardText: string,
) => {
  await openImageEncodingGate(page);
  await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
  expect(await getImageWrites(page)).toHaveLength(0);
  expect(await reactGrab.getClipboardContent()).toBe(expectedClipboardText);
  await expect(reactGrab.getOverlayHost().locator(SCREENSHOT_ERROR_SELECTOR)).toHaveCount(0);
  expect(await getUnhandledRejections(page)).toEqual([]);
  expect(pageErrors).toEqual([]);
};

const expectCameraCaptureCompleted = async (
  reactGrab: ReactGrabPageObject,
  page: Page,
  pageErrors: string[],
  isImageOnly = true,
) => {
  const completion = getCompletion(reactGrab);
  await openImageEncodingGate(page);
  await expect(completion).toContainText(isImageOnly ? "Copied image" : "Copied prompt & image");
  await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveCount(0);
  const imageWrites = await getImageWrites(page);
  expect(imageWrites).toHaveLength(1);
  expect([...imageWrites[0].types].sort()).toEqual(
    isImageOnly ? IMAGE_ONLY_TYPES : IMAGE_AND_GRAB_TYPES,
  );
  expect(await getUnhandledRejections(page)).toEqual([]);
  expect(pageErrors).toEqual([]);
};

const copyTitleAndTodoWithPerElementPills = async (reactGrab: ReactGrabPageObject, page: Page) => {
  const titleCenter = await getCenter(page, MAIN_TITLE_SELECTOR);
  const todoCenter = await getTodoItemCenter(page, 0);
  await page.keyboard.down("Shift");
  await page.mouse.click(titleCenter.x, titleCenter.y);
  await page.waitForTimeout(SHIFT_LABEL_SETTLE_DELAY_MS);
  await page.mouse.click(todoCenter.x, todoCenter.y);
  await page.waitForTimeout(SHIFT_LABEL_SETTLE_DELAY_MS);
  await page.keyboard.up("Shift");

  const completion = getCompletion(reactGrab);
  await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(SHIFT_LABEL_ANCHORED_COUNT);
  const { grabbedBoxes } = await reactGrab.getState();
  expect(grabbedBoxes).toHaveLength(SHIFT_LABEL_ANCHORED_COUNT);
  const [titleBox, todoBox] = grabbedBoxes
    .map((grabbedBox) => grabbedBox.bounds)
    .sort((firstBox, secondBox) => firstBox.y - secondBox.y);
  const pillTops = await completion.evaluateAll((pills) =>
    pills.map((pill) => pill.getBoundingClientRect().y),
  );
  const todoPillIndex = pillTops[0] > pillTops[1] ? 0 : 1;
  return {
    titlePill: completion.nth(1 - todoPillIndex),
    todoPill: completion.nth(todoPillIndex),
    titleCaptureRect: padBox(titleBox),
    todoCaptureRect: padBox(todoBox),
  };
};

test.describe("Copied pill", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect
      .poll(() => reactGrab.isToolbarVisible(), { timeout: SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS })
      .toBe(true);
    await installClipboardRecorder(page);
    await reactGrab.activate();
  });

  test("a grab shows the camera without more-options on a pill that stays", async ({
    reactGrab,
    page,
  }) => {
    await grabFirstTodo(reactGrab, page);
    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);
    await expect(completion).toContainText("Copied");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
    const cameraButton = completion.locator(CAMERA_BUTTON_SELECTOR);
    await expect(cameraButton).toHaveAttribute("aria-label", "Copy image");
    await expect(cameraButton).toHaveAttribute("type", "button");
    await expect(completion.locator(MORE_OPTIONS_SELECTOR)).toHaveCount(0);

    await page.waitForTimeout(PILL_PERSISTENCE_CHECK_MS);
    await expect(completion).toHaveCount(1);
    await expect(completion).toContainText("Copied");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
  });

  test("a press elsewhere dismisses the pill and still reaches the page", async ({
    reactGrab,
    page,
  }) => {
    await injectPageButton(page);
    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await reactGrab.updateOptions({
      activationMode: "hold",
      activationKey: NON_NATIVE_ACTIVATION_KEY,
    });
    await page.keyboard.down(NON_NATIVE_ACTIVATION_KEY);
    try {
      await expect.poll(() => isReactGrabActive(page)).toBe(true);
      await grabFirstTodo(reactGrab, page);
    } finally {
      await page.keyboard.up(NON_NATIVE_ACTIVATION_KEY);
    }
    await expect.poll(() => isReactGrabActive(page)).toBe(false);
    await expect(getCompletion(reactGrab)).toContainText("Copied");

    await page.locator(`#${PAGE_BUTTON_ID}`).click();

    expect(await getPageButtonPointerDownCount(page)).toBe(1);
    expect(await getPageButtonClickCount(page)).toBe(1);
    await expect(reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR)).toHaveCount(0);
  });

  test("starting a pen stroke dismisses the pill", async ({ reactGrab, page }) => {
    await grabKeepingGrabActive(reactGrab, page, FIRST_TODO_SELECTOR);
    await reactGrab.pressKeyCombo([reactGrab.modifierKey], "ArrowRight");
    await expect(page.locator(PEN_TOOL_SELECTOR)).toHaveAttribute("aria-pressed", "true");
    await expect(getCompletion(reactGrab)).toHaveCount(1);

    await page.mouse.move(PILL_PEN_STROKE_START_PX.x, PILL_PEN_STROKE_START_PX.y);
    await page.mouse.down();
    await page.mouse.move(PILL_PEN_STROKE_END_PX.x, PILL_PEN_STROKE_END_PX.y, {
      steps: DRAG_STEPS,
    });
    await page.mouse.up();

    await expect(reactGrab.getOverlayHost().locator(STROKE_SELECTOR)).toHaveCount(1);
    await expect(getCompletion(reactGrab)).toHaveCount(0);
  });

  test("a press under a pinned specs panel dismisses the pill", async ({ reactGrab, page }) => {
    await lockSpecsPinWithPill(reactGrab, page);

    await page.mouse.click(AWAY_POSITION.x, AWAY_POSITION.y);

    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
    await expect(getCompletion(reactGrab)).toHaveCount(0);
  });

  test("Escape with the specs pin locked dismisses the pill and unlocks the pin", async ({
    reactGrab,
    page,
  }) => {
    await lockSpecsPinWithPill(reactGrab, page);

    await page.keyboard.press("Escape");

    await expect(page.locator(PINNED_PANEL_SELECTOR)).toHaveCount(0);
    await expect(getCompletion(reactGrab)).toHaveCount(0);
    expect(await isReactGrabActive(page)).toBe(true);
  });

  test("activating with the keyboard shortcut dismisses the pill", async ({ reactGrab, page }) => {
    await grabFirstTodo(reactGrab, page);
    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await expect.poll(() => isReactGrabActive(page)).toBe(false);

    await pressActivationShortcutInPlace(reactGrab, page);

    await expect(getCompletion(reactGrab)).toHaveCount(0);
    await expect.poll(() => getLabelInstanceCount(reactGrab)).toBe(0);
  });

  test("removing an anchor inside a shadow root dismisses its pill", async ({
    reactGrab,
    page,
  }) => {
    await injectShadowAnchor(page);
    await reactGrab.hoverUntilSelected(SHADOW_ANCHOR_SELECTOR);
    await page.mouse.down();
    await page.mouse.up();
    await expect(getCompletion(reactGrab).locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);

    await page.evaluate((hostId) => {
      document.getElementById(hostId)?.shadowRoot?.querySelector("button")?.remove();
    }, SHADOW_HOST_ID);

    await expect(getCompletion(reactGrab)).toHaveCount(0, {
      timeout: PILL_ANCHOR_REMOVAL_DISMISS_TIMEOUT_MS,
    });
  });

  test("a pill whose anchor left before the copy finished is dismissed", async ({
    reactGrab,
    page,
  }) => {
    await injectAnchorThatLeavesOnCopy(page);
    await reactGrab.hoverUntilSelected(`#${DETACHING_ANCHOR_ID}`);
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => reactGrab.getClipboardContent()).toContain("Leaves on copy");
    expect(await page.locator(`#${DETACHING_ANCHOR_ID}`).count()).toBe(0);

    await expect
      .poll(() => getLabelInstanceCount(reactGrab), {
        timeout: PILL_ANCHOR_REMOVAL_DISMISS_TIMEOUT_MS,
      })
      .toBe(0);
    await expect(getCompletion(reactGrab)).toHaveCount(0);
  });

  test("with labels hidden by the theme a grab leaves no pill behind", async ({
    reactGrab,
    page,
  }) => {
    await reactGrab.updateOptions({ theme: { grabbedBoxes: { enabled: false } } });
    await injectPageButton(page);
    await reactGrab.hoverUntilSelected(FIRST_TODO_SELECTOR);
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => reactGrab.getClipboardContent()).toContain("TodoItem");
    await expect(getCompletion(reactGrab)).toHaveCount(0);

    await page.waitForTimeout(PILL_HIDDEN_LABEL_REMOVAL_WAIT_MS);
    expect(await getLabelInstanceCount(reactGrab)).toBe(0);

    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await page.locator(`#${PAGE_BUTTON_ID}`).click();
    expect(await getPageButtonPointerDownCount(page)).toBe(1);
    expect(await getPageButtonClickCount(page)).toBe(1);
  });

  for (const isGrabActive of [false, true]) {
    test(`a press inside a same-origin frame dismisses the pill with Grab ${isGrabActive ? "on" : "off"}`, async ({
      reactGrab,
      page,
    }) => {
      await grabFirstTodo(reactGrab, page);
      if (!isGrabActive) await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
      await expect.poll(() => isReactGrabActive(page)).toBe(isGrabActive);
      const frameTarget = page
        .frameLocator(SAME_ORIGIN_IFRAME_SELECTOR)
        .locator(IFRAME_TARGET_SELECTOR);
      await frameTarget.evaluate((target) => {
        for (const type of ["pointerdown", "pointerup", "click"]) {
          target.addEventListener(type, () => target.setAttribute(`data-${type}`, "received"));
        }
      });
      await frameTarget.click({ force: true });
      await expect.poll(() => getLabelInstanceCount(reactGrab)).toBe(0);
      await expect(getCompletion(reactGrab)).toHaveCount(0);
      for (const type of ["pointerdown", "pointerup", "click"]) {
        expect(await frameTarget.getAttribute(`data-${type}`)).toBe(
          isGrabActive ? null : "received",
        );
      }
      expect(await getCopyEventCount(page)).toBe(1);
    });
  }

  for (const isGrabActive of [false, true]) {
    test(`Escape inside a same-origin frame dismisses the pill while Grab is ${isGrabActive ? "on" : "off"}`, async ({
      reactGrab,
      page,
    }) => {
      await grabFirstTodo(reactGrab, page);
      if (!isGrabActive) {
        await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
        await expect.poll(() => isReactGrabActive(page)).toBe(false);
      }
      const frameTarget = page
        .frameLocator(SAME_ORIGIN_IFRAME_SELECTOR)
        .locator(IFRAME_TARGET_SELECTOR);
      await frameTarget.evaluate((target) => {
        target.addEventListener("keydown", (event) => {
          if (event instanceof KeyboardEvent && event.key === "Escape") {
            target.setAttribute("data-escape-received", "true");
          }
        });
      });
      await frameTarget.focus();
      await expect(getCompletion(reactGrab)).toHaveCount(1);

      await page.keyboard.press("Escape");

      await expect(getCompletion(reactGrab)).toHaveCount(0);
      await expect(frameTarget).toHaveAttribute("data-escape-received", "true");
      expect(await isReactGrabActive(page)).toBe(isGrabActive);
    });
  }

  test("Escape dismisses the pill", async ({ reactGrab, page }) => {
    await grabFirstTodo(reactGrab, page);
    await page.keyboard.press("Escape");
    await expect(reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR)).toHaveCount(0);
  });

  test("removing the grabbed element dismisses its pill", async ({ reactGrab, page }) => {
    await grabFirstTodo(reactGrab, page);
    await page.evaluate((selector) => {
      document.querySelector(selector)?.remove();
    }, FIRST_TODO_SELECTOR);
    await expect(reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR)).toHaveCount(0);
  });

  test("a click elsewhere dismisses the pill and only the next click copies", async ({
    reactGrab,
    page,
  }) => {
    await injectPageButton(page);
    await grabFirstTodo(reactGrab, page);
    await expect(getCompletion(reactGrab)).toHaveCount(1);
    const firstCopy = await reactGrab.getClipboardContent();
    const pageButton = page.locator(`#${PAGE_BUTTON_ID}`);
    await pageButton.click({ force: true });

    await expect.poll(() => getLabelInstanceCount(reactGrab)).toBe(0);
    expect(await reactGrab.getClipboardContent()).toBe(firstCopy);
    expect(await getCopyEventCount(page)).toBe(1);
    expect(await getPageButtonPointerDownCount(page)).toBe(0);
    expect(await getPageButtonClickCount(page)).toBe(0);

    await pageButton.click({ force: true });
    await expect(getCompletion(reactGrab)).toHaveCount(1);
    await expect(getCompletion(reactGrab)).toContainText("Copied");
    await expect(getCompletion(reactGrab).locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expect.poll(() => reactGrab.getClipboardContent()).toContain("Page button");
  });

  for (const gesture of ["drag", "Shift+click"]) {
    test(`a ${gesture} elsewhere dismisses without starting a selection`, async ({
      reactGrab,
      page,
    }) => {
      await grabFirstTodo(reactGrab, page);
      const firstCopy = await reactGrab.getClipboardContent();
      const isShiftHeld = gesture.startsWith("Shift");
      if (isShiftHeld) await page.keyboard.down("Shift");
      await page.mouse.move(CAPTURE_START.x, CAPTURE_START.y);
      await page.mouse.down();
      if (gesture.endsWith("drag")) {
        await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });
        expect((await reactGrab.getState()).isDragging).toBe(false);
      }
      await page.mouse.up();
      if (isShiftHeld) await page.keyboard.up("Shift");
      await expect.poll(() => getLabelInstanceCount(reactGrab)).toBe(0);
      expect(await reactGrab.getClipboardContent()).toBe(firstCopy);
      expect(await getCopyEventCount(page)).toBe(1);
      expect(await getImageWrites(page)).toHaveLength(0);
    });
  }

  test("a Shift+drag elsewhere dismisses the pill and takes a screenshot", async ({
    reactGrab,
    page,
  }) => {
    await grabFirstTodo(reactGrab, page);
    const firstCopy = await reactGrab.getClipboardContent();
    const screenshotToggle = page.locator(AUTO_SCREENSHOT_TOGGLE_SELECTOR);
    await page.keyboard.down("Shift");
    await expect(screenshotToggle).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.up("Shift");
    await expect(screenshotToggle).toHaveAttribute("aria-pressed", "false");
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);
    await expect(completion).toHaveCount(1);
    await expect(completion).toContainText("Copied image");
    expect(await getCopyEventCount(page)).toBe(1);
    expect(await reactGrab.getClipboardContent()).toBe(firstCopy);
  });

  test("an armed comment waits for the press after dismissal", async ({ reactGrab, page }) => {
    await grabFirstTodo(reactGrab, page);
    await page.evaluate(() => window.__REACT_GRAB__?.comment());
    await reactGrab.clickElement(MAIN_TITLE_SELECTOR);
    await expect.poll(() => getLabelInstanceCount(reactGrab)).toBe(0);
    expect(await reactGrab.isPromptModeActive()).toBe(false);
    await reactGrab.clickElement(MAIN_TITLE_SELECTOR);
    await expect.poll(() => reactGrab.isPromptModeActive()).toBe(true);
  });

  test("the camera replaces the clipboard with a padded screenshot alone", async ({
    reactGrab,
    page,
  }) => {
    const { captureRect, copiedText } = await grabFirstTodo(reactGrab, page);
    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    expect(await getClipboardWriteCallCount(page)).toBe(1);
    const [imageWrite] = await getImageWrites(page);
    expect([...imageWrite.types]).toEqual(IMAGE_ONLY_TYPES);
    expect(copiedText).toContain("TodoItem");
    expect(imageWrite.plainText).toBeNull();
    expect(imageWrite.html).toBeNull();
    const expectedSize = await getExpectedPixelSize(page, captureRect.width, captureRect.height);
    expect({ width: imageWrite.width, height: imageWrite.height }).toEqual(expectedSize);

    await expect(completion).toContainText("Copied image");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(MORE_OPTIONS_SELECTOR)).toHaveCount(0);
    expect((await reactGrab.getState()).isActive).toBe(true);

    await page.waitForTimeout(PILL_PERSISTENCE_CHECK_MS);
    await expect(completion).toContainText("Copied image");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
  });

  test("while the camera's image is copied the pill shows a spinner and still reads Copied", async ({
    reactGrab,
    page,
  }) => {
    await grabFirstTodo(reactGrab, page);
    await installClipboardRecorder(page, { isGated: true });
    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();

    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(MORE_OPTIONS_SELECTOR)).toHaveCount(0);
    await expect(completion).toContainText("Copied");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
    await expect(completion).not.toContainText("Copied image");
    expect((await reactGrab.getState()).isActive).toBe(true);

    await openClipboardGate(page);
    await expect(completion).toContainText("Copied image");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);
  });

  test("the camera on a marquee copy captures the union of the selection", async ({
    reactGrab,
    page,
  }) => {
    const firstBox = await getTodoItemBox(page, 0);
    const thirdBox = await getTodoItemBox(page, 2);
    const dragStart = { x: firstBox.x - DRAG_OUTSET_PX, y: firstBox.y - DRAG_OUTSET_PX };
    const dragEnd = {
      x: thirdBox.x + thirdBox.width + DRAG_OUTSET_PX,
      y: thirdBox.y + thirdBox.height + DRAG_OUTSET_PX,
    };
    await page.mouse.move(dragStart.x, dragStart.y);
    await page.mouse.down();
    await page.mouse.move(dragEnd.x, dragEnd.y, { steps: DRAG_STEPS });
    await page.mouse.up();
    const grabbedBoxes = await waitForGrabbedBoxes(reactGrab);

    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    expect(grabbedBoxes.length).toBeGreaterThan(1);
    const captureRect = padBox(
      unionBoxes(getGrabbedBoxesUnion(grabbedBoxes), {
        x: dragStart.x,
        y: dragStart.y,
        width: dragEnd.x - dragStart.x,
        height: dragEnd.y - dragStart.y,
      }),
    );

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const [imageWrite] = await getImageWrites(page);
    const expectedSize = await getExpectedPixelSize(page, captureRect.width, captureRect.height);
    expect({ width: imageWrite.width, height: imageWrite.height }).toEqual(expectedSize);
    expect(imageWrite.plainText).toBeNull();
    await expect(completion).toContainText("Copied image");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
  });

  test("a pen stroke over the element is drawn into the camera's image", async ({
    reactGrab,
    page,
  }) => {
    const todoBox = await page.locator(FIRST_TODO_SELECTOR).first().boundingBox();
    if (!todoBox) throw new Error("No box for the first todo item");
    const strokeY = todoBox.y + PILL_ANNOTATION_STROKE_Y_OFFSET_PX;
    const strokeStart = { x: todoBox.x + PILL_ANNOTATION_STROKE_START_OFFSET_PX, y: strokeY };
    const strokeEnd = { x: todoBox.x + PILL_ANNOTATION_STROKE_END_OFFSET_PX, y: strokeY };
    const penButton = page.locator('[data-react-grab-toolbar-action="annotate-pen"]');
    await penButton.click();
    await page.mouse.move(strokeStart.x, strokeStart.y);
    await page.mouse.down();
    await page.mouse.move(strokeEnd.x, strokeEnd.y, { steps: DRAG_STEPS });
    await page.mouse.up();
    await expect(reactGrab.getOverlayHost().locator(STROKE_SELECTOR)).toHaveCount(1);
    await penButton.click();

    const { captureRect } = await grabFirstTodo(reactGrab, page);
    await reactGrab
      .getOverlayHost()
      .locator(`${COMPLETION_SELECTOR} ${CAMERA_BUTTON_SELECTOR}`)
      .click();

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const pixel = await sampleLastImagePixel(
      page,
      (strokeStart.x + strokeEnd.x) / 2 - captureRect.x,
      strokeY - captureRect.y,
      captureRect.width,
    );
    expect(pixel).not.toBeNull();
    expect(pixel!.red).toBeGreaterThan(STROKE_RED_MIN);
    expect(pixel!.green).toBeLessThan(STROKE_GREEN_MAX);
    expect(pixel!.blue).toBeLessThan(STROKE_BLUE_MAX);
  });
  test("a rectangle over the element is drawn into the camera's image", async ({
    reactGrab,
    page,
  }) => {
    const todoBox = await page.locator(FIRST_TODO_SELECTOR).first().boundingBox();
    if (!todoBox) throw new Error("No box for the first todo item");
    const rectangleTopPx = todoBox.y + PILL_ANNOTATION_STROKE_Y_OFFSET_PX;
    const rectangleStart = {
      x: todoBox.x + PILL_ANNOTATION_STROKE_START_OFFSET_PX,
      y: rectangleTopPx,
    };
    const rectangleEnd = { x: todoBox.x + PILL_ANNOTATION_STROKE_END_OFFSET_PX, y: rectangleTopPx };
    const rectangleButton = page.locator('[data-react-grab-toolbar-action="annotate-rectangle"]');
    await rectangleButton.click();
    await page.mouse.move(rectangleStart.x, rectangleStart.y);
    await page.mouse.down();
    await page.mouse.move(rectangleEnd.x, rectangleEnd.y + SCREENSHOT_RECTANGLE_HEIGHT_PX, {
      steps: DRAG_STEPS,
    });
    await page.mouse.up();
    await expect(reactGrab.getOverlayHost().locator(STROKE_SELECTOR)).toHaveCount(1);
    await rectangleButton.click();

    const { captureRect } = await grabFirstTodo(reactGrab, page);
    await reactGrab
      .getOverlayHost()
      .locator(`${COMPLETION_SELECTOR} ${CAMERA_BUTTON_SELECTOR}`)
      .click();

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const pixel = await sampleLastImagePixel(
      page,
      (rectangleStart.x + rectangleEnd.x) / 2 - captureRect.x,
      rectangleTopPx - captureRect.y,
      captureRect.width,
    );
    expect(pixel).not.toBeNull();
    expect(pixel!.red).toBeGreaterThan(STROKE_RED_MIN);
    expect(pixel!.green).toBeLessThan(STROKE_GREEN_MAX);
    expect(pixel!.blue).toBeLessThan(STROKE_BLUE_MAX);
    const interiorPixel = await sampleLastImagePixel(
      page,
      (rectangleStart.x + rectangleEnd.x) / 2 - captureRect.x,
      rectangleTopPx - captureRect.y + SCREENSHOT_RECTANGLE_INTERIOR_INSET_PX,
      captureRect.width,
    );
    expect(interiorPixel).not.toBeNull();
    expect(
      interiorPixel!.red > STROKE_RED_MIN &&
        interiorPixel!.green < STROKE_GREEN_MAX &&
        interiorPixel!.blue < STROKE_BLUE_MAX,
    ).toBe(false);
  });

  test("a rejected camera write keeps the copy and offers the camera again", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await grabFirstTodo(reactGrab, page);
    await installClipboardRecorder(page, { shouldReject: true });
    const overlayHost = reactGrab.getOverlayHost();
    const completion = overlayHost.locator(COMPLETION_SELECTOR);

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();

    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveText("Couldn't copy image");
    await expect(completion).toContainText("Copied");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
    await expect(completion).not.toContainText("Copied prompt & image");
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(0);
    await expect(overlayHost.locator(ERROR_SELECTOR)).toHaveCount(0);
    expect(await getClipboardWriteCallCount(page)).toBe(1);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("with the screenshot toggle off a click copy writes no image", async ({
    reactGrab,
    page,
  }) => {
    await expect(page.locator(AUTO_SCREENSHOT_TOGGLE_SELECTOR)).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await grabFirstTodo(reactGrab, page);

    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getClipboardWriteCallCount(page)).toBe(0);
    expect(await getImageWrites(page)).toHaveLength(0);
    const completion = getCompletion(reactGrab);
    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(0);
  });

  test("after the camera's image the prompt stays and Copy element puts the text back", async ({
    reactGrab,
    page,
  }) => {
    const { copiedText } = await grabFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await expect(completion.locator(PILL_PROMPT_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(COPY_ELEMENT_BUTTON_SELECTOR)).toHaveCount(0);

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();

    await expect(completion).toContainText("Copied image");
    await expect(completion.locator(PILL_PROMPT_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(0);
    const waitForCopyPayload = await reactGrab.captureNextClipboardWrites();

    await completion.locator(COPY_ELEMENT_BUTTON_SELECTOR).click();

    expect((await waitForCopyPayload())["text/plain"]).toBe(copiedText);
    await expect(completion).toContainText("Copied");
    await expect(completion).not.toContainText("Copied image");
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(COPY_ELEMENT_BUTTON_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(PILL_PROMPT_SELECTOR)).toHaveCount(1);
  });

  test("the swap shortcut copies the image alone and then the element text, with or without context", async ({
    reactGrab,
    page,
  }) => {
    const { copiedText } = await grabFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await completion.locator(PILL_PROMPT_SELECTOR).fill("keep me");

    await page.keyboard.press(`${reactGrab.modifierKey}+Enter`);

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    expect([...(await getImageWrites(page))[0].types]).toEqual(IMAGE_ONLY_TYPES);
    await expect(completion).toContainText("Copied image");
    await expect(completion.locator(PILL_PROMPT_SELECTOR)).toHaveValue("keep me");
    const waitForCopyPayload = await reactGrab.captureNextClipboardWrites();

    await page.keyboard.press(`${reactGrab.modifierKey}+Enter`);

    expect((await waitForCopyPayload())["text/plain"]).toBe(copiedText);
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
  });

  test("the camera button works from the keyboard", async ({ reactGrab, page }) => {
    await grabFirstTodo(reactGrab, page);
    const completion = reactGrab.getOverlayHost().locator(COMPLETION_SELECTOR);
    await completion.locator(CAMERA_BUTTON_SELECTOR).focus();
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toBeFocused();

    await page.keyboard.press("Enter");

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    await expect(completion).toContainText("Copied image");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
    expect(await getClipboardWriteCallCount(page)).toBe(1);
  });
});

test.describe("Copied pill visibility changes", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect
      .poll(() => reactGrab.isToolbarVisible(), { timeout: SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS })
      .toBe(true);
    await installClipboardRecorder(page);
    await reactGrab.activate();
  });

  for (const visibilitySetting of [
    { name: "theme", theme: { enabled: false } },
    { name: "grabbed boxes", theme: { grabbedBoxes: { enabled: false } } },
  ]) {
    test(`hiding ${visibilitySetting.name} removes an existing success`, async ({
      reactGrab,
      page,
    }) => {
      await grabFirstTodo(reactGrab, page);
      await reactGrab.hoverElement(MAIN_TITLE_SELECTOR);

      await reactGrab.updateOptions({ theme: visibilitySetting.theme });
      await expect.poll(() => reactGrab.getTargetTestId()).toBe("main-title");

      await expect(getCompletion(reactGrab)).toHaveCount(0);
      await expect
        .poll(() => getLabelInstanceCount(reactGrab), {
          timeout: PILL_VISIBILITY_CLEANUP_TIMEOUT_MS,
        })
        .toBe(0);
      await reactGrab.updateOptions({ theme: { enabled: true, grabbedBoxes: { enabled: true } } });
      await expect(getCompletion(reactGrab)).toHaveCount(0);
    });

    test(`hiding ${visibilitySetting.name} revokes an existing success thumbnail`, async ({
      reactGrab,
      page,
    }) => {
      await grabFirstTodo(reactGrab, page);
      const completion = getCompletion(reactGrab);
      await completion.locator(CAMERA_BUTTON_SELECTOR).click();
      await expect(completion).toContainText("Copied image");
      await expect(
        reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
      ).toHaveCount(0);
      const thumbnailUrl = await completion.locator(THUMBNAIL_SELECTOR).getAttribute("src");
      expect(thumbnailUrl).toMatch(/^blob:/);

      await reactGrab.updateOptions({ theme: visibilitySetting.theme });

      await expect(getCompletion(reactGrab)).toHaveCount(0);
      await expect
        .poll(() => getLabelInstanceCount(reactGrab), {
          timeout: PILL_VISIBILITY_CLEANUP_TIMEOUT_MS,
        })
        .toBe(0);
      expect(await getRevokedObjectUrls(page)).toContain(thumbnailUrl);
    });

    test(`hiding ${visibilitySetting.name} cancels a pending camera capture`, async ({
      reactGrab,
      page,
    }) => {
      const pageErrors = trackPageErrors(page);
      const { copiedText } = await grabFirstTodo(reactGrab, page);
      await startGatedCameraCapture(reactGrab, page);

      await reactGrab.updateOptions({ theme: visibilitySetting.theme });

      await expect(getCompletion(reactGrab)).toHaveCount(0);
      await expect
        .poll(() => getLabelInstanceCount(reactGrab), {
          timeout: PILL_VISIBILITY_CLEANUP_TIMEOUT_MS,
        })
        .toBe(0);
      await expectCameraCaptureCancelled(reactGrab, page, pageErrors, copiedText);
    });
  }
});

test.describe("Copied pill camera after a real activation", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect
      .poll(() => reactGrab.isToolbarVisible(), { timeout: SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS })
      .toBe(true);
    await installClipboardRecorder(page);
  });

  test.describe("with the activation shortcut held", () => {
    test.beforeEach(async ({ reactGrab, page }) => {
      await reactGrab.updateOptions({
        activationMode: "hold",
        activationKey: NON_NATIVE_ACTIVATION_KEY,
      });
      await page.keyboard.down(NON_NATIVE_ACTIVATION_KEY);
      await page.waitForTimeout(KEYBOARD_ACTIVATION_SETTLE_DELAY_MS);
      await expect.poll(() => isReactGrabActive(page)).toBe(true);
      await reactGrab.hoverUntilSelected(FIRST_TODO_SELECTOR);
      await page.mouse.down();
      await page.mouse.up();
      await expect(getCompletion(reactGrab).locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
      await page.waitForTimeout(PILL_MODIFIER_RELEASE_DELAY_MS);
      await expect.poll(() => isReactGrabActive(page)).toBe(true);
    });

    test.afterEach(async ({ page }) => {
      await page.keyboard.up(NON_NATIVE_ACTIVATION_KEY);
    });

    test("Enter on the camera while Grab stays active from the keyboard copies once", async ({
      reactGrab,
      page,
    }) => {
      const completion = getCompletion(reactGrab);
      await completion.locator(CAMERA_BUTTON_SELECTOR).focus();

      await page.keyboard.press("Enter");

      await expect(completion).toContainText("Copied image");
      await expect(
        reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
      ).toHaveCount(0);
      await expect.poll(() => getImageWrites(page)).toHaveLength(1);
      const [imageWrite] = await getImageWrites(page);
      expect([...imageWrite.types]).toEqual(IMAGE_ONLY_TYPES);
      expect(imageWrite.plainText).toBeNull();
      expect(await getClipboardWriteCallCount(page)).toBe(1);
      expect(await isReactGrabActive(page)).toBe(true);
    });

    test("Enter copies without leaking page keys while the activation shortcut is held", async ({
      reactGrab,
      page,
    }) => {
      await injectPageButton(page);
      const pageButton = page.locator(`#${PAGE_BUTTON_ID}`);
      await pageButton.focus();
      expect(await isReactGrabActive(page)).toBe(true);

      await page.keyboard.press("Enter");

      await expect(pageButton).toHaveAttribute("data-enter-event-count", "0");
      expect(await getPageButtonClickCount(page)).toBe(0);
      expect(await getClipboardWriteCallCount(page)).toBe(0);
      expect(await getCopyEventCount(page)).toBe(1);
      await page.keyboard.press("Escape");
      await expect(getCompletion(reactGrab)).toHaveCount(0);
      await pageButton.focus();
      await page.keyboard.press("Enter");
      await expect(pageButton).toHaveAttribute("data-enter-event-count", "0");
      await expect.poll(() => getCopyEventCount(page)).toBe(2);
      await expect(getCompletion(reactGrab).locator("textarea")).toBeFocused();

      await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
      await page.keyboard.up(NON_NATIVE_ACTIVATION_KEY);
      await pageButton.focus();
      await page.keyboard.press("Enter");
      await expect(pageButton).toHaveAttribute("data-enter-event-count", "3");
      expect(await getPageButtonClickCount(page)).toBe(1);
    });
  });

  test("releasing the activation keys while the image renders still copies it", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await reactGrab.activateViaKeyboard();
    await reactGrab.hoverUntilSelected(FIRST_TODO_SELECTOR);
    await page.keyboard.down(reactGrab.feedbackModifierKey);
    await page.keyboard.down("c");
    try {
      await reactGrab.clickElement(FIRST_TODO_SELECTOR);
      await expect(getCompletion(reactGrab).locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
      await startGatedCameraCapture(reactGrab, page);
    } finally {
      await page.keyboard.up("c");
      await page.keyboard.up(reactGrab.feedbackModifierKey);
    }
    await expect.poll(() => isReactGrabActive(page)).toBe(true);

    await expectCameraCaptureCompleted(reactGrab, page, pageErrors);
  });
});

const switchOnScreenshotToggle = async (page: Page) => {
  const toggle = page.locator(AUTO_SCREENSHOT_TOGGLE_SELECTOR);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(AWAY_POSITION.x, AWAY_POSITION.y);
};

const clickCopyFirstTodo = async (
  reactGrab: ReactGrabPageObject,
  page: Page,
): Promise<CopiedPillGrab> => {
  await reactGrab.hoverUntilSelected(FIRST_TODO_SELECTOR);
  const waitForCopyPayload = await reactGrab.captureNextClipboardWrites();
  await page.mouse.down();
  await page.mouse.up();
  const grabbedBoxes = await waitForGrabbedBoxes(reactGrab);
  const copyPayload = await waitForCopyPayload();
  return {
    captureRect: padBox(getGrabbedBoxesUnion(grabbedBoxes)),
    copiedText: copyPayload["text/plain"],
    copiedHtml: copyPayload["text/html"],
    copiedMetadata: copyPayload[GRAB_CLIPBOARD_TYPE],
  };
};

const readSystemClipboardText = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

// With Grab off, the platform's copy shortcut is the page's own copy of the
// selected text; the activation key is moved off Ctrl/Cmd+C so the press is
// nothing else.
const copyPageTextNatively = async (page: Page, selector: string) => {
  const pageText = await page.evaluate((textSelector) => {
    const element = document.querySelector(textSelector);
    if (!element) throw new Error(`Missing ${textSelector}`);
    const range = document.createRange();
    range.selectNodeContents(element);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
    return window.getSelection()?.toString() ?? "";
  }, selector);
  expect(pageText.trim()).not.toBe("");
  await page.keyboard.press("ControlOrMeta+c");
  await expect.poll(() => readSystemClipboardText(page)).toBe(pageText);
  return pageText;
};

const cutFieldTextNatively = async (page: Page) => {
  await page.evaluate(
    ({ fieldSelector, fieldText }) => {
      const field = document.querySelector<HTMLInputElement>(fieldSelector);
      if (!field) throw new Error(`Missing ${fieldSelector}`);
      field.value = fieldText;
      field.focus();
      field.select();
    },
    { fieldSelector: TEST_INPUT_SELECTOR, fieldText: CUT_FIELD_TEXT },
  );
  await page.keyboard.press("ControlOrMeta+x");
  await expect.poll(() => readSystemClipboardText(page)).toBe(CUT_FIELD_TEXT);
};

const submitPromptOnPill = async (reactGrab: ReactGrabPageObject, page: Page) => {
  await getCompletion(reactGrab).locator(PILL_PROMPT_SELECTOR).click();
  await page.keyboard.type(PROMPT_TEXT);
  const waitForPromptCopy = await reactGrab.captureNextClipboardWrites();
  await page.keyboard.press("Enter");
  const promptCopy = await waitForPromptCopy();
  expect(promptCopy["text/plain"].startsWith(`${PROMPT_TEXT}\n`)).toBe(true);
  return promptCopy;
};

test.describe("Copied pill camera cancellation", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect
      .poll(() => reactGrab.isToolbarVisible(), { timeout: SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS })
      .toBe(true);
    await installClipboardRecorder(page);
    await reactGrab.activate();
  });

  test("deactivating Grab through the API while the image renders still copies it", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await grabKeepingGrabActive(reactGrab, page, FIRST_TODO_SELECTOR);
    await startGatedCameraCapture(reactGrab, page);

    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await expect.poll(() => isReactGrabActive(page)).toBe(false);

    await expectCameraCaptureCompleted(reactGrab, page, pageErrors);
  });

  test("a newer grab while the image renders keeps its text and drops the image", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await grabKeepingGrabActive(reactGrab, page, FIRST_TODO_SELECTOR);
    await startGatedCameraCapture(reactGrab, page);

    await reactGrab.clickElement(MAIN_TITLE_SELECTOR);
    await expect(getCompletion(reactGrab)).toHaveCount(0);
    await reactGrab.hoverUntilSelected(MAIN_TITLE_SELECTOR);
    const waitForNewerCopy = await reactGrab.captureNextClipboardWrites();
    await page.mouse.down();
    await page.mouse.up();
    const newerCopy = await waitForNewerCopy();
    expect(newerCopy["text/plain"]).toContain("React Grab");

    await expectCameraCaptureCancelled(reactGrab, page, pageErrors, newerCopy["text/plain"]);
  });

  test("a newer copy through the API while the image renders cancels it silently", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await grabFirstTodo(reactGrab, page);
    const completion = await startGatedCameraCapture(reactGrab, page);

    const waitForNewerCopy = await reactGrab.captureNextClipboardWrites();
    expect(await reactGrab.copyElementViaApi(MAIN_TITLE_SELECTOR)).toBe(true);
    const newerCopy = await waitForNewerCopy();

    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expect(completion).toContainText("Copied");
    await expect(
      reactGrab.getOverlayHost().getByRole("button", { name: "More options", exact: true }),
    ).toHaveCount(0);
    await expectCameraCaptureCancelled(reactGrab, page, pageErrors, newerCopy["text/plain"]);
    await expect(completion).not.toContainText("Copied prompt & image");
  });

  test("a native copy of page text after Grab switches off keeps that text and drops the image", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await reactGrab.updateOptions({ activationKey: NON_NATIVE_ACTIVATION_KEY });
    await grabFirstTodo(reactGrab, page);
    const completion = await startGatedCameraCapture(reactGrab, page);
    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await expect.poll(() => isReactGrabActive(page)).toBe(false);

    const pageText = await copyPageTextNatively(page, MAIN_TITLE_SELECTOR);

    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expectCameraCaptureCancelled(reactGrab, page, pageErrors, pageText);
  });

  test("a native cut from a page field while the image renders keeps the cut text", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await reactGrab.updateOptions({ activationKey: NON_NATIVE_ACTIVATION_KEY });
    await grabFirstTodo(reactGrab, page);
    const completion = await startGatedCameraCapture(reactGrab, page);
    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await expect.poll(() => isReactGrabActive(page)).toBe(false);

    await cutFieldTextNatively(page);

    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);
    await expectCameraCaptureCancelled(reactGrab, page, pageErrors, CUT_FIELD_TEXT);
  });

  test("a copy made as the capture starts stops its render before encoding", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await grabFirstTodo(reactGrab, page);
    await controlImageEncoding(page, { isGated: true });
    const completion = getCompletion(reactGrab);

    await completion.locator(CAMERA_BUTTON_SELECTOR).evaluate((camera, hostCopyText) => {
      camera.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      const writeHostCopy = (event: ClipboardEvent) => {
        event.preventDefault();
        event.clipboardData?.setData("text/plain", hostCopyText);
      };
      document.addEventListener("copy", writeHostCopy, { once: true });
      const field = document.createElement("textarea");
      field.value = hostCopyText;
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }, HOST_COPY_TEXT);
    await expect.poll(() => readSystemClipboardText(page)).toBe(HOST_COPY_TEXT);
    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();
    await expect.poll(() => getPendingImageEncodingCount(page)).toBe(1);
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getPendingImageEncodingCount(page)).toBe(1);
    await openImageEncodingGate(page);
    await expect(completion).toContainText("Copied image");
    expect(await getImageWrites(page)).toHaveLength(1);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("an image that fails to render shows the capture error and offers the camera again", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await grabFirstTodo(reactGrab, page);
    await controlImageEncoding(page, { shouldFail: true });
    const completion = getCompletion(reactGrab);

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();

    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveText(
      "Couldn't capture image",
    );
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    expect(await getImageWrites(page)).toHaveLength(0);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  for (const activationKey of ["Enter", "Space"]) {
    test(`${activationKey} on a pill's camera captures that pill's element once`, async ({
      reactGrab,
      page,
    }) => {
      const { titlePill, todoPill, todoCaptureRect } = await copyTitleAndTodoWithPerElementPills(
        reactGrab,
        page,
      );
      await titlePill.getByText("Copied prompt", { exact: true }).click();
      await todoPill.locator(CAMERA_BUTTON_SELECTOR).focus();

      await page.keyboard.press(activationKey);

      await expect.poll(() => getImageWrites(page)).toHaveLength(1);
      const [imageWrite] = await getImageWrites(page);
      const expectedSize = await getExpectedPixelSize(
        page,
        todoCaptureRect.width,
        todoCaptureRect.height,
      );
      expect({ width: imageWrite.width, height: imageWrite.height }).toEqual(expectedSize);
      expect(imageWrite.plainText).toBeNull();
      await expect(todoPill).toContainText("Copied image");
      await expect(titlePill).not.toContainText("Copied image");
      await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
      expect(await getClipboardWriteCallCount(page)).toBe(1);
    });
  }
});

test.describe("Screenshot with every grab", () => {
  test.beforeEach(async ({ reactGrab, page }) => {
    await expect
      .poll(() => reactGrab.isToolbarVisible(), { timeout: SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS })
      .toBe(true);
    await installClipboardRecorder(page);
    await reactGrab.activate();
    await switchOnScreenshotToggle(page);
  });

  test("a click copies the references at once, then the same text with an image", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await controlImageEncoding(page, { isGated: true });
    const { captureRect, copiedText, copiedHtml } = await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);

    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(1);
    await expect.poll(() => getPendingImageEncodingCount(page)).toBe(1);
    expect(await reactGrab.getClipboardContent()).toBe(copiedText);
    expect(await getImageWrites(page)).toHaveLength(0);
    expect(copiedText).toContain("TodoItem");

    await openImageEncodingGate(page);

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const [imageWrite] = await getImageWrites(page);
    expect([...imageWrite.types].sort()).toEqual(IMAGE_AND_GRAB_TYPES);
    expect(imageWrite.plainText).toBe(copiedText);
    expect(imageWrite.html).toBe(copiedHtml);
    const expectedSize = await getExpectedPixelSize(page, captureRect.width, captureRect.height);
    expect({ width: imageWrite.width, height: imageWrite.height }).toEqual(expectedSize);
    await expect(completion).toContainText("Copied prompt & image");
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(PILL_PROMPT_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(0);
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getClipboardWriteCallCount(page)).toBe(1);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("a marquee copy writes one image of the selection", async ({ reactGrab, page }) => {
    const firstBox = await getTodoItemBox(page, 0);
    const thirdBox = await getTodoItemBox(page, 2);
    const dragStart = { x: firstBox.x - DRAG_OUTSET_PX, y: firstBox.y - DRAG_OUTSET_PX };
    const dragEnd = {
      x: thirdBox.x + thirdBox.width + DRAG_OUTSET_PX,
      y: thirdBox.y + thirdBox.height + DRAG_OUTSET_PX,
    };
    await page.mouse.move(dragStart.x, dragStart.y);
    await page.mouse.down();
    await page.mouse.move(dragEnd.x, dragEnd.y, { steps: DRAG_STEPS });
    await page.mouse.up();
    const grabbedBoxes = await waitForGrabbedBoxes(reactGrab);
    expect(grabbedBoxes.length).toBeGreaterThan(1);
    const captureRect = padBox(
      unionBoxes(getGrabbedBoxesUnion(grabbedBoxes), {
        x: dragStart.x,
        y: dragStart.y,
        width: dragEnd.x - dragStart.x,
        height: dragEnd.y - dragStart.y,
      }),
    );

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const [imageWrite] = await getImageWrites(page);
    const expectedSize = await getExpectedPixelSize(page, captureRect.width, captureRect.height);
    expect({ width: imageWrite.width, height: imageWrite.height }).toEqual(expectedSize);
    expect(imageWrite.plainText).toBe(await reactGrab.getClipboardContent());
    await expect(getCompletion(reactGrab)).toContainText("Copied prompt & image");
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getClipboardWriteCallCount(page)).toBe(1);
  });

  test("an Enter copy writes one image", async ({ reactGrab, page }) => {
    await reactGrab.hoverUntilSelected(FIRST_TODO_SELECTOR);
    await page.keyboard.press("Enter");

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const [imageWrite] = await getImageWrites(page);
    expect(imageWrite.plainText).toContain("TodoItem");
    expect(imageWrite.plainText).toBe(await reactGrab.getClipboardContent());
    const completion = getCompletion(reactGrab);
    await expect(completion).toContainText("Copied prompt & image");
    await expect(completion.locator(PILL_PROMPT_SELECTOR)).toBeFocused();
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getClipboardWriteCallCount(page)).toBe(1);
  });

  test("a copy with several pills writes one image, from the pill with the prompt", async ({
    reactGrab,
    page,
  }) => {
    const titleCenter = await getCenter(page, MAIN_TITLE_SELECTOR);
    const todoCenter = await getTodoItemCenter(page, 0);
    await page.keyboard.down("Shift");
    await page.mouse.click(titleCenter.x, titleCenter.y);
    await page.waitForTimeout(SHIFT_LABEL_SETTLE_DELAY_MS);
    await page.mouse.click(todoCenter.x, todoCenter.y);
    await page.waitForTimeout(SHIFT_LABEL_SETTLE_DELAY_MS);
    await page.keyboard.up("Shift");

    const completion = getCompletion(reactGrab);
    await expect(completion).toHaveCount(SHIFT_LABEL_ANCHORED_COUNT);
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const { grabbedBoxes } = await reactGrab.getState();
    const [, todoBox] = grabbedBoxes
      .map((grabbedBox) => grabbedBox.bounds)
      .sort((firstBox, secondBox) => firstBox.y - secondBox.y);
    const todoCaptureRect = padBox(todoBox);
    const [imageWrite] = await getImageWrites(page);
    const expectedSize = await getExpectedPixelSize(
      page,
      todoCaptureRect.width,
      todoCaptureRect.height,
    );
    expect({ width: imageWrite.width, height: imageWrite.height }).toEqual(expectedSize);
    expect(imageWrite.plainText).toContain("TodoItem");
    expect(imageWrite.plainText).toContain("<header");
    expect(imageWrite.plainText).toBe(await reactGrab.getClipboardContent());
    const imagePill = completion.filter({ has: page.locator(THUMBNAIL_SELECTOR) });
    await expect(imagePill).toHaveCount(1);
    await expect(imagePill).toContainText("Copied prompt & image");
    await expect(imagePill.locator(PILL_PROMPT_SELECTOR)).toHaveCount(1);
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getClipboardWriteCallCount(page)).toBe(1);
  });

  test("a prompt after the image copies again and takes a new image", async ({
    reactGrab,
    page,
  }) => {
    await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await expect(completion).toContainText("Copied prompt & image");
    await expect.poll(() => getImageWrites(page)).toHaveLength(1);

    const { "text/plain": promptText } = await submitPromptOnPill(reactGrab, page);

    await expect.poll(() => getImageWrites(page)).toHaveLength(2);
    const imageWrites = await getImageWrites(page);
    expect(imageWrites[1].plainText).toBe(promptText);
    expect([...imageWrites[1].types].sort()).toEqual(IMAGE_AND_GRAB_TYPES);
    await expect(completion).toHaveText(/^Copied prompt/);
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);
    expect(await reactGrab.getClipboardContent()).toBe(promptText);
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getClipboardWriteCallCount(page)).toBe(2);
  });

  test("a prompt sent while the first image renders drops it for the one after the prompt", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await controlImageEncoding(page, { isGated: true });
    await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(1);
    await expect.poll(() => getPendingImageEncodingCount(page)).toBe(1);

    const { "text/plain": promptText } = await submitPromptOnPill(reactGrab, page);
    await expect(completion.filter({ hasText: "Copied prompt" })).toHaveCount(1);
    await expect.poll(() => getPendingImageEncodingCount(page)).toBe(2);
    await openImageEncodingGate(page);

    await expect.poll(() => getSettledClipboardWriteCount(page)).toBe(2);
    const imageWrites = await getImageWrites(page);
    expect(imageWrites).toHaveLength(1);
    expect(imageWrites[0].plainText).toBe(promptText);
    await expect(completion).toHaveText(/^Copied prompt/);
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveCount(0);
    expect(await reactGrab.getClipboardContent()).toBe(promptText);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("Escape while the image renders drops it silently", async ({ reactGrab, page }) => {
    const pageErrors = trackPageErrors(page);
    await controlImageEncoding(page, { isGated: true });
    const { copiedText } = await clickCopyFirstTodo(reactGrab, page);
    await expect(getCompletion(reactGrab).locator(CAPTURING_SELECTOR)).toHaveCount(1);

    await page.keyboard.press("Escape");

    await expect(getCompletion(reactGrab)).toHaveCount(0);
    expect(await isReactGrabActive(page)).toBe(true);
    await expectCameraCaptureCancelled(reactGrab, page, pageErrors, copiedText);
  });

  test("a new click while the image renders drops it for the new copy's image", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await controlImageEncoding(page, { isGated: true });
    await clickCopyFirstTodo(reactGrab, page);
    await expect(getCompletion(reactGrab).locator(CAPTURING_SELECTOR)).toHaveCount(1);

    await reactGrab.clickElement(MAIN_TITLE_SELECTOR);
    await expect(getCompletion(reactGrab)).toHaveCount(0);
    await reactGrab.hoverUntilSelected(MAIN_TITLE_SELECTOR);
    const waitForNewerCopy = await reactGrab.captureNextClipboardWrites();
    await page.mouse.down();
    await page.mouse.up();
    const newerCopy = await waitForNewerCopy();
    expect(newerCopy["text/plain"]).toContain("React Grab");
    await expect.poll(() => getPendingImageEncodingCount(page)).toBe(2);
    await openImageEncodingGate(page);

    await expect.poll(() => getSettledClipboardWriteCount(page)).toBe(2);
    const imageWrites = await getImageWrites(page);
    expect(imageWrites).toHaveLength(1);
    expect(imageWrites[0].plainText).toBe(newerCopy["text/plain"]);
    await expect(getCompletion(reactGrab)).toHaveCount(1);
    await expect(getCompletion(reactGrab)).toContainText("Copied prompt & image");
    await expect(reactGrab.getOverlayHost().locator(SCREENSHOT_ERROR_SELECTOR)).toHaveCount(0);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("switching Grab off while the image renders still copies it, as the camera does", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await controlImageEncoding(page, { isGated: true });
    const { copiedText } = await clickCopyFirstTodo(reactGrab, page);
    await expect(getCompletion(reactGrab).locator(CAPTURING_SELECTOR)).toHaveCount(1);

    await clickToolbarButton(page);
    expect(await isReactGrabActive(page)).toBe(false);

    await expectCameraCaptureCompleted(reactGrab, page, pageErrors, false);
    const [imageWrite] = await getImageWrites(page);
    expect(imageWrite.plainText).toBe(copiedText);
  });

  test("a native copy of page text after Grab switches off keeps that text and drops the image", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await reactGrab.updateOptions({ activationKey: NON_NATIVE_ACTIVATION_KEY });
    await controlImageEncoding(page, { isGated: true });
    await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(1);
    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await expect.poll(() => isReactGrabActive(page)).toBe(false);

    const pageText = await copyPageTextNatively(page, MAIN_TITLE_SELECTOR);

    await expect(completion.locator(CAPTURING_SELECTOR)).toHaveCount(0);
    await expectCameraCaptureCancelled(reactGrab, page, pageErrors, pageText);
  });

  test("a second image that cannot be copied drops the old thumbnail and offers the camera", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await expect(completion).toContainText("Copied prompt & image");
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(0);
    await installClipboardRecorder(page, { shouldReject: true });

    const { "text/plain": promptText } = await submitPromptOnPill(reactGrab, page);

    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveText("Couldn't copy image");
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(0);
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expect(completion).toHaveText(/^Copied prompt/);
    expect(await reactGrab.getClipboardContent()).toBe(promptText);
    expect(await getClipboardWriteCallCount(page)).toBe(1);

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();
    await expect.poll(() => getClipboardWriteCallCount(page)).toBe(2);
    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveText("Couldn't copy image");
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("hiding labels while the image renders drops it silently", async ({ reactGrab, page }) => {
    const pageErrors = trackPageErrors(page);
    await controlImageEncoding(page, { isGated: true });
    const { copiedText } = await clickCopyFirstTodo(reactGrab, page);
    await expect(getCompletion(reactGrab).locator(CAPTURING_SELECTOR)).toHaveCount(1);

    await reactGrab.updateOptions({ theme: { grabbedBoxes: { enabled: false } } });

    await expect(getCompletion(reactGrab)).toHaveCount(0);
    await expectCameraCaptureCancelled(reactGrab, page, pageErrors, copiedText);
  });

  test("an image that fails to render shows the capture error and keeps the text", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await controlImageEncoding(page, { shouldFail: true });
    const { copiedText } = await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);

    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveText(
      "Couldn't capture image",
    );
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(PILL_PROMPT_SELECTOR)).toHaveCount(1);
    expect(await getImageWrites(page)).toHaveLength(0);
    expect(await reactGrab.getClipboardContent()).toBe(copiedText);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("a refused write shows the copy error, keeps the text and offers the camera again", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await installClipboardRecorder(page, { shouldReject: true });
    const { copiedText } = await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);

    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveText("Couldn't copy image");
    await expect(completion).not.toContainText("Copied prompt & image");
    await expect(completion.locator(CAMERA_BUTTON_SELECTOR)).toHaveCount(1);
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(0);
    await expect(reactGrab.getOverlayHost().locator(ERROR_SELECTOR)).toHaveCount(0);
    expect(await reactGrab.getClipboardContent()).toBe(copiedText);
    expect(await getClipboardWriteCallCount(page)).toBe(1);

    await completion.locator(CAMERA_BUTTON_SELECTOR).click();
    await expect.poll(() => getClipboardWriteCallCount(page)).toBe(2);
    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveText("Couldn't copy image");
    expect(await reactGrab.getClipboardContent()).toBe(copiedText);
    expect(await getUnhandledRejections(page)).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("a Shift+drag screenshot stays image only", async ({ reactGrab, page }) => {
    await shiftDrag(page, CAPTURE_START, CAPTURE_END);

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const [imageWrite] = await getImageWrites(page);
    expect(imageWrite.types).toEqual(["image/png"]);
    await expect(getCompletion(reactGrab)).toContainText("Copied image");
    await page.waitForTimeout(NO_IMAGE_SETTLE_MS);
    expect(await getClipboardWriteCallCount(page)).toBe(1);
  });

  test("a hold session gets the image too", async ({ reactGrab, page }) => {
    await page.evaluate(() => window.__REACT_GRAB__?.deactivate());
    await reactGrab.updateOptions({
      activationMode: "hold",
      activationKey: NON_NATIVE_ACTIVATION_KEY,
    });
    await page.keyboard.down(NON_NATIVE_ACTIVATION_KEY);
    try {
      await expect.poll(() => isReactGrabActive(page)).toBe(true);
      await reactGrab.hoverUntilSelected(FIRST_TODO_SELECTOR);
      await page.mouse.down();
      await page.mouse.up();
      await expect(getCompletion(reactGrab)).toContainText("Copied");
    } finally {
      await page.keyboard.up(NON_NATIVE_ACTIVATION_KEY);
    }

    await expect.poll(() => getImageWrites(page)).toHaveLength(1);
    const [imageWrite] = await getImageWrites(page);
    expect(imageWrite.plainText).toContain("TodoItem");
    await expect(getCompletion(reactGrab)).toContainText("Copied prompt & image");
  });
});

const readImageClipboard = (page: Page) =>
  page.evaluate(async (customType) => {
    const items = await navigator.clipboard.read();
    const [item] = items;
    return {
      itemCount: items.length,
      types: [...item.types].sort(),
      plainText: await (await item.getType("text/plain")).text(),
      metadata: item.types.includes(customType)
        ? await (await item.getType(customType)).text()
        : null,
    };
  }, WEB_GRAB_CLIPBOARD_TYPE);

test.describe("Screenshot on the browser clipboard", () => {
  test.beforeEach(async ({ reactGrab }) => {
    await expect
      .poll(() => reactGrab.isToolbarVisible(), { timeout: SCREENSHOT_TOOLBAR_VISIBLE_TIMEOUT_MS })
      .toBe(true);
    await reactGrab.activate();
  });

  test("the pill camera leaves only the image on the clipboard", async ({ reactGrab, page }) => {
    await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await completion.locator(CAMERA_BUTTON_SELECTOR).click();
    await expect(completion).toContainText("Copied image");

    expect(
      await page.evaluate(async () => {
        const items = await navigator.clipboard.read();
        return { itemCount: items.length, types: [...items[0].types] };
      }),
    ).toEqual({ itemCount: 1, types: IMAGE_ONLY_TYPES });
  });

  test("the automatic screenshot preserves the text copy's metadata", async ({
    reactGrab,
    page,
  }) => {
    const pageErrors = trackPageErrors(page);
    await switchOnScreenshotToggle(page);
    const { copiedText, copiedMetadata } = await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await expect(completion).toContainText("Copied prompt & image");

    expect(await readImageClipboard(page)).toEqual({
      itemCount: 1,
      types: IMAGE_AND_GRAB_TYPES,
      plainText: copiedText,
      metadata: copiedMetadata,
    });
    expect(JSON.parse(copiedMetadata)).toMatchObject({
      timestamp: expect.any(Number),
      content: copiedText,
      entries: [expect.objectContaining({ componentName: "TodoItem" })],
    });
    await expect(completion.locator(SCREENSHOT_ERROR_SELECTOR)).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("the prompt screenshot preserves the prompt copy's newer metadata", async ({
    reactGrab,
    page,
  }) => {
    await switchOnScreenshotToggle(page);
    const { copiedMetadata } = await clickCopyFirstTodo(reactGrab, page);
    const completion = getCompletion(reactGrab);
    await expect(completion).toContainText("Copied prompt & image");
    const promptCopy = await submitPromptOnPill(reactGrab, page);
    await expect(completion).toContainText("Copied prompt");
    await expect(completion.locator(THUMBNAIL_SELECTOR)).toHaveCount(1);

    expect(await readImageClipboard(page)).toEqual({
      itemCount: 1,
      types: IMAGE_AND_GRAB_TYPES,
      plainText: promptCopy["text/plain"],
      metadata: promptCopy[GRAB_CLIPBOARD_TYPE],
    });
    const promptMetadata = JSON.parse(promptCopy[GRAB_CLIPBOARD_TYPE]);
    expect(promptMetadata.timestamp).toBeGreaterThan(JSON.parse(copiedMetadata).timestamp);
    expect(promptMetadata.entries).toMatchObject([{ commentText: PROMPT_TEXT }]);
  });

  test("an unsupported metadata type still copies the text and image", async ({
    reactGrab,
    page,
  }) => {
    await page.evaluate((customType) => {
      const supports = ClipboardItem.supports.bind(ClipboardItem);
      ClipboardItem.supports = (type) => type !== customType && supports(type);
    }, WEB_GRAB_CLIPBOARD_TYPE);
    await switchOnScreenshotToggle(page);
    const { copiedText } = await clickCopyFirstTodo(reactGrab, page);
    await expect(getCompletion(reactGrab)).toContainText("Copied prompt & image");
    expect(await readImageClipboard(page)).toEqual({
      itemCount: 1,
      types: IMAGE_AND_TEXT_TYPES,
      plainText: copiedText,
      metadata: null,
    });
  });
});

test("screenshot marquee moves without resizing and captures the moved pixels", async ({
  reactGrab,
  page,
}) => {
  await installClipboardRecorder(page);
  const { outerBox, innerBox } = await injectColorBlock(page, COLOR_BLOCK_PAGE_TOP);
  await reactGrab.activate();
  await page.evaluate(() => {
    document.body.dataset.marqueeSpaceEvents = "0";
    for (const eventName of ["keydown", "keypress", "keyup"]) {
      window.addEventListener(
        eventName,
        (event) => {
          if (event instanceof KeyboardEvent && event.code === "Space") {
            document.body.dataset.marqueeSpaceEvents = String(
              Number(document.body.dataset.marqueeSpaceEvents) + 1,
            );
          }
        },
        { capture: true },
      );
    }
  });
  const captureStart = {
    x: outerBox.x - COLOR_BLOCK_CAPTURE_OUTSET.x - MARQUEE_SCREENSHOT_MOVE_PX.x,
    y: outerBox.y - COLOR_BLOCK_CAPTURE_OUTSET.y - MARQUEE_SCREENSHOT_MOVE_PX.y,
  };
  const captureEnd = {
    x: captureStart.x + outerBox.width + COLOR_BLOCK_CAPTURE_OUTSET.x * MARQUEE_OUTSET_SIDE_COUNT,
    y: captureStart.y + outerBox.height + COLOR_BLOCK_CAPTURE_OUTSET.y * MARQUEE_OUTSET_SIDE_COUNT,
  };
  await page.keyboard.down("Shift");
  await page.mouse.move(captureStart.x, captureStart.y);
  await page.mouse.down();
  await page.mouse.move(captureEnd.x, captureEnd.y, { steps: DRAG_STEPS });
  const marquee = reactGrab.getOverlayHost().locator(MARQUEE_SELECTOR);
  const sizeReadout = reactGrab.getOverlayHost().locator(MARQUEE_SIZE_SELECTOR);
  const originalBounds = await marquee.boundingBox();
  const originalSize = await sizeReadout.textContent();
  if (!originalBounds) throw new Error("Missing screenshot marquee");
  await page.keyboard.down("Space");
  await page.mouse.move(
    captureEnd.x + MARQUEE_SCREENSHOT_MOVE_PX.x,
    captureEnd.y + MARQUEE_SCREENSHOT_MOVE_PX.y,
    { steps: DRAG_STEPS },
  );
  await expect
    .poll(() => marquee.boundingBox())
    .toEqual({
      x: originalBounds.x + MARQUEE_SCREENSHOT_MOVE_PX.x,
      y: originalBounds.y + MARQUEE_SCREENSHOT_MOVE_PX.y,
      width: originalBounds.width,
      height: originalBounds.height,
    });
  await expect(sizeReadout).toHaveText(originalSize ?? "");
  await page.keyboard.down("Space");
  await expect(sizeReadout).toHaveText(originalSize ?? "");
  expect(await page.evaluate(() => document.body.dataset.marqueeSpaceEvents)).toBe("0");
  await page.mouse.up();
  await page.keyboard.up("Space");
  await page.keyboard.up("Shift");
  await expect.poll(() => getImageWrites(page)).toHaveLength(1);
  const [imageWrite] = await getImageWrites(page);
  const captureWidth = captureEnd.x - captureStart.x;
  const expectedSize = await getExpectedPixelSize(
    page,
    captureWidth,
    captureEnd.y - captureStart.y,
  );
  expect({ width: imageWrite.width, height: imageWrite.height }).toEqual(expectedSize);
  await expectColorBlockInLastImage(
    page,
    innerBox,
    {
      x: captureStart.x + MARQUEE_SCREENSHOT_MOVE_PX.x,
      y: captureStart.y + MARQUEE_SCREENSHOT_MOVE_PX.y,
    },
    captureWidth,
  );
  expect(await reactGrab.isOverlayVisible()).toBe(true);
});

test("Shift toggles remain live while Space moves a screenshot marquee", async ({
  reactGrab,
  page,
}) => {
  await installClipboardRecorder(page);
  await reactGrab.activate();
  await reactGrab.hoverUntilSelected("[data-testid='todo-list'] h1");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.down("Shift");
  await page.mouse.down();
  await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });
  const overlayHost = reactGrab.getOverlayHost();
  const sizeReadout = overlayHost.locator(MARQUEE_SIZE_SELECTOR);
  const initialSize = await sizeReadout.textContent();
  await page.keyboard.down("Space");
  await page.keyboard.up("Shift");
  await expect(overlayHost.locator(MARQUEE_SELECTOR)).toHaveCount(0);
  await page.mouse.move(
    CAPTURE_END.x + MARQUEE_SCREENSHOT_MOVE_PX.x,
    CAPTURE_END.y + MARQUEE_SCREENSHOT_MOVE_PX.y,
    { steps: DRAG_STEPS },
  );
  await page.keyboard.down("Shift");
  await expect(sizeReadout).toHaveText(initialSize ?? "");
  await page.keyboard.up("Space");
  await page.keyboard.down("Space");
  await page.mouse.move(CAPTURE_END.x, CAPTURE_END.y, { steps: DRAG_STEPS });
  await expect(sizeReadout).toHaveText(initialSize ?? "");
  await page.keyboard.up("Shift");
  await page.mouse.up();
  await page.keyboard.up("Space");
  await expect.poll(() => getImageWrites(page)).toHaveLength(1);
  expect(await reactGrab.isOverlayVisible()).toBe(true);
  await getCompletion(reactGrab).getByRole("button", { name: "Dismiss" }).click();
  await reactGrab.hoverUntilTargetSelected("[data-testid='main-title']");
});
