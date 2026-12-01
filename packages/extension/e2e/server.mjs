/** Serves the mock chat pages on http://localhost:4173 for the end-to-end tests. */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("./mock/", import.meta.url));
await build({
  entryPoints: [join(root, "mock-chat.ts")],
  outfile: join(root, "mock-chat.js"),
  bundle: true,
  format: "iife",
  target: "chrome120",
  logLevel: "warning",
});

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const port = Number(process.env.PORT ?? 4173);
createServer(async (req, res) => {
  const path = normalize(new URL(req.url ?? "/", "http://x").pathname).replace(/^\/+/, "");
  const file = join(root, path || "chatgpt.html");
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`mock chat on http://127.0.0.1:${port}`));
