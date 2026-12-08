import type {
  AnnotationColorOption,
  AnnotationTransformHandle,
  SelectionTool,
  SpecBoxSide,
  ToolCycleDirection,
} from "./types.js";
import { createSvgCursor } from "./utils/create-svg-cursor.js";
import {
  NAVIGATION_ICON_PATHS,
  PAN_TOOL_ALT_ICON_PATHS,
  PAN_TOOL_ICON_PATHS,
  PHOTO_CAMERA_ICON_PATHS,
  ROTATE_RIGHT_ICON_PATHS,
  STYLUS_ICON_PATHS,
  TITLE_ICON_PATHS,
} from "./material-icon-paths.js";
import { overlayColor } from "./utils/overlay-color.js";

export const VERSION = process.env.VERSION as string;

export const PANEL_BACKGROUND = "var(--rg-panel-bg)";
export const PANEL_SHADOW = "var(--rg-shadow)";

export const VIEWPORT_MARGIN_PX = 8;
export const OFFSCREEN_POSITION = -1000;

export const SELECTION_LERP_FACTOR = 0.95;

export const FEEDBACK_DURATION_MS = 1500;
export const FADE_DURATION_MS = 125;
export const FADE_COMPLETE_BUFFER_MS = 125;
export const KEYDOWN_SPAM_TIMEOUT_MS = 200;
export const BLUR_DEACTIVATION_THRESHOLD_MS = 500;
export const WINDOW_REFOCUS_GRACE_PERIOD_MS = 200;
export const INPUT_FOCUS_ACTIVATION_DELAY_MS = 400;
export const INPUT_TEXT_SELECTION_ACTIVATION_DELAY_MS = 600;
export const DEFAULT_KEY_HOLD_DURATION_MS = 100;
export const DEFAULT_MAX_CONTEXT_LINES = 3;
export const MAX_TRACE_CONTEXT_LINES = 20;
// Path segments marking app-owned reusable UI directories (shadcn's
// components/ui, a monorepo packages/ui, headless primitives). A bare `/ui/`
// is deliberately excluded: Next's App Router convention places feature code
// under `app/ui/`, so matching any `ui` segment would demote real features.
// See is-shared-ui-source-path for how these are treated.
export const SHARED_UI_SOURCE_PATH_SEGMENTS: readonly string[] = [
  "/components/ui/",
  "/packages/ui/",
  "/design-system/",
  "/design-systems/",
  "/primitives/",
];
export const SYMBOLICATION_TIMEOUT_MS = 5000;
// Upper bound on a single queued source-resolution fetch (bundle, source map,
// and symbolication together). Sits above SYMBOLICATION_TIMEOUT_MS so the
// symbolication POST degrades on its own first; this only fires when bippy's
// un-cancelable bundle fetch is stuck behind a saturated connection pool, and
// exists to free the queue slot rather than to bound normal latency.
export const SOURCE_FETCH_TIMEOUT_MS = 8000;
export const FIBER_CONTEXT_REVISION_MAX_ATTEMPTS = 2;
// Cap on react-grab's own concurrent source-resolution fetches.
//
// Resolving a grabbed element's source location fetches its JS bundle and source
// map (through bippy) and, on Next.js, POSTs to the dev symbolication endpoint.
// In development these run over HTTP/1.1, where Chrome keeps at most ~6 open
// connections per origin. A real app's data fetches routinely hold all 6 (a
// dashboard waiting on several slow API calls), so a react-grab fetch waits in
// the browser's connection queue behind them. That wait is what surfaces as the
// "Grabbing…" state never resolving.
//
// We cannot speed up the app's requests, so we avoid adding to the pressure
// instead: capping our own in-flight fetches below the pool size leaves
// connections for the page and bounds the fan-out when a drag-select hovers
// dozens of elements in a row. Without the cap each hovered element starts its
// own fetch at once, and react-grab becomes part of the saturation it is
// waiting on.
//
// This is deliberately NOT the `keepalive` request limit. `keepalive` (the
// modern navigator.sendBeacon) keeps a request alive across a page navigation,
// but the Fetch spec caps its body at 64 KB and allows only ~15 inflight
// keepalive requests for the whole page; source bundles are larger than 64 KB
// and a grab never navigates away, so keepalive does not apply here. The limit
// we work around is the ordinary per-origin connection pool, which constrains
// every fetch whether or not it sets keepalive.
export const MAX_CONCURRENT_SOURCE_FETCHES = 3;
export const MIN_HOLD_FOR_ACTIVATION_AFTER_COPY_MS = 200;
export const FINDER_TIMEOUT_MS = 200;
export const MAX_SELECTOR_COMBINATIONS = 10_000;
export const SELECTOR_ATTR_VALUE_MAX_LENGTH_CHARS = 120;
export const BROAD_SELECTOR_TARGET_DESCENDANT_RATIO = 0.5;

export const DRAG_THRESHOLD_PX = 2;

export const ELEMENT_DETECTION_THROTTLE_MS = 32;
export const PENDING_DETECTION_STALENESS_MS = 200;
export const COMPONENT_NAME_DEBOUNCE_MS = 100;
export const DRAG_PREVIEW_DEBOUNCE_MS = 32;
export const DRAG_PREVIEW_MAX_WAIT_MS = 100;
export const DRAG_PREVIEW_FRAME_BUDGET_MS = 16;
export const BOUNDS_CACHE_TTL_MS = 16;
export const THREE_PREVIEW_ARRAY_MAX_LENGTH = 4;
export const THREE_SELECTION_FALLBACK_BOUNDS_PX = 16;
export const THREE_DRAG_SELECTION_MAX_INDIVIDUAL_INSTANCES = 512;
export const IFRAME_LAYOUT_METRICS_CACHE_TTL_MS = 16;
export const VISUAL_VIEWPORT_CACHE_TTL_MS = 16;
export const BORDER_RADIUS_CACHE_TTL_MS = 200;
export const BORDER_RADIUS_SCALE_PRECISION_DECIMAL_PLACES = 3;
export const BOUNDS_RECALC_INTERVAL_MS = 100;
export const ELEMENT_RELINK_GRACE_ATTEMPTS = 1;

export const AUTO_SCROLL_EDGE_THRESHOLD_PX = 25;
export const AUTO_SCROLL_SPEED_PX = 10;

export const Z_INDEX_OVERLAY = 2147483647;
export const Z_INDEX_OVERLAY_CANVAS = 2147483645;
// Below react-grab's own overlays so the toolbar stays clickable, above page
// content so the shield absorbs the page's hover, focus, and click. Page content
// stacked inside react-grab's own range (2147483645 and up) paints over the
// shield and keeps receiving hover; staying below the overlays is the tradeoff
// that keeps the toolbar usable.
export const Z_INDEX_HIT_TEST_SHIELD = 2147483644;
// Subtracting N overlapping frame holes can partition the viewport into O(N^2)
// rectangles, so past this count the shield falls back to one hole spanning
// every frame rather than creating unbounded panels on each scroll frame.
export const HIT_TEST_SHIELD_MAX_PANELS = 12;
// deltaMode line/page wheel events (Firefox, some mice) carry notch counts
// instead of pixels; a line is worth roughly one line box.
export const WHEEL_LINE_DELTA_PX = 16;
// Subpixel scroll positions never reach the exact scrollable extent, so scroll
// room is measured with a tolerance before declaring an axis exhausted.
export const SCROLL_ROOM_EPSILON_PX = 1;
export const DOCUMENT_NODE_TYPE = 9;

export const DRAG_LERP_FACTOR = 0.7;
export const BASELINE_FRAME_DURATION_MS = 1000 / 60;
export const MIN_FRAME_DELTA_MS = 1;
export const LERP_CONVERGENCE_THRESHOLD_PX = 0.5;
export const OPACITY_CONVERGENCE_THRESHOLD = 0.01;
export const MIN_DEVICE_PIXEL_RATIO = 2;

export const OVERLAY_BORDER_COLOR_DRAG = overlayColor(0.4);
export const OVERLAY_FILL_COLOR_DRAG = overlayColor(0.05);
export const OVERLAY_BORDER_COLOR_DEFAULT = overlayColor(0.5);
export const OVERLAY_FILL_COLOR_DEFAULT = overlayColor(0.08);
export const FROZEN_GLOW_COLOR = overlayColor(0.15);
export const FROZEN_GLOW_EDGE_PX = 50;

export const ARROW_HEIGHT_PX = 8;
export const ARROW_MIN_SIZE_PX = 4;
export const ARROW_MAX_LABEL_WIDTH_RATIO = 0.2;
export const ARROW_TIP_RADIUS_PX = 1;
export const ARROW_CENTER_PERCENT = 50;
export const ARROW_LABEL_MARGIN_PX = 16;
// The arrow base and the panel edge touch at the same fractional CSS
// coordinate. Without overlap, that shared edge anti-aliases as a hairline
// seam at certain zoom levels and devicePixelRatios. Overlapping by 1px
// hides the seam without shifting the visual tip noticeably (both fills
// are var(--rg-panel-bg) so the overlap is invisible).
export const ARROW_PANEL_OVERLAP_PX = 1;
export const LABEL_GAP_PX = 4;
export const PREVIEW_TEXT_MAX_LENGTH = 100;
export const PREVIEW_ATTR_VALUE_MAX_LENGTH = 15;
export const PREVIEW_IDENTIFYING_ATTR_VALUE_MAX_LENGTH_CHARS = 120;
export const PREVIEW_ATTRIBUTE_MAX_COUNT = 8;
export const LIST_ITEM_KEY_MAX_LENGTH_CHARS = 120;
export const PREVIEW_PRIORITY_ATTRS: readonly string[] = [
  "id",
  "class",
  "aria-label",
  "data-testid",
  "role",
  "name",
  "title",
];

export const PREVIEW_IDENTIFYING_ATTRS = new Set([
  "id",
  "data-testid",
  "aria-label",
  "href",
  "src",
  "alt",
  "type",
  "name",
  "placeholder",
  "role",
  "for",
  "action",
  "method",
  "title",
  "disabled",
  "checked",
  "readonly",
  "required",
  "selected",
  "open",
]);

export const PREVIEW_DESCENDANT_TEXT_TAGS = new Set([
  "a",
  "button",
  "code",
  "label",
  "option",
  "pre",
  "summary",
  "text",
]);
export const PREVIEW_SKIPPED_TEXT_TAGS = new Set(["script", "style", "template", "noscript"]);

export const MODIFIER_KEYS: readonly string[] = ["Meta", "Control", "Shift", "Alt"];

export const ARROW_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

export const FROZEN_ELEMENT_ATTRIBUTE = "data-react-grab-frozen";
export const SAME_ORIGIN_FRAME_ATTRIBUTE = "data-react-grab-same-origin-frame";
export const HIT_TEST_SHIELD_ATTRIBUTE = "data-react-grab-hit-test-shield";

// Pausing animations individually via WAAPI avoids the full-document style
// recalc that a universal `*` selector forces — profiled at ~62ms on a real
// (CSS-heavy) app even with a single animation on the page. But each WAAPI
// pause/finish has a per-animation cost, so above this many running animations
// one batched `*`-selector recalc wins. Real apps sit far below this; the
// threshold only guards pathological animation-heavy pages.
export const WAAPI_GLOBAL_FREEZE_MAX_ANIMATIONS = 200;
export const ANIMATION_FRAME_LOOP_MIN_SELF_SCHEDULES = 4;

// Theme-detection thresholds (see detect-app-theme.ts). A background below
// this relative luminance reads as a dark theme.
export const LUMINANCE_DARK_THRESHOLD = 0.18;
// Text this light sits well above any light theme's (dark) body text, so it only
// appears when the app paints onto a dark surface - revealing a dark theme.
export const LIGHT_TEXT_LUMINANCE_THRESHOLD = 0.6;
// Faint text composites toward the backdrop, making its own color an unreliable
// theme signal, so the foreground heuristic ignores anything more translucent.
export const OPAQUE_TEXT_MIN_ALPHA = 0.5;

// Marks the overlay's comment input; queried by the demo driver and prompt-mode checks in core.
export const REACT_GRAB_INPUT_ATTRIBUTE = "data-react-grab-input";
export const PILL_PROMPT_ATTRIBUTE = "data-react-grab-pill-prompt";

export const USER_IGNORE_ATTRIBUTE = "data-react-grab-ignore";

export const VIEWPORT_COVERAGE_THRESHOLD = 0.9;
export const OVERLAY_Z_INDEX_THRESHOLD = 1000;
export const DEV_TOOLS_OVERLAY_Z_INDEX_THRESHOLD = 2147483600;

export const TOOLBAR_SNAP_MARGIN_PX = 16;
export const TOOLBAR_FADE_IN_DELAY_MS = 500;
export const TOOLBAR_SNAP_ANIMATION_DURATION_MS = 300;
export const TOOLBAR_DRAG_THRESHOLD_PX = 5;
export const TOOLBAR_VELOCITY_MULTIPLIER_MS = 150;
export const TOOLBAR_COLLAPSED_SHORT_PX = 16;
export const TOOLBAR_COLLAPSED_LONG_PX = 30;
// Must cover the longest expand path: size is 220ms, opacity is 80ms delay
// + 180ms fade = 260ms. If this fires before the opacity tail, shouldDim()
// can flip true mid-fade-in and start a dim transition on the outer
// container while the inner content is still materializing.
export const TOOLBAR_COLLAPSE_ANIMATION_DURATION_MS = 260;
// Match the `duration-220` and `duration-140` classes on the toolbar's
// annotation actions group.
export const TOOLBAR_ANNOTATION_ACTIONS_REVEAL_DURATION_MS = 220;
export const TOOLBAR_ANNOTATION_ACTIONS_HIDE_DURATION_MS = 140;
export const TOOLBAR_DEFAULT_WIDTH_PX = 38;
export const TOOLBAR_DEFAULT_HEIGHT_PX = 28;
export const TOOLBAR_DEFAULT_POSITION_RATIO = 0.5;
export const TOOLBAR_MENU_MIN_ACTION_COUNT = 2;
export const DEFAULT_ACTION_ID = "copy";
export const COMMENT_ACTION_ID = "comment";
export const OPEN_ACTION_ID = "open";
export const LEGACY_STYLE_ACTION_ID = "edit";

export const TOOLTIP_DELAY_MS = 400;
export const TOOLTIP_GRACE_PERIOD_MS = 800;

export const MENU_PANEL_CORNER_RADIUS_PX = 14;
export const MENU_HIGHLIGHT_CORNER_SHAPE = "superellipse(1.25)";

// The select icon is a paper-airplane shape whose tip points toward the
// top-right corner of its viewBox, ~45° above the +x axis. Subtracting this
// from the mouse-relative angle yields the rotation needed to aim the tip at
// the cursor.
export const SELECT_ICON_NATURAL_POINT_ANGLE_DEG = -90;
export const SELECT_ICON_ROTATION_TRANSITION_MS = 180;
export const SELECT_ICON_POINT_MIN_DISTANCE_PX = 4;

export const DRAG_SELECTION_COVERAGE_THRESHOLD = 0.75;
export const DRAG_SELECTION_SAMPLE_SPACING_PX = 32;
export const DRAG_SELECTION_MIN_SAMPLES_PER_AXIS = 3;
export const DRAG_SELECTION_MAX_SAMPLES_PER_AXIS = 20;
export const DRAG_SELECTION_MAX_TOTAL_SAMPLE_POINTS = 100;
export const DRAG_SELECTION_EDGE_INSET_PX = 1;
export const DRAG_SELECTION_SAMPLE_COORDINATE_VALUES = 2;
export const DRAG_SELECTION_MAX_NEIGHBOR_SCAN_ELEMENTS = 64;
export const DRAG_SELECTION_MAX_LOCAL_COLLECTION_ELEMENTS = 32;
export const DRAG_SELECTION_MAX_TEXT_FLOW_NODES = 64;
export const DRAG_SELECTION_MAX_TEXT_NODES = 32;
export const DRAG_SELECTION_MAX_TEXT_RECTS = 64;
export const MIN_HIT_TEST_VIEWPORT_DIMENSION_PX = 1;

export const MAX_ARROW_NAVIGATION_HISTORY = 50;
export const MIN_HORIZONTAL_NAV_SIZE_PX = 16;

export const MAX_HIERARCHY_ANCESTORS = 6;
export const MAX_HIERARCHY_SIBLINGS = 8;
export const MAX_HIERARCHY_CHILDREN = 6;
export const MAX_HIERARCHY_SCAN_STEPS = 100;
export const HIERARCHY_INDENT_PX = 12;

export const ELEMENT_POSITION_CACHE_DISTANCE_THRESHOLD_PX = 2;
export const ELEMENT_POSITION_THROTTLE_MS = 16;
export const VISIBILITY_CACHE_TTL_MS = 50;

export const ZOOM_DETECTION_THRESHOLD = 0.01;

export const MOUNT_ROOT_RECHECK_DELAY_MS = 1000;

// Must match the CSS exit transition on dropdown components or the DOM
// unmounts mid-animation.
export const DROPDOWN_ANIMATION_DURATION_MS = 120;
export const DROPDOWN_VIEWPORT_PADDING_PX = 8;
export const DROPDOWN_ANCHOR_GAP_PX = 8;
export const TOOLBAR_MENU_MIN_WIDTH_PX = 100;
export const HIERARCHY_MENU_MIN_WIDTH_PX = 160;
export const DROPDOWN_OFFSCREEN_POSITION = { left: -9999, top: -9999 };

export const DROPDOWN_EDGE_TRANSFORM_ORIGIN = {
  left: "left center",
  right: "right center",
  top: "center top",
  bottom: "center bottom",
};

export const NEXTJS_REVALIDATION_DELAY_MS = 1000;

export const TEXTAREA_MAX_HEIGHT_PX = 95;

export const IME_COMPOSING_KEY_CODE = 229;
export const SELECTION_LABEL_OFFSCREEN_PX = -9999;
export const SHIFT_SELECTION_LABEL_MIN_ANCHOR_RATIO = 0;
export const SHIFT_SELECTION_LABEL_MAX_ANCHOR_RATIO = 1;
export const SHIFT_SELECTION_LABEL_FALLBACK_ANCHOR_RATIO = 0;

// Demo driver (react-grab/demo). The pointer artwork is 19×26 with its tip near
// the top-left, so the cursor element is offset by these so the tip — not the
// bounding box — lands on the animation target.
export const DEMO_CURSOR_FADE_MS = 300;
export const DEMO_CLICK_PULSE_MS = 220;
export const DEMO_CLICK_PULSE_MIN_SCALE = 0.8;
export const DEMO_TYPE_CHAR_MS = 55;

export const RELEVANT_CSS_PROPERTIES = new Set([
  "display",
  "position",
  "top",
  "right",
  "bottom",
  "left",
  "z-index",
  "overflow",
  "overflow-x",
  "overflow-y",
  "width",
  "height",
  "min-width",
  "min-height",
  "max-width",
  "max-height",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "flex-direction",
  "flex-wrap",
  "justify-content",
  "align-items",
  "align-self",
  "align-content",
  "flex-grow",
  "flex-shrink",
  "flex-basis",
  "order",
  "gap",
  "row-gap",
  "column-gap",
  "grid-template-columns",
  "grid-template-rows",
  "grid-template-areas",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "letter-spacing",
  "text-align",
  "text-decoration-line",
  "text-decoration-style",
  "text-transform",
  "text-overflow",
  "text-shadow",
  "white-space",
  "word-break",
  "overflow-wrap",
  "vertical-align",
  "color",
  "background-color",
  "background-image",
  "background-position",
  "background-size",
  "background-repeat",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "border-top-style",
  "border-right-style",
  "border-bottom-style",
  "border-left-style",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-left-radius",
  "border-bottom-right-radius",
  "box-shadow",
  "opacity",
  "transform",
  "filter",
  "backdrop-filter",
  "object-fit",
  "object-position",
]);

export const INSPECT_SETTINGS_STORAGE_KEY = "react-grab-inspect-settings";
export const ANNOTATION_INPUT_ATTRIBUTE = "data-react-grab-annotation-input";
// VPK's accent (vpk-html iso/accent.mjs, ADS orange) with the dark ink VPK
// sets on it: selection, grab/copy and spacing marks all share it.
export const INSPECT_ACCENT_COLOR = "#fca700";
export const INSPECT_ACCENT_CONTRAST_COLOR = "#292a2e";
export const ANNOTATION_RED_COLOR = "#f24822";

export const ANNOTATION_COLOR_OPTIONS: AnnotationColorOption[] = [
  { label: "Red", value: ANNOTATION_RED_COLOR },
  { label: "Orange", value: "#fb923c" },
  { label: "Yellow", value: "#facc15" },
  { label: "Green", value: "#22c55e" },
  { label: "Black", value: "#111827", hasInnerRing: true },
];

export const ANNOTATION_RECTANGLE_POINT_COUNT = 4;
export const ANNOTATION_STROKE_WIDTH_PX = 3;
export const ANNOTATION_MIN_STROKE_LENGTH_PX = 4;
export const ANNOTATION_MIN_SAMPLE_DISTANCE_PX = 1;
// A Shift-drawn line this close to horizontal or vertical is made exactly so,
// which is what an underline or a divider drawn by hand is aiming for.
export const ANNOTATION_STRAIGHT_LINE_AXIS_SNAP_DEG = 4;
export const ANNOTATION_TEXT_FONT_SIZE_PX = 14;
export const ANNOTATION_TEXT_LINE_HEIGHT_PX = 20;
export const ANNOTATION_TEXT_FONT_WEIGHT = 600;
// Matches --font-sans in styles.css, for drawing notes onto a canvas where the
// overlay's CSS variables do not reach.
export const ANNOTATION_TEXT_FONT_FAMILY = '"Geist", ui-sans-serif, system-ui, sans-serif';
// Three stacked glows in the contrast colour keep a note legible on any page.
export const ANNOTATION_TEXT_HALO_BLURS_PX: readonly number[] = [2, 2, 1];
export const ANNOTATION_TEXT_CANVAS_FONT = `${ANNOTATION_TEXT_FONT_WEIGHT} ${ANNOTATION_TEXT_FONT_SIZE_PX}px ${ANNOTATION_TEXT_FONT_FAMILY}`;

// Below this a gap is sub-pixel layout rounding rather than spacing.
export const REDLINE_MIN_DISTANCE_PX = 0.5;
export const REDLINE_TICK_LENGTH_PX = 7;
export const REDLINE_LABEL_HEIGHT_PX = 16;
export const REDLINE_LABEL_GAP_PX = 4;
export const REDLINE_COMPACT_ELEMENT_MAX_PX = 48;
// Neighbours are measured on every hover; a list with thousands of rows only
// needs the ones around the hovered row to find the nearest on each side.
export const REDLINE_SIBLING_SEARCH_RADIUS = 60;

export const SPECS_PANEL_WIDTH_PX = 272;
export const SPECS_RATIO_CHANGE_THRESHOLD_PX = 0.5;
export const SPECS_CONTROL_ICON_SIZE_PX = 12;
export const SPECS_PIN_ICON_SIZE_PX = 16;
export const SPECS_RATIO_CONTROL_OFFSET_PX = 80;
export const SPECS_RATIO_CONTROL_SPACE_PX = 36;
export const SPECS_RATIO_CONTROL_HIT_PADDING_PX = 2;
export const SPECS_RATIO_CONNECTOR_WIDTH_PX = 18;
export const SPECS_RATIO_CONNECTOR_GAP_PX = 4;
export const SPECS_HEADER_HEIGHT_PX = 44;
export const SPECS_SECTION_TITLE_HEIGHT_PX = 26;
export const SPECS_ROW_HEIGHT_PX = 20;
export const SPECS_FOOTER_HEIGHT_PX = 27;
export const SPECS_PANEL_MARGIN_PX = 12;
export const SPECS_PANEL_CURSOR_GAP_PX = 12;
export const SPECS_PANEL_FALLBACK_HEIGHT_PX = 420;
export const SPECS_VALUE_MAX_LENGTH = 44;
export const SPECS_INPUT_ATTRIBUTE = "data-react-grab-specs-input";
export const SPECS_VALUE_MENU_WIDTH_PX = 260;
export const SPECS_VALUE_MENU_MAX_HEIGHT_PX = 280;
export const SPECS_VALUE_MENU_GAP_PX = 4;
export const CHANGES_MENU_WIDTH_PX = 320;
export const CHANGES_MENU_MAX_HEIGHT_PX = 360;
export const ANNOTATION_ID_ATTRIBUTE = "data-react-grab-annotation-id";
export const ANNOTATION_HIT_WIDTH_PX = 14;
export const ANNOTATION_SELECTION_PADDING_PX = 6;
export const ANNOTATION_MARQUEE_MIN_DRAG_PX = 3;
export const ANNOTATION_TEXT_DOUBLE_CLICK_MS = 500;
export const ANNOTATION_RESIZE_HANDLE_ATTRIBUTE = "data-react-grab-annotation-resize-handle";
export const ANNOTATION_ROTATE_HANDLE_ATTRIBUTE = "data-react-grab-annotation-rotate-handle";
export const ANNOTATION_TRANSFORM_HANDLES: readonly AnnotationTransformHandle[] = [
  { name: "top-left", directionX: -1, directionY: -1 },
  { name: "top", directionX: 0, directionY: -1 },
  { name: "top-right", directionX: 1, directionY: -1 },
  { name: "right", directionX: 1, directionY: 0 },
  { name: "bottom-right", directionX: 1, directionY: 1 },
  { name: "bottom", directionX: 0, directionY: 1 },
  { name: "bottom-left", directionX: -1, directionY: 1 },
  { name: "left", directionX: -1, directionY: 0 },
];
export const ANNOTATION_HANDLE_SIZE_PX = 8;
export const ANNOTATION_ITEM_OUTLINE_PADDING_PX = 3;
export const ANNOTATION_HANDLE_HIT_SIZE_PX = 14;
export const ANNOTATION_ROTATE_ZONE_SIZE_PX = 16;
export const ANNOTATION_TRANSFORM_MIN_SIZE_PX = 8;
// A straight line has no height to scale, so that axis is left alone rather
// than divided by zero.
export const ANNOTATION_TRANSFORM_MIN_AXIS_EXTENT_PX = 1;
// A turn this close to a quarter turn counts as one: a group can then scale
// the item along its own axes exactly instead of evenly.
export const ANNOTATION_RIGHT_ANGLE_EPSILON_RAD = 0.001;
export const ANNOTATION_TRANSFORM_IDENTITY_EPSILON = 0.0001;
export const ANNOTATION_ROTATE_SNAP_DEG = 15;
export const ANNOTATION_TRANSFORM_LABEL_OFFSET_PX = 14;
export const ANNOTATION_CURSOR_DIRECTION_STEP_DEG = 45;
// Indexed by direction in 45° steps from pointing right, modulo a half turn.
export const ANNOTATION_RESIZE_CURSORS: readonly string[] = [
  "ew-resize",
  "nwse-resize",
  "ns-resize",
  "nesw-resize",
];
export const EDIT_HISTORY_MAX_ENTRIES = 100;
export const MOVE_TOOL_KEY = "v";
export const STYLE_PALETTE_SHORTCUT = "1";
export const STYLE_ACTION_SIZE_PX = 28;
export const STYLE_ACTION_GAP_PX = 6;
export const SPACING_TOOL_KEY = "2";
export const AUTO_SCREENSHOT_TOOL_KEY = "3";
export const PAUSE_HOLD_KEY_CODE = "Space";
export const PAUSE_HOLD_KEY_LABEL = "Space";
export const PAUSED_ANNOUNCEMENT = "vpk-grab paused";
export const RESUMED_ANNOUNCEMENT = "vpk-grab resumed";
export const TOOLBAR_DIMMED_OPACITY = 0.55;
export const TOOLBAR_DIMMED_SCALE = 0.97;
export const PAUSED_PAGE_LAYER_OPACITY = 0.55;
export const PAUSE_TRANSITION_DURATION_MS = 180;
export const PAUSE_TRANSITION_EASING = "cubic-bezier(0.32, 0.72, 0, 1)";
export const PAUSED_LAYER_TRANSITION = `opacity ${PAUSE_TRANSITION_DURATION_MS}ms ${PAUSE_TRANSITION_EASING}`;
export const PAUSED_CROSSFADE_DURATION_MS = 140;
export const PAUSED_CROSSFADE_EASING = "cubic-bezier(0, 0, 0.2, 1)";
export const PAUSED_MORPH_DURATION_MS = 280;
export const PAUSED_MORPH_EASING = "cubic-bezier(0.32, 0.72, 0, 1)";
export const PAUSED_CONTENT_ENTER_DELAY_MS = 90;
export const SELECTION_TOOL_CYCLE: readonly SelectionTool[] = ["grab", "pen", "rectangle", "text"];
export const TOOL_CYCLE_DIRECTION_BY_KEY: ReadonlyMap<string, ToolCycleDirection> = new Map([
  ["ArrowRight", "forward"],
  ["ArrowDown", "forward"],
  ["ArrowLeft", "backward"],
  ["ArrowUp", "backward"],
]);
export const TOOL_CYCLE_MODIFIER_LABEL_MAC = "⌘";
export const TOOL_CYCLE_MODIFIER_LABEL = "Ctrl+";
export const CLEAR_ANNOTATIONS_KEYS: ReadonlySet<string> = new Set(["Backspace", "Delete"]);
export const CLEAR_ANNOTATIONS_SHORTCUT_LABEL_MAC = "⌘⌫";
export const CLEAR_ANNOTATIONS_SHORTCUT_LABEL = "Ctrl+Backspace";
export const PILL_SWAP_COPY_SHORTCUT_LABEL_MAC = "⌘↵";
export const PILL_SWAP_COPY_SHORTCUT_LABEL = "Ctrl+Enter";
export const TOOL_CYCLE_HORIZONTAL_ARROW_LABELS: Readonly<Record<ToolCycleDirection, string>> = {
  forward: "→",
  backward: "←",
};
export const TOOL_CYCLE_VERTICAL_ARROW_LABELS: Readonly<Record<ToolCycleDirection, string>> = {
  forward: "↓",
  backward: "↑",
};
// Leaned a quarter-turn left of upright so the arrow reads as a pointer; its
// tip then lands at (8, 8) on the cursor's 24px grid.
export const GRAB_CURSOR_HOTSPOT_PX = { x: 8, y: 8 };
export const GRAB_CURSOR_ROTATION_DEG = -45;
export const GRAB_TOOL_CURSOR = createSvgCursor(
  NAVIGATION_ICON_PATHS.filled,
  GRAB_CURSOR_HOTSPOT_PX,
  "pointer",
  GRAB_CURSOR_ROTATION_DEG,
);
export const PEN_TOOL_CURSOR = createSvgCursor(
  STYLUS_ICON_PATHS.filled,
  { x: 4, y: 20 },
  "crosshair",
);
export const TEXT_TOOL_CURSOR = createSvgCursor(TITLE_ICON_PATHS.filled, { x: 12, y: 12 }, "text");
export const MOVE_TOOL_CURSOR = createSvgCursor(
  PAN_TOOL_ICON_PATHS.filled,
  { x: 12, y: 12 },
  "grab",
);
export const MOVE_TOOL_PRESSED_CURSOR = createSvgCursor(
  PAN_TOOL_ALT_ICON_PATHS.filled,
  { x: 12, y: 12 },
  "grabbing",
);
const ROTATE_CURSOR_DIRECTION_COUNT = 8;
// Indexed by the corner's direction in 45° steps clockwise from top-right.
export const ANNOTATION_ROTATE_CURSORS: readonly string[] = Array.from(
  { length: ROTATE_CURSOR_DIRECTION_COUNT },
  (_, directionIndex) =>
    createSvgCursor(
      ROTATE_RIGHT_ICON_PATHS.filled,
      { x: 12, y: 12 },
      "crosshair",
      directionIndex * ANNOTATION_CURSOR_DIRECTION_STEP_DEG,
    ),
);
// The hotspot sits on the top-left corner of the camera body (not the
// viewfinder bump above it), which is where the capture rectangle starts.
export const SCREENSHOT_TOOL_CURSOR = createSvgCursor(
  PHOTO_CAMERA_ICON_PATHS.filled,
  { x: 3, y: 6 },
  "crosshair",
);
// People often let go of Shift a moment before the mouse button, so a Shift
// released this recently still counts as held when the drag ends.
export const SCREENSHOT_SHIFT_RELEASE_GRACE_MS = 120;
export const SCREENSHOT_MIN_SIZE_PX = 8;
export const SCREENSHOT_SELECTION_PADDING_PX = 8;
export const PROMPT_COPIED_STATUS_TEXT = "Copied prompt";
export const IMAGE_ONLY_COPIED_STATUS_TEXT = "Copied image";
export const IMAGE_ONLY_SAVED_STATUS_TEXT = "Saved image";
export const COMBINED_IMAGE_COPIED_STATUS_TEXT = "Copied prompt & image";
export const COMBINED_IMAGE_SAVED_STATUS_TEXT = "Copied prompt, saved image";
// How long "Copied prompt" shows before the pill offers a fresh field.
export const PROMPT_COPIED_FEEDBACK_MS = 1500;
export const AGENT_MENU_WIDTH_PX = 240;
export const AGENT_MENU_MAX_HEIGHT_PX = 280;
export const AGENT_DIRECTORY_URL = "http://127.0.0.1:47831/sessions";
export const AGENT_SESSION_STORAGE_KEY = "vpk-grab.agent-session.v2";
export const AGENT_DIRECTORY_POLL_MS = 2_000;
export const AGENT_REQUEST_TIMEOUT_MS = 15_000;
export const AGENT_GRAB_ID_BYTES = 16;
export const AGENT_GRAB_DEFAULT_PROMPT = "Browser grab";
export const AGENT_DESTINATION_ICON_SIZE_PX = 16;
export const CLIPBOARD_DESTINATION_LABEL = "Clipboard";

export const SCREENSHOT_MAX_EDGE_PX = 2000;
export const SCREENSHOT_THUMBNAIL_SIZE_PX = 20;
export const COMPLETION_MAX_WIDTH_PX = 280;
export const COMPLETION_WITH_THUMBNAIL_MAX_WIDTH_PX = 344;
export const PROMPT_EDGE_FADE_PX = 12;
export const PILL_PROMPT_MIN_WIDTH_PX = 48;
export const PILL_PROMPT_PLACEHOLDER = "Optional context";
export const SCREENSHOT_SIZE_READOUT_OFFSET_PX = 6;
export const SCREENSHOT_FILE_NAME_PREFIX = "vpk-grab";
export const SCREENSHOT_FALLBACK_BACKGROUND_COLOR = "#ffffff";
export const ANNOTATION_MARQUEE_FILL_OPACITY = 0.08;

export const SPECS_BOX_COMPONENT_INDEXES_BY_COUNT: Record<number, number[]> = {
  1: [0, 0, 0, 0],
  2: [0, 1, 0, 1],
  3: [0, 1, 2, 1],
  4: [0, 1, 2, 3],
};
export const SPECS_RADIUS_MAX_AXES = 2;
export const SPECS_LOGICAL_SIDE_SUFFIXES = ["start", "end"];

export const SPECS_BOX_SIDES: Record<string, SpecBoxSide[]> = {
  padding: [
    { property: "padding-top", label: "Top" },
    { property: "padding-right", label: "Right" },
    { property: "padding-bottom", label: "Bottom" },
    { property: "padding-left", label: "Left" },
  ],
  margin: [
    { property: "margin-top", label: "Top" },
    { property: "margin-right", label: "Right" },
    { property: "margin-bottom", label: "Bottom" },
    { property: "margin-left", label: "Left" },
  ],
  "border-width": [
    { property: "border-top-width", label: "Top" },
    { property: "border-right-width", label: "Right" },
    { property: "border-bottom-width", label: "Bottom" },
    { property: "border-left-width", label: "Left" },
  ],
  "border-radius": [
    { property: "border-top-left-radius", label: "Top left" },
    { property: "border-top-right-radius", label: "Top right" },
    { property: "border-bottom-right-radius", label: "Bottom right" },
    { property: "border-bottom-left-radius", label: "Bottom left" },
  ],
};

export const COMPLETION_COPY_FEEDBACK_HOLD_MS = 1_000;
export const COMPLETION_COPY_FEEDBACK_TRANSITION_MS = 280;
export const TEXT_COPY_FEEDBACK_KEY = "text-copy";
export const COMPLETION_DISMISS_ICON_SIZE_PX = 14;
export const COMPLETION_DISMISS_TOOLTIP_SHORTCUT = "Esc";
export const COMPLETION_STATUS_ROW_HEIGHT_PX = 28;
export const COMPLETION_TOOLTIP_CLEARANCE_PX = 30;
export const DISCLOSURE_CHEVRON_SIZE_PX = 18;
export const TOOLBAR_ACTION_ICON_SIZE_PX = 14;

export const CLIPBOARD_WRITE_PERMISSION_NAME = "clipboard-write" as PermissionName;
export const WEB_CUSTOM_FORMAT_SIZE_LIMIT_BYTES = 1024 ** 3;
export const REACT_GRAB_MIME_TYPE = "application/x-react-grab";
export const WEB_REACT_GRAB_MIME_TYPE = `web ${REACT_GRAB_MIME_TYPE}`;
