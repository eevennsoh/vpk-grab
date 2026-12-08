import {
  createEffect,
  createMemo,
  createSignal,
  Index,
  on,
  onCleanup,
  Show,
  untrack,
  type Component,
} from "solid-js";
import {
  DROPDOWN_ANCHOR_GAP_PX,
  DROPDOWN_VIEWPORT_PADDING_PX,
  SPECS_PANEL_FALLBACK_HEIGHT_PX,
  SPECS_CONTROL_ICON_SIZE_PX,
  SPECS_PIN_ICON_SIZE_PX,
  SPECS_HEADER_HEIGHT_PX,
  SPECS_RATIO_CONNECTOR_GAP_PX,
  SPECS_RATIO_CONNECTOR_WIDTH_PX,
  SPECS_RATIO_CONTROL_HIT_PADDING_PX,
  SPECS_RATIO_CONTROL_OFFSET_PX,
  SPECS_RATIO_CONTROL_SPACE_PX,
  SPECS_SECTION_TITLE_HEIGHT_PX,
  SPECS_ROW_HEIGHT_PX,
  SPECS_FOOTER_HEIGHT_PX,
  SPECS_PANEL_CURSOR_GAP_PX,
  SPECS_PANEL_MARGIN_PX,
  SPECS_PANEL_WIDTH_PX,
  Z_INDEX_OVERLAY,
} from "../../constants.js";
import type {
  ElementSpecRow,
  ElementSpecs,
  Position,
  Rect,
  SpecsPanelCorner,
  SpecValueOption,
  StyleChangeRunner,
} from "../../types.js";
import { clampToViewport } from "../../utils/clamp-to-viewport.js";
import { cn } from "../../utils/cn.js";
import { createElementBounds } from "../../utils/create-element-bounds.js";
import { getElementComputedStyle } from "../../utils/get-element-computed-style.js";
import { getRatioLockedDimension } from "../../utils/get-ratio-locked-dimension.js";
import { isDefiniteSpecDimension } from "../../utils/is-definite-spec-dimension.js";
import { getElementLayoutSize } from "../../utils/get-element-layout-size.js";
import { getElementSpecs } from "../../utils/get-element-specs.js";
import { getSpecsPanelCorner } from "../../utils/get-specs-panel-corner.js";
import { getToolCycleDirection } from "../../utils/get-tool-cycle-direction.js";
import { getVisualViewport } from "../../utils/get-visual-viewport.js";
import { nativeCancelAnimationFrame, nativeRequestAnimationFrame } from "../../utils/native-raf.js";
import { overlayBoundsToRect } from "../../utils/overlay-bounds-to-rect.js";
import {
  canOverrideStyles,
  resetElementStyleOverrides,
  resetStyleOverride,
  setStyleOverrideOff,
  setStyleOverrideValue,
} from "../../utils/style-override-store.js";
import { IconLink } from "../icons/icon-link.js";
import { IconPin } from "../icons/icon-pin.js";
import { Surface } from "../ui/surface.js";
import { SpecRow } from "./spec-row.js";
import { SpecValueMenu } from "./spec-value-menu.js";

interface SpecsPanelProps {
  id: string;
  element: Element | null;
  anchorBounds: Rect | null;
  selectionLabelBounds: Rect | null;
  toolbarElement?: HTMLDivElement;
  componentName?: string;
  measureTarget: Element | null;
  pointer: Position;
  viewportVersion: number;
  styleOverridesVersion: number;
  isPinned: boolean;
  pinnedCursor: Position | null;
  isPinLocked: boolean;
  isButtonPreview: boolean;
  onLeaveStylePreview: (relatedTarget: EventTarget | null) => void;
  onHoverChange: (isHovered: boolean) => void;
  onEngagedChange: (isEngaged: boolean) => void;
  onTogglePinLock: () => void;
  onStyleChange: StyleChangeRunner;
}

interface OpenValueMenu {
  property: string;
  anchorRect: DOMRect;
}

const estimateRowsHeight = (rows: ElementSpecRow[], expanded: ReadonlySet<string>): number =>
  rows.reduce(
    (totalHeight, row) =>
      totalHeight +
      SPECS_ROW_HEIGHT_PX +
      (expanded.has(row.property) ? estimateRowsHeight(row.children ?? [], expanded) : 0),
    0,
  );

const estimateSingleColumnHeight = (specs: ElementSpecs, expanded: ReadonlySet<string>): number =>
  SPECS_HEADER_HEIGHT_PX +
  SPECS_FOOTER_HEIGHT_PX +
  SPECS_SECTION_TITLE_HEIGHT_PX +
  estimateRowsHeight(specs.appliedRows, expanded);

const panelControlClass =
  "flex items-center justify-center size-5 m-0 p-0 border-0 rounded-[5px] cursor-pointer hover:bg-[var(--rg-surface-hover)]";

const [expandedProperties, setExpandedProperties] = createSignal(new Set<string>());

// A keyboard preview leaves the pointer free to inspect the page, including
// UI that only exists while hovered. A preview from the Style button can take
// the pointer so it stays open and can be scrolled. Holding Shift or clicking
// Style pins the palette to its element and makes the rows editable.
export const SpecsPanel: Component<SpecsPanelProps> = (props) => {
  let panelRef: HTMLDivElement | undefined;
  const ratioLock = createMemo(
    on(
      () => props.element,
      () => createSignal(false),
    ),
  );
  const isRatioLocked = () => ratioLock()[0]();
  const [panelHeight, setPanelHeight] = createSignal(SPECS_PANEL_FALLBACK_HEIGHT_PX);
  const [requestedValueMenu, setOpenValueMenu] = createSignal<OpenValueMenu | null>(null);
  const openValueMenu = () => (isEditable() ? requestedValueMenu() : null);
  const [hasFocusWithin, setHasFocusWithin] = createSignal(false);

  // Freeze the applied rows while the panel is pinned so an edit cannot move
  // the row under the pointer.
  let frozenElement: Element | null = null;
  const frozenAppliedProperties = createMemo<string[] | null>((previousProperties) => {
    const element = props.element;
    if (!props.isPinned || !element) {
      frozenElement = null;
      return null;
    }
    if (previousProperties && frozenElement === element) return previousProperties;
    frozenElement = element;
    return untrack(() => getElementSpecs(element)?.appliedRows.map((row) => row.property) ?? null);
  }, null);

  const specs = createMemo(() => {
    void props.styleOverridesVersion;
    return props.element ? getElementSpecs(props.element, frozenAppliedProperties()) : null;
  });

  const isEditable = () =>
    props.isPinned && props.element !== null && canOverrideStyles(props.element);
  const appliedRows = () => specs()?.appliedRows ?? [];
  const hasOverrides = () => appliedRows().some((row) => row.override);

  createEffect(
    on(
      () => hasFocusWithin() || openValueMenu() !== null,
      (isEngaged) => props.onEngagedChange(isEngaged),
      { defer: true },
    ),
  );

  const shorthandRow = (row: ElementSpecRow) =>
    appliedRows().find((parent) =>
      parent.children?.some((child) => child.property === row.property),
    ) ?? row;

  const toggleRow = (row: ElementSpecRow) => {
    const element = props.element;
    if (!element) return;
    const isOff = row.override ? !row.override.isOff : true;
    props.onStyleChange(() => setStyleOverrideOff(element, row, isOff, shorthandRow(row)));
  };

  const commitRowValue = (row: ElementSpecRow, value: string, token: string | null): boolean => {
    const element = props.element;
    if (!element) return false;
    return props.onStyleChange(() => {
      if (!isRatioLocked() || (row.property !== "width" && row.property !== "height"))
        return setStyleOverrideValue(element, row, value, token, shorthandRow(row));
      const pairedProperty = row.property === "width" ? "height" : "width";
      const pairedRow = appliedRows().find((candidate) => candidate.property === pairedProperty);
      const previousSize = getElementLayoutSize(element);
      if (!setStyleOverrideValue(element, row, value, token, shorthandRow(row))) return false;
      if (!pairedRow) return true;
      const style = getElementComputedStyle(element);
      const specifiedValue = element.computedStyleMap?.().get(row.property)?.toString() ?? value;
      if (
        !isDefiniteSpecDimension(specifiedValue) ||
        Number.parseFloat(style.getPropertyValue(row.property)) <= 0
      )
        return true;
      const nextSize = getElementLayoutSize(element);
      const pairedCssSizePx = Number.parseFloat(style.getPropertyValue(pairedProperty));
      const pairedSides = pairedProperty === "width" ? ["left", "right"] : ["top", "bottom"];
      const pairedBoxExtrasPx =
        style.boxSizing === "border-box"
          ? 0
          : pairedSides.reduce(
              (total, side) =>
                total +
                Number.parseFloat(style.getPropertyValue(`padding-${side}`)) +
                Number.parseFloat(style.getPropertyValue(`border-${side}-width`)),
              0,
            );
      const pairedValue = getRatioLockedDimension({
        previousEditedSizePx: previousSize[row.property],
        previousPairedSizePx: previousSize[pairedProperty],
        nextEditedSizePx: nextSize[row.property],
        currentPairedSizePx: nextSize[pairedProperty],
        currentPairedCssSizePx: pairedCssSizePx,
        pairedBorderBoxSizePx: pairedCssSizePx + pairedBoxExtrasPx,
      });
      if (pairedValue) setStyleOverrideValue(element, pairedRow, pairedValue, null);
      return true;
    });
  };

  const resetRow = (row: ElementSpecRow) => {
    const element = props.element;
    if (!element) return;
    props.onStyleChange(() => resetStyleOverride(element, row.property));
  };

  const resetRows = () => {
    const element = props.element;
    if (!element) return;
    props.onStyleChange(() => resetElementStyleOverrides(element));
  };

  const selectValueOption = (row: ElementSpecRow, option: SpecValueOption) => {
    commitRowValue(row, option.value, option.kind === "token" ? option.label : null);
    setOpenValueMenu(null);
  };

  const menuRow = () => {
    const menu = openValueMenu();
    const currentSpecs = specs();
    if (!menu || !currentSpecs) return null;
    return (
      appliedRows()
        .flatMap((row) => [row, ...(row.children ?? [])])
        .find((row) => row.property === menu.property) ?? null
    );
  };

  // Rows are kept by position, not by object: every override change rebuilds
  // the row objects, and a row node replaced under the pointer leaves Chrome
  // without a pointerleave for the panel, which would then stay pinned.
  const renderValueRow = (row: () => ElementSpecRow, parent?: () => ElementSpecRow) => (
    <SpecRow
      row={row()}
      isEditable={isEditable() && !parent?.().override?.isOff}
      isSubRow={Boolean(parent)}
      isExpanded={expandedProperties().has(row().property)}
      onToggleExpanded={
        parent
          ? undefined
          : row().children
            ? (isKeyboardActivation) => {
                setHasFocusWithin(isKeyboardActivation);
                setOpenValueMenu(null);
                setExpandedProperties((previous) => {
                  const next = new Set(previous);
                  if (next.has(row().property)) next.delete(row().property);
                  else next.add(row().property);
                  return next;
                });
              }
            : undefined
      }
      getAdjacentValueButton={(isBackward) => {
        const rowElements = Array.from(
          panelRef?.querySelectorAll<HTMLElement>("[data-react-grab-spec-row]") ?? [],
        );
        const rowIndex = rowElements.findIndex(
          (element) => element.getAttribute("data-react-grab-spec-row") === row().property,
        );
        const adjacentRow = rowElements[rowIndex + (isBackward ? -1 : 1)];
        if (!parent && !adjacentRow?.hasAttribute("data-react-grab-spec-sub-row")) return;
        return (
          adjacentRow?.querySelector<HTMLButtonElement>("button[data-react-grab-spec-value]") ??
          undefined
        );
      }}
      isMenuOpen={openValueMenu()?.property === row().property}
      onToggle={() => toggleRow(row())}
      onCommitValue={(value) => commitRowValue(row(), value, null)}
      onOpenMenu={(anchorRect) =>
        setOpenValueMenu((menu) =>
          menu?.property === row().property ? null : { property: row().property, anchorRect },
        )
      }
      onReset={() => resetRow(row())}
    />
  );

  const renderRow = (row: () => ElementSpecRow) => (
    <>
      {renderValueRow(row)}
      <Show when={expandedProperties().has(row().property)}>
        <Index each={row().children}>{(child) => renderValueRow(child, row)}</Index>
      </Show>
    </>
  );

  const renderAppliedRow = (row: () => ElementSpecRow, rowIndex: number) => {
    const pairedHeight = () => {
      const nextRow = appliedRows()[rowIndex + 1];
      return row().property === "width" && nextRow?.property === "height" ? nextRow : undefined;
    };

    return (
      <Show when={row().property !== "height" || appliedRows()[rowIndex - 1]?.property !== "width"}>
        <Show when={pairedHeight()} fallback={renderRow(row)}>
          {(heightRow) => (
            <div
              data-react-grab-specs-dimensions
              class="relative break-inside-avoid"
              style={{
                "--rg-specs-ratio-icon-size": `${SPECS_CONTROL_ICON_SIZE_PX}px`,
                "--rg-specs-ratio-control-offset": `${SPECS_RATIO_CONTROL_OFFSET_PX}px`,
                "--rg-specs-ratio-control-space": `${SPECS_RATIO_CONTROL_SPACE_PX}px`,
                "--rg-specs-ratio-control-hit-padding": `${SPECS_RATIO_CONTROL_HIT_PADDING_PX}px`,
                "--rg-specs-ratio-connector-width": `${SPECS_RATIO_CONNECTOR_WIDTH_PX}px`,
                "--rg-specs-ratio-connector-height": `${SPECS_ROW_HEIGHT_PX / 2}px`,
                "--rg-specs-ratio-connector-gap": `${SPECS_RATIO_CONNECTOR_GAP_PX}px`,
              }}
            >
              {renderValueRow(row)}
              <button
                type="button"
                data-react-grab-specs-ratio-lock
                disabled={!isEditable()}
                hidden={!isEditable() && !isRatioLocked()}
                aria-label="Lock width and height ratio"
                title={
                  isRatioLocked() ? "Unlock width and height ratio" : "Lock width and height ratio"
                }
                aria-pressed={isRatioLocked()}
                class="m-0 flex h-6 items-center justify-end rounded-[5px] border-0 bg-transparent p-0 text-[var(--rg-specs-ratio-color)] enabled:cursor-pointer aria-pressed:text-[var(--rg-accent)]"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => ratioLock()[1]((previous) => !previous)}
              >
                <IconLink size={SPECS_CONTROL_ICON_SIZE_PX} isFilled={isRatioLocked()} />
              </button>
              {renderValueRow(heightRow)}
            </div>
          )}
        </Show>
      </Show>
    );
  };

  const viewport = createMemo(() => {
    void props.viewportVersion;
    return getVisualViewport();
  });

  const [toolbarLayoutVersion, setToolbarLayoutVersion] = createSignal(0);
  createEffect(
    on(
      () => props.toolbarElement,
      (toolbarElement) => {
        if (!toolbarElement) return;
        let frameId: number | undefined;
        const scheduleMeasurement = () => {
          if (frameId !== undefined) return;
          frameId = nativeRequestAnimationFrame(() => {
            frameId = undefined;
            setToolbarLayoutVersion((version) => version + 1);
          });
        };
        const resizeObserver = new ResizeObserver(scheduleMeasurement);
        const positionObserver = new MutationObserver(scheduleMeasurement);
        resizeObserver.observe(toolbarElement);
        positionObserver.observe(toolbarElement, {
          attributeFilter: ["style", "data-react-grab-toolbar-edge"],
        });
        toolbarElement.addEventListener("transitionend", scheduleMeasurement);
        onCleanup(() => {
          resizeObserver.disconnect();
          positionObserver.disconnect();
          toolbarElement.removeEventListener("transitionend", scheduleMeasurement);
          if (frameId !== undefined) nativeCancelAnimationFrame(frameId);
        });
      },
    ),
  );

  const availableViewport = createMemo<Rect>(() => {
    void toolbarLayoutVersion();
    const { width, height, offsetLeft, offsetTop } = viewport();
    const bounds = {
      left: offsetLeft,
      top: offsetTop,
      right: offsetLeft + width,
      bottom: offsetTop + height,
    };
    const toolbar = props.toolbarElement;
    const toolbarBounds = toolbar?.getBoundingClientRect();
    if (!toolbarBounds?.width || !toolbarBounds.height) return bounds;
    switch (toolbar?.dataset.reactGrabToolbarEdge) {
      case "top":
        bounds.top = Math.min(bounds.bottom, Math.max(bounds.top, toolbarBounds.bottom));
        break;
      case "bottom":
        bounds.bottom = Math.max(bounds.top, Math.min(bounds.bottom, toolbarBounds.top));
        break;
      case "left":
        bounds.left = Math.min(bounds.right, Math.max(bounds.left, toolbarBounds.right));
        break;
      case "right":
        bounds.right = Math.max(bounds.left, Math.min(bounds.right, toolbarBounds.left));
        break;
    }
    return bounds;
  });
  const availableWidth = () => availableViewport().right - availableViewport().left;
  const availableHeight = () => availableViewport().bottom - availableViewport().top;
  const panelMaxWidth = () => Math.max(0, availableWidth() - SPECS_PANEL_MARGIN_PX * 2);
  const panelMaxHeight = () => Math.max(0, availableHeight() - SPECS_PANEL_MARGIN_PX * 2);

  // A panel following the hover cannot be scrolled, so a viewport too short
  // for one column gets two. A pinned panel takes the pointer and scrolls.
  const isTwoColumn = createMemo(() => {
    const currentSpecs = specs();
    if (!currentSpecs || props.isPinned || props.anchorBounds) return false;
    return (
      panelMaxWidth() >= SPECS_PANEL_WIDTH_PX * 2 &&
      estimateSingleColumnHeight(currentSpecs, expandedProperties()) > panelMaxHeight()
    );
  });

  const panelWidth = () => (isTwoColumn() ? SPECS_PANEL_WIDTH_PX * 2 : SPECS_PANEL_WIDTH_PX);

  const cursorAnchor = () => {
    if (props.anchorBounds) return null;
    return props.isPinned ? props.pinnedCursor : props.pointer;
  };
  const cursorPlacementHeight = createMemo<number>(
    (previousHeight) => (props.isPinned ? previousHeight : panelHeight()),
    SPECS_PANEL_FALLBACK_HEIGHT_PX,
  );
  const getSelectionLabelInColumn = (left: number, width: number) => {
    const label = props.selectionLabelBounds;
    return label &&
      left < label.right + DROPDOWN_ANCHOR_GAP_PX &&
      left + width > label.left - DROPDOWN_ANCHOR_GAP_PX
      ? label
      : null;
  };

  const cursorSidePlacement = createMemo(() => {
    const cursor = cursorAnchor();
    if (!cursor) return null;
    const bounds = availableViewport();
    const margin = SPECS_PANEL_MARGIN_PX;
    const gap = SPECS_PANEL_CURSOR_GAP_PX;
    const maxWidth = panelMaxWidth();
    const width = Math.min(panelWidth(), maxWidth);
    const anchorX = Math.min(bounds.right - margin, Math.max(bounds.left + margin, cursor.x));
    const height = Math.min(cursorPlacementHeight(), panelMaxHeight());
    const top =
      bounds.top +
      clampToViewport(cursor.y - bounds.top - height / 2, height, availableHeight(), margin);
    const label = props.selectionLabelBounds;
    let rightPosition = anchorX + gap;
    let leftPosition = anchorX - gap - width;
    if (
      label &&
      top < label.bottom + DROPDOWN_ANCHOR_GAP_PX &&
      top + height > label.top - DROPDOWN_ANCHOR_GAP_PX
    ) {
      rightPosition = Math.max(rightPosition, label.right + DROPDOWN_ANCHOR_GAP_PX);
      leftPosition = Math.min(leftPosition, label.left - DROPDOWN_ANCHOR_GAP_PX - width);
    }
    const opensRight = rightPosition + width <= bounds.right - margin;
    if (!opensRight && leftPosition < bounds.left + margin) return null;

    const left = opensRight ? rightPosition : leftPosition;
    const labelInColumn = getSelectionLabelInColumn(left, width);
    const bottom = Math.min(
      bounds.bottom - margin,
      labelInColumn && top < labelInColumn.top
        ? labelInColumn.top - DROPDOWN_ANCHOR_GAP_PX
        : Number.POSITIVE_INFINITY,
    );
    return {
      left,
      top,
      maxWidth,
      maxHeight: Math.max(0, bottom - top),
    };
  });

  const anchoredPlacement = createMemo(() => {
    if (cursorSidePlacement()) return null;
    const buttonAnchor = props.anchorBounds;
    const cursor = cursorAnchor();
    const anchor = buttonAnchor ?? (cursor && { left: cursor.x, top: cursor.y, bottom: cursor.y });
    void props.element;
    const currentSpecs = untrack(specs);
    if (!anchor || !currentSpecs) return null;
    const bounds = availableViewport();
    const width = availableWidth();
    const margin = DROPDOWN_VIEWPORT_PADDING_PX;
    const gap = buttonAnchor ? DROPDOWN_ANCHOR_GAP_PX : SPECS_PANEL_CURSOR_GAP_PX;
    const bridge = buttonAnchor ? gap : 0;
    const maxWidth = Math.max(0, width - margin * 2);
    const renderedWidth = Math.min(panelWidth(), maxWidth);
    const left =
      bounds.left + clampToViewport(anchor.left - bounds.left, renderedWidth, width, margin);
    const label = getSelectionLabelInColumn(left, renderedWidth);
    const firstUsableY = bounds.top + margin;
    const lastUsableY = bounds.bottom - margin;
    const belowTop = Math.max(
      firstUsableY,
      Math.max(anchor.bottom, label?.bottom ?? anchor.bottom) + gap,
    );
    const aboveBottom = Math.min(lastUsableY, Math.min(anchor.top, label?.top ?? anchor.top) - gap);
    const spaceBelow = lastUsableY - belowTop;
    const spaceAbove = aboveBottom - firstUsableY;
    const preferredHeight = estimateSingleColumnHeight(currentSpecs, untrack(expandedProperties));
    const placeBelow = spaceBelow >= preferredHeight || spaceBelow >= spaceAbove;
    return {
      left,
      anchorY: placeBelow ? belowTop - bridge : aboveBottom + bridge,
      maxHeight: Math.max(0, placeBelow ? spaceBelow : spaceAbove),
      maxWidth,
      placeBelow,
      bridge,
    };
  });

  const avoidRects = createMemo((): Rect[] => {
    void props.viewportVersion;
    const element = props.element;
    if (!element) return [];
    const rects: Rect[] = [overlayBoundsToRect(createElementBounds(element))];
    // The far end of a measurement is where the pointer is, and it is being
    // read just as much as the element the panel describes.
    if (props.measureTarget) {
      rects.push(overlayBoundsToRect(createElementBounds(props.measureTarget)));
    }
    return rects;
  });

  // A pinned panel is being reached for and clicked in, so it holds its
  // corner even when a toggled property resizes the element underneath it.
  let cornerElement: Element | null = null;
  const corner = createMemo<SpecsPanelCorner>((currentCorner) => {
    if (props.anchorBounds || cursorAnchor()) return currentCorner;
    const element = props.element;
    if (props.isPinned && cornerElement === element) return currentCorner;
    cornerElement = element;
    const label = props.selectionLabelBounds;
    return getSpecsPanelCorner({
      viewport: availableViewport(),
      panelWidth: Math.min(panelWidth(), panelMaxWidth()),
      panelHeight: Math.min(panelHeight(), panelMaxHeight()),
      margin: SPECS_PANEL_MARGIN_PX,
      currentCorner,
      pointer: props.pointer,
      avoidRects: label ? [...avoidRects(), label] : avoidRects(),
    });
  }, "top-right");

  createEffect(
    on([specs, isTwoColumn, expandedProperties], () => {
      if (panelRef && panelRef.offsetHeight > 0) setPanelHeight(panelRef.offsetHeight);
    }),
  );

  const cornerPlacement = () => {
    const bounds = availableViewport();
    const margin = SPECS_PANEL_MARGIN_PX;
    const isTop = corner().startsWith("top");
    const width = Math.min(panelWidth(), panelMaxWidth());
    const left = corner().endsWith("left") ? bounds.left + margin : bounds.right - margin - width;
    const label = getSelectionLabelInColumn(left, width);
    const availableHeight = !label
      ? panelMaxHeight()
      : isTop
        ? label.top - DROPDOWN_ANCHOR_GAP_PX - bounds.top - margin
        : bounds.bottom - margin - label.bottom - DROPDOWN_ANCHOR_GAP_PX;
    return {
      left,
      isTop,
      anchorY: isTop ? bounds.top + margin : bounds.bottom - margin,
      maxHeight: Math.max(0, Math.min(panelMaxHeight(), availableHeight)),
    };
  };

  const placementStyle = () => {
    const cursorPlacement = cursorSidePlacement();
    if (cursorPlacement) {
      return {
        top: `${cursorPlacement.top}px`,
        left: `${cursorPlacement.left}px`,
        "max-width": `${cursorPlacement.maxWidth}px`,
      };
    }
    const placement = anchoredPlacement();
    if (placement) {
      const bridge = placement.bridge ? `${placement.bridge}px` : undefined;
      return {
        top: placement.placeBelow ? `${placement.anchorY}px` : undefined,
        bottom: placement.placeBelow ? undefined : `calc(100% - ${placement.anchorY}px)`,
        left: `${placement.left}px`,
        "max-width": `${placement.maxWidth}px`,
        "padding-top": placement.placeBelow ? bridge : undefined,
        "padding-bottom": placement.placeBelow ? undefined : bridge,
      };
    }
    const { left, isTop, anchorY } = cornerPlacement();
    return {
      top: isTop ? `${anchorY}px` : undefined,
      bottom: isTop ? undefined : `calc(100% - ${anchorY}px)`,
      left: `${left}px`,
      "max-width": `${panelMaxWidth()}px`,
    };
  };
  const placementMaxHeight = () =>
    cursorSidePlacement()?.maxHeight ??
    anchoredPlacement()?.maxHeight ??
    cornerPlacement().maxHeight;

  return (
    <div
      ref={panelRef}
      id={props.id}
      role="dialog"
      aria-label="Style palette"
      tabIndex={-1}
      data-react-grab-specs-panel
      data-react-grab-ignore-events
      data-pinned={props.isPinned ? "" : undefined}
      data-pin-locked={props.isPinLocked ? "" : undefined}
      class={cn(
        "fixed font-sans select-none outline-none",
        props.isPinned || props.isButtonPreview ? "pointer-events-auto" : "pointer-events-none",
      )}
      onPointerEnter={() => props.onHoverChange(true)}
      onPointerLeave={(event) => {
        props.onHoverChange(false);
        props.onLeaveStylePreview(event.relatedTarget);
      }}
      on:keydown={(event) => {
        if (getToolCycleDirection(event)) event.stopPropagation();
      }}
      onFocusIn={() => setHasFocusWithin(true)}
      onFocusOut={(event) => {
        const nextFocus = event.relatedTarget;
        if (!(nextFocus instanceof Node) || !panelRef?.contains(nextFocus)) {
          setHasFocusWithin(false);
        }
      }}
      style={{
        width: `${panelWidth()}px`,
        ...placementStyle(),
        "z-index": String(Z_INDEX_OVERLAY),
        display: specs() && placementMaxHeight() > 0 ? "block" : "none",
      }}
    >
      <Show when={specs()}>
        {(currentSpecs) => (
          <Surface
            class={cn(
              "[box-shadow:var(--rg-shadow)] border flex flex-col overflow-hidden",
              props.isPinned
                ? "border-[var(--rg-text-secondary)]"
                : "border-[var(--rg-border-subtle)]",
            )}
            style={{
              "max-height": `${placementMaxHeight()}px`,
            }}
          >
            <div
              data-react-grab-specs-header
              class="shrink-0 flex items-center justify-between gap-3 mx-3 mt-3 pb-1.5 border-b border-[var(--rg-border-subtle)]"
            >
              <span class="min-w-0 flex items-baseline gap-1.5">
                <Show when={props.componentName}>
                  <span
                    class="text-[13px] leading-5 font-semibold text-[var(--rg-text-primary)] overflow-hidden text-ellipsis whitespace-nowrap"
                    textContent={props.componentName}
                  />
                </Show>
                <span
                  class={cn(
                    "font-mono leading-5 whitespace-nowrap",
                    props.componentName
                      ? "text-[11px] text-[var(--rg-text-secondary)]"
                      : "text-[13px] font-semibold text-[var(--rg-text-primary)]",
                  )}
                  textContent={`<${currentSpecs().tagName}>`}
                />
              </span>
              <span class="shrink-0 flex items-center gap-1.5">
                <span
                  class="font-mono text-[11px] leading-5 tabular-nums text-[var(--rg-text-secondary)]"
                  textContent={`${currentSpecs().width} × ${currentSpecs().height}`}
                />
                <Show when={props.isPinned}>
                  <button
                    type="button"
                    data-react-grab-specs-pin
                    aria-label={props.isPinLocked ? "Unpin the panel" : "Keep the panel pinned"}
                    aria-pressed={props.isPinLocked}
                    title={props.isPinLocked ? "Unpin" : "Keep pinned"}
                    class={cn(
                      panelControlClass,
                      "-me-1",
                      props.isPinLocked
                        ? "bg-[var(--rg-surface-hover)] text-[var(--rg-text-primary)]"
                        : "bg-transparent text-[var(--rg-text-secondary)]",
                    )}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => props.onTogglePinLock()}
                  >
                    <IconPin size={SPECS_PIN_ICON_SIZE_PX} isFilled={props.isPinLocked} />
                  </button>
                </Show>
              </span>
            </div>
            <div
              data-react-grab-specs-body
              class={cn(
                "px-3 min-h-0",
                props.isPinned || props.isButtonPreview
                  ? "overflow-y-auto overscroll-contain"
                  : "overflow-hidden",
              )}
              style={{
                "column-count": isTwoColumn() ? "2" : "1",
                "column-gap": "20px",
              }}
            >
              <Show
                when={currentSpecs().appliedRows.length > 0}
                fallback={
                  <p class="m-0 pt-2 text-xs text-[var(--rg-text-secondary)]">No applied styles</p>
                }
              >
                <section data-react-grab-specs-applied>
                  <h3 class="overlay-section-label m-0 pt-2 pb-0.5" textContent="Applied" />
                  <Index each={currentSpecs().appliedRows}>{renderAppliedRow}</Index>
                </section>
              </Show>
            </div>
            <div
              data-react-grab-specs-footer
              class="shrink-0 flex items-center justify-between gap-2 mx-3 mt-2 mb-2 pt-1.5 border-t border-[var(--rg-border-subtle)] text-[10px] leading-[14px] text-[var(--rg-text-secondary)]"
            >
              <span
                textContent={
                  props.isPinned
                    ? "Pinned · edit a value or pick a token"
                    : props.isButtonPreview
                      ? "Click Style to pin and edit"
                      : "Hold ⇧ to pin and edit"
                }
              />
              <Show when={props.isPinned && hasOverrides()}>
                <button
                  type="button"
                  data-react-grab-specs-reset
                  class="shrink-0 m-0 p-0 border-0 bg-transparent font-sans text-[10px] leading-[14px] text-[var(--rg-text-primary)] underline cursor-pointer"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={resetRows}
                >
                  Reset
                </button>
              </Show>
            </div>
          </Surface>
        )}
      </Show>
      <Show when={openValueMenu()} keyed>
        {(menu) => (
          <Show when={props.element && menuRow()}>
            {(row) => (
              <SpecValueMenu
                element={props.element as Element}
                row={row()}
                anchorRect={menu.anchorRect}
                onSelect={(option) => selectValueOption(row(), option)}
                onClose={() => setOpenValueMenu(null)}
              />
            )}
          </Show>
        )}
      </Show>
    </div>
  );
};
