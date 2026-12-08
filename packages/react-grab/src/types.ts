import type { Accessor, JSX } from "solid-js";

export interface Position {
  x: number;
  y: number;
}

export interface ElementAtPointOptions {
  container?: Element;
  filter?: (element: Element) => boolean;
}

export interface ElementBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius: string;
}

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object
    ? T[P] extends (...args: unknown[]) => unknown
      ? T[P]
      : DeepPartial<T[P]>
    : T[P];
};

export interface Theme {
  /**
   * Globally toggle the entire overlay
   * @default true
   */
  enabled?: boolean;
  /**
   * Base hue (0-360) used to generate colors throughout the interface using HSL color space
   * @default 0
   */
  hue?: number;
  /**
   * The highlight box that appears when hovering over an element before selecting it
   */
  selectionBox?: {
    /**
     * Whether to show the selection highlight
     * @default true
     */
    enabled?: boolean;
  };
  /**
   * The rectangular selection area that appears when clicking and dragging to select multiple elements
   */
  dragBox?: {
    /**
     * Whether to show the drag selection box
     * @default true
     */
    enabled?: boolean;
  };
  /**
   * Brief flash/highlight boxes that appear on elements immediately after they're successfully grabbed/copied
   */
  grabbedBoxes?: {
    /**
     * Whether to show these success flash effects
     * @default true
     */
    enabled?: boolean;
  };
  /**
   * The floating label that follows the cursor showing information about the currently hovered element
   */
  elementLabel?: {
    /**
     * Whether to show the label
     * @default true
     */
    enabled?: boolean;
  };
  /**
   * The floating toolbar that allows toggling React Grab activation
   */
  toolbar?: {
    /**
     * Whether to show the toolbar
     * @default true
     */
    enabled?: boolean;
  };
}

export interface ReactGrabState {
  isActive: boolean;
  isDragging: boolean;
  isCopying: boolean;
  isPromptMode: boolean;
  isSelectionBoxVisible: boolean;
  isDragBoxVisible: boolean;
  targetElement: Element | null;
  dragBounds: DragRect | null;
  /**
   * Currently visible grabbed boxes (success flash effects).
   * These are temporary visual indicators shown after elements are grabbed/copied.
   */
  grabbedBoxes: Array<{
    id: string;
    bounds: OverlayBounds;
    createdAt: number;
  }>;
  labelInstances: Array<{
    id: string;
    status: SelectionLabelStatus;
    tagName: string;
    componentName?: string;
    createdAt: number;
  }>;
  selectionFilePath: string | null;
  toolbarState: ToolbarState | null;
}

export type ElementLabelVariant = "hover" | "processing" | "success";

export interface PromptModeContext {
  x: number;
  y: number;
  targetElement: Element | null;
}

export interface ElementLabelContext {
  x: number;
  y: number;
  content: string;
  element?: Element;
  tagName?: string;
  componentName?: string;
  filePath?: string;
  lineNumber?: number;
}

export type ActivationKey = string | ((event: KeyboardEvent) => boolean);

export interface AgentContext<T = unknown> {
  content: string[];
  prompt: string;
  options?: T;
  sessionId?: string;
}

export type ActivationMode = "toggle" | "hold";

export type OverlayDismissSource = "keyboard" | "pointer";

export interface OpenFileActionHooks {
  onOpenFile: (filePath: string, lineNumber?: number) => boolean | void;
  transformOpenFileUrl: (url: string, filePath: string, lineNumber?: number) => string;
}

export interface ActionContextHooks extends OpenFileActionHooks {
  transformHtmlContent: (html: string, elements: Element[]) => Promise<string>;
}

export interface ActionContext {
  element: Element;
  elements: Element[];
  filePath?: string;
  lineNumber?: number;
  componentName?: string;
  tagName?: string;
  enterPromptMode?: () => void;
  hooks: ActionContextHooks;
  performWithFeedback: (action: () => Promise<boolean>) => Promise<void>;
  /** @deprecated No longer does anything; the element context menu has been removed. */
  hideContextMenu: () => void;
  cleanup: () => void;
}

export interface ContextMenuActionContext extends ActionContext {
  copy?: () => void;
}

export interface ContextMenuAction {
  id: string;
  label: string;
  shortcut?: string;
  shortcutModifier?: boolean;
  showInToolbarMenu?: boolean;
  enabled?: boolean | ((context: ActionContext) => boolean);
  onAction: (context: ContextMenuActionContext) => void | Promise<void>;
}

// A predicate over a DOM element (e.g. "is this element grabbable?").
export interface ElementPredicate {
  (element: Element): boolean;
}

// A single rendered row of the hierarchy dropdown (renderer-facing: no element
// reference, only what is drawn).
export interface HierarchyItem {
  tagName: string;
  componentName?: string;
  // Indentation level within the hierarchy tree (0 = outermost ancestor).
  depth: number;
  // Whether this row is the last among its displayed siblings, used to pick
  // the terminal-style connector glyph (└─ vs ├─).
  isLast: boolean;
}

// Internal hierarchy node that pairs a real DOM element with its position in
// the rendered ancestor/sibling/child tree. The element reference is kept in
// core (never sent to the renderer).
export interface HierarchyEntry {
  element: Element;
  depth: number;
  isLast: boolean;
}

export interface HierarchyState {
  items: HierarchyItem[];
  activeIndex: number;
}

export interface PerformWithFeedbackOptions {
  fallbackBounds?: OverlayBounds;
  fallbackSelectionBounds?: OverlayBounds[];
  position?: Position;
}

export interface PluginHooks {
  onActivate?: () => void | Promise<void>;
  onDeactivate?: () => void | Promise<void>;
  onElementHover?: (element: Element) => void | Promise<void>;
  onElementSelect?: (element: Element) => boolean | void | Promise<boolean>;
  onDragStart?: (startX: number, startY: number) => void | Promise<void>;
  onDragEnd?: (elements: Element[], bounds: DragRect) => void | Promise<void>;
  onBeforeCopy?: (elements: Element[]) => void | Promise<void>;
  transformCopyContent?: (content: string, elements: Element[]) => string | Promise<string>;
  onAfterCopy?: (elements: Element[], success: boolean) => void | Promise<void>;
  onCopySuccess?: (elements: Element[], content: string) => void | Promise<void>;
  onCopyError?: (error: Error) => void | Promise<void>;
  onStateChange?: (state: ReactGrabState) => void | Promise<void>;
  onPromptModeChange?: (isPromptMode: boolean, context: PromptModeContext) => void | Promise<void>;
  onSelectionBox?: (
    visible: boolean,
    bounds: OverlayBounds | null,
    element: Element | null,
  ) => void | Promise<void>;
  onDragBox?: (visible: boolean, bounds: OverlayBounds | null) => void | Promise<void>;
  onGrabbedBox?: (bounds: OverlayBounds, element: Element) => void | Promise<void>;
  onElementLabel?: (
    visible: boolean,
    variant: ElementLabelVariant,
    context: ElementLabelContext,
  ) => void | Promise<void>;
  /** @deprecated No longer does anything; the element context menu has been removed. */
  onContextMenu?: (element: Element, position: Position) => void | Promise<void>;
  onOpenFile?: (filePath: string, lineNumber?: number) => boolean | void;
  transformHtmlContent?: (html: string, elements: Element[]) => string | Promise<string>;
  transformAgentContext?: (
    context: AgentContext,
    elements: Element[],
  ) => AgentContext | Promise<AgentContext>;
  transformActionContext?: (context: ActionContext) => ActionContext;
  transformOpenFileUrl?: (url: string, filePath: string, lineNumber?: number) => string;
}

export interface PluginConfig {
  theme?: DeepPartial<Theme>;
  options?: SettableOptions;
  actions?: ContextMenuAction[];
  hooks?: PluginHooks;
  cleanup?: () => undefined;
}

export interface Plugin {
  name: string;
  theme?: DeepPartial<Theme>;
  options?: SettableOptions;
  actions?: ContextMenuAction[];
  hooks?: PluginHooks;
  setup?: (api: ReactGrabAPI, hooks: ActionContextHooks) => PluginConfig | void;
}

export interface Options {
  enabled?: boolean;
  /**
   * Confine React Grab to a single container element instead of the whole page.
   * Hit-testing, the toolbar viewport, and scroll re-anchoring are scoped to it.
   * Used by the demo build to scope the showcase to its card.
   */
  container?: HTMLElement;
  activationMode?: ActivationMode;
  keyHoldDuration?: number;
  allowActivationInsideInput?: boolean;
  activationKey?: ActivationKey;
  getContent?: (elements: Element[]) => Promise<string> | string;
  /**
   * Maximum number of source-location lines included in the copied / prompted
   * context for a grabbed element. Larger apps often render a target through
   * several wrapper components, so the compact default can point an agent at a
   * wrapper instead of the meaningful surface. Raise this to opt into a deeper,
   * more detailed trace. Low-signal library frames are always surfaced for free
   * and never count against this budget.
   * @default 3
   */
  maxContextLines?: number;
  /**
   * Whether to freeze React state updates while React Grab is active.
   * This prevents UI changes from interfering with element selection.
   * @default true
   */
  freezeReactUpdates?: boolean;
  /**
   * Accepted so options written for React Grab keep type-checking. Upstream
   * uses it to skip its version-check request; this fork never sends one.
   */
  telemetry?: boolean;
}

export interface SettableOptions extends Options {
  enabled?: never;
  telemetry?: never;
  container?: never;
}

export interface SourceInfo {
  filePath: string;
  lineNumber: number | null;
  columnNumber: number | null;
  componentName: string | null;
}

export interface SelectedElementPayload {
  tagName: string;
  id?: string;
  className?: string;
  textContent?: string;
  componentName?: string;
  filePath?: string;
  lineNumber?: number;
  columnNumber?: number;
}

export interface ElementSelectedEventDetail {
  elements: SelectedElementPayload[];
}

declare global {
  interface WindowEventMap {
    "react-grab:element-selected": CustomEvent<ElementSelectedEventDetail>;
  }
}

export interface ToolbarState {
  edge: "top" | "bottom" | "left" | "right";
  ratio: number;
  collapsed: boolean;
  enabled: boolean;
  defaultAction?: string;
}

export interface DropdownAnchor {
  x: number;
  y: number;
  edge: ToolbarState["edge"];
}

export interface ReactGrabAPI {
  activate: () => void;
  deactivate: () => void;
  toggle: () => void;
  comment: () => void;
  isActive: () => boolean;
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  getToolbarState: () => ToolbarState | null;
  setToolbarState: (state: Partial<ToolbarState>) => void;
  onToolbarStateChange: (callback: (state: ToolbarState) => void) => () => void;
  reset: () => void;
  dispose: () => void;
  copyElement: (elements: Element | Element[]) => Promise<boolean>;
  getSource: (element: Element) => Promise<SourceInfo | null>;
  getStackContext: (element: Element) => Promise<string>;
  getState: () => ReactGrabState;
  setOptions: (options: SettableOptions) => void;
  registerPlugin: (plugin: Plugin) => void;
  unregisterPlugin: (name: string) => void;
  getPlugins: () => string[];
  getDisplayName: (element: Element) => string | null;
}

export interface OverlayBounds {
  borderRadius: string;
  height: number;
  width: number;
  x: number;
  y: number;
}

export type SelectionLabelStatus = "idle" | "copying" | "copied" | "fading" | "error";

export interface PromptCopyTarget {
  primaryElement: Element;
  elements: Element[];
}

export interface SelectionLabelInstance {
  id: string;
  bounds: OverlayBounds;
  boundsMultiple?: OverlayBounds[];
  tagName: string;
  componentName?: string;
  elementsCount?: number;
  status: SelectionLabelStatus;
  statusText?: string;
  isPromptMode?: boolean;
  inputValue?: string;
  createdAt: number;
  element?: Element;
  elements?: Element[];
  mouseX?: number;
  mouseXOffsetFromCenter?: number;
  mouseXOffsetRatio?: number;
  errorMessage?: string;
  hideArrow?: boolean;
  thumbnailUrl?: string;
  selectionPageRect?: PageRect;
  copiedContent?: string;
  copiedMetadata?: string;
  isCapturingScreenshot?: boolean;
  screenshotErrorMessage?: string;
  promptTarget?: PromptCopyTarget;
  isImageOnlyCopy?: boolean;
  didSubmitPrompt?: boolean;
}

export interface SelectionLabelInstancePatch {
  statusText?: string;
  thumbnailUrl?: string;
  copiedContent?: string;
  copiedMetadata?: string;
  isCapturingScreenshot?: boolean;
  screenshotErrorMessage?: string;
  promptTarget?: PromptCopyTarget;
  isImageOnlyCopy?: boolean;
  didSubmitPrompt?: boolean;
}

export interface FrozenLabelEntry {
  tagName: string;
  componentName?: string;
  bounds: OverlayBounds;
  mouseX?: number;
}

export interface FrozenLabelEntryAccessor {
  read: () => FrozenLabelEntry | null;
}

export interface SelectionLabelInstanceAccessor {
  read: () => SelectionLabelInstance | null;
}

export interface ReactGrabRendererProps {
  selectionVisible?: boolean;
  selectionBounds?: OverlayBounds;
  selectionBoundsMultiple?: OverlayBounds[];
  selectionShouldSnap?: boolean;
  selectionElementsCount?: number;
  frozenLabelEntryAccessors?: FrozenLabelEntryAccessor[];
  pendingShiftPreviewEntry?: FrozenLabelEntry;
  selectionFilePath?: string;
  selectionTagName?: string;
  selectionComponentName?: string;
  selectionLabelVisible?: boolean;
  isSelectionLabelCovered?: boolean;
  selectionLabelStatus?: SelectionLabelStatus;
  hierarchyState?: HierarchyState;
  hierarchyMenuPosition?: DropdownAnchor | null;
  labelInstances?: SelectionLabelInstance[];
  labelInstanceAccessors?: SelectionLabelInstanceAccessor[];
  dragVisible?: boolean;
  dragBounds?: OverlayBounds;
  screenshotMarqueeBounds?: OverlayBounds;
  grabbedBoxes?: Array<{
    id: string;
    bounds: OverlayBounds;
    createdAt: number;
  }>;
  mouseX?: number;
  isFrozen?: boolean;
  inputValue?: string;
  isPromptMode?: boolean;
  onCopyScreenshotInstance?: (instanceId: string) => void;
  onCopyElementInstance?: (instanceId: string) => void;
  prepareAgentGrab?: (instance: SelectionLabelInstance, signal: AbortSignal) => Promise<AgentGrab>;
  onSubmitPromptInstance?: (instanceId: string, prompt: string) => void;
  shouldFocusInstancePrompt?: boolean;
  onInstancePromptFocusRelease?: () => void;
  onDismissPill?: (event: MouseEvent) => void;
  onRetryInstance?: (instanceId: string) => void;
  onAcknowledgeErrorInstance?: (instanceId: string) => void;
  onInputChange?: (value: string) => void;
  onInputSubmit?: () => void;
  selectionLabelShakeCount?: number;
  onConfirmDismiss?: () => void;
  onOpenSelectionFile?: () => void;
  discardPrompt?: SelectionDiscardPrompt;
  toolbarVisible?: boolean;
  isActive?: boolean;
  isPaused?: boolean;
  onToggleActive?: () => void;
  activeActionId?: string | null;
  enabled?: boolean;
  shakeCount?: number;
  onToolbarStateChange?: (state: ToolbarState) => void;
  onSubscribeToToolbarStateChanges?: (callback: (state: ToolbarState) => void) => () => void;
  onToolbarSelectHoverChange?: (isHovered: boolean) => void;
  onToolbarRef?: (element: HTMLDivElement) => void;
  toolbarMenuPosition?: DropdownAnchor | null;
  toolbarMenuActions?: ContextMenuAction[];
  defaultActionId?: string;
  defaultActionLabel?: string;
  grabShortcut?: string;
  onSetDefaultAction?: (actionId: string) => void;
  onToggleToolbarMenu?: () => void;
  onToolbarMenuDismiss?: () => void;
  inspect?: InspectRendererState;
}

export interface GrabbedBox {
  id: string;
  bounds: OverlayBounds;
  createdAt: number;
  element?: Element;
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PageRect {
  pageX: number;
  pageY: number;
  width: number;
  height: number;
}

export interface ScreenshotSize {
  scale: number;
  pixelWidth: number;
  pixelHeight: number;
  outputScaleX: number;
  outputScaleY: number;
}

export interface AnnotationSnapshotForCapture {
  strokes: readonly AnnotationStroke[];
  texts: readonly AnnotationText[];
}

export type ImageDeliveryResult = "copied" | "saved";

export interface DragRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ArrowPosition = "bottom" | "top";

export interface ArrowProps {
  position: ArrowPosition;
  leftPercent: number;
  leftOffsetPx: number;
  labelWidth?: number;
}

export interface TagBadgeProps {
  tagName: string;
  componentName?: string;
  isClickable: boolean;
  onClick: (event: MouseEvent) => void;
  onHoverChange?: (hovered: boolean) => void;
  shrink?: boolean;
  sizeText?: string;
}

export interface BottomSectionProps {
  children: JSX.Element;
}

export interface DiscardPromptProps {
  label?: string;
  cancelOnEscape?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export interface SelectionDiscardPrompt {
  label?: string;
  cancelOnEscape?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export interface ErrorViewProps {
  error: string;
  onAcknowledge?: () => void;
  onRetry?: () => void;
}

export interface AgentSession {
  id: string;
  label: string;
  worktree: string;
  port: number;
}

export interface AgentGrab {
  content: string;
  image: Blob;
}

export interface CompletionViewProps {
  statusText: string;
  availableWidth: number;
  thumbnailUrl?: string;
  isCapturingScreenshot?: boolean;
  screenshotError?: string;
  onDismiss?: () => void;
  onDismissPill?: (event: MouseEvent) => void;
  onFadingChange?: (isFading: boolean) => void;
  onCopyScreenshot?: () => void;
  onCopyElement?: () => void;
  onSubmitPrompt?: (prompt: string) => void;
  promptValue: string;
  onPromptChange: (value: string) => void;
  prepareAgentGrab?: (signal: AbortSignal) => Promise<AgentGrab>;
  shouldFocusPrompt?: boolean;
  isGrabActive?: boolean;
  onPromptFocusRelease?: () => void;
  tooltipPosition: "top" | "bottom";
  isDismissing: boolean;
}

export interface PromptTextareaProps {
  placeholder?: string;
  ref?: (element: HTMLTextAreaElement) => void;
  class?: string;
  value: string;
  disabled?: boolean;
  readOnly?: boolean;
  shouldFocusOnMount?: boolean;
  isSingleLine?: boolean;
  onValueChange?: (value: string) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

export interface PillPromptProps {
  placeholder?: string;
  copyFeedbackKey?: string;
  copiedLabel: string;
  isLockedForFeedback?: boolean;
  value: string;
  onValueChange: (value: string) => void;
  readOnly?: boolean;
  shouldFocus?: boolean;
  isGrabActive?: boolean;
  onSubmit: (prompt: string) => void;
  onFocusRelease?: () => void;
  textareaRef?: (element: HTMLTextAreaElement) => void;
}

export interface SelectionLabelProps {
  onBoundsChange?: (bounds: Rect | null) => void;
  tagName?: string;
  componentName?: string;
  elementsCount?: number;
  selectionBounds?: OverlayBounds;
  mouseX?: number;
  visible?: boolean;
  isPromptMode?: boolean;
  inputValue?: string;
  status?: SelectionLabelStatus;
  statusText?: string;
  filePath?: string;
  onInputChange?: (value: string) => void;
  onSubmit?: () => void;
  onOpen?: () => void;
  onOpenStyle?: () => void;
  onPreviewStyle?: () => void;
  onLeaveStylePreview?: (relatedTarget: EventTarget | null) => void;
  onStyleAnchorChange?: (bounds: Rect | null) => void;
  isStyleOpen?: boolean;
  isStyleSelected?: boolean;
  stylePanelId?: string;
  onDismiss?: () => void;
  onDismissPill?: (event: MouseEvent) => void;
  selectionLabelShakeCount?: number;
  onConfirmDismiss?: () => void;
  discardPrompt?: SelectionDiscardPrompt;
  error?: string;
  onAcknowledgeError?: () => void;
  onRetry?: () => void;
  onCopyScreenshot?: () => void;
  onCopyElement?: () => void;
  onHoverChange?: (isHovered: boolean) => void;
  hideArrow?: boolean;
  sizeText?: string;
  clearanceBelowPx?: number;
  thumbnailUrl?: string;
  isCapturingScreenshot?: boolean;
  screenshotError?: string;
  isLabelInstance?: boolean;
  onSubmitPrompt?: (prompt: string) => void;
  prepareAgentGrab?: (signal: AbortSignal) => Promise<AgentGrab>;
  shouldFocusPrompt?: boolean;
  isGrabActive?: boolean;
  isDimmed?: boolean;
  onPromptFocusRelease?: () => void;
}

export interface SourceLocation extends SourceInfo {
  columnNumber: number | null;
}

export interface ReactGrabStackFrame {
  functionName?: string;
  fileName?: string;
  lineNumber?: number;
  columnNumber?: number;
  isServer?: boolean;
  isSymbolicated?: boolean;
}

export interface ReactGrabEntry {
  tagName?: string;
  componentName?: string;
  content: string;
  commentText?: string;
  source?: SourceLocation | null;
  stackContext?: string;
  frames?: ReactGrabStackFrame[];
}

export type AnnotationTool = "grab" | "pen" | "rectangle" | "text" | "edit";
export type SelectionTool = Exclude<AnnotationTool, "edit">;
export type ToolCycleDirection = "forward" | "backward";

export interface AnnotationPoint extends Position {
  weight: number;
}

export interface AnnotationStroke {
  id: string;
  points: AnnotationPoint[];
  isStraight: boolean;
  isRectangle: boolean;
  color: string;
  rotation: number;
}

export interface AnnotationColorOption {
  label: string;
  value: string;
  hasInnerRing?: boolean;
}

export interface AnnotationText extends Position {
  id: string;
  text: string;
  color: string;
  rotation: number;
  scale: number;
}

export interface AnnotationTextDraft extends Position {
  sourceText: AnnotationText | null;
}

export interface AnnotationFrame {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  rotation: number;
}

export interface AnnotationFrameTransform {
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  angle: number;
}

export type AnnotationTransformHandleName =
  | "top-left"
  | "top"
  | "top-right"
  | "right"
  | "bottom-right"
  | "bottom"
  | "bottom-left"
  | "left";

export type AnnotationTransformKind = "resize" | "rotate";

export interface AnnotationTransformHandle {
  name: AnnotationTransformHandleName;
  directionX: number;
  directionY: number;
}

export interface AnnotationSelectionFrame extends AnnotationFrame {
  resizeHandles: AnnotationTransformHandle[];
  rotateHandles: AnnotationTransformHandle[];
}

export interface AnnotationTransformLabel {
  text: string;
  pageX: number;
  pageY: number;
}

export interface InspectSettings {
  isSpecsEnabled: boolean;
  isRedlinesEnabled: boolean;
  isAutoScreenshotEnabled: boolean;
  annotationColor: string;
}

export interface ElementSpecRow {
  property: string;
  sectionTitle: string;
  value: string;
  isApplied: boolean;
  swatchColor?: string;
  override?: StyleOverrideState;
  children?: ElementSpecRow[];
  label?: string;
}

export interface StyleOverrideState {
  isOff: boolean;
  value: string | null;
  token: string | null;
  longhands?: StyleOverrideLonghand[];
}

export interface StyleOverrideLonghand {
  property: string;
  isOff: boolean;
  value: string | null;
  token: string | null;
}

export interface SpecBoxSide {
  property: string;
  label: string;
}

export interface StyleOverride extends StyleOverrideState {
  element: Element;
  property: string;
  original: ElementSpecRow;
}

export interface StyleOverrideGroup {
  element: Element;
  overrides: StyleOverride[];
}

export interface AnnotationSnapshot {
  strokes: AnnotationStroke[];
  texts: AnnotationText[];
}

export interface AnnotationHistoryEntry {
  kind: "annotations";
  before: AnnotationSnapshot;
  after: AnnotationSnapshot;
}

export interface StyleHistoryEntry {
  kind: "styles";
  before: StyleOverride[];
  after: StyleOverride[];
}

export type EditHistoryEntry = AnnotationHistoryEntry | StyleHistoryEntry;

export interface EditHistory<Entry> {
  record: (entry: Entry) => void;
  undo: () => Entry | null;
  redo: () => Entry | null;
}

export type StyleChangeRunner = <Result>(mutate: () => Result) => Result;

export interface ElementSpecSection {
  title: string;
  rows: ElementSpecRow[];
}

export interface ElementSpecs {
  appliedRows: ElementSpecRow[];
  tagName: string;
  width: number;
  height: number;
}

export interface SpecValueOption {
  kind: "token" | "keyword";
  label: string;
  value: string;
  resolvedValue: string;
  swatchColor?: string;
}

export type RedlineSide = "top" | "right" | "bottom" | "left";

export interface MaterialIconPaths {
  outline: string;
  filled: string;
}

export interface RedlineMeasurement {
  side: RedlineSide;
  distance: number;
  start: Position;
  end: Position;
}

export interface RedlineGuide {
  start: Position;
  end: Position;
}

export interface ElementRedlines {
  bounds: OverlayBounds;
  measurements: RedlineMeasurement[];
  guides: RedlineGuide[];
  targetBounds: OverlayBounds | null;
}

export type SpecsPanelCorner = "top-right" | "top-left" | "bottom-right" | "bottom-left";

export interface InspectRendererState {
  specsElement: Accessor<Element | null>;
  specsComponentName: Accessor<string | undefined>;
  isStyleOpen: Accessor<boolean>;
  shouldAnchorStylePanel: Accessor<boolean>;
  isStyleButtonPreview: Accessor<boolean>;
  stylePillId: Accessor<string | undefined>;
  isSpecsEnabled: Accessor<boolean>;
  isRedlinesEnabled: Accessor<boolean>;
  isAutoScreenshotEnabled: Accessor<boolean>;
  isScreenshotMode: Accessor<boolean>;
  annotationTool: Accessor<AnnotationTool>;
  element: Accessor<Element | null>;
  measureTarget: Accessor<Element | null>;
  pointer: Accessor<Position>;
  viewportVersion: Accessor<number>;
  strokes: Accessor<AnnotationStroke[]>;
  draftStroke: Accessor<AnnotationStroke | null>;
  annotationColor: Accessor<string>;
  texts: Accessor<AnnotationText[]>;
  textDraft: Accessor<AnnotationTextDraft | null>;
  hasAnnotations: Accessor<boolean>;
  selectedAnnotationIds: Accessor<string[]>;
  annotationMarqueeRect: Accessor<Rect | null>;
  annotationEditCursor: Accessor<string>;
  isTransformingAnnotations: Accessor<boolean>;
  annotationSelectionFrame: Accessor<AnnotationSelectionFrame | null>;
  selectedAnnotationFrames: Accessor<AnnotationFrame[]>;
  getPreviewAnnotationStroke: (stroke: AnnotationStroke) => AnnotationStroke;
  getPreviewAnnotationText: (annotationText: AnnotationText) => AnnotationText;
  annotationTransformLabel: Accessor<AnnotationTransformLabel | null>;
  isSpecsPinned: Accessor<boolean>;
  pinnedSpecsCursor: Accessor<Position | null>;
  isSpecsPinLocked: Accessor<boolean>;
  styleOverridesVersion: Accessor<number>;
  styleChangeCount: Accessor<number>;
  changesMenuPosition: Accessor<DropdownAnchor | null>;
  onSpecsPanelHoverChange: (isHovered: boolean) => void;
  onSpecsPanelEngagedChange: (isEngaged: boolean) => void;
  onToggleSpecsPinLock: () => void;
  onSpecsStyleChange: StyleChangeRunner;
  onToggleChangesMenu: () => void;
  onDismissChangesMenu: () => void;
  onConfigureStyleChanges: (element: Element) => void;
  onOpenStyle: () => void;
  onPreviewStyle: () => void;
  onLeaveStylePreview: (relatedTarget: EventTarget | null) => void;
  onToggleSpecs: () => void;
  onToggleRedlines: () => void;
  onToggleAutoScreenshot: () => void;
  onSelectAnnotationTool: (tool: AnnotationTool) => void;
  onSelectAnnotationColor: (color: string) => void;
  onClearAnnotations: () => void;
  onTextDraftChange: (text: string) => void;
  onTextDraftCommit: (draft: AnnotationTextDraft) => void;
  onTextDraftCancel: () => void;
}
