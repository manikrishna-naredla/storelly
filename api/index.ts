import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const safeDirname = (() => {
  try {
    if (typeof __dirname !== "undefined") return __dirname;
  } catch {}
  try {
    return path.dirname(fileURLToPath(import.meta.url));
  } catch {}
  return process.cwd();
})();

const EMERGENCY_HTML_SHELL = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PageBee.in — Instant Public Storefront, Bio Link &amp; Creator Commerce OS</title>
    <meta name="description" content="Launch your PageBee.in storefront, bio link, digital products, and counter QR hub in minutes." />
    <meta name="google-site-verification" content="R4dAqtGa80Kf66QkWWSs27d0wMKPFBuZBRaXDso-98k" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`;

async function readFallbackIndexHtml(req: any): Promise<string> {
  const candidates = [
    path.join(process.cwd(), "dist", "index.html"),
    path.join(safeDirname, "..", "dist", "index.html"),
    path.join(process.cwd(), "index.html"),
    path.join(safeDirname, "..", "index.html"),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const html = fs.readFileSync(candidate, "utf-8");
        if (html && html.includes("<html")) {
          return html;
        }
      }
    } catch {}
  }

  try {
    if (!req?.headers?.["x-pagebee-origin-fetch"]) {
      const rawHost = String(req?.headers?.host || "pagebee.in").split(",")[0].trim();
      const hostNoPort = rawHost.split(":")[0].toLowerCase().trim();
      const isSafeHost =
        Boolean(hostNoPort) &&
        hostNoPort.includes(".") &&
        /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost) &&
        !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostNoPort) &&
        hostNoPort !== "localhost" &&
        !hostNoPort.endsWith(".local") &&
        !hostNoPort.endsWith(".internal") &&
        !hostNoPort.endsWith(".localhost");
      const safeHost = isSafeHost ? rawHost : process.env.VERCEL_URL || "pagebee.in";
      const resp = await fetch(`https://${safeHost}/index.html`, {
        method: "GET",
        headers: {
          "x-pagebee-origin-fetch": "1",
          Accept: "text/html",
        },
        signal: AbortSignal.timeout(2500),
      });
      if (resp.ok) {
        const html = await resp.text();
        if (html && html.includes("<html")) {
          return html;
        }
      }
    }
  } catch {}

  return EMERGENCY_HTML_SHELL;
}

let cachedServerPromise: Promise<any> | null = null;

async function getServerModule() {
  if (!cachedServerPromise) {
    cachedServerPromise = import("../server").catch((err) => {
      cachedServerPromise = null;
      throw err;
    });
  }
  return cachedServerPromise;
}

export default async function handler(req: any, res: any) {
  try {
    const serverMod = await getServerModule();
    const app = serverMod?.default || serverMod?.app;
    if (!app) {
      throw new Error("Express app export not found in server module.");
    }

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const done = (fn: () => void) => {
        if (!settled) {
          settled = true;
          fn();
        }
      };

      res.once?.("finish", () => done(resolve));
      res.once?.("close", () => done(resolve));

      try {
        app(req, res, (err: any) => {
          if (err) return done(() => reject(err));
          done(resolve);
        });
      } catch (syncErr) {
        done(() => reject(syncErr));
      }
    });

    if (!res.headersSent) {
      const reqPath = String(req?.url || "/").split("?")[0];
      if (reqPath.startsWith("/api/") && reqPath !== "/api/index") {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "Not Found" }));
      } else {
        const fallbackHtml =
          typeof serverMod?.resolveIndexHtml === "function"
            ? await serverMod.resolveIndexHtml(req)
            : await readFallbackIndexHtml(req);
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(fallbackHtml);
      }
    }
  } catch (err: any) {
    console.error("[Vercel API Handler Fallback]:", err);
    if (res.headersSent) return;

    const reqPath = String(req?.url || "/").split("?")[0];
    if (reqPath.startsWith("/api/") && reqPath !== "/api/index") {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Internal Server Error", message: err?.message || "Unexpected error" }));
      return;
    }

    try {
      const html = await readFallbackIndexHtml(req);
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(html);
    } catch {
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(EMERGENCY_HTML_SHELL);
    }
  }
}
