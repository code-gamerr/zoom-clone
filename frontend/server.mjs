/**
 * Custom Next.js server so /api and /ws proxy to FastAPI (rewrites alone
 * do not forward WebSocket upgrades).
 */
import { createServer } from "node:http";
import { parse } from "node:url";
import { createReadStream, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import next from "next";
import httpProxy from "http-proxy";

const dev = process.argv.includes("--dev");
const hostname = process.env.HOST ?? "0.0.0.0";
const port = Number(process.env.PORT ?? 5173);
const backendRaw = process.env.BACKEND_URL ?? "http://127.0.0.1:8787";
const backend = backendRaw.startsWith("http") ? backendRaw : `https://${backendRaw}`;
const rootDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(rootDir, "public");

if (!dev) process.env.NODE_ENV = "production";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
const proxy = httpProxy.createProxyServer({
  target: backend,
  changeOrigin: true,
  ws: true,
});

proxy.on("error", (err, _req, res) => {
  console.error("[proxy]", err.message);
  if (res && "writeHead" in res && typeof res.writeHead === "function") {
    res.writeHead(502);
    res.end("Bad gateway");
  }
});

const MIME = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".ico": "image/x-icon",
};

/** Zoom marketing bundles request /dist/assets/* — map onto local public assets. */
function tryServeDistAlias(req, res, pathname) {
  let rel = null;
  if (pathname.startsWith("/dist/assets/")) {
    rel = path.join("assets", "zoom", "assets", pathname.slice("/dist/assets/".length));
  } else if (pathname.startsWith("/dist/components/")) {
    rel = path.join("assets", "zoom", "components", pathname.slice("/dist/components/".length));
  } else if (pathname === "/dist/main.v1.css" || pathname.startsWith("/dist/main.v1.css?")) {
    rel = path.join("assets", "meetings", "css", "main.v1.css");
  }
  if (!rel) return false;
  const filePath = path.join(publicDir, rel);
  if (!existsSync(filePath) || !statSync(filePath).isFile()) return false;
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "public, max-age=86400",
  });
  createReadStream(filePath).pipe(res);
  return true;
}

/** Local fixtures for Zoom pricing / market APIs (CORS blocked from browser). */
function tryServeZoomFixtures(req, res, pathname) {
  if (pathname === "/pricing/planprice.json" || pathname.startsWith("/pricing/planprice.json?")) {
    const filePath = path.join(publicDir, "assets", "meetings", "fixtures", "planprice.json");
    if (!existsSync(filePath)) return false;
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    });
    createReadStream(filePath).pipe(res);
    return true;
  }
  if (pathname === "/market_verify/v2" || pathname.startsWith("/market_verify/")) {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, currency: "USD", country: "US" }));
    return true;
  }
  // Zoom App Marketplace SPA homepage fixture (no API key).
  if (
    pathname === "/api/v1/marketplaceV2/homepage" ||
    pathname.startsWith("/api/v1/marketplaceV2/homepage")
  ) {
    const filePath = path.join(publicDir, "assets", "developers", "fixtures", "homepage.json");
    if (!existsSync(filePath)) return false;
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    });
    createReadStream(filePath).pipe(res);
    return true;
  }
  return false;
}

await app.prepare();

const server = createServer((req, res) => {
  const parsed = parse(req.url ?? "/", true);
  const pathname = parsed.pathname ?? "/";
  // Local fixtures before backend proxy (marketplace homepage, pricing, etc.).
  if (tryServeZoomFixtures(req, res, pathname)) return;
  if (pathname.startsWith("/api") || pathname === "/ws") {
    proxy.web(req, res, { target: backend });
    return;
  }
  if (tryServeDistAlias(req, res, pathname)) return;
  void handle(req, res, parsed);
});

server.on("upgrade", (req, socket, head) => {
  const pathname = parse(req.url ?? "/").pathname ?? "/";
  if (pathname === "/ws" || pathname.startsWith("/ws?")) {
    proxy.ws(req, socket, head, { target: backend });
    return;
  }
  socket.destroy();
});

server.listen(port, hostname, () => {
  const local = hostname === "0.0.0.0" || hostname === "::" ? "localhost" : hostname;
  console.log("");
  console.log("  [ok] Local UI:  http://" + local + ":" + port);
  console.log("  [ok] Backend:   " + backend);
  console.log("");
});
