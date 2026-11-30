import { createEffect, createMemo, createSignal, on, onCleanup, type Accessor } from "solid-js";
import { createStore, reconcile } from "solid-js/store";
import { AGENT_DIRECTORY_POLL_MS } from "../constants.js";
import type { AgentSession } from "../types.js";
import {
  isAgentSessionAvailable,
  listAgentSessions,
  selectedAgentSession,
} from "./agent-sessions.js";

export const createAgentSessionDirectory = (
  enabled: Accessor<boolean>,
  onDisconnect: () => void,
) => {
  const [sessions, setSessions] = createStore<AgentSession[]>([]);
  const [loading, setLoading] = createSignal(true);
  createEffect(
    on(createMemo(enabled), (active) => {
      if (!active) return;
      const controller = new AbortController();
      let timer: number | undefined;
      let fetching = false;
      setLoading(true);
      setSessions([]);
      const refresh = async () => {
        window.clearTimeout(timer);
        if (document.hidden || fetching || controller.signal.aborted) return;
        fetching = true;
        const selected = selectedAgentSession();
        const found: AgentSession[] = await listAgentSessions(controller.signal).catch(() => []);
        if (
          selected &&
          !controller.signal.aborted &&
          !found.some((session) => session.id === selected.id)
        ) {
          // Another listener may be taking over discovery. Check the recipient itself before forgetting the choice.
          if (await isAgentSessionAvailable(selected, controller.signal)) found.push(selected);
          else if (!controller.signal.aborted && selectedAgentSession()?.id === selected.id)
            onDisconnect();
        }
        if (controller.signal.aborted) return;
        setSessions(reconcile(found, { key: "id" }));
        setLoading(false);
        fetching = false;
        if (!document.hidden) timer = window.setTimeout(refresh, AGENT_DIRECTORY_POLL_MS);
      };
      void refresh();
      document.addEventListener("visibilitychange", refresh);
      onCleanup(() => {
        controller.abort();
        window.clearTimeout(timer);
        document.removeEventListener("visibilitychange", refresh);
      });
    }),
  );
  return { sessions, loading };
};
