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

const CANONICAL_SITEMAP_BASE_URL = "https://www.pagebee.in";

const SITEMAP_TOOL_PATHS = [
  "/tools/link-in-bio",
  "/tools/whatsapp-store",
  "/tools/digital-stamp-card",
  "/tools/voice-reviews",
  "/tools/affiliate-store",
  "/tools/membership-passes",
  "/tools/booking-rate-card",
];

const SITEMAP_LEGAL_PATHS = [
  "/privacy",
  "/terms",
  "/refund-policy",
  "/contact",
];

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getNormalizedRequestPath(req: any): string {
  const candidates = [
    req?.url,
    req?.originalUrl,
    req?.headers?.["x-vercel-original-url"],
    req?.headers?.["x-matched-path"],
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    const clean = String(raw).split("?")[0].split("#")[0].trim();
    if (clean === "/sitemap.xml" || clean === "/robots.txt") {
      return clean;
    }
  }
  return String(req?.url || "/").split("?")[0].split("#")[0].trim();
}

function readFirebaseProjectId(): string {
  const envId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    "";
  if (envId.trim()) return envId.trim();

  const candidates = [
    path.join(process.cwd(), "firebase-applet-config.json"),
    path.join(safeDirname, "..", "firebase-applet-config.json"),
    path.join(safeDirname, "firebase-applet-config.json"),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        if (parsed?.projectId && typeof parsed.projectId === "string") {
          return parsed.projectId.trim();
        }
      }
    } catch {}
  }
  return "";
}

function getFirestoreStringField(fields: any, key: string): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === "string" ? val.trim() : "";
}

function getFirestoreTimestampMs(fields: any, key: string): number {
  const f = fields?.[key];
  if (!f) return 0;
  if (typeof f.integerValue === "string" || typeof f.integerValue === "number") {
    const n = Number(f.integerValue);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }
  if (typeof f.doubleValue === "number" && Number.isFinite(f.doubleValue) && f.doubleValue > 0) {
    return f.doubleValue;
  }
  if (typeof f.timestampValue === "string") {
    const parsed = Date.parse(f.timestampValue);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  return 0;
}

async function fetchActivePublicBusinessEntries(todayIso: string): Promise<Array<{ slug: string; lastmod: string }>> {
  const projectId = readFirebaseProjectId();
  if (!projectId) return [];

  const entries: Array<{ slug: string; lastmod: string }> = [];
  const seen = new Set<string>();
  let pageToken = "";

  for (let page = 0; page < 4; page++) {
    const url = new URL(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/businesses`
    );
    url.searchParams.set("pageSize", "300");
    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }

    try {
      const resp = await fetch(url.toString(), {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(3000),
      });
      if (!resp.ok) break;
      const data: any = await resp.json();
      const docs: any[] = Array.isArray(data?.documents) ? data.documents : [];

      for (const d of docs) {
        const fields = d?.fields;
        if (!fields) continue;
        const status = (getFirestoreStringField(fields, "status") || "active").toLowerCase();
        if (status === "deleted" || status === "suspended" || status === "blocked") continue;
        const rawSlug = (getFirestoreStringField(fields, "slug") || getFirestoreStringField(fields, "username")).replace(/^@/, "").trim();
        if (!rawSlug) continue;
        const key = rawSlug.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        const ts =
          getFirestoreTimestampMs(fields, "updatedAt") ||
          getFirestoreTimestampMs(fields, "createdAt") ||
          (d?.updateTime ? Date.parse(String(d.updateTime)) : 0);
        const lastmod = Number.isFinite(ts) && ts > 0 ? new Date(ts).toISOString().split("T")[0] : todayIso;
        entries.push({ slug: rawSlug, lastmod });
      }

      if (!data?.nextPageToken) break;
      pageToken = String(data.nextPageToken);
    } catch {
      break;
    }
  }

  return entries;
}

function buildStaticSitemapXml(todayIso: string, bizEntries: Array<{ slug: string; lastmod: string }> = []): string {
  const urlEntries: string[] = [
    `  <url>\n    <loc>${escapeXml(`${CANONICAL_SITEMAP_BASE_URL}/`)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
  ];

  for (const toolPath of SITEMAP_TOOL_PATHS) {
    urlEntries.push(
      `  <url>\n    <loc>${escapeXml(`${CANONICAL_SITEMAP_BASE_URL}${toolPath}`)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`
    );
  }

  for (const legalPath of SITEMAP_LEGAL_PATHS) {
    urlEntries.push(
      `  <url>\n    <loc>${escapeXml(`${CANONICAL_SITEMAP_BASE_URL}${legalPath}`)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.4</priority>\n  </url>`
    );
  }

  for (const biz of bizEntries) {
    const loc = `${CANONICAL_SITEMAP_BASE_URL}/@${encodeURIComponent(biz.slug)}`;
    urlEntries.push(
      `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${biz.lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join("\n")}\n</urlset>`;
}

function sendSitemapXml(res: any, xml: string) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(xml);
}

function sendRobotsTxt(res: any) {
  const robotsTxt = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin",
    "Disallow: /master-admin",
    "Disallow: /dashboard",
    "Disallow: /onboarding",
    "Disallow: /settings",
    "",
    "User-agent: Googlebot",
    "Allow: /",
    "",
    "User-agent: Bingbot",
    "Allow: /",
    "",
    "User-agent: GPTBot",
    "Allow: /",
    "",
    "User-agent: OAI-SearchBot",
    "Allow: /",
    "",
    "User-agent: ClaudeBot",
    "Allow: /",
    "",
    "User-agent: PerplexityBot",
    "Allow: /",
    "",
    "User-agent: Google-Extended",
    "Allow: /",
    "",
    `Sitemap: ${CANONICAL_SITEMAP_BASE_URL}/sitemap.xml`,
    `# AI & Answer Engine context: ${CANONICAL_SITEMAP_BASE_URL}/llms.txt`,
    `# Full capability reference: ${CANONICAL_SITEMAP_BASE_URL}/llms-full.txt`,
  ].join("\n");

  res.statusCode = 200;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(robotsTxt);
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
  const reqPath = getNormalizedRequestPath(req);

  // Guaranteed XML sitemap response — never falls back to index.html
  if (reqPath === "/sitemap.xml") {
    const todayIso = new Date().toISOString().split("T")[0];
    try {
      const bizEntries = await fetchActivePublicBusinessEntries(todayIso);
      const xml = buildStaticSitemapXml(todayIso, bizEntries);
      return sendSitemapXml(res, xml);
    } catch (err) {
      console.error("[Vercel Sitemap Handler]:", err);
      return sendSitemapXml(res, buildStaticSitemapXml(todayIso));
    }
  }

  // Guaranteed plain-text robots.txt response — never falls back to index.html
  if (reqPath === "/robots.txt") {
    try {
      return sendRobotsTxt(res);
    } catch {
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end(`User-agent: *\nAllow: /\nSitemap: ${CANONICAL_SITEMAP_BASE_URL}/sitemap.xml`);
      return;
    }
  }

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
      if (reqPath === "/sitemap.xml") {
        const todayIso = new Date().toISOString().split("T")[0];
        sendSitemapXml(res, buildStaticSitemapXml(todayIso));
      } else if (reqPath === "/robots.txt") {
        sendRobotsTxt(res);
      } else if (reqPath.startsWith("/api/") && reqPath !== "/api/index") {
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

    if (reqPath === "/sitemap.xml") {
      const todayIso = new Date().toISOString().split("T")[0];
      sendSitemapXml(res, buildStaticSitemapXml(todayIso));
      return;
    }
    if (reqPath === "/robots.txt") {
      sendRobotsTxt(res);
      return;
    }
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
