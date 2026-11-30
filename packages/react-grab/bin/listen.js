#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";
import { connectCodexQueue } from "./session/codex.js";
import { advertise } from "./session/discovery.js";
import { LONG_POLL_MS, LOOPBACK, MAX_GRAB_BYTES, PNG_SIGNATURE } from "./session/constants.js";
import { allowOrigin, readBody, serve } from "./session/http.js";

const { values } = parseArgs({
  options: {
    stream: { type: "boolean" },
    "codex-bin": { type: "string" },
    next: { type: "string" },
    after: { type: "string" },
    origin: { type: "string" },
    name: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});
const enqueueInCodex =
  values["codex-bin"] && !values.help
    ? await connectCodexQueue(values["codex-bin"], process.env.CODEX_THREAD_ID)
    : undefined;
if (values.next) {
  const pairing = /^(\d{1,5})\/([\da-f-]{36})$/.exec(values.next);
  if (!pairing) throw new Error("Pass the private reader address printed by your listener");
  const url = new URL("http://" + LOOPBACK + ":" + pairing[1] + "/next");
  if (values.after) url.searchParams.set("after", values.after);
  for (;;) {
    const response = await fetch(url, {
      headers: { "x-grab-reader": pairing[2] },
      redirect: "error",
    });
    if (response.status === 204) continue;
    if (!response.ok) throw new Error("Unknown listener or grab cursor (" + response.status + ")");
    const line = await response.text();
    if (!enqueueInCodex) {
      process.stdout.write(line);
      break;
    }
    const record = JSON.parse(line);
    try {
      await enqueueInCodex(record);
    } catch {
      process.stderr.write("Codex did not accept grab " + record.id + ". Retrying.\n");
      await delay(LONG_POLL_MS);
      continue;
    }
    url.searchParams.set("after", record.id);
    process.stderr.write("Queued grab " + record.id + " in Codex.\n");
  }
} else {
  if (values.help || !values.origin || !values.name?.trim()) {
    process.stderr.write(
      'Usage: vpk-grab-listen --origin http://localhost:5173 --name "Codex · toolbar" [--stream] [--codex-bin <executable>]\n       vpk-grab-listen --next <reader> [--after <last-grab-id>] [--codex-bin <executable>]\n',
    );
    process.exit(values.help ? 0 : 1);
  }
  const preview = new URL(values.origin);
  if (!["http:", "https:"].includes(preview.protocol) || preview.username || preview.password)
    throw new Error("Expected an HTTP(S) preview URL");
  const id = randomUUID();
  let worktree = process.cwd();
  try {
    worktree = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {}
  const receipts = new Map();
  const readerToken = randomUUID();
  const history = new Map();
  const pendingReaders = new EventEmitter();
  let attachmentDirectory;
  const receiver = await serve(0, async (request, response) => {
    const url = new URL(request.url, "http://" + LOOPBACK);
    if (
      url.pathname === "/next" &&
      request.method === "GET" &&
      !request.headers.origin &&
      request.headers["x-grab-reader"] === readerToken
    ) {
      const after = url.searchParams.get("after");
      if (after && !history.has(after)) {
        response.writeHead(409).end();
        return;
      }
      const iterator = history.values();
      if (after)
        for (const previous of iterator) {
          if (previous.id === after) break;
        }
      const reply = (record) =>
        response
          .writeHead(200, { "Content-Type": "application/json" })
          .end(JSON.stringify(record) + "\n");
      const existing = iterator.next();
      if (!existing.done) reply(existing.value);
      else {
        pendingReaders.once("grab", reply);
        const timeout = setTimeout(() => response.writeHead(204).end(), LONG_POLL_MS);
        response.on("close", () => {
          clearTimeout(timeout);
          pendingReaders.off("grab", reply);
        });
      }
      return;
    }
    if (request.headers.origin !== preview.origin || request.url !== "/" + id) {
      response.writeHead(403).end();
      return;
    }
    allowOrigin(response, preview.origin);
    if (request.method === "OPTIONS") {
      response.writeHead(204).end();
      return;
    }
    if (request.method !== "POST") {
      response.writeHead(405).end();
      return;
    }
    const body = await readBody(request, MAX_GRAB_BYTES);
    let fields;
    try {
      fields = await new Response(body, {
        headers: { "Content-Type": request.headers["content-type"] ?? "" },
      }).formData();
    } catch {
      response.writeHead(400).end();
      return;
    }
    const grabId = fields.get("id");
    const prompt = fields.get("prompt");
    const content = fields.get("content");
    const image = fields.get("image");
    if (
      typeof grabId !== "string" ||
      !/^[0-9a-f]{32}$/.test(grabId) ||
      typeof prompt !== "string" ||
      !prompt.trim() ||
      typeof content !== "string" ||
      !content ||
      !(image instanceof Blob) ||
      image.type !== "image/png"
    ) {
      response.writeHead(400).end();
      return;
    }
    const png = Buffer.from(await image.arrayBuffer());
    if (!png.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
      response.writeHead(400).end();
      return;
    }
    if (!receipts.has(grabId)) {
      const deliver = async () => {
        attachmentDirectory ??= mkdtemp(join(tmpdir(), "vpk-grab-"));
        const imagePath = join(await attachmentDirectory, grabId + ".png");
        await writeFile(imagePath, png, { mode: 0o600 });
        const record = {
          id: grabId,
          sessionId: id,
          worktree,
          origin: preview.origin,
          prompt,
          content,
          imagePath,
        };
        if (enqueueInCodex) {
          await enqueueInCodex(record);
          return;
        }
        if (values.stream) {
          await new Promise((resolve, reject) =>
            process.stdout.write(JSON.stringify(record) + "\n", (error) =>
              error ? reject(error) : resolve(),
            ),
          );
        }
        history.set(grabId, record);
        pendingReaders.emit("grab", record);
      };
      receipts.set(
        grabId,
        deliver().catch((error) => {
          receipts.delete(grabId);
          throw error;
        }),
      );
    }
    await receipts.get(grabId);
    response
      .writeHead(200, { "Content-Type": "application/json" })
      .end(JSON.stringify({ id: grabId }));
  });
  preview.searchParams.set("vpk-grab-session", id);
  process.stderr.write("Paired preview: " + preview.href + "\n");
  if (enqueueInCodex) process.stderr.write("Routing grabs to the originating Codex thread.\n");
  else
    process.stderr.write(
      "Wait for a grab: vpk-grab-listen --next " +
        receiver.address().port +
        "/" +
        readerToken +
        "\n",
    );
  await advertise({
    id,
    label: values.name.trim(),
    origin: preview.origin,
    worktree: basename(worktree),
    port: receiver.address().port,
  });
}
