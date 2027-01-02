import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import bodyParser from "body-parser";
import Razorpay from "razorpay";
import { GoogleGenAI } from "@google/genai";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, doc, getDoc, collection, query, where, getDocs, limit, updateDoc, setDoc, runTransaction } from "firebase/firestore";
import { initializeApp as initAdminApp, getApps as getAdminApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore as getAdminFirestore } from "firebase-admin/firestore";
import {
  SEO_TOOLS_CATALOG,
  extractToolSlugFromPath,
  getSeoToolBySlug,
  type SeoToolPageConfig,
} from "./src/data/seoToolsCatalog";

const safeDirname = (() => {
  try {
    if (typeof __dirname !== "undefined") return __dirname;
  } catch {}
  try {
    return path.dirname(fileURLToPath(import.meta.url));
  } catch {}
  return process.cwd();
})();

function loadAppletConfig(): Record<string, any> {
  const candidates = [
    path.join(process.cwd(), "firebase-applet-config.json"),
    path.join(safeDirname, "firebase-applet-config.json"),
    path.join(safeDirname, "..", "firebase-applet-config.json"),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf-8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return parsed;
        }
      }
    } catch (err) {
      console.warn(`[Firebase Config] Failed to parse ${filePath}:`, err);
    }
  }
  try {
    const req = createRequire(import.meta.url);
    const loaded = req("./firebase-applet-config.json");
    if (loaded && typeof loaded === "object") return loaded;
  } catch {}
  return {
    projectId: process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || "",
    apiKey: process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || "",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN || "",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET || "",
    appId: process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID || "",
  };
}

const appletConfig = loadAppletConfig();

// Prevent unhandled promise rejections and uncaught exceptions from terminating the server process
process.on("uncaughtException", (err) => {
  console.error("CRITICAL: Uncaught Exception in server process:", err);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("CRITICAL: Unhandled Rejection at:", promise, "reason:", reason);
});

// Suppress only the benign Firestore Node.js gRPC idle-stream disconnect notice (keep all real errors visible)
const isBenignFirestoreIdleDisconnect = (args: unknown[]): boolean => {
  const joined = args.map((a) => (typeof a === "string" ? a : (a as any)?.message || "")).join(" ");
  return (
    joined.includes("GrpcConnection RPC 'Listen' stream") &&
    joined.includes("CANCELLED: Disconnecting idle stream. Timed out waiting for new targets.")
  );
};
const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  if (isBenignFirestoreIdleDisconnect(args)) return;
  originalConsoleError(...args);
};
const originalConsoleWarn = console.warn.bind(console);
console.warn = (...args: unknown[]) => {
  if (isBenignFirestoreIdleDisconnect(args)) return;
  originalConsoleWarn(...args);
};

// Initialize Firebase Client for canonical server-side data verification (guarded)
let firebaseApp: any = null;
let serverDb: any = null;
try {
  if (appletConfig.apiKey && appletConfig.projectId) {
    firebaseApp = !getApps().length
      ? initializeApp({
          apiKey: appletConfig.apiKey,
          authDomain: appletConfig.authDomain,
          projectId: appletConfig.projectId,
          storageBucket: appletConfig.storageBucket,
          appId: appletConfig.appId,
        })
      : getApp();
    serverDb = getFirestore(firebaseApp, appletConfig.firestoreDatabaseId || "(default)");
  } else {
    console.warn("[Firebase Client] Missing projectId/apiKey; client fallback DB disabled.");
  }
} catch (err) {
  console.warn("[Firebase Client] Initialization failed (non-fatal):", err);
}

// Initialize Firebase Admin for token verification and authoritative operations (guarded)
let adminDb: ReturnType<typeof getAdminFirestore> | null = null;
let isFirebaseAdminReady = false;
try {
  if (!getAdminApps().length) {
    const rawSa = process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (rawSa && rawSa.trim()) {
      const parsedSa = JSON.parse(rawSa);
      if (!parsedSa || typeof parsedSa !== "object" || !parsedSa.client_email || !parsedSa.private_key) {
        throw new Error("Malformed FIREBASE_SERVICE_ACCOUNT JSON: missing client_email or private_key");
      }
      initAdminApp({
        credential: cert(parsedSa),
        projectId: parsedSa.project_id || appletConfig.projectId || undefined,
      });
    } else if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
      initAdminApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID || appletConfig.projectId,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
        }),
        projectId: process.env.FIREBASE_PROJECT_ID || appletConfig.projectId || undefined,
      });
    } else if (appletConfig.projectId) {
      initAdminApp({
        projectId: appletConfig.projectId,
      });
    } else {
      throw new Error("Missing Firebase projectId and service account credentials");
    }
  }
  adminDb = getAdminFirestore();
  isFirebaseAdminReady = true;
} catch (err) {
  console.warn("[Firebase Admin] Initialization skipped (missing or malformed credentials):", err);
  adminDb = null;
  isFirebaseAdminReady = false;
}

// Initialize Razorpay strictly from secure environment/database configuration (NO hardcoded secrets)
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || "";
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "";
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "";

const razorpay = (RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET) 
  ? new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET }) 
  : null;

async function readPublicDoc(collectionPath: string[], docId: string): Promise<any | null> {
  try {
    if (!adminDb) throw new Error("Firebase Admin Firestore unavailable");
    let ref: any = adminDb;
    for (let i = 0; i < collectionPath.length; i += 2) {
      ref = ref.collection(collectionPath[i]);
      if (collectionPath[i + 1]) {
        ref = ref.doc(collectionPath[i + 1]);
      }
    }
    const snap = await ref.doc(docId).get();
    return snap.exists ? snap.data() : null;
  } catch (adminErr: any) {
    try {
      if (!serverDb) return null;
      const [c0, ...rest] = collectionPath;
      const snap = await getDoc(doc(serverDb, c0, ...rest, docId));
      return snap.exists() ? snap.data() : null;
    } catch {
      return null;
    }
  }
}

async function readAdminSecretDoc(collectionName: string, docId: string): Promise<any | null> {
  if (!adminDb) return null;
  try {
    const snap = await adminDb.collection(collectionName).doc(docId).get();
    return snap.exists ? snap.data() : null;
  } catch {
    return null;
  }
}

async function resolvePlatformRazorpayConfig(): Promise<{
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  isEnabled: boolean;
  isTestMode: boolean;
  merchantName: string;
  merchantThemeColor: string;
  autoUpgradePlan: boolean;
  currency: string;
  source: "firestore" | "env" | "none";
}> {
  let publicCfg: any = null;
  let secretCfg: any = null;

  try {
    publicCfg = await readPublicDoc(["system_settings"], "payment_config");
    if (!publicCfg) {
      publicCfg = await readPublicDoc(["platform_settings"], "payment_config");
    }
  } catch {}

  try {
    secretCfg = await readAdminSecretDoc("system_settings", "payment_secrets");
    if (!secretCfg) {
      secretCfg = await readAdminSecretDoc("platform_settings", "payment_secrets");
    }
  } catch {}

  const firestoreKeyId = String(publicCfg?.keyId || "").trim();
  const firestoreKeySecret = String(secretCfg?.keySecret || publicCfg?.keySecret || "").trim();
  const firestoreWebhookSecret = String(secretCfg?.webhookSecret || publicCfg?.webhookSecret || "").trim();
  const isEnabled = publicCfg?.isEnabled !== false;

  if (firestoreKeyId && firestoreKeySecret) {
    return {
      keyId: firestoreKeyId,
      keySecret: firestoreKeySecret,
      webhookSecret: firestoreWebhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET || "",
      isEnabled,
      isTestMode: Boolean(publicCfg?.isTestMode || firestoreKeyId.startsWith("rzp_test_")),
      merchantName: String(publicCfg?.merchantName || "PageBee.in Business OS"),
      merchantThemeColor: String(publicCfg?.merchantThemeColor || "#14532D"),
      autoUpgradePlan: publicCfg?.autoUpgradePlan !== false,
      currency: String(publicCfg?.currency || "INR"),
      source: "firestore",
    };
  }

  const envKeyId = String(process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || "").trim();
  const envKeySecret = String(process.env.RAZORPAY_KEY_SECRET || "").trim();
  const envWebhookSecret = String(process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();

  if (envKeyId && envKeySecret) {
    return {
      keyId: firestoreKeyId || envKeyId,
      keySecret: envKeySecret,
      webhookSecret: firestoreWebhookSecret || envWebhookSecret,
      isEnabled,
      isTestMode: Boolean(publicCfg?.isTestMode ?? (firestoreKeyId || envKeyId).startsWith("rzp_test_")),
      merchantName: String(publicCfg?.merchantName || "PageBee.in Business OS"),
      merchantThemeColor: String(publicCfg?.merchantThemeColor || "#14532D"),
      autoUpgradePlan: publicCfg?.autoUpgradePlan !== false,
      currency: String(publicCfg?.currency || "INR"),
      source: "env",
    };
  }

  return {
    keyId: firestoreKeyId || envKeyId,
    keySecret: "",
    webhookSecret: firestoreWebhookSecret || envWebhookSecret,
    isEnabled,
    isTestMode: Boolean(publicCfg?.isTestMode),
    merchantName: String(publicCfg?.merchantName || "PageBee.in Business OS"),
    merchantThemeColor: String(publicCfg?.merchantThemeColor || "#14532D"),
    autoUpgradePlan: publicCfg?.autoUpgradePlan !== false,
    currency: String(publicCfg?.currency || "INR"),
    source: "none",
  };
}

interface ResolvedRazorpayCreds {
  keyId: string;
  keySecret: string;
  client: any;
  source: "custom" | "route" | "platform";
  linkedAccountId?: string;
  businessData?: any;
}

const RAZORPAY_STANDARD_FEE_RATE = 0.0236; // ~2% gateway fee + 18% GST = 2.36% (0% PageBee commission)

function buildZeroCommissionRouteTransfer(
  grossAmountPaise: number,
  currency: string,
  linkedAccountId?: string
): Array<{ account: string; amount: number; currency: string; on_hold: boolean }> | undefined {
  if (!linkedAccountId || !linkedAccountId.startsWith("acc_")) return undefined;
  if (String(currency || "INR").toUpperCase() !== "INR") return undefined;
  if (!Number.isFinite(grossAmountPaise) || grossAmountPaise <= 100) return undefined;

  const gatewayFeePaise = Math.round(grossAmountPaise * RAZORPAY_STANDARD_FEE_RATE);
  const netSettlementAmount = Math.max(100, grossAmountPaise - gatewayFeePaise);
  if (netSettlementAmount > grossAmountPaise) return undefined;

  return [
    {
      account: linkedAccountId,
      amount: netSettlementAmount,
      currency: "INR",
      on_hold: false,
    },
  ];
}

function buildUpiPayFallback(bData: any, amountInr: number, note = "PageBeeOrder"): {
  fallback: "upi";
  upiId: string;
  upiUrl: string;
} | null {
  const upiId = String(bData?.upiId || "").trim();
  if (!upiId) return null;
  const pn = encodeURIComponent(String(bData?.name || "PageBee Merchant").slice(0, 60));
  const am = Number(amountInr) > 0 ? Number(amountInr).toFixed(2) : "";
  const tn = encodeURIComponent(String(note || "Payment").slice(0, 60));
  const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${pn}${am ? `&am=${am}` : ""}&cu=INR&tn=${tn}`;
  return { fallback: "upi", upiId, upiUrl };
}

async function resolveRazorpayCredentials(businessId?: string): Promise<ResolvedRazorpayCreds | null> {
  let bData: any = null;
  let linkedAccountId: string | undefined;

  // Priority 1: Business-level custom payment gateway (own rzp_live_/rzp_test_ keys)
  if (businessId) {
    try {
      bData = await readPublicDoc(["businesses"], businessId);
      if (bData) {
        const customKeyId = bData.paymentConfig?.razorpayKeyId || bData.paymentSettings?.razorpayKeyId || bData.razorpayKeyId;
        const customKeySecret = bData.paymentConfig?.razorpayKeySecret || bData.paymentSettings?.razorpayKeySecret || bData.razorpayKeySecret;
        if (customKeyId && customKeySecret) {
          const kId = String(customKeyId).trim();
          const kSec = String(customKeySecret).trim();
          return {
            keyId: kId,
            keySecret: kSec,
            client: new Razorpay({ key_id: kId, key_secret: kSec }),
            source: "custom",
            businessData: bData,
          };
        }

        const candidateAccId = String(
          bData.razorpayLinkedAccountId ||
            bData.routeAccountId ||
            bData.routeBankSettlement?.routeAccountId ||
            ""
        ).trim();
        if (
          candidateAccId.startsWith("acc_") &&
          bData.routeBankSettlement?.routeStatus !== "disconnected"
        ) {
          linkedAccountId = candidateAccId;
        }
      }
    } catch {
      // Non-blocking fallback to platform settings
    }
  }

  // Priority 2 (Route Linked Account) / Platform default credentials
  try {
    const plat = await resolvePlatformRazorpayConfig();
    if (plat.isEnabled && plat.keyId && plat.keySecret) {
      return {
        keyId: plat.keyId,
        keySecret: plat.keySecret,
        client: new Razorpay({ key_id: plat.keyId, key_secret: plat.keySecret }),
        source: linkedAccountId ? "route" : "platform",
        linkedAccountId,
        businessData: bData,
      };
    }
  } catch {}

  // Priority 3: Default env-backed instance
  if (razorpay && RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET) {
    return {
      keyId: RAZORPAY_KEY_ID,
      keySecret: RAZORPAY_KEY_SECRET,
      client: razorpay,
      source: linkedAccountId ? "route" : "platform",
      linkedAccountId,
      businessData: bData,
    };
  }

  return null;
}

// Cloudinary configuration loaded strictly from server environment variables (NO hardcoded credentials)
const CLOUDINARY_CLOUD_NAME = String(process.env.CLOUDINARY_CLOUD_NAME || "").trim();
const CLOUDINARY_API_KEY = String(process.env.CLOUDINARY_API_KEY || "").trim();
const CLOUDINARY_API_SECRET = String(process.env.CLOUDINARY_API_SECRET || "").trim();
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.warn("[Cloudinary] Missing CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET in environment. Signed uploads will require env configuration.");
}

// Helper for constant-time comparison to prevent timing attacks on signatures
function timingSafeCompare(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// In-Memory Rate Limiter Factory
interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
}

const createRateLimiter = (options: RateLimitOptions) => {
  const requests = new Map<string, { count: number; resetTime: number }>();
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, data] of requests.entries()) {
      if (now > data.resetTime) {
        requests.delete(key);
      }
    }
  }, options.windowMs);
  if (typeof (cleanupTimer as any).unref === "function") {
    (cleanupTimer as any).unref();
  }

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const record = requests.get(key);

    if (!record || now > record.resetTime) {
      requests.set(key, { count: 1, resetTime: now + options.windowMs });
      return next();
    }

    if (record.count >= options.maxRequests) {
      res.setHeader("Retry-After", Math.ceil((record.resetTime - now) / 1000));
      return res.status(429).json({
        error: options.message || "Too many requests. Please try again later.",
      });
    }

    record.count += 1;
    next();
  };
};

const aiLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 20, message: "AI rate limit exceeded. Please wait a minute." });
const paymentLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 30, message: "Payment rate limit exceeded." });
const downloadLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 40, message: "Download rate limit exceeded." });
const uploadSignLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 30, message: "Upload signing rate limit exceeded." });

// Middleware to verify Firebase ID Token (strict fail-closed in all runtimes)
const verifyAuth = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: Missing authentication token" });
  }

  const idToken = authHeader.split("Bearer ")[1];
  try {
    const decodedToken = await getAuth().verifyIdToken(idToken);
    (req as any).user = decodedToken;
    next();
  } catch (error: any) {
    console.warn("[verifyAuth] Token verification failed:", error?.message);
    return res.status(401).json({ error: "Unauthorized: Invalid or expired token" });
  }
};

const AUTHORIZED_PLATFORM_ADMIN_EMAILS = new Set([
  "maninaredla218@gmail.com",
  "nani@storelly.in",
  "nani@pagebee.in",
  "localride369@gmail.com",
  "admin@storelly.com",
  "superadmin@storelly.com",
  "admin@pagebee.in",
  "superadmin@pagebee.in",
]);

async function isDecodedAdminUser(decodedToken: any): Promise<boolean> {
  if (!decodedToken) return false;
  if (decodedToken.admin === true || decodedToken.masterAdmin === true) {
    return true;
  }
  const email = typeof decodedToken.email === "string" ? decodedToken.email.trim().toLowerCase() : "";
  const isEmailVerified = decodedToken.email_verified === true;
  const uid = decodedToken.uid;

  if (email && isEmailVerified && AUTHORIZED_PLATFORM_ADMIN_EMAILS.has(email)) {
    return true;
  }

  if (uid) {
    const adminData = await readPublicDoc(["admins"], uid);
    if (adminData && adminData.isActive !== false) {
      return true;
    }
  }
  if (email && isEmailVerified) {
    const emailData = await readPublicDoc(["admins"], email);
    if (emailData && emailData.isActive !== false) {
      return true;
    }
  }
  return false;
}

async function isVerifiedBusinessOwnerOrAdmin(bizData: any, decodedToken: any): Promise<boolean> {
  if (!decodedToken) return false;
  if (await isDecodedAdminUser(decodedToken)) return true;
  if (!bizData) return false;
  const uid = decodedToken.uid;
  const emailLower = typeof decodedToken.email === "string" ? decodedToken.email.trim().toLowerCase() : "";
  const isEmailVerified = decodedToken.email_verified === true;
  if (uid && bizData.ownerId === uid) return true;
  if (emailLower && isEmailVerified) {
    if (typeof bizData.ownerId === "string" && bizData.ownerId.trim().toLowerCase() === emailLower) return true;
    if (typeof bizData.ownerEmail === "string" && bizData.ownerEmail.trim().toLowerCase() === emailLower) return true;
    if (typeof bizData.email === "string" && bizData.email.trim().toLowerCase() === emailLower) return true;
  }
  return false;
}

// Middleware to verify Master Admin authorization
const verifyAdminAuth = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: Missing token" });
  }

  const idToken = authHeader.split("Bearer ")[1];
  try {
    const decodedToken = await getAuth().verifyIdToken(idToken);
    (req as any).user = decodedToken;

    if (await isDecodedAdminUser(decodedToken)) {
      return next();
    }

    return res.status(403).json({ error: "Forbidden: Master Admin privileges required." });
  } catch (error) {
    console.error("Error verifying Admin token:", error);
    res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
};

const TOKEN_SIGNING_SECRET = (() => {
  const configured = String(process.env.JWT_SECRET || process.env.TOKEN_SIGNING_SECRET || "").trim();
  if (configured) return configured;
  if (CLOUDINARY_API_SECRET) return CLOUDINARY_API_SECRET;
  console.warn("[Security] JWT_SECRET not set; using ephemeral per-process signing key.");
  return crypto.randomBytes(32).toString("hex");
})();

// Helper to resolve canonical product from Firestore database
async function resolveCanonicalProduct(businessId?: string, itemId?: string) {
  if (!itemId) return null;

  if (businessId) {
    const direct = await readPublicDoc(["businesses", businessId, "catalog"], itemId);
    if (direct) return direct;
    const alt = await readPublicDoc(["businesses", businessId, "catalogue"], itemId);
    if (alt) return alt;
    const digital = await readPublicDoc(["businesses", businessId, "digital_products"], itemId);
    if (digital) return digital;
  }

  const top = await readPublicDoc(["catalog"], itemId);
  if (top) return top;

  if (!businessId) {
    try {
      let bDocs: any[] = [];
      try {
        const bSnap = await adminDb.collection("businesses").limit(20).get();
        bDocs = bSnap.docs;
      } catch {
        const bSnap = await getDocs(query(collection(serverDb, "businesses"), limit(20)));
        bDocs = bSnap.docs;
      }
      for (const bDoc of bDocs) {
        const found = await readPublicDoc(["businesses", bDoc.id, "catalog"], itemId);
        if (found) return found;
      }
    } catch {}
  }

  return null;
}

// Helper to resolve canonical order from Firestore database via Admin SDK
async function resolveCanonicalOrder(businessId?: string, orderId?: string) {
  if (!orderId) return null;

  if (businessId) {
    try {
      const snap = await adminDb.collection("businesses").doc(businessId).collection("orders").doc(orderId).get();
      if (snap.exists) return snap.data();
    } catch {}
  }

  try {
    const snap = await adminDb.collection("orders").doc(orderId).get();
    if (snap.exists) return snap.data();
  } catch {}

  return null;
}

// Helper to resolve canonical event from Firestore database
async function resolveCanonicalEvent(businessId?: string, eventId?: string) {
  if (!eventId) return null;

  if (businessId) {
    const direct = await readPublicDoc(["businesses", businessId, "events"], eventId);
    if (direct) return direct;
  }

  const top = await readPublicDoc(["events"], eventId);
  if (top) return top;

  try {
    let bDocs: any[] = [];
    try {
      const bSnap = await adminDb.collection("businesses").limit(25).get();
      bDocs = bSnap.docs;
    } catch {
      const bSnap = await getDocs(query(collection(serverDb, "businesses"), limit(25)));
      bDocs = bSnap.docs;
    }
    for (const bDoc of bDocs) {
      if (businessId && bDoc.id === businessId) continue;
      const found = await readPublicDoc(["businesses", bDoc.id, "events"], eventId);
      if (found) return found;
    }
  } catch {}

  return null;
}

// Helper to generate a 10-minute signed token for a download
function generateDownloadToken(payload: {
  itemId: string;
  orderId: string;
  fileUrl: string;
  fileName?: string;
  expiresAt: number;
}): string {
  const data = JSON.stringify(payload);
  const base64Data = Buffer.from(data).toString("base64url");
  const signature = crypto
    .createHmac("sha256", TOKEN_SIGNING_SECRET)
    .update(base64Data)
    .digest("base64url");
  return `${base64Data}.${signature}`;
}

// Helper to verify download token
function verifyDownloadToken(token: string): {
  valid: boolean;
  expired: boolean;
  payload?: {
    itemId: string;
    orderId: string;
    fileUrl: string;
    fileName?: string;
    expiresAt: number;
  };
} {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return { valid: false, expired: false };
    const [base64Data, signature] = parts;
    const expectedSignature = crypto
      .createHmac("sha256", TOKEN_SIGNING_SECRET)
      .update(base64Data)
      .digest("base64url");
    if (!timingSafeCompare(signature, expectedSignature))
      return { valid: false, expired: false };

    const payloadString = Buffer.from(base64Data, "base64url").toString(
      "utf8",
    );
    const payload = JSON.parse(payloadString);
    if (Date.now() > payload.expiresAt) return { valid: true, expired: true };

    return { valid: true, expired: false, payload };
  } catch (err) {
    return { valid: false, expired: false };
  }
}

export const app = express();
function resolveCliArg(flag: string): string | undefined {
  const eqPrefix = `--${flag}=`;
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === `--${flag}` && process.argv[i + 1]) {
      return process.argv[i + 1];
    }
    if (arg.startsWith(eqPrefix)) {
      return arg.slice(eqPrefix.length);
    }
  }
  return undefined;
}

const cliPort = resolveCliArg("port");
const cliHost = resolveCliArg("host") || "0.0.0.0";
const PORT =
  cliPort ||
  (process.env.NGINX_PORT || process.env.NODE_ENV !== "production"
    ? process.env.DEFAULT_APP_PORT || "3000"
    : process.env.PORT || process.env.DEFAULT_APP_PORT || "3000");

// Skip JSON/urlencoded parsing for Razorpay webhook so raw HMAC body stays intact
const jsonParser = express.json({ limit: "50mb" });
const urlencodedParser = express.urlencoded({ limit: "50mb", extended: true });
app.use((req, res, next) => {
  if (req.originalUrl && req.originalUrl.startsWith("/api/webhooks/razorpay")) {
    return next();
  }
  return jsonParser(req, res, next);
});
app.use((req, res, next) => {
  if (req.originalUrl && req.originalUrl.startsWith("/api/webhooks/razorpay")) {
    return next();
  }
  return urlencodedParser(req, res, next);
});

// --- API ROUTES ---

// Helper to update quote payment status in Firestore (Idempotent)
async function createServerNotification(businessId: string, data: {
  type: string;
  title: string;
  message: string;
  link?: string;
  entityType?: string;
  entityId?: string;
  idempotencyKey?: string;
  metadata?: any;
}) {
  try {
    if (!businessId) return;
    const biz = await readPublicDoc(["businesses"], businessId);
    if (!biz) return;
    const isCreator = biz.profileType === 'creator' || biz.storeType === 'creator' || biz.type === 'digital_creator';
    const profileType: 'creator' | 'vendor' = isCreator ? 'creator' : 'vendor';
    const ownerId = biz.ownerId;
    const modules = biz.modules || {};

    // Module-aware gating: strictly prevent creating notifications for disabled modules
    if (data.type === 'order' || data.type === 'digital_product') {
      if (isCreator && !modules.digital_products && !modules.digitalProducts && !modules.cart_ordering) {
        return;
      }
      if (!isCreator && !modules.products && !modules.menu && !modules.cart_ordering && !modules.table_delivery && !modules.digital_products) {
        return;
      }
    } else if (data.type === 'booking' || data.type === 'consultation') {
      if (!modules.booking_appointments && !modules.stay_booking && !modules.rental_booking) {
        return;
      }
    } else if (data.type === 'quote') {
      if (!modules.custom_quotes) return;
    } else if (data.type === 'event') {
      if (!modules.events_tickets && !modules.events_ticketing) return;
    } else if (data.type === 'review') {
      if (!modules.reviews) return;
    }

    const rawNotifId = data.idempotencyKey || `notif_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const notifDocId = String(rawNotifId).replace(/[^a-zA-Z0-9_\-:.]/g, "_").slice(0, 150);
    const docRef = adminDb.collection("businesses").doc(businessId).collection("notifications").doc(notifDocId);

    const allowedTypes = new Set([
      "order",
      "booking",
      "consultation",
      "quote",
      "event",
      "review",
      "digital_product",
      "payment",
      "lead",
      "pass",
      "system",
    ]);
    const normalizedType = allowedTypes.has(String(data.type || "").toLowerCase())
      ? String(data.type).toLowerCase()
      : "system";

    const payload: Record<string, any> = {
      id: notifDocId,
      businessId,
      ownerId: ownerId || null,
      profileType,
      type: normalizedType,
      title: String(data.title || "New Activity").slice(0, 150),
      message: String(data.message || "").slice(0, 500),
      read: false,
      createdAt: Date.now(),
    };
    if (data.link) payload.link = String(data.link).slice(0, 200);
    if (data.entityType) payload.entityType = String(data.entityType).slice(0, 50);
    if (data.entityId) payload.entityId = String(data.entityId).slice(0, 100);
    if (data.idempotencyKey) payload.idempotencyKey = String(data.idempotencyKey).slice(0, 150);
    if (data.metadata && typeof data.metadata === "object") payload.metadata = data.metadata;

    try {
      await docRef.set(payload, { merge: false });
      console.log(`[SERVER NOTIFICATION] Created ${normalizedType} notification ${notifDocId} for business ${businessId}`);
    } catch (writeErr: any) {
      if (data.idempotencyKey && (writeErr?.code === 6 || writeErr?.code === "already-exists")) {
        return;
      }
      throw writeErr;
    }
  } catch (err) {
    console.error("[SERVER NOTIFICATION] Failed:", err);
  }
}

// Secure Customer / Public Notification Endpoint with Rate Limiting & Input Sanitization
const notificationLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  message: "Too many notifications submitted. Please slow down.",
});

app.post("/api/notifications/create", notificationLimiter, async (req, res) => {
  try {
    const { businessId, type, title, message, link, entityType, entityId, idempotencyKey, metadata } = req.body;
    if (!businessId || !type || !title || typeof title !== "string") {
      return res.status(400).json({ error: "Missing required notification fields." });
    }

    // Strict validation: Reject unauthenticated client attempts to spoof financial notifications
    const safeType = String(type).slice(0, 30).toLowerCase();
    const FORBIDDEN_PUBLIC_TYPES = new Set(["payment", "refund", "subscription", "payout"]);
    if (FORBIDDEN_PUBLIC_TYPES.has(safeType)) {
      return res.status(403).json({ error: "Unauthorized notification event type. Payment and refund notifications are server-authoritative only." });
    }

    // Ensure target business exists before creating notification
    const targetBiz = await readPublicDoc(["businesses"], String(businessId));
    if (!targetBiz) {
      return res.status(404).json({ error: "Target business not found." });
    }

    // Verify publicly readable entities exist (private subcollections like orders/bookings are owner-only on read)
    if (safeType === "review" && entityId) {
      const entityData = await readPublicDoc(["businesses", businessId, "reviews"], String(entityId));
      if (!entityData) {
        console.warn(`[API NOTIFICATION] Discarding spoofed notification for non-existent review: ${entityId}`);
        return res.status(404).json({ error: "Associated review entity not found in business records." });
      }
    }

    await createServerNotification(businessId, {
      type: safeType,
      title: String(title).slice(0, 150),
      message: String(message || "").slice(0, 500),
      link: link ? String(link).slice(0, 200) : undefined,
      entityType: entityType ? String(entityType).slice(0, 50) : undefined,
      entityId: entityId ? String(entityId).slice(0, 100) : undefined,
      idempotencyKey: idempotencyKey ? String(idempotencyKey).slice(0, 150) : undefined,
      metadata: metadata || {},
    });

    return res.json({ success: true });
  } catch (err: any) {
    console.error("[API NOTIFICATION] Error:", err);
    return res.status(500).json({ error: err.message || "Failed to create notification" });
  }
});

// Rate-limited server-side public customer upsert (replaces direct unauthenticated Firestore writes)
const customerUpsertLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 25,
  message: "Too many customer requests. Please wait a minute.",
});

app.post("/api/customers/upsert-public", customerUpsertLimiter, async (req, res) => {
  try {
    if (!adminDb) {
      return res.status(503).json({ success: false, error: "Database service unavailable." });
    }
    const {
      businessId,
      name,
      phone,
      whatsapp,
      email,
      address,
      orderDelta,
      bookingDelta,
      spentDelta,
      sourceModule,
      sourceModules,
    } = req.body || {};

    if (!businessId || typeof businessId !== "string" || businessId.length > 120) {
      return res.status(400).json({ success: false, error: "Invalid businessId." });
    }
    const cleanPhone = String(phone || "").replace(/\D/g, "").replace(/^91(\d{10})$/, "$1");
    if (!cleanPhone || cleanPhone.length < 10 || cleanPhone.length > 15) {
      return res.status(400).json({ success: false, error: "Invalid phone number." });
    }

    const bizSnap = await adminDb.collection("businesses").doc(businessId).get();
    if (!bizSnap.exists) {
      return res.status(404).json({ success: false, error: "Business not found." });
    }

    const safeOrderDelta = Math.max(0, Math.min(5, Math.floor(Number(orderDelta) || 0)));
    const safeBookingDelta = Math.max(0, Math.min(5, Math.floor(Number(bookingDelta) || 0)));
    const safeSpentDelta = Math.max(0, Math.min(500000, Number(spentDelta) || 0));

    const custId = "cust_" + cleanPhone;
    const custRef = adminDb.collection("businesses").doc(businessId).collection("customers").doc(custId);
    const now = Date.now();

    await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(custRef);
      const safeName = typeof name === "string" ? name.trim().slice(0, 120) : "";
      const safeEmail = typeof email === "string" ? email.trim().slice(0, 150) : "";
      const safeAddress = typeof address === "string" ? address.trim().slice(0, 400) : "";
      const safeWhatsapp = typeof whatsapp === "string" ? whatsapp.trim().slice(0, 25) : cleanPhone;

      if (snap.exists) {
        const existing = snap.data() || {};
        const modules = new Set<string>(
          Array.isArray(existing.sourceModules) ? existing.sourceModules.map((m: any) => String(m).slice(0, 40)) : []
        );
        if (Array.isArray(sourceModules)) {
          sourceModules.slice(0, 10).forEach((m: any) => {
            if (typeof m === "string" && m.trim()) modules.add(m.trim().slice(0, 40));
          });
        }
        if (typeof sourceModule === "string" && sourceModule.trim()) {
          modules.add(sourceModule.trim().slice(0, 40));
        }
        tx.update(custRef, {
          name: safeName || existing.name || "Customer",
          whatsapp: safeWhatsapp || existing.whatsapp || cleanPhone,
          ...(safeEmail ? { email: safeEmail } : {}),
          ...(safeAddress ? { address: safeAddress } : {}),
          totalOrders: (Number(existing.totalOrders) || 0) + safeOrderDelta,
          totalBookings: (Number(existing.totalBookings) || 0) + safeBookingDelta,
          totalSpent: (Number(existing.totalSpent) || 0) + safeSpentDelta,
          sourceModules: Array.from(modules).slice(0, 20),
          lastInteractionAt: now,
          updatedAt: now,
        });
      } else {
        const modules = new Set<string>();
        if (Array.isArray(sourceModules)) {
          sourceModules.slice(0, 10).forEach((m: any) => {
            if (typeof m === "string" && m.trim()) modules.add(m.trim().slice(0, 40));
          });
        }
        if (typeof sourceModule === "string" && sourceModule.trim()) {
          modules.add(sourceModule.trim().slice(0, 40));
        }
        tx.set(custRef, {
          id: custId,
          businessId,
          name: safeName || "Customer",
          phone: cleanPhone,
          whatsapp: safeWhatsapp,
          ...(safeEmail ? { email: safeEmail } : {}),
          ...(safeAddress ? { address: safeAddress } : {}),
          totalOrders: safeOrderDelta,
          totalBookings: safeBookingDelta,
          totalSpent: safeSpentDelta,
          sourceModules: Array.from(modules).slice(0, 20),
          createdAt: now,
          lastInteractionAt: now,
          updatedAt: now,
        });
      }
    });

    return res.json({ success: true });
  } catch (err: any) {
    console.error("[Customer Upsert Public] Error:", err?.message || err);
    return res.status(500).json({ success: false, error: "Failed to record customer." });
  }
});

async function updateQuotePayment(businessId: string, requestId: string, paymentId: string, signature?: string) {
  try {
    const quoteRef = adminDb.collection("businesses").doc(businessId).collection("quote_requests").doc(requestId);
    const snap = await quoteRef.get();
    if (!snap.exists) {
      console.error(`[PAYMENT] Quote ${requestId} not found for update.`);
      return false;
    }

    const data = snap.data() as any;
    if (data.paymentStatus === "paid") return true;

    const updates: any = {
      status: "accepted",
      paymentStatus: "paid",
      razorpayPaymentId: paymentId,
      paidAt: Date.now(),
      updatedAt: Date.now(),
    };
    if (signature) updates.razorpaySignature = signature;

    await quoteRef.update(updates);
    console.log(`[PAYMENT] Quote ${requestId} marked as PAID via ${paymentId}`);

    await createServerNotification(businessId, {
      type: "payment",
      title: "Quote Payment Verified",
      message: `Payment received for quote #${data.requestNumber}.`,
      link: "/dashboard/quotes",
      entityType: "quote",
      entityId: requestId,
      idempotencyKey: `quote_pay_${requestId}_${paymentId}`,
      metadata: { requestId, paymentId }
    });

    return true;
  } catch (err) {
    console.error(`[PAYMENT] Failed to update quote ${requestId}:`, err);
    return false;
  }
}

// Helper to update event ticket payment status and create ticket (Atomic via Admin SDK)
async function updateEventTicketPayment(businessId: string, eventId: string, buyerDetails: any): Promise<{ success: boolean; ticket?: any; alreadyExists?: boolean; error?: string }> {
  try {
    const eventRef = adminDb.collection("businesses").doc(businessId).collection("events").doc(eventId);
    const ticketsCol = adminDb.collection("businesses").doc(businessId).collection("tickets");
    const holdRef = buyerDetails.holdId
      ? eventRef.collection("seat_holds").doc(String(buyerDetails.holdId))
      : null;

    // We use an Admin transaction to ensure capacity is authoritative and atomic
    const result = await adminDb.runTransaction(async (transaction) => {
      // Check idempotency FIRST before capacity check so retries on last seat succeed
      if (buyerDetails.paymentId) {
        const ticketsSnap = await transaction.get(
          ticketsCol.where("paymentId", "==", buyerDetails.paymentId).limit(1)
        );
        if (!ticketsSnap.empty) {
          return { success: true, alreadyExists: true, ticket: ticketsSnap.docs[0].data() };
        }
      }

      const eventSnap = await transaction.get(eventRef);
      if (!eventSnap.exists) throw new Error("Event not found");

      const event = eventSnap.data() as any;
      const currentSold = Number(event.ticketsSold) || 0;
      const capacity = Number(event.capacity) || 0;
      const seatsRemaining = event.seatsRemaining !== undefined ? Number(event.seatsRemaining) : capacity - currentSold;

      if (capacity > 0 && (seatsRemaining <= 0 || currentSold >= capacity)) {
        throw new Error("Sold Out");
      }

      const selectedDate = buyerDetails.eventDate || event.eventDate;
      const selectedTime = buyerDetails.eventTime || event.eventTime;
      const selectedSlotId = buyerDetails.slotId;

      const updatedScheduleDates = event.scheduleDates ? [...event.scheduleDates] : undefined;
      if (updatedScheduleDates && selectedDate) {
        const dateIdx = updatedScheduleDates.findIndex((d: any) => d.date === selectedDate);
        if (dateIdx !== -1 && updatedScheduleDates[dateIdx].slots) {
          const slots = [...updatedScheduleDates[dateIdx].slots];
          const slotIdx = slots.findIndex((s: any) => s.id === selectedSlotId || s.startTime === selectedTime || `${s.startTime} - ${s.endTime}` === selectedTime);
          if (slotIdx !== -1) {
            const slot = { ...slots[slotIdx] };
            const slotCap = Number(slot.capacity) || capacity || 1;
            const slotSold = Number(slot.ticketsSold) || 0;
            const slotRemaining = slot.seatsRemaining !== undefined ? Number(slot.seatsRemaining) : slotCap - slotSold;
            if (slotRemaining <= 0 || slotSold >= slotCap) {
              throw new Error("Selected time slot is sold out");
            }
            slot.ticketsSold = slotSold + 1;
            slot.seatsRemaining = Math.max(0, slotRemaining - 1);
            slots[slotIdx] = slot;
            updatedScheduleDates[dateIdx] = { ...updatedScheduleDates[dateIdx], slots };
          }
        }
      }

      const nextSold = currentSold + 1;
      const nextSeats = Math.max(0, seatsRemaining - 1);
      const nextStatus = capacity > 0 && nextSeats <= 0 ? "sold_out" : (event.status || "upcoming");

      // 1. Update event
      const eventUpdate: any = {
        ticketsSold: nextSold,
        seatsRemaining: nextSeats,
        status: nextStatus,
        updatedAt: Date.now()
      };
      if (updatedScheduleDates) {
        eventUpdate.scheduleDates = updatedScheduleDates;
      }

      transaction.update(eventRef, eventUpdate);

      // Mark optional seat hold as consumed
      if (holdRef) {
        const holdSnap = await transaction.get(holdRef);
        if (holdSnap.exists) {
          transaction.update(holdRef, { status: "consumed", updatedAt: Date.now() });
        }
      }

      // 2. Create ticket
      const ticketRef = ticketsCol.doc();
      const ticketCode = `TKT-${ticketRef.id.slice(-8).toUpperCase()}`;
      const newTicket: Record<string, any> = {
        id: ticketRef.id,
        ticketId: ticketCode,
        eventId,
        eventTitle: event.title || "Event",
        businessId,
        customerName: buyerDetails.customerName || "Guest",
        customerPhone: buyerDetails.customerPhone || "",
        customerEmail: buyerDetails.customerEmail || "",
        format: event.format || "online",
        eventDate: selectedDate || "",
        eventTime: selectedTime || "",
        slotId: selectedSlotId || "",
        timezone: buyerDetails.timezone || event.timezone || "Asia/Kolkata",
        price: Number(event.price) || 0,
        paymentStatus: buyerDetails.paymentStatus || "paid",
        paymentId: buyerDetails.paymentId || `PAY-${Date.now()}`,
        razorpayOrderId: buyerDetails.razorpayOrderId || "",
        checkedIn: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      if (buyerDetails.seatNumber) newTicket.seatNumber = String(buyerDetails.seatNumber);
      if (buyerDetails.notes) newTicket.notes = String(buyerDetails.notes);
      if (event.meetingUrl) newTicket.meetingUrl = event.meetingUrl;
      if (event.venueAddress) newTicket.venueAddress = event.venueAddress;
      if (event.venueCity) newTicket.venueCity = event.venueCity;

      transaction.set(ticketRef, newTicket);

      return { success: true, ticket: newTicket };
    });

    if (result.success && !result.alreadyExists && result.ticket) {
      console.log(`[PAYMENT] Event ticket created for ${eventId} via ${buyerDetails.paymentId}`);
      await createServerNotification(businessId, {
        type: "event",
        title: "New Event Ticket Sold",
        message: `${buyerDetails.customerName} booked a ticket for "${result.ticket.eventTitle}" on ${result.ticket.eventDate} (${result.ticket.eventTime}).`,
        link: "/dashboard/events",
        entityType: "event",
        entityId: eventId,
        idempotencyKey: `ticket_pay_${result.ticket.id}_${buyerDetails.paymentId}`,
        metadata: { eventId, ticketId: result.ticket.id }
      });
    }

    return result;
  } catch (err: any) {
    console.error(`[PAYMENT] Failed to create event ticket for ${eventId}:`, err.message);
    return { success: false, error: err?.message || "Failed to allocate event ticket" };
  }
}

// Helper to update booking payment status in Firestore (Idempotent via Admin SDK)
async function updateBookingPayment(businessId: string, bookingId: string, paymentId: string) {
  try {
    const bookingRef = adminDb.collection("businesses").doc(businessId).collection("bookings").doc(bookingId);
    const snap = await bookingRef.get();
    if (!snap.exists) {
      console.error(`[PAYMENT] Booking ${bookingId} not found.`);
      return false;
    }
    const bData = snap.data() as any;
    if (bData.paymentStatus === "paid") return true;

    await bookingRef.update({
      paymentStatus: "paid",
      status: "confirmed",
      razorpayPaymentId: paymentId,
      paidAt: Date.now(),
      updatedAt: Date.now(),
    });

    await createServerNotification(businessId, {
      type: "consultation",
      title: "Consultation Payment Received",
      message: `Payment received for booking #${bData.bookingNumber || bookingId} (${bData.itemName || "1:1 Session"}).`,
      link: "/dashboard/bookings",
      entityType: "booking",
      entityId: bookingId,
      idempotencyKey: `booking_pay_${bookingId}_${paymentId}`,
      metadata: { bookingId, paymentId }
    });
    return true;
  } catch (err) {
    console.error(`[PAYMENT] Failed to update booking ${bookingId}:`, err);
    return false;
  }
}

// Helper to handle authoritative refunds across all modules (Event seats, digital, quotes, orders) via Admin SDK
async function handleAuthoritativeRefund(businessId: string, details: {
  type?: string;
  notes?: any;
  paymentId?: string;
  rzpOrderId?: string;
  refundAmount?: number;
}) {
  try {
    const { type, notes, paymentId, rzpOrderId } = details;
    console.log(`[REFUND] Authoritative refund processing for business: ${businessId}, payment: ${paymentId}`);

    if (type === "event_ticket" || notes?.eventId) {
      const ticketsRef = adminDb.collection("businesses").doc(businessId).collection("tickets");
      let ticketSnap: any = paymentId
        ? await ticketsRef.where("paymentId", "==", paymentId).limit(1).get()
        : { empty: true, docs: [] as any[] };

      if (ticketSnap.empty && rzpOrderId) {
        ticketSnap = await ticketsRef.where("razorpayOrderId", "==", rzpOrderId).limit(1).get();
      }

      if (!ticketSnap.empty) {
        const ticketDoc = ticketSnap.docs[0];
        const tData = ticketDoc.data();
        if (tData.paymentStatus !== "refunded") {
          await ticketDoc.ref.update({
            paymentStatus: "refunded",
            status: "cancelled",
            refundedAt: Date.now(),
            updatedAt: Date.now(),
          });

          // Atomically return seat capacity to event
          const targetEventId = tData.eventId || notes?.eventId;
          if (targetEventId) {
            const evRef = adminDb.collection("businesses").doc(businessId).collection("events").doc(targetEventId);
            await adminDb.runTransaction(async (tx) => {
              const evSnap = await tx.get(evRef);
              if (evSnap.exists) {
                const ev = evSnap.data() as any;
                const curSold = Math.max(0, (Number(ev.ticketsSold) || 0) - 1);
                const curSeats = (Number(ev.seatsRemaining) || 0) + 1;
                tx.update(evRef, {
                  ticketsSold: curSold,
                  seatsRemaining: curSeats,
                  status: ev.status === "sold_out" ? "upcoming" : (ev.status || "upcoming"),
                  updatedAt: Date.now(),
                });
              }
            }).catch((txErr) => console.warn("[REFUND] Could not adjust event capacity:", txErr));
          }

          await createServerNotification(businessId, {
            type: "event",
            title: "Event Ticket Refunded",
            message: `Ticket ${tData.ticketId || ticketDoc.id} for "${tData.eventTitle || "Event"}" was refunded.`,
            link: "/dashboard/events",
            entityType: "event",
            entityId: targetEventId,
            idempotencyKey: `ticket_refund_${ticketDoc.id}_${paymentId}`,
          });
        }
      }
    } else if (type === "quote_payment" || notes?.requestId) {
      const requestId = notes?.requestId;
      if (requestId) {
        const quoteRef = adminDb.collection("businesses").doc(businessId).collection("quote_requests").doc(requestId);
        const qSnap = await quoteRef.get();
        if (qSnap.exists) {
          await quoteRef.update({
            paymentStatus: "refunded",
            status: "refunded",
            refundedAt: Date.now(),
            updatedAt: Date.now(),
          });
          await createServerNotification(businessId, {
            type: "payment",
            title: "Quote Payment Refunded",
            message: `Payment for quote #${(qSnap.data() as any)?.requestNumber || requestId} was refunded.`,
            link: "/dashboard/quotes",
            entityType: "quote",
            entityId: requestId,
            idempotencyKey: `quote_refund_${requestId}_${paymentId}`,
          });
        }
      }
    } else if (type === "consultation" || notes?.bookingId) {
      const bookingId = notes?.bookingId;
      if (bookingId) {
        const bRef = adminDb.collection("businesses").doc(businessId).collection("bookings").doc(bookingId);
        const bSnap = await bRef.get();
        if (bSnap.exists) {
          await bRef.update({
            paymentStatus: "refunded",
            status: "cancelled",
            refundedAt: Date.now(),
            updatedAt: Date.now(),
          });
        }
      }
    } else {
      // General / Digital / Physical Order
      const localOrderId = notes?.localOrderId || rzpOrderId;
      let orderRef = localOrderId ? adminDb.collection("businesses").doc(businessId).collection("orders").doc(localOrderId) : null;
      let orderSnap: any = orderRef ? await orderRef.get() : null;
      if (!orderSnap || !orderSnap.exists) {
        if (paymentId) {
          const qSnap = await adminDb.collection("businesses").doc(businessId).collection("orders").where("razorpayPaymentId", "==", paymentId).limit(1).get();
          if (!qSnap.empty) {
            orderSnap = qSnap.docs[0];
            orderRef = orderSnap.ref;
          }
        }
      }
      if (orderSnap && orderSnap.exists && orderRef) {
        await orderRef.update({
          paymentStatus: "refunded",
          status: "refunded",
          refundedAt: Date.now(),
          updatedAt: Date.now(),
        });
        await createServerNotification(businessId, {
          type: "payment",
          title: "Order Payment Refunded",
          message: `Order #${(orderSnap.data() as any)?.orderNumber || orderSnap.id} payment was refunded.`,
          link: "/dashboard/orders",
          entityType: "order",
          entityId: orderSnap.id,
          idempotencyKey: `order_refund_${orderSnap.id}_${paymentId}`,
        });
      }
    }
  } catch (err: any) {
    console.error("[REFUND] Error handling refund:", err);
  }
}

// 0. Hardened Razorpay Webhook with Idempotency, HMAC SHA-256, & Authoritative Notes Binding
app.post(
  "/api/webhooks/razorpay",
  bodyParser.raw({ type: "*/*" }),
  async (req, res) => {
    try {
      const signature = req.headers["x-razorpay-signature"] as string;
      if (!signature) {
        return res.status(400).send("Missing signature header");
      }

      // 1. Resolve authoritative webhook secret from environment or admin-only Firestore secrets (FAIL-CLOSED)
      let webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";

      if (!webhookSecret) {
        try {
          const plat = await resolvePlatformRazorpayConfig();
          webhookSecret = plat.webhookSecret || plat.keySecret || "";
        } catch {
          // fail closed below
        }
      }

      if (!webhookSecret) {
        console.error("[Webhook] No webhook secret configured on server. Failing closed.");
        return res.status(500).send("Webhook secret is not configured on server.");
      }

      const rawBody = req.body instanceof Buffer ? req.body : Buffer.from(req.body || "");
      const expectedSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

      if (!timingSafeCompare(expectedSignature, signature)) {
        console.error("[Webhook] Signature verification failed.");
        return res.status(400).send("Invalid signature");
      }

      // Parse body only AFTER cryptographic verification
      let body: any;
      try {
        body = JSON.parse(rawBody.toString("utf8"));
      } catch (parseErr) {
        return res.status(400).send("Invalid JSON payload");
      }

      const event = body.event;
      const eventId = body.id || body.event_id || req.headers["x-razorpay-event-id"];
      console.log(`[Webhook] Verified event: ${event} (id: ${eventId})`);

      // 2. Webhook Idempotency: Duplicate delivery protection (Authoritative via Admin SDK)
      if (eventId) {
        const eventRef = adminDb.collection("system_settings").doc(`webhook_event_${eventId}`);
        let isDuplicate = false;
        try {
          await adminDb.runTransaction(async (transaction) => {
            const docSnap = await transaction.get(eventRef);
            if (docSnap.exists) {
              isDuplicate = true;
              return;
            }
            transaction.set(eventRef, {
              eventId,
              event,
              processedAt: Date.now(),
            });
          });
        } catch (txErr) {
          console.warn("[Webhook] Transaction idempotency check warning:", txErr);
        }

        if (isDuplicate) {
          console.log(`[Webhook] Duplicate event ${eventId} received. Acknowledging with 200 OK.`);
          return res.status(200).json({ status: "already_processed", eventId });
        }
      }

      // 3. Process authoritative event types
      if (event === "payment.captured" || event === "order.paid") {
        const payment = body.payload?.payment?.entity;
        const order = body.payload?.order?.entity;
        const rzpOrderId = payment?.order_id || order?.id;
        const paymentId = payment?.id;
        const notes = payment?.notes || order?.notes || {};
        const businessId = notes.businessId;
        const type = notes.type;

        if (businessId) {
          if (type === "quote_payment" && notes.requestId) {
            await updateQuotePayment(businessId, notes.requestId, paymentId);
          } else if (type === "event_ticket" && notes.eventId) {
            await updateEventTicketPayment(businessId, notes.eventId, {
              customerName: notes.customerName,
              customerPhone: notes.customerPhone,
              customerEmail: notes.customerEmail,
              paymentId: paymentId,
              razorpayOrderId: rzpOrderId
            });
          } else if (type === "consultation" && notes.bookingId) {
            await updateBookingPayment(businessId, notes.bookingId, paymentId);
          } else if (type === "digital_product" && notes.itemId) {
            const localOrderId = notes.localOrderId || rzpOrderId;
            await updateOrderPayment(businessId, localOrderId, paymentId);
          } else {
            // Physical / General Order
            const localOrderId = notes.localOrderId || rzpOrderId;
            if (localOrderId) {
              await updateOrderPayment(businessId, localOrderId, paymentId);
            }
          }
        }
      } else if (event === "payment.failed") {
        const payment = body.payload?.payment?.entity;
        const notes = payment?.notes || {};
        const businessId = notes.businessId;
        const type = notes.type;
        const rzpOrderId = payment?.order_id;

        if (businessId) {
          if (type === "quote_payment" && notes.requestId) {
            const quoteRef = adminDb.collection("businesses").doc(businessId).collection("quote_requests").doc(notes.requestId);
            await quoteRef.update({ paymentStatus: "failed", updatedAt: Date.now() }).catch(() => {});
          } else if (type === "digital_product" || !type) {
            const localOrderId = notes.localOrderId || rzpOrderId;
            if (localOrderId) {
              const orderRef = adminDb.collection("businesses").doc(businessId).collection("orders").doc(localOrderId);
              await orderRef.update({ paymentStatus: "failed", updatedAt: Date.now() }).catch(() => {});
            }
          }
        }
      } else if (event === "refund.processed" || event === "payment.refunded") {
        const payment = body.payload?.payment?.entity;
        const refund = body.payload?.refund?.entity;
        const notes = payment?.notes || {};
        const businessId = notes.businessId;
        const type = notes.type;
        const rzpOrderId = payment?.order_id;
        const paymentId = payment?.id;

        if (businessId) {
          await handleAuthoritativeRefund(businessId, {
            type,
            notes,
            paymentId,
            rzpOrderId,
            refundAmount: (refund?.amount || 0) / 100,
          });
        }
      }

      return res.status(200).json({ status: "ok" });
    } catch (err: any) {
      console.error("[Webhook] Processing failed:", err);
      return res.status(500).send("Internal Server Error");
    }
  }
);

// Health check route
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

// 1. Cloudinary Signature Routes
const handleCloudinarySigning = async (req: express.Request, res: express.Response) => {
  try {
    const params = req.body?.paramsToSign || req.body || {};
    const timestamp = params.timestamp || Math.round(new Date().getTime() / 1000);

    if (!CLOUDINARY_API_SECRET) {
      console.error("[Cloudinary] Server error: CLOUDINARY_API_SECRET is not configured.");
      return res.status(500).json({ error: "Cloudinary service is not configured for secure signing." });
    }

    // Validate timestamp freshness (within 10 minutes)
    const currentUnix = Math.round(new Date().getTime() / 1000);
    if (Math.abs(currentUnix - Number(timestamp)) > 600) {
      return res.status(400).json({ error: "Timestamp expired or out of bounds." });
    }

    // Strict allowlist of safe signing parameters (prevents overwrite, public_id hijacking, or path traversal)
    const ALLOWED_SIGN_KEYS = new Set(['folder', 'tags', 'context', 'eager', 'transformation', 'allowed_formats', 'access_mode', 'upload_preset']);
    const folderVal = typeof params.folder === 'string' ? params.folder.trim() : '';
    if (folderVal) {
      if (folderVal.includes('..') || !/^[a-zA-Z0-9_\-\/]+$/.test(folderVal) || !(folderVal.startsWith('storelly/') || folderVal.startsWith('pagebee/') || folderVal === 'storelly' || folderVal === 'pagebee')) {
        return res.status(400).json({ error: "Invalid or unauthorized upload folder." });
      }
    }
    const sortedKeys = Object.keys(params)
      .filter(k => ALLOWED_SIGN_KEYS.has(k) && params[k] !== undefined && params[k] !== null && params[k] !== '')
      .sort();
    let toSign = sortedKeys.map(k => `${k}=${params[k]}`).join('&');
    if (toSign) toSign += '&';
    toSign += `timestamp=${timestamp}`;

    const signature = crypto
      .createHash("sha1")
      .update(toSign + CLOUDINARY_API_SECRET)
      .digest("hex");

    return res.json({
      signed: true,
      signature,
      timestamp,
      cloudName: CLOUDINARY_CLOUD_NAME,
      apiKey: CLOUDINARY_API_KEY,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

// Apply auth verification to signing routes with rate limiting
app.post("/api/cloudinary/sign", uploadSignLimiter, verifyAuth, handleCloudinarySigning);
app.post("/api/digital/sign-upload", uploadSignLimiter, verifyAuth, handleCloudinarySigning);

// Scoped Public Review Media Signing Route (voice notes & short video reviews)
const reviewMediaSignLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 12,
  message: "Too many review uploads. Please wait a minute.",
});

app.post("/api/cloudinary/sign-review", reviewMediaSignLimiter, async (req, res) => {
  try {
    const rawBusinessId = typeof req.body?.businessId === "string" ? req.body.businessId.trim() : "";
    if (!rawBusinessId || !/^[a-zA-Z0-9_-]{3,80}$/.test(rawBusinessId)) {
      return res.status(400).json({ error: "Invalid business identifier." });
    }

    // Verify business exists before issuing a scoped upload signature
    const bizData = await readPublicDoc(["businesses"], rawBusinessId);
    if (!bizData) {
      return res.status(404).json({ error: "Business not found." });
    }

    if (!CLOUDINARY_API_SECRET) {
      return res.status(500).json({ error: "Cloudinary signing is unavailable." });
    }

    const folder = `storelly/reviews/${rawBusinessId}`;
    const timestamp = Math.round(Date.now() / 1000);
    const toSign = `folder=${folder}&timestamp=${timestamp}`;
    const signature = crypto
      .createHash("sha1")
      .update(toSign + CLOUDINARY_API_SECRET)
      .digest("hex");

    return res.json({
      signed: true,
      signature,
      timestamp,
      folder,
      cloudName: CLOUDINARY_CLOUD_NAME,
      apiKey: CLOUDINARY_API_KEY,
    });
  } catch (err: any) {
    console.error("[Cloudinary Review Sign] Error:", err);
    return res.status(500).json({ error: "Failed to authorize review media upload." });
  }
});

// Public External Website Embed Widget API (CORS-enabled, strictly returns approved public reviews only)
const widgetLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 90,
  message: "Widget rate limit exceeded.",
});

app.options("/api/widget/:slug", (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  return res.status(204).end();
});

app.get("/api/widget/:slug", widgetLimiter, async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  try {
    const rawSlug = String(req.params.slug || "").trim().toLowerCase().replace(/^@/, "");
    if (!rawSlug || rawSlug.length > 100 || !/^[a-z0-9_.-]+$/i.test(rawSlug)) {
      return res.status(400).json({ error: "Invalid brand slug." });
    }

    // Resolve business by slug, username, or document ID
    const { business: resolvedBiz } = await resolveBusinessOnServer(rawSlug);
    const bizId: string | null = resolvedBiz?.id || null;
    const bizData: any = resolvedBiz || null;

    if (!bizId || !bizData || bizData.status === "deleted") {
      return res.status(404).json({ error: "Brand not found." });
    }

    let reviewDocs: any[] = [];
    try {
      const revSnap = await adminDb.collection("businesses").doc(bizId).collection("reviews").limit(100).get();
      reviewDocs = revSnap.docs.map((d) => d.data());
    } catch {
      const revSnap = await getDocs(
        query(collection(serverDb, "businesses", bizId, "reviews"), limit(100))
      );
      reviewDocs = revSnap.docs.map((d) => d.data());
    }

    const approvedReviews = reviewDocs
      .filter(
        (r: any) =>
          r.status !== "hidden" &&
          r.status !== "pending" &&
          (r.status === "published" || r.isApproved === true || !r.status)
      )
      .sort((a: any, b: any) => {
        const featDiff = (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
        if (featDiff !== 0) return featDiff;
        return (b.createdAt || 0) - (a.createdAt || 0);
      })
      .map((r: any) => ({
        id: String(r.id || ""),
        customerName: String(r.customerName || "Verified Customer").slice(0, 80),
        cityOrTag: r.cityOrTag ? String(r.cityOrTag).slice(0, 60) : "",
        rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
        comment: String(r.comment || "").slice(0, 600),
        mediaType: r.mediaType === "audio" || r.mediaType === "video" ? r.mediaType : "text",
        mediaUrl:
          typeof r.mediaUrl === "string" && r.mediaUrl.startsWith("https://")
            ? r.mediaUrl
            : undefined,
        mediaDuration: typeof r.mediaDuration === "number" ? r.mediaDuration : undefined,
        reply: r.reply ? String(r.reply).slice(0, 400) : undefined,
        isFeatured: Boolean(r.isFeatured),
        createdAt: Number(r.createdAt) || Date.now(),
      }));

    const totalCount = approvedReviews.length;
    const averageRating =
      totalCount > 0
        ? Number(
            (
              approvedReviews.reduce((sum: number, r: any) => sum + r.rating, 0) /
              totalCount
            ).toFixed(1)
          )
        : 0;

    const configuredLayout = ["grid", "carousel", "masonry", "badge"].includes(
      String(bizData?.reviewSettings?.layout || "").toLowerCase()
    )
      ? String(bizData.reviewSettings.layout).toLowerCase()
      : "grid";

    const configuredTemplate = String(bizData?.reviewSettings?.template || "classic_wall").toLowerCase();

    const rawGmb = String(
      bizData.googleReviewUrl || bizData?.reviewsConfig?.googleReviewUrl || ""
    ).trim();
    const safeGmbUrl = /^https?:\/\//i.test(rawGmb) ? rawGmb : undefined;

    return res.json({
      brand: {
        name: String(bizData.name || "Store").slice(0, 80),
        slug: String(bizData.slug || bizId),
        logo:
          typeof bizData.logo === "string" && bizData.logo.startsWith("https://")
            ? bizData.logo
            : undefined,
        googleReviewUrl: safeGmbUrl,
      },
      layout: configuredLayout,
      template: configuredTemplate,
      averageRating,
      totalCount,
      reviews: approvedReviews,
    });
  } catch (err: any) {
    console.error("[Widget API] Error:", err);
    return res.status(500).json({ error: "Failed to load reviews widget." });
  }
});

// Standalone Embeddable Website Reviews Widget Script (Grid, Carousel, Masonry, Floating Badge)
app.get("/widget.js", (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=60");

  const widgetScript = `(function () {
  var currentScript = document.currentScript;
  if (!currentScript) return;
  var slug = (currentScript.getAttribute("data-brand") || "").trim();
  var theme = (currentScript.getAttribute("data-theme") || "").trim().toLowerCase();
  var tplAttr = (currentScript.getAttribute("data-template") || "").trim().toLowerCase();
  if (!slug) return;
  var scriptUrl;
  try { scriptUrl = new URL(currentScript.src); } catch (e) { return; }
  var origin = scriptUrl.origin;

  var PALETTES = {
    classic_wall: { bg: "#f8fafc", card: "#ffffff", text: "#0f172a", muted: "#475569", border: "#e2e8f0", feat: "#16a34a", star: "#f59e0b", accent: "#14532D", replyBg: "#f6faf7", radius: "16px" },
    dark_luxury: { bg: "#090d16", card: "#131a29", text: "#f8fafc", muted: "#94a3b8", border: "rgba(255,255,255,0.14)", feat: "#10b981", star: "#fbbf24", accent: "#10b981", replyBg: "rgba(255,255,255,0.06)", radius: "16px" },
    editorial_spotlight: { bg: "#faf7f2", card: "#fffdf9", text: "#1c1917", muted: "#78716c", border: "#e7e0d6", feat: "#b45309", star: "#d97706", accent: "#92400e", replyBg: "#f5efe6", radius: "12px" },
    warm_story: { bg: "#fffbf2", card: "#ffffff", text: "#1f2937", muted: "#6b7280", border: "#fde68a", feat: "#ea580c", star: "#f97316", accent: "#ea580c", replyBg: "#fff7ed", radius: "20px" },
    verified_strip: { bg: "#f1f5f9", card: "#ffffff", text: "#0f172a", muted: "#475569", border: "#cbd5e1", feat: "#059669", star: "#059669", accent: "#059669", replyBg: "#f8fafc", radius: "12px" },
    bento_mosaic: { bg: "#f4f6ff", card: "#ffffff", text: "#1e1b4b", muted: "#4338ca", border: "#e0e7ff", feat: "#4f46e5", star: "#f59e0b", accent: "#4f46e5", replyBg: "#f5f7ff", radius: "20px" },
    minimal_journal: { bg: "#ffffff", card: "#fafafa", text: "#111827", muted: "#6b7280", border: "#e5e7eb", feat: "#111827", star: "#111827", accent: "#111827", replyBg: "#f3f4f6", radius: "8px" },
    media_stage: { bg: "#110f24", card: "#1b1738", text: "#ffffff", muted: "#c4b5fd", border: "rgba(196,181,253,0.24)", feat: "#a855f7", star: "#facc15", accent: "#9333ea", replyBg: "rgba(255,255,255,0.06)", radius: "20px" }
  };

  function el(tag, styles, text) {
    var node = document.createElement(tag);
    if (styles) Object.assign(node.style, styles);
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function renderStars(count, starColor) {
    var wrap = el("span", { color: starColor || "#f59e0b", fontSize: "14px", letterSpacing: "1px" });
    var n = Math.min(5, Math.max(1, Number(count) || 5));
    wrap.textContent = "\\u2605".repeat(n) + "\\u2606".repeat(5 - n);
    return wrap;
  }

  function buildCard(rev, activeTheme, pal) {
    var card = el("div", {
      background: pal.card,
      border: rev.isFeatured ? ("1.5px solid " + pal.feat) : ("1px solid " + pal.border),
      borderRadius: pal.radius,
      padding: "16px",
      boxShadow: "0 4px 16px rgba(15,23,42,0.06)",
      display: activeTheme === "masonry" ? "inline-flex" : "flex",
      width: activeTheme === "masonry" ? "100%" : "auto",
      flexDirection: "column",
      gap: "10px",
      minWidth: activeTheme === "carousel" ? "270px" : "0",
      maxWidth: activeTheme === "carousel" ? "290px" : "none",
      flex: activeTheme === "carousel" ? "0 0 auto" : "1 1 auto",
      breakInside: activeTheme === "masonry" ? "avoid" : "auto",
      marginBottom: activeTheme === "masonry" ? "12px" : "0",
      boxSizing: "border-box"
    });

    var top = el("div", { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" });
    var author = el("div", { display: "flex", flexDirection: "column" });
    author.appendChild(el("strong", { fontSize: "13px", color: pal.text }, rev.customerName || "Verified Buyer"));
    if (rev.cityOrTag) {
      author.appendChild(el("span", { fontSize: "11px", color: pal.muted }, rev.cityOrTag));
    }
    top.appendChild(author);
    top.appendChild(renderStars(rev.rating, pal.star));
    card.appendChild(top);

    if (rev.mediaType === "audio" && rev.mediaUrl && rev.mediaUrl.indexOf("https://") === 0) {
      var audio = document.createElement("audio");
      audio.controls = true;
      audio.preload = "metadata";
      audio.src = rev.mediaUrl;
      audio.style.width = "100%";
      audio.style.height = "36px";
      card.appendChild(audio);
    } else if (rev.mediaType === "video" && rev.mediaUrl && rev.mediaUrl.indexOf("https://") === 0) {
      var video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.src = rev.mediaUrl;
      video.style.width = "100%";
      video.style.maxHeight = "200px";
      video.style.borderRadius = "10px";
      video.style.background = "#0f172a";
      card.appendChild(video);
    }

    if (rev.comment) {
      card.appendChild(el("p", {
        margin: "0",
        fontSize: "13px",
        lineHeight: "1.55",
        color: pal.text
      }, rev.comment));
    }

    if (rev.reply) {
      var rep = el("div", {
        marginTop: "4px",
        padding: "8px 10px",
        border: "1px solid " + pal.border,
        background: pal.replyBg,
        borderRadius: "10px",
        fontSize: "11px",
        color: pal.muted
      }, rev.reply);
      card.appendChild(rep);
    }
    return card;
  }

  fetch(origin + "/api/widget/" + encodeURIComponent(slug))
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data || !Array.isArray(data.reviews)) return;
      var activeTheme = theme || (data.layout ? String(data.layout).toLowerCase() : "grid");
      var tplKey = tplAttr || (data.template ? String(data.template).toLowerCase() : "classic_wall");
      var pal = PALETTES[tplKey] || PALETTES.classic_wall;

      if (activeTheme === "badge" || activeTheme === "floating") {
        var open = false;
        var badge = el("button", {
          position: "fixed",
          bottom: "20px",
          right: "20px",
          zIndex: "99999",
          background: pal.accent,
          color: "#ffffff",
          border: "1px solid rgba(255,255,255,0.18)",
          borderRadius: "999px",
          padding: "10px 16px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "13px",
          fontWeight: "700",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          boxShadow: "0 12px 30px rgba(15,23,42,0.28)"
        });
        badge.type = "button";
        badge.appendChild(el("span", { color: "#facc15" }, "\\u2605 " + (data.averageRating || "5.0")));
        badge.appendChild(el("span", {}, (data.totalCount || 0) + " Verified Reviews"));

        var drawer = el("div", {
          position: "fixed",
          bottom: "74px",
          right: "20px",
          width: "340px",
          maxWidth: "calc(100vw - 32px)",
          maxHeight: "440px",
          overflowY: "auto",
          background: pal.bg,
          border: "1px solid " + pal.border,
          borderRadius: "20px",
          padding: "14px",
          boxShadow: "0 20px 50px rgba(15,23,42,0.22)",
          zIndex: "99999",
          display: "none",
          flexDirection: "column",
          gap: "10px",
          fontFamily: "system-ui, -apple-system, sans-serif"
        });
        var hdr = el("div", { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 2px" });
        hdr.appendChild(el("strong", { fontSize: "14px", color: pal.text }, (data.brand && data.brand.name ? data.brand.name : slug) + " Reviews"));
        var closeBtn = el("button", { border: "none", background: "transparent", cursor: "pointer", fontSize: "16px", color: pal.muted }, "\\u00D7");
        closeBtn.type = "button";
        closeBtn.onclick = function () { open = false; drawer.style.display = "none"; };
        hdr.appendChild(closeBtn);
        drawer.appendChild(hdr);

        if (data.reviews.length === 0) {
          drawer.appendChild(el("p", { fontSize: "12px", color: pal.muted, margin: "8px 0" }, "No verified reviews yet."));
        } else {
          data.reviews.slice(0, 8).forEach(function (rev) { drawer.appendChild(buildCard(rev, "grid", pal)); });
        }

        if (data.brand && data.brand.googleReviewUrl) {
          var gmbBanner = el("a", {
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: pal.card,
            color: pal.text,
            border: "1px solid " + pal.border,
            borderRadius: "10px",
            padding: "8px 12px",
            fontSize: "12px",
            fontWeight: "700",
            textDecoration: "none"
          }, "Review Us on Google \\u2197");
          gmbBanner.href = data.brand.googleReviewUrl;
          gmbBanner.target = "_blank";
          gmbBanner.rel = "noopener noreferrer";
          drawer.appendChild(gmbBanner);
        }

        badge.onclick = function () {
          open = !open;
          drawer.style.display = open ? "flex" : "none";
        };
        document.body.appendChild(drawer);
        document.body.appendChild(badge);
        return;
      }

      var container = el("div", {
        fontFamily: "system-ui, -apple-system, sans-serif",
        background: pal.bg,
        border: "1px solid " + pal.border,
        borderRadius: "20px",
        padding: "20px",
        margin: "16px 0",
        boxSizing: "border-box"
      });

      var header = el("div", {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "10px",
        marginBottom: "16px"
      });
      var left = el("div", {});
      left.appendChild(el("div", { fontSize: "16px", fontWeight: "800", color: pal.text }, (data.brand && data.brand.name ? data.brand.name : slug) + " \\u2022 Customer Love"));
      left.appendChild(el("div", { fontSize: "12px", color: pal.muted, marginTop: "2px" }, "\\u2605 " + (data.averageRating || "0.0") + " average from " + (data.totalCount || 0) + " verified reviews"));
      header.appendChild(left);

      var actionsWrap = el("div", { display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" });
      if (data.brand && data.brand.googleReviewUrl) {
        var gmbCta = el("a", {
          background: pal.card,
          color: pal.text,
          border: "1px solid " + pal.border,
          textDecoration: "none",
          fontSize: "12px",
          fontWeight: "700",
          padding: "8px 12px",
          borderRadius: "10px"
        }, "Review Us on Google \\u2197");
        gmbCta.href = data.brand.googleReviewUrl;
        gmbCta.target = "_blank";
        gmbCta.rel = "noopener noreferrer";
        actionsWrap.appendChild(gmbCta);
      }

      var cta = el("a", {
        background: pal.accent,
        color: "#ffffff",
        textDecoration: "none",
        fontSize: "12px",
        fontWeight: "700",
        padding: "8px 14px",
        borderRadius: "10px"
      }, "Leave a Review");
      cta.href = origin + "/" + encodeURIComponent(slug) + "/reviews";
      cta.target = "_blank";
      cta.rel = "noopener noreferrer";
      actionsWrap.appendChild(cta);
      header.appendChild(actionsWrap);
      container.appendChild(header);

      if (data.reviews.length === 0) {
        container.appendChild(el("p", { fontSize: "13px", color: pal.muted, margin: "0" }, "Be the first to share a verified review."));
      } else {
        var listStyle = activeTheme === "carousel"
          ? { display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "8px" }
          : activeTheme === "masonry"
          ? { columnCount: window.innerWidth < 640 ? "1" : "2", columnGap: "12px" }
          : { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "12px" };
        var list = el("div", listStyle);
        data.reviews.slice(0, 12).forEach(function (rev) { list.appendChild(buildCard(rev, activeTheme, pal)); });
        container.appendChild(list);
      }

      if (currentScript.parentNode) {
        currentScript.parentNode.insertBefore(container, currentScript.nextSibling);
      }
    })
    .catch(function () {});
})();`;

  return res.status(200).send(widgetScript);
});

function escapeEmbedHtml(str: unknown): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Responsive Cross-Origin Iframe Reviews Embed (Grid, Carousel, Masonry, Badge)
app.get("/embed/reviews/:slug", widgetLimiter, async (req, res) => {
  res.removeHeader("X-Frame-Options");
  res.setHeader("Content-Security-Policy", "frame-ancestors *");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  try {
    const rawSlug = String(req.params.slug || "").trim().toLowerCase().replace(/^@/, "");
    if (!rawSlug || rawSlug.length > 100 || !/^[a-z0-9_.-]+$/i.test(rawSlug)) {
      return res.status(400).send("<!doctype html><html><body style='font-family:system-ui,sans-serif;padding:24px;color:#334155'>Invalid brand slug.</body></html>");
    }

    const { business: resolvedBiz } = await resolveBusinessOnServer(rawSlug);
    const bizId: string | null = resolvedBiz?.id || null;
    const bizData: any = resolvedBiz || null;

    if (!bizId || !bizData || bizData.status === "deleted") {
      return res.status(404).send("<!doctype html><html><body style='font-family:system-ui,sans-serif;padding:24px;color:#475569'>Reviews widget not found.</body></html>");
    }

    const queryLayout = String(req.query.layout || "").trim().toLowerCase();
    const defaultLayout = String(bizData?.reviewSettings?.layout || "grid").toLowerCase();
    const layout = ["grid", "carousel", "masonry", "badge"].includes(queryLayout)
      ? queryLayout
      : ["grid", "carousel", "masonry", "badge"].includes(defaultLayout)
      ? defaultLayout
      : "grid";

    const queryTemplate = String(req.query.template || "").trim().toLowerCase();
    const defaultTemplate = String(bizData?.reviewSettings?.template || "classic_wall").toLowerCase();
    const themeParam = String(req.query.theme || "").trim().toLowerCase();

    const EMBED_TEMPLATES: Record<string, {
      isDark: boolean;
      bg: string;
      card: string;
      text: string;
      muted: string;
      border: string;
      feat: string;
      star: string;
      accent: string;
      pillBg: string;
      pillText: string;
      replyBg: string;
      radius: string;
      serif?: boolean;
    }> = {
      classic_wall: { isDark: false, bg: "#F8FAFC", card: "#FFFFFF", text: "#0F172A", muted: "#475569", border: "#E2E8F0", feat: "#16A34A", star: "#F59E0B", accent: "#14532D", pillBg: "#DCFCE7", pillText: "#14532D", replyBg: "#F6FAF7", radius: "16px" },
      dark_luxury: { isDark: true, bg: "#090D16", card: "#131A29", text: "#F8FAFC", muted: "#94A3B8", border: "rgba(255,255,255,0.14)", feat: "#10B981", star: "#FBBF24", accent: "#10B981", pillBg: "rgba(16,185,129,0.2)", pillText: "#6EE7B7", replyBg: "rgba(255,255,255,0.05)", radius: "16px" },
      editorial_spotlight: { isDark: false, bg: "#FAF7F2", card: "#FFFDF9", text: "#1C1917", muted: "#78716C", border: "#E7E0D6", feat: "#B45309", star: "#D97706", accent: "#92400E", pillBg: "#FEF3C7", pillText: "#92400E", replyBg: "#F5EFE6", radius: "12px", serif: true },
      warm_story: { isDark: false, bg: "#FFFBF2", card: "#FFFFFF", text: "#1F2937", muted: "#6B7280", border: "#FDE68A", feat: "#EA580C", star: "#F97316", accent: "#EA580C", pillBg: "#FFEDD5", pillText: "#9A3412", replyBg: "#FFF7ED", radius: "22px" },
      verified_strip: { isDark: false, bg: "#F1F5F9", card: "#FFFFFF", text: "#0F172A", muted: "#475569", border: "#CBD5E1", feat: "#059669", star: "#059669", accent: "#059669", pillBg: "#D1FAE5", pillText: "#065F46", replyBg: "#F8FAFC", radius: "12px" },
      bento_mosaic: { isDark: false, bg: "#F4F6FF", card: "#FFFFFF", text: "#1E1B4B", muted: "#4338CA", border: "#E0E7FF", feat: "#4F46E5", star: "#F59E0B", accent: "#4F46E5", pillBg: "#EEF2FF", pillText: "#3730A3", replyBg: "#F5F7FF", radius: "22px" },
      minimal_journal: { isDark: false, bg: "#FFFFFF", card: "#FAFAFA", text: "#111827", muted: "#6B7280", border: "#E5E7EB", feat: "#111827", star: "#111827", accent: "#111827", pillBg: "#F3F4F6", pillText: "#111827", replyBg: "#F3F4F6", radius: "8px" },
      media_stage: { isDark: true, bg: "#110F24", card: "#1B1738", text: "#FFFFFF", muted: "#C4B5FD", border: "rgba(196,181,253,0.22)", feat: "#A855F7", star: "#FACC15", accent: "#9333EA", pillBg: "rgba(168,85,247,0.25)", pillText: "#E9D5FF", replyBg: "rgba(255,255,255,0.06)", radius: "22px" },
    };

    const resolvedTemplateKey =
      themeParam === "dark" && !queryTemplate
        ? "dark_luxury"
        : EMBED_TEMPLATES[queryTemplate]
        ? queryTemplate
        : EMBED_TEMPLATES[defaultTemplate]
        ? defaultTemplate
        : "classic_wall";
    const pal = EMBED_TEMPLATES[resolvedTemplateKey];
    const isDark = pal.isDark || themeParam === "dark";
    const parsedLimit = Number(req.query.limit);
    const maxItems = Number.isFinite(parsedLimit)
      ? Math.min(50, Math.max(1, Math.floor(parsedLimit)))
      : 24;

    let reviewDocs: any[] = [];
    try {
      const revSnap = await adminDb.collection("businesses").doc(bizId).collection("reviews").limit(100).get();
      reviewDocs = revSnap.docs.map((d) => d.data());
    } catch {
      const revSnap = await getDocs(
        query(collection(serverDb, "businesses", bizId, "reviews"), limit(100))
      );
      reviewDocs = revSnap.docs.map((d) => d.data());
    }

    const approved = reviewDocs
      .filter(
        (r: any) =>
          r.status !== "hidden" &&
          r.status !== "pending" &&
          (r.status === "published" || r.isApproved === true || !r.status)
      )
      .sort((a: any, b: any) => {
        const featDiff = (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
        if (featDiff !== 0) return featDiff;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });

    const totalCount = approved.length;
    const avgRating =
      totalCount > 0
        ? (
            approved.reduce((sum: number, r: any) => sum + Math.min(5, Math.max(1, Number(r.rating) || 5)), 0) /
            totalCount
          ).toFixed(1)
        : "0.0";

    const displayList = approved.slice(0, maxItems);
    const safeBrandName = escapeEmbedHtml(String(bizData.name || rawSlug).slice(0, 80));
    const canonicalSlug = String(bizData.slug || rawSlug);
    const safeLogo =
      typeof bizData.logo === "string" && /^https:\/\//i.test(bizData.logo.trim())
        ? escapeEmbedHtml(bizData.logo.trim())
        : "";
    const rawGmb = String(
      bizData.googleReviewUrl || bizData?.reviewsConfig?.googleReviewUrl || ""
    ).trim();
    const safeGmbUrl = /^https?:\/\//i.test(rawGmb) ? escapeEmbedHtml(rawGmb) : "";

    const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0].trim();
    const host = String(req.headers["x-forwarded-host"] || req.get("host") || "pagebee.in").split(",")[0].trim();
    const baseOrigin = `${proto}://${host}`;
    const leaveReviewHref = escapeEmbedHtml(`${baseOrigin}/${encodeURIComponent(canonicalSlug)}/reviews`);

    const cardsHtml = displayList
      .map((r: any) => {
        const rating = Math.min(5, Math.max(1, Number(r.rating) || 5));
        const stars = "&#9733;".repeat(rating) + "&#9734;".repeat(5 - rating);
        const name = escapeEmbedHtml(String(r.customerName || "Verified Customer").slice(0, 80));
        const city = r.cityOrTag ? `<span class="meta">${escapeEmbedHtml(String(r.cityOrTag).slice(0, 60))}</span>` : "";
        const comment = r.comment ? `<p class="comment">&ldquo;${escapeEmbedHtml(String(r.comment).slice(0, 600))}&rdquo;</p>` : "";
        const replyHtml = r.reply
          ? `<div class="reply"><strong>Reply from ${safeBrandName}:</strong> ${escapeEmbedHtml(String(r.reply).slice(0, 400))}</div>`
          : "";
        const mediaUrl =
          typeof r.mediaUrl === "string" && /^https:\/\//i.test(r.mediaUrl.trim())
            ? escapeEmbedHtml(r.mediaUrl.trim())
            : "";
        const mediaHtml =
          r.mediaType === "audio" && mediaUrl
            ? `<audio controls preload="metadata" src="${mediaUrl}" class="audio"></audio>`
            : r.mediaType === "video" && mediaUrl
            ? `<video controls playsinline preload="metadata" src="${mediaUrl}" class="video"></video>`
            : "";
        const featBadge = r.isFeatured ? `<span class="featured-pill">Featured</span>` : "";

        return `<article class="card${r.isFeatured ? " featured" : ""}">
          <div class="card-top">
            <div class="author">
              <div class="avatar">${name.slice(0, 1).toUpperCase()}</div>
              <div>
                <div class="name-row"><strong>${name}</strong>${featBadge}</div>
                ${city}
              </div>
            </div>
            <div class="stars" aria-label="${rating} out of 5 stars">${stars}</div>
          </div>
          ${mediaHtml}
          ${comment}
          ${replyHtml}
        </article>`;
      })
      .join("");

    const bgColor = pal.bg;
    const cardBg = pal.card;
    const textColor = pal.text;
    const mutedColor = pal.muted;
    const borderColor = pal.border;

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeBrandName} — Verified Reviews</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: ${bgColor}; color: ${textColor}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .wrap { padding: 16px; max-width: 1120px; margin: 0 auto; }
  .header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; background: ${cardBg}; border: 1px solid ${borderColor}; border-radius: ${pal.radius}; margin-bottom: 14px; }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .brand img { width: 38px; height: 38px; border-radius: 10px; object-fit: cover; border: 1px solid ${borderColor}; }
  .brand-title { font-size: 15px; font-weight: 800; line-height: 1.2; }
  .brand-sub { font-size: 12px; color: ${mutedColor}; margin-top: 2px; }
  .star-pill { color: ${pal.star}; font-weight: 800; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px; border-radius: 10px; font-size: 12px; font-weight: 700; text-decoration: none; background: ${pal.accent}; color: #FFFFFF; }
  .btn-secondary { background: ${isDark ? "rgba(255,255,255,0.08)" : "#F1F5F9"}; color: ${textColor}; border: 1px solid ${borderColor}; }
  .layout-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
  .layout-carousel { display: flex; gap: 12px; overflow-x: auto; padding-bottom: 8px; scroll-snap-type: x mandatory; }
  .layout-carousel .card { min-width: 270px; max-width: 300px; flex: 0 0 auto; scroll-snap-align: start; }
  .layout-masonry { column-count: 1; column-gap: 12px; }
  @media (min-width: 640px) { .layout-masonry { column-count: 2; } }
  @media (min-width: 960px) { .layout-masonry { column-count: 3; } }
  .layout-masonry .card { display: inline-flex; width: 100%; break-inside: avoid; margin-bottom: 12px; }
  .layout-badge-banner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding: 12px 16px; border-radius: 14px; background: ${pal.accent}; color: #FFFFFF; font-size: 13px; font-weight: 800; margin-bottom: 12px; }
  .card { background: ${cardBg}; border: 1px solid ${borderColor}; border-radius: ${pal.radius}; padding: 15px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 2px 10px rgba(15,23,42,0.04); }
  .card.featured { border-color: ${pal.feat}; }
  .card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
  .author { display: flex; align-items: center; gap: 9px; min-width: 0; }
  .avatar { width: 32px; height: 32px; border-radius: 999px; background: ${pal.pillBg}; color: ${pal.pillText}; font-size: 13px; font-weight: 800; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .name-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 13px; }
  .featured-pill { font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 6px; background: ${pal.pillBg}; color: ${pal.pillText}; }
  .meta { display: block; font-size: 11px; color: ${mutedColor}; }
  .stars { color: ${pal.star}; font-size: 13px; letter-spacing: 1px; flex-shrink: 0; }
  .comment { margin: 0; font-size: 13px; line-height: 1.55; color: ${textColor}; ${pal.serif ? "font-family: Georgia, serif; font-style: italic;" : ""} }
  .audio { width: 100%; height: 36px; }
  .video { width: 100%; max-height: 200px; border-radius: 10px; background: #000000; }
  .reply { padding: 8px 10px; border: 1px solid ${borderColor}; background: ${pal.replyBg}; border-radius: 10px; font-size: 11px; line-height: 1.45; color: ${mutedColor}; }
  .empty { padding: 28px 16px; text-align: center; background: ${cardBg}; border: 1px dashed ${borderColor}; border-radius: ${pal.radius}; font-size: 13px; color: ${mutedColor}; }
  .powered { margin-top: 12px; text-align: center; font-size: 11px; color: ${mutedColor}; }
  .powered a { color: ${pal.accent}; font-weight: 700; text-decoration: none; }
</style>
</head>
<body>
  <div class="wrap" id="pagebee-embed-root">
    <div class="header">
      <div class="brand">
        ${safeLogo ? `<img src="${safeLogo}" alt="${safeBrandName}" />` : ""}
        <div>
          <div class="brand-title">${safeBrandName} &bull; Verified Reviews</div>
          <div class="brand-sub"><span class="star-pill">&#9733; ${avgRating}</span> from ${totalCount} published review${totalCount === 1 ? "" : "s"}</div>
        </div>
      </div>
      <div class="actions">
        ${safeGmbUrl ? `<a class="btn btn-secondary" href="${safeGmbUrl}" target="_blank" rel="noopener noreferrer">Google Reviews &#8599;</a>` : ""}
        <a class="btn" href="${leaveReviewHref}" target="_blank" rel="noopener noreferrer">Leave a Review</a>
      </div>
    </div>
    ${layout === "badge" ? `<div class="layout-badge-banner"><span>&#9733; ${avgRating} Verified Customer Trust Score</span><span>${totalCount} Reviews</span></div>` : ""}
    ${
      displayList.length === 0
        ? `<div class="empty">No published reviews yet. Be the first to review ${safeBrandName}!</div>`
        : `<div class="${
            layout === "carousel"
              ? "layout-carousel"
              : layout === "masonry"
              ? "layout-masonry"
              : "layout-grid"
          }">${cardsHtml}</div>`
    }
    <div class="powered">Verified Reviews powered by <a href="https://pagebee.in" target="_blank" rel="noopener noreferrer">PageBee.in</a></div>
  </div>
  <script>
    (function () {
      var slug = ${JSON.stringify(canonicalSlug)};
      function postHeight() {
        try {
          var root = document.getElementById("pagebee-embed-root");
          var h = Math.max(document.documentElement.scrollHeight || 0, root ? root.offsetHeight + 16 : 260);
          window.parent.postMessage({ type: "pagebee-embed-resize", slug: slug, height: h }, "*");
        } catch (e) {}
      }
      window.addEventListener("load", postHeight);
      document.addEventListener("DOMContentLoaded", postHeight);
      if (typeof ResizeObserver !== "undefined") {
        var ro = new ResizeObserver(postHeight);
        ro.observe(document.body);
      }
      setTimeout(postHeight, 250);
    })();
  </script>
</body>
</html>`;

    return res.status(200).send(html);
  } catch (err) {
    console.error("[Embed Reviews HTML] Error:", err);
    return res.status(500).send("<!doctype html><html><body style='font-family:system-ui,sans-serif;padding:24px;color:#475569'>Unable to load reviews widget.</body></html>");
  }
});

// 2. Free Digital Download Route (Canonical Entitlement Verification)
app.post("/api/digital/free", downloadLimiter, async (req, res) => {
  try {
    const { itemId, businessId, customerEmail, customerName } = req.body;
    if (!itemId) {
      return res.status(400).json({ success: false, error: "Product itemId is required." });
    }

    // Resolve product authoritatively from canonical Firestore database
    const canonicalProduct = await resolveCanonicalProduct(businessId, itemId);
    if (!canonicalProduct) {
      return res.status(404).json({ success: false, error: "Product not found in official catalog." });
    }

    const canonicalSalePrice =
      typeof canonicalProduct.salePrice === "number" &&
      canonicalProduct.salePrice >= 0 &&
      canonicalProduct.salePrice < Number(canonicalProduct.price)
        ? canonicalProduct.salePrice
        : undefined;
    const price = Number(canonicalSalePrice ?? canonicalProduct.price ?? 0);
    const isFree = canonicalProduct.isFree === true || price === 0;

    if (!isFree) {
      return res.status(403).json({
        success: false,
        error: "This digital product requires paid purchase.",
      });
    }

    const canonicalFileUrl = canonicalProduct.digitalFileUrl || canonicalProduct.fileUrl;
    if (!canonicalFileUrl) {
      return res.status(400).json({
        success: false,
        error: "No digital asset is configured for this product.",
      });
    }

    const canonicalFileName = canonicalProduct.digitalFileName || canonicalProduct.fileName || canonicalProduct.name || "download";
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
    const token = generateDownloadToken({
      itemId,
      orderId: `free_${Date.now()}`,
      fileUrl: canonicalFileUrl,
      fileName: canonicalFileName,
      expiresAt,
    });

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers.host || `localhost:${PORT}`;
    const downloadUrl = `${protocol}://${host}/api/digital/download?token=${encodeURIComponent(token)}`;

    res.json({
      success: true,
      downloadUrl,
      expiresAt,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Helper to update order payment status in Firestore (Idempotent via Admin SDK)
async function updateOrderPayment(
  businessId: string,
  orderId: string,
  paymentId: string,
  signature?: string,
  extraUpdates?: Record<string, any>
) {
  try {
    const ordersCol = businessId
      ? adminDb.collection("businesses").doc(businessId).collection("orders")
      : adminDb.collection("orders");

    let orderRef = ordersCol.doc(orderId);
    let snap: any = await orderRef.get();

    if (!snap.exists && orderId) {
      const byRzpOrder = await ordersCol.where("razorpayOrderId", "==", orderId).limit(1).get();
      if (!byRzpOrder.empty) {
        snap = byRzpOrder.docs[0];
        orderRef = snap.ref;
      }
    }

    if (!snap.exists) {
      console.error(`[PAYMENT] Order ${orderId} not found for update.`);
      return false;
    }

    const orderData = snap.data() as any;
    if (orderData.paymentStatus === "paid") {
      if (extraUpdates?.digitalAccessUrl && !orderData.digitalAccessUrl) {
        await orderRef.update({ digitalAccessUrl: extraUpdates.digitalAccessUrl, updatedAt: Date.now() }).catch(() => {});
      }
      return true; // Already processed
    }

    const updates: any = {
      paymentStatus: "paid",
      razorpayPaymentId: paymentId,
      updatedAt: Date.now(),
      ...(extraUpdates || {}),
    };

    if (signature) updates.razorpaySignature = signature;
    if (extraUpdates?.digitalAccessUrl || orderData.orderType === "digital") {
      updates.status = "delivered";
      updates.downloadStatus = "completed";
    } else if (orderData.status === "pending" || orderData.status === "pending-verification") {
      updates.status = "confirmed";
    }

    await orderRef.update(updates);
    console.log(`[PAYMENT] Order ${snap.id} marked as PAID via ${paymentId}`);

    if (businessId) {
      await createServerNotification(businessId, {
        type: "payment",
        title: "Order Payment Verified",
        message: `Payment received for order #${orderData.orderNumber || snap.id}.`,
        link: "/dashboard/orders",
        entityType: "order",
        entityId: snap.id,
        idempotencyKey: `order_pay_${snap.id}_${paymentId}`,
        metadata: { orderId: snap.id, paymentId }
      });
    }

    return true;
  } catch (err) {
    console.error(`[PAYMENT] Failed to update order ${orderId}:`, err);
    return false;
  }
}

// 3. Paid Digital Order Route (Creates Order With Canonical Price)
app.post("/api/digital/create-order", paymentLimiter, async (req, res) => {
  try {
    const {
      itemId,
      businessId,
      customerName,
      customerPhone,
      customerEmail,
      orderId,
      currency = "INR",
    } = req.body;

    if (!itemId) {
      return res.status(400).json({ success: false, error: "Product itemId is required." });
    }

    // Resolve authoritative price from canonical Firestore database
    const canonicalProduct = await resolveCanonicalProduct(businessId, itemId);
    if (!canonicalProduct) {
      return res.status(404).json({ success: false, error: "Product not found in catalog." });
    }

    const canonicalSalePrice =
      typeof canonicalProduct.salePrice === "number" &&
      canonicalProduct.salePrice >= 0 &&
      canonicalProduct.salePrice < Number(canonicalProduct.price)
        ? canonicalProduct.salePrice
        : undefined;
    const orderAmountInr = Number(canonicalSalePrice ?? canonicalProduct.price ?? 0);
    if (orderAmountInr <= 0) {
      return res.status(400).json({ success: false, error: "Product is free. Use free checkout flow." });
    }

    const FX_INR_PER_UNIT: Record<string, number> = {
      INR: 1,
      USD: 84,
      SGD: 63,
      AED: 22.9,
      GBP: 106,
      EUR: 91,
      AUD: 55,
      CAD: 61,
    };
    const requestedCurrency = String(currency || "INR").trim().toUpperCase();
    const safeCurrency = FX_INR_PER_UNIT[requestedCurrency] ? requestedCurrency : "INR";
    const convertedOrderAmount =
      safeCurrency === "INR"
        ? Math.round(orderAmountInr)
        : Math.max(1, Math.round(orderAmountInr / FX_INR_PER_UNIT[safeCurrency]));

    const creds = await resolveRazorpayCredentials(businessId);
    if (!creds || !creds.client) {
      const bData = businessId ? await readPublicDoc(["businesses"], businessId) : null;
      const upiFallback = buildUpiPayFallback(bData, orderAmountInr, `DigitalOrder_${itemId}`);
      if (upiFallback) {
        return res.json({
          success: true,
          ...upiFallback,
          amount: Math.round(orderAmountInr * 100),
          currency: "INR",
          settlementMode: "upi_fallback",
        });
      }
      return res.status(503).json({
        success: false,
        error: "Razorpay is not configured on the server. Online payments are currently unavailable.",
      });
    }

    const grossAmountPaise = Math.round(convertedOrderAmount * 100);
    const routeTransfers =
      creds.source === "route"
        ? buildZeroCommissionRouteTransfer(grossAmountPaise, safeCurrency, creds.linkedAccountId)
        : undefined;

    const rzpOrderPayload: any = {
      amount: grossAmountPaise,
      currency: safeCurrency,
      receipt: `digi_${Date.now()}`,
      notes: {
        itemId: itemId || "",
        businessId: businessId || "",
        customerName: (customerName || "").slice(0, 60),
        localOrderId: orderId ? String(orderId) : "",
        type: "digital_product",
        baseAmountInr: String(orderAmountInr),
        settlementMode: routeTransfers ? "route_zero_commission" : creds.source,
      },
    };
    if (routeTransfers) {
      rzpOrderPayload.transfers = routeTransfers;
    }

    const rzpOrder = await creds.client.orders.create(rzpOrderPayload);

    res.json({
      success: true,
      id: rzpOrder.id,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: creds.keyId,
      settlementMode: routeTransfers ? "route" : creds.source,
      platformCommissionPercent: 0,
    });
  } catch (err: any) {
    const rzpDesc = err?.error?.description || err?.message || "";
    console.error("[Razorpay] Digital order creation failed:", rzpDesc || err);
    const isAuthFailure = rzpDesc.toLowerCase().includes("authentication failed");
    const clientMsg = isAuthFailure
      ? "Payment gateway authentication failed. Please check active Razorpay API keys in Admin / Store Settings."
      : (rzpDesc || "Failed to create digital payment order.");
    res.status(500).json({ success: false, error: clientMsg });
  }
});

// 3b. Verify Digital Payment & Grant Access Token (FAIL-CLOSED)
app.post("/api/digital/verify-payment", paymentLimiter, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      itemId,
      businessId,
      localOrderId,
    } = req.body;
    
    if (!razorpay_signature || !razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({
        success: false,
        error: "Missing required payment verification details.",
      });
    }

    const creds = await resolveRazorpayCredentials(businessId);
    const secret = creds?.keySecret || RAZORPAY_KEY_SECRET;

    // STRICT FAIL-CLOSED: if secret is missing, never treat payment as verified
    if (!secret || !creds?.client) {
      return res.status(500).json({
        success: false,
        error: "Payment verification service is unavailable. Server secret is not configured.",
      });
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!timingSafeCompare(generatedSignature, razorpay_signature)) {
      return res.status(400).json({
        success: false,
        error: "Invalid payment signature verification failed.",
      });
    }

    // Resolve authoritative order notes to bind exact product and business
    let authoritativeItemId = itemId;
    let authoritativeBusinessId = businessId;
    let authoritativeLocalOrderId = localOrderId;

    try {
      const rzpOrder = await creds.client.orders.fetch(razorpay_order_id);
      if (!rzpOrder || !rzpOrder.notes) {
        return res.status(502).json({
          success: false,
          error: "Could not verify authoritative order binding with payment gateway.",
        });
      }
      if (rzpOrder.notes.itemId) authoritativeItemId = rzpOrder.notes.itemId;
      if (rzpOrder.notes.businessId) authoritativeBusinessId = rzpOrder.notes.businessId;
      if (rzpOrder.notes.localOrderId && !authoritativeLocalOrderId) {
        authoritativeLocalOrderId = rzpOrder.notes.localOrderId;
      }
    } catch (orderFetchErr) {
      console.error("[Razorpay] Failed to fetch authoritative order notes:", orderFetchErr);
      return res.status(502).json({
        success: false,
        error: "Unable to confirm order details with payment gateway. Please try again.",
      });
    }

    // A valid payment for Product A or Business A must never unlock Product B or Business B
    if (itemId && authoritativeItemId && itemId !== authoritativeItemId) {
      return res.status(403).json({
        success: false,
        error: "Security validation error: Payment was created for a different product.",
      });
    }
    if (businessId && authoritativeBusinessId && businessId !== authoritativeBusinessId) {
      return res.status(403).json({
        success: false,
        error: "Security validation error: Payment belongs to a different business.",
      });
    }

    // Resolve authoritative product asset from canonical database
    const canonicalProduct = await resolveCanonicalProduct(authoritativeBusinessId, authoritativeItemId);
    if (!canonicalProduct) {
      return res.status(404).json({
        success: false,
        error: "Payment verified, but requested product was not found in catalog.",
      });
    }

    const canonicalFileUrl = canonicalProduct.digitalFileUrl || canonicalProduct.fileUrl;
    if (!canonicalFileUrl) {
      return res.status(400).json({
        success: false,
        error: "Digital asset not configured for this product.",
      });
    }

    const canonicalFileName = canonicalProduct.digitalFileName || canonicalProduct.fileName || canonicalProduct.name || "download";
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 mins
    const resolvedOrderId = authoritativeLocalOrderId || razorpay_order_id;
    const token = generateDownloadToken({
      itemId: authoritativeItemId || itemId || "item",
      orderId: resolvedOrderId,
      fileUrl: canonicalFileUrl,
      fileName: canonicalFileName,
      expiresAt,
    });

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers.host || `localhost:${PORT}`;
    const downloadUrl = `${protocol}://${host}/api/digital/download?token=${encodeURIComponent(token)}`;

    // Update the payment status & digital delivery URL in DB
    await updateOrderPayment(
      authoritativeBusinessId,
      resolvedOrderId,
      razorpay_payment_id,
      razorpay_signature,
      {
        digitalAccessUrl: downloadUrl,
        razorpayOrderId: razorpay_order_id,
      }
    );

    if (authoritativeBusinessId) {
      await createServerNotification(authoritativeBusinessId, {
        type: "digital_product",
        title: "Digital Product Sold",
        message: `${req.body.customerName || "Customer"} purchased "${canonicalProduct.name}" for ₹${Number(canonicalProduct.salePrice ?? canonicalProduct.price ?? 0)}.`,
        link: "/dashboard/orders",
        entityType: "digital_product",
        entityId: authoritativeItemId || itemId,
        idempotencyKey: `digi_sale_${razorpay_order_id}_${razorpay_payment_id}`,
        metadata: {
          itemId: authoritativeItemId || itemId,
          productName: canonicalProduct.name,
          paymentId: razorpay_payment_id,
          orderId: resolvedOrderId,
          customerName: req.body.customerName,
        }
      });
    }

    res.json({
      success: true,
      downloadUrl,
      token,
      expiresAt,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3b-3. Public Order Creation Endpoint - STRICT SERVER-AUTHORITATIVE & TRANSACTIONAL
const orderCreationLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 40, message: "Too many order requests. Please try again shortly." });

app.post("/api/orders/create-public", orderCreationLimiter, async (req, res) => {
  try {
    const { businessId, orderData } = req.body;
    if (!businessId || typeof businessId !== "string" || !orderData || typeof orderData !== "object") {
      return res.status(400).json({ success: false, error: "Missing required businessId or orderData" });
    }

    const rawItems = Array.isArray(orderData.items) ? orderData.items : [];
    if (rawItems.length === 0) {
      return res.status(400).json({ success: false, error: "Order must contain at least one item." });
    }

    if (rawItems.length > 50) {
      return res.status(400).json({ success: false, error: "Order exceeds maximum allowed item variety." });
    }

    // Verify business exists and is operational
    const bizData = await readPublicDoc(["businesses"], businessId);
    if (!bizData) {
      return res.status(404).json({ success: false, error: "Business not found" });
    }
    if (bizData.status === "suspended" || bizData.status === "inactive" || bizData.status === "deleted") {
      return res.status(403).json({ success: false, error: "This storefront is temporarily closed or unavailable." });
    }

    const modules = bizData.modules || {};
    const isCreator = bizData.profileType === "creator" || bizData.storeType === "creator" || bizData.type === "digital_creator";
    const allowsOrders = modules.cart_ordering || modules.products || modules.menu || modules.table_delivery || modules.digital_products || modules.digitalProducts || (isCreator && modules.cart_ordering);
    if (!allowsOrders) {
      return res.status(403).json({ success: false, error: "Online ordering is not enabled for this business." });
    }

    // Idempotency: Prevent duplicate order generation on network retry
    const clientProvidedId = orderData.idempotencyKey || (typeof orderData.id === "string" ? orderData.id : null);
    if (clientProvidedId && typeof clientProvidedId === "string") {
      try {
        const existingOrderSnap = await adminDb.collection("businesses").doc(businessId).collection("orders").doc(clientProvidedId).get();
        if (existingOrderSnap.exists) {
          console.log(`[Order Deduplication] Returning existing order for idempotencyKey: ${clientProvidedId}`);
          return res.json({ success: true, order: existingOrderSnap.data(), deduplicated: true });
        }
      } catch (dedupErr) {
        // Non-blocking
      }
    }

    // Optional Coupon resolution from authoritative business offers
    let authoritativeDiscount = 0;
    const requestedCoupon = typeof orderData.couponCode === "string" ? orderData.couponCode.trim().toUpperCase() : null;
    let appliedOfferRecord: any = null;

    if (requestedCoupon) {
      try {
        let offerDocs: any[] = [];
        try {
          const offersSnap = await adminDb.collection("businesses").doc(businessId).collection("offers").limit(50).get();
          offerDocs = offersSnap.docs.map((d) => d.data());
        } catch {
          const offersSnap = await getDocs(query(collection(serverDb, "businesses", businessId, "offers"), limit(50)));
          offerDocs = offersSnap.docs.map((d) => d.data());
        }
        const now = Date.now();
        for (const offer of offerDocs) {
          if (
            offer.isActive !== false &&
            offer.code &&
            String(offer.code).trim().toUpperCase() === requestedCoupon
          ) {
            const startDate = offer.startDate ? new Date(offer.startDate).getTime() : 0;
            const endDate = offer.endDate ? new Date(offer.endDate).getTime() : Infinity;
            if (now >= startDate && now <= endDate) {
              appliedOfferRecord = offer;
              break;
            }
          }
        }
      } catch (couponErr) {
        console.warn("[Order Creation] Coupon resolution notice:", couponErr);
      }
    }

    const ordersCol = adminDb.collection("businesses").doc(businessId).collection("orders");
    const orderDocRef = clientProvidedId && /^[a-zA-Z0-9_\-]+$/.test(clientProvidedId)
      ? ordersCol.doc(clientProvidedId)
      : ordersCol.doc();

    const orderId = orderDocRef.id;
    const orderNumber = "ORD-" + orderId.slice(-6).toUpperCase();
    const now = Date.now();

    // Execute Authoritative Stock & Pricing Transaction via Admin SDK
    const transactionalOrder = await adminDb.runTransaction(async (transaction) => {
      // Phase 1: Read all authoritative catalog items in the transaction
      const itemReads: { rawItem: any; itemRef: any; itemData: any }[] = [];

      for (const rawItem of rawItems) {
        if (!rawItem.itemId || typeof rawItem.itemId !== "string") {
          throw new Error("Invalid item structure in order payload.");
        }
        const itemRef = adminDb.collection("businesses").doc(businessId).collection("catalog").doc(rawItem.itemId);
        const itemSnap = await transaction.get(itemRef);

        if (!itemSnap.exists) {
          // Check alternate 'catalogue' collection spelling
          const altRef = adminDb.collection("businesses").doc(businessId).collection("catalogue").doc(rawItem.itemId);
          const altSnap = await transaction.get(altRef);
          if (!altSnap.exists) {
            throw new Error(`Item ${rawItem.itemId} is not available in this business catalog.`);
          }
          itemReads.push({ rawItem, itemRef: altRef, itemData: altSnap.data() });
        } else {
          itemReads.push({ rawItem, itemRef, itemData: itemSnap.data() });
        }
      }

      // Phase 2: Compute Authoritative Subtotal & Verify Stock
      let subtotal = 0;
      const validatedItems: any[] = [];
      const stockUpdates: { itemRef: any; newStock: number }[] = [];

      for (const { rawItem, itemRef, itemData } of itemReads) {
        if (itemData.isActive === false || itemData.available === false) {
          throw new Error(`Item "${itemData.name || rawItem.itemId}" is currently unavailable.`);
        }

        const qty = Math.floor(Number(rawItem.quantity));
        if (!qty || qty <= 0 || qty > 100) {
          throw new Error(`Invalid quantity (${rawItem.quantity}) for item "${itemData.name}".`);
        }

        // Authoritative base price (matches resolveProductPricing on client)
        const basePriceNum = Number(itemData.price ?? 0);
        const salePriceNum = itemData.salePrice !== undefined && itemData.salePrice !== null ? Number(itemData.salePrice) : NaN;
        let authoritativeUnitPrice = itemData.isFree
          ? 0
          : itemData.mrpPrice !== undefined && itemData.mrpPrice !== null
          ? basePriceNum
          : !isNaN(salePriceNum) && salePriceNum > 0 && basePriceNum > 0
          ? Math.min(basePriceNum, salePriceNum)
          : !isNaN(salePriceNum) && salePriceNum > 0
          ? salePriceNum
          : basePriceNum;

        // Variant price override if variantId or variantName is requested
        let selectedVariantName: string | undefined = undefined;
        if ((rawItem.variantId || rawItem.variantName) && Array.isArray(itemData.variants)) {
          const cleanReqVarName = String(rawItem.variantName || "").replace(/^Size:\s*/i, "").trim().toLowerCase();
          const matchedVariant = itemData.variants.find(
            (v: any) =>
              (rawItem.variantId && v.id === rawItem.variantId) ||
              (rawItem.variantName && (v.name === rawItem.variantName || String(v.name || "").replace(/^Size:\s*/i, "").trim().toLowerCase() === cleanReqVarName))
          );
          if (matchedVariant) {
            selectedVariantName = matchedVariant.name;
            if (typeof matchedVariant.price === "number" && matchedVariant.price >= 0) {
              authoritativeUnitPrice = matchedVariant.price;
            }
          }
        }

        // Authoritative addon price accumulation
        let authoritativeAddonsTotal = 0;
        const validatedAddons: any[] = [];
        if (Array.isArray(rawItem.addons) && Array.isArray(itemData.addons)) {
          for (const requestedAddon of rawItem.addons) {
            const canonicalAddon = itemData.addons.find((a: any) => a.name === requestedAddon.name);
            if (canonicalAddon && typeof canonicalAddon.price === "number") {
              authoritativeAddonsTotal += Math.max(0, canonicalAddon.price);
              validatedAddons.push({ name: canonicalAddon.name, price: canonicalAddon.price });
            }
          }
        }

        const itemTotal = (authoritativeUnitPrice + authoritativeAddonsTotal) * qty;
        subtotal += itemTotal;

        // Inventory check and decrement
        if (typeof itemData.stockQuantity === "number") {
          if (itemData.stockQuantity < qty || itemData.inStock === false) {
            throw new Error(`Insufficient stock for "${itemData.name}". Only ${Math.max(0, itemData.stockQuantity)} remaining.`);
          }
          stockUpdates.push({
            itemRef,
            newStock: itemData.stockQuantity - qty,
          });
        }

        validatedItems.push({
          itemId: rawItem.itemId,
          name: itemData.name || rawItem.name || "Item",
          price: authoritativeUnitPrice,
          quantity: qty,
          variantId: rawItem.variantId || undefined,
          variantName: selectedVariantName || rawItem.variantName || undefined,
          addons: validatedAddons.length > 0 ? validatedAddons : undefined,
          image: itemData.image || itemData.coverImage || undefined,
          unit: itemData.unit || undefined,
        });
      }

      // Validate Minimum Order Value
      const minOrder = Number(bizData.minOrderValue || 0);
      if (minOrder > 0 && subtotal < minOrder) {
        throw new Error(`Minimum order value for this store is ₹${minOrder}. Your subtotal is ₹${subtotal}.`);
      }

      // Recompute Discount from verified offer
      if (appliedOfferRecord) {
        const minSpend = Number(appliedOfferRecord.minOrderAmount || appliedOfferRecord.minPurchase || 0);
        if (subtotal >= minSpend) {
          if (appliedOfferRecord.discountType === "percentage") {
            const val = Number(appliedOfferRecord.discountValue || 0);
            let calculated = Math.round((subtotal * val) / 100);
            if (appliedOfferRecord.maxDiscount && calculated > appliedOfferRecord.maxDiscount) {
              calculated = appliedOfferRecord.maxDiscount;
            }
            authoritativeDiscount = Math.max(0, Math.min(subtotal, calculated));
          } else {
            authoritativeDiscount = Math.max(0, Math.min(subtotal, Number(appliedOfferRecord.discountValue || 0)));
          }
        }
      }

      // Recompute Delivery Fee
      const orderType = ["delivery", "pickup", "dine_in", "digital"].includes(orderData.orderType)
        ? orderData.orderType
        : "delivery";
      
      const authoritativeDeliveryFee = orderType === "delivery" && Number(bizData.deliveryFee || 0) > 0
        ? Number(bizData.deliveryFee)
        : 0;

      // Recompute Tax
      const taxRate = Number(bizData.taxRate || bizData.taxPercent || 0);
      const taxableAmount = Math.max(0, subtotal - authoritativeDiscount);
      const authoritativeTax = taxRate > 0 ? Math.round((taxableAmount * taxRate) / 100) : 0;

      // Final Authoritative Total
      const authoritativeTotal = Math.max(0, subtotal - authoritativeDiscount + authoritativeDeliveryFee + authoritativeTax);

      // Phase 3: Execute Writes
      for (const { itemRef, newStock } of stockUpdates) {
        transaction.update(itemRef, {
          stockQuantity: newStock,
          inStock: newStock > 0,
          updatedAt: now,
        });
      }

      const paymentMethod = ["cod", "upi_on_delivery", "online", "cash_at_counter"].includes(orderData.paymentMethod)
        ? orderData.paymentMethod
        : "cod";

      // Server Invariant: Never allow an order to be paid or confirmed at creation time
      const finalStatus = paymentMethod === "online" ? "pending-verification" : "pending";
      const finalPaymentStatus = "pending";

      const finalOrder = {
        id: orderId,
        businessId,
        orderNumber,
        customerName: String(orderData.customerName || "Customer").trim().slice(0, 100),
        customerPhone: String(orderData.customerPhone || "").trim().slice(0, 20),
        customerWhatsApp: orderData.customerWhatsApp ? String(orderData.customerWhatsApp).trim().slice(0, 20) : undefined,
        customerEmail: orderData.customerEmail ? String(orderData.customerEmail).trim().slice(0, 100) : undefined,
        customerAddress: orderData.customerAddress ? String(orderData.customerAddress).trim().slice(0, 300) : undefined,
        customerCity: orderData.customerCity ? String(orderData.customerCity).trim().slice(0, 100) : undefined,
        customerPincode: orderData.customerPincode ? String(orderData.customerPincode).trim().slice(0, 20) : undefined,
        orderType,
        tableNumber: orderData.tableNumber ? String(orderData.tableNumber).slice(0, 20) : undefined,
        items: validatedItems,
        subtotal,
        deliveryFee: authoritativeDeliveryFee,
        discount: authoritativeDiscount,
        couponCode: appliedOfferRecord ? appliedOfferRecord.code : undefined,
        tax: authoritativeTax,
        total: authoritativeTotal,
        status: finalStatus,
        paymentMethod,
        paymentStatus: finalPaymentStatus,
        notes: orderData.notes ? String(orderData.notes).slice(0, 500) : undefined,
        idempotencyKey: clientProvidedId || undefined,
        createdAt: now,
        updatedAt: now,
      };

      transaction.set(orderDocRef, finalOrder);
      return finalOrder;
    });

    // Phase 4: Non-blocking Post-Transaction Operations (Customer Record & Merchant Notification)
    if (transactionalOrder.customerPhone) {
      try {
        const cleanPhone = String(transactionalOrder.customerPhone).replace(/\D/g, "");
        if (cleanPhone) {
          const custId = "cust_" + cleanPhone;
          const custRef = adminDb.collection("businesses").doc(businessId).collection("customers").doc(custId);
          const custSnap = await custRef.get();
          if (custSnap.exists) {
            const existing = custSnap.data() as any;
            await custRef.update({
              name: transactionalOrder.customerName || existing.name,
              whatsapp: transactionalOrder.customerWhatsApp || existing.whatsapp || transactionalOrder.customerPhone,
              email: transactionalOrder.customerEmail || existing.email,
              address: transactionalOrder.customerAddress || existing.address,
              totalOrders: (Number(existing.totalOrders) || 0) + 1,
              totalSpent: (Number(existing.totalSpent) || 0) + transactionalOrder.total,
              lastInteractionAt: now,
            });
          } else {
            await custRef.set({
              id: custId,
              businessId,
              name: transactionalOrder.customerName,
              phone: transactionalOrder.customerPhone,
              whatsapp: transactionalOrder.customerWhatsApp || transactionalOrder.customerPhone,
              email: transactionalOrder.customerEmail,
              address: transactionalOrder.customerAddress,
              totalOrders: 1,
              totalBookings: 0,
              totalSpent: transactionalOrder.total,
              firstInteractionAt: now,
              lastInteractionAt: now,
            });
          }
        }
      } catch (cErr) {
        console.warn("[Server Public Order] Customer record update note:", cErr);
      }
    }

    // Send Server Notification to Merchant
    await createServerNotification(businessId, {
      type: "order",
      title: "New Order Received",
      message: `You have a new ${transactionalOrder.orderType} order from ${transactionalOrder.customerName} for ₹${transactionalOrder.total}.`,
      link: "/dashboard/orders",
      entityType: "order",
      entityId: transactionalOrder.id,
      idempotencyKey: `order_create_${transactionalOrder.id}`,
      metadata: { orderId: transactionalOrder.id, orderNumber: transactionalOrder.orderNumber },
    });

    return res.json({
      success: true,
      order: transactionalOrder,
    });
  } catch (err: any) {
    console.error("[Server Public Order Error]:", err?.message || err);
    return res.status(400).json({ success: false, error: err.message || "Failed to create public order." });
  }
});

// 3c. Create Physical Order (Razorpay) - AUTHORITATIVE
app.post("/api/orders/create-rzp", paymentLimiter, async (req, res) => {
  try {
    const { businessId, orderId, currency = "INR" } = req.body;
    
    if (!orderId) return res.status(400).json({ error: "Missing orderId" });

    // Resolve authoritative amount from canonical order in database
    const canonicalOrder = await resolveCanonicalOrder(businessId, orderId);
    if (!canonicalOrder) {
      return res.status(404).json({ error: "Order record not found in system." });
    }

    const orderAmount = Number(canonicalOrder.total);
    if (!orderAmount || orderAmount <= 0) {
      return res.status(400).json({ error: "Invalid order amount in official record." });
    }

    const creds = await resolveRazorpayCredentials(businessId);
    if (!creds || !creds.client) {
      const bData = businessId ? await readPublicDoc(["businesses"], businessId) : null;
      const upiFallback = buildUpiPayFallback(bData, orderAmount, `Order_${orderId}`);
      if (upiFallback) {
        return res.json({
          success: true,
          ...upiFallback,
          amount: Math.round(orderAmount * 100),
          currency: "INR",
          settlementMode: "upi_fallback",
        });
      }
      return res.status(503).json({ error: "Razorpay not configured on server." });
    }

    const orderCurrency = String(currency || "INR").trim().toUpperCase() || "INR";
    const grossAmountPaise = Math.round(orderAmount * 100);
    const routeTransfers =
      creds.source === "route"
        ? buildZeroCommissionRouteTransfer(grossAmountPaise, orderCurrency, creds.linkedAccountId)
        : undefined;

    const rzpOrderPayload: any = {
      amount: grossAmountPaise,
      currency: orderCurrency,
      receipt: orderId,
      notes: {
        businessId: businessId || "",
        customerName: canonicalOrder.customerName || "",
        type: "physical_order",
        localOrderId: orderId,
        settlementMode: routeTransfers ? "route_zero_commission" : creds.source,
      },
    };
    if (routeTransfers) {
      rzpOrderPayload.transfers = routeTransfers;
    }

    const rzpOrder = await creds.client.orders.create(rzpOrderPayload);

    res.json({
      success: true,
      rzpOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: creds.keyId,
      settlementMode: routeTransfers ? "route" : creds.source,
      platformCommissionPercent: 0,
    });
  } catch (err: any) {
    const rzpDesc = err?.error?.description || err?.message || "";
    console.error("[Razorpay] Physical order creation failed:", rzpDesc || err);
    const isAuthFailure = rzpDesc.toLowerCase().includes("authentication failed");
    const clientMsg = isAuthFailure
      ? "Payment gateway authentication failed. Please check active Razorpay API keys in Admin / Store Settings."
      : (rzpDesc || "Failed to create physical order payment.");
    res.status(500).json({ error: clientMsg });
  }
});

// 3d. Verify Physical Payment
app.post("/api/orders/verify-payment", paymentLimiter, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, businessId, localOrderId } = req.body;
    
    const creds = await resolveRazorpayCredentials(businessId);
    const secret = creds?.keySecret || RAZORPAY_KEY_SECRET;

    if (!secret) return res.status(500).json({ error: "Secret missing" });
    if (!razorpay_signature || !razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ error: "Missing required payment verification parameters." });
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!timingSafeCompare(generatedSignature, razorpay_signature)) {
      return res.status(400).json({ error: "Signature mismatch" });
    }

    // Resolve authoritative order notes from Razorpay to prevent cross-business or cross-order payment binding
    let authoritativeOrderId = localOrderId;
    let authoritativeBusinessId = businessId;

    try {
      const rzpOrder = await creds.client.orders.fetch(razorpay_order_id);
      if (!rzpOrder || !rzpOrder.notes) {
        return res.status(502).json({ error: "Could not verify authoritative order binding with payment gateway." });
      }
      if (rzpOrder.notes.localOrderId) authoritativeOrderId = rzpOrder.notes.localOrderId;
      if (rzpOrder.notes.businessId) authoritativeBusinessId = rzpOrder.notes.businessId;
    } catch (orderFetchErr) {
      console.error("[Razorpay] Failed to fetch authoritative physical order notes:", orderFetchErr);
      return res.status(502).json({ error: "Unable to confirm order details with payment gateway. Please try again." });
    }

    if (localOrderId && authoritativeOrderId && localOrderId !== authoritativeOrderId) {
      return res.status(403).json({ error: "Security validation failed: Payment was created for a different order." });
    }
    if (businessId && authoritativeBusinessId && businessId !== authoritativeBusinessId) {
      return res.status(403).json({ error: "Security validation failed: Payment belongs to a different business." });
    }

    // Update order in Firestore
    const orderIdToUpdate = authoritativeOrderId || razorpay_order_id;
    const success = await updateOrderPayment(authoritativeBusinessId, orderIdToUpdate, razorpay_payment_id, razorpay_signature);

    if (success) {
      res.json({ success: true });
    } else {
      res.status(500).json({ error: "Failed to update order status in database" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3e. Razorpay Route — Connect Creator/Vendor Bank Account (0% PageBee Commission)
app.post("/api/razorpay/route/connect-bank", paymentLimiter, verifyAuth, async (req: any, res: express.Response) => {
  try {
    const uid = String(req.user?.uid || "").trim();
    const {
      businessId,
      accountHolderName,
      accountNumber,
      confirmAccountNumber,
      ifscCode,
      panNumber,
      accountType,
    } = req.body || {};

    const cleanBizId = String(businessId || "").trim();
    if (!cleanBizId) {
      return res.status(400).json({ success: false, error: "Business ID is required." });
    }

    const bData = await readPublicDoc(["businesses"], cleanBizId);
    if (!bData) {
      return res.status(404).json({ success: false, error: "Business profile not found." });
    }

    const isAdmin = await isDecodedAdminUser(req.user);
    if (!isAdmin && (!bData.ownerId || String(bData.ownerId) !== uid)) {
      return res.status(403).json({
        success: false,
        error: "Forbidden: You do not have permission to update bank settlement details for this business.",
      });
    }

    const cleanHolder = String(accountHolderName || "").trim().replace(/\s+/g, " ");
    const cleanAccNo = String(accountNumber || "").replace(/\s+/g, "").trim();
    const cleanConfirmAccNo = String(confirmAccountNumber || "").replace(/\s+/g, "").trim();
    const cleanIfsc = String(ifscCode || "").replace(/\s+/g, "").toUpperCase().trim();
    const cleanPan = String(panNumber || "").replace(/\s+/g, "").toUpperCase().trim();
    const cleanAccType: "savings" | "current" =
      String(accountType || "savings").toLowerCase() === "current" ? "current" : "savings";

    if (cleanHolder.length < 2 || cleanHolder.length > 100) {
      return res.status(400).json({ success: false, error: "Please enter a valid Account Holder Name (as per bank passbook)." });
    }
    if (!/^\d{9,18}$/.test(cleanAccNo)) {
      return res.status(400).json({ success: false, error: "Bank Account Number must be 9 to 18 digits." });
    }
    if (cleanAccNo !== cleanConfirmAccNo) {
      return res.status(400).json({ success: false, error: "Bank Account Number and Confirm Account Number do not match." });
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      return res.status(400).json({ success: false, error: "Invalid IFSC Code. Must be 11 characters (e.g., HDFC0001234)." });
    }
    if (cleanPan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      return res.status(400).json({ success: false, error: "Invalid PAN Number format. Must be 10 characters (e.g., ABCDE1234F)." });
    }

    const maskedAccountNumber = `••••${cleanAccNo.slice(-4)}`;
    const panMasked = cleanPan ? `•••••${cleanPan.slice(-4)}` : undefined;

    // Resolve platform Razorpay credentials (NEVER use business's custom keys for Route linked account creation)
    const plat = await resolvePlatformRazorpayConfig();
    const platKeyId = plat.keyId || RAZORPAY_KEY_ID;
    const platKeySecret = plat.keySecret || RAZORPAY_KEY_SECRET;

    if (!platKeyId || !platKeySecret) {
      return res.status(400).json({
        success: false,
        code: "PLATFORM_KEYS_MISSING",
        error: "Platform Razorpay Live keys are not configured yet. Please configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment or Master Admin -> Payments.",
      });
    }

    const contactEmail = String(bData.email || req.user?.email || "").trim() || `merchant-${cleanBizId.slice(0, 8)}@pagebee.in`;
    const rawPhone = String(bData.phone || bData.whatsapp || "").replace(/\D/g, "");
    const contactPhone = rawPhone.length >= 10 ? rawPhone.slice(-10) : "9999999999";
    const legalBusinessName = String(bData.name || cleanHolder).trim().slice(0, 100);
    const businessTypeLabel = bData.profileType === "creator" ? "individual" : "proprietorship";

    const routePayload: Record<string, any> = {
      email: contactEmail,
      phone: contactPhone,
      type: "route",
      reference_id: `pb_${cleanBizId}`.slice(0, 40),
      legal_business_name: legalBusinessName,
      business_type: businessTypeLabel,
      contact_name: cleanHolder,
      profile: {
        category: "ecommerce",
        subcategory: bData.profileType === "creator" ? "digital_goods" : "retail",
        addresses: {
          registered: {
            street1: String(bData.address || bData.city || "India").slice(0, 100),
            street2: String(bData.city || "India").slice(0, 100),
            city: String(bData.city || "Hyderabad").slice(0, 50),
            state: "Telangana",
            postal_code: "500001",
            country: "IN",
          },
        },
      },
      legal_info: cleanPan ? { pan: cleanPan } : undefined,
      bank_account: {
        name: cleanHolder,
        account_number: cleanAccNo,
        ifsc: cleanIfsc,
        account_type: cleanAccType,
      },
    };

    const basicAuth = Buffer.from(`${platKeyId}:${platKeySecret}`).toString("base64");
    const rzpResp = await fetch("https://api.razorpay.com/v2/accounts", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(routePayload),
      signal: AbortSignal.timeout(12000),
    });

    const rzpBody: any = await rzpResp.json().catch(() => ({}));

    if (!rzpResp.ok || !rzpBody?.id) {
      const desc = String(
        rzpBody?.error?.description ||
          rzpBody?.error?.reason ||
          rzpBody?.message ||
          `Razorpay Route returned status ${rzpResp.status}`
      );
      const lower = desc.toLowerCase();
      const isRouteDisabled =
        rzpResp.status === 403 ||
        lower.includes("not enabled") ||
        lower.includes("route") ||
        lower.includes("access denied") ||
        lower.includes("feature") ||
        lower.includes("unauthorized") ||
        lower.includes("permission");

      console.warn(`[Razorpay Route] connect-bank rejected for ${cleanBizId} (HTTP ${rzpResp.status}): ${desc}`);

      return res.status(isRouteDisabled ? 400 : 502).json({
        success: false,
        code: isRouteDisabled ? "ROUTE_NOT_ENABLED" : "RAZORPAY_ROUTE_ERROR",
        error: isRouteDisabled
          ? `Razorpay Route is not enabled on the platform Razorpay account yet (${desc}). Enable "Route" in your Razorpay Dashboard under Account & Settings -> Features, or continue using your UPI Instant Payment Details / Custom Razorpay Keys in the meantime.`
          : desc,
      });
    }

    const linkedAccountId = String(rzpBody.id).trim();
    const now = Date.now();
    const routeBankSettlement = {
      routeAccountId: linkedAccountId,
      accountHolderName: cleanHolder,
      maskedAccountNumber,
      ifscCode: cleanIfsc,
      accountType: cleanAccType,
      ...(panMasked ? { panMasked } : {}),
      routeStatus: "connected" as const,
      routeMessage: "Connected via Razorpay Route (0% PageBee commission).",
      updatedAt: now,
    };

    if (!adminDb) {
      return res.status(503).json({
        success: false,
        code: "ADMIN_DB_UNAVAILABLE",
        error: "Server database write is currently unavailable. Linked account was created but could not be saved automatically. Please contact support with reference ID.",
        routeAccountId: linkedAccountId,
      });
    }

    // Store ONLY non-sensitive display metadata & acc_... ID (never raw full bank account or full PAN)
    await adminDb
      .collection("businesses")
      .doc(cleanBizId)
      .set(
        {
          razorpayLinkedAccountId: linkedAccountId,
          routeAccountId: linkedAccountId,
          routeBankSettlement,
          updatedAt: now,
        },
        { merge: true }
      );

    return res.json({
      success: true,
      routeAccountId: linkedAccountId,
      razorpayLinkedAccountId: linkedAccountId,
      routeBankSettlement,
      message: "Bank account connected for 0% commission direct settlement!",
    });
  } catch (err: any) {
    console.error("[Razorpay Route] connect-bank error:", err?.message || "Unexpected error");
    return res.status(500).json({
      success: false,
      error: "Failed to connect bank account for direct settlement. Please verify your details and try again.",
    });
  }
});

// 3f. Razorpay Route — Disconnect Bank Account (clears acc_... link cleanly)
app.post("/api/razorpay/route/disconnect-bank", paymentLimiter, verifyAuth, async (req: any, res: express.Response) => {
  try {
    const uid = String(req.user?.uid || "").trim();
    const cleanBizId = String(req.body?.businessId || "").trim();
    if (!cleanBizId) {
      return res.status(400).json({ success: false, error: "Business ID is required." });
    }

    const bData = await readPublicDoc(["businesses"], cleanBizId);
    if (!bData) {
      return res.status(404).json({ success: false, error: "Business profile not found." });
    }

    const isAdmin = await isDecodedAdminUser(req.user);
    if (!isAdmin && (!bData.ownerId || String(bData.ownerId) !== uid)) {
      return res.status(403).json({ success: false, error: "Forbidden." });
    }

    if (!adminDb) {
      return res.status(503).json({
        success: false,
        error: "Server database write is currently unavailable. Please try again later.",
      });
    }

    const now = Date.now();
    const nextSettlement = {
      routeStatus: "disconnected" as const,
      updatedAt: now,
    };

    await adminDb
      .collection("businesses")
      .doc(cleanBizId)
      .set(
        {
          razorpayLinkedAccountId: "",
          routeAccountId: "",
          routeBankSettlement: nextSettlement,
          updatedAt: now,
        },
        { merge: true }
      );

    return res.json({
      success: true,
      routeBankSettlement: nextSettlement,
      message: "Direct bank settlement disconnected.",
    });
  } catch (err: any) {
    console.error("[Razorpay Route] disconnect-bank error:", err?.message || "Unexpected error");
    return res.status(500).json({ success: false, error: "Failed to disconnect bank settlement." });
  }
});

// 3g. Unified Customer Checkout Order Creation (Priority 1: Custom Keys -> Priority 2: Route 0% Fee -> Priority 3: UPI Fallback)
app.post("/api/razorpay/create-order", paymentLimiter, async (req, res) => {
  try {
    const {
      businessId,
      orderId,
      itemId,
      eventId,
      bookingId,
      passPlanId,
      amountInr: rawAmountInr,
      currency = "INR",
      type = "order",
      customerName = "",
      receipt,
    } = req.body || {};

    const cleanBizId = String(businessId || "").trim();
    if (!cleanBizId) {
      return res.status(400).json({ success: false, error: "businessId is required." });
    }

    // Resolve authoritative amount from Firestore whenever a canonical entity ID is supplied
    let orderAmountInr = 0;
    if (orderId) {
      const canonicalOrder = await resolveCanonicalOrder(cleanBizId, String(orderId));
      if (canonicalOrder?.total && Number(canonicalOrder.total) > 0) {
        orderAmountInr = Number(canonicalOrder.total);
      }
    }
    if (orderAmountInr <= 0 && itemId) {
      const canonicalProduct = await resolveCanonicalProduct(cleanBizId, String(itemId));
      if (canonicalProduct) {
        const sale =
          typeof canonicalProduct.salePrice === "number" &&
          canonicalProduct.salePrice >= 0 &&
          canonicalProduct.salePrice < Number(canonicalProduct.price)
            ? canonicalProduct.salePrice
            : undefined;
        orderAmountInr = Number(sale ?? canonicalProduct.price ?? 0);
      }
    }
    if (orderAmountInr <= 0 && passPlanId) {
      const planDoc = await readPublicDoc(["businesses", cleanBizId, "membershipPlans"], String(passPlanId));
      if (planDoc?.price && Number(planDoc.price) > 0) {
        orderAmountInr = Number(planDoc.price);
      }
    }
    if (orderAmountInr <= 0 && eventId) {
      const eventDoc = await readPublicDoc(["businesses", cleanBizId, "events"], String(eventId));
      if (eventDoc?.ticketPrice && Number(eventDoc.ticketPrice) > 0) {
        orderAmountInr = Number(eventDoc.ticketPrice);
      } else if (eventDoc?.price && Number(eventDoc.price) > 0) {
        orderAmountInr = Number(eventDoc.price);
      }
    }
    if (orderAmountInr <= 0 && bookingId) {
      const bookingDoc = await readPublicDoc(["businesses", cleanBizId, "bookings"], String(bookingId));
      if (bookingDoc?.amount && Number(bookingDoc.amount) > 0) {
        orderAmountInr = Number(bookingDoc.amount);
      }
    }
    if (orderAmountInr <= 0) {
      const fallbackAmt = Number(rawAmountInr);
      if (Number.isFinite(fallbackAmt) && fallbackAmt > 0 && fallbackAmt <= 5000000) {
        orderAmountInr = fallbackAmt;
      }
    }

    if (!Number.isFinite(orderAmountInr) || orderAmountInr <= 0) {
      return res.status(400).json({ success: false, error: "A valid positive payment amount is required." });
    }

    const safeCurrency = String(currency || "INR").trim().toUpperCase() === "INR" ? "INR" : String(currency).trim().toUpperCase();
    const creds = await resolveRazorpayCredentials(cleanBizId);

    // Priority 3: Clean UPI Instant Payment fallback
    if (!creds || !creds.client) {
      const bData = await readPublicDoc(["businesses"], cleanBizId);
      const upiFallback = buildUpiPayFallback(bData, orderAmountInr, `${type}_${orderId || itemId || Date.now()}`);
      if (upiFallback) {
        return res.json({
          success: true,
          ...upiFallback,
          amount: Math.round(orderAmountInr * 100),
          currency: "INR",
          settlementMode: "upi_fallback",
          platformCommissionPercent: 0,
        });
      }
      return res.status(503).json({
        success: false,
        error: "Online payment is not configured for this business yet.",
      });
    }

    const grossAmountPaise = Math.round(orderAmountInr * 100);
    // Priority 2: Platform Razorpay + Route transfer (0% PageBee commission, ~2.36% Razorpay gateway fee only)
    const routeTransfers =
      creds.source === "route"
        ? buildZeroCommissionRouteTransfer(grossAmountPaise, safeCurrency, creds.linkedAccountId)
        : undefined;

    const rzpOrderPayload: any = {
      amount: grossAmountPaise,
      currency: safeCurrency,
      receipt: String(receipt || orderId || `${type}_${Date.now()}`).slice(0, 40),
      notes: {
        businessId: cleanBizId,
        type: String(type || "order").slice(0, 40),
        localOrderId: orderId ? String(orderId).slice(0, 60) : "",
        itemId: itemId ? String(itemId).slice(0, 60) : "",
        customerName: String(customerName || "").slice(0, 60),
        settlementMode: routeTransfers ? "route_zero_commission" : creds.source,
      },
    };
    if (routeTransfers) {
      rzpOrderPayload.transfers = routeTransfers;
    }

    const rzpOrder = await creds.client.orders.create(rzpOrderPayload);

    return res.json({
      success: true,
      id: rzpOrder.id,
      orderId: rzpOrder.id,
      rzpOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: creds.keyId,
      settlementMode: routeTransfers ? "route" : creds.source,
      platformCommissionPercent: 0,
    });
  } catch (err: any) {
    const rzpDesc = err?.error?.description || err?.message || "";
    console.error("[Razorpay Unified] create-order failed:", rzpDesc || err);
    return res.status(500).json({
      success: false,
      error: rzpDesc || "Failed to create payment order.",
    });
  }
});

// 3a. Master Admin Payment Gateway Configuration (separates public keyId from private secrets)
app.get("/api/admin/payment-config", verifyAdminAuth, async (req, res) => {
  try {
    const plat = await resolvePlatformRazorpayConfig();
    return res.json({
      success: true,
      config: {
        keyId: plat.keyId,
        hasSecretConfigured: Boolean(plat.keySecret),
        hasWebhookSecretConfigured: Boolean(plat.webhookSecret),
        isEnabled: plat.isEnabled,
        isTestMode: plat.isTestMode,
        merchantName: plat.merchantName,
        merchantThemeColor: plat.merchantThemeColor,
        autoUpgradePlan: plat.autoUpgradePlan,
        currency: plat.currency,
        source: plat.source,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || "Failed to load payment gateway settings." });
  }
});

app.post("/api/admin/payment-config", verifyAdminAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const keyId = String(body.keyId || "").trim();
    const keySecret = String(body.keySecret || "").trim();
    const webhookSecret = String(body.webhookSecret || "").trim();
    const isEnabled = body.isEnabled !== false;
    const isTestMode = Boolean(body.isTestMode ?? keyId.startsWith("rzp_test_"));
    const merchantName = String(body.merchantName || "PageBee.in Business OS").trim();
    const merchantThemeColor = String(body.merchantThemeColor || "#14532D").trim();
    const autoUpgradePlan = body.autoUpgradePlan !== false;
    const currency = String(body.currency || "INR").trim().toUpperCase();

    if (isEnabled && !keyId) {
      return res.status(400).json({ success: false, error: "Razorpay Key ID is required when gateway is enabled." });
    }

    if (!adminDb) {
      return res.status(503).json({
        success: false,
        error: "Server admin database is not configured. Add FIREBASE_SERVICE_ACCOUNT or set RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET in server environment variables.",
      });
    }

    const existingSecretDoc = await readAdminSecretDoc("system_settings", "payment_secrets");
    const finalKeySecret = keySecret || String(existingSecretDoc?.keySecret || "").trim();
    const finalWebhookSecret = webhookSecret || String(existingSecretDoc?.webhookSecret || "").trim();

    const publicPayload = {
      keyId,
      isEnabled,
      isTestMode,
      merchantName,
      merchantThemeColor,
      autoUpgradePlan,
      currency,
      hasSecretConfigured: Boolean(finalKeySecret || process.env.RAZORPAY_KEY_SECRET),
      hasWebhookSecretConfigured: Boolean(finalWebhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET),
      updatedAt: Date.now(),
    };

    const secretPayload = {
      keySecret: finalKeySecret,
      webhookSecret: finalWebhookSecret,
      updatedAt: Date.now(),
    };

    await adminDb.collection("system_settings").doc("payment_config").set(publicPayload);
    await adminDb.collection("platform_settings").doc("payment_config").set(publicPayload);
    if (finalKeySecret || finalWebhookSecret) {
      await adminDb.collection("system_settings").doc("payment_secrets").set(secretPayload, { merge: true });
      await adminDb.collection("platform_settings").doc("payment_secrets").set(secretPayload, { merge: true });
    }

    return res.json({ success: true, config: publicPayload });
  } catch (err: any) {
    console.error("[Admin Payment Config] Save failed:", err);
    return res.status(500).json({ success: false, error: err?.message || "Failed to save Razorpay configuration." });
  }
});

app.post("/api/admin/payment-config/test", verifyAdminAuth, async (req, res) => {
  try {
    const plat = await resolvePlatformRazorpayConfig();
    if (!plat.keyId || !plat.keySecret) {
      return res.status(400).json({
        success: false,
        error: "Razorpay Key ID and Key Secret are required before testing the connection.",
      });
    }
    const testClient = new Razorpay({ key_id: plat.keyId, key_secret: plat.keySecret });
    await testClient.orders.all({ count: 1 });
    return res.json({
      success: true,
      mode: plat.keyId.startsWith("rzp_live_") ? "live" : "test",
      source: plat.source,
      message: `Connected to Razorpay (${plat.keyId.startsWith("rzp_live_") ? "LIVE" : "TEST"} mode).`,
    });
  } catch (err: any) {
    const desc = err?.error?.description || err?.message || "Razorpay authentication failed.";
    return res.status(400).json({ success: false, error: desc });
  }
});

async function resolveAuthoritativePricingPlan(planId: string): Promise<{ id: string; name: string; monthlyPrice: number; yearlyPrice?: number } | null> {
  const targetId = String(planId || "").trim();
  if (!targetId) return null;
  try {
    const direct = await readPublicDoc(["platform_pricing_plans"], targetId);
    if (direct && typeof direct.monthlyPrice === "number") {
      return {
        id: String(direct.id || targetId),
        name: String(direct.name || targetId),
        monthlyPrice: Number(direct.monthlyPrice),
        yearlyPrice: direct.yearlyPrice ? Number(direct.yearlyPrice) : undefined,
      };
    }
  } catch {}
  try {
    const tiers = await readPublicDoc(["system_settings"], "pricing_tiers");
    const list = Array.isArray(tiers?.plans) ? tiers.plans : [];
    const found = list.find((p: any) => String(p?.id || "").toLowerCase() === targetId.toLowerCase() || String(p?.name || "").toLowerCase() === targetId.toLowerCase());
    if (found && typeof found.monthlyPrice === "number") {
      return {
        id: String(found.id || targetId),
        name: String(found.name || targetId),
        monthlyPrice: Number(found.monthlyPrice),
        yearlyPrice: found.yearlyPrice ? Number(found.yearlyPrice) : undefined,
      };
    }
  } catch {}
  if (targetId.toLowerCase() === "plan_one_time_pass" || targetId.toLowerCase() === "one_time_pass") {
    return {
      id: "plan_one_time_pass",
      name: "One-Time Pass",
      monthlyPrice: 149,
    };
  }
  if (targetId.toLowerCase() === "plan_pro" || targetId.toLowerCase() === "pro") {
    return {
      id: "plan_pro",
      name: "PRO",
      monthlyPrice: 99,
      yearlyPrice: 999,
    };
  }
  return null;
}

// 3b-1. Create Platform Subscription Upgrade Razorpay Order (authoritative credentials & multi-currency pricing)
const DEFAULT_SERVER_MULTI_CURRENCY_PRICING: Record<string, { monthlyPrice: number; yearlyPrice: number }> = {
  INR: { monthlyPrice: 99, yearlyPrice: 999 },
  USD: { monthlyPrice: 5, yearlyPrice: 49 },
  SGD: { monthlyPrice: 7, yearlyPrice: 65 },
  AED: { monthlyPrice: 19, yearlyPrice: 179 },
  GBP: { monthlyPrice: 4, yearlyPrice: 39 },
  EUR: { monthlyPrice: 5, yearlyPrice: 45 },
  AUD: { monthlyPrice: 8, yearlyPrice: 75 },
  CAD: { monthlyPrice: 7, yearlyPrice: 65 },
};

async function resolveAuthoritativeMultiCurrencyPrice(
  currency: string,
  billingInterval: "monthly" | "yearly",
): Promise<number | null> {
  const code = String(currency || "INR").trim().toUpperCase();
  if (!DEFAULT_SERVER_MULTI_CURRENCY_PRICING[code]) return null;

  let entry = DEFAULT_SERVER_MULTI_CURRENCY_PRICING[code];
  try {
    const dbRef = adminDb || serverDb;
    if (adminDb) {
      const snap = await adminDb.collection("platform_pricing_plans").doc("pro_multi_currency").get();
      if (snap.exists) {
        const data: any = snap.data() || {};
        const docPrices = data.prices || data.currencies || data;
        const candidate = docPrices?.[code];
        if (candidate && typeof Number(candidate.monthlyPrice) === "number" && Number(candidate.monthlyPrice) > 0) {
          entry = {
            monthlyPrice: Number(candidate.monthlyPrice),
            yearlyPrice: Number(candidate.yearlyPrice) > 0 ? Number(candidate.yearlyPrice) : entry.yearlyPrice,
          };
        }
      }
    } else if (dbRef) {
      // client SDK fallback not needed when adminDb is configured; safely falls back to defaults
    }
  } catch (err) {
    console.warn("[MultiCurrency] Falling back to defaults:", err);
  }

  return billingInterval === "yearly" ? entry.yearlyPrice : entry.monthlyPrice;
}

app.post("/api/subscription/create-order", paymentLimiter, async (req, res) => {
  try {
    const { planId, billingInterval = "monthly", currency = "INR", businessId, customerName } = req.body || {};
    if (!planId) {
      return res.status(400).json({ error: "Missing planId for subscription checkout." });
    }

    const plan = await resolveAuthoritativePricingPlan(planId);
    if (!plan) {
      return res.status(404).json({ error: "Selected subscription plan was not found." });
    }

    const interval: "monthly" | "yearly" = billingInterval === "yearly" ? "yearly" : "monthly";
    const requestedCurrency = String(currency || "INR").trim().toUpperCase();
    const safeCurrency = DEFAULT_SERVER_MULTI_CURRENCY_PRICING[requestedCurrency] ? requestedCurrency : "INR";

    const basePlanAmount = interval === "yearly" && plan.yearlyPrice && plan.yearlyPrice > 0
      ? Number(plan.yearlyPrice)
      : Number(plan.monthlyPrice);

    if (!basePlanAmount || basePlanAmount <= 0) {
      return res.status(400).json({ error: "Selected plan does not require a paid checkout." });
    }

    // Authoritative price override from platform_pricing_plans/pro_multi_currency for Pro plan or non-INR checkout
    const isOneTimePass = plan.id.toLowerCase().includes("one_time_pass");
    const isProPlan =
      !isOneTimePass &&
      (String(plan.id || "").toLowerCase().includes("pro") ||
        String(plan.name || "").toLowerCase().includes("pro"));

    let authoritativeAmount = basePlanAmount;
    if (!isOneTimePass && (isProPlan || safeCurrency !== "INR")) {
      const configuredAmount = await resolveAuthoritativeMultiCurrencyPrice(safeCurrency, interval);
      if (configuredAmount && configuredAmount > 0) {
        authoritativeAmount = configuredAmount;
      }
    }

    const plat = await resolvePlatformRazorpayConfig();
    if (!plat.isEnabled) {
      return res.status(503).json({ error: "Razorpay payments are currently disabled by the platform admin." });
    }
    if (!plat.keyId || !plat.keySecret) {
      return res.status(503).json({
        error: "Razorpay gateway credentials are not configured yet. Please add Key ID and Key Secret in Master Admin -> Pricing -> Razorpay.",
      });
    }

    const instance = new Razorpay({
      key_id: plat.keyId,
      key_secret: plat.keySecret,
    });

    const order = await instance.orders.create({
      amount: Math.round(authoritativeAmount * 100),
      currency: safeCurrency,
      receipt: `sub_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      notes: {
        type: "subscription",
        planId: plan.id,
        planName: plan.name,
        billingInterval: interval,
        currency: safeCurrency,
        businessId: String(businessId || "unknown"),
        customerName: String(customerName || "Merchant"),
      },
    });

    return res.json({
      ...order,
      keyId: plat.keyId,
      planAmount: authoritativeAmount,
      currency: safeCurrency,
    });
  } catch (err: any) {
    const desc = err?.error?.description || err?.message || "Failed to create subscription order.";
    console.error("[Subscription Order Error]:", desc);
    return res.status(500).json({ error: desc });
  }
});

// 3b-2. Verify Platform Subscription Upgrade Payment (FAIL-CLOSED & Authoritative Mutation)
app.post("/api/subscription/verify-payment", paymentLimiter, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      businessId,
      planId,
      currency = "INR",
      businessName,
    } = req.body || {};

    const plat = await resolvePlatformRazorpayConfig();
    const keySecret = plat.keySecret;

    // STRICT FAIL-CLOSED: if secret is missing, never treat subscription as verified
    if (!keySecret) {
      console.error("[PAYMENT ERROR] Razorpay secret is not configured on server.");
      return res.status(503).json({
        success: false,
        error: "Subscription verification service unavailable: Razorpay secret is not configured on server.",
      });
    }

    if (!razorpay_signature || !razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({
        success: false,
        error: "Missing required subscription payment verification parameters.",
      });
    }

    const generatedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!timingSafeCompare(generatedSignature, razorpay_signature)) {
      console.error("[PAYMENT ERROR] Invalid subscription payment signature mismatch.");
      return res.status(400).json({
        success: false,
        error: "Invalid payment signature verification failed.",
      });
    }

    // Fetch authoritative order amount, plan, and business binding from Razorpay
    let authoritativeBusinessId = String(businessId || "unknown_merchant");
    let authoritativePlanId = String(planId || "plan_pro");
    let authoritativeAmount = 0;
    let authoritativeCurrency = String(currency || plat.currency || "INR");
    let durationDays = 30;

    if (!plat.keyId) {
      return res.status(500).json({ success: false, error: "Platform payment key configuration is missing." });
    }

    try {
      const instance = new Razorpay({ key_id: plat.keyId, key_secret: keySecret });
      const rzpOrder = await instance.orders.fetch(razorpay_order_id);
      if (!rzpOrder) {
        return res.status(502).json({ success: false, error: "Could not fetch authoritative subscription order from payment gateway." });
      }
      authoritativeAmount = Number(rzpOrder.amount || 0) / 100;
      authoritativeCurrency = String(rzpOrder.currency || authoritativeCurrency);
      const notes = (rzpOrder as any).notes || {};
      if (notes.businessId && notes.businessId !== "unknown") {
        if (businessId && businessId !== "guest_vendor" && businessId !== notes.businessId) {
          return res.status(403).json({ success: false, error: "Payment order belongs to a different business." });
        }
        authoritativeBusinessId = String(notes.businessId);
      }
      if (notes.planId) {
        authoritativePlanId = String(notes.planId);
      }
      if (notes.billingInterval === "yearly") {
        durationDays = 365;
      }
    } catch (fetchErr) {
      console.error("[PAYMENT] Failed to fetch authoritative Razorpay order:", fetchErr);
      return res.status(502).json({ success: false, error: "Unable to confirm subscription order with payment gateway. Please retry." });
    }

    // Deterministic idempotency key prevents replay from duplicating transactions or extending expiry twice
    const safePayId = String(razorpay_payment_id).replace(/[^a-zA-Z0-9_\-]/g, "_").slice(0, 80);
    const txId = `sub_pay_${safePayId}`;
    const transaction = {
      id: txId,
      businessId: authoritativeBusinessId,
      businessName: businessName || "PageBee.in Merchant",
      planId: authoritativePlanId,
      amount: authoritativeAmount,
      currency: authoritativeCurrency,
      status: "success",
      gateway: "razorpay",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      createdAt: Date.now(),
      receiptUrl: `https://pagebee.in/receipts/${txId}`,
    };

    let alreadyProcessed = false;
    if (adminDb) {
      const txRef = adminDb.collection("payment_transactions").doc(txId);
      try {
        await txRef.create(transaction);
        console.log(`[PAYMENT] Authoritative payment transaction recorded: ${txId}`);
      } catch (txErr: any) {
        if (txErr?.code === 6 || txErr?.code === "already-exists" || String(txErr?.message || "").includes("ALREADY_EXISTS")) {
          alreadyProcessed = true;
          const existingSnap = await txRef.get().catch(() => null);
          const existingTx = existingSnap?.exists ? existingSnap.data() : transaction;
          return res.json({
            success: true,
            verified: true,
            deduplicated: true,
            orderId: razorpay_order_id,
            paymentId: razorpay_payment_id,
            transaction: existingTx,
          });
        }
        console.error("[PAYMENT] Failed to record payment transaction:", txErr);
        return res.status(500).json({ success: false, error: "Failed to record subscription payment transaction." });
      }

      if (!alreadyProcessed && plat.autoUpgradePlan && authoritativeBusinessId && authoritativeBusinessId !== "guest_vendor" && authoritativeBusinessId !== "unknown_merchant" && authoritativeBusinessId !== "test_biz_admin") {
        try {
          const planSlug = authoritativePlanId.replace(/^plan_/i, "").toLowerCase();
          await adminDb.collection("businesses").doc(authoritativeBusinessId).update({
            subscriptionPlan: planSlug,
            subscriptionStatus: "active",
            subscriptionExpiry: Date.now() + durationDays * 24 * 60 * 60 * 1000,
            updatedAt: Date.now(),
          });
          console.log(`[SUBSCRIPTION] Business ${authoritativeBusinessId} upgraded to ${planSlug} (active)`);
        } catch (bizErr) {
          console.error(`[SUBSCRIPTION] Failed to update business ${authoritativeBusinessId}:`, bizErr);
        }
      }
    }

    return res.json({
      success: true,
      verified: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      transaction,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || "Verification failed." });
  }
});

// 3c. Resend / Refresh Digital Download Link (Canonical Entitlement Verification)
app.post("/api/digital/resend-link", downloadLimiter, async (req, res) => {
  try {
    const { orderId, businessId, itemId } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, error: "Order ID is required." });
    }

    // Verify canonical order from database
    const canonicalOrder = await resolveCanonicalOrder(businessId, orderId);
    if (!canonicalOrder) {
      return res.status(404).json({ success: false, error: "Order record not found." });
    }

    const isPaid =
      canonicalOrder.paymentStatus === "paid" ||
      canonicalOrder.status === "delivered" ||
      Number(canonicalOrder.total) === 0;

    if (!isPaid) {
      return res.status(403).json({
        success: false,
        error: "Order has not been verified as paid.",
      });
    }

    const resolvedItemId = itemId || canonicalOrder.items?.[0]?.itemId;
    const canonicalProduct = await resolveCanonicalProduct(businessId, resolvedItemId);
    if (!canonicalProduct) {
      return res.status(404).json({ success: false, error: "Product catalog item not found." });
    }

    const canonicalFileUrl = canonicalProduct.digitalFileUrl || canonicalProduct.fileUrl;
    if (!canonicalFileUrl) {
      return res.status(400).json({ success: false, error: "Digital file asset is not configured." });
    }

    const canonicalFileName = canonicalProduct.digitalFileName || canonicalProduct.fileName || canonicalProduct.name || "download";
    const expiresAt = Date.now() + 10 * 60 * 1000;
    const token = generateDownloadToken({
      itemId: resolvedItemId,
      orderId,
      fileUrl: canonicalFileUrl,
      fileName: canonicalFileName,
      expiresAt,
    });

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers.host || `localhost:${PORT}`;
    const downloadUrl = `${protocol}://${host}/api/digital/download?token=${encodeURIComponent(token)}`;

    res.json({
      success: true,
      downloadUrl,
      expiresAt,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Secure File Serving Endpoint (Restricted to Authorized Cloudinary / Storage Origins)
app.get("/api/digital/download", async (req, res) => {
  try {
    const token = req.query.token as string;
    if (!token) return res.status(400).send("Missing download token");

    const result = verifyDownloadToken(token);
    
    if (!result.valid) return res.status(403).send("Invalid or corrupted download token.");
    if (result.expired) return res.status(410).send("Download link has expired. Links are valid for 10 minutes.");
    
    const { fileUrl, fileName } = result.payload!;
    if (!fileUrl) return res.status(400).send("Missing file target URL.");

    // Validate origin against allowed storage providers to eliminate arbitrary SSRF proxying
    try {
      const parsedUrl = new URL(fileUrl);
      const isCloudinary = parsedUrl.hostname.endsWith(".cloudinary.com") || parsedUrl.hostname === "res.cloudinary.com";
      const isFirebase = parsedUrl.hostname.includes("firebasestorage.googleapis.com") || parsedUrl.hostname.includes("storage.googleapis.com");
      if (!isCloudinary && !isFirebase) {
        return res.status(403).send("Forbidden: Remote file origin is not authorized for delivery.");
      }
    } catch {
      return res.status(400).send("Malformed target URL in secure token.");
    }
    
    // Fetch file with timeout and size limit to protect serverless memory and latency
    const MAX_DOWNLOAD_BYTES = 100 * 1024 * 1024; // 100 MB
    const response = await fetch(fileUrl, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("Failed to retrieve file from storage bucket");

    const declaredLength = Number(response.headers.get("content-length") || 0);
    if (declaredLength > MAX_DOWNLOAD_BYTES) {
      return res.status(413).send("Requested file exceeds maximum direct download size.");
    }

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_DOWNLOAD_BYTES) {
      return res.status(413).send("Requested file exceeds maximum direct download size.");
    }
    const buffer = Buffer.from(arrayBuffer);

    // Sanitize filename to prevent header injection
    const rawSafeName = (fileName || "digital-product-download")
      .replace(/[\r\n"\\\/]+/g, "_")
      .trim()
      .slice(0, 120) || "digital-product-download";
    const safeFilename = encodeURIComponent(rawSafeName);
    const contentType = response.headers.get("content-type") || "application/octet-stream";

    res.setHeader("Content-Disposition", `attachment; filename="${safeFilename}"; filename*=UTF-8''${safeFilename}`);
    res.setHeader("Content-Type", contentType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(buffer);
    
  } catch (err: any) {
    console.error("Download delivery error:", err);
    res.status(500).send("An error occurred while securely delivering the file.");
  }
});

// 4b. Cloudinary File / Image Cleanup Endpoint (Protected: Tenant-Isolated)
app.post("/api/digital/delete-file", uploadSignLimiter, verifyAuth, async (req: any, res: express.Response) => {
  try {
    const { publicId, resourceType = "image", businessId } = req.body;
    if (!publicId || typeof publicId !== "string") {
      return res.status(400).json({ success: false, error: "Missing publicId parameter" });
    }

    // Strict sanitization: alphanumeric, slashes, dashes, underscores only; no path traversal
    if (!/^[a-zA-Z0-9_\-\/]+$/.test(publicId) || publicId.includes("..")) {
      return res.status(400).json({ success: false, error: "Invalid publicId format." });
    }

    // Strict fail-closed tenant ownership check
    const isAdmin = await isDecodedAdminUser(req.user);
    if (!isAdmin) {
      if (!businessId || typeof businessId !== "string") {
        return res.status(400).json({ success: false, error: "Missing businessId for asset cleanup." });
      }
      const bizData = await readPublicDoc(["businesses"], businessId);
      if (!bizData) {
        return res.status(404).json({ success: false, error: "Business record not found." });
      }
      if (!(await isVerifiedBusinessOwnerOrAdmin(bizData, req.user))) {
        return res.status(403).json({ success: false, error: "Forbidden: You do not own this business asset." });
      }
    }

    if (!CLOUDINARY_API_SECRET) {
      console.log(`[Cloudinary Cleanup] API secret not set on server, dry-run delete for: ${publicId}`);
      return res.json({ success: true, message: "Dry run delete completed" });
    }

    const timestamp = Math.round(new Date().getTime() / 1000);
    const paramsToSign = `public_id=${publicId}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const rType = resourceType === "auto" ? "image" : resourceType;
    const destroyUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${rType}/destroy`;

    const formData = new URLSearchParams();
    formData.append("public_id", publicId);
    formData.append("api_key", CLOUDINARY_API_KEY);
    formData.append("timestamp", timestamp.toString());
    formData.append("signature", signature);

    const destroyRes = await fetch(destroyUrl, {
      method: "POST",
      body: formData,
    });

    const destroyData = await destroyRes.json();
    console.log(`[Cloudinary Cleanup] Resource destroyed (${publicId}):`, destroyData);

    return res.json({ success: true, result: destroyData });
  } catch (err: any) {
    console.warn("[Cloudinary Cleanup] Error deleting file:", err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 8. Event Ticket WhatsApp Delivery Builder
app.post("/api/events/whatsapp-ticket", (req, res) => {
  try {
    const {
      ticketId,
      eventTitle,
      eventDate,
      eventTime,
      timezone,
      customerName,
      customerPhone,
      price,
      format,
      venueAddress,
      venueCity,
      meetingUrl,
      merchantName = "Creator",
    } = req.body;

    const cleanPhone = (customerPhone || "").replace(/[^0-9]/g, "");
    const formattedPhone = cleanPhone
      ? cleanPhone.startsWith("91") || cleanPhone.length > 10
        ? cleanPhone
        : "91" + cleanPhone
      : "";

    let accessInfo = "";
    if (format === "online") {
      accessInfo = meetingUrl
        ? `🔗 *Meeting Link:* ${meetingUrl}\n`
        : `🔗 *Meeting Link:* Will be sent closer to the event.\n`;
    } else {
      accessInfo = `📍 *Venue:* ${venueAddress || "Location provided upon registration"}${venueCity ? `, ${venueCity}` : ""}\n`;
    }

    const waText = encodeURIComponent(
      `🎟️ *Your Event Ticket Confirmation*\n\n` +
        `Hello ${customerName || "Attendee"},\n` +
        `Your seat for *${eventTitle}* has been successfully reserved with ${merchantName}!\n\n` +
        `🎫 *Ticket ID:* \`${ticketId}\`\n` +
        `📅 *Date:* ${eventDate}\n` +
        `⏰ *Time:* ${eventTime}${timezone ? ` (${timezone})` : ""}\n` +
        `🏷️ *Format:* ${format === "online" ? "🌐 Online Webinar / Masterclass" : format === "hybrid" ? "🔄 Hybrid" : "📍 In-Person Offline"}\n` +
        accessInfo +
        `💵 *Amount:* ${price && price > 0 ? `₹${price} (Paid)` : "Free Entry"}\n\n` +
        `⚡ Please keep this ticket handy upon joining/arrival.\n` +
        `We look forward to seeing you!`,
    );

    const whatsAppUrl = formattedPhone
      ? `https://wa.me/${formattedPhone}?text=${waText}`
      : undefined;

    res.json({
      success: true,
      ticketId,
      whatsAppUrl,
      formattedPhone,
    });
  } catch (err: any) {
    res.status(500).json({
      error: err.message || "Failed to generate WhatsApp ticket link",
    });
  }
});

// 9. Event Cancellation Notification Builder (Protected: Owner/Admin Only)
app.post("/api/events/cancellation-notice", verifyAuth, async (req: any, res) => {
  try {
    const {
      businessId,
      eventTitle,
      customerName,
      customerPhone,
      reason,
      merchantName = "Creator",
    } = req.body;

    // Strict fail-closed ownership verification
    if (!businessId || typeof businessId !== "string") {
      return res.status(400).json({ error: "Missing businessId for cancellation notice." });
    }
    const bizData = await readPublicDoc(["businesses"], businessId);
    if (!bizData) {
      return res.status(404).json({ error: "Business not found." });
    }
    if (!(await isVerifiedBusinessOwnerOrAdmin(bizData, req.user))) {
      return res.status(403).json({ error: "Forbidden: You do not own this business." });
    }

    const cleanPhone = (customerPhone || "").replace(/[^0-9]/g, "");
    const formattedPhone = cleanPhone
      ? cleanPhone.startsWith("91") || cleanPhone.length > 10
        ? cleanPhone
        : "91" + cleanPhone
      : "";

    const waText = encodeURIComponent(
      `⚠️ *Event Cancellation Notice*\n\n` +
        `Hello ${customerName || "Attendee"},\n` +
        `We regret to inform you that the event *${eventTitle}* hosted by ${merchantName} has been cancelled.\n\n` +
        `📝 *Reason:* ${reason || "Unforeseen circumstances"}\n` +
        `💰 *Refund Policy:* If you purchased a paid ticket, a full refund has been initiated to your original payment method.\n\n` +
        `We sincerely apologize for any inconvenience caused.`,
    );

    const whatsAppUrl = formattedPhone
      ? `https://wa.me/${formattedPhone}?text=${waText}`
      : undefined;

    res.json({
      success: true,
      whatsAppUrl,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to build cancellation notice" });
  }
});

// 10. Custom Quote Offer WhatsApp Message Builder
app.post("/api/quotes/whatsapp-quote", (req, res) => {
  try {
    const {
      requestNumber,
      customerName,
      customerPhone,
      quotedPrice,
      estimatedDeliveryDays,
      quoteNotes,
      paymentUrl,
      merchantName = "Creator",
    } = req.body;

    const cleanPhone = (customerPhone || "").replace(/[^0-9]/g, "");
    const formattedPhone = cleanPhone
      ? cleanPhone.startsWith("91") || cleanPhone.length > 10
        ? cleanPhone
        : "91" + cleanPhone
      : "";

    const waText = encodeURIComponent(
      `🎨 *Price Quote for Custom Request (${requestNumber})*\n\n` +
        `Hello ${customerName},\n` +
        `Thank you for your custom order enquiry with ${merchantName}! Here is our tailored proposal:\n\n` +
        `💰 *Quoted Price:* ₹${quotedPrice}\n` +
        `⏱️ *Estimated Turnaround:* ${estimatedDeliveryDays || 3} business days\n` +
        (quoteNotes ? `📝 *Notes:* ${quoteNotes}\n\n` : `\n`) +
        `💳 *Direct Payment Link:* \n${paymentUrl}\n\n` +
        `Click the link above to securely complete your payment and confirm your custom order.\n` +
        `Feel free to reply if you have any questions!`,
    );

    const whatsAppUrl = formattedPhone
      ? `https://wa.me/${formattedPhone}?text=${waText}`
      : undefined;

    res.json({
      success: true,
      whatsAppUrl,
    });
  } catch (err: any) {
    res.status(500).json({
      error: err.message || "Failed to prepare custom quote WhatsApp link",
    });
  }
});

// 11. Custom Quote Razorpay Order Creation
app.post("/api/quotes/create-rzp", paymentLimiter, async (req, res) => {
  try {
    const { businessId, requestId } = req.body;
    if (!businessId || !requestId) return res.status(400).json({ error: "Missing businessId or requestId" });

    const quoteRef = adminDb.collection("businesses").doc(businessId).collection("quote_requests").doc(requestId);
    const snap = await quoteRef.get();
    if (!snap.exists) return res.status(404).json({ error: "Quote request not found" });

    const quoteData = snap.data() as any;
    const amount = Number(quoteData.quotedPrice);
    if (!amount || amount <= 0) return res.status(400).json({ error: "Invalid quote amount" });

    const creds = await resolveRazorpayCredentials(businessId);
    let rzpOrder: any = null;

    if (!creds || !creds.client) {
      return res.status(503).json({
        error: "Payment gateway is currently not configured or unavailable on the server.",
      });
    }

    try {
      rzpOrder = await creds.client.orders.create({
        amount: Math.round(amount * 100),
        currency: "INR",
        receipt: `quote_${requestId.slice(-12)}`,
        notes: {
          businessId,
          requestId,
          type: "quote_payment"
        }
      });
    } catch (rzpErr: any) {
      const rzpDesc = rzpErr?.error?.description || rzpErr?.message || "";
      console.error("[Razorpay] Quote live order error:", rzpDesc || rzpErr);
      const isAuthFailure = rzpDesc.toLowerCase().includes("authentication failed");
      const clientMsg = isAuthFailure
        ? "Payment gateway authentication failed. Please check active Razorpay API keys in Admin / Store Settings."
        : (rzpDesc || "Payment provider order creation failed.");
      return res.status(502).json({
        error: clientMsg,
      });
    }

    res.json({
      success: true,
      rzpOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: creds.keyId,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 12. Custom Quote Payment Verification (Authoritative Binding)
app.post("/api/quotes/verify-payment", paymentLimiter, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, businessId, requestId } = req.body;
    const creds = await resolveRazorpayCredentials(businessId);
    const secret = creds?.keySecret || RAZORPAY_KEY_SECRET;

    if (!secret || !creds?.client) return res.status(500).json({ error: "Gateway secret configuration missing on server" });
    if (!razorpay_signature || !razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ error: "Missing required quote payment parameters" });
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!timingSafeCompare(generatedSignature, razorpay_signature)) {
      return res.status(400).json({ error: "Signature mismatch" });
    }

    // Resolve authoritative quote order notes from Razorpay
    let authoritativeRequestId = requestId;
    let authoritativeBusinessId = businessId;

    try {
      const rzpOrder = await creds.client.orders.fetch(razorpay_order_id);
      if (!rzpOrder || !rzpOrder.notes) {
        return res.status(502).json({ error: "Could not verify authoritative quote order binding with payment gateway." });
      }
      if (rzpOrder.notes.requestId) authoritativeRequestId = rzpOrder.notes.requestId;
      if (rzpOrder.notes.businessId) authoritativeBusinessId = rzpOrder.notes.businessId;
    } catch (orderFetchErr) {
      console.error("[Razorpay] Failed to fetch authoritative quote order notes:", orderFetchErr);
      return res.status(502).json({ error: "Unable to confirm quote order details with payment gateway. Please try again." });
    }

    // A valid payment for Quote A or Business A must never update Quote B or Business B
    if (requestId && authoritativeRequestId && requestId !== authoritativeRequestId) {
      return res.status(403).json({ error: "Security validation failed: Payment was created for a different quote request." });
    }
    if (businessId && authoritativeBusinessId && businessId !== authoritativeBusinessId) {
      return res.status(403).json({ error: "Security validation failed: Payment belongs to a different business." });
    }

    const success = await updateQuotePayment(authoritativeBusinessId, authoritativeRequestId, razorpay_payment_id, razorpay_signature);
    if (success) {
      res.json({ success: true, requestId: authoritativeRequestId });
    } else {
      res.status(500).json({ error: "Failed to update quote status" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 12b. Public Custom Quote View Endpoint (PII Masked & Rate Limited)
app.get("/api/quotes/public/:businessId/:requestId", paymentLimiter, async (req, res) => {
  try {
    const { businessId, requestId } = req.params;
    if (!businessId || !requestId) {
      return res.status(400).json({ success: false, error: "Missing businessId or requestId" });
    }
    const snap = await adminDb
      .collection("businesses")
      .doc(businessId)
      .collection("quote_requests")
      .doc(requestId)
      .get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, error: "Quote request not found" });
    }
    const q = snap.data() as any;
    const rawPhone = String(q.customerPhone || "");
    const maskedPhone = rawPhone.length >= 4 ? `******${rawPhone.slice(-4)}` : "";
    const rawEmail = String(q.customerEmail || "");
    const maskedEmail = rawEmail.includes("@")
      ? `${rawEmail.split("@")[0].slice(0, 2)}***@${rawEmail.split("@")[1]}`
      : "";
    return res.json({
      success: true,
      quote: {
        id: snap.id,
        businessId,
        requestNumber: q.requestNumber,
        customerName: q.customerName,
        customerPhone: maskedPhone,
        customerEmail: maskedEmail,
        description: q.description,
        referenceImages: Array.isArray(q.referenceImages) ? q.referenceImages : [],
        quotedPrice: q.quotedPrice,
        estimatedDeliveryDays: q.estimatedDeliveryDays,
        quoteNotes: q.quoteNotes,
        status: q.status,
        paymentStatus: q.paymentStatus,
        paymentMethod: q.paymentMethod,
        upiReferenceId: q.upiReferenceId,
        createdAt: q.createdAt,
        updatedAt: q.updatedAt,
      },
    });
  } catch (err: any) {
    console.error("[Quotes Public Get] Error:", err);
    return res.status(500).json({ success: false, error: err?.message || "Failed to load quote request" });
  }
});

// 12c. Custom Quote Manual UPI / UTR Submission Endpoint
app.post("/api/quotes/submit-upi", paymentLimiter, async (req, res) => {
  try {
    const { businessId, requestId, upiReferenceId } = req.body;
    const cleanUtr = typeof upiReferenceId === "string" ? upiReferenceId.trim().slice(0, 80) : "";
    if (!businessId || !requestId || !cleanUtr) {
      return res.status(400).json({ success: false, error: "Missing businessId, requestId, or UPI UTR reference" });
    }

    const quoteRef = adminDb.collection("businesses").doc(businessId).collection("quote_requests").doc(requestId);
    const snap = await quoteRef.get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, error: "Quote request not found" });
    }

    const existing = snap.data() as any;
    if (existing.paymentStatus === "paid") {
      return res.json({ success: true, quote: { ...existing, id: snap.id } });
    }

    const now = Date.now();
    const updates = {
      paymentStatus: "pending-verification",
      paymentMethod: "upi",
      upiReferenceId: cleanUtr,
      updatedAt: now,
    };
    await quoteRef.update(updates);

    await createServerNotification(businessId, {
      type: "quote",
      title: "Quote UPI Reference Submitted",
      message: `${existing.customerName || "Customer"} submitted UPI UTR ${cleanUtr} for quote #${existing.requestNumber || requestId}.`,
      link: "/dashboard/quotes",
      entityType: "quote",
      entityId: requestId,
      idempotencyKey: `quote_upi_${requestId}_${cleanUtr}`,
      metadata: { requestId, upiReferenceId: cleanUtr },
    });

    return res.json({
      success: true,
      quote: { ...existing, ...updates, id: snap.id },
    });
  } catch (err: any) {
    console.error("[Quotes Submit UPI] Error:", err);
    return res.status(500).json({ success: false, error: err?.message || "Failed to submit UPI reference" });
  }
});

// 13. Event Razorpay Order Creation
app.post("/api/events/create-rzp", paymentLimiter, async (req, res) => {
  try {
    const { businessId, eventId, customerName, customerPhone, eventDate, eventTime, slotId, timezone } = req.body;
    if (!businessId || !eventId) {
      return res.status(400).json({ error: "Missing businessId or eventId" });
    }

    const eventData = await resolveCanonicalEvent(businessId, eventId);
    if (!eventData) {
      return res.status(404).json({ error: "Event not found" });
    }

    const amount = Number(eventData.price);
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: "Invalid event price" });
    }

    const creds = await resolveRazorpayCredentials(businessId);
    let rzpOrder: any = null;

    if (!creds || !creds.client) {
      return res.status(503).json({
        error: "Payment gateway is currently not configured or unavailable on the server.",
      });
    }

    try {
      // Razorpay receipts MUST be <= 40 chars
      const safeReceipt = `evt_${eventId.slice(-12)}_${Date.now().toString().slice(-8)}`;
      rzpOrder = await creds.client.orders.create({
        amount: Math.round(amount * 100),
        currency: "INR",
        receipt: safeReceipt,
        notes: {
          businessId,
          eventId,
          customerName: (customerName || "").slice(0, 40),
          customerPhone: (customerPhone || "").slice(0, 15),
          eventDate: eventDate || eventData.eventDate || "",
          eventTime: eventTime || eventData.eventTime || "",
          slotId: slotId || "",
          timezone: timezone || eventData.timezone || "Asia/Kolkata",
          type: "event_ticket"
        }
      });
    } catch (rzpErr: any) {
      const rzpDesc = rzpErr?.error?.description || rzpErr?.message || "";
      console.error("[Razorpay] Event live order creation error:", rzpDesc || rzpErr);
      const isAuthFailure = rzpDesc.toLowerCase().includes("authentication failed");
      const clientMsg = isAuthFailure
        ? "Payment gateway authentication failed. Please ensure active Razorpay Key ID and Secret are configured in Admin or Store Settings."
        : (rzpDesc || "Payment provider order creation failed.");
      return res.status(502).json({
        error: clientMsg,
      });
    }

    res.json({
      success: true,
      rzpOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: creds.keyId,
    });
  } catch (err: any) {
    const errorDesc = err?.error?.description || err?.message || "Failed to initialize payment on server";
    console.error("[Razorpay] Event order creation error:", errorDesc);
    res.status(500).json({ error: errorDesc });
  }
});

// 13b. Event Free Ticket Claim Endpoint
app.post("/api/events/claim-free", paymentLimiter, async (req, res) => {
  try {
    const {
      businessId,
      eventId,
      customerName,
      customerPhone,
      customerEmail,
      eventDate,
      eventTime,
      slotId,
      timezone,
      seatNumber,
    } = req.body;

    if (!businessId || !eventId || !customerName || !customerPhone) {
      return res.status(400).json({ success: false, error: "Missing required event registration details." });
    }

    const eventData = await resolveCanonicalEvent(businessId, eventId);
    if (!eventData) {
      return res.status(404).json({ success: false, error: "Event not found." });
    }

    const price = Number(eventData.price || 0);
    const isFreeEvent = eventData.isFree === true || price === 0;
    if (!isFreeEvent) {
      return res.status(403).json({ success: false, error: "This event requires paid ticket checkout." });
    }

    const ticketResult = await updateEventTicketPayment(businessId, eventId, {
      customerName: String(customerName).trim().slice(0, 100),
      customerPhone: String(customerPhone).trim().slice(0, 20),
      customerEmail: customerEmail ? String(customerEmail).trim().slice(0, 100) : "",
      eventDate,
      eventTime,
      slotId,
      timezone,
      seatNumber,
      paymentId: `FREE-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
      paymentStatus: "paid",
    });

    if (!ticketResult.success || !ticketResult.ticket) {
      const status = ticketResult.error?.toLowerCase().includes("sold out") ? 409 : 400;
      return res.status(status).json({ success: false, error: ticketResult.error || "Failed to claim free ticket." });
    }

    return res.json({ success: true, ticket: ticketResult.ticket });
  } catch (err: any) {
    console.error("[Events Claim Free] Error:", err);
    return res.status(500).json({ success: false, error: err?.message || "Failed to claim free ticket." });
  }
});

// 13c. Atomic Event Seat Hold Endpoint
app.post("/api/events/hold-seat", paymentLimiter, async (req, res) => {
  try {
    const { businessId, eventId, quantity = 1, customerPhone, slotId } = req.body;
    if (!businessId || !eventId) {
      return res.status(400).json({ success: false, error: "Missing businessId or eventId" });
    }

    const qty = Math.max(1, Math.min(5, Math.floor(Number(quantity) || 1)));
    const eventRef = adminDb.collection("businesses").doc(businessId).collection("events").doc(eventId);
    const holdRef = eventRef.collection("seat_holds").doc();
    const now = Date.now();
    const expiresAt = now + 10 * 60 * 1000;

    await adminDb.runTransaction(async (tx) => {
      const evSnap = await tx.get(eventRef);
      if (!evSnap.exists) {
        throw new Error("Event not found");
      }
      const ev = evSnap.data() as any;
      const capacity = Number(ev.capacity) || 0;
      const sold = Number(ev.ticketsSold) || 0;
      const remaining = ev.seatsRemaining !== undefined ? Number(ev.seatsRemaining) : capacity - sold;
      if (capacity > 0 && remaining < qty) {
        throw new Error("Sold Out. Not enough seats remaining.");
      }

      if (slotId && Array.isArray(ev.scheduleDates)) {
        for (const d of ev.scheduleDates) {
          const slot = Array.isArray(d.slots) ? d.slots.find((s: any) => s.id === slotId) : null;
          if (slot) {
            const slotCap = Number(slot.capacity) || capacity || 1;
            const slotSold = Number(slot.ticketsSold) || 0;
            const slotRem = slot.seatsRemaining !== undefined ? Number(slot.seatsRemaining) : slotCap - slotSold;
            if (slotRem < qty) {
              throw new Error("Selected time slot is sold out.");
            }
          }
        }
      }

      tx.set(holdRef, {
        id: holdRef.id,
        businessId,
        eventId,
        slotId: slotId || "",
        quantity: qty,
        status: "active",
        expiresAt,
        createdAt: now,
        updatedAt: now,
      });
    });

    return res.json({ success: true, holdId: holdRef.id, expiresAt });
  } catch (err: any) {
    const status = err?.message?.toLowerCase().includes("sold out") ? 409 : 400;
    return res.status(status).json({ success: false, error: err?.message || "Failed to reserve seat." });
  }
});

// 13d. Release Event Seat Hold Endpoint
app.post("/api/events/release-seat", paymentLimiter, async (req, res) => {
  try {
    const { businessId, eventId, holdId } = req.body;
    if (!businessId || !eventId || !holdId) {
      return res.status(400).json({ success: false, error: "Missing businessId, eventId, or holdId" });
    }
    const holdRef = adminDb
      .collection("businesses")
      .doc(businessId)
      .collection("events")
      .doc(eventId)
      .collection("seat_holds")
      .doc(String(holdId));
    await holdRef.update({ status: "released", updatedAt: Date.now() }).catch(() => {});
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || "Failed to release seat hold" });
  }
});

// 13e. Create Event Ticket via Direct UPI QR
app.post("/api/events/create-upi-ticket", paymentLimiter, async (req, res) => {
  try {
    const {
      businessId,
      eventId,
      customerName,
      customerPhone,
      customerEmail,
      eventDate,
      eventTime,
      slotId,
      timezone,
      paymentId,
      notes,
      seatNumber,
      holdId,
    } = req.body;

    if (!businessId || !eventId || !customerName || !customerPhone) {
      return res.status(400).json({ success: false, error: "Missing required ticket details." });
    }

    const ticketResult = await updateEventTicketPayment(businessId, eventId, {
      customerName: String(customerName).trim().slice(0, 100),
      customerPhone: String(customerPhone).trim().slice(0, 20),
      customerEmail: customerEmail ? String(customerEmail).trim().slice(0, 100) : "",
      eventDate,
      eventTime,
      slotId,
      timezone,
      seatNumber,
      holdId,
      notes,
      paymentId: paymentId || `UPI-${Date.now()}`,
      paymentStatus: "pending-verification",
    });

    if (!ticketResult.success || !ticketResult.ticket) {
      const status = ticketResult.error?.toLowerCase().includes("sold out") ? 409 : 400;
      return res.status(status).json({ success: false, error: ticketResult.error || "Failed to create UPI ticket." });
    }

    return res.json({ success: true, ticket: ticketResult.ticket });
  } catch (err: any) {
    console.error("[Events Create UPI Ticket] Error:", err);
    return res.status(500).json({ success: false, error: err?.message || "Failed to create UPI ticket." });
  }
});

// 14. Event Payment Verification (Authoritative Binding & Atomic Ticket Issuance)
app.post("/api/events/verify-payment", paymentLimiter, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, businessId, eventId, customerName, customerPhone, customerEmail, eventDate, eventTime, slotId, timezone, seatNumber, holdId } = req.body;

    if (!razorpay_signature || !razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ error: "Missing event payment verification parameters" });
    }

    const creds = await resolveRazorpayCredentials(businessId);
    const secret = creds?.keySecret || RAZORPAY_KEY_SECRET;

    if (!secret || !creds?.client) {
      return res.status(500).json({ error: "Gateway secret configuration missing on server" });
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!timingSafeCompare(generatedSignature, razorpay_signature)) {
      console.warn("[Razorpay] Event payment signature mismatch for order:", razorpay_order_id);
      return res.status(400).json({ error: "Invalid payment signature" });
    }

    // Resolve authoritative event order notes from Razorpay
    let authoritativeEventId = eventId;
    let authoritativeBusinessId = businessId;
    let buyerName = customerName;
    let buyerPhone = customerPhone;
    let buyerEmail = customerEmail;
    let bookedDate = eventDate;
    let bookedTime = eventTime;
    let bookedSlotId = slotId;
    let bookedTimezone = timezone;

    try {
      const rzpOrder = await creds.client.orders.fetch(razorpay_order_id);
      if (!rzpOrder || !rzpOrder.notes) {
        return res.status(502).json({ error: "Could not verify authoritative event order binding with payment gateway." });
      }
      if (rzpOrder.notes.eventId) authoritativeEventId = rzpOrder.notes.eventId;
      if (rzpOrder.notes.businessId) authoritativeBusinessId = rzpOrder.notes.businessId;
      if (rzpOrder.notes.customerName && !buyerName) buyerName = rzpOrder.notes.customerName;
      if (rzpOrder.notes.customerPhone && !buyerPhone) buyerPhone = rzpOrder.notes.customerPhone;
      if (rzpOrder.notes.customerEmail && !buyerEmail) buyerEmail = rzpOrder.notes.customerEmail;
      if (rzpOrder.notes.eventDate && !bookedDate) bookedDate = rzpOrder.notes.eventDate;
      if (rzpOrder.notes.eventTime && !bookedTime) bookedTime = rzpOrder.notes.eventTime;
      if (rzpOrder.notes.slotId && !bookedSlotId) bookedSlotId = rzpOrder.notes.slotId;
      if (rzpOrder.notes.timezone && !bookedTimezone) bookedTimezone = rzpOrder.notes.timezone;
    } catch (orderFetchErr) {
      console.error("[Razorpay] Failed to fetch authoritative event order notes:", orderFetchErr);
      return res.status(502).json({ error: "Unable to confirm event order details with payment gateway. Please try again." });
    }

    // A valid payment for Event A or Business A must never unlock Event B or Business B
    if (eventId && authoritativeEventId && eventId !== authoritativeEventId) {
      return res.status(403).json({ error: "Security validation failed: Payment was created for a different event." });
    }
    if (businessId && authoritativeBusinessId && businessId !== authoritativeBusinessId) {
      return res.status(403).json({ error: "Security validation failed: Payment belongs to a different business." });
    }

    // Atomically create verified ticket and decrement seat capacity
    const ticketResult = await updateEventTicketPayment(authoritativeBusinessId, authoritativeEventId, {
      customerName: buyerName || "Guest",
      customerPhone: buyerPhone || "",
      customerEmail: buyerEmail || "",
      eventDate: bookedDate,
      eventTime: bookedTime,
      slotId: bookedSlotId,
      timezone: bookedTimezone,
      seatNumber,
      holdId,
      paymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
    });

    if (!ticketResult.success || !ticketResult.ticket) {
      const status = ticketResult.error?.toLowerCase().includes("sold out") ? 409 : 500;
      return res.status(status).json({ error: ticketResult.error || "Failed to allocate ticket or event is sold out." });
    }

    res.json({ success: true, eventId: authoritativeEventId, ticket: ticketResult.ticket });
  } catch (err: any) {
    const errorDesc = err?.error?.description || err?.message || "Payment verification failed";
    console.error("[Razorpay] Event payment verification error:", errorDesc);
    res.status(500).json({ error: errorDesc });
  }
});

// 14b. Event Ticket Real Refund Endpoint (Strict Owner / Admin Verification & Authoritative State Transition)
app.post("/api/events/refund-ticket", verifyAuth, async (req: any, res: express.Response) => {
  try {
    const { businessId, ticketId, paymentId, amount, reason } = req.body;
    if (!businessId || !ticketId || !paymentId) {
      return res.status(400).json({ success: false, error: "Missing required businessId, ticketId, or paymentId parameter." });
    }

    // Verify authenticated user is the business owner or platform administrator
    const biz = await readPublicDoc(["businesses"], businessId);
    if (!biz) {
      return res.status(404).json({ success: false, error: "Business not found." });
    }
    if (!(await isVerifiedBusinessOwnerOrAdmin(biz, req.user))) {
      return res.status(403).json({ success: false, error: "Unauthorized: Only the verified business owner can initiate refunds." });
    }

    // Resolve authoritative ticket record from business subcollections via Admin SDK
    let ticketDocRef = adminDb.collection("businesses").doc(businessId).collection("tickets").doc(ticketId);
    let ticketSnap = await ticketDocRef.get();
    if (!ticketSnap.exists) {
      ticketDocRef = adminDb.collection("businesses").doc(businessId).collection("event_tickets").doc(ticketId);
      ticketSnap = await ticketDocRef.get();
    }
    if (!ticketSnap.exists) {
      return res.status(404).json({ success: false, error: "Ticket record not found in business." });
    }

    const ticketData = ticketSnap.data() as any;

    // Verify payment ID belongs to this ticket
    const ticketPaymentId = ticketData.paymentId || ticketData.razorpayPaymentId;
    if (ticketPaymentId && ticketPaymentId !== paymentId) {
      return res.status(400).json({ success: false, error: "Security validation failed: Payment ID does not match this ticket." });
    }

    // Check for previous refund
    if (ticketData.refundStatus === "refunded" || ticketData.paymentStatus === "refunded") {
      return res.json({
        success: true,
        alreadyRefunded: true,
        refundId: ticketData.refundId || `refund_prev_${paymentId.slice(-8)}`,
        message: "Payment was already refunded for this ticket.",
      });
    }

    // Validate refundable balance
    const ticketPrice = Number(ticketData.price || ticketData.totalAmount || 0);
    const refundAmount = typeof amount === "number" && amount > 0 ? amount : ticketPrice;
    if (ticketPrice > 0 && refundAmount > ticketPrice) {
      return res.status(400).json({ success: false, error: "Refund amount cannot exceed original ticket price." });
    }

    // Resolve Razorpay gateway credentials for business
    const creds = await resolveRazorpayCredentials(businessId);
    if (!creds || !creds.client) {
      return res.status(503).json({
        success: false,
        error: "Payment gateway credentials not configured or unavailable on the server.",
      });
    }

    const refundPayload: any = {
      notes: {
        businessId: businessId || "",
        ticketId: ticketId || "",
        reason: (reason || "Event cancelled by organizer").slice(0, 100),
        type: "event_ticket_refund",
      },
    };

    if (refundAmount > 0) {
      refundPayload.amount = Math.round(refundAmount * 100); // Amount in paise for Razorpay
    }

    let refund: any = null;
    try {
      refund = await creds.client.payments.refund(paymentId, refundPayload);
      console.log(`[REFUND SUCCESS] Razorpay refund processed for payment ${paymentId}: refund ID ${refund?.id}`);
    } catch (rzpErr: any) {
      const rzpDesc = rzpErr?.error?.description || rzpErr?.message || "Razorpay refund call failed";
      console.error(`[REFUND ERROR] Razorpay refund failed for payment ${paymentId}:`, rzpDesc);

      const lower = rzpDesc.toLowerCase();
      if (lower.includes("already refunded") || lower.includes("fully refunded") || lower.includes("has already been refunded")) {
        await ticketDocRef.update({
          paymentStatus: "refunded",
          refundStatus: "refunded",
          updatedAt: Date.now(),
        }).catch(() => {});

        return res.json({
          success: true,
          alreadyRefunded: true,
          refundId: `refund_prev_${paymentId.slice(-8)}`,
          message: "Payment was already refunded in gateway.",
        });
      }

      return res.status(400).json({
        success: false,
        error: rzpDesc,
      });
    }

    // Authoritative State Transition in Firestore via Atomic Admin Transaction
    const now = Date.now();
    const eventId = ticketData.eventId;
    const eventDocRef = eventId ? adminDb.collection("businesses").doc(businessId).collection("events").doc(eventId) : null;

    await adminDb.runTransaction(async (transaction) => {
      // 1. Read event state if associated
      let eventSnap: any = null;
      if (eventDocRef) {
        eventSnap = await transaction.get(eventDocRef);
      }

      // 2. Update ticket status
      transaction.update(ticketDocRef, {
        paymentStatus: "refunded",
        refundStatus: "refunded",
        refundId: refund?.id || `rfnd_${now}`,
        refundedAmount: refundAmount,
        refundedAt: now,
        status: "cancelled",
        updatedAt: now,
      });

      // 3. Atomically adjust event seats and capacity
      if (eventSnap && eventSnap.exists) {
        const eventData = eventSnap.data() as any;
        const currentSold = Number(eventData.ticketsSold) || 0;
        const capacity = Number(eventData.capacity) || 0;
        const seatsRemaining = eventData.seatsRemaining !== undefined ? Number(eventData.seatsRemaining) : Math.max(0, capacity - currentSold);

        const nextSold = Math.max(0, currentSold - 1);
        const nextSeats = seatsRemaining + 1;
        const nextStatus = nextSeats > 0 ? (eventData.status === "sold_out" ? "upcoming" : (eventData.status || "upcoming")) : eventData.status;

        const eventUpdate: any = {
          ticketsSold: nextSold,
          seatsRemaining: nextSeats,
          status: nextStatus,
          updatedAt: now,
        };

        // If slot/schedule date was selected, adjust slot capacity
        const selectedDate = ticketData.eventDate;
        const selectedSlotId = ticketData.slotId;
        const selectedTime = ticketData.eventTime;
        if (eventData.scheduleDates && selectedDate) {
          const updatedDates = [...eventData.scheduleDates];
          const dateIdx = updatedDates.findIndex((d: any) => d.date === selectedDate);
          if (dateIdx !== -1 && updatedDates[dateIdx].slots) {
            const slots = [...updatedDates[dateIdx].slots];
            const slotIdx = slots.findIndex((s: any) => s.id === selectedSlotId || s.startTime === selectedTime || `${s.startTime} - ${s.endTime}` === selectedTime);
            if (slotIdx !== -1) {
              const slot = { ...slots[slotIdx] };
              const slotSold = Number(slot.ticketsSold) || 0;
              const slotRemaining = Number(slot.seatsRemaining) || 0;
              slot.ticketsSold = Math.max(0, slotSold - 1);
              slot.seatsRemaining = slotRemaining + 1;
              slots[slotIdx] = slot;
              updatedDates[dateIdx] = { ...updatedDates[dateIdx], slots };
              eventUpdate.scheduleDates = updatedDates;
            }
          }
        }

        transaction.update(eventDocRef!, eventUpdate);
      }
    });

    // Notify Merchant of verified refund
    await createServerNotification(businessId, {
      type: "event",
      title: "Ticket Refunded",
      message: `Refund of ₹${refundAmount} processed for ticket #${ticketData.ticketNumber || ticketId}.`,
      link: "/dashboard/events",
      entityType: "event_ticket",
      entityId: ticketId,
      idempotencyKey: `notif_refund_${ticketId}_${paymentId}`,
      metadata: { ticketId, paymentId, refundId: refund?.id },
    });

    return res.json({
      success: true,
      refundId: refund?.id || `rfnd_${now}`,
      refund,
    });
  } catch (err: any) {
    console.error("[REFUND ERROR] /api/events/refund-ticket failed:", err);
    return res.status(500).json({
      success: false,
      error: err.message || "Internal server error during refund execution.",
    });
  }
});

// Secure Customer Order Tracking & Cancellation Endpoints with IDOR Protection
const trackLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 60, message: "Too many tracking requests." });

async function handleOrderTrack(req: express.Request, res: express.Response) {
  try {
    const rawParams = req.method === "GET" ? req.query : req.body;
    const businessId = typeof rawParams?.businessId === "string" ? rawParams.businessId.trim() : "";
    const orderId = typeof rawParams?.orderId === "string" ? rawParams.orderId.trim() : "";
    const phone =
      typeof rawParams?.phone === "string"
        ? rawParams.phone.trim()
        : typeof rawParams?.customerPhone === "string"
          ? rawParams.customerPhone.trim()
          : "";

    if (!businessId || !orderId) {
      return res.status(400).json({ error: "Missing required businessId or orderId parameters." });
    }

    const ordersCol = adminDb.collection("businesses").doc(businessId).collection("orders");
    let orderSnap: any = await ordersCol.doc(orderId).get();
    if (!orderSnap.exists) {
      const normalizedNumber = orderId.replace(/^#/, "").toUpperCase();
      const byNum = await ordersCol.where("orderNumber", "==", normalizedNumber).limit(1).get();
      if (!byNum.empty) {
        orderSnap = byNum.docs[0];
      }
    }
    if (!orderSnap.exists) {
      return res.status(404).json({ error: "Order not found." });
    }

    const data = orderSnap.data() as any;

    const authHeader = req.headers.authorization;
    let decodedUser: any = null;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const idToken = authHeader.split("Bearer ")[1];
        decodedUser = await getAuth().verifyIdToken(idToken);
      } catch {}
    }

    let isAuthorized = false;
    if (decodedUser) {
      if (data.customerId === decodedUser.uid || data.ownerId === decodedUser.uid) {
        isAuthorized = true;
      } else {
        const bizData = await readPublicDoc(["businesses"], businessId);
        if (await isVerifiedBusinessOwnerOrAdmin(bizData, decodedUser)) {
          isAuthorized = true;
        }
      }
    }
    if (!isAuthorized && phone) {
      const cleanInput = phone.replace(/[^0-9]/g, "");
      const cleanOrderPhone = (data.customerPhone || "").replace(/[^0-9]/g, "");
      if (cleanInput.length >= 4 && cleanOrderPhone && cleanOrderPhone.endsWith(cleanInput.slice(-4))) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({ error: "Access denied: Please provide customer phone number or sign in to track this order." });
    }

    return res.json({
      success: true,
      order: {
        id: orderSnap.id || data.id,
        businessId: data.businessId || businessId,
        orderNumber: data.orderNumber,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerEmail: data.customerEmail,
        customerAddress: data.customerAddress,
        status: data.status,
        paymentMethod: data.paymentMethod || "cod",
        paymentStatus: data.paymentStatus,
        total: data.total,
        subtotal: data.subtotal,
        deliveryFee: data.deliveryFee || 0,
        discount: data.discount || 0,
        tax: data.tax || 0,
        orderType: data.orderType,
        tableNumber: data.tableNumber,
        items: data.items || [],
        notes: data.notes,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to retrieve order." });
  }
}

app.get("/api/orders/track", trackLimiter, handleOrderTrack);
app.post("/api/orders/track", trackLimiter, handleOrderTrack);

app.post("/api/orders/cancel-public", trackLimiter, async (req, res) => {
  try {
    const businessId = typeof req.body?.businessId === "string" ? req.body.businessId.trim() : "";
    const orderId = typeof req.body?.orderId === "string" ? req.body.orderId.trim() : "";
    const phone =
      typeof req.body?.customerPhone === "string"
        ? req.body.customerPhone.trim()
        : typeof req.body?.phone === "string"
          ? req.body.phone.trim()
          : "";

    if (!businessId || !orderId) {
      return res.status(400).json({ error: "Missing required businessId or orderId." });
    }

    const authHeader = req.headers.authorization;
    let decodedUser: any = null;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        decodedUser = await getAuth().verifyIdToken(authHeader.split("Bearer ")[1]);
      } catch {}
    }

    const bizData = await readPublicDoc(["businesses"], businessId);
    const isOwnerOrAdmin = decodedUser ? await isVerifiedBusinessOwnerOrAdmin(bizData, decodedUser) : false;

    const orderRef = adminDb.collection("businesses").doc(businessId).collection("orders").doc(orderId);
    let cancelledOrder: any = null;

    await adminDb.runTransaction(async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) {
        throw new Error("Order not found.");
      }
      const data = orderSnap.data() as any;

      let authorized = isOwnerOrAdmin || (decodedUser && (data.customerId === decodedUser.uid || data.ownerId === decodedUser.uid));
      if (!authorized && phone) {
        const cleanInput = phone.replace(/[^0-9]/g, "");
        const cleanOrderPhone = (data.customerPhone || "").replace(/[^0-9]/g, "");
        if (cleanInput.length >= 4 && cleanOrderPhone && cleanOrderPhone.endsWith(cleanInput.slice(-4))) {
          authorized = true;
        }
      }
      if (!authorized) {
        throw new Error("FORBIDDEN: Please provide matching customer phone number to cancel this order.");
      }

      if (data.status === "cancelled") {
        cancelledOrder = data;
        return;
      }

      if (!["pending", "pending-verification", "confirmed"].includes(data.status)) {
        throw new Error(`Order cannot be cancelled in its current status (${data.status}).`);
      }

      const items = Array.isArray(data.items) ? data.items : [];
      const itemRestores: { ref: any; newStock: number }[] = [];
      for (const item of items) {
        if (!item?.itemId || !item?.quantity) continue;
        const catRef = adminDb.collection("businesses").doc(businessId).collection("catalog").doc(String(item.itemId));
        const catSnap = await tx.get(catRef);
        if (catSnap.exists) {
          const catData = catSnap.data() as any;
          if (typeof catData.stockQuantity === "number") {
            itemRestores.push({ ref: catRef, newStock: catData.stockQuantity + Number(item.quantity || 0) });
          }
        } else {
          const altRef = adminDb.collection("businesses").doc(businessId).collection("catalogue").doc(String(item.itemId));
          const altSnap = await tx.get(altRef);
          if (altSnap.exists) {
            const altData = altSnap.data() as any;
            if (typeof altData.stockQuantity === "number") {
              itemRestores.push({ ref: altRef, newStock: altData.stockQuantity + Number(item.quantity || 0) });
            }
          }
        }
      }

      const now = Date.now();
      for (const restore of itemRestores) {
        tx.update(restore.ref, {
          stockQuantity: restore.newStock,
          inStock: restore.newStock > 0,
          updatedAt: now,
        });
      }

      tx.update(orderRef, {
        status: "cancelled",
        cancelledAt: now,
        updatedAt: now,
      });
      cancelledOrder = { ...data, status: "cancelled", cancelledAt: now, updatedAt: now };
    });

    await createServerNotification(businessId, {
      type: "order",
      title: "Order Cancelled",
      message: `Order #${cancelledOrder?.orderNumber || orderId} was cancelled by customer.`,
      link: "/dashboard/orders",
      entityType: "order",
      entityId: orderId,
      idempotencyKey: `order_cancel_${orderId}`,
    });

    return res.json({ success: true, status: "cancelled", order: cancelledOrder });
  } catch (err: any) {
    const msg = err?.message || "Failed to cancel order.";
    const status = msg.startsWith("FORBIDDEN:") ? 403 : msg === "Order not found." ? 404 : 400;
    return res.status(status).json({ success: false, error: msg.replace(/^FORBIDDEN:\s*/, "") });
  }
});

// 15. Gemini API Chat Endpoint (Using modern @google/genai SDK with Rate Limiting & Input Sanitization)
app.post("/api/ai/chat", aiLimiter, verifyAuth, async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Missing or invalid prompt parameter." });
    }

    // Maximum length validation to prevent prompt injection DoS or token exhaustion
    if (prompt.trim().length > 4000) {
      return res.status(400).json({ error: "Prompt exceeds maximum allowed length of 4000 characters." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
    }
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt.trim(),
    });
    res.json({ text: response.text });
  } catch (err: any) {
    console.error("Gemini AI API error:", err);
    res.status(500).json({ error: "Failed to generate AI response. Please try again." });
  }
});

// Shared Gemini client for AI Design Studio (Interactions API, free-tier gemini-helium)
function getDesignStudioGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

const VALID_DESIGN_FONTS = new Set(["inter", "poppins", "plus_jakarta", "outfit", "playfair"]);
const VALID_DESIGN_BUTTONS = new Set(["rounded", "pill", "sharp"]);
const VALID_DESIGN_RADII = new Set(["none", "md", "lg", "xl", "2xl"]);
const VALID_DESIGN_SHADOWS = new Set(["none", "soft", "medium", "elevated"]);
const VALID_DESIGN_SPACINGS = new Set(["compact", "comfortable", "spacious"]);
const VALID_DESIGN_LAYOUTS = new Set(["grid", "list", "carousel"]);
const VALID_BANNER_PATTERNS = new Set(["none", "dots", "grid", "rings", "diagonal", "waves"]);

function safeHex(val: unknown, fallback: string): string {
  if (typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim().toUpperCase();
  }
  return fallback;
}

function safeEnum<T extends string>(val: unknown, allowed: Set<string>, fallback: T): T {
  if (typeof val === "string" && allowed.has(val.trim())) {
    return val.trim() as T;
  }
  return fallback;
}

function extractGeminiJson(raw: string | undefined): any {
  const text = (raw || "").trim();
  if (!text) throw new Error("Empty response from AI design generator.");
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

// 15b. AI Theme Generator (Strict verifyAuth + page ownership check)
app.post("/api/ai/design-themes", aiLimiter, verifyAuth, async (req: any, res: express.Response) => {
  try {
    const { businessId, category, stylePrompt } = req.body || {};
    if (!businessId || typeof businessId !== "string" || businessId.length > 120) {
      return res.status(400).json({ error: "Missing or invalid businessId." });
    }
    const cleanPrompt = typeof stylePrompt === "string" ? stylePrompt.trim().slice(0, 600) : "";
    const cleanCategory = typeof category === "string" ? category.trim().slice(0, 60) : "retail";

    const bizData = await readPublicDoc(["businesses"], businessId);
    if (!bizData) {
      return res.status(404).json({ error: "Business page not found." });
    }
    if (!(await isVerifiedBusinessOwnerOrAdmin(bizData, req.user))) {
      return res.status(403).json({ error: "Forbidden: You do not have permission to customize this page." });
    }

    const ai = getDesignStudioGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "AI theme generation is unavailable right now because the Gemini API key is not configured.",
      });
    }

    const businessName = String(bizData.name || "Local Business").slice(0, 100);
    const bizTagline = String(bizData.tagline || bizData.description || "").slice(0, 200);

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        "You are a senior SaaS & Indian retail brand designer creating high-contrast, accessible, mobile-friendly digital storefront themes. " +
        "Always output valid 6-digit hex colors (#RRGGBB) with strong readability contrast (textColor vs surfaceColor and backgroundColor). " +
        "Prefer refined, modern palettes suited for the exact business category (boutique, restaurant, photography, wedding, real_estate, education, digital_products, freelancer, printing_agency, leader_trust, or retail).",
      input:
        `Design 3 distinct, cohesive storefront themes for this PageBee page:\n` +
        `- Business Name: ${businessName}\n` +
        `- Category: ${cleanCategory}\n` +
        `- Existing Tagline: ${bizTagline || "None"}\n` +
        `- Requested Style: ${cleanPrompt || "Clean, modern, trustworthy, conversion-focused for Indian customers"}\n\n` +
        `Make the 3 themes visually distinct (for example: one signature refined light theme, one warm/rich editorial theme, and one crisp contemporary accent theme).`,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            themes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  rationale: { type: "string" },
                  primaryColor: { type: "string" },
                  secondaryColor: { type: "string" },
                  backgroundColor: { type: "string" },
                  backgroundGradient: { type: "string" },
                  surfaceColor: { type: "string" },
                  textColor: { type: "string" },
                  mutedTextColor: { type: "string" },
                  fontFamily: { type: "string", enum: ["inter", "poppins", "plus_jakarta", "outfit", "playfair"] },
                  buttonStyle: { type: "string", enum: ["rounded", "pill", "sharp"] },
                  cardRadius: { type: "string", enum: ["none", "md", "lg", "xl", "2xl"] },
                  cardShadow: { type: "string", enum: ["none", "soft", "medium", "elevated"] },
                  spacing: { type: "string", enum: ["compact", "comfortable", "spacious"] },
                  layoutStyle: { type: "string", enum: ["grid", "list", "carousel"] },
                },
                required: [
                  "name",
                  "rationale",
                  "primaryColor",
                  "secondaryColor",
                  "backgroundColor",
                  "surfaceColor",
                  "textColor",
                  "mutedTextColor",
                  "fontFamily",
                  "buttonStyle",
                  "cardRadius",
                  "cardShadow",
                  "spacing",
                  "layoutStyle",
                ],
              },
            },
          },
          required: ["themes"],
        },
      },
    });

    const parsed = extractGeminiJson(interaction.output_text);
    const rawThemes = Array.isArray(parsed?.themes) ? parsed.themes.slice(0, 3) : [];
    if (rawThemes.length === 0) {
      return res.status(502).json({ error: "AI did not return usable themes. Please try again." });
    }

    const themes = rawThemes.map((t: any, idx: number) => ({
      id: `ai_theme_${Date.now()}_${idx}`,
      name: String(t?.name || `Theme Option ${idx + 1}`).slice(0, 50),
      rationale: String(t?.rationale || "Tailored color & typography pairing.").slice(0, 160),
      primaryColor: safeHex(t?.primaryColor, "#14532D"),
      secondaryColor: safeHex(t?.secondaryColor, "#0F172A"),
      backgroundColor: safeHex(t?.backgroundColor, "#F8FAFC"),
      backgroundGradient:
        typeof t?.backgroundGradient === "string" &&
        t.backgroundGradient.trim().startsWith("linear-gradient(") &&
        !/[;{}<>\\]|url\s*\(|expression\s*\(|javascript:/i.test(t.backgroundGradient) &&
        t.backgroundGradient.length <= 240
          ? t.backgroundGradient.trim()
          : "",
      surfaceColor: safeHex(t?.surfaceColor, "#FFFFFF"),
      textColor: safeHex(t?.textColor, "#0F172A"),
      mutedTextColor: safeHex(t?.mutedTextColor, "#475569"),
      fontFamily: safeEnum(t?.fontFamily, VALID_DESIGN_FONTS, "plus_jakarta"),
      buttonStyle: safeEnum(t?.buttonStyle, VALID_DESIGN_BUTTONS, "rounded"),
      cardRadius: safeEnum(t?.cardRadius, VALID_DESIGN_RADII, "2xl"),
      cardShadow: safeEnum(t?.cardShadow, VALID_DESIGN_SHADOWS, "soft"),
      spacing: safeEnum(t?.spacing, VALID_DESIGN_SPACINGS, "comfortable"),
      layoutStyle: safeEnum(t?.layoutStyle, VALID_DESIGN_LAYOUTS, "grid"),
    }));

    return res.json({ success: true, themes });
  } catch (err: any) {
    console.error("[AI Design Studio] Theme generation error:", err?.message || err);
    return res.status(500).json({
      error: "Could not generate AI themes right now. Please try again in a moment.",
    });
  }
});

// 15c. AI Layered Banner & Background Composition Generator (No paid image model required)
app.post("/api/ai/design-banner", aiLimiter, verifyAuth, async (req: any, res: express.Response) => {
  try {
    const { businessId, category, stylePrompt, primaryColor, purpose = "banner" } = req.body || {};
    if (!businessId || typeof businessId !== "string" || businessId.length > 120) {
      return res.status(400).json({ error: "Missing or invalid businessId." });
    }
    const cleanPrompt = typeof stylePrompt === "string" ? stylePrompt.trim().slice(0, 600) : "";
    const cleanCategory = typeof category === "string" ? category.trim().slice(0, 60) : "retail";
    const seedPrimary = safeHex(primaryColor, "#14532D");
    const targetPurpose = purpose === "background" ? "full-page backdrop" : "hero banner";

    const bizData = await readPublicDoc(["businesses"], businessId);
    if (!bizData) {
      return res.status(404).json({ error: "Business page not found." });
    }
    if (!(await isVerifiedBusinessOwnerOrAdmin(bizData, req.user))) {
      return res.status(403).json({ error: "Forbidden: You do not have permission to customize this page." });
    }

    const ai = getDesignStudioGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "AI banner generation is unavailable right now because the Gemini API key is not configured.",
      });
    }

    const businessName = String(bizData.name || "Local Business").slice(0, 100);

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        "You are a visual art director designing layered CSS/Canvas hero banners and subtle storefront backgrounds. " +
        "Return strictly 6-digit hex colors (#RRGGBB) with cohesive gradients, two soft glow orb colors, and a subtle geometric pattern. " +
        "For hero banners, ensure rich depth with clear white/light text contrast. For full-page backdrops, prefer soft atmospheric gradients.",
      input:
        `Generate 3 distinct ${targetPurpose} visual compositions for:\n` +
        `- Business: ${businessName}\n` +
        `- Category: ${cleanCategory}\n` +
        `- Brand Primary Color Hint: ${seedPrimary}\n` +
        `- Style Direction: ${cleanPrompt || "Clean, upscale, balanced contrast for Indian customers"}`,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            compositions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  mood: { type: "string" },
                  gradientFrom: { type: "string" },
                  gradientVia: { type: "string" },
                  gradientTo: { type: "string" },
                  angle: { type: "number" },
                  orb1Color: { type: "string" },
                  orb2Color: { type: "string" },
                  pattern: { type: "string", enum: ["none", "dots", "grid", "rings", "diagonal", "waves"] },
                  textColor: { type: "string" },
                  accentColor: { type: "string" },
                },
                required: [
                  "name",
                  "mood",
                  "gradientFrom",
                  "gradientTo",
                  "angle",
                  "orb1Color",
                  "orb2Color",
                  "pattern",
                  "textColor",
                  "accentColor",
                ],
              },
            },
          },
          required: ["compositions"],
        },
      },
    });

    const parsed = extractGeminiJson(interaction.output_text);
    const rawItems = Array.isArray(parsed?.compositions) ? parsed.compositions.slice(0, 3) : [];
    if (rawItems.length === 0) {
      return res.status(502).json({ error: "AI did not return banner options. Please try again." });
    }

    const compositions = rawItems.map((c: any, idx: number) => ({
      id: `ai_banner_${Date.now()}_${idx}`,
      name: String(c?.name || `Banner Concept ${idx + 1}`).slice(0, 50),
      mood: String(c?.mood || "Balanced layered gradient").slice(0, 100),
      gradientFrom: safeHex(c?.gradientFrom, seedPrimary),
      gradientVia: c?.gradientVia ? safeHex(c?.gradientVia, seedPrimary) : undefined,
      gradientTo: safeHex(c?.gradientTo, "#0F172A"),
      angle: Number.isFinite(Number(c?.angle)) ? Math.max(0, Math.min(360, Number(c.angle))) : 135,
      orb1Color: safeHex(c?.orb1Color, "#FFFFFF"),
      orb2Color: safeHex(c?.orb2Color, seedPrimary),
      pattern: safeEnum(c?.pattern, VALID_BANNER_PATTERNS, "rings"),
      textColor: safeHex(c?.textColor, "#FFFFFF"),
      accentColor: safeHex(c?.accentColor, "#BBF7D0"),
    }));

    return res.json({ success: true, compositions });
  } catch (err: any) {
    console.error("[AI Design Studio] Banner composition error:", err?.message || err);
    return res.status(500).json({
      error: "Could not generate banner concepts right now. Please try again in a moment.",
    });
  }
});

// 11. Authoritative Backend Notification Trigger (Protected with Rate Limiting, Event Sanitization & Entity Verification)
const notifLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 30, message: "Notification rate limit exceeded." });

app.post("/api/notifications/trigger", notifLimiter, async (req: express.Request, res: express.Response) => {
  try {
    const { businessId, type, title, message, entityType, entityId, idempotencyKey, metadata } = req.body;
    if (!businessId || !type || !title || !message) {
      return res.status(400).json({ success: false, error: "Missing required notification fields." });
    }

    const safeType = String(type).slice(0, 50).toLowerCase();
    const FORBIDDEN_PUBLIC_TYPES = new Set(["payment", "refund", "subscription", "payout"]);
    
    // Check if caller is authenticated
    const authHeader = req.headers.authorization;
    let decodedToken: any = null;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const idToken = authHeader.split("Bearer ")[1];
        decodedToken = await getAuth().verifyIdToken(idToken);
      } catch {}
    }

    const biz = await readPublicDoc(["businesses"], businessId);
    if (!biz) {
      return res.status(404).json({ success: false, error: "Business profile not found." });
    }
    const isOwner = decodedToken ? await isVerifiedBusinessOwnerOrAdmin(biz, decodedToken) : false;

    // Unauthenticated callers CANNOT create financial notifications
    if (FORBIDDEN_PUBLIC_TYPES.has(safeType) && !isOwner) {
      return res.status(403).json({ success: false, error: "Unauthorized notification event type. Payment and refund notifications are server-authoritative only." });
    }

    // Verify publicly readable entities exist (private subcollections are owner-only on read)
    if (safeType === "review" && entityId) {
      const entityData = await readPublicDoc(["businesses", businessId, "reviews"], String(entityId));
      if (!entityData) {
        console.warn(`[Notification Trigger] Discarding spoofed notification for non-existent review: ${entityId}`);
        return res.status(404).json({ success: false, error: "Associated review entity not found in business records." });
      }
    } else if (!isOwner && !["order", "booking", "consultation", "event", "quote", "review"].includes(safeType)) {
      return res.status(403).json({ success: false, error: "Only the verified business owner can trigger custom notifications." });
    }

    const isCreator = biz.profileType === "creator" || biz.storeType === "creator" || biz.type === "digital_creator";
    const profileType = isCreator ? "creator" : "vendor";

    const rawNotifId = idempotencyKey || `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const notifId = String(rawNotifId).replace(/[^a-zA-Z0-9_\-:.]/g, "_").slice(0, 150);
    const notifRef = adminDb.collection("businesses").doc(businessId).collection("notifications").doc(notifId);

    const notifData: Record<string, any> = {
      id: notifId,
      businessId,
      ownerId: biz.ownerId || null,
      profileType,
      type: safeType,
      title: String(title).slice(0, 150),
      message: String(message || "").slice(0, 500),
      metadata: metadata || {},
      read: false,
      createdAt: Date.now(),
    };
    if (entityType) notifData.entityType = String(entityType).slice(0, 50);
    if (entityId) notifData.entityId = String(entityId).slice(0, 100);

    try {
      await notifRef.set(notifData, { merge: false });
    } catch (writeErr: any) {
      if (idempotencyKey && (writeErr?.code === 6 || writeErr?.code === "already-exists")) {
        return res.json({ success: true, notification: notifData, deduplicated: true });
      }
      throw writeErr;
    }
    res.json({ success: true, notification: notifData });
  } catch (err: any) {
    console.error("Error triggering server notification:", err);
    res.status(500).json({ success: false, error: err.message || "Failed to trigger notification." });
  }
});

// 12. Authoritative Profile Creation & Onboarding (Strict verifyAuth & Immutable Owner Assignment)
app.post("/api/businesses/create", verifyAuth, async (req: any, res: express.Response) => {
  try {
    const authenticatedUid = req.user?.uid;
    if (!authenticatedUid) {
      return res.status(401).json({ error: "User must be authenticated to create a profile." });
    }

    const { business } = req.body;
    if (!business || !business.name) {
      return res.status(400).json({ error: "Missing required business profile details." });
    }

    const isPlatformAdmin = await isDecodedAdminUser(req.user);

    // Prevent privilege escalation & mass assignment on creation
    const requestedPlan = String(business.subscriptionPlan || "").toLowerCase();
    const requestedStatus = String(business.subscriptionStatus || "").toLowerCase();
    const safePlan = isPlatformAdmin
      ? (requestedPlan || "free")
      : (["free", "starter", "trial"].includes(requestedPlan) ? requestedPlan : "trial");
    const safeStatus = isPlatformAdmin
      ? (requestedStatus || "trial")
      : (["trial", "inactive", "pending"].includes(requestedStatus) ? requestedStatus : "trial");

    const businessId = (typeof business.id === "string" && /^[a-zA-Z0-9_\-]{3,120}$/.test(business.id))
      ? business.id
      : `biz_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Prevent overwriting an existing business belonging to another user
    const existingSnap = await adminDb.collection("businesses").doc(businessId).get();
    if (existingSnap.exists && !isPlatformAdmin && !(await isVerifiedBusinessOwnerOrAdmin(existingSnap.data(), req.user))) {
      return res.status(403).json({ error: "Forbidden: Business ID already belongs to another account." });
    }

    const normalizedSlug = String(business.slug || business.name || "page")
      .toLowerCase()
      .trim()
      .replace(/^@+/, "")
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || `page-${Date.now().toString(36).slice(-4)}`;

    if (!existingSnap.exists) {
      const slugConflictSnap = await adminDb
        .collection("businesses")
        .where("slug", "==", normalizedSlug)
        .limit(3)
        .get();
      const hasActiveConflict = slugConflictSnap.docs.some((d) => d.id !== businessId && d.data()?.status !== "deleted");
      if (hasActiveConflict) {
        return res.status(409).json({
          error: `The URL "pagebee.in/${normalizedSlug}" is already taken. Please choose another top-level slug.`,
        });
      }
    }

    // Strip server-authoritative / privileged fields for non-admins
    const sanitizedInput: Record<string, any> = { ...business };
    if (!isPlatformAdmin) {
      const PRIVILEGED_FIELDS = [
        "isPlatformAdmin",
        "isAdmin",
        "masterAdmin",
        "isVerified",
        "planExpiresAt",
        "subscriptionExpiry",
        "razorpayLinkedAccountId",
        "routeAccountId",
        "routeBankSettlement",
        "routeAccountStatus",
        "payoutAccountId",
        "commissionRate",
      ];
      for (const field of PRIVILEGED_FIELDS) {
        delete sanitizedInput[field];
      }
    }

    const resolvedPageType =
      sanitizedInput.pageType ||
      sanitizedInput.specializedTemplate ||
      (Array.isArray(sanitizedInput.enabledModules) && sanitizedInput.enabledModules.length > 0
        ? sanitizedInput.enabledModules[0]
        : undefined) ||
      sanitizedInput.primaryDestination ||
      (sanitizedInput.profileType === "creator" ? "bio" : "storefront");

    const now = Date.now();
    const finalBusiness = {
      ...sanitizedInput,
      id: businessId,
      slug: normalizedSlug,
      username: sanitizedInput.username ? String(sanitizedInput.username).toLowerCase().replace(/^@+/, "") : normalizedSlug,
      pageType: resolvedPageType,
      ownerId: isPlatformAdmin && business.ownerId ? business.ownerId : authenticatedUid,
      ownerEmail: sanitizedInput.ownerEmail || req.user?.email || sanitizedInput.email,
      subscriptionPlan: safePlan,
      subscriptionStatus: safeStatus,
      isVerified: isPlatformAdmin ? Boolean(business.isVerified) : false,
      isPlatformAdmin: false,
      createdAt: existingSnap.exists ? (existingSnap.data()?.createdAt || now) : (sanitizedInput.createdAt || now),
      updatedAt: now,
    };

    await adminDb.collection("businesses").doc(businessId).set(finalBusiness);
    cacheBusinessOnServer(finalBusiness);

    res.json({ success: true, business: finalBusiness });
  } catch (err: any) {
    console.error("[Backend] Error creating business profile:", err);
    res.status(500).json({ error: err.message || "Failed to create business profile." });
  }
});

// 13. Authoritative Fetch of User's Businesses by Owner ID / Email / Admin (Protected against Cross-Tenant IDOR)
app.get("/api/businesses/owner/:ownerId", verifyAuth, async (req: any, res: express.Response) => {
  try {
    const { ownerId } = req.params;
    if (!ownerId) {
      return res.status(400).json({ error: "Missing ownerId parameter." });
    }

    const callerUid = req.user?.uid;
    const callerEmail = typeof req.user?.email === "string" ? req.user.email.trim() : "";
    const isPlatformAdmin = await isDecodedAdminUser(req.user);

    // Security Invariant: Caller can ONLY fetch their own businesses unless they are platform admin
    if (callerUid !== ownerId && !isPlatformAdmin) {
      return res.status(403).json({ error: "Access denied: You cannot view businesses belonging to another owner." });
    }

    try {
      const foundMap = new Map<string, any>();
      const runOwnerQueries = async (useAdmin: boolean) => {
        if (useAdmin) {
          const col = adminDb.collection("businesses");
          const adminQueries: Promise<any>[] = [
            col.where("ownerId", "==", ownerId).get(),
          ];
          if (callerEmail) {
            adminQueries.push(
              col.where("email", "==", callerEmail).get(),
              col.where("email", "==", callerEmail.toLowerCase()).get(),
              col.where("ownerEmail", "==", callerEmail).get(),
              col.where("ownerEmail", "==", callerEmail.toLowerCase()).get(),
              col.where("ownerId", "==", callerEmail.toLowerCase()).get(),
            );
          }
          if (isPlatformAdmin) {
            adminQueries.push(col.limit(100).get());
          }
          return Promise.allSettled(adminQueries);
        } else {
          const queries = [
            getDocs(query(collection(serverDb, "businesses"), where("ownerId", "==", ownerId))),
          ];
          if (callerEmail) {
            queries.push(
              getDocs(query(collection(serverDb, "businesses"), where("email", "==", callerEmail))),
              getDocs(query(collection(serverDb, "businesses"), where("email", "==", callerEmail.toLowerCase()))),
              getDocs(query(collection(serverDb, "businesses"), where("ownerEmail", "==", callerEmail))),
              getDocs(query(collection(serverDb, "businesses"), where("ownerEmail", "==", callerEmail.toLowerCase()))),
              getDocs(query(collection(serverDb, "businesses"), where("ownerId", "==", callerEmail.toLowerCase()))),
            );
          }
          if (isPlatformAdmin) {
            queries.push(getDocs(query(collection(serverDb, "businesses"), limit(100))));
          }
          return Promise.allSettled(queries);
        }
      };

      let snaps = await runOwnerQueries(true);
      const anyFulfilled = snaps.some((s) => s.status === "fulfilled");
      if (!anyFulfilled) {
        snaps = await runOwnerQueries(false);
      }

      for (const resSnap of snaps) {
        if (resSnap.status === "fulfilled") {
          for (const d of resSnap.value.docs) {
            const data = { ...d.data(), id: d.id } as any;
            if (data.status !== "deleted" && !foundMap.has(d.id)) {
              foundMap.set(d.id, data);
            }
          }
        }
      }

      const businesses = Array.from(foundMap.values()).sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
      return res.json({ success: true, businesses });
    } catch (dbErr: any) {
      console.warn("[Backend] query notice for owner businesses:", dbErr?.message);
      return res.json({ success: true, businesses: [] });
    }
  } catch (err: any) {
    console.error("[Backend] Error in owner businesses endpoint:", err);
    res.json({ success: true, businesses: [] });
  }
});

// =========================================================================
// Server-Side Business Slug Cache & Public Lookup (Quota-Safe Fallback)
// =========================================================================
const SERVER_BIZ_CACHE_TTL_MS = 5 * 60 * 1000;
const serverBusinessCache = new Map<string, { data: any; cachedAt: number }>();
let serverQuotaCooldownUntil = 0;

function isServerQuotaErr(err: any): boolean {
  const code = String(err?.code || "").toLowerCase();
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    code === "resource-exhausted" ||
    msg.includes("quota limit exceeded") ||
    msg.includes("quota exceeded") ||
    msg.includes("free daily")
  );
}

function cacheBusinessOnServer(biz: any) {
  if (!biz || biz.status === "deleted") return;
  const now = Date.now();
  const keys = new Set<string>();
  if (biz.id) keys.add(String(biz.id).trim().toLowerCase());
  if (biz.slug) keys.add(String(biz.slug).trim().toLowerCase());
  if (biz.username) keys.add(String(biz.username).trim().toLowerCase().replace(/^@/, ""));
  for (const k of keys) {
    if (k) serverBusinessCache.set(k, { data: biz, cachedAt: now });
  }
}

async function resolveBusinessOnServer(rawSlug: string): Promise<{
  business: any | null;
  quotaExceeded: boolean;
}> {
  const slug = decodeURIComponent(String(rawSlug || "")).trim().replace(/^@/, "");
  const lowerSlug = slug.toLowerCase();
  if (!slug) return { business: null, quotaExceeded: false };

  // 1. Fresh server memory cache
  const cached = serverBusinessCache.get(lowerSlug) || serverBusinessCache.get(slug.toLowerCase());
  if (cached && Date.now() - cached.cachedAt < SERVER_BIZ_CACHE_TTL_MS) {
    return { business: cached.data, quotaExceeded: false };
  }

  // 2. If server Firestore quota is in cooldown, serve stale cached entry cleanly if present
  if (Date.now() < serverQuotaCooldownUntil) {
    return { business: cached?.data || null, quotaExceeded: !cached?.data };
  }

  let quotaExceeded = false;
  let bizData: any = null;

  try {
    if (!adminDb) throw new Error("Firebase Admin Firestore unavailable");
    const col = adminDb.collection("businesses");
    const sSnap = await col.where("slug", "==", slug).limit(1).get();
    if (!sSnap.empty) {
      bizData = { ...sSnap.docs[0].data(), id: sSnap.docs[0].id };
    } else if (slug !== lowerSlug) {
      const lSnap = await col.where("slug", "==", lowerSlug).limit(1).get();
      if (!lSnap.empty) {
        bizData = { ...lSnap.docs[0].data(), id: lSnap.docs[0].id };
      }
    }

    if (!bizData) {
      const uSnap = await col.where("username", "==", lowerSlug).limit(1).get();
      if (!uSnap.empty) {
        bizData = { ...uSnap.docs[0].data(), id: uSnap.docs[0].id };
      }
    }

    if (!bizData) {
      const idSnap = await col.doc(slug).get();
      if (idSnap.exists) {
        bizData = { ...idSnap.data(), id: idSnap.id };
      }
    }
  } catch (adminErr: any) {
    try {
      if (!serverDb) return { business: cached?.data || null, quotaExceeded: false };
      const qSlug = query(collection(serverDb, "businesses"), where("slug", "==", slug), limit(1));
      const sSnap = await getDocs(qSlug);
      if (!sSnap.empty) {
        bizData = { ...sSnap.docs[0].data(), id: sSnap.docs[0].id };
      } else if (slug !== lowerSlug) {
        const qLower = query(collection(serverDb, "businesses"), where("slug", "==", lowerSlug), limit(1));
        const lSnap = await getDocs(qLower);
        if (!lSnap.empty) {
          bizData = { ...lSnap.docs[0].data(), id: lSnap.docs[0].id };
        }
      }

      if (!bizData) {
        const uSnap = await getDocs(query(collection(serverDb, "businesses"), where("username", "==", lowerSlug), limit(1)));
        if (!uSnap.empty) {
          bizData = { ...uSnap.docs[0].data(), id: uSnap.docs[0].id };
        }
      }

      if (!bizData) {
        const idSnap = await getDoc(doc(serverDb, "businesses", slug));
        if (idSnap.exists()) {
          bizData = { ...idSnap.data(), id: idSnap.id };
        }
      }
    } catch (err: any) {
      if (isServerQuotaErr(err)) {
        quotaExceeded = true;
        serverQuotaCooldownUntil = Date.now() + 2 * 60 * 1000;
      }
    }
  }

  if (bizData) {
    if (bizData.status === "deleted") {
      return { business: null, quotaExceeded: false };
    }
    cacheBusinessOnServer(bizData);
    return { business: bizData, quotaExceeded: false };
  }

  if (quotaExceeded && cached?.data) {
    return { business: cached.data, quotaExceeded: false };
  }

  return { business: null, quotaExceeded };
}

// Public cached business lookup fallback for public storefront URLs
app.get("/api/public/business/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    const result = await resolveBusinessOnServer(slug);
    if (result.business) {
      return res.json({ found: true, business: result.business });
    }
    return res.json({
      found: false,
      quotaExceeded: result.quotaExceeded,
    });
  } catch (err: any) {
    return res.json({
      found: false,
      quotaExceeded: isServerQuotaErr(err),
    });
  }
});

// Warm server cache when owner creates/updates/loads businesses
app.post("/api/public/business-cache", verifyAuth, async (req: any, res) => {
  try {
    const businesses = Array.isArray(req.body?.businesses)
      ? req.body.businesses
      : req.body?.business
      ? [req.body.business]
      : [];
    const isAdmin = await isDecodedAdminUser(req.user);
    for (const biz of businesses.slice(0, 25)) {
      if (!biz || typeof biz.id !== "string" || !biz.id.trim()) continue;
      if (isAdmin) {
        cacheBusinessOnServer(biz);
        continue;
      }
      // Verify against authoritative Firestore record if it exists; otherwise require matching ownerId
      const existing = await readPublicDoc(["businesses"], biz.id);
      if (existing) {
        if (await isVerifiedBusinessOwnerOrAdmin(existing, req.user)) {
          cacheBusinessOnServer(existing);
        }
      } else if (biz.ownerId && (await isVerifiedBusinessOwnerOrAdmin(biz, req.user))) {
        cacheBusinessOnServer(biz);
      }
    }
    res.json({ success: true });
  } catch {
    res.json({ success: false });
  }
});

// =========================================================================
// Server-Side SEO, AEO, GEO, Sitemap, Robots & Dynamic Open Graph Engine
// =========================================================================
interface ServerSeoFaqItem {
  question: string;
  answer: string;
}

interface ServerSeoConfig {
  googleVerification: string;
  bingVerification: string;
  clarityProjectId: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultOgImage: string;
  canonicalBaseUrl: string;
  keywords: string;
  allowIndexing: boolean;
  organizationName: string;
  founderName: string;
  countryRegion: string;
  includeLocalBusinessSchema: boolean;
  includeSoftwareAppSchema: boolean;
  aeoFaqs: ServerSeoFaqItem[];
  lastSitemapPingAt?: number;
  lastSitemapUrlCount?: number;
}

const DEFAULT_SERVER_AEO_FAQS: ServerSeoFaqItem[] = [
  {
    question: "What is the best free link in bio tool in India with direct UPI payments?",
    answer:
      "PageBee combines a link-in-bio page with a WhatsApp online store, Reel Code (#12) product finder, digital downloads, bookings, and direct 0% commission UPI payments via GPay, PhonePe, Paytm, and BHIM.",
  },
  {
    question: "How can I create a free WhatsApp online store without commission in India?",
    answer:
      "Sign up free on PageBee, add products or menu items with photos and prices, enter your WhatsApp number and UPI ID, and share your link or QR code. Customers pay you directly and send itemized orders straight to your WhatsApp with 0% commission.",
  },
  {
    question: "How do I sell PDFs, ebooks, presets, or Notion templates online in India?",
    answer:
      "Enable Digital Products on PageBee, upload your file, set your INR price, and share the link. Buyers pay via Razorpay or UPI and receive secure expiring download links automatically.",
  },
  {
    question: "Is there a digital loyalty stamp card app for cafes, salons, and retail shops?",
    answer:
      "Yes. Customers scan your printed A4 Counter QR without installing any app, earn loyalty stamps, and redeem single-use verified gift passes right at your billing counter.",
  },
  {
    question: "How does Instagram Reel Code (#12) product search work?",
    answer:
      "Assign short codes like #12 or #07 to any product, affiliate link, PDF, or booking service. Followers type that code on your PageBee page to jump straight to the exact item.",
  },
  {
    question: "Can salons, coaches, tutors, and doctors accept appointment bookings online?",
    answer:
      "Yes. Enable the Bookings module to display time slots, accept 1:1 consultation or salon appointments, and manage customer bookings and WhatsApp follow-ups from one dashboard.",
  },
];

const DEFAULT_SERVER_SEO: ServerSeoConfig = {
  googleVerification: "R4dAqtGa80Kf66QkWWSs27d0wMKPFBuZBRaXDso-98k",
  bingVerification: "",
  clarityProjectId: "",
  defaultTitle: "PageBee — Free WhatsApp Online Store, Link in Bio, Digital Products & Booking Tool India",
  defaultDescription:
    "Create a free WhatsApp online store, link in bio page, digital catalog, PDF download store, loyalty stamp card, appointment booking page, event tickets & QR counter standee in India with 0% commission direct UPI payments.",
  defaultOgImage: "https://pagebee.in/og-banner.png",
  canonicalBaseUrl: "https://pagebee.in",
  keywords:
    "link in bio india, free whatsapp online store builder, zero commission online store india, digital product catalog maker, sell pdf online india, digital loyalty stamp card app, salon appointment booking link, instagram reel code finder, qr menu standee india, event ticketing upi india, custom quote payment link, voice video reviews widget, freelancer rate card maker, creator commerce platform india, pagebee, pagebee.in",
  allowIndexing: true,
  organizationName: "PageBee",
  founderName: "",
  countryRegion: "India",
  includeLocalBusinessSchema: true,
  includeSoftwareAppSchema: true,
  aeoFaqs: DEFAULT_SERVER_AEO_FAQS,
};

let cachedServerSeo: { data: ServerSeoConfig; cachedAt: number } | null = null;
let cachedSitemapXml: { xml: string; urlCount: number; cachedAt: number } | null = null;
const SERVER_SEO_TTL_MS = 60 * 1000;
const SERVER_SITEMAP_TTL_MS = 5 * 60 * 1000;

function sanitizeServerGscToken(raw?: string | null): string {
  const val = String(raw || "").trim();
  if (!val) return "";
  const match = val.match(/content=["']([^"']+)["']/i);
  if (match?.[1]) return match[1].trim();
  if (val.toLowerCase().startsWith("google-site-verification=")) {
    return val.slice("google-site-verification=".length).trim();
  }
  return val;
}

function sanitizeServerBingToken(raw?: string | null): string {
  const val = String(raw || "").trim();
  if (!val) return "";
  const match = val.match(/content=["']([^"']+)["']/i);
  if (match?.[1]) return match[1].trim();
  if (val.toLowerCase().startsWith("msvalidate.01=")) {
    return val.slice("msvalidate.01=".length).trim();
  }
  return val.replace(/[<>"'`\s]/g, "").slice(0, 128);
}

function sanitizeServerClarityId(raw?: string | null): string {
  const val = String(raw || "").trim();
  if (!val) return "";
  return /^[a-zA-Z0-9_-]{4,40}$/.test(val) ? val : "";
}

function stripHtmlAndTruncateServer(raw: string, maxLen = 155): string {
  const clean = String(raw || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3).trim()}...`;
}

function resolveAbsoluteHttpsUrl(rawUrl: string | undefined | null, baseUrl: string, fallback: string): string {
  const candidate = String(rawUrl || "").trim();
  if (!candidate) return fallback;
  if (candidate.startsWith("https://")) return candidate;
  if (candidate.startsWith("http://")) return `https://${candidate.slice(7)}`;
  if (candidate.startsWith("/")) {
    return `${baseUrl.replace(/\/+$/, "")}${candidate.replace(/ /g, "%20")}`;
  }
  return fallback;
}

async function getServerSeoConfig(forceFresh = false): Promise<ServerSeoConfig> {
  if (!forceFresh && cachedServerSeo && Date.now() - cachedServerSeo.cachedAt < SERVER_SEO_TTL_MS) {
    return cachedServerSeo.data;
  }
  try {
    const primary = await readPublicDoc(["system_settings"], "seo_config");
    const legacy = primary ? null : await readPublicDoc(["platform_settings"], "seo");
    const raw = primary || legacy;
    if (raw) {
      const rawFaqs = Array.isArray(raw.aeoFaqs)
        ? raw.aeoFaqs
            .map((item: any) => ({
              question: String(item?.question || "").trim(),
              answer: String(item?.answer || "").trim(),
            }))
            .filter((item: ServerSeoFaqItem) => item.question.length > 0 && item.answer.length > 0)
        : DEFAULT_SERVER_AEO_FAQS;
      const normalized: ServerSeoConfig = {
        googleVerification: sanitizeServerGscToken(raw.googleVerification) || DEFAULT_SERVER_SEO.googleVerification,
        bingVerification: sanitizeServerBingToken(raw.bingVerification),
        clarityProjectId: sanitizeServerClarityId(raw.clarityProjectId),
        defaultTitle: String(raw.defaultTitle || raw.metaTitle || DEFAULT_SERVER_SEO.defaultTitle).trim(),
        defaultDescription: String(raw.defaultDescription || raw.metaDescription || DEFAULT_SERVER_SEO.defaultDescription).trim(),
        defaultOgImage: String(raw.defaultOgImage || DEFAULT_SERVER_SEO.defaultOgImage).trim(),
        canonicalBaseUrl: String(raw.canonicalBaseUrl || DEFAULT_SERVER_SEO.canonicalBaseUrl).trim().replace(/\/+$/, "") || "https://pagebee.in",
        keywords: String(raw.keywords || DEFAULT_SERVER_SEO.keywords).trim(),
        allowIndexing: raw.allowIndexing !== false,
        organizationName: String(raw.organizationName || "PageBee").trim() || "PageBee",
        founderName: String(raw.founderName || "").trim(),
        countryRegion: String(raw.countryRegion || "India").trim() || "India",
        includeLocalBusinessSchema: raw.includeLocalBusinessSchema !== false,
        includeSoftwareAppSchema: raw.includeSoftwareAppSchema !== false,
        aeoFaqs: rawFaqs.length > 0 ? rawFaqs : DEFAULT_SERVER_AEO_FAQS,
        lastSitemapPingAt: raw.lastSitemapPingAt,
        lastSitemapUrlCount: raw.lastSitemapUrlCount,
      };
      cachedServerSeo = { data: normalized, cachedAt: Date.now() };
      return normalized;
    }
  } catch (err) {
    console.warn("[SEO Config] Fallback to default server SEO config:", err);
  }
  cachedServerSeo = { data: { ...DEFAULT_SERVER_SEO }, cachedAt: Date.now() };
  return cachedServerSeo.data;
}

async function fetchAllActivePublicBusinesses(): Promise<any[]> {
  const results: any[] = [];
  const seenSlugs = new Set<string>();

  const pushBiz = (data: any, id: string) => {
    if (!data) return;
    const status = String(data.status || "active").toLowerCase();
    if (status === "deleted" || status === "suspended" || status === "blocked") return;
    const slug = String(data.slug || data.username || "").trim().replace(/^@/, "");
    if (!slug) return;
    const key = slug.toLowerCase();
    if (seenSlugs.has(key)) return;
    seenSlugs.add(key);
    results.push({ ...data, id, slug });
  };

  try {
    if (!adminDb) throw new Error("Firebase Admin Firestore unavailable");
    const snap = await adminDb.collection("businesses").limit(1000).get();
    snap.docs.forEach((d) => pushBiz(d.data(), d.id));
  } catch {
    try {
      if (!serverDb) throw new Error("Server Firestore unavailable");
      const snap = await getDocs(query(collection(serverDb, "businesses"), limit(1000)));
      snap.docs.forEach((d) => pushBiz(d.data(), d.id));
    } catch {
      for (const entry of serverBusinessCache.values()) {
        if (entry?.data) {
          pushBiz(entry.data, entry.data.id || entry.data.slug || "");
        }
      }
    }
  }

  return results;
}

async function fetchStoreExtrasForSchema(businessId: string): Promise<{
  ratingValue: number;
  reviewCount: number;
  offers: Array<{ name: string; price?: number }>;
}> {
  let ratingValue = 0;
  let reviewCount = 0;
  const offers: Array<{ name: string; price?: number }> = [];

  try {
    let revDocs: any[] = [];
    try {
      if (!adminDb) throw new Error("Admin DB unavailable");
      const revSnap = await adminDb.collection("businesses").doc(businessId).collection("reviews").limit(30).get();
      revDocs = revSnap.docs.map((d) => d.data());
    } catch {
      if (serverDb) {
        const revSnap = await getDocs(query(collection(serverDb, "businesses", businessId, "reviews"), limit(30)));
        revDocs = revSnap.docs.map((d) => d.data());
      }
    }
    const approved = revDocs.filter((r) => r && r.isApproved !== false && r.status !== "rejected" && Number(r.rating) > 0);
    if (approved.length > 0) {
      const sum = approved.reduce((acc, r) => acc + Number(r.rating || 0), 0);
      ratingValue = sum / approved.length;
      reviewCount = approved.length;
    }
  } catch {}

  try {
    let catDocs: any[] = [];
    try {
      if (!adminDb) throw new Error("Admin DB unavailable");
      const catSnap = await adminDb.collection("businesses").doc(businessId).collection("catalog").limit(5).get();
      catDocs = catSnap.docs.map((d) => d.data());
    } catch {
      if (serverDb) {
        const catSnap = await getDocs(query(collection(serverDb, "businesses", businessId, "catalog"), limit(5)));
        catDocs = catSnap.docs.map((d) => d.data());
      }
    }
    for (const item of catDocs) {
      if (item && item.name && item.isAvailable !== false) {
        offers.push({ name: String(item.name), price: Number(item.price || 0) });
      }
    }
  } catch {}

  return { ratingValue, reviewCount, offers };
}

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function generateSitemapXml(baseUrl: string, forceFresh = false): Promise<{ xml: string; urlCount: number }> {
  if (!forceFresh && cachedSitemapXml && Date.now() - cachedSitemapXml.cachedAt < SERVER_SITEMAP_TTL_MS) {
    return { xml: cachedSitemapXml.xml, urlCount: cachedSitemapXml.urlCount };
  }

  const cleanBase = baseUrl.replace(/\/+$/, "");
  const todayIso = new Date().toISOString().split("T")[0];
  const businesses = await fetchAllActivePublicBusinesses();

  const urlEntries: string[] = [
    `  <url>\n    <loc>${escapeXml(`${cleanBase}/`)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
  ];

  // Dedicated high-intent SEO service landing pages (/tools/*)
  for (const tool of SEO_TOOLS_CATALOG) {
    urlEntries.push(
      `  <url>\n    <loc>${escapeXml(`${cleanBase}${tool.path}`)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`
    );
  }

  // Required legal & trust pages
  for (const staticPath of ["/privacy", "/terms", "/refund-policy", "/contact"]) {
    urlEntries.push(
      `  <url>\n    <loc>${escapeXml(`${cleanBase}${staticPath}`)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.4</priority>\n  </url>`
    );
  }

  // Public creator & vendor pages (canonical /@slug format)
  for (const biz of businesses) {
    const rawTs = Number(biz.updatedAt || biz.createdAt || Date.now());
    const lastmod = Number.isFinite(rawTs) && rawTs > 0 ? new Date(rawTs).toISOString().split("T")[0] : todayIso;
    const loc = `${cleanBase}/@${encodeURIComponent(String(biz.slug).trim())}`;
    urlEntries.push(
      `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join("\n")}\n</urlset>`;
  cachedSitemapXml = { xml, urlCount: urlEntries.length, cachedAt: Date.now() };
  return { xml, urlCount: urlEntries.length };
}

app.get("/robots.txt", async (req, res) => {
  try {
    const seo = await getServerSeoConfig();
    const host = req.get("host") || "pagebee.in";
    const protocol = req.headers["x-forwarded-proto"] ? String(req.headers["x-forwarded-proto"]) : "https";
    const baseUrl = (seo.canonicalBaseUrl || `${protocol}://${host}`).replace(/\/+$/, "");
    const lines = seo.allowIndexing
      ? [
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
          `Sitemap: ${baseUrl}/sitemap.xml`,
          `# AI & Answer Engine context: ${baseUrl}/llms.txt`,
          `# Full capability reference: ${baseUrl}/llms-full.txt`,
        ]
      : ["User-agent: *", "Disallow: /", "", `Sitemap: ${baseUrl}/sitemap.xml`];
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.status(200).send(lines.join("\n"));
  } catch {
    return res.status(200).type("text/plain").send("User-agent: *\nAllow: /\nSitemap: https://pagebee.in/sitemap.xml");
  }
});

app.get("/llms.txt", (req, res) => {
  const filePath = path.join(process.cwd(), "public", "llms.txt");
  if (fs.existsSync(filePath)) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.status(200).sendFile(filePath);
  }
  return res.status(200).type("text/plain").send("# PageBee.in\n> Free WhatsApp Online Store, Link in Bio, Digital Products, Bookings & Loyalty Stamp Card OS for India.\n\n- Website: https://pagebee.in\n- Full guide: https://pagebee.in/llms-full.txt\n");
});

app.get("/llms-full.txt", (req, res) => {
  const filePath = path.join(process.cwd(), "public", "llms-full.txt");
  if (fs.existsSync(filePath)) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.status(200).sendFile(filePath);
  }
  return res.status(200).type("text/plain").send("# PageBee.in Full Reference\nSee https://pagebee.in for all storefront, bio link, digital product, booking, event ticket, and QR loyalty modules.");
});

app.get("/sitemap.xml", async (req, res) => {
  try {
    const seo = await getServerSeoConfig();
    const host = req.get("host") || "pagebee.in";
    const protocol = req.headers["x-forwarded-proto"] ? String(req.headers["x-forwarded-proto"]) : "https";
    const baseUrl = seo.canonicalBaseUrl || `${protocol}://${host}`;
    const { xml } = await generateSitemapXml(baseUrl);
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.status(200).send(xml);
  } catch (err: any) {
    console.error("[Sitemap] Error generating sitemap:", err);
    return res
      .status(200)
      .type("application/xml")
      .send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://pagebee.in/</loc></url></urlset>');
  }
});

app.post("/api/admin/sitemap/ping", verifyAdminAuth, async (req, res) => {
  try {
    cachedServerSeo = null;
    cachedSitemapXml = null;
    const seo = await getServerSeoConfig(true);
    const host = req.get("host") || "pagebee.in";
    const protocol = req.headers["x-forwarded-proto"] ? String(req.headers["x-forwarded-proto"]) : "https";
    const baseUrl = seo.canonicalBaseUrl || `${protocol}://${host}`;
    const sitemapUrl = `${baseUrl}/sitemap.xml`;
    const { urlCount } = await generateSitemapXml(baseUrl, true);
    const generatedAt = Date.now();

    const targets = [
      { engine: "Google", url: `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}` },
      { engine: "Bing", url: `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}` },
    ];

    const pingResults = await Promise.all(
      targets.map(async (t) => {
        try {
          const resp = await fetch(t.url, { method: "GET", signal: AbortSignal.timeout(4000) });
          return { engine: t.engine, ok: resp.ok, status: resp.status };
        } catch {
          return { engine: t.engine, ok: false, status: 0 };
        }
      })
    );

    try {
      await adminDb.collection("system_settings").doc("seo_config").set(
        { lastSitemapPingAt: generatedAt, lastSitemapUrlCount: urlCount, updatedAt: generatedAt },
        { merge: true }
      );
    } catch {
      try {
        await setDoc(
          doc(serverDb, "system_settings", "seo_config"),
          { lastSitemapPingAt: generatedAt, lastSitemapUrlCount: urlCount, updatedAt: generatedAt },
          { merge: true }
        );
      } catch {}
    }

    return res.json({
      success: true,
      urlCount,
      sitemapUrl,
      generatedAt,
      pingResults,
    });
  } catch (err: any) {
    console.error("[Sitemap Ping] Failed:", err);
    return res.status(500).json({ error: err?.message || "Failed to regenerate sitemap" });
  }
});

function escapeHtmlMeta(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

interface ResolvedPageMeta {
  title: string;
  description: string;
  image: string;
  url: string;
  keywords: string;
  robots: string;
  googleVerification: string;
  bingVerification?: string;
  clarityProjectId?: string;
  ogType: "website" | "profile";
  siteName: string;
  jsonLd: Record<string, any>;
}

function buildToolSeoMeta(baseUrl: string, tool: SeoToolPageConfig, seo: ServerSeoConfig): ResolvedPageMeta {
  const cleanBase = (seo.canonicalBaseUrl || baseUrl || "https://pagebee.in").replace(/\/+$/, "");
  const fallbackImg = `${cleanBase}/og-banner.png`;
  const ogImage = resolveAbsoluteHttpsUrl(seo.defaultOgImage, cleanBase, fallbackImg);
  const canonicalUrl = `${cleanBase}${tool.path}`;
  const orgName = seo.organizationName || "PageBee";
  const countryRegion = seo.countryRegion || "India";

  return {
    title: tool.metaTitle,
    description: stripHtmlAndTruncateServer(tool.metaDescription, 160),
    image: ogImage,
    url: canonicalUrl,
    keywords: tool.keywords,
    robots: seo.allowIndexing ? "index, follow" : "noindex, nofollow",
    googleVerification: seo.googleVerification,
    bingVerification: seo.bingVerification,
    clarityProjectId: seo.clarityProjectId,
    ogType: "website",
    siteName: orgName,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          name: tool.h1,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web, iOS, Android",
          url: canonicalUrl,
          description: tool.metaDescription,
          areaServed: { "@type": "Country", name: countryRegion },
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "INR",
          },
          provider: {
            "@type": "Organization",
            name: orgName,
            url: cleanBase,
          },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: orgName, item: cleanBase },
            { "@type": "ListItem", position: 2, name: tool.h1, item: canonicalUrl },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: tool.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        },
      ],
    },
  };
}

function buildLandingMeta(baseUrl: string, seo: ServerSeoConfig): ResolvedPageMeta {
  const cleanBase = (seo.canonicalBaseUrl || baseUrl || "https://pagebee.in").replace(/\/+$/, "");
  const fallbackImg = `${cleanBase}/og-banner.png`;
  const ogImage = resolveAbsoluteHttpsUrl(seo.defaultOgImage, cleanBase, fallbackImg);
  const orgName = seo.organizationName || "PageBee";
  const countryRegion = seo.countryRegion || "India";
  const founderName = (seo.founderName || "").trim();
  const activeFaqs = seo.aeoFaqs && seo.aeoFaqs.length > 0 ? seo.aeoFaqs : DEFAULT_SERVER_AEO_FAQS;

  const graph: Array<Record<string, any>> = [
    {
      "@type": "Organization",
      "@id": `${cleanBase}/#organization`,
      name: orgName,
      alternateName: ["PageBee", "PageBee.in"],
      url: cleanBase,
      logo: `${cleanBase}/icons/icon-512.png`,
      ...(founderName ? { founder: { "@type": "Person", name: founderName } } : {}),
      areaServed: { "@type": "Country", name: countryRegion },
      sameAs: ["https://twitter.com/pagebeein", "https://instagram.com/pagebeein"],
    },
    {
      "@type": "WebSite",
      "@id": `${cleanBase}/#website`,
      url: cleanBase,
      name: orgName,
      description: seo.defaultDescription,
      publisher: { "@id": `${cleanBase}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${cleanBase}/?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];

  if (seo.includeLocalBusinessSchema !== false) {
    graph.push({
      "@type": "LocalBusiness",
      "@id": `${cleanBase}/#localbusiness`,
      name: orgName,
      url: cleanBase,
      image: ogImage,
      description: stripHtmlAndTruncateServer(seo.defaultDescription, 200),
      priceRange: "₹0 - ₹199",
      address: {
        "@type": "PostalAddress",
        addressCountry: countryRegion,
      },
      areaServed: { "@type": "Country", name: countryRegion },
    });
  }

  if (seo.includeSoftwareAppSchema !== false) {
    graph.push({
      "@type": "SoftwareApplication",
      "@id": `${cleanBase}/#software`,
      name: seo.defaultTitle || `${orgName} — WhatsApp Store, Link in Bio & Creator Commerce OS`,
      alternateName: ["PageBee", "PageBee.in"],
      operatingSystem: "Web, iOS, Android",
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "E-Commerce, Link in Bio, Booking & Loyalty Platform",
      areaServed: { "@type": "Country", name: countryRegion },
      inLanguage: ["en-IN", "en"],
      url: cleanBase,
      description: stripHtmlAndTruncateServer(seo.defaultDescription, 220),
      featureList: [
        "Zero-commission WhatsApp online store & product catalog",
        "Creator link-in-bio page with Instagram Reel Code (#12) instant finder",
        "Direct UPI payments (Google Pay, PhonePe, Paytm, BHIM) & Razorpay checkout",
        "Digital product & PDF download store with signed delivery links",
        "Digital loyalty stamp cards & counter QR offer passes",
        "1:1 consultation & salon appointment booking calendar",
        "Event ticketing with live seat holds & QR entry passes",
        "Custom quote & commission payment links for freelancers",
        "Voice, video & text customer review collection with embeddable widget",
        "Affiliate recommendations hub & media kit rate card",
        "Built-in CRM, custom forms, VIP membership passes & A4 QR standee generator",
      ],
      offers: [
        { "@type": "Offer", name: "Free Plan", price: "0", priceCurrency: "INR" },
        { "@type": "Offer", name: "Pro Plan", price: "199", priceCurrency: "INR" },
      ],
    });
  }

  graph.push({
    "@type": "ItemList",
    name: `${orgName} Core Modules & Business Tools`,
    itemListElement: SEO_TOOLS_CATALOG.map((tool, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: tool.h1,
      url: `${cleanBase}${tool.path}`,
    })),
  });

  if (activeFaqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: activeFaqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
  }

  return {
    title: seo.defaultTitle,
    description: stripHtmlAndTruncateServer(seo.defaultDescription, 160),
    image: ogImage,
    url: cleanBase,
    keywords: seo.keywords,
    robots: seo.allowIndexing ? "index, follow" : "noindex, nofollow",
    googleVerification: seo.googleVerification,
    bingVerification: seo.bingVerification,
    clarityProjectId: seo.clarityProjectId,
    ogType: "website",
    siteName: orgName,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": graph,
    },
  };
}

async function withMetaTimeout<T>(promise: Promise<T>, fallback: T, ms = 2500): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function getStoreMetaForPath(reqPath: string, host: string, protocol: string): Promise<ResolvedPageMeta | null> {
  try {
    const cleanHost = (host || "").toLowerCase().trim().split(":")[0].replace(/\.$/, "");
    let cleanPath = "";
    try {
      cleanPath = reqPath.split("?")[0].replace(/^\/+|\/+$/g, "");
    } catch {
      cleanPath = "";
    }
    if ((cleanPath.startsWith("api") && cleanPath !== "api/index") || cleanPath.includes(".")) {
      return null;
    }
    if (cleanPath === "api/index") {
      cleanPath = "";
    }

    const seo = await withMetaTimeout(getServerSeoConfig(), { ...DEFAULT_SERVER_SEO }, 1500);
    const baseUrl = seo.canonicalBaseUrl || `${protocol || "https"}://${cleanHost || "pagebee.in"}`;

    // Dedicated high-intent SEO service landing pages (/tools/:toolSlug)
    const matchedToolSlug = extractToolSlugFromPath(cleanPath ? `/${cleanPath}` : "/");
    if (matchedToolSlug) {
      const toolConfig = getSeoToolBySlug(matchedToolSlug);
      if (toolConfig) {
        return buildToolSeoMeta(baseUrl, toolConfig, seo);
      }
    }

    let slug = "";
    let moduleKey = "";
    let isSubdomainRoute = false;
    const reservedSubdomains = new Set(["www", "app", "admin", "api", "mail", "cdn", "staging", "dev", "static", "assets"]);
    const queryStr = reqPath.includes("?") ? reqPath.slice(reqPath.indexOf("?") + 1) : "";
    const queryParams = new URLSearchParams(queryStr);
    const queryView = (queryParams.get("view") || queryParams.get("tab") || "").toLowerCase().trim();

    if (cleanHost.endsWith(".pagebee.in")) {
      const subPrefix = cleanHost.slice(0, -".pagebee.in".length);
      if (subPrefix && !subPrefix.includes(".") && !reservedSubdomains.has(subPrefix)) {
        slug = subPrefix;
        isSubdomainRoute = true;
        if (cleanPath) {
          moduleKey = cleanPath.split("/")[0].toLowerCase().trim();
        }
      }
    }

    const prefixModuleSet = new Set([
      "store",
      "digital",
      "p",
      "portfolio",
      "creator",
      "card",
      "quote",
      "quotes",
      "reviews",
      "review",
      "testimonials",
      "events",
      "event",
      "consult",
      "consultations",
      "book",
      "recommendations",
      "affiliate",
      "picks",
      "offers",
      "reels",
      "vip",
      "stamp",
      "hub",
      "menu",
      "rate-card",
      "rates",
      "passes",
      "pass",
      "form",
      "forms",
    ]);

    const subRouteAllowlist = new Set([
      "offers",
      "reels",
      "vip",
      "stamp",
      "hub",
      "reviews",
      "review",
      "testimonials",
      "store",
      "portfolio",
      "p",
      "bio",
      "card",
      "consult",
      "consultations",
      "book",
      "events",
      "event",
      "quote",
      "quotes",
      "recommendations",
      "affiliate",
      "picks",
      "menu",
      "rate-card",
      "rates",
      "passes",
      "pass",
      "form",
      "forms",
    ]);

    if (!slug && cleanPath) {
      if (cleanPath.startsWith("@")) {
        const atParts = cleanPath.slice(1).split("/");
        slug = decodeURIComponent(atParts[0]);
        if (atParts[1]) moduleKey = atParts[1].toLowerCase().trim();
      } else {
        const parts = cleanPath.split("/");
        const prefix = parts[0].toLowerCase();
        if (prefixModuleSet.has(prefix) && parts[1]) {
          slug = decodeURIComponent(parts[1]).replace(/^@/, "");
          moduleKey = prefix;
        } else if (parts.length === 3 && parts[1].toLowerCase() === "collection" && parts[2]) {
          slug = decodeURIComponent(parts[0]).replace(/^@/, "");
          moduleKey = "store";
        } else if (parts.length >= 2 && subRouteAllowlist.has(parts[1].toLowerCase())) {
          slug = decodeURIComponent(parts[0]).replace(/^@/, "");
          moduleKey = parts[1].toLowerCase();
        } else if (
          parts.length === 1 &&
          !["login", "signup", "register", "admin", "master-admin", "dashboard", "settings", "onboarding", "privacy", "terms", "refund-policy", "contact", "tools", "collection", "collections", "embed"].includes(prefix)
        ) {
          slug = decodeURIComponent(parts[0]).replace(/^@/, "");
        }
      }
    }

    if (!moduleKey && queryView) {
      moduleKey = queryView;
    }

    if (!slug) {
      return buildLandingMeta(baseUrl, seo);
    }

    // If neither Admin SDK nor Client SDK could initialize, skip server-side OG lookup cleanly
    if (!isFirebaseAdminReady && !serverDb) {
      console.warn("[Meta Injection] Firebase unavailable; skipping server-side OG lookup.");
      return buildLandingMeta(baseUrl, seo);
    }

    const { business: bizData } = await withMetaTimeout(
      resolveBusinessOnServer(slug),
      { business: null, quotaExceeded: false },
      2500
    );
    if (!bizData || bizData.status === "deleted" || bizData.status === "suspended") {
      return buildLandingMeta(baseUrl, seo);
    }

    const name = bizData.name || "Store";
    const isCreator = bizData.profileType === "creator" || bizData.storeType === "creator";

    const getModuleMetaSuffix = (key: string): { titleSuffix: string; descFallback: string; subpath: string } | null => {
      switch (key) {
        case "affiliate":
        case "recommendations":
        case "picks":
          return {
            titleSuffix: "Recommended Gear & Affiliate Picks",
            descFallback: `Browse curated tools, gear, and exclusive deals recommended by ${name}.`,
            subpath: "/affiliate",
          };
        case "reviews":
        case "review":
        case "testimonials":
          return {
            titleSuffix: "Verified Customer Reviews",
            descFallback: `Read verified text, voice, and video reviews for ${name} — or share your experience.`,
            subpath: "/reviews",
          };
        case "menu":
        case "rate-card":
        case "rates":
          return {
            titleSuffix: "Rate Card & Menu",
            descFallback: `View services, pricing, and book directly on WhatsApp with ${name}.`,
            subpath: "/menu",
          };
        case "offers":
          return {
            titleSuffix: "Exclusive Offers & Deals",
            descFallback: `Claim active offers and discount passes from ${name}.`,
            subpath: "/offers",
          };
        case "passes":
        case "pass":
          return {
            titleSuffix: "Membership Passes",
            descFallback: `Explore prepaid passes and loyalty packages from ${name}.`,
            subpath: "/passes",
          };
        case "stamp":
          return {
            titleSuffix: "Loyalty Stamp Card",
            descFallback: `Collect digital stamps and unlock rewards at ${name}.`,
            subpath: "/stamp",
          };
        case "form":
        case "forms":
          return {
            titleSuffix: "Enquiry & Booking Form",
            descFallback: `Send an enquiry or booking request directly to ${name}.`,
            subpath: "/form",
          };
        case "portfolio":
        case "p":
          return {
            titleSuffix: bizData.portfolioSettings?.headline || "Work Portfolio",
            descFallback: bizData.portfolioSettings?.subheadline || `Explore projects and case studies by ${name}.`,
            subpath: "/portfolio",
          };
        case "consult":
        case "consultations":
        case "book":
          return {
            titleSuffix: "Book 1:1 Consultation",
            descFallback: `Pick a slot and book a session directly with ${name}.`,
            subpath: "/consult",
          };
        case "events":
        case "event":
          return {
            titleSuffix: "Events & Tickets",
            descFallback: `Reserve tickets and passes for upcoming events by ${name}.`,
            subpath: "/events",
          };
        case "quote":
        case "quotes":
          return {
            titleSuffix: "Request a Custom Quote",
            descFallback: `Share your requirements and get a personalized quote from ${name}.`,
            subpath: "/quote",
          };
        case "store":
        case "digital":
          return {
            titleSuffix: "Official Storefront",
            descFallback: `Browse products, catalog, and order directly on WhatsApp from ${name}.`,
            subpath: "/store",
          };
        default:
          return null;
      }
    };

    const moduleMeta = getModuleMetaSuffix(moduleKey);
    const subtitle = moduleMeta?.titleSuffix || bizData.tagline || bizData.category || (isCreator ? "Creator Hub" : "Official Storefront");
    const title = `${name} — ${subtitle} | PageBee.in`;

    const rawBio =
      bizData.seoMetaDescription ||
      bizData.bio ||
      bizData.description ||
      bizData.tagline ||
      moduleMeta?.descFallback ||
      (isCreator
        ? `${name} — Explore bio links, digital products, and bookings on PageBee.in.`
        : `${name} — Browse catalog, offers, and order directly on WhatsApp.`);
    const description = stripHtmlAndTruncateServer(rawBio, 155);

    const fallbackOg = resolveAbsoluteHttpsUrl(seo.defaultOgImage, baseUrl, `${baseUrl}/og-banner.png`);
    const rawImage =
      bizData.seoMetaImage ||
      bizData.coverImage ||
      bizData.banner ||
      bizData.logoUrl ||
      bizData.logo ||
      bizData.avatarUrl ||
      bizData.profileImage ||
      "";
    const fullImage = resolveAbsoluteHttpsUrl(rawImage, baseUrl, fallbackOg);

    const cleanSlug = encodeURIComponent(String(bizData.slug || slug).replace(/^@/, "").trim());
    const subSuffix = moduleMeta?.subpath || "";
    const canonicalUrl = isSubdomainRoute
      ? `https://${cleanHost}${subSuffix}`
      : `${baseUrl}/${cleanSlug}${subSuffix}`;

    const extras = bizData.id
      ? await withMetaTimeout(fetchStoreExtrasForSchema(bizData.id), { ratingValue: 0, reviewCount: 0, offers: [] }, 1200)
      : { ratingValue: 0, reviewCount: 0, offers: [] };
    const ratingValue = extras.ratingValue || Number(bizData.averageRating || bizData.rating || 0);
    const reviewCount = extras.reviewCount || Number(bizData.reviewCount || bizData.ratingCount || 0);

    const isService = ["service", "salon", "booking", "consulting"].includes(String(bizData.businessType || "").toLowerCase());
    const schemaType = isCreator ? "Person" : isService ? "ProfessionalService" : bizData.city ? "LocalBusiness" : "Store";

    const jsonLd: Record<string, any> = {
      "@context": "https://schema.org",
      "@type": schemaType,
      name,
      description,
      url: canonicalUrl,
      image: fullImage,
      telephone: bizData.whatsapp || bizData.phone || undefined,
    };

    if (isCreator) {
      jsonLd.jobTitle = bizData.portfolioSettings?.profession || bizData.category || "Creator";
    }

    if (bizData.city || bizData.state || bizData.address) {
      jsonLd.address = {
        "@type": "PostalAddress",
        streetAddress: bizData.address || undefined,
        addressLocality: bizData.city || undefined,
        addressRegion: bizData.state || undefined,
        addressCountry: "IN",
      };
      jsonLd.areaServed = [bizData.city, bizData.state, "India"].filter(Boolean);
    }

    if (ratingValue > 0 && reviewCount > 0) {
      jsonLd.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: ratingValue.toFixed(1),
        reviewCount,
      };
    }

    if (extras.offers.length > 0) {
      jsonLd.makesOffer = extras.offers.map((o) => ({
        "@type": "Offer",
        name: o.name,
        ...(o.price && o.price > 0 ? { price: String(o.price), priceCurrency: "INR" } : {}),
      }));
    }

    const keywords = [name, bizData.category, bizData.city, bizData.state, seo.keywords].filter(Boolean).join(", ");

    return {
      title,
      description,
      image: fullImage,
      url: canonicalUrl,
      keywords,
      robots: seo.allowIndexing ? "index, follow" : "noindex, nofollow",
      googleVerification: seo.googleVerification,
      bingVerification: seo.bingVerification,
      clarityProjectId: seo.clarityProjectId,
      ogType: isCreator ? "profile" : "website",
      siteName: seo.organizationName || "PageBee",
      jsonLd,
    };
  } catch (err) {
    console.warn("[Meta Injection] Error resolving store metadata:", err);
    return buildLandingMeta("https://pagebee.in", DEFAULT_SERVER_SEO);
  }
}

function injectOpenGraphMeta(html: string, meta: ResolvedPageMeta | null): string {
  if (!meta) return html;

  let result = html;
  const title = meta.title;
  const description = meta.description;
  const image = meta.image;
  const url = meta.url;

  result = result.replace(/<title>.*?<\/title>/i, `<title>${escapeHtmlMeta(title)}</title>`);
  result = result.replace(
    /<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="description" content="${escapeHtmlMeta(description)}" />`
  );
  if (meta.keywords) {
    result = result.replace(
      /<meta\s+name=["']keywords["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="keywords" content="${escapeHtmlMeta(meta.keywords)}" />`
    );
  }
  result = result.replace(
    /<meta\s+name=["']robots["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="robots" content="${escapeHtmlMeta(meta.robots)}" />`
  );
  result = result.replace(
    /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtmlMeta(url)}" />`
  );

  if (meta.googleVerification) {
    const gscTag = `<meta name="google-site-verification" content="${escapeHtmlMeta(meta.googleVerification)}" />`;
    if (/<meta\s+name=["']google-site-verification["'][^>]*\/?>/i.test(result)) {
      result = result.replace(/<meta\s+name=["']google-site-verification["'][^>]*\/?>/i, gscTag);
    } else if (/<!--\s*GSC_VERIFICATION_META\s*-->/i.test(result)) {
      result = result.replace(/<!--\s*GSC_VERIFICATION_META\s*-->/i, gscTag);
    } else {
      result = result.replace(/<\/head>/i, `  ${gscTag}\n  </head>`);
    }
  }

  const safeBing = sanitizeServerBingToken(meta.bingVerification);
  if (safeBing) {
    const bingTag = `<meta name="msvalidate.01" content="${escapeHtmlMeta(safeBing)}" />`;
    if (/<meta\s+name=["']msvalidate\.01["'][^>]*\/?>/i.test(result)) {
      result = result.replace(/<meta\s+name=["']msvalidate\.01["'][^>]*\/?>/i, bingTag);
    } else {
      result = result.replace(/<\/head>/i, `  ${bingTag}\n  </head>`);
    }
  }

  const safeClarity = sanitizeServerClarityId(meta.clarityProjectId);
  if (safeClarity && !result.includes("id=\"pagebee-ms-clarity\"")) {
    const clarityScript = `<script id="pagebee-ms-clarity">(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${encodeURIComponent(safeClarity)}");</script>`;
    result = result.replace(/<\/head>/i, `  ${clarityScript}\n  </head>`);
  }

  result = result.replace(
    /<meta\s+property=["']og:type["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:type" content="${escapeHtmlMeta(meta.ogType)}" />`
  );
  result = result.replace(
    /<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtmlMeta(title)}" />`
  );
  result = result.replace(
    /<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtmlMeta(description)}" />`
  );
  result = result.replace(
    /<meta\s+property=["']og:image["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtmlMeta(image)}" />`
  );
  result = result.replace(
    /<meta\s+property=["']og:image:secure_url["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:image:secure_url" content="${escapeHtmlMeta(image)}" />`
  );
  result = result.replace(
    /<meta\s+property=["']og:image:alt["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:image:alt" content="${escapeHtmlMeta(title)}" />`
  );
  result = result.replace(
    /<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtmlMeta(url)}" />`
  );
  result = result.replace(
    /<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtmlMeta(title)}" />`
  );
  result = result.replace(
    /<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtmlMeta(description)}" />`
  );
  result = result.replace(
    /<meta\s+name=["']twitter:image["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtmlMeta(image)}" />`
  );

  if (meta.jsonLd) {
    const serialized = JSON.stringify(meta.jsonLd).replace(/<\/script>/gi, "<\\/script>");
    result = result.replace(
      /<script\s+type=["']application\/ld\+json["']\s+id=["']pagebee-seo-schema["']>[\s\S]*?<\/script>/i,
      `<script type="application/ld+json" id="pagebee-seo-schema">${serialized}</script>`
    );
  }

  return result;
}

const FALLBACK_HTML_SHELL = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PageBee.in — Instant Public Storefront, Bio Link &amp; Creator Commerce OS</title>
    <meta name="description" content="Launch your PageBee.in storefront, bio link, digital products, and counter QR hub in minutes." />
    <meta name="keywords" content="pagebee, pagebee.in, digital store, whatsapp store" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="https://pagebee.in" />
    <meta name="google-site-verification" content="R4dAqtGa80Kf66QkWWSs27d0wMKPFBuZBRaXDso-98k" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="PageBee.in — Instant Public Storefront &amp; Creator Commerce OS" />
    <meta property="og:description" content="Launch your PageBee.in storefront, bio link, digital products, and counter QR hub in minutes." />
    <meta property="og:image" content="https://pagebee.in/og-banner.png" />
    <meta property="og:image:secure_url" content="https://pagebee.in/og-banner.png" />
    <meta property="og:image:alt" content="PageBee.in" />
    <meta property="og:url" content="https://pagebee.in" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="PageBee.in — Instant Public Storefront &amp; Creator Commerce OS" />
    <meta name="twitter:description" content="Launch your PageBee.in storefront, bio link, digital products, and counter QR hub in minutes." />
    <meta name="twitter:image" content="https://pagebee.in/og-banner.png" />
    <script type="application/ld+json" id="pagebee-seo-schema">{}</script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`;

let cachedProductionHtml: string | null = null;

function findProductionHtmlPath(): string | null {
  const candidates = [
    path.join(process.cwd(), "dist", "index.html"),
    path.join(safeDirname, "..", "dist", "index.html"),
    path.join(safeDirname, "dist", "index.html"),
    path.join(process.cwd(), "index.html"),
    path.join(safeDirname, "..", "index.html"),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {}
  }
  return null;
}

function isSafePublicHost(hostWithPort: string): boolean {
  const hostNoPort = hostWithPort.split(":")[0].toLowerCase().trim();
  if (!hostNoPort || !hostNoPort.includes(".")) return false;
  if (!/^[a-z0-9.-]+(?::\d{1,5})?$/i.test(hostWithPort)) return false;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostNoPort)) return false;
  if (
    hostNoPort === "localhost" ||
    hostNoPort.endsWith(".local") ||
    hostNoPort.endsWith(".internal") ||
    hostNoPort.endsWith(".localhost")
  ) {
    return false;
  }
  return true;
}

function getSafeRequestOrigin(req?: express.Request): string {
  const rawHost = String(req?.get?.("host") || req?.headers?.host || "pagebee.in").trim();
  const hostOnly = rawHost.split(",")[0].trim();
  const safeHost = isSafePublicHost(hostOnly)
    ? hostOnly
    : process.env.VERCEL_URL && isSafePublicHost(process.env.VERCEL_URL)
    ? process.env.VERCEL_URL
    : "pagebee.in";
  return `https://${safeHost}`;
}

export async function resolveIndexHtml(req?: express.Request): Promise<string> {
  if (cachedProductionHtml) {
    return cachedProductionHtml;
  }

  const diskPath = findProductionHtmlPath();
  if (diskPath) {
    try {
      const content = fs.readFileSync(diskPath, "utf-8");
      if (content && content.includes("<html")) {
        cachedProductionHtml = content;
        return content;
      }
    } catch (err) {
      console.warn(`[HTML Resolver] Failed reading ${diskPath}:`, err);
    }
  }

  // Fallback: fetch static /index.html from request origin (guarded against loops)
  if (req && !req.headers["x-pagebee-origin-fetch"]) {
    try {
      const origin = getSafeRequestOrigin(req);
      const resp = await fetch(`${origin}/index.html`, {
        method: "GET",
        headers: {
          "x-pagebee-origin-fetch": "1",
          Accept: "text/html",
        },
        signal: AbortSignal.timeout(2500),
      });
      if (resp.ok) {
        const fetchedHtml = await resp.text();
        if (fetchedHtml && fetchedHtml.includes("<html") && fetchedHtml.includes('id="root"')) {
          cachedProductionHtml = fetchedHtml;
          return fetchedHtml;
        }
      }
    } catch (fetchErr) {
      console.warn("[HTML Resolver] Origin /index.html fetch fallback failed:", fetchErr);
    }
  }

  return FALLBACK_HTML_SHELL;
}

function extractEffectiveSpaPath(req: express.Request): string {
  try {
    const rawHeaderUrl =
      (req.headers["x-vercel-original-url"] as string) ||
      (req.headers["x-forwarded-uri"] as string) ||
      (req.headers["x-invoke-path"] as string) ||
      "";
    const candidate = rawHeaderUrl ? rawHeaderUrl.split("?")[0] : req.path || "/";
    if (candidate === "/api/index" || candidate === "/api/index.ts") {
      const origUrl = (req.originalUrl || "/").split("?")[0];
      if (origUrl && origUrl !== "/api/index" && origUrl !== "/api/index.ts") {
        return origUrl;
      }
      return "/";
    }
    return candidate || "/";
  } catch {
    return "/";
  }
}

// Production / Vercel HTML route handler (runs outside startServer so Vercel serverless exports include it)
if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
  const distCandidates = [
    path.join(process.cwd(), "dist"),
    path.join(safeDirname, "..", "dist"),
    path.join(safeDirname, "dist"),
  ];
  for (const distPath of distCandidates) {
    try {
      if (fs.existsSync(distPath)) {
        app.use(express.static(distPath, { index: false }));
        break;
      }
    } catch {}
  }

  app.use(async (req, res, next) => {
    try {
      const effectivePath = extractEffectiveSpaPath(req);
      const isApiCall =
        (req.path.startsWith("/api/") && req.path !== "/api/index") ||
        effectivePath.startsWith("/api/");
      const isSpecialAsset =
        req.path === "/robots.txt" ||
        req.path === "/sitemap.xml" ||
        req.path === "/llms.txt" ||
        req.path === "/llms-full.txt" ||
        req.path === "/widget.js" ||
        effectivePath.includes(".");

      if (req.method === "GET" && !isApiCall && !isSpecialAsset) {
        let template = await resolveIndexHtml(req);
        try {
          const host = req.get("host") || "pagebee.in";
          const protocol = req.headers["x-forwarded-proto"] ? String(req.headers["x-forwarded-proto"]).split(",")[0].trim() : "https";
          const meta = await getStoreMetaForPath(effectivePath, host, protocol);
          if (meta) {
            template = injectOpenGraphMeta(template, meta);
          }
        } catch (metaErr) {
          console.warn("[OG Injection] Non-fatal meta fallback:", metaErr);
        }
        res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
        return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(template);
      }
    } catch (handlerErr) {
      console.error("[Production HTML Handler Error]:", handlerErr);
      if (!res.headersSent && req.method === "GET" && !req.path.startsWith("/api/")) {
        try {
          const safeHtml = await resolveIndexHtml(req);
          return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(safeHtml);
        } catch {
          return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(FALLBACK_HTML_SHELL);
        }
      }
    }
    next();
  });

  // Global Express Error Handler for Vercel / Production serverless invocations
  app.use(async (err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("[Express Serverless Global Error]:", err);
    if (res.headersSent) return;
    if (req.method === "GET" && !req.path.startsWith("/api/")) {
      try {
        const safeHtml = await resolveIndexHtml(req);
        return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(safeHtml);
      } catch {
        return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(FALLBACK_HTML_SHELL);
      }
    }
    return res.status(500).json({ error: "Internal Server Error", message: err?.message || "Unexpected server error" });
  });
}

const startServer = async () => {
  // Bind port immediately in dev while Vite initializes in background so health checks never time out
  if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
    const vitePkg = "vite";
    const vitePromise = (async () => {
      const { createServer: createViteServer } = await import(/* @vite-ignore */ vitePkg);
      return createViteServer({
        server: { middlewareMode: true, hmr: false },
        appType: "spa",
      });
    })();
    vitePromise.catch((err) => {
      console.error("[Vite Dev Server Init Error]:", err);
    });

    // Single-Page Application (SPA) HTML handler for development routes (e.g. /store/:slug, /@:slug, /portfolio/:slug)
    app.use(async (req, res, next) => {
      const isViteInternal =
        req.path.startsWith("/@vite") ||
        req.path.startsWith("/@fs") ||
        req.path.startsWith("/@id") ||
        req.path.startsWith("/node_modules") ||
        req.path.startsWith("/src") ||
        req.path.startsWith("/api") ||
        req.path === "/robots.txt" ||
        req.path === "/sitemap.xml" ||
        req.path === "/llms.txt" ||
        req.path === "/llms-full.txt";

      if (req.method === "GET" && !isViteInternal && !req.path.includes(".")) {
        try {
          const indexHtmlPath = path.resolve(process.cwd(), "index.html");
          if (fs.existsSync(indexHtmlPath)) {
            let template = fs.readFileSync(indexHtmlPath, "utf-8");
            try {
              const host = req.get("host") || "localhost:3000";
              const protocol = req.headers["x-forwarded-proto"] ? String(req.headers["x-forwarded-proto"]) : req.protocol;
              const meta = await getStoreMetaForPath(req.originalUrl || req.path, host, protocol);
              if (meta) {
                template = injectOpenGraphMeta(template, meta);
              }
            } catch (metaErr) {
              console.warn("[Meta Resolution Warning]:", metaErr);
            }
            try {
              const vite = await vitePromise;
              template = await vite.transformIndexHtml(req.originalUrl, template);
            } catch (viteErr) {
              console.warn("[Vite Transform Warning]:", viteErr);
            }
            return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(template);
          }
        } catch (e) {
          console.error("[SPA Route Fallback Error]:", e);
          return next();
        }
      }
      next();
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        return vite.middlewares(req, res, next);
      } catch (err) {
        return next(err);
      }
    });

    // Global Express Error Handler for local/Node server
    app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error("[Express Global Internal Error]:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Internal Server Error", message: err?.message || "Unexpected server error" });
      }
    });
  }

  if (!process.env.VERCEL) {
    const server = app.listen(Number(PORT), cliHost, () => {
      console.log(`Server running on http://${cliHost}:${PORT}`);
    });

    // Set generous keep-alive timeouts to prevent connection drops behind Cloud Run reverse proxies
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;
  }
};

if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
  startServer();
}

export default app;
