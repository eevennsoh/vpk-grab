import { setTimeout as delay } from "node:timers/promises";
import {
  DISCOVERY_PORT,
  LONG_POLL_MS,
  LOOPBACK,
  MAX_REGISTRATION_BYTES,
  RECONNECT_DELAY_MS,
} from "./constants.js";
import { allowOrigin, readBody, serve } from "./http.js";

const startDirectory = () => {
  const sessions = new Map();
  return serve(DISCOVERY_PORT, async (request, response) => {
    const origin = request.headers.origin;
    if (
      request.url === "/register" &&
      request.method === "POST" &&
      !origin &&
      request.headers["x-grab-listener"] === "1"
    ) {
      const session = JSON.parse((await readBody(request, MAX_REGISTRATION_BYTES)).toString());
      if (
        typeof session.id !== "string" ||
        typeof session.label !== "string" ||
        typeof session.worktree !== "string" ||
        typeof session.origin !== "string" ||
        !Number.isInteger(session.port) ||
        session.port <= 0 ||
        session.port > 65535
      ) {
        response.writeHead(400).end();
        return;
      }
      sessions.set(session.id, session);
      const heartbeat = setInterval(() => response.write("\n"), LONG_POLL_MS);
      response.on("close", () => {
        clearInterval(heartbeat);
        if (sessions.get(session.id) === session) sessions.delete(session.id);
      });
      response.writeHead(200, { "Content-Type": "text/plain" });
      response.write("registered\n");
      return;
    }
    if (request.url !== "/sessions" || !origin || !["GET", "OPTIONS"].includes(request.method)) {
      response.writeHead(403).end();
      return;
    }
    const matching = Array.from(sessions.values()).filter((session) => session.origin === origin);
    allowOrigin(response, origin);
    if (request.method === "OPTIONS") response.writeHead(204).end();
    else
      response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(matching));
  });
};

export const advertise = async (session) => {
  const directory = "http://" + LOOPBACK + ":" + DISCOVERY_PORT;
  let wasRegistered = false;
  for (;;) {
    try {
      const response = await fetch(directory + "/register", {
        method: "POST",
        headers: { "x-grab-listener": "1" },
        body: JSON.stringify(session),
      });
      if (!response.ok) throw new Error("Discovery port is occupied by a different service");
      if (!wasRegistered)
        process.stderr.write(
          "Listening for " +
            session.origin +
            " as " +
            session.label +
            " (" +
            session.worktree +
            ")\n",
        );
      wasRegistered = true;
      await response.body?.pipeTo(new WritableStream());
    } catch (error) {
      if (error.cause?.code !== "ECONNREFUSED" && !wasRegistered) throw error;
    }
    try {
      await startDirectory();
    } catch (error) {
      if (error.code !== "EADDRINUSE") throw error;
    }
    await delay(RECONNECT_DELAY_MS);
  }
};
