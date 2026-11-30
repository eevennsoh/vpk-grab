import { once } from "node:events";
import { createServer } from "node:http";
import { LOOPBACK } from "./constants.js";

export const serve = async (port, handle) => {
  const server = createServer((request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Vary", "Origin");
    if (request.headers.host !== LOOPBACK + ":" + request.socket.localPort) {
      response.writeHead(403).end();
      return;
    }
    handle(request, response).catch((error) => {
      if (!response.headersSent) response.writeHead(error.statusCode ?? 500);
      response.end();
    });
  });
  server.listen(port, LOOPBACK);
  await once(server, "listening");
  return server;
};

export const readBody = async (request, limit) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("Request too large"), { statusCode: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};

export const allowOrigin = (response, origin) => {
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Private-Network", "true");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
};
