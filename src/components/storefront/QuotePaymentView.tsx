import React, { useState, useEffect } from 'react';
import {
  FileText,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Phone,
  MessageSquare,
  Sparkles,
  ExternalLink,
  ChevronLeft,
  ArrowRight,
  DollarSign,
  Calendar,
} from 'lucide-react';
import { BusinessProfile, CustomQuoteRequest } from '../../types';
import { getCustomQuoteRequest, acceptQuotePayment } from '../../services/firebaseService';
import { loadRazorpayScript } from '../../services/razorpayService';
import { SmartImage } from '../common/SmartImage';
import { UpiPaymentsStrip } from '../common/UpiBrandIcons';

interface QuotePaymentViewProps {
  business: BusinessProfile;
  requestId: string;
  onBackToStorefront?: () => void;
}

export const QuotePaymentView: React.FC<QuotePaymentViewProps> = ({
  business,
  requestId,
  onBackToStorefront,
}) => {
  const [request, setRequest] = useState<CustomQuoteRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [upiRefInput, setUpiRefInput] = useState('');
  const [submittingUpi, setSubmittingUpi] = useState(false);

  useEffect(() => {
    const fetchRequest = async () => {
      try {
        setLoading(true);
        let data: CustomQuoteRequest | null = null;
        try {
          const res = await fetch(`/api/quotes/public/${encodeURIComponent(business.id)}/${encodeURIComponent(requestId)}`);
          if (res.ok) {
            const json = await res.json();
            if (json.success && json.quote) {
              data = json.quote;
            }
          }
        } catch {}

        if (!data) {
          data = await getCustomQuoteRequest(business.id, requestId);
        }
        setRequest(data);
      } catch (err: any) {
        console.error('Failed to load quote request:', err);
        setErrorMessage(err.message || 'Quote request not found or expired.');
      } finally {
        setLoading(false);
      }
    };

    if (business?.id && requestId) {
      fetchRequest();
    }
  }, [business?.id, requestId]);

  const handlePayQuote = async () => {
    if (!request || !request.quotedPrice) return;
    setErrorMessage(null);

    try {
      setPaying(true);

      await loadRazorpayScript();
      const hasRazorpayScript = typeof (window as any).Razorpay !== 'undefined';

      let orderData: any = null;
      try {
        const rzpOrderRes = await fetch('/api/quotes/create-rzp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            businessId: business.id,
            requestId: request.id,
          }),
        });

        if (rzpOrderRes.ok) {
          orderData = await rzpOrderRes.json().catch(() => null);
        } else {
          const errData = await rzpOrderRes.json().catch(() => ({}));
          throw new Error(errData?.error || "Payment couldn't be initialized on server.");
        }
      } catch (e: any) {
        setErrorMessage(e.message || "Payment couldn't be initialized.");
        setPaying(false);
        return;
      }

      if (!orderData || !orderData.rzpOrderId) {
        setErrorMessage(orderData?.error || 'Payment gateway could not generate an order. Please try again later.');
        setPaying(false);
        return;
      }

      const { rzpOrderId, amount, currency, keyId } = orderData;
      const razorpayKey = keyId || (import.meta as any).env.VITE_RAZORPAY_KEY_ID;
      if (!razorpayKey) {
        setErrorMessage('Payment gateway is not configured for this quote. Please contact the creator.');
        setPaying(false);
        return;
      }

      if (!hasRazorpayScript) {
        throw new Error('Razorpay SDK failed to load. Please disable ad-blockers and try again.');
      }

      // 2. Open Razorpay Checkout
      const options = {
        key: razorpayKey,
        amount,
        currency,
        name: business.name,
        description: `Custom Commission: ${request.requestNumber}`,
        image: business.logo || undefined,
        order_id: rzpOrderId,
        handler: async function (response: any) {
          try {
            setPaying(true);
            // 3. Verify Payment on Server
            const verifyRes = await fetch('/api/quotes/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                businessId: business.id,
                requestId: request.id,
              }),
            });

            const verifyJson = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok) {
              throw new Error(verifyJson?.error || 'Payment verification failed on server');
            }

            const updated = await getCustomQuoteRequest(business.id, request.id);
            if (updated) {
              setRequest(updated);
              setPaymentSuccess(true);
            }
          } catch (err: any) {
            setErrorMessage(err.message || 'Payment recorded but failed to update status.');
          } finally {
            setPaying(false);
          }
        },
        prefill: {
          name: request.customerName,
          contact: request.customerPhone,
          email: request.customerEmail,
        },
        theme: {
          color: '#7c3aed',
        },
        modal: {
          ondismiss: function () {
            setPaying(false);
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (resp: any) {
        setErrorMessage(resp.error.description || 'Payment cancelled or failed.');
        setPaying(false);
      });
      rzp.open();
    } catch (err: any) {
      console.error('Payment failure:', err);
      setErrorMessage(err.message || 'Payment processing failed');
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-purple-600" />
        <span className="text-xs font-bold text-slate-600">Loading custom quote proposal...</span>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 font-heading">Quote Not Found</h2>
          <p className="text-xs text-slate-500">
            This commission proposal link may have expired or been removed.
          </p>
          {onBackToStorefront && (
            <button
              type="button"
              onClick={onBackToStorefront}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold text-xs cursor-pointer"
            >
              Back to Storefront
            </button>
          )}
        </div>
      </div>
    );
  }

  const isPaid = request.paymentStatus === 'paid' || request.status === 'accepted' || request.status === 'completed';
  const cleanPhone = (business.whatsapp || business.phone || '').replace(/[^0-9]/g, '');
  const formattedPhone = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : '91' + cleanPhone;
  const waChatUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(
    `Hello ${business.name}, I am contacting you regarding my quote proposal (${request.requestNumber}).`
  )}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50/40 via-white to-indigo-50/30 text-slate-900 selection:bg-purple-500 selection:text-white py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Back navigation */}
        {onBackToStorefront && (
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Return to {business.name}'s Store</span>
          </button>
        )}

        {/* Brand Header */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm flex items-center gap-4">
          {business.logo ? (
            <SmartImage
              src={business.logo}
              alt={business.name}
              thumbnail
              priority
              fallbackType="avatar"
              fallbackText={business.name}
              className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shadow-xs shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-black text-xl shadow-xs shrink-0">
              {business.name.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
              Official Price Proposal
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
              {business.name}
            </h1>
            <p className="text-xs text-slate-500">
              Custom Order Reference: <strong className="font-mono text-slate-700">{request.requestNumber}</strong>
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Pricing & Proposal Card */}
        <div className="bg-white rounded-3xl border border-purple-200 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-200 uppercase tracking-wider">
                Quoted Amount
              </span>
              <span className="text-[11px] font-bold bg-white/20 px-2.5 py-0.5 rounded-full backdrop-blur-xs">
                {request.estimatedDeliveryDays ? `${request.estimatedDeliveryDays} Days Delivery` : 'Custom Timeline'}
              </span>
            </div>

            <div className="text-3xl sm:text-4xl font-black font-heading">
              ₹{(request.quotedPrice || 0).toLocaleString()}
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6 text-xs">
            {/* Scope Notes */}
            {request.quoteNotes && (
              <div className="space-y-1.5 p-4 rounded-2xl bg-purple-50/70 border border-purple-100">
                <span className="font-bold text-purple-900 uppercase tracking-wider text-[10px] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Creator Scope Notes
                </span>
                <p className="text-purple-900 leading-relaxed text-xs">
                  {request.quoteNotes}
                </p>
              </div>
            )}

            {/* Request Summary */}
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                Your Order Specifications
              </span>
              <p className="text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
                {request.description}
              </p>

              {request.referenceImages && request.referenceImages.length > 0 && (
                <div className="flex items-center gap-2 pt-2 overflow-x-auto">
                  {request.referenceImages.map((img, i) => (
                    <div key={i} className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                      <SmartImage src={img} alt="Ref" thumbnail fallbackType="product" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment / Status Section */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              {isPaid ? (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-black text-emerald-950">Payment Confirmed!</h3>
                  <p className="text-[11px] text-emerald-800">
                    Your custom order is officially approved and in progress with {business.name}.
                  </p>
                </div>
              ) : request.paymentStatus === 'pending-verification' ? (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                    <Clock className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-black text-amber-950">UPI Verification Pending</h3>
                  <p className="text-[11px] text-amber-800">
                    Your UTR reference has been submitted and is awaiting verification by {business.name}.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={handlePayQuote}
                    disabled={paying}
                    className="w-full py-4 px-6 bg-purple-600 hover:bg-purple-700 text-white font-black text-sm rounded-2xl shadow-xl shadow-purple-600/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {paying ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Processing Secure Payment...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-5 h-5" />
                        <span>Accept & Pay ₹{(request.quotedPrice || 0).toLocaleString()}</span>
                      </>
                    )}
                  </button>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <UpiPaymentsStrip compact label="Or Pay via Direct 0% Fee UPI" />
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={upiRefInput}
                        onChange={(e) => setUpiRefInput(e.target.value)}
                        placeholder="Enter UPI UTR / Transaction Reference ID..."
                        className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!upiRefInput.trim()) {
                            setErrorMessage('Please enter UTR ID');
                            return;
                          }
                          try {
                            setSubmittingUpi(true);
                            setErrorMessage(null);
                            const res = await fetch('/api/quotes/submit-upi', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                businessId: business.id,
                                requestId: request.id,
                                upiReferenceId: upiRefInput.trim(),
                              }),
                            });
                            const data = await res.json();
                            if (!res.ok || !data.success) throw new Error(data.error || 'Failed to submit UPI ref');
                            setRequest(data.quote || { ...request, paymentStatus: 'pending-verification', paymentMethod: 'upi', upiReferenceId: upiRefInput.trim() });
                          } catch (err: any) {
                            setErrorMessage(err.message || 'Failed to submit UPI reference');
                          } finally {
                            setSubmittingUpi(false);
                          }
                        }}
                        disabled={submittingUpi}
                        className="px-4 py-2 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl transition cursor-pointer shrink-0"
                      >
                        {submittingUpi ? 'Submitting...' : 'Submit UTR'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Direct WhatsApp Message Creator */}
              <a
                href={waChatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-2xl border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 text-slate-700 font-bold transition flex items-center justify-center gap-2 text-xs"
              >
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>Discuss with {business.name} on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
