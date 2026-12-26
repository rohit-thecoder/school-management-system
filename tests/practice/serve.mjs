import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const dir = resolve(".practice/site/practice");
const types = {
  ".js": "text/javascript",
  ".wasm": "application/wasm",
  ".html": "text/html",
  ".ttf": "font/ttf",
  ".json": "application/json",
  ".css": "text/css",
};
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path === "/" || path === "/practice") {
      res.writeHead(302, { location: "/practice/" }).end();
      return;
    }
    if (!path.startsWith("/practice/")) throw Error();
    const file = resolve(dir, path.slice(10) || "index.html");
    if (!file.startsWith(dir + sep)) throw Error();
    const bytes = await readFile(file);
    res
      .writeHead(200, {
        "content-type": types[extname(file)] || "application/octet-stream",
        "cache-control": "no-store",
      })
      .end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(4173, "127.0.0.1", () =>
  console.log(
    "School Office practice is ready at http://127.0.0.1:4173/practice/",
  ),
);
