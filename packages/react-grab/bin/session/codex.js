import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { MAX_CODEX_MESSAGE_BYTES } from "./constants.js";

const execute = promisify(execFile);

export const connectCodexQueue = async (binary, threadId) => {
  if (!threadId || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(threadId)) {
    throw new Error(
      "Start the listener from the Codex conversation that should receive the grabs.",
    );
  }
  try {
    await execute(binary, ["help", "queue"]);
  } catch {
    throw new Error("Choose a Codex executable that supports 'codex queue --thread'.");
  }
  let contextDirectory;
  return async (record) => {
    const instructions =
      "Open the screenshot with your image reader. Apply the browser request in the registered worktree.";
    let message = [
      record.prompt,
      "",
      instructions,
      "Worktree: " + record.worktree,
      "Screenshot: " + record.imagePath,
      "Element: " + record.content,
    ].join("\n");
    if (Buffer.byteLength(message) > MAX_CODEX_MESSAGE_BYTES) {
      contextDirectory ??= await mkdtemp(join(tmpdir(), "vpk-grab-codex-"));
      const path = join(contextDirectory, randomUUID() + ".json");
      await writeFile(path, JSON.stringify(record), { mode: 0o600 });
      message = "Read the browser request and element reference from " + path + ". " + instructions;
    }
    await execute(binary, ["queue", "--thread", threadId, "--message", message]);
  };
};
