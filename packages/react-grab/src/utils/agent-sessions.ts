import { createSignal } from "solid-js";
import {
  AGENT_DIRECTORY_URL,
  AGENT_REQUEST_TIMEOUT_MS,
  AGENT_SESSION_STORAGE_KEY,
} from "../constants.js";
import type { AgentSession } from "../types.js";

const isSessionId = (value: unknown): value is string =>
  typeof value === "string" && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(value);
const [tabPairing, setTabPairing] = createSignal<AgentSession | string>();

const isSession = (value: unknown): value is AgentSession =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  isSessionId(value.id) &&
  "label" in value &&
  typeof value.label === "string" &&
  "worktree" in value &&
  typeof value.worktree === "string" &&
  "port" in value &&
  typeof value.port === "number" &&
  Number.isInteger(value.port) &&
  value.port > 0 &&
  value.port <= 65535;

export const selectedAgentSession = () => {
  const pairing = tabPairing();
  return typeof pairing === "object" ? pairing : undefined;
};

export const suggestedAgentSessionId = () => {
  const pairing = tabPairing();
  return typeof pairing === "string" ? pairing : undefined;
};

export const saveAgentPairing = (session: AgentSession | string | undefined) => {
  setTabPairing(session);
  try {
    if (session) sessionStorage.setItem(AGENT_SESSION_STORAGE_KEY, JSON.stringify(session));
    else sessionStorage.removeItem(AGENT_SESSION_STORAGE_KEY);
  } catch {}
};

export const rememberAgentPreview = () => {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(AGENT_SESSION_STORAGE_KEY) ?? "null");
    setTabPairing(isSession(value) || isSessionId(value) ? value : undefined);
  } catch {}
  const hint = new URLSearchParams(window.location?.search).get("vpk-grab-session");
  if (!isSessionId(hint)) return;
  if (!selectedAgentSession()) saveAgentPairing(hint);
  const url = new URL(window.location.href);
  url.searchParams.delete("vpk-grab-session");
  try {
    window.history.replaceState(window.history.state, "", url);
  } catch {}
};

export const listAgentSessions = async (signal: AbortSignal): Promise<AgentSession[]> => {
  const response = await fetch(AGENT_DIRECTORY_URL, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(AGENT_REQUEST_TIMEOUT_MS)]),
    credentials: "omit",
  });
  if (!response.ok) throw new Error("Session discovery failed");
  const value: unknown = await response.json();
  if (!Array.isArray(value) || !value.every(isSession)) throw new Error("Invalid session list");
  return value;
};

const agentSessionUrl = (session: AgentSession) => `http://127.0.0.1:${session.port}/${session.id}`;

export const isAgentSessionAvailable = async (session: AgentSession, signal: AbortSignal) => {
  try {
    const response = await fetch(agentSessionUrl(session), {
      method: "OPTIONS",
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(AGENT_REQUEST_TIMEOUT_MS)]),
    });
    return response.status === 204;
  } catch {
    return false;
  }
};

export const deliverAgentGrab = async (session: AgentSession, grab: FormData) => {
  const response = await fetch(agentSessionUrl(session), {
    method: "POST",
    body: grab,
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(AGENT_REQUEST_TIMEOUT_MS),
  });
  if (response.status === 413) throw new Error("Image is too large to send");
  if (!response.ok) throw new Error("Delivery failed");
  const receipt: unknown = await response.json();
  if (
    typeof receipt !== "object" ||
    !receipt ||
    !("id" in receipt) ||
    receipt.id !== grab.get("id")
  )
    throw new Error("Missing delivery receipt");
};
