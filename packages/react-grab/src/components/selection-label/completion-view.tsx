import {
  createMemo,
  createSignal,
  createUniqueId,
  onCleanup,
  onMount,
  Show,
  splitProps,
  untrack,
  type Component,
  type JSX,
} from "solid-js";
import { AgentRecipient } from "./agent-recipient.js";
import { DestinationIcon } from "./destination-icon.js";
import { DisclosureChevron } from "../icons/icon-chevron.jsx";
import {
  deliverAgentGrab,
  selectedAgentSession,
  suggestedAgentSessionId,
  saveAgentPairing,
} from "../../utils/agent-sessions.js";
import { createAgentSessionDirectory } from "../../utils/create-agent-session-directory.js";
import type { AgentSession, CompletionViewProps, PillPromptProps } from "../../types.js";
import {
  AGENT_DESTINATION_ICON_SIZE_PX,
  AGENT_GRAB_DEFAULT_PROMPT,
  AGENT_GRAB_ID_BYTES,
  CLIPBOARD_DESTINATION_LABEL,
  COMPLETION_COPY_FEEDBACK_HOLD_MS,
  COMPLETION_COPY_FEEDBACK_TRANSITION_MS,
  TEXT_COPY_FEEDBACK_KEY,
  COMPLETION_DISMISS_ICON_SIZE_PX,
  COMPLETION_DISMISS_TOOLTIP_SHORTCUT,
  COMPLETION_MAX_WIDTH_PX,
  PILL_PROMPT_MIN_WIDTH_PX,
  PILL_PROMPT_PLACEHOLDER,
  COMPLETION_STATUS_ROW_HEIGHT_PX,
  COMPLETION_WITH_THUMBNAIL_MAX_WIDTH_PX,
  FEEDBACK_DURATION_MS,
  PROMPT_COPIED_FEEDBACK_MS,
  FADE_DURATION_MS,
  SCREENSHOT_THUMBNAIL_SIZE_PX,
} from "../../constants.js";
import { createConfirmationKeyboard } from "../../utils/create-confirmation-keyboard.js";
import { focusInOverlay } from "../../utils/focus-in-overlay.js";
import { isEnterCode } from "../../utils/is-enter-code.js";
import { isEventFromOverlay } from "../../utils/is-event-from-overlay.js";
import { isKeyboardEventComposing } from "../../utils/is-keyboard-event-composing.js";
import { IconReturn } from "../icons/icon-return.jsx";
import { cn } from "../../utils/cn.js";
import { Button, buttonVariants } from "../ui/button.js";
import { Surface } from "../ui/surface.js";
import { IconCheck } from "../icons/icon-check.jsx";
import { IconLoader } from "../icons/icon-loader.jsx";
import { MaterialIcon } from "../icons/material-icon.jsx";
import { CLOSE_SMALL_ICON_PATHS, PHOTO_CAMERA_ICON_PATHS } from "../../material-icon-paths.js";
import { IconSelect } from "../icons/icon-select.jsx";
import { getPillSwapCopyShortcutLabel } from "../../utils/get-pill-swap-copy-shortcut-label.js";
import { Tooltip } from "../tooltip.jsx";
import { PromptTextarea } from "./prompt-textarea.js";

interface CompletionTooltipAnchor {
  label: string;
  shortcut?: string;
  button: HTMLButtonElement;
}

interface CompletionTooltipContent {
  label: string;
  shortcut?: string;
  rightOffsetPx: number;
}

interface CompletionActionButtonProps {
  label: string;
  tooltipShortcut?: string;
  tooltipId: string;
  activeTooltipLabel?: string;
  onClick: (event: MouseEvent) => void;
  onTooltipChange: (anchor: CompletionTooltipAnchor | null) => void;
  children: JSX.Element;
}

const CompletionActionButton: Component<CompletionActionButtonProps> = (props) => {
  const [local, attributes] = splitProps(props, [
    "label",
    "tooltipShortcut",
    "tooltipId",
    "activeTooltipLabel",
    "onClick",
    "onTooltipChange",
    "children",
  ]);
  let isPressed = false;
  const showTooltip = (button: HTMLButtonElement) =>
    local.onTooltipChange({ label: local.label, shortcut: local.tooltipShortcut, button });
  const hideTooltip = () => local.onTooltipChange(null);
  return (
    <button
      type="button"
      data-react-grab-ignore-events
      data-react-grab-completion-action
      aria-label={local.label}
      aria-describedby={local.activeTooltipLabel === local.label ? local.tooltipId : undefined}
      class={cn(
        buttonVariants({ variant: "ghost" }),
        "group pointer-events-auto size-4 text-[var(--rg-text-secondary)] hover:text-[var(--rg-text-primary)]",
      )}
      // The on: prefix attaches a native event listener (rather than using
      // SolidJS delegation) so stopImmediatePropagation can beat both
      // delegated handlers and document-level capture listeners.
      on:pointerdown={(event) => {
        event.stopImmediatePropagation();
        isPressed = true;
        hideTooltip();
      }}
      on:click={(event) => {
        event.stopImmediatePropagation();
        hideTooltip();
        local.onClick(event);
      }}
      on:pointerenter={(event) => {
        if (event.pointerType === "touch" || isPressed) return;
        showTooltip(event.currentTarget);
      }}
      on:pointerleave={() => {
        isPressed = false;
        hideTooltip();
      }}
      on:focus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) showTooltip(event.currentTarget);
      }}
      on:blur={hideTooltip}
      {...attributes}
    >
      {local.children}
    </button>
  );
};

const ACTION_ICON_CLASS = "opacity-50 group-hover:opacity-100 transition-opacity";

const PillPrompt: Component<PillPromptProps> = (props) => {
  let textareaRef: HTMLTextAreaElement | undefined;
  let hasFocus = false;
  const placeholder = () => props.placeholder ?? PILL_PROMPT_PLACEHOLDER;
  const isPromptLocked = () => Boolean(props.isLockedForFeedback && !props.value);
  // A prompt kept from the last submit fades back in where the placeholder
  // would, so this is read once per feedback rather than tracking typing.
  const isRestoringPrompt = createMemo(() =>
    Boolean(props.copyFeedbackKey && untrack(() => props.value)),
  );

  const releaseFocus = () => {
    if (!hasFocus && !textareaRef?.matches(":focus")) return;
    hasFocus = false;
    textareaRef?.blur();
    props.onFocusRelease?.();
  };

  onCleanup(releaseFocus);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (isKeyboardEventComposing(event)) return;
    event.stopImmediatePropagation();
    if (isEnterCode(event.code)) {
      event.preventDefault();
      if (event.shiftKey || event.repeat) return;
      const prompt = props.value.trim();
      if (prompt && !props.readOnly) props.onSubmit(prompt);
      return;
    }
    if (event.code === "Escape" && props.value) {
      event.preventDefault();
      props.onValueChange("");
      if (props.isGrabActive) releaseFocus();
    }
  };

  return (
    <div
      data-react-grab-pill-prompt
      class="grid items-center ml-1.5 py-1.5"
      style={{ flex: "1 1 0px", "min-width": `${PILL_PROMPT_MIN_WIDTH_PX}px` }}
    >
      <Show when={!props.value}>
        <span
          aria-hidden="true"
          class="invisible col-start-1 row-start-1 min-w-0 whitespace-nowrap text-[13px] leading-4 font-medium"
          textContent={PILL_PROMPT_PLACEHOLDER}
        />
      </Show>
      <span
        aria-hidden="true"
        class="invisible col-start-1 row-start-1 min-w-0 whitespace-nowrap text-[13px] leading-4 font-medium"
        textContent={props.copiedLabel}
      />
      <PromptTextarea
        ref={(element) => {
          textareaRef = element;
          props.textareaRef?.(element);
        }}
        placeholder={placeholder()}
        disabled={isPromptLocked()}
        readOnly={props.readOnly}
        class={cn(
          "col-start-1 row-start-1 min-w-0",
          props.copyFeedbackKey
            ? "motion-safe:placeholder:text-transparent motion-safe:caret-transparent"
            : "placeholder:text-[var(--rg-text-secondary)]",
          isRestoringPrompt() && "completion-prompt-placeholder",
        )}
        value={props.value}
        shouldFocusOnMount={props.shouldFocus && !isPromptLocked()}
        isSingleLine
        onValueChange={props.onValueChange}
        onKeyDown={handleKeyDown}
        onFocus={() => (hasFocus = true)}
        onBlur={() => (hasFocus = false)}
      />
      <Show when={props.copyFeedbackKey} keyed>
        <span
          aria-hidden="true"
          class="pointer-events-none hidden col-start-1 row-start-1 min-w-0 select-none text-[13px] leading-4 font-medium motion-safe:grid [contain:inline-size]"
          classList={{ invisible: !isRestoringPrompt() && Boolean(props.value) }}
        >
          <span
            class="completion-copied-label col-start-1 row-start-1 truncate text-[var(--rg-text-primary)]"
            textContent={props.copiedLabel}
          />
          <Show when={!isRestoringPrompt()}>
            <span
              class="completion-prompt-placeholder col-start-1 row-start-1 truncate text-[var(--rg-text-secondary)]"
              textContent={placeholder()}
            />
          </Show>
        </span>
      </Show>
    </div>
  );
};

export const CompletionView: Component<CompletionViewProps> = (props) => {
  let surfaceRef: HTMLDivElement | undefined;
  let promptTextareaRef: HTMLTextAreaElement | undefined;
  // A click on the camera or Copy element hands the keyboard back to the
  // field, so the user can carry on typing context after swapping the copy.
  const withPromptFocus =
    (action: (event: MouseEvent) => void) =>
    (event: MouseEvent): void => {
      action(event);
      if (promptTextareaRef?.isConnected) promptTextareaRef.focus({ preventScroll: true });
    };
  const recipientMenuId = createUniqueId();
  const [recipientTrigger, setRecipientTrigger] = createSignal<HTMLButtonElement>();
  const [choosing, setChoosing] = createSignal(false);
  const recipientAnchor = () => {
    const trigger = recipientTrigger();
    return choosing() && props.onSubmitPrompt && trigger && surfaceRef
      ? { trigger, pill: surfaceRef }
      : undefined;
  };
  const [sending, setSending] = createSignal(false);
  const [deliveryStatus, setDeliveryStatus] = createSignal("");
  const deliveryNoticeId = createUniqueId();
  let deliveryNoticeTimeout: number | undefined;
  const clearDeliveryNotice = () => {
    window.clearTimeout(deliveryNoticeTimeout);
    setDeliveryStatus("");
  };
  onCleanup(() => window.clearTimeout(deliveryNoticeTimeout));
  const capture = new AbortController();
  onCleanup(() => capture.abort());
  let pending: { sessionId: string; prompt: string; body: FormData } | undefined;
  const directory = createAgentSessionDirectory(
    () =>
      Boolean(
        props.onSubmitPrompt && props.prepareAgentGrab && (choosing() || selectedAgentSession()),
      ),
    () => {
      if (pending?.sessionId === selectedAgentSession()?.id) pending = undefined;
      saveAgentPairing(undefined);
      clearDeliveryNotice();
    },
  );
  const choose = (session?: AgentSession) => {
    if (pending?.sessionId !== session?.id) pending = undefined;
    saveAgentPairing(session);
    setChoosing(false);
    clearDeliveryNotice();
    promptTextareaRef?.focus({ preventScroll: true });
  };
  const submitToAgent = async (
    prompt: string,
    session: AgentSession,
    deliveryMode: "paired" | "direct",
  ) => {
    if (sending() || !props.prepareAgentGrab) return;
    clearDeliveryNotice();
    setSending(true);
    try {
      if (!pending || pending.sessionId !== session.id || pending.prompt !== prompt) {
        const grab = await props.prepareAgentGrab(capture.signal);
        capture.signal.throwIfAborted();
        const body = new FormData();
        const bytes = crypto.getRandomValues(new Uint8Array(AGENT_GRAB_ID_BYTES));
        body.set("id", Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(""));
        body.set("prompt", prompt);
        body.set("content", grab.content);
        body.set("image", grab.image, "grab.png");
        pending = { sessionId: session.id, prompt, body };
      }
      if (deliveryMode === "paired" && selectedAgentSession()?.id !== session.id) {
        pending = undefined;
        return;
      }
      await deliverAgentGrab(session, pending.body);
      pending = undefined;
      if (!capture.signal.aborted) {
        setDeliveryStatus("Request queued");
        deliveryNoticeTimeout = window.setTimeout(clearDeliveryNotice, PROMPT_COPIED_FEEDBACK_MS);
      }
    } catch (error) {
      setDeliveryStatus(
        error instanceof Error && error.message === "Image is too large to send"
          ? error.message
          : "Couldn’t send. Retry or choose a session.",
      );
    } finally {
      setSending(false);
    }
  };
  const tooltipId = createUniqueId();
  let fadeTimeoutId: number | undefined;
  let dismissTimeoutId: number | undefined;
  const [didCopy, setDidCopy] = createSignal(false);
  const [tooltipContent, setTooltipContent] = createSignal<CompletionTooltipContent | null>(null);
  const [isFading, setIsFading] = createSignal(false);
  const displayStatusText = () => (didCopy() ? "Copied" : props.statusText);
  const hasDestinationPicker = () => Boolean(props.onSubmitPrompt && props.prepareAgentGrab);
  // A copy that lands while the pill stays open (the swap shortcut's image)
  // brings a new thumbnail, so each new image replays the copy feedback.
  const copyFeedbackKey = createMemo<string>(
    (previousKey) => props.thumbnailUrl ?? previousKey,
    TEXT_COPY_FEEDBACK_KEY,
  );
  const mountedFeedbackKey = untrack(copyFeedbackKey);
  const [finishedFeedbackKey, setFinishedFeedbackKey] = createSignal<string>();
  // With the camera on, the image lands moments after the text, so the
  // feedback waits for it and confirms both at once.
  const showCopyFeedback = () =>
    hasDestinationPicker() &&
    !props.isCapturingScreenshot &&
    finishedFeedbackKey() !== copyFeedbackKey();
  const activeCopyFeedbackKey = () => (showCopyFeedback() ? copyFeedbackKey() : undefined);
  const isMountFeedback = () => showCopyFeedback() && copyFeedbackKey() === mountedFeedbackKey;
  let focusBeforeFeedback: Element | null = null;
  let shouldFocusAfterFeedback = false;
  const finishCopyFeedback = () => {
    if (!showCopyFeedback()) return;
    setFinishedFeedbackKey(copyFeedbackKey());
    if (!shouldFocusAfterFeedback || choosing() || !promptTextareaRef?.isConnected) return;
    shouldFocusAfterFeedback = false;
    const root = promptTextareaRef.getRootNode();
    if (root instanceof ShadowRoot && root.activeElement !== focusBeforeFeedback) return;
    focusInOverlay(promptTextareaRef, { preventScroll: true });
  };
  onMount(() => {
    if (!hasDestinationPicker()) return;
    shouldFocusAfterFeedback = Boolean(props.shouldFocusPrompt);
    const root = promptTextareaRef?.getRootNode();
    if (root instanceof ShadowRoot) focusBeforeFeedback = root.activeElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishCopyFeedback();
    }
  });
  const destinationLabel = () => selectedAgentSession()?.label ?? CLIPBOARD_DESTINATION_LABEL;
  const maxWidth = () => {
    if (!props.onSubmitPrompt) return COMPLETION_MAX_WIDTH_PX;
    return Math.min(
      props.availableWidth,
      props.thumbnailUrl ? COMPLETION_WITH_THUMBNAIL_MAX_WIDTH_PX : COMPLETION_MAX_WIDTH_PX,
    );
  };

  // The tooltip sits outside the pill's edge rather than beside its button, so
  // it never covers the status text, a wrapped field or the error row; only its
  // right edge follows the button, which stays at the end of the row.
  const handleTooltipChange = (anchor: CompletionTooltipAnchor | null) => {
    if (!anchor || !surfaceRef) {
      setTooltipContent(null);
      return;
    }
    setTooltipContent({
      label: anchor.label,
      shortcut: anchor.shortcut,
      rightOffsetPx:
        surfaceRef.getBoundingClientRect().right - anchor.button.getBoundingClientRect().right,
    });
  };

  const handleAccept = () => {
    if (didCopy()) return;
    setDidCopy(true);
    fadeTimeoutId = window.setTimeout(() => {
      setIsFading(true);
      props.onFadingChange?.(true);
      dismissTimeoutId = window.setTimeout(() => {
        props.onDismiss?.();
      }, FADE_DURATION_MS);
    }, FEEDBACK_DURATION_MS - FADE_DURATION_MS);
  };

  // Without onDismiss the label only offers its action buttons, so Enter and
  // Escape elsewhere are left to the page while the label stays on screen.
  // Only one label owns this listener, so Enter on an action button is left to
  // the button itself: handling it here would act on the owning label instead.
  const { claimFocus } = createConfirmationKeyboard({
    onEnter: (event) => {
      if (isEventFromOverlay(event, "data-react-grab-completion-action")) return;
      if (!props.onDismiss) return;
      event.preventDefault();
      event.stopPropagation();
      handleAccept();
    },
    onEscape: (event) => {
      if (!props.onDismiss) return;
      event.preventDefault();
      event.stopPropagation();
      props.onDismiss();
    },
  });

  onCleanup(() => {
    if (fadeTimeoutId !== undefined) window.clearTimeout(fadeTimeoutId);
    if (dismissTimeoutId !== undefined) window.clearTimeout(dismissTimeoutId);
  });

  return (
    <>
      <Surface
        ref={(element) => (surfaceRef = element)}
        shape="pill"
        data-react-grab-completion
        role="status"
        aria-live="polite"
        aria-busy={sending()}
        aria-atomic="true"
        class="shrink-0 flex flex-col justify-center items-end w-fit h-fit max-w-(--completion-max-width) has-placeholder-shown:max-w-(--available-width) transition-opacity duration-100 ease-out"
        style={{
          opacity: isFading() ? 0 : 1,
          "--completion-max-width": `${maxWidth()}px`,
          "--available-width": `${props.availableWidth}px`,
          width: props.onSubmitPrompt ? "max-content" : undefined,
        }}
        onPointerDown={claimFocus}
        onClick={claimFocus}
      >
        <Show when={!didCopy() && props.onDismiss}>
          <div class="contain-layout shrink-0 flex items-center justify-between gap-2 pt-1.5 pb-1 px-2 w-full h-fit">
            <span
              class="text-[var(--rg-text-primary)] text-[13px] leading-4 font-sans font-medium h-fit tabular-nums overflow-hidden text-ellipsis whitespace-nowrap min-w-0"
              textContent={displayStatusText()}
            />
            <div class="contain-layout shrink-0 flex items-center gap-2 h-fit">
              <Show when={props.onDismiss}>
                <Button
                  data-react-grab-dismiss
                  class="gap-1"
                  aria-keyshortcuts="Enter"
                  onClick={handleAccept}
                  disabled={didCopy()}
                  aria-disabled={didCopy()}
                >
                  <span class="text-[var(--rg-text-primary)] text-[13px] leading-3.5 font-sans font-medium">
                    Keep
                  </span>
                  <Show when={!didCopy()}>
                    <IconReturn size={10} class="text-[var(--rg-text-secondary)]" />
                  </Show>
                </Button>
              </Show>
            </div>
          </div>
        </Show>
        <Show when={didCopy() || !props.onDismiss}>
          <div
            class="contain-layout shrink-0 flex items-center gap-0.5 px-2 w-full h-fit"
            style={{
              "min-height": `${COMPLETION_STATUS_ROW_HEIGHT_PX}px`,
              "--rg-completion-feedback-hold": `${COMPLETION_COPY_FEEDBACK_HOLD_MS}ms`,
              "--rg-completion-feedback-transition": `${COMPLETION_COPY_FEEDBACK_TRANSITION_MS}ms`,
            }}
          >
            <Show when={props.thumbnailUrl}>
              {(thumbnailUrl) => (
                <img
                  data-react-grab-screenshot-thumbnail
                  src={thumbnailUrl()}
                  alt=""
                  title={hasDestinationPicker() ? displayStatusText() : undefined}
                  class="shrink-0 -ml-1 mr-1 rounded-full object-cover border border-[var(--rg-border-subtle)]"
                  style={{
                    width: `${SCREENSHOT_THUMBNAIL_SIZE_PX}px`,
                    height: `${SCREENSHOT_THUMBNAIL_SIZE_PX}px`,
                  }}
                />
              )}
            </Show>
            <Show
              when={hasDestinationPicker()}
              fallback={
                <span class="truncate text-[13px] text-[var(--rg-text-primary)]">
                  {displayStatusText()}
                </span>
              }
            >
              <span class="sr-only" textContent={displayStatusText()} />
              <Button
                variant="ghost"
                data-react-grab-completion-action
                disabled={sending()}
                aria-label={`Grab destination: ${destinationLabel()}`}
                ref={setRecipientTrigger}
                aria-haspopup="menu"
                aria-controls={choosing() ? recipientMenuId : undefined}
                aria-expanded={choosing()}
                class="group h-6 gap-0.5 px-0.5 text-[var(--rg-text-primary)]"
                on:keydown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setChoosing(true);
                  }
                }}
                on:click={() => setChoosing((open) => !open)}
              >
                <span aria-hidden="true" class="inline-grid shrink-0 place-items-center">
                  <Show
                    when={activeCopyFeedbackKey()}
                    keyed
                    fallback={
                      <span class="completion-destination-icon col-start-1 row-start-1 inline-flex">
                        <DestinationIcon sessionLabel={selectedAgentSession()?.label} isFilled />
                      </span>
                    }
                  >
                    <span
                      class="completion-checkmark col-start-1 row-start-1 hidden text-[var(--rg-text-primary-85)] motion-safe:inline-flex"
                      on:animationend={finishCopyFeedback}
                      on:animationcancel={finishCopyFeedback}
                    >
                      <IconCheck size={AGENT_DESTINATION_ICON_SIZE_PX} />
                    </span>
                    <span class="completion-destination-icon col-start-1 row-start-1 inline-flex">
                      <DestinationIcon sessionLabel={selectedAgentSession()?.label} isFilled />
                    </span>
                  </Show>
                </span>
                <DisclosureChevron class={choosing() ? "rotate-180" : undefined} />
              </Button>
            </Show>
            <Show when={props.onSubmitPrompt}>
              {(onSubmitPrompt) => (
                <PillPrompt
                  shouldFocus={props.shouldFocusPrompt}
                  isGrabActive={props.isGrabActive}
                  placeholder={selectedAgentSession() ? "Message agent" : undefined}
                  copyFeedbackKey={activeCopyFeedbackKey()}
                  copiedLabel={props.statusText}
                  isLockedForFeedback={isMountFeedback()}
                  readOnly={sending()}
                  value={props.promptValue}
                  onValueChange={props.onPromptChange}
                  onSubmit={(prompt) => {
                    if (choosing()) return;
                    const session = selectedAgentSession();
                    if (session) void submitToAgent(prompt, session, "paired");
                    else onSubmitPrompt()(prompt);
                  }}
                  onFocusRelease={props.onPromptFocusRelease}
                  textareaRef={(element) => (promptTextareaRef = element)}
                />
              )}
            </Show>
            <Show when={props.onCopyScreenshot || props.onCopyElement || props.onDismissPill}>
              <span
                data-react-grab-completion-separator
                aria-hidden="true"
                class="shrink-0 mx-1 w-px h-3 bg-[var(--rg-border-subtle)]"
              />
            </Show>
            <Show when={props.onCopyScreenshot}>
              {(onCopyScreenshot) => (
                <Show
                  when={!props.isCapturingScreenshot}
                  fallback={
                    <span
                      data-react-grab-screenshot-capturing
                      role="img"
                      aria-label="Capturing image"
                      class="shrink-0 flex items-center justify-center size-4"
                    >
                      <IconLoader size={13} class="text-[var(--rg-text-secondary)]" />
                    </span>
                  }
                >
                  <CompletionActionButton
                    data-react-grab-copy-screenshot
                    label="Copy image"
                    tooltipShortcut={getPillSwapCopyShortcutLabel()}
                    tooltipId={tooltipId}
                    activeTooltipLabel={tooltipContent()?.label}
                    onClick={withPromptFocus(onCopyScreenshot())}
                    onTooltipChange={handleTooltipChange}
                  >
                    <MaterialIcon
                      paths={PHOTO_CAMERA_ICON_PATHS}
                      size={14}
                      class={ACTION_ICON_CLASS}
                    />
                  </CompletionActionButton>
                </Show>
              )}
            </Show>
            <Show when={props.onCopyElement}>
              {(onCopyElement) => (
                <CompletionActionButton
                  data-react-grab-copy-element
                  label="Copy element"
                  tooltipShortcut={getPillSwapCopyShortcutLabel()}
                  tooltipId={tooltipId}
                  activeTooltipLabel={tooltipContent()?.label}
                  onClick={withPromptFocus(onCopyElement())}
                  onTooltipChange={handleTooltipChange}
                >
                  <IconSelect size={14} class={ACTION_ICON_CLASS} />
                </CompletionActionButton>
              )}
            </Show>
            <Show when={props.onDismissPill}>
              {(onDismissPill) => (
                <CompletionActionButton
                  label="Dismiss"
                  tooltipShortcut={COMPLETION_DISMISS_TOOLTIP_SHORTCUT}
                  aria-keyshortcuts="Escape"
                  tooltipId={tooltipId}
                  activeTooltipLabel={tooltipContent()?.label}
                  onClick={onDismissPill()}
                  onTooltipChange={handleTooltipChange}
                >
                  <MaterialIcon
                    paths={CLOSE_SMALL_ICON_PATHS}
                    size={COMPLETION_DISMISS_ICON_SIZE_PX}
                    class={ACTION_ICON_CLASS}
                  />
                </CompletionActionButton>
              )}
            </Show>
          </div>

          <Show when={props.screenshotError}>
            {(screenshotError) => (
              <div
                data-react-grab-screenshot-error
                role="alert"
                class="contain-layout shrink-0 flex items-start px-2 pb-1.5 w-full h-fit"
              >
                <span
                  class="text-[var(--rg-error-text)] text-[13px] leading-4 font-sans font-medium overflow-hidden line-clamp-5"
                  textContent={screenshotError()}
                />
              </div>
            )}
          </Show>
        </Show>
      </Surface>
      <Show when={recipientAnchor()}>
        {(anchor) => (
          <AgentRecipient
            trigger={anchor().trigger}
            pill={anchor().pill}
            menuId={recipientMenuId}
            selected={selectedAgentSession()}
            sessions={directory.sessions}
            loading={directory.loading()}
            preferredId={suggestedAgentSessionId()}
            onSelect={choose}
            onSend={(session) => {
              setChoosing(false);
              promptTextareaRef?.focus({ preventScroll: true });
              void submitToAgent(
                props.promptValue.trim() || AGENT_GRAB_DEFAULT_PROMPT,
                { ...session },
                "direct",
              );
            }}
            onDismiss={(source) => {
              setChoosing(false);
              if (source === "keyboard") recipientTrigger()?.focus({ preventScroll: true });
            }}
          />
        )}
      </Show>
      <Tooltip
        id={deliveryNoticeId}
        visible={Boolean(deliveryStatus()) && !choosing() && !props.isDismissing}
        position={props.tooltipPosition}
        textContent={deliveryStatus()}
        isStatus
        shouldStayInViewport
      />
      <Tooltip
        id={tooltipId}
        visible={
          Boolean(tooltipContent()) && !deliveryStatus() && !props.isDismissing && !isFading()
        }
        position={props.tooltipPosition}
        anchorRightPx={tooltipContent()?.rightOffsetPx}
        textContent={tooltipContent()?.label ?? ""}
        shortcut={tooltipContent()?.shortcut}
        shouldStayInViewport
      />
    </>
  );
};
