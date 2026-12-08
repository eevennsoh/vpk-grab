// @ts-expect-error - CSS imported as text via tsup loader
import cssText from "../../dist/styles.css";
import {
  createMemo,
  createRoot,
  createSignal,
  onCleanup,
  createEffect,
  on,
  mapArray,
  untrack,
  batch,
} from "solid-js";
import { render } from "solid-js/web";
import { createGrabStore } from "./store.js";
import { trackDropdownPosition } from "../utils/track-dropdown-position.js";
import { overlayDismiss } from "../utils/overlay-dismiss.js";
import { getFocusedPillPrompt } from "../utils/get-focused-pill-prompt.js";
import { createPointerPositionTracker } from "../utils/create-pointer-position-tracker.js";
import { isPositionInsideElement } from "../utils/is-position-inside-element.js";
import { CopyFailedError, RecoverableError } from "../errors.js";
import {
  isKeyboardEventTriggeredByInput,
  hasTextSelectionInInput,
  hasTextSelectionOnPage,
} from "../utils/is-keyboard-event-triggered-by-input.js";
import { mountRoot } from "../utils/mount-root.js";
import {
  getScopeContainer,
  setScopeContainer,
  ignoreRealInput,
  IS_DEMO,
} from "../utils/runtime-mode.js";
import { createComponentNameForElement } from "../utils/create-component-name-for-element.js";
import { watchAppTheme } from "../utils/detect-app-theme.js";
import {
  nativeCancelAnimationFrame,
  nativeRequestAnimationFrame,
  waitUntilNextFrame,
} from "../utils/native-raf.js";
import {
  getStackContext,
  getNearestComponentName,
  getComponentDisplayName,
  resolveSource,
} from "./context.js";
import { isNextProjectRuntime } from "../utils/is-next-project-runtime.js";
import { createNoopApi } from "./noop-api.js";
import { createEventListenerManager } from "./events.js";
import { runCopyFlow, type CopyFlowResult } from "./copy.js";
import { rememberAgentPreview } from "../utils/agent-sessions.js";
import { capturePageRect } from "../utils/capture-page-rect.js";
import { getScreenshotWritePermission } from "../utils/get-screenshot-write-permission.js";
import { deliverPngBlob } from "../utils/deliver-png-blob.js";
import { padPageRect } from "../utils/pad-page-rect.js";
import { isKeyboardEventComposing } from "../utils/is-keyboard-event-composing.js";
import {
  clearElementPositionCache,
  getElementAtPosition,
  getElementsAtPoint,
} from "../utils/get-element-at-position.js";
import {
  clearVisibilityCache,
  isValidGrabbableElement,
} from "../utils/is-valid-grabbable-element.js";
import { isRootElement } from "../utils/is-root-element.js";
import { isElementConnected } from "../utils/is-element-connected.js";
import { getElementsInDrag } from "../utils/get-elements-in-drag.js";
import { getElementAnchorRatio } from "../utils/get-element-anchor-ratio.js";
import { createElementBounds } from "../utils/create-element-bounds.js";
import { invalidateInteractionCaches } from "../utils/invalidate-interaction-caches.js";
import { refreshPointerEventsFreezeShields } from "../utils/pointer-events-freeze.js";
import { normalizeErrorMessage } from "../utils/normalize-error.js";
import {
  createBoundsFromDragRect,
  createFlatOverlayBounds,
  createPageRectFromBounds,
} from "../utils/create-bounds-from-drag-rect.js";
import { getTagName } from "../utils/get-tag-name.js";
import { buildElementHierarchy } from "../utils/build-element-hierarchy.js";
import { isHorizontallyGrabbable } from "../utils/is-horizontally-grabbable.js";
import {
  ANNOTATION_ID_ATTRIBUTE,
  ANNOTATION_INPUT_ATTRIBUTE,
  MOVE_TOOL_KEY,
  SPACING_TOOL_KEY,
  STYLE_PALETTE_SHORTCUT,
  PAUSE_HOLD_KEY_CODE,
  AUTO_SCREENSHOT_TOOL_KEY,
  PROMPT_COPIED_STATUS_TEXT,
  PROMPT_COPIED_FEEDBACK_MS,
  IMAGE_ONLY_COPIED_STATUS_TEXT,
  IMAGE_ONLY_SAVED_STATUS_TEXT,
  COMBINED_IMAGE_COPIED_STATUS_TEXT,
  COMBINED_IMAGE_SAVED_STATUS_TEXT,
  PEN_TOOL_CURSOR,
  GRAB_TOOL_CURSOR,
  TEXT_TOOL_CURSOR,
  SPECS_INPUT_ATTRIBUTE,
  SCREENSHOT_MIN_SIZE_PX,
  SCREENSHOT_SELECTION_PADDING_PX,
  SCREENSHOT_SHIFT_RELEASE_GRACE_MS,
  SCREENSHOT_TOOL_CURSOR,
  ARROW_KEYS,
  FADE_DURATION_MS,
  FEEDBACK_DURATION_MS,
  KEYDOWN_SPAM_TIMEOUT_MS,
  DRAG_THRESHOLD_PX,
  ELEMENT_DETECTION_THROTTLE_MS,
  PENDING_DETECTION_STALENESS_MS,
  COMPONENT_NAME_DEBOUNCE_MS,
  DRAG_PREVIEW_DEBOUNCE_MS,
  DRAG_PREVIEW_MAX_WAIT_MS,
  DRAG_PREVIEW_FRAME_BUDGET_MS,
  MODIFIER_KEYS,
  BLUR_DEACTIVATION_THRESHOLD_MS,
  BOUNDS_RECALC_INTERVAL_MS,
  ELEMENT_RELINK_GRACE_ATTEMPTS,
  INPUT_FOCUS_ACTIVATION_DELAY_MS,
  INPUT_TEXT_SELECTION_ACTIVATION_DELAY_MS,
  DEFAULT_KEY_HOLD_DURATION_MS,
  MIN_HOLD_FOR_ACTIVATION_AFTER_COPY_MS,
  ZOOM_DETECTION_THRESHOLD,
  WINDOW_REFOCUS_GRACE_PERIOD_MS,
  PREVIEW_TEXT_MAX_LENGTH,
  NEXTJS_REVALIDATION_DELAY_MS,
  TOOLBAR_DEFAULT_POSITION_RATIO,
  TOOLBAR_MENU_MIN_ACTION_COUNT,
  DEFAULT_ACTION_ID,
  COMMENT_ACTION_ID,
  REACT_GRAB_INPUT_ATTRIBUTE,
} from "../constants.js";
import { getBoundsCenter } from "../utils/get-bounds-center.js";
import { normalizeToolbarDefaultActionId } from "../utils/normalize-toolbar-default-action-id.js";
import { createStyleElement } from "../utils/create-style-element.js";
import { focusInOverlay } from "../utils/focus-in-overlay.js";
import { getElementAdapter } from "./element-adapter.js";
import { isCLikeKey } from "../utils/is-c-like-key.js";
import { isTargetKeyCombination } from "../utils/is-target-key-combination.js";
import {
  getModifiersFromActivationKey,
  parseActivationKey,
} from "../utils/parse-activation-key.js";
import { formatActivationKey } from "../utils/format-activation-key.js";
import { isEventFromOverlay } from "../utils/is-event-from-overlay.js";
import { REACT_GRAB_ATTRIBUTE_NAME } from "../utils/react-grab-attribute-name.js";
import { executeOpenFileAction } from "./open-file-action.js";
import { combineBounds } from "../utils/combine-bounds.js";
import type {
  Position,
  Options,
  OverlayBounds,
  GrabbedBox,
  ReactGrabAPI,
  ReactGrabState,
  SelectionLabelInstance,
  PromptCopyTarget,
  ContextMenuActionContext,
  HierarchyState,
  HierarchyEntry,
  FrozenLabelEntry,
  FrozenLabelEntryAccessor,
  SelectionLabelInstanceAccessor,
  PerformWithFeedbackOptions,
  SettableOptions,
  SourceInfo,
  SelectedElementPayload,
  Plugin,
  ToolbarState,
  DropdownAnchor,
  DragRect,
  ElementLabelVariant,
  AnnotationTool,
  ToolCycleDirection,
  InspectRendererState,
} from "../types.js";
import { createPluginRegistry } from "./plugin-registry.js";
import { createLabelController } from "./label-controller.js";
import { createArrowNavigator } from "./arrow-navigation.js";
import { setupKeyboardEventClaimer } from "./keyboard-handlers.js";
import { createAutoScroller, getAutoScrollDirection } from "./auto-scroll.js";
import { logIntro } from "./log-intro.js";
import { getScriptOptions } from "../utils/get-script-options.js";
import { isEnterCode } from "../utils/is-enter-code.js";
import { getToolCycleDirection } from "../utils/get-tool-cycle-direction.js";
import { getEditHistoryDirection } from "../utils/get-edit-history-direction.js";
import { getAnnotationColorForKey } from "../utils/get-annotation-color-for-key.js";
import { isBareKeyPress } from "../utils/is-bare-key-press.js";
import { isClearAnnotationsShortcut } from "../utils/is-clear-annotations-shortcut.js";
import { isPillSwapCopyShortcut } from "../utils/is-pill-swap-copy-shortcut.js";
import { getCycledSelectionTool } from "../utils/get-cycled-selection-tool.js";
import { loadToolbarState, saveToolbarState } from "../components/toolbar/state.js";
import { createModifierTracker } from "../utils/modifier-tracker.js";
import { getAllStyleOverrides } from "../utils/style-override-store.js";
import { createInspectController } from "./create-inspect-controller.js";
import { copyPlugin } from "./plugins/copy.js";
import { commentPlugin } from "./plugins/comment.js";
import { openPlugin } from "./plugins/open.js";
import { freezeAnimations, freezeAllAnimations } from "../utils/freeze-animations.js";
import {
  freezeGlobalInteractions,
  unfreezeGlobalInteractions,
} from "../utils/freeze-global-interactions.js";
import { freezeUpdates } from "../utils/freeze-updates.js";
import { generateId } from "../utils/generate-id.js";
import { reportRecoverableError } from "../utils/report-recoverable-error.js";
import { ABORTED_PROMISE_RESULT, racePromiseWithAbort } from "../utils/race-promise-with-abort.js";
import { getNearestEdge } from "../utils/get-nearest-edge.js";
import { findShortcutAction } from "../utils/action-shortcuts.js";
import { createKeyboardSelectionController } from "./keyboard-selection.js";
import { executeContextMenuAction } from "../utils/execute-context-menu-action.js";
import { executeActionOrCopy } from "../utils/execute-action-or-copy.js";
import { resolveActionEnabled } from "../utils/resolve-action-enabled.js";
import { notifyToolbarStateChangeSubscribers } from "../utils/notify-toolbar-state-change-subscribers.js";
import {
  forwardSameOriginFrameEvents,
  isForwardedFrameEvent,
} from "../utils/forward-same-origin-frame-events.js";
import { getFocusedDocument } from "../utils/get-focused-document.js";
import { isHtmlElement } from "../utils/is-html-element.js";
import { isDocumentAncestorOfElement } from "../utils/is-document-ancestor-of-element.js";
import { clearGlobalApi } from "../global-api.js";
import { collectCleanupError } from "../utils/collect-cleanup-error.js";
import { throwCollectedErrors } from "../utils/throw-collected-errors.js";
import { isKeyOwnedByPillPrompt } from "../utils/is-key-owned-by-pill-prompt.js";
import { blurFocusedPillPrompt } from "../utils/blur-focused-pill-prompt.js";
import { getConnectedPromptTarget } from "../utils/get-connected-prompt-target.js";
import { isPillPromptEvent } from "../utils/is-pill-prompt-event.js";
import { isTextFieldKeyEvent } from "../utils/is-text-field-key-event.js";
import { isPageFieldHoldingText } from "../utils/is-page-field-holding-text.js";

const builtInPlugins = [copyPlugin, commentPlugin, openPlugin];

interface CopyWithLabelOptions {
  shouldFocusPrompt?: boolean;
  element: Element;
  cursorX: number;
  selectedElements?: Element[];
  extraPrompt?: string;
  shouldDeactivateOnFailure?: boolean;
  onComplete?: () => void;
  dragRect?: {
    pageX: number;
    pageY: number;
    width: number;
    height: number;
  };
}

interface BuildActionContextOptions {
  element: Element;
  filePath: string | undefined;
  lineNumber: number | undefined;
  tagName: string | undefined;
  componentName: string | undefined;
  position: Position;
  performWithFeedbackOptions?: PerformWithFeedbackOptions;
}

interface LabeledCopyOptions {
  primaryElement: Element;
  targetElements: Element[];
  labelInstanceIds: string[];
  extraPrompt?: string;
  shouldDeactivateOnFailure?: boolean;
  onComplete?: () => void;
}

interface CopyRetryEntry {
  operation: (signal: AbortSignal) => Promise<CopyFlowResult>;
  siblingIds: Set<string>;
  shouldDeactivateOnFailure: boolean;
  rerun?: () => void;
}

const CANCELLED_COPY_RESULT: CopyFlowResult = {
  status: "cancelled",
};

let hasInited = false;

export const init = (rawOptions?: Options): ReactGrabAPI => {
  if (typeof window === "undefined") {
    return createNoopApi();
  }

  const scriptOptions = getScriptOptions();

  const initialOptions: Options = {
    enabled: true,
    activationMode: "toggle",
    keyHoldDuration: DEFAULT_KEY_HOLD_DURATION_MS,
    allowActivationInsideInput: true,
    ...scriptOptions,
    ...rawOptions,
  };

  if (initialOptions.enabled === false || hasInited) {
    return createNoopApi();
  }
  hasInited = true;
  rememberAgentPreview();

  // Applied here - after the single-init guard - so a no-op init can never leave
  // the scope singleton pointing at a disposed/aliased container. Reset on
  // cleanup below. Set before the renderer mounts so the toolbar anchors to the
  // container on first paint.
  setScopeContainer(initialOptions.container ?? null);

  // The demo build is a display-only showcase, not an install: no console
  // banner.
  if (!IS_DEMO) {
    logIntro();
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- omit init-only options that aren't part of SettableOptions
  const {
    enabled: _enabled,
    telemetry: _telemetry,
    container: _container,
    ...settableOptions
  } = initialOptions;

  return createRoot((dispose) => {
    let disposed = false;
    let copyAbortController = new AbortController();
    let pendingCopyMetadataIdentity: object | null = null;
    let disposeRenderer: (() => void) | undefined;
    const toolbarStateChangeCallbacks = new Set<(state: ToolbarState) => void>();

    const pluginRegistry = createPluginRegistry(settableOptions, () => {
      labelController.dismissCompleted();
      resumeHoverAtPointer();
    });
    const { areLabelInstancesShown } = pluginRegistry;

    const { store, actions, pointer, viewportVersion, current } = createGrabStore({
      keyHoldDuration: pluginRegistry.store.options.keyHoldDuration ?? DEFAULT_KEY_HOLD_DURATION_MS,
      onActivate: () => labelController.dismissCompleted(),
    });

    const isHoldingKeys = createMemo(() => current().state === "holding");
    const isActivated = createMemo(() => current().state === "active");
    const isToggleSession = () =>
      store.wasActivatedByToggle && pluginRegistry.store.options.activationMode !== "hold";
    const [isPauseKeyHeld, setIsPauseKeyHeld] = createSignal(false);
    let isShiftCommitDeferredByPause = false;
    const isPaused = createMemo(() => isPauseKeyHeld() && isActivated());
    const isInterceptingPage = createMemo(() => isActivated() && !isPaused());
    const isFrozenPhase = createMemo(() => {
      const currentState = current();
      return currentState.state === "active" && currentState.phase === "frozen";
    });
    const isDragging = createMemo(() => {
      const currentState = current();
      return (
        currentState.state === "active" &&
        (currentState.phase === "dragging-select" || currentState.phase === "dragging-reposition")
      );
    });
    // True only when the drag has actually moved beyond the click threshold.
    // We use this for selection/drag-box visibility decisions so a click
    // (which momentarily enters the dragging-select phase between pointerdown
    // and pointerup) does not flash the selection bounds off and back on.
    const isDraggingBeyondThreshold = createMemo(() => {
      if (!isDragging()) return false;
      const deltaX = Math.abs(pointer().x + window.scrollX - store.dragStart.x);
      const deltaY = Math.abs(pointer().y + window.scrollY - store.dragStart.y);
      return deltaX > DRAG_THRESHOLD_PX || deltaY > DRAG_THRESHOLD_PX;
    });
    const isDragRepositioning = createMemo(() => {
      const currentState = current();
      return currentState.state === "active" && currentState.phase === "dragging-reposition";
    });
    const didJustDrag = createMemo(() => {
      const currentState = current();
      return currentState.state === "active" && currentState.phase === "justDragged";
    });
    const isCopying = createMemo(() => current().state === "copying");
    const isSelectionInteractionLocked = createMemo(() => store.selectionInteractionLockDepth > 0);
    const didJustCopy = createMemo(() => current().state === "justCopied");
    const isPromptMode = createMemo(() => {
      const currentState = current();
      return currentState.state === "active" && Boolean(currentState.isPromptMode);
    });
    const isCommentMode = createMemo(() => store.pendingCommentMode || isPromptMode());
    const isPendingDismiss = createMemo(() => {
      const currentState = current();
      return (
        currentState.state === "active" &&
        Boolean(currentState.isPromptMode) &&
        Boolean(currentState.isPendingDismiss)
      );
    });

    const originalHostBodyStyles = new Map<"userSelect" | "touchAction", string>();

    const setHostBodyStyle = (property: "userSelect" | "touchAction", value: string) => {
      if (IS_DEMO) return;
      if (!originalHostBodyStyles.has(property)) {
        originalHostBodyStyles.set(property, document.body.style[property]);
      }
      document.body.style[property] = value;
    };

    const restoreHostBodyStyle = (property: "userSelect" | "touchAction") => {
      if (IS_DEMO) return;
      const originalValue = originalHostBodyStyles.get(property);
      if (originalValue === undefined) return;
      document.body.style[property] = originalValue;
      originalHostBodyStyles.delete(property);
    };

    createEffect(
      on(isInterceptingPage, (intercepting, previousIntercepting) => {
        if (intercepting && !previousIntercepting) {
          // Demo-safe: the collect/apply phases inside are gated on IS_DEMO at
          // the util level, so this never freezes the host page in demo builds.
          freezeGlobalInteractions(pointer().x, pointer().y);
          setHostBodyStyle("touchAction", "none");
        } else if (!intercepting && previousIntercepting) {
          unfreezeGlobalInteractions();
          restoreHostBodyStyle("touchAction");
        }
      }),
    );

    const initialToolbarState = loadToolbarState();
    const [isEnabled, setIsEnabled] = createSignal(
      initialToolbarState ? !initialToolbarState.collapsed : true,
    );
    const [toolbarShakeCount, setToolbarShakeCount] = createSignal(0);
    const [selectionLabelShakeCount, setSelectionLabelShakeCount] = createSignal(0);
    const [currentToolbarState, setCurrentToolbarState] = createSignal<ToolbarState | null>(
      initialToolbarState,
    );
    const [isToolbarSelectHovered, setIsToolbarSelectHovered] = createSignal(false);
    const getPointerPosition = createPointerPositionTracker();
    let preservedPillPromptFocusTarget: Element | null = null;
    // Shift and Alt typed into a specs field are text, not a pin or a measure,
    // and so is one pressed while the pill's prompt holds text. A keyup from
    // the prompt may only clear a modifier: whichever key is let go, a release
    // cannot leave one stuck, and a letter let go while Shift is still down
    // cannot adopt the Shift its keydown was not allowed to set.
    const isSpecsFieldEvent = (event: KeyboardEvent) =>
      isEventFromOverlay(event, SPECS_INPUT_ATTRIBUTE);
    const createTypedModifierFilter =
      (readModifier: (event: KeyboardEvent) => boolean) => (event: KeyboardEvent) =>
        isSpecsFieldEvent(event) ||
        (isPillPromptEvent(event) &&
          (event.type === "keyup" ? readModifier(event) : isKeyOwnedByPillPrompt(event)));
    const readShiftKey = (event: KeyboardEvent | PointerEvent) => event.shiftKey;
    const readAltKey = (event: KeyboardEvent | PointerEvent) => event.altKey;
    const isShiftKeyHeld = createModifierTracker(
      readShiftKey,
      createTypedModifierFilter(readShiftKey),
    );
    const isAltKeyHeld = createModifierTracker(readAltKey, createTypedModifierFilter(readAltKey));
    const inspect = createInspectController({
      isShiftKeyHeld,
      isAltKeyHeld,
      getElementAtPosition,
      getAnnotationElements: () => rendererRoot.querySelectorAll(`[${ANNOTATION_ID_ATTRIBUTE}]`),
    });
    // Pen and Text take over the pointer from element selection while the
    // overlay stays active (and the page stays frozen) underneath them.
    const isAnnotating = () => isActivated() && inspect.annotationTool() !== "grab";
    // With annotations selected, Clear removes just those.
    const clearAnnotationsOrSelection = () =>
      inspect.selectedAnnotationIds().length === 0
        ? inspect.clearAnnotations()
        : inspect.removeSelectedAnnotations();
    // Each tool gets its own cursor, drawn from its toolbar icon, so the page
    // shows which tool is in hand.
    const getAnnotationToolCursor = (tool: AnnotationTool): string => {
      switch (tool) {
        case "grab":
          return GRAB_TOOL_CURSOR;
        case "pen":
          return PEN_TOOL_CURSOR;
        case "rectangle":
          return "crosshair";
        case "text":
          return TEXT_TOOL_CURSOR;
        case "edit":
          return inspect.editCursor();
        default: {
          const unhandledTool: never = tool;
          return unhandledTool;
        }
      }
    };
    let didAnnotationToolActivate = false;
    const [toolbarMenuPosition, setToolbarMenuPosition] = createSignal<DropdownAnchor | null>(null);
    const [hierarchyMenuPosition, setHierarchyMenuPosition] = createSignal<DropdownAnchor | null>(
      null,
    );

    const isAnyPopoverOpen = () => toolbarMenuPosition() !== null || overlayDismiss.isOpen();
    let toolbarElement: HTMLDivElement | undefined;
    let stopToolbarMenuTracking: (() => void) | null = null;

    let shiftSelectionLabelAnchorRatioByElement = new WeakMap<Element, number>();
    const keyboardSelection = createKeyboardSelectionController();

    const copiedPill = createMemo(() =>
      areLabelInstancesShown()
        ? store.labelInstances.find((instance) => instance.status === "copied")
        : undefined,
    );
    const isSelectionHeldByPill = () => isActivated() && Boolean(copiedPill());
    const isStyleButtonPreview = () =>
      Boolean(copiedPill() && inspect.specsPreviewElement() && !inspect.pinnedSpecsElement());

    const dismissStyleButtonPreview = (relatedTarget: EventTarget | null = null): boolean => {
      if (
        !isStyleButtonPreview() ||
        (relatedTarget instanceof Element &&
          relatedTarget.closest("[data-react-grab-style-action], [data-react-grab-specs-panel]"))
      )
        return false;
      inspect.closeSpecs();
      return true;
    };

    const isElementDetectionBlocked = () =>
      isPaused() ||
      !isEnabled() ||
      isSelectionHeldByPill() ||
      isPromptMode() ||
      isSelectionInteractionLocked() ||
      inspect.pinnedSpecsElement() !== null ||
      inspect.measureAnchorElement() !== null;

    const stopShiftMultiSelecting = () => {
      setIsShiftMultiSelecting(false);
      shiftSelectionLabelAnchorRatioByElement = new WeakMap<Element, number>();
    };

    const updateToolbarState = (updates: Partial<ToolbarState>) => {
      const currentState = currentToolbarState() ?? loadToolbarState();
      const newState: ToolbarState = {
        edge: currentState?.edge ?? "bottom",
        ratio: currentState?.ratio ?? TOOLBAR_DEFAULT_POSITION_RATIO,
        collapsed: currentState?.collapsed ?? false,
        enabled: currentState?.enabled ?? true,
        defaultAction: currentState?.defaultAction ?? DEFAULT_ACTION_ID,
        ...updates,
      };
      saveToolbarState(newState);
      setCurrentToolbarState(newState);
      notifyToolbarStateChangeSubscribers(toolbarStateChangeCallbacks, newState);
    };

    const clearHoldTimer = () => {
      if (activationHoldState.timerId !== null) {
        clearTimeout(activationHoldState.timerId);
        activationHoldState.timerId = null;
      }
    };

    const resetCopyConfirmation = () => {
      activationHoldState.copyWaiting = false;
      activationHoldState.holdTimerFired = false;
      activationHoldState.startTimestamp = null;
    };

    // The hold timer does not call activate when copyWaiting is true (the user
    // held the activation key and pressed Ctrl+C). Instead it sets holdTimerFired
    // so the keyup handler can activate after the clipboard operation finishes.
    createEffect(() => {
      if (current().state !== "holding") {
        clearHoldTimer();
        return;
      }
      activationHoldState.startTimestamp = Date.now();
      activationHoldState.timerId = window.setTimeout(() => {
        activationHoldState.timerId = null;
        if (activationHoldState.copyWaiting) {
          activationHoldState.holdTimerFired = true;
          return;
        }
        actions.activate();
      }, store.keyHoldDuration);
      onCleanup(clearHoldTimer);
    });

    createEffect(() => {
      const currentState = current();
      if (currentState.state !== "active" || currentState.phase !== "justDragged") return;
      const timerId = setTimeout(() => {
        actions.finishJustDragged();
      }, FEEDBACK_DURATION_MS);
      onCleanup(() => clearTimeout(timerId));
    });

    createEffect(() => {
      if (current().state !== "justCopied") return;
      const timerId = setTimeout(() => {
        actions.finishJustCopied();
      }, FEEDBACK_DURATION_MS);
      onCleanup(() => clearTimeout(timerId));
    });

    createEffect(
      on(isHoldingKeys, (currentlyHolding, previouslyHolding = false) => {
        if (!previouslyHolding || currentlyHolding || !isActivated()) {
          return;
        }
        if (pluginRegistry.store.options.activationMode !== "hold") {
          actions.setWasActivatedByToggle(true);
        }
        pluginRegistry.hooks.onActivate();
      }),
    );

    const preparePromptMode = (element: Element, positionX: number, positionY: number) => {
      actions.setCopyStart({ x: positionX, y: positionY }, element);
      actions.clearInputText();
    };

    const activatePromptMode = () => {
      const element = store.frozenElement || targetElement();
      if (element) {
        actions.enterPromptMode({ x: pointer().x, y: pointer().y }, element);
      }
    };

    const elementDetectionState = {
      lastDetectionTimestamp: 0,
      pendingDetectionScheduledAt: 0,
      latestPointerX: 0,
      latestPointerY: 0,
    };
    let dragPreviewUpdateTimerId: number | null = null;
    const latestDragPreviewPointer: Position = { x: 0, y: 0 };
    let lastDragPreviewUpdateTimestampMs = 0;
    let lastDragPreviewComputationDurationMs = 0;
    const [dragPreviewPointer, setDragPreviewPointer] = createSignal<Position | null>(null);
    const [scrollVersion, setScrollVersion] = createSignal(0);
    const cancelScheduledDragPreviewUpdate = () => {
      if (dragPreviewUpdateTimerId === null) return;
      clearTimeout(dragPreviewUpdateTimerId);
      dragPreviewUpdateTimerId = null;
    };
    const publishDragPreviewPointer = (timestampMs: number) => {
      setDragPreviewPointer({
        x: latestDragPreviewPointer.x,
        y: latestDragPreviewPointer.y,
      });
      lastDragPreviewUpdateTimestampMs = timestampMs;
    };
    const scheduleDragPreviewUpdate = (clientX: number, clientY: number) => {
      if (!isDraggingBeyondThreshold()) return;

      latestDragPreviewPointer.x = clientX;
      latestDragPreviewPointer.y = clientY;
      const timestampMs = performance.now();
      const timeSinceLastUpdateMs = timestampMs - lastDragPreviewUpdateTimestampMs;
      const isPreviewComputationExpensive =
        lastDragPreviewComputationDurationMs >= DRAG_PREVIEW_FRAME_BUDGET_MS;

      if (
        lastDragPreviewUpdateTimestampMs === 0 ||
        (!isPreviewComputationExpensive && timeSinceLastUpdateMs >= DRAG_PREVIEW_MAX_WAIT_MS)
      ) {
        cancelScheduledDragPreviewUpdate();
        publishDragPreviewPointer(timestampMs);
        return;
      }

      cancelScheduledDragPreviewUpdate();
      dragPreviewUpdateTimerId = window.setTimeout(
        () => {
          if (isDraggingBeyondThreshold()) publishDragPreviewPointer(performance.now());
          dragPreviewUpdateTimerId = null;
        },
        isPreviewComputationExpensive
          ? DRAG_PREVIEW_DEBOUNCE_MS
          : Math.min(DRAG_PREVIEW_DEBOUNCE_MS, DRAG_PREVIEW_MAX_WAIT_MS - timeSinceLastUpdateMs),
      );
    };
    const resolveDragSelectionAtRelease = (
      dragSelectionRect: DragRect,
      clientX: number,
      clientY: number,
    ): Element[] => {
      cancelScheduledDragPreviewUpdate();
      return getElementsInDrag(
        dragSelectionRect,
        { x: clientX, y: clientY },
        isValidGrabbableElement,
      );
    };
    const clearDragPreview = () => {
      cancelScheduledDragPreviewUpdate();
      lastDragPreviewUpdateTimestampMs = 0;
      lastDragPreviewComputationDurationMs = 0;
      setDragPreviewPointer(null);
      // Memos hold their last value until re-read. Once the drag is over
      // nothing may render the preview again, which would pin the captured
      // Element[] (and any since-detached subtrees) in memory — reading the
      // invalidated memo here recomputes it to [] and drops those references.
      void dragPreviewElements();
    };
    let keydownSpamTimerId: number | null = null;
    let isToggleShortcutPressed = false;
    const activationHoldState = {
      timerId: null as number | null,
      startTimestamp: null as number | null,
      copyWaiting: false,
      holdTimerFired: false,
    };
    const previousSpaceDragPointerPage: Position = { x: 0, y: 0 };
    const [isShiftMultiSelecting, setIsShiftMultiSelecting] = createSignal(false);
    let lastWindowFocusTimestamp = 0;
    let isCopyFeedbackCooldownActive = false;
    let copyFeedbackCooldownTimerId: number | null = null;

    const startCopyFeedbackCooldown = () => {
      isCopyFeedbackCooldownActive = true;
      if (copyFeedbackCooldownTimerId !== null) {
        window.clearTimeout(copyFeedbackCooldownTimerId);
      }
      copyFeedbackCooldownTimerId = window.setTimeout(() => {
        isCopyFeedbackCooldownActive = false;
        copyFeedbackCooldownTimerId = null;
      }, FEEDBACK_DURATION_MS);
    };

    const clearCopyFeedbackCooldown = () => {
      if (copyFeedbackCooldownTimerId !== null) {
        window.clearTimeout(copyFeedbackCooldownTimerId);
        copyFeedbackCooldownTimerId = null;
      }
      isCopyFeedbackCooldownActive = false;
    };
    let selectionSourceRequestVersion = 0;
    let componentNameDebounceTimerId: number | null = null;
    // Holding Shift in Grab turns a drag into a screenshot of the dragged
    // area, unless Shift is already building a multi-selection or a pending
    // comment needs an element. A pending toolbar action stays pending: the
    // toolbar button arms one even for the default copy, and the screenshot
    // has to work however Grab was switched on.
    const canTakeScreenshot = () =>
      isActivated() &&
      inspect.annotationTool() === "grab" &&
      !isPromptMode() &&
      !isShiftMultiSelecting() &&
      !store.pendingCommentMode;
    const isScreenshotMode = createMemo(
      () =>
        isShiftKeyHeld() && canTakeScreenshot() && (isDragging() || !inspect.isSpecsPanelHovered()),
    );
    let lastShiftReleaseTimestampMs = Number.NEGATIVE_INFINITY;
    let dragStartTimestampMs = Number.NEGATIVE_INFINITY;
    const [pendingToolbarActionId, setPendingToolbarActionId] = createSignal<string | null>(null);
    const isPendingToolbarSelection = () => pendingToolbarActionId() !== null;
    const [debouncedElementForComponentName, setDebouncedElementForComponentName] =
      createSignal<Element | null>(null);
    const [resolvedComponentName, setResolvedComponentName] = createComponentNameForElement(
      debouncedElementForComponentName,
    );
    const toolbarActiveActionId = createMemo(() => {
      if (isCommentMode()) return COMMENT_ACTION_ID;
      if (isPendingToolbarSelection()) return pendingToolbarActionId();
      if (isActivated()) return DEFAULT_ACTION_ID;
      return null;
    });
    // Composed once so ArrowLeft/ArrowRight reachability and the hierarchy
    // tree's sibling rows can never diverge.
    const isNavigableSibling = (element: Element) =>
      isHorizontallyGrabbable(element, isValidGrabbableElement);
    const arrowNavigator = createArrowNavigator(
      isValidGrabbableElement,
      isNavigableSibling,
      createElementBounds,
    );

    const autoScroller = createAutoScroller(
      pointer,
      () => isDragging(),
      (scrollDelta) => {
        if (isDragRepositioning()) {
          actions.shiftDragStart(scrollDelta.x, scrollDelta.y);
          previousSpaceDragPointerPage.x += scrollDelta.x;
          previousSpaceDragPointerPage.y += scrollDelta.y;
        }
      },
    );

    const isRendererActive = createMemo(() => isInterceptingPage() && !isCopying());

    const grabbedBoxTimeouts = new Map<string, number>();

    const showTemporaryGrabbedBox = (bounds: OverlayBounds, element: Element) => {
      const boxId = generateId("grabbed");
      const createdAt = Date.now();
      const newBox: GrabbedBox = { id: boxId, bounds, createdAt, element };

      actions.addGrabbedBox(newBox);
      pluginRegistry.hooks.onGrabbedBox(bounds, element);

      // Keep the box in the store through the canvas fade-out so its bounds
      // keep tracking the element; once removed, the canvas remnant is
      // orphaned and would freeze at stale coordinates if layout shifts.
      const timeoutId = window.setTimeout(() => {
        grabbedBoxTimeouts.delete(boxId);
        actions.removeGrabbedBox(boxId);
      }, FEEDBACK_DURATION_MS + FADE_DURATION_MS);
      grabbedBoxTimeouts.set(boxId, timeoutId);
    };

    const notifyElementsSelected = async (elements: Element[]): Promise<void> => {
      const elementsPayload: SelectedElementPayload[] = await Promise.all(
        elements.map(async (element) => {
          const source = await resolveSource(element);
          let componentName = source?.componentName ?? null;
          const filePath = source?.filePath;
          const lineNumber = source?.lineNumber ?? undefined;
          const columnNumber = source?.columnNumber ?? undefined;

          if (!componentName) {
            componentName = getComponentDisplayName(element);
          }

          const textContent = isHtmlElement(element)
            ? element.innerText?.slice(0, PREVIEW_TEXT_MAX_LENGTH)
            : undefined;

          return {
            tagName: getTagName(element),
            id: element.id || undefined,
            className: element.getAttribute("class") || undefined,
            textContent,
            componentName: componentName ?? undefined,
            filePath,
            lineNumber,
            columnNumber,
          };
        }),
      );
      if (disposed) return;

      window.dispatchEvent(
        new CustomEvent("react-grab:element-selected", {
          detail: {
            elements: elementsPayload,
          },
        }),
      );
    };

    // Per-label retry entries, registered when a copy fails so the error view's
    // Retry button (and Enter key) can re-run the exact same operation. Grouped
    // instances (a multi-element grab) share one entry whose siblingIds set is
    // the live membership: acknowledging one instance drops it from the set so a
    // later Retry never resurrects a dismissed label.
    const retryCopyByInstanceId = new Map<string, CopyRetryEntry>();

    const labelController = createLabelController(
      actions,
      () => store.labelInstances,
      () => retryCopyByInstanceId.clear(),
      areLabelInstancesShown,
    );

    const resumeHoverAtPointer = () => {
      const position = getPointerPosition();
      if (position && isActivated() && !isAnnotating()) {
        handlePointerMove(position.x, position.y, isShiftKeyHeld());
      }
    };

    let pillDismissPointerId: number | null = null;
    let isPillDismissalShiftPress = false;
    const dismissCompletedLabelsOnPress = (event: PointerEvent) => {
      if (event.isPrimary && event.button === 0) {
        pillDismissPointerId = null;
        isPillDismissalShiftPress = false;
      }
      if (isPaused()) return false;
      if (
        !copiedPill() ||
        isEventFromOverlay(event, "data-react-grab-completion") ||
        isEventFromOverlay(event, "data-react-grab-agent-menu") ||
        isEventFromOverlay(event, "data-react-grab-style-action") ||
        isEventFromOverlay(event, "data-react-grab-specs-panel") ||
        isEventFromOverlay(event, "data-react-grab-spec-value-menu")
      )
        return false;
      const defaultActionId = currentToolbarState()?.defaultAction ?? DEFAULT_ACTION_ID;
      if (
        isActivated() &&
        !isAnnotating() &&
        toolbarActiveActionId() === defaultActionId &&
        event
          .composedPath()
          .some(
            (target) =>
              target instanceof Element &&
              target.getAttribute("data-react-grab-toolbar-action") === defaultActionId,
          )
      )
        return false;
      labelController.dismissCompleted();
      inspect.closeSpecs();
      if (
        !isActivated() ||
        isAnnotating() ||
        isEventFromOverlay(event, "data-react-grab-ignore-events")
      )
        return false;
      const isSelectionPress = event.button === 0 && event.isPrimary;
      if (isSelectionPress) {
        actions.setTouchMode(event.pointerType === "touch");
      }
      resumeHoverAtPointer();
      // Shift is the screenshot tool, so a Shift drag goes on to take the next
      // screenshot once the pill is gone. A Shift click still only dismisses.
      if (isSelectionPress && event.shiftKey && canTakeScreenshot()) {
        isPillDismissalShiftPress = true;
        return false;
      }
      return isSelectionPress;
    };

    const dismissCompletedPills = () => {
      labelController.dismissCompleted();
      inspect.closeSpecs();
      blurFocusedPillPrompt();
      returnFocusToPage();
    };

    const dismissPopoverOnEscape = (event: KeyboardEvent): boolean => {
      if (isKeyboardEventComposing(event)) return false;
      if (overlayDismiss.onEscape(event)) return true;
      if (event.code !== "Escape") return false;
      if (dismissStyleButtonPreview()) {
        consumeEscape(event);
        return true;
      }
      if (hierarchyMenuPosition() === null) return false;
      event.preventDefault();
      event.stopImmediatePropagation();
      clearKeyboardNavigation();
      actions.unfreeze();
      return true;
    };

    const dismissCompletedLabelsOnEscape = (event: KeyboardEvent): boolean => {
      if (event.code !== "Escape" || isKeyboardEventComposing(event) || !copiedPill()) return false;
      if (
        !isActivated() &&
        !isHoldingKeys() &&
        !isCopying() &&
        !isPillPromptEvent(event) &&
        !isEventFromOverlay(event, "data-react-grab-specs-panel")
      ) {
        labelController.dismissCompleted();
        inspect.closeSpecs();
        return false;
      }
      dismissCompletedPills();
      resumeHoverAtPointer();
      return !isDragging();
    };

    const dismissCopyingLabels = (labelInstanceIds: string[]) => {
      for (const labelInstanceId of labelInstanceIds) {
        const labelInstance = store.labelInstances.find(
          (currentInstance) => currentInstance.id === labelInstanceId,
        );
        if (labelInstance?.status !== "copying") continue;
        retryCopyByInstanceId.delete(labelInstanceId);
        labelController.dismissInstance(labelInstanceId);
      }
    };

    const abortCopyOperations = () => {
      copyAbortController.abort();
    };

    const getCopySignal = (): AbortSignal => {
      if (copyAbortController.signal.aborted && !disposed) {
        copyAbortController = new AbortController();
      }
      return copyAbortController.signal;
    };

    const startCopyOperation = (): AbortSignal => {
      abortCopyOperations();
      return getCopySignal();
    };

    const cancelPendingCopies = () => {
      abortCopyOperations();
      pendingCopyMetadataIdentity = null;
      dismissCopyingLabels(
        store.labelInstances
          .filter((labelInstance) => labelInstance.status === "copying")
          .map((labelInstance) => labelInstance.id),
      );
    };

    const attemptClipboardAndLabel = async (
      clipboardOperation: (signal: AbortSignal) => Promise<CopyFlowResult>,
      labelInstanceIds: string[] | null,
      signal: AbortSignal,
    ): Promise<CopyFlowResult> => {
      let copyResult: CopyFlowResult;
      let errorMessage: string | undefined;

      try {
        copyResult = await clipboardOperation(signal);
        if (copyResult.status === "cancelled") return copyResult;
        if (copyResult.status === "failed") errorMessage = "Failed to copy";
      } catch (error) {
        if (signal.aborted) return CANCELLED_COPY_RESULT;
        copyResult = { status: "failed" };
        errorMessage = normalizeErrorMessage(error, "Action failed");
      }

      if (labelInstanceIds) {
        for (const labelInstanceId of labelInstanceIds) {
          if (copyResult.copiedContent !== undefined) {
            labelController.setCopiedContent(
              labelInstanceId,
              copyResult.copiedContent,
              copyResult.copiedMetadata,
            );
          }
          labelController.updateAfterCopy(
            labelInstanceId,
            copyResult.status === "succeeded",
            errorMessage,
          );
        }
      }

      return copyResult;
    };

    const registerCopyRetry = (
      didSucceed: boolean,
      clipboardOperation: (signal: AbortSignal) => Promise<CopyFlowResult>,
      labelInstanceIds: string[],
      shouldDeactivateOnFailure: boolean,
      rerun?: () => void,
    ) => {
      if (didSucceed) {
        for (const labelInstanceId of labelInstanceIds) {
          retryCopyByInstanceId.delete(labelInstanceId);
        }
        return;
      }

      const entry: CopyRetryEntry = {
        operation: clipboardOperation,
        siblingIds: new Set(labelInstanceIds),
        shouldDeactivateOnFailure,
        rerun,
      };
      for (const labelInstanceId of labelInstanceIds) {
        retryCopyByInstanceId.set(labelInstanceId, entry);
      }
    };

    const completeSuccessfulCopy = () => {
      stopShiftMultiSelecting();
      clearKeyboardNavigation();
      actions.completeCopy();
      actions.finishJustCopied();
    };

    const executeCopyOperation = async (
      clipboardOperation: (signal: AbortSignal) => Promise<CopyFlowResult>,
      labelInstanceIds: string[] | null,
      shouldDeactivateOnFailure?: boolean,
      signal: AbortSignal = startCopyOperation(),
    ): Promise<boolean> => {
      if (signal.aborted) return false;
      clearCopyFeedbackCooldown();
      if (current().state !== "copying") {
        actions.startCopy();
      }

      const copyResult = await attemptClipboardAndLabel(
        clipboardOperation,
        labelInstanceIds,
        signal,
      );
      if (copyResult.status === "cancelled") return false;
      const didSucceed = copyResult.status === "succeeded";

      if (labelInstanceIds) {
        registerCopyRetry(
          didSucceed,
          clipboardOperation,
          labelInstanceIds,
          Boolean(shouldDeactivateOnFailure),
        );
        if (didSucceed) startAutomaticScreenshot(labelInstanceIds);
      }

      if (current().state !== "copying") return true;

      if (didSucceed) {
        completeSuccessfulCopy();
        startCopyFeedbackCooldown();
      } else if (shouldDeactivateOnFailure) {
        deactivateRenderer();
      } else {
        // Leave the copying state before clearing the selection: unfreeze is a
        // no-op outside the active state, and staying in copying strands the
        // overlay (progress cursor, dead hover, swallowed activation keys).
        actions.activate();
        actions.unfreeze();
      }
      return true;
    };

    const handleRetryInstance = (instanceId: string) => {
      const entry = retryCopyByInstanceId.get(instanceId);
      if (!entry) return;
      const idsToRetry = [...entry.siblingIds];
      for (const labelInstanceId of idsToRetry) {
        labelController.markRetrying(labelInstanceId);
        retryCopyByInstanceId.delete(labelInstanceId);
      }
      // A screenshot has to re-capture with the overlay still active and the
      // page frozen, as its first attempt did, so it skips the copying state.
      if (entry.rerun) {
        entry.rerun();
        return;
      }
      // Route through the full copy path (not just the clipboard attempt) so a
      // recovered copy runs the same completion side effects as a first-try
      // success: clearing the copying state, resuming hover, and feedback cooldown.
      void executeCopyOperation(entry.operation, idsToRetry, entry.shouldDeactivateOnFailure).then(
        (didComplete) => {
          if (!didComplete) dismissCopyingLabels(idsToRetry);
        },
      );
    };

    // The field comes back once the copy lands, so another prompt can follow:
    // straight away after a plain copy, and after a moment of "Copied with
    // prompt" feedback after a prompt.
    const restorePillPrompt = (instanceId: string, promptTarget: PromptCopyTarget) => {
      const instance = store.labelInstances.find(
        (labelInstance) => labelInstance.id === instanceId,
      );
      if (instance?.status !== "copied" || instance.promptTarget) return;
      actions.patchLabelInstance(instanceId, {
        promptTarget,
        statusText: instance.thumbnailUrl ? COMBINED_IMAGE_COPIED_STATUS_TEXT : undefined,
      });
    };

    const recopyLabelElements = (instanceId: string, prompt?: string) => {
      actions.relinkLiveElements();
      const instance = store.labelInstances.find(
        (labelInstance) => labelInstance.id === instanceId,
      );
      if (instance?.status !== "copied" || !instance.promptTarget) return;
      const promptTarget = getConnectedPromptTarget(instance.promptTarget);
      if (!promptTarget) {
        actions.patchLabelInstance(instanceId, { promptTarget: undefined });
        return;
      }
      labelController.cancelScreenshotCapture(instanceId);
      labelController.startPromptCopy(instanceId, prompt ? PROMPT_COPIED_STATUS_TEXT : undefined);
      runLabeledCopy({
        primaryElement: promptTarget.primaryElement,
        targetElements: promptTarget.elements,
        labelInstanceIds: [instanceId],
        extraPrompt: prompt,
        onComplete: () => {
          if (!prompt) {
            restorePillPrompt(instanceId, promptTarget);
            return;
          }
          window.setTimeout(() => {
            if (!disposed) restorePillPrompt(instanceId, promptTarget);
          }, PROMPT_COPIED_FEEDBACK_MS);
        },
      });
    };

    const handleSubmitPromptInstance = (instanceId: string, prompt: string) =>
      recopyLabelElements(instanceId, prompt);

    const handleCopyElementInstance = (instanceId: string) => recopyLabelElements(instanceId);

    const handleAcknowledgeErrorInstance = (instanceId: string) => {
      retryCopyByInstanceId.get(instanceId)?.siblingIds.delete(instanceId);
      retryCopyByInstanceId.delete(instanceId);
      labelController.dismissInstance(instanceId);
    };

    const copyResolvedElements = (
      elements: Element[],
      signal: AbortSignal,
      extraPrompt?: string,
      resolvedComponentName?: string,
    ) => {
      const firstElement = elements[0];
      const componentName =
        resolvedComponentName ?? (firstElement ? getComponentDisplayName(firstElement) : null);
      const tagName = firstElement ? getTagName(firstElement) : null;
      const elementName = componentName ?? tagName ?? undefined;

      labelController.cancelScreenshotCaptures();
      return runCopyFlow(
        {
          getContent: pluginRegistry.store.options.getContent,
          componentName: elementName,
          maxContextLines: pluginRegistry.store.options.maxContextLines,
          signal,
        },
        pluginRegistry.hooks,
        elements,
        extraPrompt,
      );
    };

    const copyElementsToClipboard = async (
      targetElements: Element[],
      extraPrompt?: string,
      resolvedComponentName?: string,
      signal: AbortSignal = getCopySignal(),
    ): Promise<CopyFlowResult> => {
      if (targetElements.length === 0 || signal.aborted) return CANCELLED_COPY_RESULT;

      const unhandledElements: Element[] = [];
      const pendingResults: Promise<boolean>[] = [];
      for (const element of targetElements) {
        const { wasIntercepted, pendingResult } = pluginRegistry.hooks.onElementSelect(element);
        if (!wasIntercepted) {
          unhandledElements.push(element);
        }
        if (pendingResult) {
          pendingResults.push(pendingResult);
        }
        if (pluginRegistry.store.theme.grabbedBoxes.enabled) {
          showTemporaryGrabbedBox(createElementBounds(element), element);
        }
      }
      await waitUntilNextFrame();
      if (signal.aborted) return CANCELLED_COPY_RESULT;

      let copyResult: CopyFlowResult | undefined;
      if (unhandledElements.length > 0) {
        copyResult = await copyResolvedElements(
          unhandledElements,
          signal,
          extraPrompt,
          resolvedComponentName,
        );
        if (copyResult.status === "cancelled") return copyResult;
      }
      if (pendingResults.length > 0) {
        const results = await racePromiseWithAbort(Promise.all(pendingResults), signal);
        if (results === ABORTED_PROMISE_RESULT) {
          return copyResult?.status === "succeeded" ? copyResult : CANCELLED_COPY_RESULT;
        }
        if (!results.every(Boolean)) {
          throw new CopyFailedError();
        }
      }
      if (signal.aborted && !copyResult) return CANCELLED_COPY_RESULT;
      void notifyElementsSelected(targetElements).catch((error) => {
        reportRecoverableError(
          new RecoverableError("Element selection notification failed", error),
        );
      });
      return copyResult ?? { status: "succeeded" };
    };

    const runLabeledCopy = (copy: LabeledCopyOptions) => {
      const signal = startCopyOperation();
      const metadataIdentity = {};
      let didStartCopyOperation = false;
      pendingCopyMetadataIdentity = metadataIdentity;
      void getNearestComponentName(copy.primaryElement)
        .then(async (componentName) => {
          if (signal.aborted || pendingCopyMetadataIdentity !== metadataIdentity) {
            dismissCopyingLabels(copy.labelInstanceIds);
            return;
          }
          pendingCopyMetadataIdentity = null;
          didStartCopyOperation = true;
          const didComplete = await executeCopyOperation(
            (copySignal) =>
              copyElementsToClipboard(
                copy.targetElements,
                copy.extraPrompt,
                componentName ?? undefined,
                copySignal,
              ),
            copy.labelInstanceIds.length > 0 ? copy.labelInstanceIds : null,
            copy.shouldDeactivateOnFailure,
            signal,
          );
          if (didComplete) {
            copy.onComplete?.();
          } else {
            dismissCopyingLabels(copy.labelInstanceIds);
          }
        })
        .catch((error) => {
          if (signal.aborted) {
            dismissCopyingLabels(copy.labelInstanceIds);
            return;
          }
          if (
            disposed ||
            (!didStartCopyOperation && pendingCopyMetadataIdentity !== metadataIdentity)
          )
            return;
          reportRecoverableError(new RecoverableError("Copy operation failed", error));
          const normalizedMessage = normalizeErrorMessage(error, "Action failed");
          for (const labelInstanceId of copy.labelInstanceIds) {
            labelController.updateAfterCopy(labelInstanceId, false, normalizedMessage);
          }
          if (copy.labelInstanceIds.length > 0) {
            registerCopyRetry(
              false,
              (retrySignal) =>
                getNearestComponentName(copy.primaryElement).then((componentName) => {
                  if (retrySignal.aborted) return CANCELLED_COPY_RESULT;
                  return copyElementsToClipboard(
                    copy.targetElements,
                    copy.extraPrompt,
                    componentName ?? undefined,
                    retrySignal,
                  );
                }),
              copy.labelInstanceIds,
              Boolean(copy.shouldDeactivateOnFailure),
            );
          }
          if (current().state === "copying") {
            if (copy.shouldDeactivateOnFailure) {
              deactivateRenderer();
            } else {
              actions.activate();
              actions.unfreeze();
            }
          }
        })
        .finally(() => {
          if (pendingCopyMetadataIdentity === metadataIdentity) {
            pendingCopyMetadataIdentity = null;
          }
        });
    };

    const [shouldFocusPromptAfterEnter, setShouldFocusPromptAfterEnter] = createSignal(false);

    const performCopyWithLabel = (options: CopyWithLabelOptions) => {
      setShouldFocusPromptAfterEnter(Boolean(options.shouldFocusPrompt));
      const {
        element,
        cursorX,
        selectedElements,
        extraPrompt,
        shouldDeactivateOnFailure,
        onComplete,
        dragRect: passedDragRect,
      } = options;

      const allTargetElements = selectedElements ?? [element];
      const dragRect = passedDragRect ?? store.frozenDragRect;
      const isMultiSelect = allTargetElements.length > 1;

      // Reuse the live selection-box bounds when copying the currently-selected
      // element: the selectionBounds memo already holds them (computed during the
      // overlay render and cached until the next viewport change). Re-measuring
      // via createElementBounds() here instead forces a full-document style/layout
      // recalc — ~85ms on large apps — because the freeze stylesheet has dirtied
      // style since the box was last measured. Falls back to a fresh measure when
      // copying an element that isn't the current selection (e.g. a plugin action).
      const reusableSelectionBounds =
        !isMultiSelect && element === selectionElement() ? selectionBounds() : undefined;
      const labelBounds =
        dragRect && isMultiSelect
          ? createBoundsFromDragRect(dragRect)
          : (reusableSelectionBounds ?? createElementBounds(element));

      const labelCursorX = isMultiSelect ? labelBounds.x + labelBounds.width / 2 : cursorX;

      const tagName = getTagName(element);
      clearCopyFeedbackCooldown();
      actions.startCopy();

      const labelInstanceId = tagName
        ? labelController.createInstance(labelBounds, tagName, undefined, "copying", {
            element,
            mouseX: labelCursorX,
            elements: selectedElements,
            selectionPageRect: dragRect && isMultiSelect ? { ...dragRect } : undefined,
            promptTarget:
              extraPrompt === undefined
                ? { primaryElement: element, elements: allTargetElements }
                : undefined,
          })
        : null;

      runLabeledCopy({
        primaryElement: element,
        targetElements: allTargetElements,
        labelInstanceIds: labelInstanceId ? [labelInstanceId] : [],
        extraPrompt,
        shouldDeactivateOnFailure,
        onComplete,
      });
    };

    const performCopyWithPerElementLabels = (options: {
      shouldFocusPrompt?: boolean;
      elements: Element[];
      labelEntries: Array<{
        element: Element;
        tagName: string;
        componentName?: string;
        mouseX?: number;
      }>;
      shouldDeactivateOnFailure?: boolean;
      onComplete?: () => void;
    }) => {
      setShouldFocusPromptAfterEnter(Boolean(options.shouldFocusPrompt));
      const { elements, labelEntries, shouldDeactivateOnFailure, onComplete } = options;
      const primaryElement = elements[0];

      clearCopyFeedbackCooldown();
      actions.startCopy();

      const labelInstanceIds = labelController.createPerElementInstances(labelEntries, "copying", {
        target: { primaryElement, elements },
        pointer: pointer(),
      });

      runLabeledCopy({
        primaryElement,
        targetElements: elements,
        labelInstanceIds,
        shouldDeactivateOnFailure,
        onComplete,
      });
    };

    const targetElement = createMemo(() => {
      void viewportVersion();
      if (
        !isRendererActive() ||
        isAnnotating() ||
        isDraggingBeyondThreshold() ||
        isSelectionInteractionLocked()
      )
        return null;
      const pill = copiedPill();
      const element = pill ? pill.element : store.detectedElement;
      if (!isElementConnected(element)) return null;
      return element;
    });

    const effectiveElement = createMemo(
      () => store.frozenElement || (isFrozenPhase() ? null : targetElement()),
    );

    // The hierarchy dropdown appears while keyboard-navigating a frozen
    // selection (arrow keys / Tab), and — for on-demand inspection — for the
    // hovered element whenever Shift is held. It is suppressed in the modes
    // where it would be noise or would intercept input (prompt, shift
    // multi-select, copying, an open popover, or a pending mouse-handoff).
    const hierarchySourceElement = createMemo(() => {
      if (!isActivated()) return null;
      if (isPromptMode() || isShiftMultiSelecting() || isCopying()) return null;
      if (isAnyPopoverOpen()) return null;
      if (isAnnotating()) return null;
      // The tree follows an arrow-key selection: Up and Down walk the element's
      // ancestors and children with the tree open beside them. It is not shown
      // for every frozen element, so it stays hidden during a drag-marquee
      // selection or after a mouse copy that leaves the overlay up.
      return keyboardSelection.selectedElement();
    });

    const hierarchyEntries = createMemo<HierarchyEntry[]>(() => {
      const source = hierarchySourceElement();
      return source
        ? buildElementHierarchy(source, isValidGrabbableElement, isNavigableSibling)
        : [];
    });
    const hierarchyActiveIndex = createMemo(() => {
      const source = hierarchySourceElement();
      if (!source) return 0;
      return Math.max(
        0,
        hierarchyEntries().findIndex((entry) => entry.element === source),
      );
    });
    const hasHierarchySource = createMemo(() => hierarchySourceElement() !== null);

    createEffect(() => {
      const element = store.detectedElement;
      if (!element) return;
      let remainingRelinkGraceAttempts = ELEMENT_RELINK_GRACE_ATTEMPTS;

      const intervalId = setInterval(() => {
        // The hovered node can be swapped out by a re-render the freeze didn't
        // catch (e.g. a dangerouslySetInnerHTML block re-highlighting). Fiber
        // recovery is attempted on demand here because the bounds-recalc
        // interval — the periodic relink owner — only runs while the overlay is
        // active; if recovery can't relink it, re-detect under the pointer so
        // the selection latches onto its replacement instead of vanishing.
        if (!isElementConnected(store.detectedElement)) {
          actions.relinkLiveElements();
        }
        if (!isElementConnected(store.detectedElement)) {
          if (remainingRelinkGraceAttempts > 0) {
            remainingRelinkGraceAttempts -= 1;
            return;
          }
          redetectElementUnderPointer();
        }
      }, BOUNDS_RECALC_INTERVAL_MS);

      onCleanup(() => clearInterval(intervalId));
    });

    createEffect(
      on(effectiveElement, (element) => {
        if (componentNameDebounceTimerId !== null) {
          clearTimeout(componentNameDebounceTimerId);
          componentNameDebounceTimerId = null;
        }

        if (!element) {
          setDebouncedElementForComponentName(null);
          return;
        }

        componentNameDebounceTimerId = window.setTimeout(() => {
          componentNameDebounceTimerId = null;
          setDebouncedElementForComponentName(element);
        }, COMPONENT_NAME_DEBOUNCE_MS);
      }),
    );

    onCleanup(() => {
      if (componentNameDebounceTimerId !== null) {
        clearTimeout(componentNameDebounceTimerId);
        componentNameDebounceTimerId = null;
      }
    });

    createEffect(() => {
      const elements = isPaused() ? [] : store.frozenElements;
      const cleanup = freezeAnimations(elements);
      onCleanup(cleanup);
    });

    createEffect(
      on(isInterceptingPage, (intercepting) => {
        if (!intercepting) return;
        if (!pluginRegistry.store.options.freezeReactUpdates) return;
        const unfreezeUpdates = freezeUpdates();
        onCleanup(unfreezeUpdates);
      }),
    );

    // In touch mode during a drag, effectiveElement() is null because pointer
    // events are captured by the drag handler. We fall back to detectedElement,
    // which was stored before the drag started.
    const getSelectionElement = (): Element | undefined => {
      if (store.isTouchMode && isDragging()) {
        const detected = store.detectedElement;
        if (!isElementConnected(detected) || isRootElement(detected)) return undefined;
        return detected;
      }
      const element = effectiveElement();
      if (!element || isRootElement(element)) return undefined;
      return element;
    };

    const selectionElement = createMemo(() => getSelectionElement());

    const isSelectionElementVisible = (): boolean => {
      const element = selectionElement();
      if (!element) return false;
      if (store.isTouchMode && isDragging()) {
        return isRendererActive();
      }
      return isRendererActive() && !isDraggingBeyondThreshold();
    };

    const frozenElementBoundsAccessors = mapArray(
      () => store.frozenElements,
      (element) =>
        createMemo(() => {
          void viewportVersion();
          return createElementBounds(element);
        }),
    );

    const frozenElementsBounds = createMemo((): OverlayBounds[] => {
      const frozenElements = store.frozenElements;
      if (frozenElements.length === 0) return [];

      const dragRect = store.frozenDragRect;
      if (dragRect && frozenElements.length > 1) {
        return [createBoundsFromDragRect(dragRect)];
      }

      return frozenElementBoundsAccessors().map((readBounds) => readBounds());
    });

    const pendingShiftSelectionElement = createMemo((): Element | null => {
      if (!isShiftMultiSelecting()) return null;
      if (store.pendingCommentMode || isPendingToolbarSelection()) return null;

      const element = store.detectedElement;
      if (!isElementConnected(element)) return null;
      if (isRootElement(element)) return null;
      if (store.frozenElements.includes(element)) return null;

      return element;
    });

    const pendingShiftSelectionBounds = createMemo((): OverlayBounds | undefined => {
      void viewportVersion();
      const element = pendingShiftSelectionElement();
      if (!element) return undefined;
      return createElementBounds(element);
    });

    const selectionBounds = createMemo((): OverlayBounds | undefined => {
      void viewportVersion();

      const frozenElements = store.frozenElements;
      if (frozenElements.length > 0) {
        const frozenBounds = frozenElementsBounds();
        if (frozenElements.length === 1) {
          const firstBounds = frozenBounds[0];
          if (firstBounds) return firstBounds;
        }
        const dragRect = store.frozenDragRect;
        if (dragRect) {
          const dragBounds = frozenBounds[0];
          return dragBounds ?? createBoundsFromDragRect(dragRect);
        }
        return createFlatOverlayBounds(combineBounds(frozenBounds));
      }

      const element = selectionElement();
      if (!element) return undefined;
      return createElementBounds(element);
    });

    const toPageCoordinates = (clientX: number, clientY: number) => ({
      pageX: clientX + window.scrollX,
      pageY: clientY + window.scrollY,
    });

    const calculateDragDistance = (endX: number, endY: number) => {
      const { pageX: endPageX, pageY: endPageY } = toPageCoordinates(endX, endY);

      return {
        x: Math.abs(endPageX - store.dragStart.x),
        y: Math.abs(endPageY - store.dragStart.y),
      };
    };

    const calculateDragRectangle = (endX: number, endY: number) => {
      const { pageX: endPageX, pageY: endPageY } = toPageCoordinates(endX, endY);

      const dragPageX = Math.min(store.dragStart.x, endPageX);
      const dragPageY = Math.min(store.dragStart.y, endPageY);
      const dragWidth = Math.abs(endPageX - store.dragStart.x);
      const dragHeight = Math.abs(endPageY - store.dragStart.y);

      return {
        x: dragPageX - window.scrollX,
        y: dragPageY - window.scrollY,
        width: dragWidth,
        height: dragHeight,
      };
    };

    const isSpaceActivationKey = (event: KeyboardEvent) =>
      event.code === "Space" || event.key === " ";

    const startSpaceDragRepositioning = () => {
      if (!isDraggingBeyondThreshold() || isDragRepositioning()) return;
      previousSpaceDragPointerPage.x = pointer().x + window.scrollX;
      previousSpaceDragPointerPage.y = pointer().y + window.scrollY;
      actions.startDragReposition();
    };

    const stopSpaceDragRepositioning = () => {
      actions.stopDragReposition();
    };

    const dragBounds = createMemo((): OverlayBounds | undefined => {
      void viewportVersion();

      if (!isDraggingBeyondThreshold()) return undefined;

      const drag = calculateDragRectangle(pointer().x, pointer().y);

      return createFlatOverlayBounds(drag);
    });

    // Membership (which elements the marquee covers) is the expensive half:
    // getElementsInDrag hit-tests up to ~100 sample points and validates every
    // candidate. It must NOT subscribe to viewportVersion — the 100ms bounds
    // interval bumps that signal while a drag is held still, which re-ran the
    // full sampling pass per tick and saturated the main thread on dense DOMs.
    // scrollVersion only changes on real scroll/resize, when content actually
    // moves under the marquee.
    const dragPreviewElements = createMemo((): Element[] => {
      void scrollVersion();

      if (!isDraggingBeyondThreshold() || isScreenshotMode()) return [];

      const pointer = dragPreviewPointer();
      if (!pointer) return [];

      const drag = calculateDragRectangle(pointer.x, pointer.y);
      const computationStartTimestampMs = performance.now();
      const elements = getElementsInDrag(drag, pointer, isValidGrabbableElement);
      lastDragPreviewComputationDurationMs = performance.now() - computationStartTimestampMs;
      return elements;
    });

    const dragPreviewBounds = createMemo((): OverlayBounds[] => {
      void viewportVersion();
      return dragPreviewElements().map((element) => createElementBounds(element));
    });

    const selectionBoundsMultiple = createMemo((): OverlayBounds[] => {
      const previewBounds = dragPreviewBounds();
      if (previewBounds.length > 0) {
        return previewBounds;
      }
      const pendingBounds = pendingShiftSelectionBounds();
      if (pendingBounds) {
        return [...frozenElementsBounds(), pendingBounds];
      }
      return frozenElementsBounds();
    });

    const allFrozenLabelEntryAccessors = mapArray(
      () => store.frozenElements,
      (element) => {
        const tagName = getTagName(element) || "element";
        const componentName = getComponentDisplayName(element) ?? undefined;
        return {
          read: createMemo<FrozenLabelEntry | null>(() => {
            void viewportVersion();
            if (!isElementConnected(element)) return null;
            const bounds = createElementBounds(element);
            const anchorRatio = shiftSelectionLabelAnchorRatioByElement.get(element);
            const mouseX =
              anchorRatio === undefined ? undefined : bounds.x + bounds.width * anchorRatio;
            return { tagName, componentName, bounds, mouseX };
          }),
        };
      },
    );

    const visibleFrozenLabelEntryAccessors = createMemo((): FrozenLabelEntryAccessor[] => {
      if (isPromptMode() || store.frozenElements.length < 2) return [];
      const entryAccessors: FrozenLabelEntryAccessor[] = [];
      for (const entryAccessor of allFrozenLabelEntryAccessors()) {
        if (entryAccessor.read() !== null) entryAccessors.push(entryAccessor);
      }
      return entryAccessors;
    });

    const pendingShiftPreviewEntry = createMemo((): FrozenLabelEntry | null => {
      if (isPromptMode()) return null;
      const element = pendingShiftSelectionElement();
      if (!element) return null;
      void viewportVersion();
      const tagName = getTagName(element) || "element";
      const componentName = getComponentDisplayName(element) ?? undefined;
      const bounds = createElementBounds(element);
      return { tagName, componentName, bounds, mouseX: pointer().x };
    });

    const cursorPosition = createMemo(() => {
      if (isCopying() || isPromptMode()) {
        void viewportVersion();
        const element = store.frozenElement || targetElement();
        if (element) {
          const center = getBoundsCenter(createElementBounds(element));
          return {
            x: center.x + store.copyOffsetFromCenterX,
            y: store.copyStart.y,
          };
        }
        return {
          x: store.copyStart.x,
          y: store.copyStart.y,
        };
      }
      return {
        x: pointer().x,
        y: pointer().y,
      };
    });

    const shiftSelectionLabelMouseX = createMemo((): number | undefined => {
      if (!isShiftMultiSelecting()) return undefined;
      if (store.frozenElements.length !== 1) return undefined;
      void viewportVersion();

      const element = store.frozenElements[0];
      if (!isElementConnected(element)) return undefined;

      const anchorRatio = shiftSelectionLabelAnchorRatioByElement.get(element);
      if (anchorRatio === undefined) return undefined;

      const bounds = createElementBounds(element);
      return bounds.x + bounds.width * anchorRatio;
    });

    createEffect(
      on(
        () => [targetElement(), store.lastGrabbedElement] as const,
        ([currentElement, lastElement]) => {
          if (lastElement && currentElement && lastElement !== currentElement) {
            actions.setLastGrabbed(null);
          }
          if (currentElement) {
            pluginRegistry.hooks.onElementHover(currentElement);
          }
        },
      ),
    );

    createEffect(
      on(
        () => targetElement(),
        (element) => {
          const currentVersion = ++selectionSourceRequestVersion;

          const clearSource = () => {
            if (selectionSourceRequestVersion === currentVersion) {
              actions.setSelectionSource(null, null);
            }
          };

          if (!element) {
            clearSource();
            return;
          }

          resolveSource(element)
            .then((source) => {
              if (selectionSourceRequestVersion !== currentVersion) return;
              if (!source) {
                clearSource();
                return;
              }
              actions.setSelectionSource(source.filePath, source.lineNumber);
            })
            .catch(() => {
              if (selectionSourceRequestVersion === currentVersion) {
                actions.setSelectionSource(null, null);
              }
            });
        },
      ),
    );

    const publicGrabbedBoxes = createMemo(() =>
      store.grabbedBoxes.map((box) => ({
        id: box.id,
        bounds: box.bounds,
        createdAt: box.createdAt,
      })),
    );

    const publicLabelInstances = createMemo(() =>
      store.labelInstances.map((instance) => ({
        id: instance.id,
        status: instance.status,
        tagName: instance.tagName,
        componentName: instance.componentName,
        createdAt: instance.createdAt,
      })),
    );

    const derivedStateForHook = createMemo(() => {
      const active = isActivated();
      const dragging = isDragging();
      const copying = isCopying();
      const inputMode = isPromptMode();
      const target = targetElement();
      const drag = dragBounds();
      const themeEnabled = pluginRegistry.store.theme.enabled;
      const selectionBoxEnabled = pluginRegistry.store.theme.selectionBox.enabled;
      const dragBoxEnabled = pluginRegistry.store.theme.dragBox.enabled;
      const draggingBeyondThreshold = isDraggingBeyondThreshold();
      const effectiveTarget = effectiveElement();
      const justCopied = didJustCopy();

      const isSelectionBoxVisible = Boolean(
        themeEnabled &&
        selectionBoxEnabled &&
        active &&
        !copying &&
        !justCopied &&
        !dragging &&
        effectiveTarget != null,
      );
      const isDragBoxVisible = Boolean(
        themeEnabled && dragBoxEnabled && active && !copying && draggingBeyondThreshold,
      );

      return {
        isActive: active,
        isDragging: dragging,
        isCopying: copying,
        isPromptMode: inputMode,
        isSelectionBoxVisible,
        isDragBoxVisible,
        targetElement: target,
        dragBounds: drag ? { x: drag.x, y: drag.y, width: drag.width, height: drag.height } : null,
        grabbedBoxes: [...publicGrabbedBoxes()],
        labelInstances: [...publicLabelInstances()],
        selectionFilePath: store.selectionFilePath,
        toolbarState: currentToolbarState(),
      };
    });

    createEffect(
      on(derivedStateForHook, (state) => {
        pluginRegistry.hooks.onStateChange(state);
      }),
    );

    createEffect(
      on(
        () => {
          const inputMode = isPromptMode();
          return {
            inputMode,
            position: inputMode ? pointer() : untrack(pointer),
            target: inputMode ? targetElement() : untrack(targetElement),
          };
        },
        ({ inputMode, position, target }) => {
          pluginRegistry.hooks.onPromptModeChange(inputMode, {
            x: position.x,
            y: position.y,
            targetElement: target,
          });
        },
      ),
    );

    createEffect(
      on(
        () => [selectionVisible(), selectionBounds(), targetElement()] as const,
        ([visible, bounds, element]) => {
          pluginRegistry.hooks.onSelectionBox(Boolean(visible), bounds ?? null, element);
        },
      ),
    );

    createEffect(
      on(
        () => [dragVisible(), dragBounds()] as const,
        ([visible, bounds]) => {
          pluginRegistry.hooks.onDragBox(Boolean(visible), bounds ?? null);
        },
      ),
    );

    createEffect(
      on(
        () => {
          const visible = labelVisible();
          return [
            visible,
            labelVariant(),
            visible ? cursorPosition() : untrack(cursorPosition),
            visible ? targetElement() : untrack(targetElement),
            store.selectionFilePath,
            store.selectionLineNumber,
          ] as const;
        },
        ([visible, variant, position, element, filePath, lineNumber]) => {
          pluginRegistry.hooks.onElementLabel(visible, variant, {
            x: position.x,
            y: position.y,
            content: "",
            element: element ?? undefined,
            tagName: element ? getTagName(element) || undefined : undefined,
            filePath: filePath ?? undefined,
            lineNumber: lineNumber ?? undefined,
          });
        },
      ),
    );

    const toolCursor = createMemo(() => {
      if (IS_DEMO || isPaused()) return null;
      if (isCopying()) return "progress";
      if (isScreenshotMode()) return SCREENSHOT_TOOL_CURSOR;
      return isActivated() && !isPromptMode()
        ? getAnnotationToolCursor(inspect.annotationTool())
        : null;
    });

    const registerCursorDocument = (cursorDocument: Document) =>
      createRoot((disposeCursor) => {
        let cursorStyleElement: HTMLStyleElement | undefined;
        createEffect(() => {
          const cursor = toolCursor();
          if (!cursor) {
            cursorStyleElement?.remove();
            cursorStyleElement = undefined;
          } else if (cursorDocument.head) {
            const rule = `* { cursor: ${cursor} !important; }`;
            if (cursorStyleElement) cursorStyleElement.textContent = rule;
            else
              cursorStyleElement = createStyleElement(
                "data-react-grab-cursor",
                rule,
                cursorDocument,
              );
          }
        });
        onCleanup(() => cursorStyleElement?.remove());
        return disposeCursor;
      });

    onCleanup(registerCursorDocument(document));

    const activateRenderer = () => {
      const wasInHoldingState = isHoldingKeys();
      actions.activate();
      if (!wasInHoldingState) {
        pluginRegistry.hooks.onActivate();
      }
    };

    const returnFocusToPage = (
      previousFocused = store.previouslyFocusedElement ?? preservedPillPromptFocusTarget,
    ) => {
      preservedPillPromptFocusTarget = null;
      // Calling .focus() forces a synchronous focus event dispatch and a style
      // recalc. Skip it when the target is <body> or already the active
      // element — both cases produce no observable focus change but were
      // previously paying the recalc cost on every deactivate.
      if (
        isHtmlElement(previousFocused) &&
        previousFocused !== document.body &&
        previousFocused !== document.activeElement &&
        isElementConnected(previousFocused)
      ) {
        // preventScroll: restoring focus must not scroll the previously-focused
        // element into view — that jumps the page when the user grabbed
        // something after scrolling away from it.
        previousFocused.focus({ preventScroll: true });
      }
    };

    const deactivateRenderer = (shouldPreservePillPromptFocus = false) => {
      clearCopyFeedbackCooldown();
      cancelPendingCopies();
      isToggleShortcutPressed = false;
      const wasDragging = isDragging();
      const previousFocused = store.previouslyFocusedElement;
      if (shouldPreservePillPromptFocus) preservedPillPromptFocusTarget = previousFocused;
      stopSpaceDragRepositioning();
      isShiftCommitDeferredByPause = false;
      batch(() => {
        setIsPauseKeyHeld(false);
        actions.deactivate();
        inspect.closeSpecs();
      });
      dismissToolbarMenu();
      stopShiftMultiSelecting();
      clearKeyboardNavigation();
      keyboardSelection.clear();
      setPendingToolbarActionId(null);
      inspect.selectTool("grab");
      didAnnotationToolActivate = false;
      if (wasDragging) {
        restoreHostBodyStyle("userSelect");
        clearDragPreview();
      }
      if (keydownSpamTimerId) window.clearTimeout(keydownSpamTimerId);
      autoScroller.stop();
      if (!shouldPreservePillPromptFocus) {
        blurFocusedPillPrompt();
        returnFocusToPage(previousFocused);
      }
      pluginRegistry.hooks.onDeactivate();
    };

    const releaseHoldSession = () => deactivateRenderer(Boolean(getFocusedPillPrompt()));

    const forceDeactivateAll = () => {
      if (isHoldingKeys()) {
        actions.releaseHold();
      }
      if (isActivated() || isCopying()) {
        deactivateRenderer();
      } else {
        cancelPendingCopies();
      }
      clearCopyFeedbackCooldown();
    };

    const toggleActivate = () => {
      actions.setWasActivatedByToggle(true);
      activateRenderer();
    };

    const handleInputSubmit = () => {
      const frozenElements = [...store.frozenElements];
      const element = store.frozenElement || targetElement();
      const prompt = isPromptMode() ? store.inputText.trim() : "";

      if (!element) {
        deactivateRenderer();
        return;
      }

      const elements = frozenElements.length > 0 ? frozenElements : [element];

      const currentSelectionBounds = elements.map((selectedElement) =>
        createElementBounds(selectedElement),
      );
      const firstBounds = currentSelectionBounds[0];
      const { x: currentX, y: currentY } = getBoundsCenter(firstBounds);
      const labelPositionX = currentX + store.copyOffsetFromCenterX;

      actions.setPointer({ x: currentX, y: currentY });
      actions.exitPromptMode();
      actions.clearInputText();

      performCopyWithLabel({
        element,
        cursorX: labelPositionX,
        selectedElements: elements,
        extraPrompt: prompt || undefined,
        shouldDeactivateOnFailure: true,
      });
    };

    const handleInputCancel = () => {
      if (!isPromptMode()) return;

      if (isPendingDismiss()) {
        actions.clearInputText();
        deactivateRenderer();
        return;
      }

      actions.setPendingDismiss(true);
      setSelectionLabelShakeCount((count) => count + 1);
    };

    const handleConfirmDismiss = () => {
      actions.clearInputText();
      deactivateRenderer();
    };

    const handleCancelDismiss = () => {
      actions.setPendingDismiss(false);
    };

    const clearPendingToolbarSelection = () => {
      actions.setPendingCommentMode(false);
      setPendingToolbarActionId(null);
    };

    const runActionForCurrentSelection = (actionId: string): boolean => {
      const element = store.frozenElement || targetElement();
      if (!element) return false;

      const position = { x: pointer().x, y: pointer().y };
      const action = pluginRegistry.store.actions.find(
        (registeredAction) => registeredAction.id === actionId,
      );
      const context = buildImmediateActionContext(element, position);
      if (action && !resolveActionEnabled(action, context)) return false;
      actions.clearInputText();
      actions.exitPromptMode();
      clearPendingToolbarSelection();
      executeActionOrCopy(action, context);
      return true;
    };

    const handleActivateAction = (actionId: string) => {
      if (isCopying()) {
        deactivateRenderer();
        return;
      }
      if (isActivated()) {
        // While still choosing an element, clicking a different action switches
        // the pending action in place instead of tearing down selection mode;
        // clicking the already-active action toggles selection off.
        if (toolbarActiveActionId() !== actionId) {
          if (isPromptMode()) {
            if (runActionForCurrentSelection(actionId)) return;
            deactivateRenderer();
            return;
          }
          actions.setPendingCommentMode(false);
          setPendingToolbarActionId(actionId);
          return;
        }
        deactivateRenderer();
        return;
      }
      if (!isEnabled()) return;
      setPendingToolbarActionId(actionId);
      toggleActivate();
    };

    // Grab stays active when it is picked back up: whatever activated the
    // overlay for the pen or text tool, the page is now being inspected.
    const selectGrabTool = () => {
      inspect.selectTool("grab");
      didAnnotationToolActivate = false;
    };

    const cycleSelectionTool = (direction: ToolCycleDirection) => {
      const nextTool = getCycledSelectionTool(inspect.annotationTool(), direction);
      if (nextTool === "grab") {
        selectGrabTool();
        return;
      }
      handleSelectAnnotationTool(nextTool);
    };

    const handleToggleActive = () => {
      if (isAnnotating()) {
        selectGrabTool();
        return;
      }
      handleActivateAction(currentToolbarState()?.defaultAction ?? DEFAULT_ACTION_ID);
    };

    const handleSelectAnnotationTool = (tool: AnnotationTool) => {
      if (!isEnabled() || isCopying()) return;
      if (inspect.annotationTool() === tool) {
        // Putting Move down goes back to the drawing tool it was picked up
        // from, so moving a drawing never costs the tool in hand.
        const toolBeforeEdit = inspect.getToolBeforeEdit();
        if (tool === "edit" && toolBeforeEdit !== "grab") {
          inspect.selectTool(toolBeforeEdit);
          return;
        }
        // Putting the tool down leaves things as they were found: back to an
        // inactive page if picking it up was what activated React Grab,
        // otherwise back to selecting elements.
        if (didAnnotationToolActivate) {
          deactivateRenderer();
        } else {
          inspect.selectTool("grab");
        }
        return;
      }
      if (isPromptMode()) handleInputCancel();
      dismissToolbarMenu();
      inspect.selectTool(tool);
      if (!isActivated()) {
        didAnnotationToolActivate = true;
        toggleActivate();
      }
    };

    const defaultToolbarActionLabel = () => {
      const defaultActionId = currentToolbarState()?.defaultAction ?? DEFAULT_ACTION_ID;
      return (
        pluginRegistry.store.actions.find((action) => action.id === defaultActionId)?.label ??
        "Copy"
      );
    };

    const enterCommentModeForElement = (element: Element, positionX: number, positionY: number) => {
      clearPendingToolbarSelection();
      actions.clearInputText();
      actions.enterPromptMode({ x: positionX, y: positionY }, element);
    };

    const runPendingDefaultAction = (element: Element, position: Position) => {
      const actionId = pendingToolbarActionId();
      const action = pluginRegistry.store.actions.find(
        (registeredAction) => registeredAction.id === actionId,
      );
      if (!action) clearPendingToolbarSelection();
      const context = buildImmediateActionContext(element, position);
      executeActionOrCopy(action, context);
    };

    const handleComment = () => {
      if (!isEnabled()) return;

      const isAlreadyInCommentMode = isActivated() && isCommentMode();
      if (isAlreadyInCommentMode) {
        deactivateRenderer();
        return;
      }

      actions.setPendingCommentMode(true);
      if (!isActivated()) {
        toggleActivate();
      }
    };

    const handlePointerMove = (clientX: number, clientY: number, isShiftHeld: boolean) => {
      const shouldTrackPendingShiftSelection =
        isShiftHeld &&
        isShiftMultiSelecting() &&
        !isDragging() &&
        !store.pendingCommentMode &&
        !isPendingToolbarSelection();

      if (isElementDetectionBlocked() || (isFrozenPhase() && !shouldTrackPendingShiftSelection)) {
        return;
      }

      actions.setPointer({ x: clientX, y: clientY });

      elementDetectionState.latestPointerX = clientX;
      elementDetectionState.latestPointerY = clientY;

      if (shouldTrackPendingShiftSelection) {
        const candidate = getElementAtPosition(clientX, clientY);
        if (candidate !== store.detectedElement) {
          actions.setDetectedElement(candidate);
        }
        return;
      }

      const now = performance.now();
      const isDetectionPending =
        elementDetectionState.pendingDetectionScheduledAt > 0 &&
        now - elementDetectionState.pendingDetectionScheduledAt < PENDING_DETECTION_STALENESS_MS;
      // Hover detection is skipped during an active drag: targetElement()
      // discards the result anyway, and each hit-test costs a full
      // elementFromPoint pass (~20ms on 100k-node DOMs). cancelActiveDrag
      // redetects on cancel; a committed drag enters the frozen phase.
      if (!isDraggingBeyondThreshold() && !isDetectionPending) {
        elementDetectionState.pendingDetectionScheduledAt = now;
        const detectionDelay = Math.max(
          0,
          ELEMENT_DETECTION_THROTTLE_MS - (now - elementDetectionState.lastDetectionTimestamp),
        );
        setTimeout(() => {
          if (isElementDetectionBlocked() || isFrozenPhase() || isDraggingBeyondThreshold()) {
            elementDetectionState.pendingDetectionScheduledAt = 0;
            return;
          }
          if (store.detectedElement && !isElementConnected(store.detectedElement)) {
            actions.relinkLiveElements();
            clearElementPositionCache();
          }
          elementDetectionState.lastDetectionTimestamp = performance.now();
          const candidate = getElementAtPosition(
            elementDetectionState.latestPointerX,
            elementDetectionState.latestPointerY,
          );
          if (candidate !== store.detectedElement) {
            actions.setDetectedElement(candidate);
          }
          elementDetectionState.pendingDetectionScheduledAt = 0;
        }, detectionDelay);
      }

      if (isDragging()) {
        if (isDragRepositioning()) {
          const pageX = clientX + window.scrollX;
          const pageY = clientY + window.scrollY;
          actions.shiftDragStart(
            pageX - previousSpaceDragPointerPage.x,
            pageY - previousSpaceDragPointerPage.y,
          );
          previousSpaceDragPointerPage.x = pageX;
          previousSpaceDragPointerPage.y = pageY;
        }

        scheduleDragPreviewUpdate(clientX, clientY);

        const direction = getAutoScrollDirection(clientX, clientY);
        const isNearEdge = direction.top || direction.bottom || direction.left || direction.right;

        if (isNearEdge && !autoScroller.isActive()) {
          autoScroller.start();
        } else if (!isNearEdge && autoScroller.isActive()) {
          autoScroller.stop();
        }
      }
    };

    const handlePointerDown = (clientX: number, clientY: number, isShiftHeld: boolean) => {
      if (!isRendererActive() || isSelectionInteractionLocked()) return false;

      if (!isShiftHeld && isShiftMultiSelecting()) {
        stopShiftMultiSelecting();
      }

      const shouldPreserveKeyboardSelection = keyboardSelection.selectedElement() !== null;
      actions.startDrag({ x: clientX, y: clientY }, isShiftHeld || shouldPreserveKeyboardSelection);
      dragStartTimestampMs = performance.now();
      isToggleShortcutPressed = false;
      actions.setPointer({ x: clientX, y: clientY });
      setHostBodyStyle("userSelect", "none");

      pluginRegistry.hooks.onDragStart(clientX + window.scrollX, clientY + window.scrollY);

      return true;
    };

    const toggleShiftMultiSelection = (element: Element, pointer: Position) => {
      const wasElementSelected = store.frozenElements.includes(element);
      const isFirstFrozenElement = store.frozenElements.length === 0;

      if (!wasElementSelected) {
        const bounds = createElementBounds(element);
        const anchorRatio = getElementAnchorRatio(bounds, pointer);
        shiftSelectionLabelAnchorRatioByElement.set(element, anchorRatio);
        if (isFirstFrozenElement) {
          const componentName = getComponentDisplayName(element) ?? undefined;
          setResolvedComponentName(componentName);
        }
      }

      actions.toggleFrozenElement(element);
      clearElementPositionCache();
      const isElementStillSelected = store.frozenElements.includes(element);

      if (!isElementStillSelected) {
        shiftSelectionLabelAnchorRatioByElement.delete(element);
      }

      if (store.frozenElements.length === 0) {
        stopShiftMultiSelecting();
        actions.unfreeze();
        return;
      }

      // Animation freeze must run on the combined accumulated set, not just
      // on the toggled element. freezeAllAnimations unfreezes its previous
      // input before freezing its new input, so passing only [element] would
      // resume animations on every previously shift-clicked element.
      freezeAllAnimations(store.frozenElements);
      setIsShiftMultiSelecting(true);
      actions.setPointer(pointer);
      // After toggleFrozenElement, the most recently changed element is
      // either added (still in frozenElements) or removed. Anchor
      // lastGrabbed to a still-selected element rather than to one that
      // was just deselected.
      actions.setLastGrabbed(
        isElementStillSelected ? element : store.frozenElements[store.frozenElements.length - 1],
      );
      actions.freeze();
      clearKeyboardNavigation();
    };

    const commitShiftMultiSelection = (shouldFocusPrompt = false) => {
      const accumulatedElements = store.frozenElements.filter(isElementConnected);

      const perElementLabelEntries = accumulatedElements.map((element) => {
        const tagName = getTagName(element) || "element";
        const componentName = getComponentDisplayName(element) ?? undefined;
        const anchorRatio = shiftSelectionLabelAnchorRatioByElement.get(element);
        const bounds = createElementBounds(element);
        const mouseX =
          anchorRatio === undefined
            ? bounds.x + bounds.width / 2
            : bounds.x + bounds.width * anchorRatio;
        return { element, tagName, componentName, mouseX };
      });

      stopShiftMultiSelecting();

      if (accumulatedElements.length === 0) {
        actions.unfreeze();
        return;
      }

      if (accumulatedElements.length === 1) {
        performCopyWithLabel({
          element: accumulatedElements[0],
          cursorX: perElementLabelEntries[0].mouseX,
          shouldFocusPrompt,
          selectedElements: accumulatedElements,
          shouldDeactivateOnFailure: store.wasActivatedByToggle,
        });
        return;
      }

      performCopyWithPerElementLabels({
        elements: accumulatedElements,
        labelEntries: perElementLabelEntries,
        shouldFocusPrompt,
        shouldDeactivateOnFailure: store.wasActivatedByToggle,
      });
    };

    const handleDragSelection = (
      dragSelectionRect: ReturnType<typeof calculateDragRectangle>,
      selectedElements: Element[],
      hasModifierKeyHeld: boolean,
      isShiftHeld: boolean,
    ) => {
      if (selectedElements.length === 0) return;

      const isShiftAccumulating =
        isShiftHeld && !store.pendingCommentMode && !isPendingToolbarSelection();

      // In the shift-accumulating branch we must freeze on the COMBINED set
      // (prior accumulated + newly dragged), because freezeAllAnimations
      // unfreezes its prior input via finishAnimations() — which permanently
      // advances WAAPI animations on previously selected elements past the
      // freeze point. Calling it once with [...prior, ...new] keeps prior
      // animations paused.
      if (isShiftAccumulating) {
        actions.addFrozenElements(selectedElements);
      }
      freezeAllAnimations(isShiftAccumulating ? store.frozenElements : selectedElements);

      pluginRegistry.hooks.onDragEnd(selectedElements, dragSelectionRect);

      if (isShiftAccumulating) {
        const lastElement = selectedElements[selectedElements.length - 1];
        setIsShiftMultiSelecting(true);
        clearElementPositionCache();
        actions.setPointer(getBoundsCenter(createElementBounds(lastElement)));
        actions.setLastGrabbed(lastElement);
        actions.freeze();
        clearKeyboardNavigation();
        return;
      }

      const firstElement = selectedElements[0];
      const center = getBoundsCenter(createElementBounds(firstElement));

      actions.setPointer(center);
      actions.setFrozenElements(selectedElements);
      const dragRect = createPageRectFromBounds(dragSelectionRect);
      actions.setFrozenDragRect(dragRect);
      actions.freeze();
      actions.setLastGrabbed(firstElement);

      if (store.pendingCommentMode) {
        enterCommentModeForElement(firstElement, center.x, center.y);
        return;
      }

      if (isPendingToolbarSelection()) {
        runPendingDefaultAction(firstElement, center);
        return;
      }

      const shouldDeactivateOnFailure = store.wasActivatedByToggle && !hasModifierKeyHeld;

      performCopyWithLabel({
        element: firstElement,
        cursorX: center.x,
        selectedElements,
        shouldDeactivateOnFailure,
        dragRect,
      });
    };

    // The overlay stays active (not "copying") while the image renders:
    // leaving the active state unfreezes the page's hover state and
    // animations, and the capture has to show what was on screen.
    const captureScreenshot = (dragSelectionRect: DragRect) => {
      const pageRect = createPageRectFromBounds(dragSelectionRect);
      const annotations = { strokes: inspect.strokes(), texts: inspect.texts() };
      let capturedBlobPromise: Promise<Blob> | null = null;
      const getCapturedBlob = (signal: AbortSignal) => {
        if (!capturedBlobPromise) {
          const blobPromise = capturePageRect(pageRect, annotations, signal);
          capturedBlobPromise = blobPromise;
          blobPromise.catch(() => {
            if (capturedBlobPromise === blobPromise) capturedBlobPromise = null;
          });
        }
        return capturedBlobPromise;
      };

      const labelBounds = createBoundsFromDragRect(pageRect);
      clearCopyFeedbackCooldown();
      const labelInstanceId = labelController.createInstance(
        labelBounds,
        "",
        undefined,
        "copying",
        {
          mouseX: labelBounds.x + labelBounds.width / 2,
          statusText: "Capturing…",
        },
      );

      const copyScreenshotToClipboard = async (signal: AbortSignal): Promise<CopyFlowResult> => {
        labelController.cancelScreenshotCaptures();
        const blobPromise = racePromiseWithAbort(getCapturedBlob(signal), signal).then(
          (captureResult) => {
            if (captureResult === ABORTED_PROMISE_RESULT) {
              throw new Error("Screenshot capture cancelled");
            }
            return captureResult;
          },
        );
        const [blobOutcome, deliveryOutcome] = await Promise.allSettled([
          blobPromise,
          deliverPngBlob(blobPromise),
        ]);
        if (signal.aborted) return CANCELLED_COPY_RESULT;
        if (blobOutcome.status === "rejected") {
          throw new Error("Couldn't capture image", { cause: blobOutcome.reason });
        }
        if (deliveryOutcome.status === "rejected") {
          throw new Error("Couldn't copy image", { cause: deliveryOutcome.reason });
        }
        labelController.setImage(
          labelInstanceId,
          deliveryOutcome.value === "saved" ? "Saved image" : "Copied image",
          blobOutcome.value,
        );
        return { status: "succeeded" };
      };

      const runScreenshotCopy = () => {
        const signal = startCopyOperation();
        void attemptClipboardAndLabel(copyScreenshotToClipboard, [labelInstanceId], signal).then(
          (copyResult) => {
            if (copyResult.status === "cancelled") {
              dismissCopyingLabels([labelInstanceId]);
              return;
            }
            const didSucceed = copyResult.status === "succeeded";
            registerCopyRetry(
              didSucceed,
              copyScreenshotToClipboard,
              [labelInstanceId],
              false,
              runScreenshotCopy,
            );
          },
        );
      };

      runScreenshotCopy();
    };

    const handleSingleClick = (
      clientX: number,
      clientY: number,
      hasModifierKeyHeld: boolean,
      isShiftHeld: boolean,
    ) => {
      const validFrozenElement = isElementConnected(store.frozenElement)
        ? store.frozenElement
        : null;

      const validKeyboardSelectedElement = keyboardSelection.selectedElement();

      // Resolve what's genuinely under the pointer via a live hit-test. We tried
      // skipping this on a plain click and reusing store.detectedElement, but
      // detection lags the pointer: a click right after keyboard navigation (or a
      // fast click before the detection rAF flushes) then selects a stale
      // element. The hit-test is the only reliable read of the click target, so
      // both single-select and Shift multi-select use it.
      const liveElementAtPointer = (): Element | null =>
        getElementsAtPoint(clientX, clientY).find(isValidGrabbableElement) ?? null;

      // While Shift is held we only operate on the live element under the
      // pointer. Falling through to the non-shift path would let the
      // selectedElement fallback chain resolve to the previously-frozen
      // element and fire an unintended single-element copy that races
      // with the eventual commitShiftMultiSelection on Shift release. So
      // we always return when Shift is held: toggle when an element is
      // under the pointer, no-op when it isn't.
      if (isShiftHeld && !store.pendingCommentMode && !isPendingToolbarSelection()) {
        const elementAtPointer = liveElementAtPointer();
        if (elementAtPointer !== null) {
          toggleShiftMultiSelection(elementAtPointer, { x: clientX, y: clientY });
        }
        return;
      }

      const selectedElementUnderPointer =
        liveElementAtPointer() ??
        (isElementConnected(store.detectedElement) ? store.detectedElement : null);
      const selectedElement =
        validKeyboardSelectedElement ?? selectedElementUnderPointer ?? validFrozenElement;
      if (!selectedElement) return;

      let positionX: number;
      let positionY: number;

      const didResolveFromFrozenElement =
        selectedElementUnderPointer === null && validFrozenElement === selectedElement;
      const didResolveFromKeyboardElement = validKeyboardSelectedElement === selectedElement;

      if (didResolveFromFrozenElement) {
        positionX = pointer().x;
        positionY = pointer().y;
      } else if (didResolveFromKeyboardElement) {
        const elementCenter = getBoundsCenter(createElementBounds(selectedElement));
        positionX = elementCenter.x;
        positionY = elementCenter.y;
      } else {
        positionX = clientX;
        positionY = clientY;
      }

      if (store.pendingCommentMode) {
        enterCommentModeForElement(selectedElement, positionX, positionY);
        keyboardSelection.clear();
        return;
      }

      if (isPendingToolbarSelection()) {
        const { wasIntercepted } = pluginRegistry.hooks.onElementSelect(selectedElement);
        if (wasIntercepted) {
          clearPendingToolbarSelection();
          return;
        }
        keyboardSelection.clear();

        freezeAllAnimations([selectedElement]);
        actions.setFrozenElement(selectedElement);
        const position = { x: positionX, y: positionY };
        actions.setPointer(position);
        actions.freeze();
        runPendingDefaultAction(selectedElement, position);
        return;
      }

      const shouldDeactivateOnFailure = store.wasActivatedByToggle && !hasModifierKeyHeld;

      actions.setLastGrabbed(selectedElement);

      performCopyWithLabel({
        element: selectedElement,
        cursorX: positionX,
        shouldDeactivateOnFailure,
      });
      keyboardSelection.clear();
    };

    const cancelActiveDrag = () => {
      if (!isDragging()) return;
      stopSpaceDragRepositioning();
      clearDragPreview();
      actions.cancelDrag();
      autoScroller.stop();
      restoreHostBodyStyle("userSelect");
      // Detection pauses during active drags, so restore the hover target for
      // the element under the cursor without waiting for the next pointermove.
      redetectElementUnderPointer();
    };

    const handlePointerUp = (
      clientX: number,
      clientY: number,
      hasModifierKeyHeld: boolean,
      isShiftHeld: boolean,
    ) => {
      if (!isDragging()) return;

      const dragDistance = calculateDragDistance(clientX, clientY);
      const wasDragGesture =
        dragDistance.x > DRAG_THRESHOLD_PX || dragDistance.y > DRAG_THRESHOLD_PX;
      const canReleaseAsScreenshot = wasDragGesture && canTakeScreenshot();
      const isScreenshotSized =
        dragDistance.x >= SCREENSHOT_MIN_SIZE_PX && dragDistance.y >= SCREENSHOT_MIN_SIZE_PX;
      const didReleaseShiftDuringGrace =
        lastShiftReleaseTimestampMs >= dragStartTimestampMs &&
        performance.now() - lastShiftReleaseTimestampMs <= SCREENSHOT_SHIFT_RELEASE_GRACE_MS;
      const shouldCaptureScreenshot =
        canReleaseAsScreenshot && isScreenshotSized && (isShiftHeld || didReleaseShiftDuringGrace);
      // Only a Shift+click that toggles the multi-selection differs from a
      // marquee; with a toolbar action pending both pick an element for it.
      const isUndersizedScreenshot =
        canReleaseAsScreenshot && isShiftHeld && !isScreenshotSized && !isPendingToolbarSelection();
      const isPillDismissalOnly = isPillDismissalShiftPress && !shouldCaptureScreenshot;
      isPillDismissalShiftPress = false;
      const isMarqueeRelease = wasDragGesture && !isUndersizedScreenshot && !isPillDismissalOnly;

      // The rectangle needs to be calculated before endDrag() because endDrag
      // resets dragStart in the store, which would zero out the rectangle.
      const dragSelectionRect = isMarqueeRelease ? calculateDragRectangle(clientX, clientY) : null;
      const dragSelectionElements =
        dragSelectionRect && !shouldCaptureScreenshot
          ? resolveDragSelectionAtRelease(dragSelectionRect, clientX, clientY)
          : [];

      clearDragPreview();

      if (isMarqueeRelease) {
        actions.endDrag();
      } else {
        actions.cancelDrag();
      }
      stopSpaceDragRepositioning();
      autoScroller.stop();
      restoreHostBodyStyle("userSelect");
      if (isPillDismissalOnly) return;

      if (dragSelectionRect && shouldCaptureScreenshot) {
        actions.unfreeze();
        clearKeyboardNavigation();
        captureScreenshot(dragSelectionRect);
      } else if (dragSelectionRect) {
        handleDragSelection(
          dragSelectionRect,
          dragSelectionElements,
          hasModifierKeyHeld,
          isShiftHeld,
        );
      } else {
        handleSingleClick(clientX, clientY, hasModifierKeyHeld, isShiftHeld);
      }
    };

    const eventListenerManager = createEventListenerManager();

    const stopForwardingSameOriginFrameEvents = forwardSameOriginFrameEvents({
      registerCursorDocument,
      shouldForwardInteraction: (event) =>
        !isPaused() &&
        (isActivated() ||
          isHoldingKeys() ||
          isDragging() ||
          isSelectionInteractionLocked() ||
          (pillDismissPointerId !== null &&
            (event.type === "pointerup" ||
              event.type === "pointercancel" ||
              event.type === "click"))),
      shouldForwardKeyboardEvent: (event) =>
        isTargetKeyCombination(event, pluginRegistry.store.options) ||
        (isCopying() && event.type === "keydown" && Boolean(getToolCycleDirection(event))),
      onInactiveFramePointerDown: ignoreRealInput(dismissCompletedLabelsOnPress),
      onFrameKeyDown: (event) => {
        if (IS_DEMO && event.isTrusted) return false;
        if (handlePauseHoldKey(event)) return true;
        if (isPaused()) return false;
        if (getToolCycleDirection(event) && isKeyboardEventTriggeredByInput(event)) return true;
        return dismissPopoverOnEscape(event) || dismissCompletedLabelsOnEscape(event);
      },
      onFrameKeyUp: (event) => !(IS_DEMO && event.isTrusted) && handlePauseHoldKey(event),
      onFrameBlur: (frameDocument) => {
        if (!IS_DEMO) endPauseIfFocusLeftWindow(frameDocument);
      },
      shouldForwardViewportEvent: (frameDocument) => {
        const activeElement = store.frozenElement ?? targetElement();
        if (activeElement && isDocumentAncestorOfElement(frameDocument, activeElement)) return true;
        return store.frozenElements.some((element) =>
          isDocumentAncestorOfElement(frameDocument, element),
        );
      },
    });

    const keyboardClaimer = setupKeyboardEventClaimer();

    const claimMarqueeSpace = (event: KeyboardEvent) => {
      if (!isDragging() || !isSpaceActivationKey(event)) return;
      if (event.type === "keydown" && !event.repeat) startSpaceDragRepositioning();
      if (event.type === "keyup") stopSpaceDragRepositioning();
      keyboardClaimer.claimedEvents.add(event);
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    eventListenerManager.addWindowListener("keydown", ignoreRealInput(claimMarqueeSpace), {
      capture: true,
    });
    eventListenerManager.addWindowListener("keyup", ignoreRealInput(claimMarqueeSpace), {
      capture: true,
    });
    eventListenerManager.addWindowListener("keypress", ignoreRealInput(claimMarqueeSpace), {
      capture: true,
    });

    const isAnnotationGestureActive = () =>
      inspect.draftStroke() !== null ||
      inspect.marqueeRect() !== null ||
      inspect.isTransforming() ||
      inspect.isEditPressing();

    // An empty pill prompt takes focus after every toggled copy, and a
    // leading space is never a prompt, so Space pauses from there. A focused
    // control in a pill, menu or panel keeps Space; the toolbar's buttons do
    // not, since clicking one leaves focus there just before a pause.
    const isPauseKeyOwnedByTarget = (event: KeyboardEvent) => {
      if (isPillPromptEvent(event)) return isPageFieldHoldingText(event);
      if (isEventFromOverlay(event, "data-react-grab-ignore-events"))
        return !isEventFromOverlay(event, "data-react-grab-toolbar");
      return isKeyboardEventTriggeredByInput(event);
    };

    const canStartPause = (event: KeyboardEvent) =>
      !event.repeat &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      isActivated() &&
      !isPromptMode() &&
      !isDragging() &&
      !isAnnotationGestureActive() &&
      !isKeyboardEventComposing(event) &&
      !isTargetKeyCombination(event, pluginRegistry.store.options) &&
      !isPauseKeyOwnedByTarget(event);

    const startPause = () => {
      setIsPauseKeyHeld(true);
      if (!getFocusedPillPrompt()) return;
      blurFocusedPillPrompt();
      returnFocusToPage();
    };

    // Resuming picks up the element under the pointer, which may have moved
    // while paused, so a frozen hover such as an arrow-key selection lets go
    // as it would on a pointer move. A copied pill or pinned Specs blocks
    // detection and keeps its element.
    const endPause = () => {
      if (!isPauseKeyHeld()) return;
      const pointerPosition = getPointerPosition();
      const shouldCommitShiftSelection =
        isShiftCommitDeferredByPause && isShiftMultiSelecting() && !isShiftKeyHeld();
      isShiftCommitDeferredByPause = false;
      batch(() => {
        if (pointerPosition) actions.setPointer({ x: pointerPosition.x, y: pointerPosition.y });
        setIsPauseKeyHeld(false);
      });
      if (shouldCommitShiftSelection) {
        commitShiftMultiSelection();
        return;
      }
      if (!isElementDetectionBlocked() && isFrozenPhase() && !isShiftMultiSelecting()) {
        actions.unfreeze();
        clearKeyboardNavigation();
      }
      resumeHoverAtPointer();
    };

    // Focus moving into a same-origin frame blurs the window it left, yet
    // the frame still sends its keys here; only a blur that leaves focus
    // where it was means the browser window itself lost focus.
    const endPauseIfFocusLeftWindow = (blurredDocument: Document) => {
      if (getFocusedDocument(document) === blurredDocument) endPause();
    };

    // Frames hand their own Space events in here, so the copy forwarded to
    // the window is skipped: it has lost the target that decides ownership.
    const handlePauseHoldKey = (event: KeyboardEvent): boolean => {
      if (event.code !== PAUSE_HOLD_KEY_CODE || isForwardedFrameEvent(event)) return false;
      if (event.type === "keyup") {
        if (!isPauseKeyHeld()) return false;
        event.preventDefault();
        endPause();
        return true;
      }
      if (!isPauseKeyHeld()) {
        if (!canStartPause(event)) return false;
        startPause();
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      return true;
    };

    eventListenerManager.addWindowListener("keydown", ignoreRealInput(handlePauseHoldKey), {
      capture: true,
    });
    eventListenerManager.addWindowListener("keyup", ignoreRealInput(handlePauseHoldKey), {
      capture: true,
    });

    const blockEnterIfNeeded = (event: KeyboardEvent) => {
      if (isEventFromOverlay(event, ANNOTATION_INPUT_ATTRIBUTE)) return false;
      let originalKey: string;
      try {
        originalKey = keyboardClaimer.originalKeyDescriptor?.get
          ? keyboardClaimer.originalKeyDescriptor.get.call(event)
          : event.key;
      } catch {
        return false;
      }
      const isEnterKey = originalKey === "Enter" || isEnterCode(event.code);
      const isOverlayActive = isInterceptingPage() || isHoldingKeys() || isCopying();
      const shouldBlockEnter =
        isEnterKey &&
        isOverlayActive &&
        !isPromptMode() &&
        (!isTextFieldKeyEvent(event) || isPillPromptEvent(event) || isCopying());

      if (shouldBlockEnter) {
        if (isEventFromOverlay(event, "data-react-grab-ignore-events") && !isPillPromptEvent(event))
          return false;
        // The prompt input keeps Enter so its textarea handler can submit.
        if (isEventFromOverlay(event, REACT_GRAB_INPUT_ATTRIBUTE)) return false;
        if (isEventFromOverlay(event, "data-react-grab-completion-action")) return false;
        keyboardClaimer.claimedEvents.add(event);
        event.preventDefault();
        event.stopImmediatePropagation();
        return true;
      }
      return false;
    };

    eventListenerManager.addDocumentListener("keydown", ignoreRealInput(blockEnterIfNeeded), {
      capture: true,
    });
    eventListenerManager.addDocumentListener("keyup", ignoreRealInput(blockEnterIfNeeded), {
      capture: true,
    });
    eventListenerManager.addDocumentListener("keypress", ignoreRealInput(blockEnterIfNeeded), {
      capture: true,
    });

    // The dropdown itself derives from hierarchySourceElement, so clearing
    // navigation only needs to reset the keyboard-selection bookkeeping; the
    // menu hides on its own once nothing is being selected.
    const clearKeyboardNavigation = () => {
      arrowNavigator.clearHistory();
      keyboardSelection.clear();
    };

    const selectAndFocusElement = (element: Element) => {
      actions.setFrozenElement(element);
      actions.freeze();
      keyboardSelection.select(element);

      const center = getBoundsCenter(createElementBounds(element));
      actions.setPointer(center);
    };

    const discardKeyboardSelection = () => {
      keyboardSelection.clear();
      actions.unfreeze();
      clearKeyboardNavigation();
    };

    const copyKeyboardSelection = () => {
      const selectedElement = keyboardSelection.takeSelection(store.frozenElement);
      if (!selectedElement) {
        discardKeyboardSelection();
        return;
      }
      const center = getBoundsCenter(createElementBounds(selectedElement));
      clearKeyboardNavigation();
      actions.setLastGrabbed(selectedElement);
      performCopyWithLabel({
        element: selectedElement,
        cursorX: center.x,
        shouldFocusPrompt: true,
        shouldDeactivateOnFailure: store.wasActivatedByToggle,
      });
    };

    const tryHandleEnterCopy = (event: KeyboardEvent): boolean => {
      if (!isEnterCode(event.code) || isSelectionHeldByPill()) return false;
      const activationModifiers = store.wasActivatedByToggle
        ? null
        : getModifiersFromActivationKey(pluginRegistry.store.options.activationKey);
      if (
        event.repeat ||
        (event.metaKey && !activationModifiers?.metaKey) ||
        (event.ctrlKey && !activationModifiers?.ctrlKey) ||
        (event.altKey && !activationModifiers?.altKey) ||
        (event.shiftKey &&
          !activationModifiers?.shiftKey &&
          (!store.wasActivatedByToggle || !isShiftMultiSelecting()))
      )
        return false;
      if (!isActivated() || isAnnotating() || isPromptMode() || isCopying()) return false;
      if (isDragging() || isSelectionInteractionLocked() || isAnyPopoverOpen()) return false;
      if (isTextFieldKeyEvent(event)) return false;
      if (store.labelInstances.some((instance) => instance.status === "error")) return false;

      actions.relinkLiveElements();
      const selectedElement = keyboardSelection.selectedElement();
      const frozenElements = store.frozenElements.filter(isElementConnected);
      if (
        isEventFromOverlay(event, "data-react-grab-ignore-events") &&
        !isPillPromptEvent(event) &&
        (!isEventFromOverlay(event, "data-react-grab-toolbar") ||
          (!selectedElement && frozenElements.length === 0))
      )
        return false;
      if (!selectedElement && frozenElements.length === 0) {
        const pointerPosition = getPointerPosition();
        if (
          pointerPosition &&
          rendererHost.shadowRoot
            ?.elementFromPoint(pointerPosition.x, pointerPosition.y)
            ?.closest("[data-react-grab-ignore-events]")
        )
          return false;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      const element =
        selectedElement ?? frozenElements[0] ?? store.frozenElement ?? targetElement();
      if (!element || !isElementConnected(element)) return true;
      const elements = selectedElement
        ? [selectedElement]
        : frozenElements.length > 0
          ? frozenElements
          : [element];
      if (store.pendingCommentMode) {
        enterCommentModeForElement(element, pointer().x, pointer().y);
        clearKeyboardNavigation();
        return true;
      }
      if (isShiftMultiSelecting()) {
        commitShiftMultiSelection(true);
      } else if (selectedElement) {
        copyKeyboardSelection();
      } else {
        actions.setLastGrabbed(element);
        performCopyWithLabel({
          element,
          cursorX: pointer().x,
          selectedElements: elements.length > 1 ? elements : undefined,
          shouldFocusPrompt: true,
          shouldDeactivateOnFailure: store.wasActivatedByToggle,
        });
      }
      return true;
    };

    // Tab / Shift+Tab mirror horizontal (sibling) navigation; arrow keys map to
    // themselves. Any other key is not a navigation key.
    const resolveNavigationKey = (event: KeyboardEvent): string | null => {
      if (ARROW_KEYS.has(event.key)) return event.key;
      if (event.key === "Tab") return event.shiftKey ? "ArrowLeft" : "ArrowRight";
      return null;
    };

    const tryHandleNavigationKey = (event: KeyboardEvent): boolean => {
      if (!isActivated()) return false;
      if (isAnnotating()) return false;
      if (isPromptMode()) return false;
      if (isShiftMultiSelecting()) return false;
      const navigationKey = resolveNavigationKey(event);
      if (!navigationKey) return false;
      if (isAnyPopoverOpen()) return false;

      if (isSelectionHeldByPill()) {
        if (isEventFromOverlay(event, "data-react-grab-ignore-events")) return false;
        event.preventDefault();
        event.stopImmediatePropagation();
        return true;
      }

      let currentElement = effectiveElement();
      const isInitialSelection = !currentElement;

      if (!currentElement) {
        // When scoped to a container, probe its center: hit-testing filters to
        // the container's subtree, so the window center would miss whenever the
        // container doesn't cover it and arrow navigation could never start.
        const scopeRect = getScopeContainer()?.getBoundingClientRect();
        currentElement = scopeRect
          ? getElementAtPosition(
              scopeRect.left + scopeRect.width / 2,
              scopeRect.top + scopeRect.height / 2,
            )
          : getElementAtPosition(window.innerWidth / 2, window.innerHeight / 2);
      }

      if (!currentElement) return false;

      const isVertical = navigationKey === "ArrowUp" || navigationKey === "ArrowDown";

      const nextElement = arrowNavigator.findNext(navigationKey, currentElement);
      // Horizontal (sibling) navigation at a boundary is a no-op — the key is
      // left unhandled rather than re-selecting the current element; vertical
      // navigation always commits, falling back to the current element at the
      // stack edge.
      if (!nextElement && !isVertical && !isInitialSelection) return false;
      const elementToSelect = nextElement ?? currentElement;

      event.preventDefault();
      event.stopPropagation();
      // Arrow keys only move focus through the tree: nothing is picked until
      // Enter or a click, so moving the mouse simply hands focus back to hover.
      selectAndFocusElement(elementToSelect);

      return true;
    };

    const canDispatchBareKey = (event: KeyboardEvent): Element | null => {
      if (event.metaKey || event.ctrlKey || event.altKey) return null;
      if (event.repeat) return null;
      if (isKeyboardEventTriggeredByInput(event)) return null;
      if (!isActivated() || isSelectionHeldByPill()) return null;
      if (isCopying()) return null;
      if (isSelectionInteractionLocked()) return null;
      if (isAnyPopoverOpen()) return null;
      return store.frozenElement || targetElement();
    };

    const getBareKeyShortcut = (event: KeyboardEvent) => {
      const element = canDispatchBareKey(event);
      if (!element) return null;

      const action = findShortcutAction(pluginRegistry.store.actions, event);
      if (!action) return null;

      return { element, action };
    };

    const buildImmediateActionContext = (
      element: Element,
      position: Position,
    ): ContextMenuActionContext => {
      const elementBounds = createElementBounds(element);
      return buildActionContext({
        element,
        filePath: store.selectionFilePath ?? undefined,
        lineNumber: store.selectionLineNumber ?? undefined,
        tagName: getTagName(element) || undefined,
        componentName: resolvedComponentName(),
        position,
        performWithFeedbackOptions: {
          fallbackBounds: elementBounds,
          fallbackSelectionBounds: [elementBounds],
          position,
        },
      });
    };

    const tryHandleBareKeyShortcut = (event: KeyboardEvent): boolean => {
      const shortcut = getBareKeyShortcut(event);
      if (!shortcut) return false;
      const { element, action } = shortcut;

      if (isPromptMode()) {
        if (!runActionForCurrentSelection(action.id)) return false;
        event.preventDefault();
        event.stopImmediatePropagation();
        return true;
      }

      const position = { x: pointer().x, y: pointer().y };
      const context = buildImmediateActionContext(element, position);
      if (!executeContextMenuAction(action, context)) return false;

      event.preventDefault();
      event.stopImmediatePropagation();
      return true;
    };

    const openSelectionFile = (): void => {
      const filePath = store.selectionFilePath;
      const lineNumber = store.selectionLineNumber;
      if (!filePath) return;

      executeOpenFileAction(filePath, lineNumber ?? undefined, pluginRegistry.hooks);
    };

    const tryHandleOpenFileShortcut = (event: KeyboardEvent): boolean => {
      if (event.key?.toLowerCase() !== "o") return false;
      if (!isActivated() || !(event.metaKey || event.ctrlKey)) return false;
      if (!store.selectionFilePath) return false;

      event.preventDefault();
      event.stopPropagation();
      openSelectionFile();
      return true;
    };

    const hierarchyItems = createMemo(() =>
      hierarchyEntries().map((entry) => ({
        tagName: getTagName(entry.element) || "element",
        componentName: getComponentDisplayName(entry.element) ?? undefined,
        depth: entry.depth,
        isLast: entry.isLast,
      })),
    );

    const hierarchyState = createMemo<HierarchyState>(() => ({
      items: hierarchyItems(),
      activeIndex: hierarchyActiveIndex(),
    }));

    const handleActivationKeys = (event: KeyboardEvent): void => {
      if (!pluginRegistry.store.options.allowActivationInsideInput && isTextFieldKeyEvent(event)) {
        return;
      }

      if (!isTargetKeyCombination(event, pluginRegistry.store.options)) {
        if (
          (event.metaKey || event.ctrlKey) &&
          !MODIFIER_KEYS.includes(event.key) &&
          !isEnterCode(event.code)
        ) {
          if (isActivated() && !store.wasActivatedByToggle) {
            deactivateRenderer();
          } else if (isHoldingKeys()) {
            clearHoldTimer();
            resetCopyConfirmation();
            actions.releaseHold();
          }
        }
        if (!isEnterCode(event.code) || !isHoldingKeys()) {
          return;
        }
      }

      // The activation shortcut always means Grab: with the pen, text or move
      // tool in hand the overlay is already active, so it would otherwise be
      // swallowed and leave no way back to Grab from the keyboard.
      if (
        isAnnotating() &&
        !isPromptMode() &&
        isTargetKeyCombination(event, pluginRegistry.store.options)
      ) {
        event.preventDefault();
        if (!event.repeat) selectGrabTool();
        return;
      }

      if ((isActivated() || isHoldingKeys()) && !isPromptMode()) {
        event.preventDefault();
        if (isEnterCode(event.code)) {
          event.stopImmediatePropagation();
        }
      }

      if (isActivated()) {
        // In a toggled session the shortcut only ever switches Grab off: a
        // hold means nothing there, and a quick key repeat or a late modifier
        // release must not turn a tap into one.
        if (isToggleSession()) {
          if (!event.repeat) isToggleShortcutPressed = true;
          return;
        }
        if (event.repeat) return;

        // If the overlay gets stuck active (e.g. the modifier keyup was lost
        // during a window blur), repeated keydowns will auto-dismiss it after
        // 200ms of idle keyboard activity.
        if (keydownSpamTimerId !== null) {
          window.clearTimeout(keydownSpamTimerId);
        }
        keydownSpamTimerId = window.setTimeout(() => {
          deactivateRenderer();
        }, KEYDOWN_SPAM_TIMEOUT_MS);
        return;
      }

      if (isHoldingKeys() && event.repeat) {
        if (activationHoldState.copyWaiting) {
          const shouldActivate = activationHoldState.holdTimerFired;
          resetCopyConfirmation();
          if (shouldActivate) {
            actions.activate();
          }
        }
        return;
      }

      if (isCopying() || didJustCopy()) return;

      if (!isHoldingKeys()) {
        const keyHoldDuration =
          pluginRegistry.store.options.keyHoldDuration ?? DEFAULT_KEY_HOLD_DURATION_MS;

        let activationDuration = keyHoldDuration;
        if (isKeyboardEventTriggeredByInput(event)) {
          if (hasTextSelectionInInput(event)) {
            activationDuration += INPUT_TEXT_SELECTION_ACTIVATION_DELAY_MS;
          } else {
            activationDuration += INPUT_FOCUS_ACTIVATION_DELAY_MS;
          }
        } else if (hasTextSelectionOnPage()) {
          activationDuration += INPUT_TEXT_SELECTION_ACTIVATION_DELAY_MS;
        }
        resetCopyConfirmation();
        actions.startHold(activationDuration);
      }
    };

    const consumeEscape = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    const handleWindowKeyDown = (event: KeyboardEvent) => {
      if (isPaused()) {
        if (isTargetKeyCombination(event, pluginRegistry.store.options) && !event.repeat) {
          event.preventDefault();
          deactivateRenderer();
        }
        return;
      }
      if (dismissPopoverOnEscape(event)) return;
      // Escape calls off a resize or rotate mid-drag and keeps the session.
      if (event.key === "Escape" && inspect.isTransforming()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        inspect.cancelPointerGesture();
        return;
      }
      if (
        event.code === "Escape" &&
        !isActivated() &&
        !isHoldingKeys() &&
        !isCopying() &&
        !isPillPromptEvent(event) &&
        !isEventFromOverlay(event, "data-react-grab-specs-panel")
      ) {
        dismissCompletedLabelsOnEscape(event);
        return;
      }
      if (handlePillSwapCopyShortcut(event)) return;
      if (isKeyOwnedByPillPrompt(event) || isKeyboardEventComposing(event)) return;
      // A note being typed owns its keys outright: Enter and Escape end the
      // note (not the session), and Cmd+C copies its text. So does a value
      // being typed into the specs panel.
      if (isEventFromOverlay(event, ANNOTATION_INPUT_ATTRIBUTE)) return;
      if (isSpecsFieldEvent(event)) return;
      if (dismissCompletedLabelsOnEscape(event)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (
        event.key === "Escape" &&
        (inspect.pinnedSpecsElement() || inspect.specsPreviewElement()) &&
        specsElement() !== null
      ) {
        consumeEscape(event);
        inspect.closeSpecs();
        resumeHoverAtPointer();
        return;
      }
      const canHandleEditShortcut =
        isActivated() && !isPromptMode() && !isCopying() && !isTextFieldKeyEvent(event);
      const editHistoryDirection = canHandleEditShortcut ? getEditHistoryDirection(event) : null;
      if (editHistoryDirection) {
        const entry = editHistoryDirection === "undo" ? inspect.undo() : inspect.redo();
        if (entry) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (entry.kind === "styles") actions.incrementViewportVersion();
          return;
        }
      }
      // Drawings stay on the page after Grab is switched off, so the shortcut
      // that clears them works then too.
      if (
        !isPromptMode() &&
        !isCopying() &&
        !isTextFieldKeyEvent(event) &&
        inspect.hasAnnotations() &&
        isClearAnnotationsShortcut(event)
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        clearAnnotationsOrSelection();
        return;
      }
      // Bare keys pick the toolbar's tools up and put them down, as in a
      // design tool, so a frozen hover state never needs a trip to the
      // toolbar. V only means something once there is a drawing to move,
      // and Style, Spacing and Screenshot only while Grab, which they serve,
      // is in hand. Under Pen, Rectangle and Text the number keys pick the
      // color instead.
      if (canHandleEditShortcut && isBareKeyPress(event)) {
        const pressedKey = event.key.toLowerCase();
        const runToolShortcut = (): boolean => {
          const keyColor =
            isAnnotating() && inspect.annotationTool() !== "edit"
              ? getAnnotationColorForKey(pressedKey)
              : undefined;
          if (keyColor) {
            inspect.selectAnnotationColor(keyColor);
            return true;
          }
          switch (pressedKey) {
            case STYLE_PALETTE_SHORTCUT:
              if (isAnnotating()) return false;
              inspect.toggleSpecs();
              return true;
            case SPACING_TOOL_KEY:
              if (isAnnotating()) return false;
              inspect.toggleRedlines();
              return true;
            case AUTO_SCREENSHOT_TOOL_KEY:
              if (isAnnotating()) return false;
              inspect.toggleAutoScreenshot();
              return true;
            case MOVE_TOOL_KEY:
              if (!inspect.hasAnnotations()) return false;
              handleSelectAnnotationTool("edit");
              return true;
            default:
              return false;
          }
        };
        if (runToolShortcut()) {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
      }
      if (
        isAnnotating() &&
        inspect.selectedAnnotationIds().length > 0 &&
        (event.key === "Delete" || event.key === "Backspace")
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        inspect.removeSelectedAnnotations();
        return;
      }
      const toolCycleDirection = getToolCycleDirection(event);
      const isMenuItemChord =
        toolCycleDirection && isEventFromOverlay(event, "data-react-grab-menu-item");
      // Editable controls keep their native arrow/Tab keys (caret movement,
      // focus traversal) and Enter. This one guard covers every navigation
      // path in this handler, including the overlay branch, and precedes
      // the active-mode preventDefault below.
      // In a toggled session the tool chord only gives way to a page field
      // that holds text, so a menu that focuses its empty search box on
      // opening does not swallow it.
      const isFieldKeyKept =
        toolCycleDirection && isToggleSession() && !isPillPromptEvent(event)
          ? isPageFieldHoldingText(event)
          : isTextFieldKeyEvent(event);
      if (
        (resolveNavigationKey(event) || (isEnterCode(event.code) && !isCopying())) &&
        !isMenuItemChord &&
        isFieldKeyKept
      )
        return;

      if (toolCycleDirection && (isActivated() || isCopying())) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (isMenuItemChord || isCopying() || isAnyPopoverOpen() || isPromptMode()) return;
        if (!isToggleSession() || isDragging()) {
          tryHandleNavigationKey(event);
        } else if (!event.repeat) {
          cycleSelectionTool(toolCycleDirection);
        }
        return;
      }

      blockEnterIfNeeded(event);

      if (!isEnabled()) {
        if (isTargetKeyCombination(event, pluginRegistry.store.options) && !event.repeat) {
          setToolbarShakeCount((count) => count + 1);
        }
        return;
      }

      const isFromReactGrabInput = isEventFromOverlay(event, REACT_GRAB_INPUT_ATTRIBUTE);
      if (
        isPromptMode() &&
        isTargetKeyCombination(event, pluginRegistry.store.options) &&
        !event.repeat &&
        !isFromReactGrabInput
      ) {
        event.preventDefault();
        event.stopPropagation();
        handleInputCancel();
        return;
      }

      if (event.key === "Escape" && isCopying()) {
        consumeEscape(event);
        deactivateRenderer();
        return;
      }

      const isFromPillPrompt = isPillPromptEvent(event);
      const isFromOverlay =
        isEventFromOverlay(event, "data-react-grab-ignore-events") && !isFromPillPrompt;

      if (isPromptMode() || isFromOverlay) {
        if (isPromptMode() && !isFromReactGrabInput && tryHandleBareKeyShortcut(event)) return;

        if (event.key === "Escape") {
          if (isPromptMode()) {
            consumeEscape(event);
            // The textarea's own handler confirms the dismiss; it no longer
            // sees this Escape, so confirm here.
            if (isFromReactGrabInput) {
              handleConfirmDismiss();
            } else {
              handleInputCancel();
            }
          } else if (store.wasActivatedByToggle) {
            consumeEscape(event);
            deactivateRenderer();
          }
        }

        if (isFromOverlay && ARROW_KEYS.has(event.key)) {
          if (tryHandleNavigationKey(event)) return;
        }
        if (isFromOverlay && tryHandleEnterCopy(event)) return;
        // Focus left on a toolbar or pill button must not stop the shortcut
        // from switching Grab on or off.
        if (
          isFromOverlay &&
          !isPromptMode() &&
          isTargetKeyCombination(event, pluginRegistry.store.options)
        ) {
          handleActivationKeys(event);
        }

        return;
      }

      if (event.key === "Escape") {
        if (isHoldingKeys() || store.wasActivatedByToggle) {
          consumeEscape(event);
          deactivateRenderer();
          return;
        }
      }

      if (isActivated() && !MODIFIER_KEYS.includes(event.key) && !isFromPillPrompt) {
        event.preventDefault();
      }

      // After the window regains focus we briefly ignore activation keys to
      // prevent accidental activation from the modifier keys used to alt-tab.
      const didWindowJustRegainFocus =
        Date.now() - lastWindowFocusTimestamp < WINDOW_REFOCUS_GRACE_PERIOD_MS;

      if (tryHandleNavigationKey(event)) return;
      if (tryHandleOpenFileShortcut(event)) return;
      if (tryHandleEnterCopy(event)) return;
      if (tryHandleBareKeyShortcut(event)) return;
      // Demo mode never activates from the global hotkey.
      if (!didWindowJustRegainFocus && !IS_DEMO) {
        handleActivationKeys(event);
      }
    };

    // Each Escape closes one layer: once Grab takes an Escape keydown, its
    // auto-repeats and keyup are withheld too, since some page menus close on
    // keyup.
    let isEscapeKeyUpOwned = false;

    eventListenerManager.addWindowListener(
      "keydown",
      ignoreRealInput((event: KeyboardEvent) => {
        if (event.code === "Escape" && event.repeat && isEscapeKeyUpOwned) {
          consumeEscape(event);
          return;
        }
        handleWindowKeyDown(event);
        if (event.code === "Escape") isEscapeKeyUpOwned = event.defaultPrevented;
      }),
      { capture: true },
    );

    eventListenerManager.addWindowListener(
      "keyup",
      ignoreRealInput((event: KeyboardEvent) => {
        if (event.code === "Escape" && isEscapeKeyUpOwned) {
          isEscapeKeyUpOwned = false;
          consumeEscape(event);
          return;
        }
        if (event.key === "Shift") lastShiftReleaseTimestampMs = performance.now();
        if (isEventFromOverlay(event, ANNOTATION_INPUT_ATTRIBUTE)) return;
        // A key the pill's prompt owns is still a release: it may end a hold
        // session or a Shift multi-selection, which only a keyup can do.
        const isOwnedByPillPrompt = isKeyOwnedByPillPrompt(event);
        if (!isOwnedByPillPrompt && blockEnterIfNeeded(event)) return;

        if (event.key === "Shift" && isShiftMultiSelecting()) {
          // If shift is released mid-drag, abort the in-progress drag
          // before committing. Without this, performCopyWithLabel ->
          // startCopy moves state out of "active+dragging", which makes
          // the subsequent pointerup early-return and silently swallows
          // the drag gesture along with its document.body.style.userSelect
          // cleanup.
          if (isDragging()) {
            cancelActiveDrag();
          }
          if (isPaused()) {
            isShiftCommitDeferredByPause = true;
            return;
          }
          commitShiftMultiSelection();
          return;
        }

        const isFromOverlayControl =
          isEventFromOverlay(event, "data-react-grab-ignore-events") && !isPillPromptEvent(event);

        const requiredModifiers = getModifiersFromActivationKey(
          pluginRegistry.store.options.activationKey,
        );
        const isReleasingModifier =
          (requiredModifiers.metaKey && !event.metaKey) ||
          (requiredModifiers.ctrlKey && !event.ctrlKey) ||
          (requiredModifiers.shiftKey && !event.shiftKey) ||
          (requiredModifiers.altKey && !event.altKey);

        const isReleasingActivationKey = pluginRegistry.store.options.activationKey
          ? parseActivationKey(pluginRegistry.store.options.activationKey)(event)
          : isCLikeKey(event.key, event.code);
        if (isOwnedByPillPrompt && !isReleasingActivationKey && !isReleasingModifier) return;
        // Focus left on a toolbar or pill button keeps its other keys, but the
        // shortcut's release still has to reach the session.
        if (isFromOverlayControl && !isReleasingActivationKey && !isReleasingModifier) return;

        if (isToggleShortcutPressed && (isReleasingActivationKey || isReleasingModifier)) {
          isToggleShortcutPressed = false;
          deactivateRenderer();
          return;
        }

        if ((didJustCopy() || isCopyFeedbackCooldownActive) && !isToggleSession()) {
          if (isReleasingActivationKey || isReleasingModifier) {
            clearCopyFeedbackCooldown();
            releaseHoldSession();
          }
          return;
        }

        if (!isHoldingKeys() && !isActivated()) return;
        if (isPromptMode()) return;

        const hasCustomShortcut = Boolean(pluginRegistry.store.options.activationKey);

        const isHoldMode = pluginRegistry.store.options.activationMode === "hold";
        const isDragGestureInProgress = isDragging();

        if (isActivated()) {
          if (isReleasingModifier) {
            if (isToggleSession()) return;
            releaseHoldSession();
          } else if (isHoldMode && isReleasingActivationKey) {
            if (keydownSpamTimerId !== null) {
              window.clearTimeout(keydownSpamTimerId);
              keydownSpamTimerId = null;
            }
            if (isDragGestureInProgress) return;
            releaseHoldSession();
          } else if (
            !hasCustomShortcut &&
            isReleasingActivationKey &&
            keydownSpamTimerId !== null
          ) {
            window.clearTimeout(keydownSpamTimerId);
            keydownSpamTimerId = null;
          }
          return;
        }

        if (isReleasingActivationKey || isReleasingModifier) {
          if (isToggleSession()) return;

          const shouldRelease =
            isHoldingKeys() || (activationHoldState.holdTimerFired && isReleasingModifier);

          if (shouldRelease) {
            clearHoldTimer();
            const elapsedSinceHoldStart = activationHoldState.startTimestamp
              ? Date.now() - activationHoldState.startTimestamp
              : 0;
            const heldLongEnoughForActivation =
              elapsedSinceHoldStart >= MIN_HOLD_FOR_ACTIVATION_AFTER_COPY_MS;
            const shouldActivateAfterCopy =
              activationHoldState.holdTimerFired &&
              heldLongEnoughForActivation &&
              (pluginRegistry.store.options.allowActivationInsideInput ||
                !isKeyboardEventTriggeredByInput(event));
            resetCopyConfirmation();
            if (shouldActivateAfterCopy) {
              actions.activate();
            } else {
              actions.releaseHold();
            }
          } else {
            deactivateRenderer();
          }
        }
      }),
      { capture: true },
    );

    eventListenerManager.addDocumentListener("copy", () => {
      if (isHoldingKeys()) {
        activationHoldState.copyWaiting = true;
      }
    });

    eventListenerManager.addWindowListener("keypress", ignoreRealInput(blockEnterIfNeeded), {
      capture: true,
    });

    eventListenerManager.addWindowListener(
      "pointermove",
      ignoreRealInput((event: PointerEvent) => {
        if (isPaused() || !event.isPrimary) return;
        const isTouchPointer = event.pointerType === "touch";
        actions.setTouchMode(isTouchPointer);
        if (isAnnotating()) {
          inspect.handlePointerMove(event);
          return;
        }
        if (isSelectionHeldByPill() || isEventFromOverlay(event, "data-react-grab-ignore-events"))
          return;
        // The selection stays on the anchor while Alt is held; the pointer
        // only picks what the anchor is measured against.
        if (inspect.measureAnchorElement() !== null) {
          inspect.trackMeasureTarget(event.clientX, event.clientY);
          return;
        }
        // releaseSpecsPin would keep a pin Shift is still holding, so a
        // screenshot drag that started under one drops it outright.
        if (
          isDragging() &&
          inspect.pinnedSpecsElement() !== null &&
          !inspect.isSpecsPinLocked() &&
          isScreenshotMode()
        ) {
          const dragDistance = calculateDragDistance(event.clientX, event.clientY);
          if (dragDistance.x > DRAG_THRESHOLD_PX || dragDistance.y > DRAG_THRESHOLD_PX) {
            inspect.unpinSpecs();
          }
        }
        if (isElementDetectionBlocked()) return;
        if (isTouchPointer && !isHoldingKeys() && !isActivated()) return;
        const isActiveState = isTouchPointer ? isHoldingKeys() : isActivated();
        // The flag check covers the small window after physical Shift
        // release but before the keyup handler commits — pointermove fires
        // with shiftKey=false in that gap, and unfreezing here would empty
        // frozenElements before commitShiftMultiSelection can read it.
        if (
          isActiveState &&
          !isPromptMode() &&
          isFrozenPhase() &&
          !event.shiftKey &&
          !isShiftMultiSelecting()
        ) {
          actions.unfreeze();
          clearKeyboardNavigation();
        }
        handlePointerMove(event.clientX, event.clientY, event.shiftKey);
      }),
      // capture (like every other pointer listener here) so detection
      // survives apps that stopPropagation() pointermove below window level
      // (gesture libraries, analytics/session-replay SDKs); passive because
      // the handler never calls preventDefault.
      { passive: true, capture: true },
    );

    eventListenerManager.addWindowListener(
      "pointerdown",
      ignoreRealInput((event: PointerEvent) => {
        if (dismissCompletedLabelsOnPress(event)) {
          pillDismissPointerId = event.pointerId;
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        if (isPaused() || event.button !== 0) return;
        if (!event.isPrimary) return;
        actions.setTouchMode(event.pointerType === "touch");
        if (!isDragging() && isEventFromOverlay(event, "data-react-grab-ignore-events")) return;

        // A pinned panel is the only thing taking presses: one that misses it
        // must not start a drag or a Shift multi-select under the pin. While
        // measuring, the pointer is over the far end of the measurement, not
        // the selection, so a press there must not copy either of them.
        // The exception is a pin Shift alone is holding: the press then
        // starts a screenshot drag, which lets go of the pin once it moves.
        const isPressingThroughShiftPin =
          isScreenshotMode() &&
          !inspect.isSpecsPinLocked() &&
          inspect.measureAnchorElement() === null;
        if (
          (inspect.pinnedSpecsElement() !== null || inspect.measureAnchorElement() !== null) &&
          !isPressingThroughShiftPin
        ) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (inspect.isSpecsPinLocked()) {
            inspect.closeSpecs();
            resumeHoverAtPointer();
          }
          return;
        }

        if (!inspect.pinnedSpecsElement()) inspect.openSpecsPreview(null);

        if (isAnnotating()) {
          inspect.handlePointerDown(event);
          try {
            document.documentElement.setPointerCapture(event.pointerId);
          } catch {}
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }

        if (isPromptMode()) {
          const bounds = selectionBounds();
          const isClickOnSelection =
            bounds &&
            event.clientX >= bounds.x &&
            event.clientX <= bounds.x + bounds.width &&
            event.clientY >= bounds.y &&
            event.clientY <= bounds.y + bounds.height;

          if (isClickOnSelection) {
            void handleInputSubmit();
          } else {
            handleInputCancel();
          }
          return;
        }

        if (isSelectionInteractionLocked()) {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }

        const didHandle = handlePointerDown(event.clientX, event.clientY, event.shiftKey);
        if (didHandle) {
          if (event.pointerId !== undefined) {
            // setPointerCapture throws NotFoundError for inactive pointer ids
            // (synthetic events, some Firefox touch paths); a throw here would
            // skip preventDefault and leak the pointerdown to the app while a
            // drag is already tracked.
            try {
              document.documentElement.setPointerCapture(event.pointerId);
            } catch {}
          }
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }),
      { capture: true },
    );

    eventListenerManager.addWindowListener(
      "pointerup",
      ignoreRealInput((event: PointerEvent) => {
        if (event.button !== 0) return;
        if (!event.isPrimary) return;
        if (event.pointerId === pillDismissPointerId) {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        if (isPaused()) return;
        if (isAnnotating()) {
          // A stroke can end over the toolbar, so the release always finishes
          // it; a release that belongs to the toolbar is then left for the
          // toolbar, which is still waiting on it to end its own press.
          inspect.handlePointerUp(event);
          if (isEventFromOverlay(event, "data-react-grab-ignore-events")) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        if (isEventFromOverlay(event, "data-react-grab-ignore-events")) return;
        // A press that went through a Shift-held specs pin and never moved
        // far enough to drop it is a Shift+click under the pin, which the
        // pin swallows.
        if (isDragging() && inspect.pinnedSpecsElement() !== null) {
          cancelActiveDrag();
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        const isActive = isRendererActive() || isSelectionInteractionLocked() || isDragging();
        const hasModifierKeyHeld = event.metaKey || event.ctrlKey;
        handlePointerUp(event.clientX, event.clientY, hasModifierKeyHeld, event.shiftKey);
        if (isActive) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }),
      { capture: true },
    );

    eventListenerManager.addWindowListener(
      "contextmenu",
      ignoreRealInput((event: MouseEvent) => {
        if (isPaused()) return;
        if (isHoldingKeys()) {
          clearHoldTimer();
          actions.releaseHold();
          resetCopyConfirmation();
          return;
        }
        if (!isRendererActive() || isCopying() || isPromptMode()) return;
        if (isAnnotating()) {
          const isFromOverlay = isEventFromOverlay(event, "data-react-grab-ignore-events");
          if (!isFromOverlay) event.preventDefault();
          return;
        }
        cancelActiveDrag();
        if (!store.wasActivatedByToggle) {
          clearHoldTimer();
          resetCopyConfirmation();
          deactivateRenderer();
        }
      }),
      { capture: true },
    );

    eventListenerManager.addWindowListener(
      "pointercancel",
      ignoreRealInput((event: PointerEvent) => {
        if (!event.isPrimary) return;
        if (event.pointerId === pillDismissPointerId) pillDismissPointerId = null;
        inspect.cancelPointerGesture();
        cancelActiveDrag();
      }),
      { capture: true },
    );

    eventListenerManager.addWindowListener(
      "click",
      ignoreRealInput((event: MouseEvent) => {
        if (pillDismissPointerId !== null && event.detail > 0) {
          pillDismissPointerId = null;
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        if (isEventFromOverlay(event, "data-react-grab-ignore-events")) return;

        if (isRendererActive() || didJustDrag()) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }),
      { capture: true },
    );

    // These react to the real environment (tab switches, window focus), which
    // the scripted demo must ignore: a visitor blurring the window mid-showcase
    // would otherwise cancel the synthetic drag or deactivate the renderer
    // under the still-running choreography. ignoreRealInput can't cover them
    // because they aren't dispatchable input events.
    if (!IS_DEMO) {
      eventListenerManager.addDocumentListener("visibilitychange", () => {
        if (document.hidden) {
          endPause();
          actions.clearGrabbedBoxes();
          const storeActivationTimestamp = store.activationTimestamp;
          if (
            isActivated() &&
            !isPromptMode() &&
            storeActivationTimestamp !== null &&
            Date.now() - storeActivationTimestamp > BLUR_DEACTIVATION_THRESHOLD_MS
          ) {
            deactivateRenderer();
          }
        }
      });

      // On blur we release the hold state (modifier keyup events are lost when
      // the window loses focus) but do not deactivate if already active, since
      // the user may alt-tab back.
      eventListenerManager.addWindowListener("blur", () => {
        endPauseIfFocusLeftWindow(document);
        cancelActiveDrag();
        if (isHoldingKeys()) {
          clearHoldTimer();
          actions.releaseHold();
          resetCopyConfirmation();
        }
        // Modifier keyup events are lost on blur, so a shift release that
        // would have committed the multi-selection never fires. Clear the
        // flag here so the pointermove unfreeze guard and the arrow
        // navigation guard don't stay blocked indefinitely. Frozen elements
        // are intentionally preserved so the user can resume on refocus.
        stopShiftMultiSelecting();
      });
    }

    eventListenerManager.addWindowListener("focus", () => {
      lastWindowFocusTimestamp = Date.now();
    });

    eventListenerManager.addWindowListener(
      "focusin",
      (event: FocusEvent) => {
        if (isEventFromOverlay(event, REACT_GRAB_ATTRIBUTE_NAME)) {
          event.stopPropagation();
        }
      },
      { capture: true },
    );

    const redetectElementUnderPointer = () => {
      if (store.isTouchMode && !isHoldingKeys() && !isActivated()) return;
      if (
        !isElementDetectionBlocked() &&
        !isFrozenPhase() &&
        !isDragging() &&
        store.frozenElements.length === 0
      ) {
        const candidate = getElementAtPosition(pointer().x, pointer().y);
        actions.setDetectedElement(candidate);
      }
    };

    let boundsRecalcIntervalId: number | null = null;
    let viewportChangeFrameId: number | null = null;
    let scrollChangeFrameId: number | null = null;

    const handleViewportChange = () => {
      invalidateInteractionCaches();
      refreshPointerEventsFreezeShields();
      redetectElementUnderPointer();
      setScrollVersion((version) => version + 1);
      actions.incrementViewportVersion();
    };

    // A trackpad gesture emits scroll events far faster than the display
    // refreshes, and every one of them would otherwise re-run a hit test plus a
    // full reactive bounds pass. Coalescing into a frame keeps the overlay in
    // step with the scrolled paint (rAF runs before paint) while collapsing the
    // burst into a single update.
    const scheduleViewportChange = () => {
      // Cache invalidation stays synchronous: it is a handful of map clears, and
      // deferring it would let a pointer hit test in the same
      // frame resolve geometry from before the scroll.
      invalidateInteractionCaches();
      if (scrollChangeFrameId !== null) return;
      scrollChangeFrameId = nativeRequestAnimationFrame(() => {
        scrollChangeFrameId = null;
        handleViewportChange();
      });
    };

    // Unlike scroll, resize can flip visibility synchronously (media and
    // container queries), so the visibility cache's TTL is not a safe
    // staleness bound here. Resize is rare enough that the extra
    // getComputedStyle refill cost doesn't matter.
    const handleViewportResize = () => {
      clearVisibilityCache();
      handleViewportChange();
    };

    eventListenerManager.addWindowListener("scroll", scheduleViewportChange, {
      capture: true,
      passive: true,
    });

    let previousViewportWidth = window.innerWidth;
    let previousViewportHeight = window.innerHeight;

    eventListenerManager.addWindowListener("resize", () => {
      const currentViewportWidth = window.innerWidth;
      const currentViewportHeight = window.innerHeight;

      if (previousViewportWidth > 0 && previousViewportHeight > 0) {
        const scaleX = currentViewportWidth / previousViewportWidth;
        const scaleY = currentViewportHeight / previousViewportHeight;
        const isUniformScale = Math.abs(scaleX - scaleY) < ZOOM_DETECTION_THRESHOLD;
        const hasScaleChanged = Math.abs(scaleX - 1) > ZOOM_DETECTION_THRESHOLD;

        if (isUniformScale && hasScaleChanged) {
          actions.setPointer({
            x: pointer().x * scaleX,
            y: pointer().y * scaleY,
          });
        }
      }

      previousViewportWidth = currentViewportWidth;
      previousViewportHeight = currentViewportHeight;

      handleViewportResize();
    });

    const visualViewport = window.visualViewport;
    if (visualViewport) {
      const { signal } = eventListenerManager;
      visualViewport.addEventListener("resize", handleViewportResize, {
        signal,
      });
      visualViewport.addEventListener("scroll", scheduleViewportChange, {
        signal,
      });
    }

    const scheduleBoundsSync = () => {
      if (viewportChangeFrameId !== null) return;

      viewportChangeFrameId = nativeRequestAnimationFrame(() => {
        viewportChangeFrameId = null;
        actions.incrementViewportVersion();
      });
    };

    createEffect(() => {
      const shouldRunInterval =
        pluginRegistry.store.theme.enabled &&
        (isActivated() ||
          isCopying() ||
          store.labelInstances.length > 0 ||
          store.grabbedBoxes.length > 0);

      if (shouldRunInterval) {
        if (boundsRecalcIntervalId !== null) return;

        boundsRecalcIntervalId = window.setInterval(() => {
          actions.relinkLiveElements();
          if (labelController.dismissCompletedIfAnchorDetached()) resumeHoverAtPointer();
          scheduleBoundsSync();
        }, BOUNDS_RECALC_INTERVAL_MS);
        return;
      }

      if (boundsRecalcIntervalId !== null) {
        window.clearInterval(boundsRecalcIntervalId);
        boundsRecalcIntervalId = null;
      }

      if (viewportChangeFrameId !== null) {
        nativeCancelAnimationFrame(viewportChangeFrameId);
        viewportChangeFrameId = null;
      }
    });

    onCleanup(() => {
      if (boundsRecalcIntervalId !== null) {
        window.clearInterval(boundsRecalcIntervalId);
      }
      if (viewportChangeFrameId !== null) {
        nativeCancelAnimationFrame(viewportChangeFrameId);
      }
      if (scrollChangeFrameId !== null) {
        nativeCancelAnimationFrame(scrollChangeFrameId);
      }
    });

    eventListenerManager.addDocumentListener(
      "copy",
      ignoreRealInput((event: ClipboardEvent) => {
        if (isPromptMode() || isEventFromOverlay(event, "data-react-grab-ignore-events")) {
          return;
        }
        if (isRendererActive()) {
          event.preventDefault();
        }
      }),
      { capture: true },
    );

    // A pending image would overwrite any copy that lands before it: the
    // page's own copy or cut, or a host's copyContent(). Grab's own text copy
    // fires this too, but always before the image that follows it starts.
    const cancelScreenshotCapturesForNewerCopy = () => labelController.cancelScreenshotCaptures();
    eventListenerManager.addWindowListener("copy", cancelScreenshotCapturesForNewerCopy, {
      capture: true,
    });
    eventListenerManager.addWindowListener("cut", cancelScreenshotCapturesForNewerCopy, {
      capture: true,
    });

    onCleanup(() => {
      const cleanupErrors: unknown[] = [];
      collectCleanupError(stopForwardingSameOriginFrameEvents, cleanupErrors);
      collectCleanupError(() => eventListenerManager.abort(), cleanupErrors);
      cancelScheduledDragPreviewUpdate();
      if (keydownSpamTimerId) window.clearTimeout(keydownSpamTimerId);
      collectCleanupError(clearCopyFeedbackCooldown, cleanupErrors);
      if (stopToolbarMenuTracking) {
        collectCleanupError(stopToolbarMenuTracking, cleanupErrors);
      }
      stopToolbarMenuTracking = null;
      grabbedBoxTimeouts.forEach((timeoutId) => window.clearTimeout(timeoutId));
      grabbedBoxTimeouts.clear();
      collectCleanupError(labelController.cancelAllFades, cleanupErrors);
      retryCopyByInstanceId.clear();
      collectCleanupError(autoScroller.stop, cleanupErrors);
      collectCleanupError(unfreezeGlobalInteractions, cleanupErrors);
      collectCleanupError(() => restoreHostBodyStyle("userSelect"), cleanupErrors);
      collectCleanupError(() => restoreHostBodyStyle("touchAction"), cleanupErrors);
      collectCleanupError(keyboardClaimer.restore, cleanupErrors);
      collectCleanupError(() => setScopeContainer(null), cleanupErrors);
      throwCollectedErrors(cleanupErrors, "Disposing React Grab failed");
    });

    const resolvedCssText = typeof cssText === "string" ? cssText : "";
    // Demo mode is display-only: nothing inside the overlay should intercept the
    // host page's real clicks or cursor (the showcase is driven via the API), so
    // make the entire shadow overlay click-through.
    const overlayCssText = IS_DEMO
      ? `${resolvedCssText}\n* { pointer-events: none !important; }`
      : resolvedCssText;
    const {
      root: rendererRoot,
      host: rendererHost,
      cancelPendingAttachment,
    } = mountRoot(overlayCssText);
    onCleanup(cancelPendingAttachment);

    const themeWatcher = watchAppTheme(rendererHost);
    onCleanup(themeWatcher.cleanup);

    const isThemeEnabled = createMemo(() => pluginRegistry.store.theme.enabled);
    const isSelectionBoxThemeEnabled = createMemo(
      () => pluginRegistry.store.theme.selectionBox.enabled,
    );
    const isElementLabelThemeEnabled = createMemo(
      () => pluginRegistry.store.theme.elementLabel.enabled,
    );
    const isDragBoxThemeEnabled = createMemo(() => pluginRegistry.store.theme.dragBox.enabled);
    const isSelectionSuppressed = createMemo(
      () => didJustCopy() || (isToolbarSelectHovered() && !isFrozenPhase()),
    );
    const hasDragPreviewBounds = createMemo(() => dragPreviewBounds().length > 0);

    const inspectElement = createMemo(() => {
      if (!isRendererActive() || isAnnotating()) return null;
      // Shift and Alt each hold whatever was being inspected when they went
      // down, so held together they hold the same element.
      const heldElement = inspect.pinnedSpecsElement() ?? inspect.measureAnchorElement();
      if (heldElement) {
        void viewportVersion();
        return isElementConnected(heldElement) ? heldElement : null;
      }
      if (isSelectionSuppressed()) return null;
      const element = effectiveElement();
      return element && isElementConnected(element) ? element : null;
    });

    const styleTarget = createMemo(() => {
      if (
        !isEnabled() ||
        isPaused() ||
        isAnnotating() ||
        isPromptMode() ||
        isCopying() ||
        isDragging()
      )
        return null;
      void viewportVersion();
      const pill = copiedPill();
      const element = pill ? pill.element : inspectElement();
      return isElementConnected(element) && !getElementAdapter(element) ? element : null;
    });

    const specsElement = createMemo(() => {
      if (!isEnabled() || isPaused() || isAnnotating() || isPromptMode() || isCopying())
        return null;
      const pinned = inspect.pinnedSpecsElement();
      if (pinned) {
        void viewportVersion();
        return isElementConnected(pinned) ? pinned : null;
      }
      const preview = inspect.specsPreviewElement();
      if (preview !== null) return styleTarget() === preview ? preview : null;
      return inspect.isSpecsEnabled() && isRendererActive() ? styleTarget() : null;
    });

    const [shouldAnchorStylePanel, setShouldAnchorStylePanel] = createSignal(false);

    const openStylePreview = (element: Element) =>
      batch(() => {
        setShouldAnchorStylePanel(true);
        inspect.openSpecsPreview(element);
      });

    const openStyleEditor = (element: Element, anchorToStyleButton = true) => {
      setShouldAnchorStylePanel(anchorToStyleButton);
      if (inspect.pinnedSpecsElement() === element && inspect.isSpecsPinLocked()) return;
      batch(() => {
        inspect.openSpecsPreview(null);
        inspect.lockSpecsPin(element);
      });
      queueMicrotask(() => {
        if (specsElement() !== element) return;
        focusInOverlay(
          rendererHost.shadowRoot?.querySelector<HTMLElement>("[data-react-grab-specs-panel]"),
          { preventScroll: true },
        );
      });
    };

    // Reaching for the specs panel would normally move the hover off the
    // element it describes. Holding Shift pins the panel to that element, so
    // the pointer can travel to the panel and switch properties off and on.
    createEffect(
      on(
        isShiftKeyHeld,
        (isShiftHeld) => {
          if (!isShiftHeld) {
            inspect.releaseSpecsPin();
            return;
          }
          if (inspect.pinnedSpecsElement() || isDragging()) return;
          const element = specsElement();
          if (element) {
            if (inspect.specsPreviewElement() === null) setShouldAnchorStylePanel(false);
            inspect.pinSpecs(
              element,
              pointer(),
              isPositionInsideElement(
                getPointerPosition(),
                rendererHost.shadowRoot?.querySelector("[data-react-grab-specs-panel]"),
              ),
            );
          }
        },
        { defer: true },
      ),
    );

    // Redlines show the spacing around the hovered element. Holding Alt
    // turns them on if they are off and anchors them to that element, so the
    // pointer can go to another element and read the distances between the two.
    createEffect(
      on(
        isAltKeyHeld,
        (isAltHeld) => {
          if (!isAltHeld) {
            const lastPointer = inspect.stopMeasuring();
            if (lastPointer) handlePointerMove(lastPointer.x, lastPointer.y, isShiftKeyHeld());
            return;
          }
          if (!inspect.isRedlinesEnabled() || isPromptMode() || isDragging()) return;
          const element = inspectElement();
          if (element) inspect.startMeasuring(element);
        },
        { defer: true },
      ),
    );

    createEffect(() => {
      if (isPaused()) return;
      if (
        (inspect.pinnedSpecsElement() || inspect.specsPreviewElement()) &&
        specsElement() === null
      ) {
        inspect.closeSpecs();
      }
      if (inspect.measureAnchorElement() !== null && inspectElement() === null)
        inspect.stopMeasuring();
    });

    // Overrides stay on the page after the overlay is put away, so the count
    // is read whether or not it is active. Re-read on the viewport version
    // too: an override the app has since overwritten drops out of the list.
    const styleChangeCount = createMemo(() => {
      void inspect.styleOverridesVersion();
      void viewportVersion();
      return getAllStyleOverrides().length;
    });

    const [changesMenuPosition, setChangesMenuPosition] = createSignal<DropdownAnchor | null>(null);
    let stopChangesMenuTracking: (() => void) | null = null;
    onCleanup(() => stopChangesMenuTracking?.());

    const dismissChangesMenu = () => {
      stopChangesMenuTracking?.();
      stopChangesMenuTracking = null;
      setChangesMenuPosition(null);
    };

    const handleToggleChangesMenu = () => {
      if (changesMenuPosition() !== null) {
        dismissChangesMenu();
        return;
      }
      dismissToolbarMenu();
      stopChangesMenuTracking = trackDropdownPosition(
        computeDropdownAnchor,
        setChangesMenuPosition,
      );
    };

    createEffect(
      on(styleChangeCount, (changeCount) => {
        if (changeCount === 0) dismissChangesMenu();
      }),
    );

    // Reopens the specs panel on an element with changes, locked so it stays
    // open without a key held, and activates whatever that needs.
    const configureStyleChanges = (element: Element) => {
      dismissChangesMenu();
      if (!isElementConnected(element)) return;
      if (!isActivated()) {
        actions.setWasActivatedByToggle(true);
        activateRenderer();
      }
      if (isAnnotating()) selectGrabTool();
      openStyleEditor(element, false);
    };

    const inspectRendererState: InspectRendererState = {
      specsElement,
      specsComponentName: () => {
        const element = specsElement();
        const pill = copiedPill();
        if (element && pill?.element === element) return pill.componentName;
        return element === effectiveElement() ? resolvedComponentName() : undefined;
      },
      isStyleOpen: () => specsElement() !== null && specsElement() === styleTarget(),
      shouldAnchorStylePanel: () =>
        shouldAnchorStylePanel() &&
        Boolean(inspect.pinnedSpecsElement() || inspect.specsPreviewElement()),
      isStyleButtonPreview,
      stylePillId: () => (styleTarget() ? copiedPill()?.id : undefined),
      isSpecsEnabled: inspect.isSpecsEnabled,
      isRedlinesEnabled: inspect.isRedlinesEnabled,
      isAutoScreenshotEnabled: inspect.isAutoScreenshotEnabled,
      isScreenshotMode,
      annotationTool: inspect.annotationTool,
      element: inspectElement,
      measureTarget: inspect.measureTargetElement,
      pointer,
      viewportVersion,
      strokes: inspect.strokes,
      draftStroke: inspect.draftStroke,
      annotationColor: inspect.annotationColor,
      texts: inspect.texts,
      textDraft: inspect.textDraft,
      hasAnnotations: inspect.hasAnnotations,
      selectedAnnotationIds: inspect.selectedAnnotationIds,
      annotationMarqueeRect: inspect.marqueeRect,
      annotationEditCursor: inspect.editCursor,
      isTransformingAnnotations: inspect.isTransforming,
      annotationSelectionFrame: inspect.selectionFrame,
      selectedAnnotationFrames: inspect.selectedAnnotationFrames,
      getPreviewAnnotationStroke: inspect.getPreviewStroke,
      getPreviewAnnotationText: inspect.getPreviewText,
      annotationTransformLabel: inspect.transformLabel,
      isSpecsPinned: () => inspect.pinnedSpecsElement() !== null,
      pinnedSpecsCursor: inspect.pinnedSpecsCursor,
      isSpecsPinLocked: inspect.isSpecsPinLocked,
      styleOverridesVersion: inspect.styleOverridesVersion,
      styleChangeCount,
      changesMenuPosition,
      onSpecsPanelHoverChange: inspect.setSpecsPanelHovered,
      onSpecsPanelEngagedChange: inspect.setSpecsPanelEngaged,
      onToggleSpecsPinLock: inspect.toggleSpecsPinLock,
      // Changing a property moves things: the selection box, the redlines and
      // the panel's own placement all re-measure on the viewport version.
      onSpecsStyleChange: (mutate) => {
        const versionBeforeChange = inspect.styleOverridesVersion();
        const result = inspect.changeStyles(mutate);
        if (inspect.styleOverridesVersion() !== versionBeforeChange) {
          actions.incrementViewportVersion();
        }
        return result;
      },
      onToggleChangesMenu: () => handleToggleChangesMenu(),
      onDismissChangesMenu: () => dismissChangesMenu(),
      onConfigureStyleChanges: (element) => configureStyleChanges(element),
      onOpenStyle: () => {
        const element = styleTarget();
        if (!element) return;
        if (inspect.pinnedSpecsElement() === element) inspect.unpinSpecs();
        else openStyleEditor(element);
      },
      onPreviewStyle: () => {
        if (inspect.pinnedSpecsElement() || isAnyPopoverOpen()) return;
        const element = styleTarget();
        if (element) openStylePreview(element);
      },
      onLeaveStylePreview: dismissStyleButtonPreview,
      onToggleSpecs: inspect.toggleSpecs,
      onToggleRedlines: inspect.toggleRedlines,
      onToggleAutoScreenshot: inspect.toggleAutoScreenshot,
      onSelectAnnotationTool: handleSelectAnnotationTool,
      onSelectAnnotationColor: inspect.selectAnnotationColor,
      onClearAnnotations: clearAnnotationsOrSelection,
      onTextDraftChange: inspect.setTextDraftValue,
      onTextDraftCommit: inspect.commitTextDraft,
      onTextDraftCancel: inspect.discardTextDraft,
    };

    const selectionVisible = createMemo(() => {
      if (!isThemeEnabled()) return false;
      if (!isSelectionBoxThemeEnabled()) return false;
      if (isSelectionSuppressed()) return false;
      if (hasDragPreviewBounds()) return true;
      return isSelectionElementVisible();
    });

    const selectionTagName = createMemo(() => {
      const element = selectionElement();
      if (!element) return undefined;
      return getTagName(element) || undefined;
    });

    const selectionLabelVisible = createMemo(() => {
      if (!isThemeEnabled()) return false;
      if (!isElementLabelThemeEnabled()) return false;
      if (isSelectionSuppressed()) return false;

      return isSelectionElementVisible();
    });

    const labelInstanceCache = new Map<string, SelectionLabelInstance>();

    const recomputeLabelInstance = (instance: SelectionLabelInstance): SelectionLabelInstance => {
      const liveElements = instance.elements?.filter(isElementConnected) ?? [];
      const instanceElement = instance.element;

      let liveBoundsList: OverlayBounds[] | null = null;
      if (liveElements.length > 0) {
        liveBoundsList = liveElements.map(createElementBounds);
      } else if (instanceElement && isElementConnected(instanceElement)) {
        liveBoundsList = [createElementBounds(instanceElement)];
      }

      let newBounds = instance.bounds;
      let newBoundsMultiple = instance.boundsMultiple;
      if (liveBoundsList) {
        newBounds =
          liveBoundsList.length > 1
            ? createFlatOverlayBounds(combineBounds(liveBoundsList))
            : liveBoundsList[0];
        if (instance.boundsMultiple !== undefined) {
          newBoundsMultiple =
            instance.boundsMultiple.length > 1 &&
            instance.boundsMultiple.length === instance.elements?.length
              ? liveBoundsList
              : [newBounds];
        }
      }

      const previousInstance = labelInstanceCache.get(instance.id);
      const previousBoundsMultiple = previousInstance?.boundsMultiple;
      const boundsMultipleUnchanged =
        previousBoundsMultiple === newBoundsMultiple ||
        (previousBoundsMultiple !== undefined &&
          newBoundsMultiple !== undefined &&
          previousBoundsMultiple.length === newBoundsMultiple.length &&
          previousBoundsMultiple.every(
            (bounds, index) =>
              bounds.x === newBoundsMultiple![index].x &&
              bounds.y === newBoundsMultiple![index].y &&
              bounds.width === newBoundsMultiple![index].width &&
              bounds.height === newBoundsMultiple![index].height,
          ));
      if (
        previousInstance &&
        previousInstance.element === instance.element &&
        previousInstance.status === instance.status &&
        previousInstance.errorMessage === instance.errorMessage &&
        previousInstance.statusText === instance.statusText &&
        previousInstance.thumbnailUrl === instance.thumbnailUrl &&
        previousInstance.copiedContent === instance.copiedContent &&
        previousInstance.copiedMetadata === instance.copiedMetadata &&
        previousInstance.isCapturingScreenshot === instance.isCapturingScreenshot &&
        previousInstance.screenshotErrorMessage === instance.screenshotErrorMessage &&
        previousInstance.promptTarget === instance.promptTarget &&
        previousInstance.isImageOnlyCopy === instance.isImageOnlyCopy &&
        previousInstance.bounds.x === newBounds.x &&
        previousInstance.bounds.y === newBounds.y &&
        previousInstance.bounds.width === newBounds.width &&
        previousInstance.bounds.height === newBounds.height &&
        boundsMultipleUnchanged
      ) {
        return previousInstance;
      }
      const newBoundsCenterX = newBounds.x + newBounds.width / 2;
      const newBoundsHalfWidth = newBounds.width / 2;
      let newMouseX: number;
      if (instance.mouseXOffsetRatio !== undefined && newBoundsHalfWidth > 0) {
        newMouseX = newBoundsCenterX + instance.mouseXOffsetRatio * newBoundsHalfWidth;
      } else if (instance.mouseXOffsetFromCenter !== undefined) {
        newMouseX = newBoundsCenterX + instance.mouseXOffsetFromCenter;
      } else {
        newMouseX = instance.mouseX ?? newBoundsCenterX;
      }
      const newCached = {
        ...instance,
        bounds: newBounds,
        boundsMultiple: newBoundsMultiple,
        mouseX: newMouseX,
      };
      labelInstanceCache.set(instance.id, newCached);
      return newCached;
    };

    const computedLabelInstances = createMemo(() => {
      if (!areLabelInstancesShown()) return [];
      void viewportVersion();
      const currentIds = new Set(store.labelInstances.map((instance) => instance.id));
      for (const cachedId of labelInstanceCache.keys()) {
        if (!currentIds.has(cachedId)) {
          labelInstanceCache.delete(cachedId);
        }
      }
      return store.labelInstances.map(recomputeLabelInstance);
    });

    const computedLabelInstanceById = createMemo(
      () => new Map(computedLabelInstances().map((instance) => [instance.id, instance])),
    );

    const labelInstanceAccessorById = new Map<string, SelectionLabelInstanceAccessor>();
    const labelInstanceAccessors = createMemo((): SelectionLabelInstanceAccessor[] => {
      const currentInstances = computedLabelInstances();
      const currentInstanceIds = new Set(currentInstances.map((instance) => instance.id));
      for (const instanceId of labelInstanceAccessorById.keys()) {
        if (!currentInstanceIds.has(instanceId)) labelInstanceAccessorById.delete(instanceId);
      }

      return currentInstances.map((instance) => {
        const cachedAccessor = labelInstanceAccessorById.get(instance.id);
        if (cachedAccessor) return cachedAccessor;

        const instanceId = instance.id;
        const instanceAccessor: SelectionLabelInstanceAccessor = {
          read: () => computedLabelInstanceById().get(instanceId) ?? null,
        };
        labelInstanceAccessorById.set(instanceId, instanceAccessor);
        return instanceAccessor;
      });
    });

    const computedGrabbedBoxes = createMemo(() => {
      if (!isThemeEnabled()) return [];
      if (!pluginRegistry.store.theme.grabbedBoxes.enabled) return [];
      void viewportVersion();
      return store.grabbedBoxes.map((box) => {
        if (!isElementConnected(box.element)) {
          return box;
        }
        return {
          ...box,
          bounds: createElementBounds(box.element),
        };
      });
    });

    const dragVisible = createMemo(
      () =>
        isThemeEnabled() &&
        isDragBoxThemeEnabled() &&
        isRendererActive() &&
        isDraggingBeyondThreshold(),
    );

    const labelVariant = createMemo<ElementLabelVariant>(() =>
      isCopying() ? "processing" : "hover",
    );

    const labelVisible = createMemo(() => {
      if (!isThemeEnabled()) return false;
      const themeEnabled = isElementLabelThemeEnabled();
      const inPromptMode = isPromptMode();
      const copying = isCopying();
      const rendererActive = isRendererActive();
      const dragging = isDragging();
      const hasElement = Boolean(effectiveElement());
      const toolbarSelectHovered = isToolbarSelectHovered();
      const frozen = isFrozenPhase();

      if (!themeEnabled) return false;
      if (inPromptMode) return false;
      if (toolbarSelectHovered && !frozen) return false;
      if (copying) return true;
      return rendererActive && !dragging && hasElement;
    });

    const withSelectionInteractionLock = async <T,>(operation: () => Promise<T>): Promise<T> => {
      actions.incrementSelectionInteractionLockDepth();
      try {
        return await operation();
      } finally {
        actions.decrementSelectionInteractionLockDepth();
      }
    };

    const createPerformWithFeedback = (
      element: Element,
      elements: Element[],
      tagName: string | undefined,
      componentName: string | undefined,
      options?: PerformWithFeedbackOptions,
    ) => {
      return async (action: () => Promise<boolean>): Promise<void> => {
        await withSelectionInteractionLock(async () => {
          const singleElementBounds = options?.fallbackBounds ?? null;
          const fallbackSelectionBounds = options?.fallbackSelectionBounds ?? [];
          const position = options?.position ?? pointer();
          const frozenBounds = frozenElementsBounds();
          const hasMultipleElements = elements.length > 1;

          const labelBounds = hasMultipleElements
            ? createFlatOverlayBounds(combineBounds(frozenBounds))
            : singleElementBounds;

          const signal = startCopyOperation();
          const shouldDeactivateOnFailure = store.wasActivatedByToggle;
          let didSucceed = false;
          let selectionBoundsForLabel: OverlayBounds[];
          if (hasMultipleElements) {
            selectionBoundsForLabel = frozenBounds;
          } else if (singleElementBounds) {
            selectionBoundsForLabel = [singleElementBounds];
          } else {
            selectionBoundsForLabel = fallbackSelectionBounds;
          }

          if (labelBounds) {
            const labelCursorX = hasMultipleElements
              ? labelBounds.x + labelBounds.width / 2
              : position.x;

            const labelInstanceId = labelController.createInstance(
              labelBounds,
              tagName || "element",
              componentName,
              "copying",
              {
                element,
                mouseX: labelCursorX,
                elements: hasMultipleElements ? elements : undefined,
                boundsMultiple: selectionBoundsForLabel,
              },
            );

            let errorMessage: string | undefined;

            try {
              didSucceed = await action();
              if (!didSucceed) {
                errorMessage = "Failed to copy";
              }
            } catch (error) {
              errorMessage = normalizeErrorMessage(error, "Action failed");
            }

            labelController.updateAfterCopy(labelInstanceId, didSucceed, errorMessage);
          } else {
            try {
              didSucceed = await action();
            } catch (error) {
              reportRecoverableError(
                new RecoverableError("Action failed without feedback bounds", error),
              );
            }
          }

          if (signal.aborted) return;
          if (didSucceed) {
            completeSuccessfulCopy();
          } else if (shouldDeactivateOnFailure) {
            deactivateRenderer();
          } else {
            actions.unfreeze();
          }
        });
      };
    };

    const buildActionContext = (options: BuildActionContextOptions): ContextMenuActionContext => {
      const {
        element,
        filePath,
        lineNumber,
        tagName,
        componentName,
        position,
        performWithFeedbackOptions,
      } = options;

      const elements = store.frozenElements.length > 0 ? store.frozenElements : [element];

      const copyAction = () => {
        keyboardSelection.clear();
        performCopyWithLabel({
          element,
          cursorX: position.x,
          selectedElements: elements.length > 1 ? elements : undefined,
          shouldDeactivateOnFailure: store.wasActivatedByToggle,
        });
      };

      const defaultEnterPromptMode = () => {
        labelController.clearAll();
        clearPendingToolbarSelection();
        preparePromptMode(element, position.x, position.y);
        actions.setPointer({ x: position.x, y: position.y });
        actions.setFrozenElement(element);
        activatePromptMode();
        if (!isActivated()) {
          activateRenderer();
        }
      };

      const context: ContextMenuActionContext = {
        element,
        elements,
        filePath,
        lineNumber,
        componentName,
        tagName,
        enterPromptMode: defaultEnterPromptMode,
        copy: copyAction,
        hooks: {
          transformHtmlContent: pluginRegistry.hooks.transformHtmlContent,
          onOpenFile: pluginRegistry.hooks.onOpenFile,
          transformOpenFileUrl: pluginRegistry.hooks.transformOpenFileUrl,
        },
        performWithFeedback: createPerformWithFeedback(
          element,
          elements,
          tagName,
          componentName,
          performWithFeedbackOptions,
        ),
        hideContextMenu: () => {},
        cleanup: () => {
          if (store.wasActivatedByToggle) {
            deactivateRenderer();
          } else {
            actions.unfreeze();
          }
        },
      };

      const transformedContext = pluginRegistry.hooks.transformActionContext(context);
      return { ...context, ...transformedContext };
    };

    const computeDropdownAnchor = (): DropdownAnchor | null => {
      if (!toolbarElement) return null;
      const toolbarRect = toolbarElement.getBoundingClientRect();
      const edge = getNearestEdge(toolbarRect);

      if (edge === "left" || edge === "right") {
        return {
          x: edge === "left" ? toolbarRect.right : toolbarRect.left,
          y: toolbarRect.top + toolbarRect.height / 2,
          edge,
        };
      }

      return {
        x: toolbarRect.left + toolbarRect.width / 2,
        y: edge === "top" ? toolbarRect.bottom : toolbarRect.top,
        edge,
      };
    };

    // Keep the hierarchy dropdown anchored to the toolbar while there is an
    // element being selected; Solid tears the tracker down when the source
    // clears or the root disposes.
    createEffect(() => {
      if (!hasHierarchySource()) return;
      const stopTracking = trackDropdownPosition(computeDropdownAnchor, setHierarchyMenuPosition);
      onCleanup(() => {
        stopTracking();
        setHierarchyMenuPosition(null);
      });
    });

    const dismissToolbarMenu = () => {
      stopToolbarMenuTracking?.();
      stopToolbarMenuTracking = null;
      setToolbarMenuPosition(null);
    };

    const toolbarMenuActions = createMemo(() =>
      pluginRegistry.store.actions.filter((action) => action.showInToolbarMenu === true),
    );

    createEffect(() => {
      if (toolbarMenuActions().length < TOOLBAR_MENU_MIN_ACTION_COUNT) dismissToolbarMenu();
    });

    const handleToggleToolbarMenu = () => {
      if (toolbarMenuActions().length < TOOLBAR_MENU_MIN_ACTION_COUNT) return;
      if (toolbarMenuPosition() !== null) {
        dismissToolbarMenu();
      } else {
        stopToolbarMenuTracking?.();
        stopToolbarMenuTracking = trackDropdownPosition(
          computeDropdownAnchor,
          setToolbarMenuPosition,
        );
      }
    };

    const handleSetDefaultAction = (actionId: string) => {
      updateToolbarState({ defaultAction: normalizeToolbarDefaultActionId(actionId) });
      if (isPendingToolbarSelection()) setPendingToolbarActionId(actionId);
    };

    const getLabelCaptureRect = (instance: SelectionLabelInstance) => {
      const anchorElements =
        instance.elements && instance.elements.length > 0 ? instance.elements : [instance.element];
      const liveBoundsList: OverlayBounds[] = anchorElements
        .filter(isElementConnected)
        .map(createElementBounds);
      if (instance.selectionPageRect) {
        liveBoundsList.push(createBoundsFromDragRect(instance.selectionPageRect));
      }
      const captureBounds =
        liveBoundsList.length > 0 ? combineBounds(liveBoundsList) : instance.bounds;
      return padPageRect(
        createPageRectFromBounds(captureBounds),
        SCREENSHOT_SELECTION_PADDING_PX,
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      );
    };

    let screenshotWritePermission: PermissionStatus | undefined;
    void getScreenshotWritePermission().then((permission) => {
      screenshotWritePermission = permission;
    });

    // The camera's click issues the clipboard write in its own call stack,
    // before the image has rendered; the automatic capture issues it as soon
    // as the copy lands, moments after the gesture that made the copy, and a
    // browser that refuses that later write gets "Couldn't copy image" while
    // the text copy stays. Any newer clipboard write or the pill's removal
    // cancels the capture, and the pending image then rejects so this write
    // cannot overwrite the newer one.
    const copyLabelScreenshot = (instanceId: string, isImageOnly: boolean) => {
      const instance = store.labelInstances.find(
        (labelInstance) => labelInstance.id === instanceId,
      );
      if (!instance || instance.status !== "copied" || instance.isCapturingScreenshot) return;
      const { copiedContent, copiedMetadata } = instance;
      if (copiedContent === undefined) return;
      const isAutoScreenshotEnabled = inspect.isAutoScreenshotEnabled();

      labelController.cancelScreenshotCaptures();
      const captureSignal = labelController.startScreenshotCapture(instanceId);
      const blobPromise = racePromiseWithAbort(
        capturePageRect(
          getLabelCaptureRect(instance),
          { strokes: inspect.strokes(), texts: inspect.texts() },
          captureSignal,
        ),
        captureSignal,
      ).then((captureResult) => {
        if (captureResult === ABORTED_PROMISE_RESULT) {
          throw new Error("Screenshot capture cancelled");
        }
        return captureResult;
      });
      const deliveryPromise = isImageOnly
        ? deliverPngBlob(blobPromise)
        : deliverPngBlob(
            blobPromise,
            copiedContent,
            copiedMetadata,
            screenshotWritePermission?.state,
          );

      void Promise.allSettled([blobPromise, deliveryPromise]).then(
        ([blobOutcome, deliveryOutcome]) => {
          if (captureSignal.aborted) return;
          if (blobOutcome.status === "rejected") {
            labelController.failScreenshotCapture(instanceId, "Couldn't capture image");
            return;
          }
          if (deliveryOutcome.status === "rejected") {
            labelController.failScreenshotCapture(instanceId, "Couldn't copy image");
            return;
          }
          const isSaved = deliveryOutcome.value === "saved";
          if (isImageOnly) {
            labelController.setImage(
              instanceId,
              isSaved ? IMAGE_ONLY_SAVED_STATUS_TEXT : IMAGE_ONLY_COPIED_STATUS_TEXT,
              blobOutcome.value,
              true,
              true,
            );
            return;
          }
          labelController.setImage(
            instanceId,
            isSaved ? COMBINED_IMAGE_SAVED_STATUS_TEXT : COMBINED_IMAGE_COPIED_STATUS_TEXT,
            blobOutcome.value,
            isAutoScreenshotEnabled,
          );
        },
      );
    };

    // The pill's swap shortcut puts the other copy in the clipboard: the image
    // alone after a text copy, and the element's text back after the image. A
    // hold session's own modifier is the activation shortcut, not this one.
    const handlePillSwapCopyShortcut = (event: KeyboardEvent): boolean => {
      if (!isPillSwapCopyShortcut(event) || isHoldingKeys() || isKeyboardEventComposing(event))
        return false;
      const pill = copiedPill();
      if (!pill || pill.isCapturingScreenshot || pill.copiedContent === undefined) return false;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (pill.isImageOnlyCopy) recopyLabelElements(pill.id);
      else copyLabelScreenshot(pill.id, true);
      return true;
    };

    // One copy, one image: of several pills, the one offering the prompt
    // takes the screenshot its camera would.
    const startAutomaticScreenshot = (labelInstanceIds: string[]) => {
      if (!inspect.isAutoScreenshotEnabled() || !areLabelInstancesShown()) return;
      const copiedInstances = store.labelInstances.filter(
        (labelInstance) =>
          labelInstanceIds.includes(labelInstance.id) && labelInstance.status === "copied",
      );
      const captureInstance =
        copiedInstances.find((labelInstance) => labelInstance.promptTarget) ?? copiedInstances[0];
      if (captureInstance) copyLabelScreenshot(captureInstance.id, false);
    };

    createEffect(() => {
      const hue = pluginRegistry.store.theme.hue;
      if (hue !== 0) {
        rendererRoot.style.filter = `hue-rotate(${hue}deg)`;
      } else {
        rendererRoot.style.filter = "";
      }
    });

    if (pluginRegistry.store.theme.enabled) {
      // The renderer is dynamically imported because solid-js/web's
      // solid-js/web's delegateEvents() runs at module evaluation time and
      // accesses document, which would crash during SSR.
      void import("../components/renderer.js")
        .then(({ ReactGrabRenderer }) => {
          if (disposed) return;
          disposeRenderer = render(() => {
            return (
              <ReactGrabRenderer
                selectionVisible={selectionVisible()}
                selectionBounds={selectionBounds()}
                selectionBoundsMultiple={selectionBoundsMultiple()}
                selectionShouldSnap={
                  store.frozenElements.length > 0 || dragPreviewBounds().length > 0
                }
                selectionElementsCount={store.frozenElements.length}
                frozenLabelEntryAccessors={visibleFrozenLabelEntryAccessors()}
                pendingShiftPreviewEntry={pendingShiftPreviewEntry() ?? undefined}
                selectionFilePath={store.selectionFilePath ?? undefined}
                selectionTagName={selectionTagName()}
                selectionComponentName={resolvedComponentName()}
                selectionLabelVisible={selectionLabelVisible()}
                isSelectionLabelCovered={Boolean(copiedPill())}
                selectionLabelStatus="idle"
                hierarchyState={hierarchyState()}
                hierarchyMenuPosition={hierarchyMenuPosition()}
                labelInstances={computedLabelInstances()}
                labelInstanceAccessors={labelInstanceAccessors()}
                dragVisible={dragVisible() && !isScreenshotMode()}
                dragBounds={dragBounds()}
                screenshotMarqueeBounds={
                  dragVisible() && isScreenshotMode() ? dragBounds() : undefined
                }
                grabbedBoxes={computedGrabbedBoxes()}
                mouseX={
                  store.frozenElements.length > 1
                    ? undefined
                    : (shiftSelectionLabelMouseX() ?? cursorPosition().x)
                }
                isFrozen={isInterceptingPage() || isToolbarSelectHovered()}
                inputValue={store.inputText}
                isPromptMode={isPromptMode()}
                onCopyScreenshotInstance={(instanceId) => copyLabelScreenshot(instanceId, true)}
                onCopyElementInstance={handleCopyElementInstance}
                prepareAgentGrab={async (instance, signal) => {
                  if (!instance.copiedContent) throw new Error("Grab the element again");
                  const image = await capturePageRect(
                    getLabelCaptureRect(instance),
                    { strokes: inspect.strokes(), texts: inspect.texts() },
                    signal,
                  );
                  return { content: instance.copiedContent, image };
                }}
                onSubmitPromptInstance={handleSubmitPromptInstance}
                shouldFocusInstancePrompt={
                  !store.isTouchMode && (shouldFocusPromptAfterEnter() || isToggleSession())
                }
                onInstancePromptFocusRelease={() => returnFocusToPage()}
                onDismissPill={() => {
                  dismissCompletedPills();
                  resumeHoverAtPointer();
                }}
                onRetryInstance={handleRetryInstance}
                onAcknowledgeErrorInstance={handleAcknowledgeErrorInstance}
                onInputChange={actions.setInputText}
                onInputSubmit={() => void handleInputSubmit()}
                selectionLabelShakeCount={selectionLabelShakeCount()}
                onConfirmDismiss={handleConfirmDismiss}
                onOpenSelectionFile={openSelectionFile}
                discardPrompt={
                  isPendingDismiss()
                    ? {
                        onConfirm: handleConfirmDismiss,
                        onCancel: handleCancelDismiss,
                      }
                    : undefined
                }
                toolbarVisible={pluginRegistry.store.theme.toolbar.enabled}
                isActive={isActivated()}
                isPaused={isPaused()}
                onToggleActive={handleToggleActive}
                activeActionId={toolbarActiveActionId()}
                enabled={isEnabled()}
                shakeCount={toolbarShakeCount()}
                onToolbarStateChange={(state) => {
                  setCurrentToolbarState(state);
                  if (state.enabled !== isEnabled()) {
                    setIsEnabled(state.enabled);
                    if (!state.enabled) {
                      forceDeactivateAll();
                      dismissToolbarMenu();
                    }
                  }
                  notifyToolbarStateChangeSubscribers(toolbarStateChangeCallbacks, state);
                }}
                onSubscribeToToolbarStateChanges={(callback) => {
                  toolbarStateChangeCallbacks.add(callback);
                  return () => {
                    toolbarStateChangeCallbacks.delete(callback);
                  };
                }}
                onToolbarSelectHoverChange={setIsToolbarSelectHovered}
                onToolbarRef={(element) => {
                  toolbarElement = element;
                }}
                toolbarMenuPosition={toolbarMenuPosition()}
                toolbarMenuActions={toolbarMenuActions()}
                defaultActionId={currentToolbarState()?.defaultAction ?? DEFAULT_ACTION_ID}
                defaultActionLabel={defaultToolbarActionLabel()}
                grabShortcut={formatActivationKey(pluginRegistry.store.options.activationKey)}
                onSetDefaultAction={handleSetDefaultAction}
                onToggleToolbarMenu={
                  toolbarMenuActions().length > 1 ? handleToggleToolbarMenu : undefined
                }
                onToolbarMenuDismiss={dismissToolbarMenu}
                inspect={inspectRendererState}
              />
            );
          }, rendererRoot);
        })
        .catch((error) => {
          console.warn("[react-grab] Failed to load renderer:", error);
        });
    }

    const copyElementAPI = async (elements: Element | Element[]): Promise<boolean> => {
      const elementsArray = Array.isArray(elements) ? elements : [elements];
      if (elementsArray.length === 0) return false;
      const copyResult = await copyResolvedElements(elementsArray, getCopySignal());
      return copyResult.status === "succeeded";
    };

    const api: ReactGrabAPI = {
      activate: () => {
        actions.setPendingCommentMode(false);
        if (!isActivated() && isEnabled()) {
          toggleActivate();
        }
      },
      deactivate: () => {
        if (isActivated() || isCopying()) {
          deactivateRenderer();
        } else {
          cancelPendingCopies();
        }
      },
      toggle: () => {
        if (isActivated() || isCopying()) {
          deactivateRenderer();
        } else if (isEnabled()) {
          toggleActivate();
        }
      },
      comment: handleComment,
      isActive: () => isActivated(),
      isEnabled: () => isEnabled(),
      setEnabled: (enabled: boolean) => {
        if (enabled === isEnabled()) return;
        setIsEnabled(enabled);
        updateToolbarState({ enabled, collapsed: !enabled });
        if (!enabled) {
          forceDeactivateAll();
          dismissToolbarMenu();
        }
      },
      getToolbarState: () => currentToolbarState() ?? loadToolbarState(),
      setToolbarState: (state: Partial<ToolbarState>) => {
        // Live signal first so partial updates keep prior fields even when
        // persistence is gated off (demo mode), falling back to storage.
        const currentState = currentToolbarState() ?? loadToolbarState();
        const resolvedCollapsed = state.collapsed ?? currentState?.collapsed ?? false;
        const requestedDefaultAction =
          state.defaultAction ?? currentState?.defaultAction ?? DEFAULT_ACTION_ID;
        const newState: ToolbarState = {
          edge: state.edge ?? currentState?.edge ?? "bottom",
          ratio: state.ratio ?? currentState?.ratio ?? TOOLBAR_DEFAULT_POSITION_RATIO,
          collapsed: resolvedCollapsed,
          enabled: state.enabled ?? !resolvedCollapsed,
          defaultAction: normalizeToolbarDefaultActionId(requestedDefaultAction),
        };
        saveToolbarState(newState);
        setCurrentToolbarState(newState);
        if (newState.enabled !== isEnabled()) {
          setIsEnabled(newState.enabled);
          if (!newState.enabled) {
            forceDeactivateAll();
            dismissToolbarMenu();
          }
        }
        notifyToolbarStateChangeSubscribers(toolbarStateChangeCallbacks, newState);
      },
      onToolbarStateChange: (callback: (state: ToolbarState) => void) => {
        toolbarStateChangeCallbacks.add(callback);
        return () => {
          toolbarStateChangeCallbacks.delete(callback);
        };
      },
      // Clean slate without disposing: deactivate and drop selection/grabbed
      // boxes. For the demo between showcase loops.
      reset: () => {
        forceDeactivateAll();
        dismissToolbarMenu();
        actions.clearGrabbedBoxes();
        labelController.clearAll();
        actions.setSelectionSource(null, null);
      },
      dispose: () => {
        if (disposed) return;
        const cleanupErrors: unknown[] = [];
        disposed = true;
        hasInited = false;
        collectCleanupError(cancelPendingCopies, cleanupErrors);
        collectCleanupError(labelController.clearAll, cleanupErrors);
        if (disposeRenderer) collectCleanupError(disposeRenderer, cleanupErrors);
        disposeRenderer = undefined;
        if (stopToolbarMenuTracking) {
          collectCleanupError(stopToolbarMenuTracking, cleanupErrors);
        }
        stopToolbarMenuTracking = null;
        toolbarStateChangeCallbacks.clear();
        collectCleanupError(dispose, cleanupErrors);
        collectCleanupError(() => clearGlobalApi(api), cleanupErrors);
        throwCollectedErrors(cleanupErrors, "Disposing React Grab failed");
      },
      copyElement: copyElementAPI,
      getSource: async (element: Element): Promise<SourceInfo | null> => {
        const source = await resolveSource(element);
        if (!source) return null;
        return {
          filePath: source.filePath,
          lineNumber: source.lineNumber,
          columnNumber: source.columnNumber ?? null,
          componentName: source.componentName,
        };
      },
      getStackContext: (element: Element) =>
        getStackContext(element, { maxLines: pluginRegistry.store.options.maxContextLines }),
      getState: (): ReactGrabState => ({
        isActive: isActivated(),
        isDragging: isDragging(),
        isCopying: isCopying(),
        isPromptMode: isPromptMode(),
        isSelectionBoxVisible: Boolean(selectionVisible()),
        isDragBoxVisible: Boolean(dragVisible()),
        targetElement: targetElement(),
        dragBounds: dragBounds() ?? null,
        grabbedBoxes: [...publicGrabbedBoxes()],
        labelInstances: [...publicLabelInstances()],
        selectionFilePath: store.selectionFilePath,
        toolbarState: currentToolbarState(),
      }),
      setOptions: (newOptions: SettableOptions) => {
        pluginRegistry.setOptions(newOptions);
      },
      registerPlugin: (plugin: Plugin) => {
        pluginRegistry.register(plugin, api);
      },
      unregisterPlugin: (name: string) => {
        pluginRegistry.unregister(name);
      },
      getPlugins: () => pluginRegistry.getPluginNames(),
      getDisplayName: getComponentDisplayName,
    };

    for (const plugin of builtInPlugins) {
      pluginRegistry.register(plugin, api);
    }

    queueMicrotask(() => {
      if (disposed) return;
      const toolbarState = currentToolbarState();
      if (!toolbarState) return;
      const defaultAction = normalizeToolbarDefaultActionId(
        toolbarState.defaultAction ?? DEFAULT_ACTION_ID,
      );
      if (defaultAction === toolbarState.defaultAction) return;
      updateToolbarState({ defaultAction });
    });

    setTimeout(() => {
      isNextProjectRuntime(true);
    }, NEXTJS_REVALIDATION_DELAY_MS);

    return api;
  });
};

export { getStack, formatElementInfo } from "./context.js";
export { isInstrumentationActive } from "bippy";
export { DEFAULT_THEME } from "./theme.js";

export type {
  Options,
  OverlayBounds,
  ReactGrabRendererProps,
  ReactGrabAPI,
  SourceInfo,
  AgentContext,
  SettableOptions,
  ContextMenuAction,
  ActionContext,
  Plugin,
  PluginConfig,
  PluginHooks,
} from "../types.js";

export { generateSnippet } from "../utils/generate-snippet.js";
export { copyContent } from "../utils/copy-content.js";
