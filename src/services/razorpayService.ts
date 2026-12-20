import { doc, getDoc, setDoc, getDocs, collection } from "firebase/firestore";
import { auth, db } from "../config/firebase";
import {
  PlatformRazorpayConfig,
  PlatformPricingPlan,
  PlatformPaymentTransaction,
} from "../types/admin";
import { BusinessProfile } from "../types";
import { getPreferredCurrency } from "../utils/currencyHelper";

declare global {
  interface Window {
    Razorpay: any;
  }
}

export const DEFAULT_RAZORPAY_CONFIG: PlatformRazorpayConfig = {
  keyId: (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_RAZORPAY_KEY_ID) || '',
  keySecret: '',
  hasSecretConfigured: false,
  hasWebhookSecretConfigured: false,
  isEnabled: false,
  isTestMode: false,
  merchantName: 'PageBee.in Business OS',
  merchantThemeColor: '#14532D',
  autoUpgradePlan: true,
  currency: 'INR',
};

function stripSecrets(cfg: PlatformRazorpayConfig): PlatformRazorpayConfig {
  const { keySecret: _ks, webhookSecret: _ws, ...safe } = cfg;
  return safe;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch {}
  return headers;
}

// Dynamically load Razorpay SDK
export async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;

  return new Promise((resolve) => {
    const existingScript = document.getElementById("razorpay-checkout-js");
    if (existingScript) {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      existingScript.addEventListener("load", () => resolve(true), { once: true });
      existingScript.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = "razorpay-checkout-js";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.warn("Could not load live Razorpay checkout script from CDN");
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

// Fetch public Razorpay configuration from global system_settings in Firestore (NO raw secrets exposed)
export async function getRazorpayConfig(): Promise<PlatformRazorpayConfig> {
  try {
    const snap = await getDoc(doc(db, "system_settings", "payment_config"));
    if (snap.exists()) {
      const safe = stripSecrets({
        ...DEFAULT_RAZORPAY_CONFIG,
        ...(snap.data() as PlatformRazorpayConfig),
      });
      localStorage.setItem("storelly_razorpay_config", JSON.stringify(safe));
      return safe;
    }
  } catch (err) {
    console.warn("Error fetching Razorpay config from Firestore:", err);
  }

  try {
    const legacySnap = await getDoc(doc(db, "platform_settings", "payment_config"));
    if (legacySnap.exists()) {
      const safe = stripSecrets({
        ...DEFAULT_RAZORPAY_CONFIG,
        ...(legacySnap.data() as PlatformRazorpayConfig),
      });
      localStorage.setItem("storelly_razorpay_config", JSON.stringify(safe));
      return safe;
    }
  } catch {}

  try {
    const cached = localStorage.getItem("storelly_razorpay_config");
    if (cached) {
      const parsed = stripSecrets(JSON.parse(cached) as PlatformRazorpayConfig);
      if (parsed?.keyId) return parsed;
    }
  } catch {}

  return DEFAULT_RAZORPAY_CONFIG;
}

// Fetch Razorpay config status for Master Admin (includes masked secret status from server)
export async function getAdminRazorpayConfig(): Promise<PlatformRazorpayConfig> {
  try {
    const headers = await getAuthHeaders();
    if (headers.Authorization) {
      const res = await fetch("/api/admin/payment-config", { headers });
      if (res.ok) {
        const data = await res.json();
        if (data?.config) {
          const safe = stripSecrets({ ...DEFAULT_RAZORPAY_CONFIG, ...data.config });
          localStorage.setItem("storelly_razorpay_config", JSON.stringify(safe));
          return safe;
        }
      }
    }
  } catch {}
  return getRazorpayConfig();
}

// Test live Razorpay API connectivity via Master Admin endpoint
export async function testRazorpayConnection(): Promise<{ success: boolean; message: string; mode?: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch("/api/admin/payment-config/test", {
    method: "POST",
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || "Razorpay connection test failed.");
  }
  return {
    success: true,
    mode: data.mode,
    message: data.message || "Razorpay connection verified.",
  };
}

// Save Razorpay configuration: public config in payment_config, private secrets in admin-only payment_secrets
export async function saveRazorpayConfig(
  config: PlatformRazorpayConfig,
): Promise<PlatformRazorpayConfig> {
  const keyId = String(config.keyId || "").trim();
  const keySecret = String(config.keySecret || "").trim();
  const webhookSecret = String(config.webhookSecret || "").trim();

  const publicPayload: PlatformRazorpayConfig = {
    keyId,
    isEnabled: Boolean(config.isEnabled),
    isTestMode: Boolean(config.isTestMode),
    merchantName: String(config.merchantName || "PageBee.in Business OS").trim(),
    merchantThemeColor: String(config.merchantThemeColor || "#14532D").trim(),
    autoUpgradePlan: config.autoUpgradePlan !== false,
    currency: String(config.currency || "INR").trim().toUpperCase(),
    hasSecretConfigured: Boolean(keySecret || config.hasSecretConfigured),
    hasWebhookSecretConfigured: Boolean(webhookSecret || config.hasWebhookSecretConfigured),
    updatedAt: Date.now(),
  };

  // Prefer server admin endpoint so secrets are stored strictly via Admin SDK
  let savedViaServer = false;
  let serverErrorMsg = "";
  try {
    const headers = await getAuthHeaders();
    if (headers.Authorization) {
      const res = await fetch("/api/admin/payment-config", {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...publicPayload,
          ...(keySecret ? { keySecret } : {}),
          ...(webhookSecret ? { webhookSecret } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        savedViaServer = true;
        if (data.config) {
          Object.assign(publicPayload, stripSecrets(data.config));
        }
      } else {
        serverErrorMsg = data?.error || `Server rejected config (${res.status})`;
      }
    }
  } catch (err: any) {
    serverErrorMsg = err?.message || "";
  }

  // Fallback directly to Firestore separating public payment_config & admin-only payment_secrets
  if (!savedViaServer) {
    await setDoc(doc(db, "system_settings", "payment_config"), publicPayload);
    await setDoc(doc(db, "platform_settings", "payment_config"), publicPayload);

    if (keySecret || webhookSecret) {
      const secretPayload: Record<string, any> = { updatedAt: Date.now() };
      if (keySecret) secretPayload.keySecret = keySecret;
      if (webhookSecret) secretPayload.webhookSecret = webhookSecret;
      await setDoc(doc(db, "system_settings", "payment_secrets"), secretPayload, { merge: true });
      await setDoc(doc(db, "platform_settings", "payment_secrets"), secretPayload, { merge: true });
    } else if (serverErrorMsg && serverErrorMsg.toLowerCase().includes("service_account")) {
      throw new Error(serverErrorMsg);
    }
  }

  localStorage.setItem("storelly_razorpay_config", JSON.stringify(publicPayload));
  window.dispatchEvent(
    new CustomEvent("storelly_razorpay_config_changed", { detail: publicPayload }),
  );
  return publicPayload;
}

export interface RazorpayCheckoutOptions {
  plan: PlatformPricingPlan;
  billingInterval?: "monthly" | "yearly";
  currency?: string;
  business?: Partial<BusinessProfile> | null;
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
  };
  onSuccess?: (transaction: PlatformPaymentTransaction) => void;
  onFailure?: (error: any) => void;
}

// Production-ready subscription checkout trigger
export async function initiateRazorpaySubscription(
  options: RazorpayCheckoutOptions,
): Promise<void> {
  const { plan, billingInterval = "monthly", currency, business, customer, onSuccess, onFailure } = options;
  const config = await getRazorpayConfig();
  const targetCurrency = String(currency || getPreferredCurrency() || config.currency || "INR").toUpperCase();

  const scriptLoaded = await loadRazorpayScript();
  if (!scriptLoaded || !window.Razorpay) {
    if (onFailure) {
      onFailure(new Error("Razorpay checkout script failed to load. Please check your internet connection or disable ad-blockers."));
    }
    return;
  }

  // 1. Create authoritative order on the server
  let orderId = "";
  let serverKeyId = "";
  let serverAmountPaise = 0;
  let serverCurrency = targetCurrency;

  try {
    const headers = await getAuthHeaders();
    const orderRes = await fetch("/api/subscription/create-order", {
      method: "POST",
      headers,
      body: JSON.stringify({
        planId: plan.id,
        billingInterval,
        currency: targetCurrency,
        businessId: business?.id,
        customerName: customer?.name || business?.name || "Merchant",
        customerPhone: customer?.phone || business?.phone || "",
      }),
    });

    const orderData = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok || !orderData?.id) {
      throw new Error(orderData?.error || "Failed to initialize Razorpay checkout session.");
    }

    orderId = orderData.id;
    serverKeyId = String(orderData.keyId || "").trim();
    serverAmountPaise = Number(orderData.amount || 0);
    serverCurrency = String(orderData.currency || serverCurrency);
  } catch (err: any) {
    if (onFailure) {
      onFailure(err instanceof Error ? err : new Error("Failed to initialize secure checkout session."));
    }
    return;
  }

  const activeKey = serverKeyId || config.keyId || (import.meta as any).env?.VITE_RAZORPAY_KEY_ID;
  if (!activeKey) {
    if (onFailure) {
      onFailure(new Error("Razorpay Key ID is not configured yet. Please set it in Master Admin -> Pricing -> Razorpay."));
    }
    return;
  }

  // Handler upon verified payment
  const handlePaymentSuccess = async (response: {
    razorpay_payment_id?: string;
    razorpay_order_id?: string;
    razorpay_signature?: string;
  }) => {
    try {
      const headers = await getAuthHeaders();
      const verifyRes = await fetch("/api/subscription/verify-payment", {
        method: "POST",
        headers,
        body: JSON.stringify({
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_signature: response.razorpay_signature,
          businessId: business?.id,
          businessName: business?.name || customer?.name,
          planId: plan.id,
          currency: serverCurrency,
        }),
      });

      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok || !verifyData.success || !verifyData.verified) {
        throw new Error(verifyData?.error || "Payment signature verification failed on server.");
      }

      const transaction: PlatformPaymentTransaction = verifyData.transaction || {
        id: "tx_" + Date.now(),
        businessId: business?.id || "guest_vendor",
        businessName: business?.name || customer?.name || "PageBee.in Merchant",
        planId: plan.id,
        amount: serverAmountPaise / 100 || plan.monthlyPrice,
        currency: serverCurrency,
        status: "success",
        gateway: "razorpay",
        createdAt: Date.now(),
        receiptUrl: `https://pagebee.in/receipts/${verifyData.orderId || response.razorpay_order_id}`,
      };

      try {
        const existingRaw = localStorage.getItem("storelly_payment_transactions");
        const existing: PlatformPaymentTransaction[] = existingRaw ? JSON.parse(existingRaw) : [];
        existing.unshift(transaction);
        localStorage.setItem("storelly_payment_transactions", JSON.stringify(existing));
      } catch {}

      window.dispatchEvent(
        new CustomEvent("storelly_subscription_upgraded", {
          detail: { plan, transaction, businessId: business?.id },
        }),
      );
      window.dispatchEvent(
        new CustomEvent("storelly_payment_completed", { detail: transaction }),
      );

      if (onSuccess) onSuccess(transaction);
    } catch (err: any) {
      console.error("Verification error:", err);
      if (onFailure) onFailure(err);
    }
  };

  const amountInPaise = serverAmountPaise > 0 ? serverAmountPaise : Math.max(100, Math.round(plan.monthlyPrice * 100));

  const rzpOptions = {
    key: activeKey,
    amount: amountInPaise,
    currency: serverCurrency,
    order_id: orderId,
    name: config.merchantName || "PageBee.in Business OS",
    description: `${plan.name} Tier Upgrade (${billingInterval === "yearly" ? "Yearly" : (plan.billingCycle || "Monthly")})`,
    handler: (response: any) => {
      handlePaymentSuccess(response);
    },
    prefill: {
      name: customer?.name || business?.name || "Store Merchant",
      email: customer?.email || business?.email || "",
      contact: customer?.phone || business?.phone || business?.whatsapp || "",
    },
    notes: {
      plan_id: plan.id,
      plan_name: plan.name,
      business_id: business?.id || "n/a",
    },
    theme: {
      color: config.merchantThemeColor || "#14532D",
    },
    modal: {
      ondismiss: () => {
        if (onFailure) onFailure(new Error("Checkout dismissed by user"));
      },
    },
  };

  try {
    const rzpInstance = new window.Razorpay(rzpOptions);
    rzpInstance.on("payment.failed", (failRes: any) => {
      if (onFailure) {
        onFailure(new Error(failRes?.error?.description || "Payment failed. Please try another payment method."));
      }
    });
    rzpInstance.open();
  } catch (e: any) {
    if (onFailure) {
      onFailure(new Error(e?.message || "Payment gateway unavailable, please try again."));
    }
  }
}

export async function getAllPaymentTransactions(): Promise<PlatformPaymentTransaction[]> {
  try {
    const snap = await getDocs(collection(db, "payment_transactions"));
    const list = snap.docs.map((d) => d.data() as PlatformPaymentTransaction);
    if (list.length > 0) {
      list.sort((a, b) => b.createdAt - a.createdAt);
      localStorage.setItem("storelly_payment_transactions", JSON.stringify(list));
      return list;
    }
  } catch (err) {
    console.warn("Error fetching transactions from Firestore:", err);
  }

  try {
    const cached = localStorage.getItem("storelly_payment_transactions");
    if (cached) return JSON.parse(cached);
  } catch {}

  return [];
}

/**
 * Generic Razorpay Checkout for Orders (Physical or Digital)
 */
export async function initiateRazorpayCheckout(options: {
  amount: number;
  currency: string;
  businessName: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  businessId: string;
  localOrderId?: string;
  notes?: Record<string, string>;
  themeColor?: string;
  onSuccess: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  onFailure: (error: any) => void;
}): Promise<void> {
  const {
    amount, currency, businessName, customerName, customerEmail, customerPhone,
    businessId, localOrderId, notes, themeColor, onSuccess, onFailure,
  } = options;

  const scriptLoaded = await loadRazorpayScript();
  if (!scriptLoaded || !window.Razorpay) {
    onFailure(new Error("Razorpay SDK failed to load. Please check your connection."));
    return;
  }

  const config = await getRazorpayConfig();

  try {
    // 1. Create authoritative Razorpay order on the server
    const orderRes = await fetch("/api/orders/create-rzp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount,
        currency,
        businessId,
        customerName,
        orderId: localOrderId,
      }),
    });

    const orderData = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok || !orderData?.rzpOrderId) {
      throw new Error(orderData?.error || "Failed to create secure payment order on server.");
    }

    const activeKey = String(orderData.keyId || "").trim() || config.keyId || (import.meta as any).env?.VITE_RAZORPAY_KEY_ID;
    if (!activeKey) {
      throw new Error("Razorpay Key ID is not configured on the server or in store settings.");
    }

    // 2. Configure checkout using authoritative server order values
    const rzpOptions = {
      key: activeKey,
      amount: Number(orderData.amount || Math.round(amount * 100)),
      currency: String(orderData.currency || currency || "INR"),
      order_id: orderData.rzpOrderId,
      name: businessName,
      description: `Payment for Order ${localOrderId || ""}`,
      handler: (response: any) => onSuccess(response),
      prefill: {
        name: customerName || "",
        email: customerEmail || "",
        contact: customerPhone || "",
      },
      notes: {
        ...notes,
        businessId,
        localOrderId: localOrderId || "",
      },
      theme: {
        color: themeColor || "#14532D",
      },
      modal: {
        ondismiss: () => onFailure(new Error("Payment window closed.")),
      },
    };

    const rzp = new window.Razorpay(rzpOptions);
    rzp.on("payment.failed", (failRes: any) => {
      onFailure(new Error(failRes?.error?.description || "Payment failed. Please try again."));
    });
    rzp.open();
  } catch (err) {
    onFailure(err);
  }
}
