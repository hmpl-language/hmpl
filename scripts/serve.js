import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const appRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const root = path.join(appRoot, "dist");
const watchMode = process.argv.includes("--watch");
const liveReloadClients = new Set();
const watchedDirectories = new Map();
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8"
};

function buildSite() {
  const result = spawnSync(
    process.execPath,
    [path.join(appRoot, "scripts/build.js")],
    { stdio: "inherit" }
  );
  return result.status === 0;
}

let rebuildTimer;
function scheduleBuild() {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    console.log("Source changed; rebuilding site...");
    if (!buildSite()) {
      console.error("Build failed; connected browsers were not refreshed.");
      return;
    }

    console.log("Build complete; refreshing connected browsers.");
    for (const client of liveReloadClients) {
      client.write(`event: reload\ndata: ${Date.now()}\n\n`);
    }
  }, 180);
}

function watchDirectory(directory) {
  if (watchedDirectories.has(directory) || !fs.existsSync(directory)) return;

  const watcher = fs.watch(directory, (event, filename) => {
    if (filename) {
      const changedPath = path.join(directory, filename.toString());
      if (
        fs.existsSync(changedPath) &&
        fs.statSync(changedPath).isDirectory()
      ) {
        watchDirectory(changedPath);
      }
    }
    scheduleBuild();
  });

  watcher.on("error", (error) => {
    console.error(`Watcher error for ${directory}:`, error.message);
    watcher.close();
    watchedDirectories.delete(directory);
  });

  watchedDirectories.set(directory, watcher);
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) watchDirectory(path.join(directory, entry.name));
  }
}

if (watchMode && !buildSite()) process.exit(1);

const server = http.createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname
    );
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  if (watchMode && pathname === "/__hmpl_reload") {
    response.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache",
      connection: "keep-alive",
      "x-accel-buffering": "no"
    });
    response.write(": connected\n\n");
    liveReloadClients.add(response);
    request.on("close", () => liveReloadClients.delete(response));
    return;
  }

  let filePath = path.resolve(root, `.${pathname}`);
  if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  } else if (!path.extname(filePath)) {
    const directoryIndex = path.join(filePath, "index.html");
    if (fs.existsSync(directoryIndex)) filePath = directoryIndex;
  }

  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    response
      .writeHead(404, { "content-type": "text/plain; charset=utf-8" })
      .end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type":
      mimeTypes[path.extname(filePath)] || "application/octet-stream"
  });

  if (watchMode && path.extname(filePath) === ".html") {
    const liveReloadScript =
      '<script>(()=>{const source=new EventSource("/__hmpl_reload");source.addEventListener("reload",()=>location.reload())})()</script>';
    const html = fs.readFileSync(filePath, "utf8");
    response.end(html.replace("</body>", `${liveReloadScript}</body>`));
    return;
  }

  fs.createReadStream(filePath).pipe(response);
});

if (watchMode) {
  for (const directory of ["src", "public", "scripts"]) {
    watchDirectory(path.join(appRoot, directory));
  }
}

const port = Number(process.env.PORT) || 4321;
server.listen(port, () => {
  const mode = watchMode ? " with auto-reload" : "";
  console.log(`HMPL docs running${mode} at http://localhost:${port}`);
});
