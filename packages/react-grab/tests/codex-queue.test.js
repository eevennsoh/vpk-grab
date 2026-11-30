import { readFile, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { beforeEach, expect, it, vi } from "vite-plus/test";
import { connectCodexQueue } from "../bin/session/codex.js";
import { MAX_CODEX_MESSAGE_BYTES } from "../bin/session/constants.js";

const { run } = vi.hoisted(() => ({ run: vi.fn() }));
vi.mock("node:child_process", () => ({
  execFile: (binary, args, callback) => {
    void run(binary, args).then(() => callback(null, ""), callback);
  },
}));

const binary = "/example/codex";
const thread = "11223344-2233-4455-6677-8899aabbccdd";
const grab = {
  id: "grab-1",
  worktree: "/example/worktree",
  imagePath: "/tmp/example.png",
  prompt: "Change the label",
  content: "TodoItem at App.tsx",
};

beforeEach(() => {
  run.mockReset().mockResolvedValue(undefined);
});

it("waits for the exact native thread to accept the prompt, image path, and source", async () => {
  const deliver = await connectCodexQueue(binary, thread);
  await deliver(grab);
  const [executable, args] = run.mock.calls[1];
  expect(executable).toBe(binary);
  expect(args.slice(0, 4)).toEqual(["queue", "--thread", thread, "--message"]);
  for (const value of [grab.prompt, grab.imagePath, grab.content, grab.worktree]) {
    expect(args[4]).toContain(value);
  }
  run.mockRejectedValueOnce(new Error("queue unavailable"));
  await expect(deliver(grab)).rejects.toThrow("queue unavailable");
});

it("refuses registration without an exact thread or a queue-capable client", async () => {
  await expect(connectCodexQueue(binary, undefined)).rejects.toThrow("Codex conversation");
  expect(run).not.toHaveBeenCalled();
  run.mockRejectedValueOnce(new Error("unsupported command"));
  await expect(connectCodexQueue(binary, thread)).rejects.toThrow("supports 'codex queue");
});

it("preserves oversized grabs in a local context file", async () => {
  const deliver = await connectCodexQueue(binary, thread);
  const large = { ...grab, content: "X".repeat(MAX_CODEX_MESSAGE_BYTES) };
  await deliver(large);
  const message = run.mock.calls[1][1][4];
  expect(Buffer.byteLength(message)).toBeLessThan(MAX_CODEX_MESSAGE_BYTES);
  const path = /from (.+?\.json)\./.exec(message)[1];
  try {
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual(large);
  } finally {
    await rm(dirname(path), { recursive: true, force: true });
  }
});
