import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  QrCode,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Zap,
  HelpCircle,
  Copy,
  Check,
  Building2,
  AlertTriangle,
  Lock,
  Landmark,
  Pencil,
  Unlink,
} from 'lucide-react';
import { BusinessProfile, RouteBankSettlement } from '../../types';
import { updateBusinessProfile } from '../../services/firebaseService';
import { auth } from '../../config/firebase';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { usePaymentValidation } from '../../hooks/usePaymentValidation';

interface StorePaymentsManagerProps {
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
}

export const StorePaymentsManager: React.FC<StorePaymentsManagerProps> = ({
  business,
  onBusinessUpdated,
}) => {
  // UPI & Online Payment Local Form State
  const [upiId, setUpiId] = useState(business.upiId || '');
  const [upiQrImage, setUpiQrImage] = useState(business.upiQrImage || '');
  const [enableOnlinePayment, setEnableOnlinePayment] = useState(
    business.enableOnlinePayment ?? true
  );
  const [enableCod, setEnableCod] = useState(business.enableCod ?? true);
  const [enableBankTransfer, setEnableBankTransfer] = useState(
    business.enableBankTransfer ?? false
  );

  // Bank Details State
  const [accountNumber, setAccountNumber] = useState(
    business.bankDetails?.accountNumber || ''
  );
  const [ifscCode, setIfscCode] = useState(
    business.bankDetails?.ifscCode || ''
  );
  const [accountHolderName, setAccountHolderName] = useState(
    business.bankDetails?.accountHolderName || ''
  );
  const [bankName, setBankName] = useState(
    business.bankDetails?.bankName || ''
  );
  const [branchName, setBranchName] = useState(
    business.bankDetails?.branchName || ''
  );

  // Notes
  const [paymentInstructions, setPaymentInstructions] = useState(
    business.paymentInstructions || ''
  );

  // Custom Razorpay Credentials
  const [razorpayKeyId, setRazorpayKeyId] = useState(
    business.paymentConfig?.razorpayKeyId || ''
  );
  const [razorpayKeySecret, setRazorpayKeySecret] = useState(
    business.paymentConfig?.razorpayKeySecret || ''
  );

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});

  // Razorpay Route (0% Commission Direct Bank Settlement) local state
  const [routeSettlement, setRouteSettlement] = useState<RouteBankSettlement | undefined>(
    business.routeBankSettlement
  );
  const [isEditingRouteBank, setIsEditingRouteBank] = useState<boolean>(
    business.routeBankSettlement?.routeStatus !== 'connected'
  );
  const [routeHolderName, setRouteHolderName] = useState(
    business.routeBankSettlement?.accountHolderName || ''
  );
  const [routeAccountNumber, setRouteAccountNumber] = useState('');
  const [routeConfirmAccountNumber, setRouteConfirmAccountNumber] = useState('');
  const [routeIfsc, setRouteIfsc] = useState(business.routeBankSettlement?.ifscCode || '');
  const [routePan, setRoutePan] = useState('');
  const [routeAccountType, setRouteAccountType] = useState<'savings' | 'current'>(
    business.routeBankSettlement?.accountType || 'savings'
  );
  const [isConnectingRoute, setIsConnectingRoute] = useState(false);
  const [isDisconnectingRoute, setIsDisconnectingRoute] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeSuccess, setRouteSuccess] = useState<string | null>(null);

  const isRouteConnected =
    routeSettlement?.routeStatus === 'connected' && Boolean(routeSettlement?.routeAccountId);

  // Reset form when tenant business changes to prevent cross-business leakage
  useEffect(() => {
    setUpiId(business.upiId || '');
    setUpiQrImage(business.upiQrImage || '');
    setEnableOnlinePayment(business.enableOnlinePayment ?? true);
    setEnableCod(business.enableCod ?? true);
    setEnableBankTransfer(business.enableBankTransfer ?? false);
    setAccountNumber(business.bankDetails?.accountNumber || '');
    setIfscCode(business.bankDetails?.ifscCode || '');
    setAccountHolderName(business.bankDetails?.accountHolderName || '');
    setBankName(business.bankDetails?.bankName || '');
    setBranchName(business.bankDetails?.branchName || '');
    setPaymentInstructions(business.paymentInstructions || '');
    setRazorpayKeyId(business.paymentConfig?.razorpayKeyId || '');
    setRazorpayKeySecret(business.paymentConfig?.razorpayKeySecret || '');
    setRouteSettlement(business.routeBankSettlement);
    setIsEditingRouteBank(business.routeBankSettlement?.routeStatus !== 'connected');
    setRouteHolderName(business.routeBankSettlement?.accountHolderName || '');
    setRouteAccountNumber('');
    setRouteConfirmAccountNumber('');
    setRouteIfsc(business.routeBankSettlement?.ifscCode || '');
    setRoutePan('');
    setRouteAccountType(business.routeBankSettlement?.accountType || 'savings');
    setRouteError(null);
    setRouteSuccess(null);
    setTouchedFields({});
    setError(null);
  }, [business.id]);

  const formState = {
    upiId,
    upiQrImage,
    enableOnlinePayment,
    enableCod,
    enableBankTransfer,
    accountHolderName,
    bankName,
    accountNumber,
    ifscCode,
    branchName,
    paymentInstructions,
  };

  // Unified Validation Hook strictly scoped to business context
  const { errors, warnings, isValid, getSanitizedPayload } = usePaymentValidation(
    formState,
    business
  );

  const handleBlur = (field: string) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    // Mark all fields touched
    setTouchedFields({
      upiId: true,
      accountHolderName: true,
      bankName: true,
      accountNumber: true,
      ifscCode: true,
    });

    if (!isValid) {
      const firstError = Object.values(errors)[0];
      setError(firstError || 'Please fix validation errors before saving.');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      // Sanitize payload strictly for current business.id
      const basePayload = getSanitizedPayload(business.id);
      const payload = {
        ...basePayload,
        paymentConfig: {
          ...(business.paymentConfig || {}),
          razorpayKeyId: razorpayKeyId.trim() || undefined,
          razorpayKeySecret: razorpayKeySecret.trim() || undefined,
        },
      };

      await updateBusinessProfile(business.id, payload);
      onBusinessUpdated({
        ...business,
        ...payload,
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (err: any) {
      setError(err.message || 'Failed to save payment settings to Firestore');
    } finally {
      setIsSaving(false);
    }
  };

  const sampleDeepLink = upiId.trim()
    ? `upi://pay?pa=${encodeURIComponent(
        upiId.trim()
      )}&pn=${encodeURIComponent(business.name)}&am=500&cu=INR&tn=${encodeURIComponent(
        'StoreOrderPayment'
      )}`
    : '';

  const handleCopyUpi = () => {
    if (!upiId) return;
    navigator.clipboard.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleConnectRouteBank = async () => {
    setRouteError(null);
    setRouteSuccess(null);

    const cleanHolder = routeHolderName.trim();
    const cleanAcc = routeAccountNumber.replace(/\s+/g, '').trim();
    const cleanConfirm = routeConfirmAccountNumber.replace(/\s+/g, '').trim();
    const cleanIfsc = routeIfsc.replace(/\s+/g, '').toUpperCase().trim();
    const cleanPan = routePan.replace(/\s+/g, '').toUpperCase().trim();

    if (cleanHolder.length < 2) {
      setRouteError('Please enter the Account Holder Name as per your bank passbook.');
      return;
    }
    if (!/^\d{9,18}$/.test(cleanAcc)) {
      setRouteError('Bank Account Number must be between 9 and 18 digits.');
      return;
    }
    if (cleanAcc !== cleanConfirm) {
      setRouteError('Account Number and Confirm Account Number do not match.');
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      setRouteError('IFSC Code must be 11 characters (e.g., HDFC0001234).');
      return;
    }
    if (cleanPan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      setRouteError('PAN Number must be 10 characters (e.g., ABCDE1234F).');
      return;
    }

    setIsConnectingRoute(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const resp = await fetch('/api/razorpay/route/connect-bank', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          businessId: business.id,
          accountHolderName: cleanHolder,
          accountNumber: cleanAcc,
          confirmAccountNumber: cleanConfirm,
          ifscCode: cleanIfsc,
          panNumber: cleanPan || undefined,
          accountType: routeAccountType,
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.success) {
        setRouteError(
          data?.error || 'Could not connect your bank account right now. Please try again.'
        );
        return;
      }

      const nextSettlement: RouteBankSettlement = data.routeBankSettlement;
      setRouteSettlement(nextSettlement);
      setIsEditingRouteBank(false);
      // Clear raw sensitive inputs immediately after server submission
      setRouteAccountNumber('');
      setRouteConfirmAccountNumber('');
      setRoutePan('');
      setRouteSuccess('Bank account connected for 0% commission direct settlement!');
      onBusinessUpdated({
        ...business,
        razorpayLinkedAccountId: data.routeAccountId,
        routeAccountId: data.routeAccountId,
        routeBankSettlement: nextSettlement,
      });
    } catch (err: any) {
      setRouteError(err?.message || 'Network error while connecting bank settlement.');
    } finally {
      setIsConnectingRoute(false);
    }
  };

  const handleDisconnectRouteBank = async () => {
    setRouteError(null);
    setRouteSuccess(null);
    setIsDisconnectingRoute(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const resp = await fetch('/api/razorpay/route/disconnect-bank', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ businessId: business.id }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.success) {
        setRouteError(data?.error || 'Could not disconnect bank account. Please try again.');
        return;
      }

      const nextSettlement: RouteBankSettlement = data.routeBankSettlement || {
        routeStatus: 'disconnected',
        updatedAt: Date.now(),
      };
      setRouteSettlement(nextSettlement);
      setIsEditingRouteBank(true);
      setRouteSuccess('Direct bank settlement disconnected. Payments will fall back to UPI or Custom Keys.');
      onBusinessUpdated({
        ...business,
        razorpayLinkedAccountId: '',
        routeAccountId: '',
        routeBankSettlement: nextSettlement,
      });
    } catch (err: any) {
      setRouteError(err?.message || 'Network error while disconnecting bank settlement.');
    } finally {
      setIsDisconnectingRoute(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Direct Merchant Settlements • Scoped to {business.name}
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-heading text-white">
            Payment Gateways &amp; UPI Configuration
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
            Configure how customers pay for orders, bookings, and digital assets on <strong>{business.name}</strong>. All payment routes are isolated to your business account.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 bg-white/10 px-3.5 py-2 rounded-2xl border border-white/10 text-xs font-semibold text-slate-200">
          <Lock className="w-3.5 h-3.5 text-emerald-400" />
          <span>Tenant ID: <span className="font-mono text-[11px] text-emerald-300">{business.id.slice(0, 8)}...</span></span>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-3 shadow-xs animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Payment methods &amp; UPI settings successfully saved for {business.name}!</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{warnings[0]}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Settings Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* UPI Settings Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200/80 space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">UPI Instant Payment Details</h3>
                <p className="text-xs text-slate-500">Connected to GPay, PhonePe, Paytm, and BHIM checkout</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Your Store UPI ID (VPA) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                      if (error) setError(null);
                    }}
                    onBlur={() => handleBlur('upiId')}
                    placeholder="Enter your UPI ID"
                    className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-slate-900 font-mono text-sm focus:ring-2 focus:bg-white focus:outline-hidden transition ${
                      touchedFields.upiId && errors.upiId
                        ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/20'
                        : 'border-slate-200 focus:ring-emerald-500'
                    }`}
                  />
                  {upiId && (
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
                {touchedFields.upiId && errors.upiId ? (
                  <p className="text-xs text-rose-600 font-medium mt-1.5 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {errors.upiId}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    Your customers can tap to pay directly via GPay / PhonePe / Paytm on mobile.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Custom UPI QR Image (Optional)
                </label>
                <ImageUploadInput
                  value={upiQrImage}
                  onChange={(url) => setUpiQrImage(url)}
                  label="Upload Printed Standee QR / Soundbox QR Code"
                  placeholder="Paste direct image URL or upload your store QR code"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  If uploaded, this custom QR code replaces the generated vector QR on customer checkout.
                </p>
              </div>
            </div>

            {/* Payment Acceptance Toggles */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Payment Modes Available in Checkout
              </span>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 hover:bg-slate-50/80 cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={enableOnlinePayment}
                  onChange={(e) => setEnableOnlinePayment(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-md border-slate-300 focus:ring-emerald-500 mt-0.5"
                />
                <div>
                  <span className="font-bold text-slate-900 text-sm">Online UPI Instant Payment</span>
                  <p className="text-xs text-slate-500">Allow customers to pay via UPI QR and deep link buttons during checkout.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 hover:bg-slate-50/80 cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={enableCod}
                  onChange={(e) => setEnableCod(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-md border-slate-300 focus:ring-emerald-500 mt-0.5"
                />
                <div>
                  <span className="font-bold text-slate-900 text-sm">Cash on Delivery (COD) / Pay on Delivery</span>
                  <p className="text-xs text-slate-500">Allow customers to place orders with cash or physical UPI payment upon arrival.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 hover:bg-slate-50/80 cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={enableBankTransfer}
                  onChange={(e) => setEnableBankTransfer(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-md border-slate-300 focus:ring-emerald-500 mt-0.5"
                />
                <div>
                  <span className="font-bold text-slate-900 text-sm">Direct Bank Transfer (NEFT / IMPS)</span>
                  <p className="text-xs text-slate-500">Display your bank account details for high-value orders or bespoke invoices.</p>
                </div>
              </label>
            </div>
          </div>

          {/* Bank Account Details (Conditional) */}
          {enableBankTransfer && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200/80 space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Bank Account Information</h3>
                  <p className="text-xs text-slate-500">Shared with customers when selecting Bank Transfer</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Account Holder Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value)}
                    onBlur={() => handleBlur('accountHolderName')}
                    placeholder="Account holder name"
                    className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm focus:ring-2 focus:bg-white focus:outline-hidden ${
                      touchedFields.accountHolderName && errors.accountHolderName
                        ? 'border-rose-400 focus:ring-rose-400'
                        : 'border-slate-200 focus:ring-indigo-500'
                    }`}
                  />
                  {touchedFields.accountHolderName && errors.accountHolderName && (
                    <p className="text-xs text-rose-600 mt-1">{errors.accountHolderName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Bank Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    onBlur={() => handleBlur('bankName')}
                    placeholder="Bank name"
                    className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm focus:ring-2 focus:bg-white focus:outline-hidden ${
                      touchedFields.bankName && errors.bankName
                        ? 'border-rose-400 focus:ring-rose-400'
                        : 'border-slate-200 focus:ring-indigo-500'
                    }`}
                  />
                  {touchedFields.bankName && errors.bankName && (
                    <p className="text-xs text-rose-600 mt-1">{errors.bankName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Account Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    onBlur={() => handleBlur('accountNumber')}
                    placeholder="Bank account number"
                    className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl font-mono text-sm focus:ring-2 focus:bg-white focus:outline-hidden ${
                      touchedFields.accountNumber && errors.accountNumber
                        ? 'border-rose-400 focus:ring-rose-400'
                        : 'border-slate-200 focus:ring-indigo-500'
                    }`}
                  />
                  {touchedFields.accountNumber && errors.accountNumber && (
                    <p className="text-xs text-rose-600 mt-1">{errors.accountNumber}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    IFSC Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    onBlur={() => handleBlur('ifscCode')}
                    placeholder="IFSC code"
                    className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl font-mono text-sm uppercase focus:ring-2 focus:bg-white focus:outline-hidden ${
                      touchedFields.ifscCode && errors.ifscCode
                        ? 'border-rose-400 focus:ring-rose-400'
                        : 'border-slate-200 focus:ring-indigo-500'
                    }`}
                  />
                  {touchedFields.ifscCode && errors.ifscCode && (
                    <p className="text-xs text-rose-600 mt-1">{errors.ifscCode}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Direct Bank Settlement (Razorpay Route — 0% Platform Fee) Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border-2 border-[#14532D]/20 ring-1 ring-[#14532D]/5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-emerald-100">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#14532D] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Landmark className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-900 leading-snug">
                    Direct Bank Settlement (Cards &amp; Global Payments — 0% Platform Fee)
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    No Razorpay account needed. Enter your bank details once—customer card &amp; UPI payments settle 100% directly to your bank account with zero PageBee commission.
                  </p>
                </div>
              </div>

              {isRouteConnected && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#14532D] text-[11px] font-extrabold shrink-0 self-start">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Bank Connected (0% PageBee Commission)</span>
                </span>
              )}
            </div>

            {routeSuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#14532D] text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{routeSuccess}</span>
              </div>
            )}

            {routeError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{routeError}</span>
              </div>
            )}

            {isRouteConnected && !isEditingRouteBank ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#14532D]/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Account Holder
                    </span>
                    <span className="font-bold text-slate-900 mt-0.5 block truncate">
                      {routeSettlement?.accountHolderName || 'Verified Account'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Account Number
                    </span>
                    <span className="font-mono font-bold text-[#14532D] mt-0.5 block">
                      {routeSettlement?.maskedAccountNumber || '••••'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      IFSC Code
                    </span>
                    <span className="font-mono font-bold text-slate-900 mt-0.5 block">
                      {routeSettlement?.ifscCode || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Account Type
                    </span>
                    <span className="font-bold text-slate-900 mt-0.5 block capitalize">
                      {routeSettlement?.accountType || 'savings'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[11px] text-slate-600">
                    <ShieldCheck className="w-4 h-4 text-[#14532D] shrink-0" />
                    <span>
                      Only masked details are stored in your profile. Customer payouts deduct only standard Razorpay gateway fees (~2.36%) and <strong>0% PageBee fee</strong>.
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setRouteError(null);
                        setRouteSuccess(null);
                        setIsEditingRouteBank(true);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-[#14532D]/25 bg-white hover:bg-[#F6FAF7] text-[#14532D] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit Bank</span>
                    </button>
                    <button
                      type="button"
                      disabled={isDisconnectingRoute}
                      onClick={handleDisconnectRouteBank}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                    >
                      {isDisconnectingRoute ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Unlink className="w-3.5 h-3.5" />
                      )}
                      <span>Disconnect Bank</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Account Holder Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={routeHolderName}
                      onChange={(e) => setRouteHolderName(e.target.value)}
                      placeholder="Full name as per bank passbook"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Bank Account Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      value={routeAccountNumber}
                      onChange={(e) => setRouteAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 18))}
                      placeholder="9 to 18 digit account number"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm text-slate-900 focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Confirm Account Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={routeConfirmAccountNumber}
                      onChange={(e) => setRouteConfirmAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 18))}
                      placeholder="Re-enter account number"
                      className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl font-mono text-sm text-slate-900 focus:ring-2 focus:bg-white focus:outline-hidden transition ${
                        routeConfirmAccountNumber && routeAccountNumber !== routeConfirmAccountNumber
                          ? 'border-rose-400 focus:ring-rose-400'
                          : 'border-slate-200 focus:ring-[#14532D]'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      IFSC Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={11}
                      value={routeIfsc}
                      onChange={(e) => setRouteIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11))}
                      placeholder="e.g. HDFC0001234"
                      className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl font-mono text-sm uppercase text-slate-900 focus:ring-2 focus:bg-white focus:outline-hidden transition ${
                        routeIfsc.length > 0 && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(routeIfsc)
                          ? 'border-amber-400 focus:ring-amber-400'
                          : 'border-slate-200 focus:ring-[#14532D]'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Account Type <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['savings', 'current'] as const).map((accType) => (
                        <button
                          key={accType}
                          type="button"
                          onClick={() => setRouteAccountType(accType)}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold capitalize transition cursor-pointer ${
                            routeAccountType === accType
                              ? 'bg-[#14532D] border-[#14532D] text-white shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {accType}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      PAN Number <span className="text-slate-400 font-normal normal-case">(Optional — recommended for KYC)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={routePan}
                      onChange={(e) => setRoutePan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                      placeholder="e.g. ABCDE1234F"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm uppercase text-slate-900 focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden transition"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <Lock className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                    <span>Encrypted server-side submission. Full account numbers are never stored in readable form.</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isRouteConnected && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingRouteBank(false);
                          setRouteError(null);
                          setRouteAccountNumber('');
                          setRouteConfirmAccountNumber('');
                          setRoutePan('');
                        }}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isConnectingRoute}
                      onClick={handleConnectRouteBank}
                      className="px-5 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isConnectingRoute ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Connecting Bank...</span>
                        </>
                      ) : (
                        <>
                          <Landmark className="w-4 h-4" />
                          <span>{isRouteConnected ? 'Update Bank Account' : 'Connect Bank Account (0% Fee)'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Custom Razorpay Gateway Keys Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200/80 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Custom Razorpay Merchant Gateway (Optional)</h3>
                <p className="text-xs text-slate-500">Provide your own Razorpay API keys for direct credit card &amp; netbanking settlements</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Razorpay Key ID
                </label>
                <input
                  type="text"
                  value={razorpayKeyId}
                  onChange={(e) => setRazorpayKeyId(e.target.value)}
                  placeholder="rzp_live_..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Razorpay Key Secret
                </label>
                <input
                  type="password"
                  value={razorpayKeySecret}
                  onChange={(e) => setRazorpayKeySecret(e.target.value)}
                  placeholder="••••••••••••••••"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              When configured, store order payments route through your private Razorpay merchant account instead of the platform default gateway.
            </p>
          </div>

          {/* Payment Notes Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200/80 space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Customer Payment Instructions / Policies (Optional)
            </label>
            <textarea
              rows={3}
              value={paymentInstructions}
              onChange={(e) => setPaymentInstructions(e.target.value)}
              placeholder="e.g. Please share transaction screenshot on WhatsApp after UPI payment for faster dispatch."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-hidden"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-2xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving to Firestore...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Payment Settings</span>
              </>
            )}
          </button>
        </div>

        {/* Live Preview Column */}
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-7 flex flex-col justify-between shadow-xl space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full border border-emerald-500/30">
                Live Storefront Preview
              </span>
              <QrCode className="w-5 h-5 text-emerald-400" />
            </div>

            <div>
              <h4 className="font-bold text-lg text-white">Live Storefront QR</h4>
              <p className="text-xs text-slate-400 mt-0.5">How customers see payment on {business.name}:</p>
            </div>

            <div className="bg-white p-4 rounded-2xl text-center space-y-3 shadow-inner">
              <div className="flex justify-center">
                {upiQrImage ? (
                  <img
                    src={upiQrImage}
                    alt="Custom UPI QR"
                    className="w-36 h-36 rounded-xl object-contain border p-1 bg-white mx-auto shadow-xs"
                  />
                ) : upiId.trim() ? (
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                      sampleDeepLink
                    )}`}
                    alt="UPI QR Code"
                    className="w-36 h-36 rounded-xl border p-1 bg-white mx-auto shadow-xs"
                  />
                ) : (
                  <div className="w-36 h-36 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 mx-auto p-2">
                    <QrCode className="w-8 h-8 stroke-1 text-slate-300 mb-1" />
                    <span className="text-[10px] text-center font-semibold">Enter UPI ID to generate QR</span>
                  </div>
                )}
              </div>

              <div className="text-[11px] font-mono font-bold text-slate-800 bg-slate-100 py-1.5 px-2 rounded-lg truncate">
                {upiId.trim() || 'No UPI ID Configured'}
              </div>

              {upiId.trim() && (
                <div className="text-[10px] text-emerald-700 font-bold bg-emerald-50 py-1 rounded-md">
                  ⚡ Auto GPay / PhonePe / Paytm Link
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2">
              <div className="text-xs font-bold text-slate-300">Active Modes:</div>
              <div className="flex flex-wrap gap-1.5">
                {enableOnlinePayment && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                    <span>Online UPI</span>
                  </span>
                )}
                {enableCod && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                    <span>Cash on Delivery</span>
                  </span>
                )}
                {isRouteConnected && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/25 text-emerald-200 text-[10px] font-bold">
                    <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                    <span>0% Fee Direct Bank</span>
                  </span>
                )}
                {enableBankTransfer && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-bold">
                    <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                    <span>Bank Transfer</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 space-y-2">
            <div className="flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Instant mobile app redirect on Android &amp; iOS</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Direct customer-to-merchant settlements</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
