import { clearElementPositionCache } from "./get-element-at-position.js";
import { collectHoverDependentProperties } from "./collect-hover-dependent-properties.js";
import { getAccessibleIframeDocument } from "./get-accessible-iframe-document.js";
import { getComposedParentElement } from "./get-composed-parent-element.js";
import { getDeepElementAtPoint } from "./get-deep-element-at-point.js";
import { getDeepHoveredElements } from "./get-deep-hovered-elements.js";
import { isHtmlElement } from "./is-html-element.js";
import { isIframeElement } from "./is-iframe-element.js";
import { isReactGrabElement } from "./is-react-grab-element.js";
import { IS_DEMO } from "./runtime-mode.js";
import {
  installPointerEventsFreeze,
  isPointerEventsFreezeInstalled,
  registerPointerEventsFreezeDocument,
  uninstallPointerEventsFreeze,
} from "./pointer-events-freeze.js";
import { throwCollectedErrors } from "./throw-collected-errors.js";

// These capture-phase blockers prevent hover and focus side effects while the
// pointer-events freeze is briefly suspended for hit-testing. Even though the
// stylesheet is disabled, these listeners swallow events the browser would fire.
const MOUSE_EVENTS_TO_BLOCK = [
  "mouseenter",
  "mouseleave",
  "mouseover",
  "mouseout",
  "pointerenter",
  "pointerleave",
  "pointerover",
  "pointerout",
] as const;

const FOCUS_EVENTS_TO_BLOCK = ["focus", "blur", "focusin", "focusout"] as const;

// Before disabling pointer-events we snapshot current :hover and :focus computed
// values (background-color, box-shadow, opacity, etc.) onto inline styles so
// elements keep their visual state (e.g. a hovered button stays highlighted).
// display is pinned so hover-revealed dropdowns/tooltips under the cursor
// (display:none until :hover) stay open once the freeze drops :hover.
const HOVER_STYLE_PROPERTIES = [
  "background-color",
  "color",
  "border-color",
  "box-shadow",
  "transform",
  "opacity",
  "outline",
  "filter",
  "scale",
  "visibility",
  "display",
] as const;

const FOCUS_STYLE_PROPERTIES = [
  "background-color",
  "color",
  "border-color",
  "box-shadow",
  "outline",
  "outline-offset",
  "outline-width",
  "outline-color",
  "outline-style",
  "filter",
  "opacity",
  "ring-color",
  "ring-width",
] as const;

interface FrozenPseudoState {
  element: HTMLElement;
  frozenPropertyValues: Map<string, string>;
  originalPropertyValues: Map<string, InlineStyleProperty>;
}

interface InlineStyleProperty {
  value: string;
  priority: string;
}

const frozenHoverElements = new Map<HTMLElement, FrozenPseudoState>();
const frozenFocusElements = new Map<HTMLElement, FrozenPseudoState>();
const registeredDocuments = new Set<Document>();
let isFreezeApplied = false;

export const getOriginalPseudoStyleValue = (
  element: Element,
  property: string,
): string | undefined => {
  if (!isHtmlElement(element)) return undefined;
  const hoverState = frozenHoverElements.get(element);
  const focusState = frozenFocusElements.get(element);
  const frozenValue =
    focusState?.frozenPropertyValues.get(property) ??
    hoverState?.frozenPropertyValues.get(property);
  if (
    frozenValue === undefined ||
    element.style.getPropertyValue(property) !== frozenValue ||
    element.style.getPropertyPriority(property) !== "important"
  )
    return undefined;
  return (
    hoverState?.originalPropertyValues.get(property)?.value ??
    focusState?.originalPropertyValues.get(property)?.value
  );
};

const stopEvent = (event: Event): void => {
  event.stopImmediatePropagation();
};

const preventFocusChange = (event: Event): void => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

const addEventBlockers = (targetDocument: Document): void => {
  for (const eventType of MOUSE_EVENTS_TO_BLOCK) {
    targetDocument.addEventListener(eventType, stopEvent, true);
  }

  for (const eventType of FOCUS_EVENTS_TO_BLOCK) {
    targetDocument.addEventListener(eventType, preventFocusChange, true);
  }
};

const removeEventBlockers = (targetDocument: Document): void => {
  for (const eventType of MOUSE_EVENTS_TO_BLOCK) {
    targetDocument.removeEventListener(eventType, stopEvent, true);
  }

  for (const eventType of FOCUS_EVENTS_TO_BLOCK) {
    targetDocument.removeEventListener(eventType, preventFocusChange, true);
  }
};

export const registerPseudoStateDocument = (targetDocument: Document): (() => void) => {
  registeredDocuments.add(targetDocument);
  const unregisterPointerEventsFreezeDocument = registerPointerEventsFreezeDocument(targetDocument);
  if (isFreezeApplied) addEventBlockers(targetDocument);

  return () => {
    if (isFreezeApplied) removeEventBlockers(targetDocument);
    registeredDocuments.delete(targetDocument);
    unregisterPointerEventsFreezeDocument();
  };
};

const freezeElement = (
  element: HTMLElement,
  properties: readonly string[],
  alreadyFrozen?: ReadonlyMap<HTMLElement, unknown>,
): FrozenPseudoState | null => {
  if (alreadyFrozen?.has(element)) return null;

  const computed = getComputedStyle(element);
  const frozenPropertyValues = new Map<string, string>();
  const originalPropertyValues = new Map<string, InlineStyleProperty>();

  for (const property of properties) {
    const computedValue = computed.getPropertyValue(property);
    if (computedValue) {
      frozenPropertyValues.set(property, computedValue);
      originalPropertyValues.set(property, {
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property),
      });
    }
  }

  return { element, frozenPropertyValues, originalPropertyValues };
};

const collectHoveredElements = (cursorX: number, cursorY: number): HTMLElement[] => {
  const hoveredElements: HTMLElement[] = [];
  let current = getDeepElementAtPoint(cursorX, cursorY);
  while (current && current !== document.documentElement) {
    if (isReactGrabElement(current)) break;
    if (isHtmlElement(current)) {
      hoveredElements.push(current);
    }
    current = getComposedParentElement(current);
  }
  return hoveredElements;
};

// A hover that began moments before activation is often still transitioning
// (Tailwind's `opacity-0 group-hover:opacity-100 transition-opacity`). Pinning
// then would capture a half-faded value, and a paused transition outranks even
// an !important inline style, so running transitions are finished first.
const settleHoverTransitions = (elements: Iterable<HTMLElement>): void => {
  for (const element of elements) {
    if (typeof element.getAnimations !== "function") continue;
    for (const animation of element.getAnimations()) {
      if (!("transitionProperty" in animation) || animation.playState !== "running") continue;
      try {
        animation.finish();
      } catch {
        // finish() throws for an animation with no finite end; leave it running.
      }
    }
  }
};

const collectFocusedElements = (): HTMLElement[] => {
  const focusedElements: HTMLElement[] = [];
  let current: Element | null = document.activeElement;
  while (current && current !== document.body) {
    if (isReactGrabElement(current)) break;
    if (isHtmlElement(current)) {
      focusedElements.push(current);
    }
    if (current.shadowRoot?.activeElement) {
      current = current.shadowRoot.activeElement;
      continue;
    }
    if (isIframeElement(current)) {
      current = getAccessibleIframeDocument(current)?.activeElement ?? null;
      continue;
    }
    current = null;
  }
  return focusedElements;
};

const applyFrozenStates = (
  states: FrozenPseudoState[],
  storageMap: Map<HTMLElement, FrozenPseudoState>,
): void => {
  for (const state of states) {
    const { element, frozenPropertyValues } = state;
    storageMap.set(element, state);
    for (const [property, value] of frozenPropertyValues) {
      element.style.setProperty(property, value, "important");
      frozenPropertyValues.set(property, element.style.getPropertyValue(property));
    }
  }
};

const restoreFrozenStates = (storageMap: Map<HTMLElement, FrozenPseudoState>): unknown[] => {
  const cleanupErrors: unknown[] = [];
  for (const [element, { originalPropertyValues }] of storageMap) {
    for (const [property, originalProperty] of originalPropertyValues) {
      try {
        if (originalProperty.value) {
          element.style.setProperty(property, originalProperty.value, originalProperty.priority);
        } else {
          element.style.removeProperty(property);
        }
        originalPropertyValues.delete(property);
      } catch (error) {
        cleanupErrors.push(error);
      }
    }
    if (originalPropertyValues.size === 0) storageMap.delete(element);
    // Pinning an element that had no inline styles creates its style
    // attribute; taking the pins off leaves it behind empty, which the page's
    // own `[style]` selectors and attribute observers would still see.
    if (element.getAttribute("style") === "") element.removeAttribute("style");
  }
  return cleanupErrors;
};

interface PseudoFreezeSnapshot {
  hoverStates: FrozenPseudoState[];
  focusStates: FrozenPseudoState[];
}

// READ phase. collectHoveredElements (elementFromPoint) and freezeElement
// (getComputedStyle) force layout/style flushes, so the caller must run this
// before any freeze-related DOM writes to avoid a second forced recalc.
export const collectPseudoStates = (
  cursorX?: number,
  cursorY?: number,
): PseudoFreezeSnapshot | null => {
  // Demo mode is display-only and must never freeze (or force a style flush
  // on) the host page. applyPseudoStates bails on the null snapshot.
  if (IS_DEMO) return null;
  if (isPointerEventsFreezeInstalled()) return null;

  const hoverStates: FrozenPseudoState[] = [];
  const isCursorInViewport =
    cursorX !== undefined &&
    cursorY !== undefined &&
    cursorX >= 0 &&
    cursorY >= 0 &&
    cursorX < window.innerWidth &&
    cursorY < window.innerHeight;
  const hoveredElements = isCursorInViewport
    ? collectHoveredElements(cursorX, cursorY)
    : getDeepHoveredElements();
  const hoverPropertyNamesByElement = new Map<HTMLElement, Set<string>>();
  for (const element of hoveredElements) {
    hoverPropertyNamesByElement.set(element, new Set(HOVER_STYLE_PROPERTIES));
  }
  for (const targetDocument of new Set([document, ...registeredDocuments])) {
    collectHoverDependentProperties(targetDocument, hoverPropertyNamesByElement);
  }
  settleHoverTransitions(hoverPropertyNamesByElement.keys());
  for (const [element, propertyNames] of hoverPropertyNamesByElement) {
    const state = freezeElement(element, [...propertyNames]);
    if (state) hoverStates.push(state);
  }

  const focusStates: FrozenPseudoState[] = [];
  for (const element of collectFocusedElements()) {
    const state = freezeElement(element, FOCUS_STYLE_PROPERTIES, frozenFocusElements);
    if (state) focusStates.push(state);
  }

  return { hoverStates, focusStates };
};

// WRITE phase. Event blockers + inline-style pins + pointer-events stylesheet —
// no layout reads, so it never forces a recalc on its own.
export const applyPseudoStates = (snapshot: PseudoFreezeSnapshot | null): void => {
  if (!snapshot) return;

  isFreezeApplied = true;
  registeredDocuments.add(document);
  for (const targetDocument of registeredDocuments) addEventBlockers(targetDocument);

  applyFrozenStates(snapshot.hoverStates, frozenHoverElements);
  applyFrozenStates(snapshot.focusStates, frozenFocusElements);

  installPointerEventsFreeze();
};

export const unfreezePseudoStates = (): void => {
  clearElementPositionCache();

  isFreezeApplied = false;
  for (const targetDocument of registeredDocuments) removeEventBlockers(targetDocument);

  const cleanupErrors = [
    ...restoreFrozenStates(frozenHoverElements),
    ...restoreFrozenStates(frozenFocusElements),
  ];

  try {
    uninstallPointerEventsFreeze();
  } catch (error) {
    cleanupErrors.push(error);
  }
  throwCollectedErrors(cleanupErrors, "Unfreezing pseudo states failed");
};
