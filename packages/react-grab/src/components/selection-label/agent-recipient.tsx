import { createSignal, For, onCleanup, onMount, Show, type Component } from "solid-js";
import { listAgentSessions } from "../../utils/agent-sessions.js";
import type { AgentSession } from "../../types.js";
import { Button } from "../ui/button.js";

interface AgentRecipientProps {
  selected?: AgentSession;
  preferredId?: string;
  onSelect: (session?: AgentSession) => void;
}

export const AgentRecipient: Component<AgentRecipientProps> = (props) => {
  const [sessions, setSessions] = createSignal<AgentSession[]>([]);
  const [message, setMessage] = createSignal("Finding sessions…");
  const [loading, setLoading] = createSignal(false);
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  const refresh = async () => {
    setLoading(true);
    try {
      const found = await listAgentSessions(controller.signal);
      if (controller.signal.aborted) return;
      setSessions(found);
      setMessage(found.length ? "" : "No sessions listening for this preview.");
      if (props.preferredId) {
        const linked = found.find((session) => session.id === props.preferredId);
        if (linked) props.onSelect(linked);
        else setMessage("The linked session is offline. Refresh or choose another.");
      } else if (!props.selected && found.length === 1) props.onSelect(found[0]);
    } catch {
      setSessions([]);
      setMessage("Start a grab listener in your agent, then refresh.");
    } finally {
      setLoading(false);
    }
  };
  onMount(() => void refresh());
  return (
    <div class="flex flex-col items-start gap-1 px-2 pb-1.5 w-full text-[13px] text-[var(--rg-text-primary)]">
      <Show when={message()}>
        <span role="status">{message()}</span>
      </Show>
      <For each={sessions()}>
        {(session) => (
          <Button
            data-react-grab-completion-action
            on:click={() => props.onSelect(session)}
            class="max-w-full"
            title={session.label + " · " + session.worktree + " · " + session.id}
          >
            <span class="truncate">
              {session.label} · {session.worktree} · {session.id.slice(0, 6)}
            </span>
          </Button>
        )}
      </For>
      <div class="flex gap-1">
        <Button
          data-react-grab-completion-action
          disabled={loading()}
          on:click={() => void refresh()}
        >
          Refresh
        </Button>
        <Button data-react-grab-completion-action on:click={() => props.onSelect(undefined)}>
          Use clipboard
        </Button>
      </div>
    </div>
  );
};
