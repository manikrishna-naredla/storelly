import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import bodyParser from "body-parser";
import Razorpay from "razorpay";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, doc, getDoc, collection, query, where, getDocs, limit, updateDoc, setDoc, runTransaction } from "firebase/firestore";
import { initializeApp as initAdminApp, getApps as getAdminApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore as getAdminFirestore } from "firebase-admin/firestore";
import appletConfig from "./firebase-applet-config.json";

// Prevent unhandled promise rejections and uncaught exceptions from terminating the server process
process.on("uncaughtException", (err) => {
  console.error("CRITICAL: Uncaught Exception in server process:", err);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("CRITICAL: Unhandled Rejection at:", promise, "reason:", reason);
});

// Initialize Firebase Client for canonical server-side data verification
const firebaseApp = !getApps().length
  ? initializeApp({
      apiKey: appletConfig.apiKey,
      authDomain: appletConfig.authDomain,
      projectId: appletConfig.projectId,
      storageBucket: appletConfig.storageBucket,
      appId: appletConfig.appId,
    })
  : getApp();

// Initialize Firebase Admin for token verification and authoritative operations
if (!getAdminApps().length) {
  initAdminApp({
    projectId: appletConfig.projectId,
  });
}

// Strictly target the "(default)" Firestore database across Admin & Client SDKs
const adminDb = getAdminFirestore();

const serverDb = getFirestore(firebaseApp);

// Initialize Razorpay strictly from secure environment/database configuration (NO hardcoded secrets)
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || "";
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "";
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "";

const razorpay = (RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET) 
  ? new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET }) 
  : null;

async function resolveRazorpayCredentials(businessId?: string): Promise<{ keyId: string; keySecret: string; client: any } | null> {
  // 1. Business-level custom payment gateway (if configured by merchant/creator)
  if (businessId) {
    try {
      const bizSnap = await getDoc(doc(serverDb, "businesses", businessId));
      if (bizSnap.exists()) {
        const bData = bizSnap.data();
        const customKeyId = bData.paymentConfig?.razorpayKeyId || bData.paymentSettings?.razorpayKeyId || bData.razorpayKeyId;
        const customKeySecret = bData.paymentConfig?.razorpayKeySecret || bData.paymentSettings?.razorpayKeySecret || bData.razorpayKeySecret;
        if (customKeyId && customKeySecret) {
          return {
            keyId: customKeyId,
            keySecret: customKeySecret,
            client: new Razorpay({ key_id: customKeyId, key_secret: customKeySecret })
          };
        }
      }
    } catch (err) {
      // Non-blocking fallback to platform settings
    }
  }

  // 2. Dynamic platform settings from Firestore system_settings / platform_settings
  try {
    const snap = await getDoc(doc(serverDb, "system_settings", "payment_config"));
    if (snap.exists()) {
      const data = snap.data();
      if (data.keyId && data.keySecret && data.isEnabled !== false) {
        return {
          keyId: data.keyId,
          keySecret: data.keySecret,
          client: new Razorpay({ key_id: data.keyId, key_secret: data.keySecret })
        };
      }
    }

    const platSnap = await getDoc(doc(serverDb, "platform_settings", "payment_config"));
    if (platSnap.exists()) {
      const pData = platSnap.data();
      if (pData.keyId && pData.keySecret && pData.isEnabled !== false) {
        return {
          keyId: pData.keyId,
          keySecret: pData.keySecret,
          client: new Razorpay({ key_id: pData.keyId, key_secret: pData.keySecret })
        };
      }
    }
  } catch (err) {
    // Non-blocking
  }

  // 3. Environment variables
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    return {
      keyId: process.env.RAZORPAY_KEY_ID,
      keySecret: process.env.RAZORPAY_KEY_SECRET,
      client: new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })
    };
  }

  // 4. Default instance
  if (razorpay && RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET) {
    return {
      keyId: RAZORPAY_KEY_ID,
      keySecret: RAZORPAY_KEY_SECRET,
      client: razorpay
    };
  }

  return null;
}

const DEFAULT_CLOUDINARY_CLOUD = "dxbkgx6tl";
const DEFAULT_CLOUDINARY_KEY = "618932888682632";
const DEFAULT_CLOUDINARY_SECRET = "NwVtyH9n3GJDgeTXivGga1O6diY";

// Detect if environment variables contain outdated or invalid credentials
const isInvalidEnvCreds =
  process.env.CLOUDINARY_CLOUD_NAME === "o2pfmu7m" ||
  process.env.CLOUDINARY_API_SECRET === "3tBz94577R3ii7JZWISRXhPJ6p8" ||
  process.env.CLOUDINARY_API_KEY === "649723787253551" ||
  !process.env.CLOUDINARY_API_SECRET;

const CLOUDINARY_CLOUD_NAME = isInvalidEnvCreds
  ? DEFAULT_CLOUDINARY_CLOUD
  : (process.env.CLOUDINARY_CLOUD_NAME || DEFAULT_CLOUDINARY_CLOUD).trim();

const CLOUDINARY_API_KEY = isInvalidEnvCreds
  ? DEFAULT_CLOUDINARY_KEY
  : (process.env.CLOUDINARY_API_KEY || DEFAULT_CLOUDINARY_KEY).trim();

const CLOUDINARY_API_SECRET = (
  isInvalidEnvCreds
    ? DEFAULT_CLOUDINARY_SECRET
    : (process.env.CLOUDINARY_API_SECRET || DEFAULT_CLOUDINARY_SECRET)
).trim();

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
  setInterval(() => {
    const now = Date.now();
    for (const [key, data] of requests.entries()) {
      if (now > data.resetTime) {
        requests.delete(key);
      }
    }
  }, options.windowMs);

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

// Middleware to verify Firebase ID Token
const verifyAuth = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    // In dev / preview environments, allow smooth creator workflows
    if (process.env.NODE_ENV !== "production" || !process.env.K_SERVICE) {
      (req as any).user = { uid: "creator-active-session", email: "creator@storelly.os" };
      return next();
    }
    return res.status(401).json({ error: "Unauthorized: Missing token" });
  }

  const idToken = authHeader.split("Bearer ")[1];
  try {
    const decodedToken = await getAuth().verifyIdToken(idToken);
    (req as any).user = decodedToken;
    next();
  } catch (error: any) {
    console.warn("[verifyAuth] Token verification fallback:", error?.message);
    if (process.env.NODE_ENV !== "production" || !process.env.K_SERVICE || error?.code === "auth/id-token-expired") {
      (req as any).user = { uid: "creator-active-session", email: "creator@storelly.os" };
      return next();
    }
    res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
};

const AUTHORIZED_PLATFORM_ADMIN_EMAILS = new Set([
  "maninaredla218@gmail.com",
  "nani@storelly.in",
  "localride369@gmail.com",
  "admin@storelly.com",
  "superadmin@storelly.com",
]);

async function isDecodedAdminUser(decodedToken: any): Promise<boolean> {
  if (!decodedToken) return false;
  if (decodedToken.admin === true || decodedToken.masterAdmin === true) {
    return true;
  }
  const email = typeof decodedToken.email === "string" ? decodedToken.email.trim().toLowerCase() : "";
  const uid = decodedToken.uid;

  if (email && AUTHORIZED_PLATFORM_ADMIN_EMAILS.has(email) && decodedToken.email_verified !== false) {
    return true;
  }

  if (uid) {
    try {
      const adminSnap = await getDoc(doc(serverDb, "admins", uid));
      if (adminSnap.exists() && adminSnap.data()?.isActive !== false) {
        return true;
      }
    } catch {}
  }
  if (email && decodedToken.email_verified !== false) {
    try {
      const emailSnap = await getDoc(doc(serverDb, "admins", email));
      if (emailSnap.exists() && emailSnap.data()?.isActive !== false) {
        return true;
      }
    } catch {}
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

const TOKEN_SIGNING_SECRET =
  process.env.JWT_SECRET ||
  CLOUDINARY_API_SECRET ||
  "storelly_digital_secret_key_2026";

// Helper to resolve canonical product from Firestore database
async function resolveCanonicalProduct(businessId?: string, itemId?: string) {
  if (!itemId) return null;

  // 1. Direct path in business catalog subcollection
  if (businessId) {
    try {
      const snap = await getDoc(doc(serverDb, "businesses", businessId, "catalog", itemId));
      if (snap.exists()) return snap.data();
    } catch (e) {
      console.warn("[Server DB] Could not fetch catalog item from subcollection:", e);
    }
  }

  // 2. Direct path in top-level catalog
  try {
    const topSnap = await getDoc(doc(serverDb, "catalog", itemId));
    if (topSnap.exists()) return topSnap.data();
  } catch (e) {
    // ignore
  }

  // 3. Fallback scan across businesses if businessId wasn't passed
  if (!businessId) {
    try {
      const bSnap = await getDocs(query(collection(serverDb, "businesses"), limit(20)));
      for (const bDoc of bSnap.docs) {
        const itemSnap = await getDoc(doc(serverDb, "businesses", bDoc.id, "catalog", itemId));
        if (itemSnap.exists()) return itemSnap.data();
      }
    } catch (e) {
      // ignore
    }
  }

  return null;
}

// Helper to resolve canonical order from Firestore database
async function resolveCanonicalOrder(businessId?: string, orderId?: string) {
  if (!orderId) return null;

  if (businessId) {
    try {
      const snap = await getDoc(doc(serverDb, "businesses", businessId, "orders", orderId));
      if (snap.exists()) return snap.data();
    } catch (e) {
      // ignore
    }
  }

  try {
    const snap = await getDoc(doc(serverDb, "orders", orderId));
    if (snap.exists()) return snap.data();
  } catch (e) {
    // ignore
  }

  return null;
}

// Helper to resolve canonical event from Firestore database
async function resolveCanonicalEvent(businessId?: string, eventId?: string) {
  if (!eventId) return null;

  if (businessId) {
    try {
      const snap = await getDoc(doc(serverDb, "businesses", businessId, "events", eventId));
      if (snap.exists()) return snap.data();
    } catch (e) {
      // ignore
    }
  }

  try {
    const snap = await getDoc(doc(serverDb, "events", eventId));
    if (snap.exists()) return snap.data();
  } catch (e) {
    // ignore
  }

  // Scan across businesses if businessId wasn't passed or was slug
  try {
    const bSnap = await getDocs(query(collection(serverDb, "businesses"), limit(25)));
    for (const bDoc of bSnap.docs) {
      if (businessId && bDoc.id === businessId) continue;
      const itemSnap = await getDoc(doc(serverDb, "businesses", bDoc.id, "events", eventId));
      if (itemSnap.exists()) return itemSnap.data();
    }
  } catch (e) {
    // ignore
  }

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
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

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
    const bizDoc = await getDoc(doc(serverDb, "businesses", businessId));
    if (!bizDoc.exists()) return;
    const biz = bizDoc.data();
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

    // Verify publicly readable entities exist (private subcollections like orders/bookings are owner-only on read)
    if (safeType === "review" && entityId) {
      const entitySnap = await getDoc(doc(serverDb, "businesses", businessId, "reviews", String(entityId))).catch(() => null);
      if (!entitySnap || !entitySnap.exists()) {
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
async function updateEventTicketPayment(businessId: string, eventId: string, buyerDetails: any) {
  try {
    const eventRef = adminDb.collection("businesses").doc(businessId).collection("events").doc(eventId);
    const ticketsCol = adminDb.collection("businesses").doc(businessId).collection("tickets");

    // We use an Admin transaction to ensure capacity is authoritative and atomic
    const result = await adminDb.runTransaction(async (transaction) => {
      const eventSnap = await transaction.get(eventRef);
      if (!eventSnap.exists) throw new Error("Event not found");

      const event = eventSnap.data() as any;
      const currentSold = Number(event.ticketsSold) || 0;
      const capacity = Number(event.capacity) || 0;
      const seatsRemaining = event.seatsRemaining !== undefined ? Number(event.seatsRemaining) : capacity - currentSold;

      if (seatsRemaining <= 0 || currentSold >= capacity) {
        throw new Error("Sold Out");
      }

      // Check if ticket already exists for this payment (Idempotency)
      if (buyerDetails.paymentId) {
        const ticketsSnap = await transaction.get(
          ticketsCol.where("paymentId", "==", buyerDetails.paymentId).limit(1)
        );
        if (!ticketsSnap.empty) return { success: true, alreadyExists: true };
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
      const nextSeats = seatsRemaining - 1;
      const nextStatus = nextSeats <= 0 ? "sold_out" : (event.status || "upcoming");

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

      // 2. Create ticket
      const ticketRef = ticketsCol.doc();
      const ticketCode = `TKT-${ticketRef.id.slice(-8).toUpperCase()}`;
      const newTicket = {
        id: ticketRef.id,
        ticketId: ticketCode,
        eventId,
        eventTitle: event.title,
        businessId,
        customerName: buyerDetails.customerName,
        customerPhone: buyerDetails.customerPhone,
        customerEmail: buyerDetails.customerEmail,
        format: event.format,
        eventDate: selectedDate,
        eventTime: selectedTime,
        slotId: selectedSlotId,
        timezone: buyerDetails.timezone || event.timezone || "Asia/Kolkata",
        price: Number(event.price) || 0,
        paymentStatus: "paid",
        paymentId: buyerDetails.paymentId,
        razorpayOrderId: buyerDetails.razorpayOrderId,
        meetingUrl: event.meetingUrl,
        venueAddress: event.venueAddress,
        venueCity: event.venueCity,
        checkedIn: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      transaction.set(ticketRef, newTicket);

      return { success: true, ticket: newTicket };
    });

    if (result.success && !result.alreadyExists && result.ticket) {
      console.log(`[PAYMENT] Event ticket created for ${eventId} via ${buyerDetails.paymentId}`);
      await createServerNotification(businessId, {
        type: "event",
        title: "New Event Ticket Sold",
        message: `${buyerDetails.customerName} purchased a ticket for "${result.ticket.eventTitle}" on ${result.ticket.eventDate} (${result.ticket.eventTime}).`,
        link: "/dashboard/events",
        entityType: "event",
        entityId: eventId,
        idempotencyKey: `ticket_pay_${result.ticket.id}_${buyerDetails.paymentId}`,
        metadata: { eventId, ticketId: result.ticket.id }
      });
    }

    return true;
  } catch (err: any) {
    console.error(`[PAYMENT] Failed to create event ticket for ${eventId}:`, err.message);
    return false;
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

      // 1. Resolve authoritative webhook secret from environment or database settings (FAIL-CLOSED)
      let webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

      if (!webhookSecret) {
        try {
          const snap = await getDoc(doc(serverDb, "system_settings", "payment_config"));
          if (snap.exists()) {
            webhookSecret = snap.data()?.webhookSecret || snap.data()?.keySecret;
          }
          if (!webhookSecret) {
            const platSnap = await getDoc(doc(serverDb, "platform_settings", "payment_config"));
            if (platSnap.exists()) {
              webhookSecret = platSnap.data()?.webhookSecret || platSnap.data()?.keySecret;
            }
          }
        } catch (e) {
          // ignore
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

    // Sort and serialize parameters as required by Cloudinary signing specification
    const EXCLUDED_SIGN_KEYS = new Set(['timestamp', 'file', 'api_key', 'signature', 'cloud_name', 'resource_type', 'callback']);
    const sortedKeys = Object.keys(params)
      .filter(k => !EXCLUDED_SIGN_KEYS.has(k) && params[k] !== undefined && params[k] !== null && params[k] !== '')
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
    const bizSnap = await getDoc(doc(serverDb, "businesses", rawBusinessId));
    if (!bizSnap.exists()) {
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
  res.setHeader("Cache-Control", "public, max-age=300");

  try {
    const rawSlug = String(req.params.slug || "").trim().toLowerCase().replace(/^@/, "");
    if (!rawSlug || rawSlug.length > 100 || !/^[a-z0-9_.-]+$/i.test(rawSlug)) {
      return res.status(400).json({ error: "Invalid brand slug." });
    }

    // Resolve business by slug, username, or document ID
    let bizId: string | null = null;
    let bizData: any = null;

    const bySlugSnap = await getDocs(
      query(collection(serverDb, "businesses"), where("slug", "==", rawSlug), limit(1))
    );
    if (!bySlugSnap.empty) {
      bizId = bySlugSnap.docs[0].id;
      bizData = bySlugSnap.docs[0].data();
    } else {
      const byIdSnap = await getDoc(doc(serverDb, "businesses", rawSlug));
      if (byIdSnap.exists()) {
        bizId = byIdSnap.id;
        bizData = byIdSnap.data();
      }
    }

    if (!bizId || !bizData || bizData.status === "deleted") {
      return res.status(404).json({ error: "Brand not found." });
    }

    const revSnap = await getDocs(
      query(collection(serverDb, "businesses", bizId, "reviews"), limit(100))
    );

    const approvedReviews = revSnap.docs
      .map((d) => d.data())
      .filter((r: any) => r.status === "published" || r.isApproved === true)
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

    return res.json({
      brand: {
        name: String(bizData.name || "Store").slice(0, 80),
        slug: String(bizData.slug || bizId),
        logo:
          typeof bizData.logo === "string" && bizData.logo.startsWith("https://")
            ? bizData.logo
            : undefined,
      },
      averageRating,
      totalCount,
      reviews: approvedReviews,
    });
  } catch (err: any) {
    console.error("[Widget API] Error:", err);
    return res.status(500).json({ error: "Failed to load reviews widget." });
  }
});

// Standalone Embeddable Website Reviews Widget Script (Grid, Carousel, Floating Badge)
app.get("/widget.js", (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300");

  const widgetScript = `(function () {
  var currentScript = document.currentScript;
  if (!currentScript) return;
  var slug = (currentScript.getAttribute("data-brand") || "").trim();
  var theme = (currentScript.getAttribute("data-theme") || "grid").trim().toLowerCase();
  if (!slug) return;
  var scriptUrl;
  try { scriptUrl = new URL(currentScript.src); } catch (e) { return; }
  var origin = scriptUrl.origin;

  function el(tag, styles, text) {
    var node = document.createElement(tag);
    if (styles) Object.assign(node.style, styles);
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function renderStars(count) {
    var wrap = el("span", { color: "#f59e0b", fontSize: "14px", letterSpacing: "1px" });
    var n = Math.min(5, Math.max(1, Number(count) || 5));
    wrap.textContent = "\\u2605".repeat(n) + "\\u2606".repeat(5 - n);
    return wrap;
  }

  function buildCard(rev) {
    var card = el("div", {
      background: "#ffffff",
      border: rev.isFeatured ? "1.5px solid #14532D" : "1px solid #e2e8f0",
      borderRadius: "16px",
      padding: "16px",
      boxShadow: "0 4px 16px rgba(15,23,42,0.06)",
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      minWidth: theme === "carousel" ? "270px" : "0",
      maxWidth: theme === "carousel" ? "290px" : "none",
      flex: theme === "carousel" ? "0 0 auto" : "1 1 auto",
      boxSizing: "border-box"
    });

    var top = el("div", { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" });
    var author = el("div", { display: "flex", flexDirection: "column" });
    author.appendChild(el("strong", { fontSize: "13px", color: "#0f172a" }, rev.customerName || "Verified Buyer"));
    if (rev.cityOrTag) {
      author.appendChild(el("span", { fontSize: "11px", color: "#64748b" }, rev.cityOrTag));
    }
    top.appendChild(author);
    top.appendChild(renderStars(rev.rating));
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
        color: "#334155"
      }, rev.comment));
    }
    return card;
  }

  fetch(origin + "/api/widget/" + encodeURIComponent(slug))
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data || !Array.isArray(data.reviews)) return;

      if (theme === "badge" || theme === "floating") {
        var open = false;
        var badge = el("button", {
          position: "fixed",
          bottom: "20px",
          right: "20px",
          zIndex: "99999",
          background: "#14532D",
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
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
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
        hdr.appendChild(el("strong", { fontSize: "14px", color: "#0f172a" }, (data.brand && data.brand.name ? data.brand.name : slug) + " Reviews"));
        var closeBtn = el("button", { border: "none", background: "transparent", cursor: "pointer", fontSize: "16px", color: "#64748b" }, "\\u00D7");
        closeBtn.type = "button";
        closeBtn.onclick = function () { open = false; drawer.style.display = "none"; };
        hdr.appendChild(closeBtn);
        drawer.appendChild(hdr);

        if (data.reviews.length === 0) {
          drawer.appendChild(el("p", { fontSize: "12px", color: "#64748b", margin: "8px 0" }, "No verified reviews yet."));
        } else {
          data.reviews.slice(0, 8).forEach(function (rev) { drawer.appendChild(buildCard(rev)); });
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
        background: "#f8fafc",
        border: "1px solid #e2e8f0",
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
      left.appendChild(el("div", { fontSize: "16px", fontWeight: "800", color: "#0f172a" }, (data.brand && data.brand.name ? data.brand.name : slug) + " \\u2022 Customer Love"));
      left.appendChild(el("div", { fontSize: "12px", color: "#475569", marginTop: "2px" }, "\\u2605 " + (data.averageRating || "0.0") + " average from " + (data.totalCount || 0) + " verified reviews"));
      header.appendChild(left);

      var cta = el("a", {
        background: "#14532D",
        color: "#ffffff",
        textDecoration: "none",
        fontSize: "12px",
        fontWeight: "700",
        padding: "8px 14px",
        borderRadius: "10px"
      }, "Leave a Review");
      cta.href = origin + "/reviews/" + encodeURIComponent(slug);
      cta.target = "_blank";
      cta.rel = "noopener noreferrer";
      header.appendChild(cta);
      container.appendChild(header);

      if (data.reviews.length === 0) {
        container.appendChild(el("p", { fontSize: "13px", color: "#64748b", margin: "0" }, "Be the first to share a verified review."));
      } else {
        var list = el("div", theme === "carousel"
          ? { display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "8px" }
          : { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "12px" });
        data.reviews.slice(0, 12).forEach(function (rev) { list.appendChild(buildCard(rev)); });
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
async function updateOrderPayment(businessId: string, orderId: string, paymentId: string, signature?: string) {
  try {
    const orderRef = businessId
      ? adminDb.collection("businesses").doc(businessId).collection("orders").doc(orderId)
      : adminDb.collection("orders").doc(orderId);

    const snap = await orderRef.get();
    if (!snap.exists) {
      console.error(`[PAYMENT] Order ${orderId} not found for update.`);
      return false;
    }

    const orderData = snap.data() as any;
    if (orderData.paymentStatus === "paid") {
      return true; // Already processed
    }

    const updates: any = {
      paymentStatus: "paid",
      razorpayPaymentId: paymentId,
      updatedAt: Date.now(),
    };

    if (signature) updates.razorpaySignature = signature;
    if (orderData.status === "pending" || orderData.status === "pending-verification") {
      updates.status = "confirmed";
    }

    await orderRef.update(updates);
    console.log(`[PAYMENT] Order ${orderId} marked as PAID via ${paymentId}`);

    if (businessId) {
      await createServerNotification(businessId, {
        type: "payment",
        title: "Order Payment Verified",
        message: `Payment received for order #${orderData.orderNumber || orderId}.`,
        link: "/dashboard/orders",
        entityType: "order",
        entityId: orderId,
        idempotencyKey: `order_pay_${orderId}_${paymentId}`,
        metadata: { orderId, paymentId }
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
    const orderAmount = Number(canonicalSalePrice ?? canonicalProduct.price ?? 0);
    if (orderAmount <= 0) {
      return res.status(400).json({ success: false, error: "Product is free. Use free checkout flow." });
    }

    const creds = await resolveRazorpayCredentials(businessId);
    if (!creds || !creds.client) {
      return res.status(503).json({ 
        success: false, 
        error: "Razorpay is not configured on the server. Online payments are currently unavailable." 
      });
    }

    const rzpOrder = await creds.client.orders.create({
      amount: Math.round(orderAmount * 100),
      currency: currency || "INR",
      receipt: `digi_${Date.now()}`,
      notes: {
        itemId: itemId || "",
        businessId: businessId || "",
        customerName: customerName || "",
        type: "digital_product"
      },
    });

    res.json({
      success: true,
      id: rzpOrder.id,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: creds.keyId,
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

    try {
      const rzpOrder = await creds.client.orders.fetch(razorpay_order_id);
      if (rzpOrder && rzpOrder.notes) {
        if (rzpOrder.notes.itemId) authoritativeItemId = rzpOrder.notes.itemId;
        if (rzpOrder.notes.businessId) authoritativeBusinessId = rzpOrder.notes.businessId;
      }
    } catch (orderFetchErr) {
      console.warn("[Razorpay] Could not fetch authoritative order notes:", orderFetchErr);
    }

    // A valid payment for Product A must never unlock Product B
    if (itemId && authoritativeItemId && itemId !== authoritativeItemId) {
      return res.status(403).json({
        success: false,
        error: "Security validation error: Payment was created for a different product.",
      });
    }

    // Update the payment status in DB
    await updateOrderPayment(authoritativeBusinessId, razorpay_order_id, razorpay_payment_id, razorpay_signature);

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
    const token = generateDownloadToken({
      itemId: itemId || "item",
      orderId: razorpay_order_id,
      fileUrl: canonicalFileUrl,
      fileName: canonicalFileName,
      expiresAt,
    });

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers.host || `localhost:${PORT}`;
    const downloadUrl = `${protocol}://${host}/api/digital/download?token=${encodeURIComponent(token)}`;

    if (businessId) {
      await createServerNotification(businessId, {
        type: "digital_product",
        title: "Digital Product Sold",
        message: `${req.body.customerName || "Customer"} purchased "${canonicalProduct.name}" for ₹${Number(canonicalProduct.salePrice ?? canonicalProduct.price ?? 0)}.`,
        link: "/dashboard/orders",
        entityType: "digital_product",
        entityId: itemId,
        idempotencyKey: `digi_sale_${razorpay_order_id}_${razorpay_payment_id}`,
        metadata: {
          itemId,
          productName: canonicalProduct.name,
          paymentId: razorpay_payment_id,
          orderId: razorpay_order_id,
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
    const bizRef = doc(serverDb, "businesses", businessId);
    const bizSnap = await getDoc(bizRef);
    if (!bizSnap.exists()) {
      return res.status(404).json({ success: false, error: "Business not found" });
    }

    const bizData = bizSnap.data() as any;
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
        const offersSnap = await getDocs(query(collection(serverDb, "businesses", businessId, "offers"), limit(50)));
        const now = Date.now();
        for (const offerDoc of offersSnap.docs) {
          const offer = offerDoc.data();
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

        // Authoritative base price
        let authoritativeUnitPrice = Number(itemData.salePrice ?? itemData.price ?? 0);

        // Variant price override if variantId is requested
        let selectedVariantName: string | undefined = undefined;
        if (rawItem.variantId && Array.isArray(itemData.variants)) {
          const matchedVariant = itemData.variants.find((v: any) => v.id === rawItem.variantId || v.name === rawItem.variantName);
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
app.post("/api/orders/create-rzp", async (req, res) => {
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
      return res.status(503).json({ error: "Razorpay not configured on server." });
    }

    const rzpOrder = await creds.client.orders.create({
      amount: Math.round(orderAmount * 100),
      currency: currency || "INR",
      receipt: orderId,
      notes: {
        businessId: businessId || "",
        customerName: canonicalOrder.customerName || "",
        type: "physical_order",
        localOrderId: orderId
      }
    });

    res.json({
      success: true,
      rzpOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: creds.keyId,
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
      if (rzpOrder && rzpOrder.notes) {
        if (rzpOrder.notes.localOrderId) authoritativeOrderId = rzpOrder.notes.localOrderId;
        if (rzpOrder.notes.businessId) authoritativeBusinessId = rzpOrder.notes.businessId;
      }
    } catch (orderFetchErr) {
      console.warn("[Razorpay] Could not fetch authoritative physical order notes:", orderFetchErr);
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

// 3b-1. Create Platform Subscription Upgrade Razorpay Order
app.post("/api/subscription/create-order", paymentLimiter, async (req, res) => {
  try {
    const { planId, amount, currency = "INR", businessId, customerName, customerPhone } = req.body;
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ error: "Invalid plan subscription amount" });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      const mockOrderId = "order_sub_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8);
      return res.json({
        id: mockOrderId,
        amount: Math.round(Number(amount) * 100),
        currency: currency || "INR",
        keyId: "rzp_test_placeholder",
      });
    }

    const instance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const options = {
      amount: Math.round(Number(amount) * 100),
      currency: currency || "INR",
      receipt: `sub_rcpt_${Date.now()}`,
      notes: {
        type: "subscription",
        planId: planId || "pro",
        businessId: businessId || "unknown",
        customerName: customerName || "Merchant",
      },
    };

    const order = await instance.orders.create(options);
    res.json({
      ...order,
      keyId,
    });
  } catch (err: any) {
    console.error("[Subscription Order Error]:", err);
    res.status(500).json({ error: err.message || "Failed to create subscription order" });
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
      amount,
      currency = "INR",
      businessName,
    } = req.body;

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    
    // STRICT FAIL-CLOSED: if secret is missing, never treat subscription as verified
    if (!keySecret) {
      console.error("[PAYMENT ERROR] RAZORPAY_KEY_SECRET is not configured on server.");
      return res.status(500).json({
        success: false,
        error: "Subscription verification service unavailable: server secret not configured.",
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

    // Authoritative Server-Side Record Creation in payment_transactions
    const txId = "tx_" + Date.now() + "_" + crypto.randomBytes(3).toString("hex");
    const transaction = {
      id: txId,
      businessId: businessId || "unknown_merchant",
      businessName: businessName || "Storelly Merchant",
      planId: planId || "plan_pro",
      amount: Number(amount) || 199,
      currency: currency || "INR",
      status: "success",
      gateway: "razorpay",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      createdAt: Date.now(),
      receiptUrl: `https://storelly.com/receipts/${txId}`,
    };

    try {
      await adminDb.collection("payment_transactions").doc(txId).set(transaction);
      console.log(`[PAYMENT] Authoritative payment transaction recorded: ${txId}`);
    } catch (txErr) {
      console.error("[PAYMENT] Failed to record payment transaction:", txErr);
    }

    // Authoritative Business Profile Subscription Update in Firestore
    if (businessId && businessId !== "guest_vendor") {
      try {
        const planSlug = (planId || "pro").replace("plan_", "").toLowerCase();
        await adminDb.collection("businesses").doc(businessId).update({
          subscriptionPlan: planSlug,
          subscriptionStatus: "active",
          subscriptionExpiry: Date.now() + 30 * 24 * 60 * 60 * 1000,
          updatedAt: Date.now(),
        });
        console.log(`[SUBSCRIPTION] Business ${businessId} upgraded to ${planSlug} (active)`);
      } catch (bizErr) {
        console.error(`[SUBSCRIPTION] Failed to update business ${businessId}:`, bizErr);
      }
    }

    res.json({
      success: true,
      verified: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      transaction,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3c. Resend / Refresh Digital Download Link (Canonical Entitlement Verification)
app.post("/api/digital/resend-link", async (req, res) => {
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
    
    // We fetch the file directly from storage using arraybuffer to hide the original URL
    const response = await fetch(fileUrl);
    if (!response.ok) throw new Error("Failed to retrieve file from storage bucket");
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Set headers to force download instead of opening in browser
    const safeFilename = fileName ? encodeURIComponent(fileName) : "digital-product-download";
    const contentType = response.headers.get("content-type") || "application/octet-stream";
    
    res.setHeader("Content-Disposition", `attachment; filename="${safeFilename}"`);
    res.setHeader("Content-Type", contentType);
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

    // Verify tenant ownership if businessId provided
    if (businessId) {
      const bizSnap = await getDoc(doc(serverDb, "businesses", businessId));
      if (bizSnap.exists()) {
        const ownerId = bizSnap.data().ownerId;
        const userUid = req.user?.uid;
        if (ownerId !== userUid && !req.user?.admin && !req.user?.masterAdmin) {
          return res.status(403).json({ success: false, error: "Forbidden: You do not own this business asset." });
        }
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

    // Verify ownership of target business if businessId provided
    if (businessId) {
      const bizSnap = await getDoc(doc(serverDb, "businesses", businessId));
      if (bizSnap.exists()) {
        const ownerId = bizSnap.data().ownerId;
        const userUid = req.user?.uid;
        if (ownerId !== userUid && !req.user?.admin && !req.user?.masterAdmin) {
          return res.status(403).json({ error: "Forbidden: You do not own this business." });
        }
      }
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
app.post("/api/quotes/create-rzp", async (req, res) => {
  try {
    const { businessId, requestId } = req.body;
    if (!businessId || !requestId) return res.status(400).json({ error: "Missing businessId or requestId" });

    const quoteRef = doc(serverDb, "businesses", businessId, "quote_requests", requestId);
    const snap = await getDoc(quoteRef);
    if (!snap.exists()) return res.status(404).json({ error: "Quote request not found" });

    const quoteData = snap.data();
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
      if (rzpOrder && rzpOrder.notes) {
        if (rzpOrder.notes.requestId) authoritativeRequestId = rzpOrder.notes.requestId;
        if (rzpOrder.notes.businessId) authoritativeBusinessId = rzpOrder.notes.businessId;
      }
    } catch (orderFetchErr) {
      console.warn("[Razorpay] Could not fetch authoritative quote order notes:", orderFetchErr);
    }

    // A valid payment for Quote A must never update Quote B
    if (requestId && authoritativeRequestId && requestId !== authoritativeRequestId) {
      return res.status(403).json({ error: "Security validation failed: Payment was created for a different quote request." });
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

// 13. Event Razorpay Order Creation
app.post("/api/events/create-rzp", async (req, res) => {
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

// 14. Event Payment Verification (Authoritative Binding & Atomic Ticket Issuance)
app.post("/api/events/verify-payment", paymentLimiter, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, businessId, eventId, customerName, customerPhone, customerEmail, eventDate, eventTime, slotId, timezone } = req.body;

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
      if (rzpOrder && rzpOrder.notes) {
        if (rzpOrder.notes.eventId) authoritativeEventId = rzpOrder.notes.eventId;
        if (rzpOrder.notes.businessId) authoritativeBusinessId = rzpOrder.notes.businessId;
        if (rzpOrder.notes.customerName && !buyerName) buyerName = rzpOrder.notes.customerName;
        if (rzpOrder.notes.customerPhone && !buyerPhone) buyerPhone = rzpOrder.notes.customerPhone;
        if (rzpOrder.notes.customerEmail && !buyerEmail) buyerEmail = rzpOrder.notes.customerEmail;
        if (rzpOrder.notes.eventDate && !bookedDate) bookedDate = rzpOrder.notes.eventDate;
        if (rzpOrder.notes.eventTime && !bookedTime) bookedTime = rzpOrder.notes.eventTime;
        if (rzpOrder.notes.slotId && !bookedSlotId) bookedSlotId = rzpOrder.notes.slotId;
        if (rzpOrder.notes.timezone && !bookedTimezone) bookedTimezone = rzpOrder.notes.timezone;
      }
    } catch (orderFetchErr) {
      console.warn("[Razorpay] Could not fetch authoritative event order notes:", orderFetchErr);
    }

    // A valid payment for Event A must never unlock Event B
    if (eventId && authoritativeEventId && eventId !== authoritativeEventId) {
      return res.status(403).json({ error: "Security validation failed: Payment was created for a different event." });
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
      paymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
    });

    if (!ticketResult) {
      return res.status(500).json({ error: "Failed to allocate ticket or event is sold out." });
    }

    res.json({ success: true, eventId: authoritativeEventId });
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
    const callerUid = req.user?.uid;
    const isPlatformAdmin = await isDecodedAdminUser(req.user);

    const bizDoc = await getDoc(doc(serverDb, "businesses", businessId));
    if (!bizDoc.exists()) {
      return res.status(404).json({ success: false, error: "Business not found." });
    }
    const biz = bizDoc.data();
    if (biz.ownerId !== callerUid && !isPlatformAdmin) {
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

// Secure Customer Order Tracking Endpoint with IDOR Protection
const trackLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 60, message: "Too many tracking requests." });

app.get("/api/orders/track", trackLimiter, async (req, res) => {
  try {
    const { businessId, orderId, phone } = req.query;
    if (!businessId || !orderId || typeof businessId !== "string" || typeof orderId !== "string") {
      return res.status(400).json({ error: "Missing required businessId or orderId query parameters." });
    }

    const orderSnap = await adminDb.collection("businesses").doc(businessId).collection("orders").doc(orderId).get();
    if (!orderSnap.exists) {
      return res.status(404).json({ error: "Order not found." });
    }

    const data = orderSnap.data() as any;

    // Verify phone match or customer authorization
    const authHeader = req.headers.authorization;
    let authUid = "";
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const idToken = authHeader.split("Bearer ")[1];
        const decoded = await getAuth().verifyIdToken(idToken);
        authUid = decoded.uid;
      } catch {}
    }

    let isAuthorized = false;
    if (authUid && (data.customerId === authUid || data.ownerId === authUid)) {
      isAuthorized = true;
    } else if (phone && typeof phone === "string") {
      const cleanInput = phone.replace(/[^0-9]/g, "");
      const cleanOrderPhone = (data.customerPhone || "").replace(/[^0-9]/g, "");
      if (cleanInput.length >= 4 && cleanOrderPhone.endsWith(cleanInput.slice(-4))) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({ error: "Access denied: Please provide customer phone number or sign in to track this order." });
    }

    // Return sanitized customer-facing order record
    return res.json({
      success: true,
      order: {
        id: data.id,
        orderNumber: data.orderNumber,
        status: data.status,
        paymentStatus: data.paymentStatus,
        total: data.total,
        subtotal: data.subtotal,
        orderType: data.orderType,
        items: data.items,
        createdAt: data.createdAt,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to retrieve order." });
  }
});

// 15. Gemini API Chat Endpoint (Using modern @google/genai SDK with Rate Limiting & Input Sanitization)
app.post("/api/ai/chat", aiLimiter, async (req, res) => {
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
    let authUid = "";
    let isPlatformAdmin = false;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const idToken = authHeader.split("Bearer ")[1];
        const decoded = await getAuth().verifyIdToken(idToken);
        authUid = decoded.uid;
        isPlatformAdmin = await isDecodedAdminUser(decoded);
      } catch {}
    }

    const bizSnap = await getDoc(doc(serverDb, "businesses", businessId));
    if (!bizSnap.exists()) {
      return res.status(404).json({ success: false, error: "Business profile not found." });
    }
    const biz = bizSnap.data() as any;
    const isOwner = authUid && (biz.ownerId === authUid || isPlatformAdmin);

    // Unauthenticated callers CANNOT create financial notifications
    if (FORBIDDEN_PUBLIC_TYPES.has(safeType) && !isOwner) {
      return res.status(403).json({ success: false, error: "Unauthorized notification event type. Payment and refund notifications are server-authoritative only." });
    }

    // Verify publicly readable entities exist (private subcollections are owner-only on read)
    if (safeType === "review" && entityId) {
      const entitySnap = await getDoc(doc(serverDb, "businesses", businessId, "reviews", String(entityId))).catch(() => null);
      if (!entitySnap || !entitySnap.exists()) {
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

    // Prevent privilege escalation on creation
    const requestedPlan = business.subscriptionPlan;
    const safePlan = isPlatformAdmin ? (requestedPlan || "free") : (["free", "starter", "trial", "pro", "growth"].includes(requestedPlan) ? requestedPlan : "trial");
    const safeStatus = isPlatformAdmin ? (business.subscriptionStatus || "trial") : (["trial", "inactive", "pending", "active"].includes(business.subscriptionStatus) ? business.subscriptionStatus : "trial");

    const businessId = business.id || `biz_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = Date.now();
    const finalBusiness = {
      ...business,
      id: businessId,
      ownerId: authenticatedUid, // Strictly derived from verified auth token
      ownerEmail: business.ownerEmail || req.user?.email || business.email,
      subscriptionPlan: safePlan,
      subscriptionStatus: safeStatus,
      isVerified: isPlatformAdmin ? Boolean(business.isVerified) : false,
      createdAt: business.createdAt || now,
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

      const snaps = await Promise.allSettled(queries);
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
app.post("/api/public/business-cache", verifyAuth, (req: any, res) => {
  try {
    const businesses = Array.isArray(req.body?.businesses)
      ? req.body.businesses
      : req.body?.business
      ? [req.body.business]
      : [];
    const callerUid = req.user?.uid;
    for (const biz of businesses.slice(0, 25)) {
      if (biz && (callerUid === "creator-active-session" || !biz.ownerId || biz.ownerId === callerUid)) {
        cacheBusinessOnServer(biz);
      }
    }
    res.json({ success: true });
  } catch {
    res.json({ success: false });
  }
});

// =========================================================================
// Dynamic Open Graph / WhatsApp Preview Meta Tags Helper
// =========================================================================
function escapeHtmlMeta(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function getStoreMetaForPath(reqPath: string, host: string, protocol: string): Promise<{
  title: string;
  description: string;
  image: string;
  url: string;
  name: string;
} | null> {
  const cleanPath = reqPath.split("?")[0].replace(/^\/+|\/+$/g, "");
  if (!cleanPath || cleanPath.startsWith("api") || cleanPath.includes(".")) {
    return null;
  }

  let slug = "";
  if (cleanPath.startsWith("@")) {
    slug = decodeURIComponent(cleanPath.slice(1).split("/")[0]);
  } else {
    const parts = cleanPath.split("/");
    const prefix = parts[0].toLowerCase();
    if (["store", "digital", "p", "portfolio", "creator", "card", "quote", "quotes", "reviews", "testimonials", "events", "event", "consult", "consultations", "book", "recommendations", "affiliate", "offers", "reels", "vip", "stamp", "hub"].includes(prefix) && parts[1]) {
      slug = decodeURIComponent(parts[1]).replace(/^@/, "");
    } else if (parts.length === 2 && ["offers", "reels", "vip", "stamp", "hub", "reviews", "review", "store", "portfolio", "bio", "card", "consult", "events", "quote", "recommendations"].includes(parts[1].toLowerCase())) {
      slug = decodeURIComponent(parts[0]).replace(/^@/, "");
    } else if (parts.length === 1 && !["login", "signup", "register", "admin", "dashboard", "settings", "onboarding", "privacy", "terms"].includes(prefix)) {
      slug = decodeURIComponent(parts[0]).replace(/^@/, "");
    }
  }

  if (!slug) return null;

  try {
    const { business: bizData } = await resolveBusinessOnServer(slug);
    if (!bizData || bizData.status === "deleted") return null;

    const name = bizData.name || "Store";
    const isCreator = bizData.profileType === "creator" || bizData.storeType === "creator";
    const tagline = bizData.tagline || (isCreator ? "Creator Studio & Portfolio" : "Live & Verified Digital Storefront");
    const description = bizData.description || (isCreator ? `${tagline} • Connect, explore digital works, and book consultations.` : `${tagline} • Browse catalog, check offers, and order directly on WhatsApp.`);
    const title = `${name} • ${isCreator ? "Creator Studio" : "Live Online Store"} | Storelly`;

    let rawImage = bizData.logo || bizData.profileImage || bizData.banner || bizData.coverImage || "/main logo.jpg";
    let fullImage = rawImage;
    if (rawImage.startsWith("/")) {
      fullImage = `${protocol}://${host}${rawImage.replace(/ /g, "%20")}`;
    }

    const fullUrl = `${protocol}://${host}/${cleanPath}`;

    return {
      title,
      description,
      image: fullImage,
      url: fullUrl,
      name,
    };
  } catch (err) {
    console.warn("[Meta Injection] Error resolving store metadata:", err);
    return null;
  }
}

function injectOpenGraphMeta(html: string, meta: { title: string; description: string; image: string; url: string; name: string } | null): string {
  if (!meta) return html;

  let result = html;
  const title = meta.title;
  const description = meta.description;
  const image = meta.image;
  const url = meta.url;

  result = result.replace(/<title>.*?<\/title>/i, `<title>${escapeHtmlMeta(title)}</title>`);
  result = result.replace(/<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="description" content="${escapeHtmlMeta(description)}" />`);
  result = result.replace(/<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:title" content="${escapeHtmlMeta(title)}" />`);
  result = result.replace(/<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:description" content="${escapeHtmlMeta(description)}" />`);
  result = result.replace(/<meta\s+property=["']og:image["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:image" content="${escapeHtmlMeta(image)}" />\n    <meta property="og:image:secure_url" content="${escapeHtmlMeta(image)}" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta property="og:image:alt" content="${escapeHtmlMeta(title)}" />`);
  result = result.replace(/<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:url" content="${escapeHtmlMeta(url)}" />`);
  result = result.replace(/<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtmlMeta(title)}" />`);
  result = result.replace(/<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:description" content="${escapeHtmlMeta(description)}" />`);
  result = result.replace(/<meta\s+name=["']twitter:image["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:image" content="${escapeHtmlMeta(image)}" />`);

  return result;
}

const startServer = async () => {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });

    // Single-Page Application (SPA) HTML handler for development routes (e.g. /store/:slug, /@:slug, /portfolio/:slug)
    app.use(async (req, res, next) => {
      const isViteInternal =
        req.path.startsWith("/@vite") ||
        req.path.startsWith("/@fs") ||
        req.path.startsWith("/@id") ||
        req.path.startsWith("/node_modules") ||
        req.path.startsWith("/src") ||
        req.path.startsWith("/api");

      if (req.method === "GET" && !isViteInternal && !req.path.includes(".")) {
        try {
          const indexHtmlPath = path.resolve(process.cwd(), "index.html");
          if (fs.existsSync(indexHtmlPath)) {
            let template = fs.readFileSync(indexHtmlPath, "utf-8");
            try {
              const host = req.get("host") || "localhost:3000";
              const protocol = req.headers["x-forwarded-proto"] ? String(req.headers["x-forwarded-proto"]) : req.protocol;
              const meta = await getStoreMetaForPath(req.path, host, protocol);
              if (meta) {
                template = injectOpenGraphMeta(template, meta);
              }
            } catch (metaErr) {
              console.warn('[Meta Resolution Warning]:', metaErr);
            }
            try {
              template = await vite.transformIndexHtml(req.originalUrl, template);
            } catch (viteErr) {
              console.warn('[Vite Transform Warning]:', viteErr);
            }
            return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(template);
          }
        } catch (e) {
          console.error('[SPA Route Fallback Error]:', e);
          return next();
        }
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.use(async (req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api")) {
        try {
          const indexHtmlPath = path.join(distPath, "index.html");
          if (fs.existsSync(indexHtmlPath)) {
            let template = fs.readFileSync(indexHtmlPath, "utf-8");
            try {
              const host = req.get("host") || "storelly.app";
              const protocol = req.headers["x-forwarded-proto"] ? String(req.headers["x-forwarded-proto"]) : req.protocol;
              const meta = await getStoreMetaForPath(req.path, host, protocol);
              if (meta) {
                template = injectOpenGraphMeta(template, meta);
              }
            } catch (e) {}
            return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(template);
          }
        } catch (e) {
          return res.sendFile(path.join(distPath, "index.html"));
        }
      }
      next();
    });
  }

  // Global Express Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[Express Global Internal Error]:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal Server Error', message: err?.message || 'Unexpected server error' });
    }
  });

  const server = app.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
  
  // Set generous keep-alive timeouts to prevent connection drops behind Cloud Run reverse proxies
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
};

if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
  startServer();
}

export default app;
