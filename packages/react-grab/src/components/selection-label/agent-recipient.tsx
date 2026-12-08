import { createMemo, createSignal, For, onCleanup, onMount, Show, type Component } from "solid-js";
import { Portal } from "solid-js/web";
import {
  AGENT_MENU_MAX_HEIGHT_PX,
  AGENT_MENU_WIDTH_PX,
  DROPDOWN_ANCHOR_GAP_PX,
  DROPDOWN_VIEWPORT_PADDING_PX,
} from "../../constants.js";
import { getVisualViewport } from "../../utils/get-visual-viewport.js";
import { REACT_GRAB_ATTRIBUTE_NAME } from "../../utils/react-grab-attribute-name.js";
import { trackDropdownPosition } from "../../utils/track-dropdown-position.js";
import type { AgentSession, DropdownAnchor, OverlayDismissSource } from "../../types.js";
import { SEND_ICON_PATHS } from "../../material-icon-paths.js";
import { IconCheck } from "../icons/icon-check.js";
import { MaterialIcon } from "../icons/material-icon.js";
import { Menu, createMenuStore } from "../menu/index.js";
import { AnchoredDropdownSurface } from "../ui/anchored-dropdown-surface.js";
import { DestinationIcon } from "./destination-icon.js";

interface AgentRecipientProps {
  trigger: HTMLButtonElement;
  pill: HTMLDivElement;
  menuId: string;
  selected?: AgentSession;
  sessions: readonly AgentSession[];
  loading: boolean;
  preferredId?: string;
  onSelect: (session?: AgentSession) => void;
  onSend: (session: AgentSession) => void;
  onDismiss: (source: OverlayDismissSource) => void;
}

export const AgentRecipient: Component<AgentRecipientProps> = (props) => {
  const orderedSessions = createMemo(() => {
    const suggested = props.sessions.find((session) => session.id === props.preferredId);
    return suggested && suggested !== props.sessions[0]
      ? [suggested, ...props.sessions.filter((session) => session !== suggested)]
      : props.sessions;
  });
  const [mount, setMount] = createSignal<HTMLElement>();
  const [anchor, setAnchor] = createSignal<DropdownAnchor | null>(null);
  const [width, setWidth] = createSignal(AGENT_MENU_WIDTH_PX);
  const [maxHeight, setMaxHeight] = createSignal(AGENT_MENU_MAX_HEIGHT_PX);
  const menu = createMenuStore({
    keyboardNavigation: true,
    requirePointerMove: true,
    getHighlightTarget: (item) => item.closest<HTMLElement>("[data-react-grab-agent-row]") ?? item,
  });
  let list: HTMLDivElement | undefined;
  let lastPanelHeight = 0;
  const getAnchor = (): DropdownAnchor | null => {
    const viewport = getVisualViewport();
    const pill = props.pill.getBoundingClientRect();
    const trigger = props.trigger.getBoundingClientRect();
    const margin = DROPDOWN_ANCHOR_GAP_PX + DROPDOWN_VIEWPORT_PADDING_PX;
    const below = viewport.offsetTop + viewport.height - pill.bottom - margin;
    const above = pill.top - viewport.offsetTop - margin;
    const height = Math.min(
      list?.scrollHeight || AGENT_MENU_MAX_HEIGHT_PX,
      AGENT_MENU_MAX_HEIGHT_PX,
    );
    const opensAbove = below < height && above > below;
    const menuWidth = Math.min(
      AGENT_MENU_WIDTH_PX,
      viewport.width - 2 * DROPDOWN_VIEWPORT_PADDING_PX,
    );
    const availableHeight = Math.max(
      0,
      Math.min(AGENT_MENU_MAX_HEIGHT_PX, opensAbove ? above : below),
    );
    const panelHeight = Math.min(height, availableHeight);
    const x = trigger.left + menuWidth / 2;
    const y = opensAbove ? pill.top : pill.bottom;
    const edge = opensAbove ? "bottom" : "top";
    const previous = anchor();
    setWidth(menuWidth);
    setMaxHeight(availableHeight);
    if (
      previous?.x === x &&
      previous.y === y &&
      previous.edge === edge &&
      lastPanelHeight === panelHeight
    )
      return null;
    lastPanelHeight = panelHeight;
    return { x, y, edge };
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Tab") {
      props.onDismiss("keyboard");
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const items = Array.from(list?.querySelectorAll<HTMLButtonElement>("button:enabled") ?? []);
    const current = items.findIndex((item) => item.matches(":focus"));
    const last = items.length - 1;
    const previous = current <= 0 ? last : current - 1;
    const next = current === last ? 0 : current + 1;
    const index = { ArrowDown: next, ArrowUp: previous, Home: 0, End: last }[event.key];
    if (index !== undefined) items[index]?.focus();
  };

  onMount(() => {
    const root = props.trigger.closest<HTMLElement>(`[${REACT_GRAB_ATTRIBUTE_NAME}]`);
    if (!root) return;
    setMount(root);
    onCleanup(trackDropdownPosition(getAnchor, setAnchor));
  });

  return (
    <Show when={mount()}>
      {(root) => (
        <Portal mount={root()}>
          <AnchoredDropdownSurface
            position={anchor()}
            dataAttribute="data-react-grab-agent-menu"
            onDismiss={props.onDismiss}
            trigger={props.trigger}
          >
            <Menu.Panel class="overflow-hidden" style={{ width: `${width()}px` }}>
              <div
                data-react-grab-completion-action
                on:keydown={handleKeyDown}
                on:focusin={(event) => {
                  if (event.target instanceof HTMLButtonElement)
                    menu.setActiveItem(event.target.dataset.reactGrabMenuItem ?? null);
                }}
              >
                <Menu.Provider store={menu}>
                  <Menu.List
                    id={props.menuId}
                    label="Grab destination"
                    class="overflow-y-auto overscroll-contain py-1"
                    ref={(element) => {
                      list = element;
                      queueMicrotask(() => {
                        if (element.isConnected) element.focus({ preventScroll: true });
                      });
                    }}
                    style={{ "max-height": `${maxHeight()}px` }}
                  >
                    <Menu.Item
                      value="clipboard"
                      role="menuitemradio"
                      checked={!props.selected}
                      class="gap-2 px-3 py-1.5"
                      onSelect={() => props.onSelect(undefined)}
                    >
                      <span class="flex min-w-0 flex-1 items-center gap-2">
                        <DestinationIcon isFilled={!props.selected} />
                        <Menu.Label
                          textContent="Copy to clipboard"
                          class="text-[var(--rg-text-primary)]"
                        />
                      </span>
                      <Show when={!props.selected}>
                        <IconCheck size={14} class="shrink-0 text-[var(--rg-text-primary)]" />
                      </Show>
                    </Menu.Item>
                    <hr class="mx-2 my-1 border-0 border-t border-[var(--rg-border-subtle)]" />
                    <Show
                      when={props.sessions.length}
                      fallback={
                        <div
                          role="status"
                          class="px-3 py-1.5 text-xs leading-4 text-[var(--rg-text-secondary)]"
                        >
                          {props.loading
                            ? "Looking for agent sessions…"
                            : "No agent sessions available"}
                        </div>
                      }
                    >
                      <div class="overlay-section-label px-3 pt-1 pb-0.5">Send to agent</div>
                      <For each={orderedSessions()}>
                        {(session) => {
                          const details = `${session.worktree} · ${session.id.slice(0, 6)}`;
                          return (
                            <div
                              role="presentation"
                              data-react-grab-agent-row
                              class="grid grid-cols-1 items-center"
                            >
                              <Menu.Item
                                value={session.id}
                                role="menuitemradio"
                                checked={session.id === props.selected?.id}
                                class="col-start-1 row-start-1 min-w-0 gap-2 py-1.5 ps-3 pe-11"
                                onSelect={() => props.onSelect(session)}
                              >
                                <span class="flex min-w-0 flex-1 items-center gap-2">
                                  <DestinationIcon
                                    sessionLabel={session.label}
                                    isFilled={session.id === props.selected?.id}
                                  />
                                  <span class="flex min-w-0 flex-col items-start">
                                    <Menu.Label
                                      class="max-w-full truncate text-[var(--rg-text-primary)]"
                                      textContent={session.label}
                                    />
                                    <span
                                      class="max-w-full truncate text-[11px] leading-4 text-[var(--rg-text-secondary)]"
                                      textContent={details}
                                    />
                                  </span>
                                </span>
                                <Show when={session.id === props.selected?.id}>
                                  <IconCheck
                                    size={14}
                                    class="shrink-0 text-[var(--rg-text-primary)]"
                                  />
                                </Show>
                              </Menu.Item>
                              <Menu.Item
                                value={`send:${session.id}`}
                                label={`Send to ${session.label} (${details})`}
                                class="col-start-1 row-start-1 me-2 size-6! justify-center! justify-self-end rounded-md p-0! text-[var(--rg-text-secondary)] hover:bg-[var(--rg-surface-active)] hover:text-[var(--rg-text-primary)] focus-visible:border focus-visible:border-solid focus-visible:border-current focus-visible:text-[var(--rg-text-primary)]"
                                onSelect={() => props.onSend(session)}
                              >
                                <MaterialIcon paths={SEND_ICON_PATHS} isFilled />
                              </Menu.Item>
                            </div>
                          );
                        }}
                      </For>
                    </Show>
                  </Menu.List>
                </Menu.Provider>
              </div>
            </Menu.Panel>
          </AnchoredDropdownSurface>
        </Portal>
      )}
    </Show>
  );
};
