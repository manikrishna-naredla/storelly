import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit2,
  ExternalLink,
  Loader2,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { BusinessProfile, IssuedMembership, MembershipPlan } from '../../types';
import { getGrowthModuleUrl } from '../../services/firebaseService';
import { buildWhatsAppLink } from '../../services/counterModulesService';
import {
  MEMBERSHIP_CHECKIN_COOLDOWN_MS,
  checkInMembershipPass,
  deleteIssuedMembership,
  deleteMembershipPlan,
  formatValidityLabel,
  isMembershipExpired,
  listIssuedMemberships,
  listMembershipPlans,
  saveMembershipPlan,
} from '../../services/standaloneModulesService';
import { ConfirmActionModal } from '../common/ConfirmActionModal';
import { ModuleQrModal } from '../common/ModuleQrModal';
import { ModuleActivityLeadsPanel } from './ModuleActivityLeadsPanel';
import { notifyCrmUpdated } from '../../services/crmSyncService';

interface MembershipPassManagerProps {
  business: BusinessProfile;
  onOpenCrm?: () => void;
}

const VALIDITY_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 30, label: '30 Days (1 Month)' },
  { value: 90, label: '90 Days (3 Months)' },
  { value: 180, label: '180 Days (6 Months)' },
  { value: 365, label: '365 Days (1 Year)' },
  { value: 0, label: 'Lifetime (No Expiry)' },
];

export const MembershipPassManager: React.FC<MembershipPassManagerProps> = ({
  business,
  onOpenCrm,
}) => {
  const [activeTab, setActiveTab] = useState<'plans' | 'checkin' | 'leads'>('plans');
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [memberships, setMemberships] = useState<IssuedMembership[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Plan Modal State
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<string>('999');
  const [validityDays, setValidityDays] = useState<number>(180);
  const [totalVisits, setTotalVisits] = useState<string>('6');
  const [isActive, setIsActive] = useState(true);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmations
  const [planToDelete, setPlanToDelete] = useState<MembershipPlan | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<IssuedMembership | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // QR & Share
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Check-in Search & Camera Scanner
  const [searchQuery, setSearchQuery] = useState('');
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<IssuedMembership | null>(null);
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const liveUrl = getGrowthModuleUrl(business, '/passes');
  const currency = business.currencySymbol || '₹';

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [fetchedPlans, fetchedMembers] = await Promise.all([
        listMembershipPlans(business.id, false),
        listIssuedMemberships(business.id),
      ]);
      setPlans(fetchedPlans);
      setMemberships(fetchedMembers);
    } catch (err: any) {
      showToast(err?.message || 'Could not load membership passes.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      stopScanner();
    };
  }, [business.id]);

  useEffect(() => {
    if (activeTab !== 'checkin') {
      stopScanner();
    }
  }, [activeTab]);

  const stopScanner = () => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScannerActive(false);
  };

  const startScanner = async () => {
    setScannerError(null);
    const DetectorCtor = (window as any).BarcodeDetector;
    if (!DetectorCtor) {
      setScannerError(
        'Live QR camera detection is not supported in this browser. Use the Pass ID / Phone search box below instead.'
      );
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setScannerError('Camera access is unavailable here. Use Pass ID / Phone search below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setIsScannerActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      const detector = new DetectorCtor({ formats: ['qr_code'] });
      scanTimerRef.current = window.setInterval(async () => {
        const video = videoRef.current;
        if (!video || video.readyState < 2) return;
        try {
          const barcodes = await detector.detect(video);
          if (barcodes && barcodes.length > 0) {
            const rawValue = String(barcodes[0].rawValue || '').trim();
            if (!rawValue) return;
            // Match MEM-XXX either standalone or inside URL/JSON
            const codeMatch = rawValue.toUpperCase().match(/MEM-[A-Z0-9]{3,10}/);
            const lookupToken = codeMatch ? codeMatch[0] : rawValue;
            setSearchQuery(lookupToken);
            const found = memberships.find(
              (m) =>
                m.passCode.toUpperCase() === lookupToken.toUpperCase() ||
                m.id === lookupToken
            );
            if (found) {
              setScannedResult(found);
              stopScanner();
              showToast(`Pass ${found.passCode} detected for ${found.customerName}!`);
            } else {
              stopScanner();
              showToast(`Scanned "${lookupToken}" — check search results below.`, 'error');
            }
          }
        } catch {
          // ignore transient detection frame errors
        }
      }, 450);
    } catch (err: any) {
      stopScanner();
      setScannerError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission denied. Enter the Pass ID (MEM-XXX) or customer phone below.'
          : 'Could not start camera. Enter the Pass ID (MEM-XXX) or customer phone below.'
      );
    }
  };

  const openCreateModal = () => {
    setEditingPlan(null);
    setTitle('');
    setDescription('');
    setPrice('999');
    setValidityDays(180);
    setTotalVisits('6');
    setIsActive(true);
    setFormError(null);
    setIsPlanModalOpen(true);
  };

  const openEditModal = (plan: MembershipPlan) => {
    setEditingPlan(plan);
    setTitle(plan.title);
    setDescription(plan.description || '');
    setPrice(String(plan.price));
    setValidityDays(plan.validityDays);
    setTotalVisits(String(plan.totalVisits));
    setIsActive(plan.isActive);
    setFormError(null);
    setIsPlanModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Plan title is required.');
      return;
    }
    const parsedPrice = Number(price);
    const parsedVisits = Math.round(Number(totalVisits));
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Enter a valid price.');
      return;
    }
    if (!Number.isFinite(parsedVisits) || parsedVisits < 1) {
      setFormError('Total visits must be at least 1.');
      return;
    }

    try {
      setIsSavingPlan(true);
      setFormError(null);
      await saveMembershipPlan(business.id, {
        ...(editingPlan || {}),
        title: title.trim(),
        description: description.trim(),
        price: parsedPrice,
        validityDays,
        totalVisits: parsedVisits,
        isActive,
      });
      setIsPlanModalOpen(false);
      await loadData();
      showToast(editingPlan ? 'Membership pass plan updated.' : 'Membership pass plan created.');
    } catch (err: any) {
      setFormError(err?.message || 'Could not save pass plan.');
    } finally {
      setIsSavingPlan(false);
    }
  };

  const handleTogglePlanActive = async (plan: MembershipPlan) => {
    try {
      await saveMembershipPlan(business.id, {
        ...plan,
        isActive: !plan.isActive,
      });
      setPlans((prev) =>
        prev.map((p) => (p.id === plan.id ? { ...p, isActive: !plan.isActive } : p))
      );
      showToast(plan.isActive ? 'Plan paused.' : 'Plan activated and live.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to toggle plan.', 'error');
    }
  };

  const handleDeletePlan = async () => {
    if (!planToDelete) return;
    try {
      setIsDeleting(true);
      await deleteMembershipPlan(business.id, planToDelete.id);
      setPlans((prev) => prev.filter((p) => p.id !== planToDelete.id));
      setPlanToDelete(null);
      showToast('Membership plan deleted.');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete plan.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCheckIn = async (member: IssuedMembership) => {
    try {
      setCheckingInId(member.id);
      const updated = await checkInMembershipPass(business.id, member.id);
      setMemberships((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      if (scannedResult?.id === updated.id) {
        setScannedResult(updated);
      }
      notifyCrmUpdated(business.id);
      showToast(
        `Checked in ${updated.customerName} (${updated.passCode}) — ${updated.remainingVisits} visits left.`
      );
    } catch (err: any) {
      showToast(err?.message || 'Check-in failed.', 'error');
    } finally {
      setCheckingInId(null);
    }
  };

  const handleDeleteMember = async () => {
    if (!memberToDelete) return;
    try {
      setIsDeleting(true);
      await deleteIssuedMembership(business.id, memberToDelete.id);
      setMemberships((prev) => prev.filter((m) => m.id !== memberToDelete.id));
      if (scannedResult?.id === memberToDelete.id) {
        setScannedResult(null);
      }
      setMemberToDelete(null);
      notifyCrmUpdated(business.id);
      showToast('Issued membership removed.');
    } catch (err: any) {
      showToast(err?.message || 'Could not remove membership.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(liveUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const filteredMembers = memberships.filter((m) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return (
      m.passCode.toLowerCase().includes(q) ||
      m.customerName.toLowerCase().includes(q) ||
      (digits.length >= 3 && m.customerPhone.includes(digits)) ||
      m.planTitle.toLowerCase().includes(q)
    );
  });

  const getCooldownInfo = (m: IssuedMembership) => {
    if (!m.lastCheckedInAt) return null;
    const elapsed = Date.now() - m.lastCheckedInAt;
    if (elapsed >= MEMBERSHIP_CHECKIN_COOLDOWN_MS) return null;
    const mins = Math.ceil((MEMBERSHIP_CHECKIN_COOLDOWN_MS - elapsed) / 60_000);
    return mins > 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-[#14532D] text-white border-[#166534]'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F6FAF7] border border-[#14532D]/15 text-[#14532D] text-[11px] font-extrabold uppercase tracking-wider">
              <Ticket className="w-3.5 h-3.5" />
              Service &amp; Membership Passes
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] font-heading">
              Passes, Subscriptions &amp; QR Check-In
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Sell multi-visit salon, gym, clinic, or coaching passes and scan member QR codes at your counter with anti-fraud duplicate cooldown protection.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="px-3 py-2 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/20 text-[#14532D] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQrOpen(true)}
              className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#14532D]" />
              <span>QR Code</span>
            </button>

            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] text-xs font-bold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#14532D]" />
              <span>Open Live</span>
            </a>

            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Pass Plan</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="inline-flex bg-[#F6FAF7] p-1 rounded-xl border border-slate-200 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'plans'
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#0F172A] hover:bg-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Pass Plans ({plans.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('checkin')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'checkin'
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#0F172A] hover:bg-white'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Counter QR Check-In ({memberships.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'leads'
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#0F172A] hover:bg-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Recent Activity &amp; Leads</span>
            </button>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="text-xs font-bold text-slate-500 hover:text-[#14532D] flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-[#14532D] animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading membership passes...</p>
        </div>
      ) : activeTab === 'plans' ? (
        <div className="space-y-4">
          {plans.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F6FAF7] border border-[#14532D]/15 text-[#14532D] flex items-center justify-center mx-auto">
                <Ticket className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-[#0F172A]">
                Create your first Service / Membership Pass
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Example: &ldquo;6-Month Hair &amp; Grooming Pass — {currency}999&rdquo; or &ldquo;Monthly Gym Access (30 Visits)&rdquo;. Customers receive a downloadable QR pass card immediately.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Plan</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                    plan.isActive
                      ? 'border-[#14532D]/25 shadow-xs'
                      : 'border-slate-200 opacity-75'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${
                          plan.isActive
                            ? 'bg-[#F6FAF7] text-[#14532D] border-[#14532D]/20'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {plan.isActive ? 'Active' : 'Paused'}
                      </span>
                      <span className="text-lg font-black text-[#14532D]">
                        {currency}
                        {plan.price.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-[#0F172A] leading-snug">
                        {plan.title}
                      </h3>
                      {plan.description && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {plan.description}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="bg-[#F6FAF7] rounded-xl p-2.5 border border-slate-100">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          Visits Included
                        </div>
                        <div className="text-sm font-black text-[#0F172A]">
                          {plan.totalVisits} {plan.totalVisits === 1 ? 'Visit' : 'Visits'}
                        </div>
                      </div>
                      <div className="bg-[#F6FAF7] rounded-xl p-2.5 border border-slate-100">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          Validity
                        </div>
                        <div className="text-sm font-black text-[#0F172A]">
                          {formatValidityLabel(plan.validityDays)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleTogglePlanActive(plan)}
                      className="text-xs font-bold text-slate-600 hover:text-[#14532D] flex items-center gap-1 cursor-pointer"
                    >
                      {plan.isActive ? (
                        <>
                          <PauseCircle className="w-4 h-4" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-4 h-4 text-[#166534]" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(plan)}
                        className="p-2 rounded-lg hover:bg-[#F6FAF7] text-slate-600 hover:text-[#14532D] cursor-pointer"
                        title="Edit plan"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlanToDelete(plan)}
                        className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Delete plan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'checkin' ? (
        <div className="space-y-5">
          {/* Anti-Fraud Counter QR Scanner + Search */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#14532D]" />
                  Scan Customer QR Pass or Search by Pass ID / Phone
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatically checks expiry date, remaining visits, and enforces a 2-hour cooldown to stop duplicate check-ins.
                </p>
              </div>
              <button
                type="button"
                onClick={isScannerActive ? stopScanner : startScanner}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0 ${
                  isScannerActive
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-[#14532D] hover:bg-[#166534] text-white'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>{isScannerActive ? 'Stop Camera Scanner' : 'Open QR Camera Scanner'}</span>
              </button>
            </div>

            {scannerError && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                {scannerError}
              </div>
            )}

            {isScannerActive && (
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 max-w-md mx-auto border-2 border-[#14532D]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-64 object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-slate-950/75 text-white text-[11px] font-bold px-3 py-2 text-center">
                  Point camera at the customer&apos;s MEM-XXX QR code...
                </div>
              </div>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Pass ID (e.g. MEM-4X9K), customer name, or 10-digit WhatsApp number..."
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#F6FAF7] border border-slate-200 text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setScannedResult(null);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {scannedResult && (
              <div className="p-4 rounded-2xl bg-[#F6FAF7] border-2 border-[#14532D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-[#14532D] text-white">
                      {scannedResult.passCode}
                    </span>
                    <span className="text-sm font-extrabold text-[#0F172A]">
                      {scannedResult.customerName}
                    </span>
                    <span className="text-xs text-slate-600">+91 {scannedResult.customerPhone}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#166534]">
                    {scannedResult.planTitle} • {scannedResult.remainingVisits} / {scannedResult.totalVisits} visits left
                  </p>
                </div>
                <button
                  type="button"
                  disabled={checkingInId === scannedResult.id}
                  onClick={() => handleCheckIn(scannedResult)}
                  className="px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {checkingInId === scannedResult.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Check-In (-1 Visit)</span>
                </button>
              </div>
            )}
          </div>

          {/* Issued Memberships Table / Cards */}
          {filteredMembers.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-[#0F172A]">
                {memberships.length === 0 ? 'No passes issued yet' : 'No matching pass found'}
              </p>
              <p className="text-xs text-slate-500">
                Share your public link ({liveUrl.replace(/^https?:\/\//, '')}) so customers can buy and download their digital QR pass.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMembers.map((member) => {
                const expired = member.status === 'expired' || isMembershipExpired(member);
                const exhausted = member.remainingVisits <= 0 || member.status === 'completed';
                const cooldownLeft = getCooldownInfo(member);
                const canCheckIn = !expired && !exhausted && !cooldownLeft;
                const waHref = buildWhatsAppLink(
                  member.customerPhone,
                  `Hi ${member.customerName}, your ${member.planTitle} pass (${member.passCode}) at ${business.name} has ${member.remainingVisits} visits remaining.`
                );

                return (
                  <div
                    key={member.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-[#14532D] text-white">
                            {member.passCode}
                          </span>
                          {expired ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                              Expired
                            </span>
                          ) : exhausted ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                              All Visits Used
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F6FAF7] text-[#14532D] border border-[#14532D]/20">
                              Active
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-extrabold text-[#0F172A] truncate">
                          {member.customerName}
                        </h4>
                        <p className="text-xs text-slate-600">
                          +91 {member.customerPhone} • {member.planTitle}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-lg font-black text-[#14532D]">
                          {member.remainingVisits}/{member.totalVisits}
                        </div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase">
                          Visits Left
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 bg-[#F6FAF7] px-3 py-2 rounded-xl border border-slate-100">
                      <span>
                        {member.expiresAt
                          ? `Expires ${new Date(member.expiresAt).toLocaleDateString('en-IN')}`
                          : 'Lifetime Validity'}
                      </span>
                      {member.lastCheckedInAt && (
                        <span>
                          Last check-in: {new Date(member.lastCheckedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>

                    {cooldownLeft && (
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>2-hour anti-fraud cooldown active ({cooldownLeft} remaining)</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!canCheckIn || checkingInId === member.id}
                        onClick={() => handleCheckIn(member)}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#14532D] hover:bg-[#166534] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        {checkingInId === member.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Check-In (-1 Visit)</span>
                      </button>

                      {waHref !== '#' && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/20 text-[#14532D]"
                          title="Message on WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => setMemberToDelete(member)}
                        className="p-2.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Delete pass"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <ModuleActivityLeadsPanel
          business={business}
          moduleType="membership_pass"
          issuedMemberships={memberships}
          onRefresh={loadData}
          onOpenMasterCrm={onOpenCrm}
        />
      )}

      {/* Create / Edit Plan Modal */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F172A]">
                {editingPlan ? 'Edit Membership Pass Plan' : 'Create Membership Pass Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pass Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 6-Month Hair & Grooming Pass"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description / Benefits
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="e.g. Includes haircut, beard styling & head massage on every visit"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Price ({currency}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Total Visits *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={totalVisits}
                    onChange={(e) => setTotalVisits(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Validity Period
                </label>
                <select
                  value={validityDays}
                  onChange={(e) => setValidityDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                >
                  {VALIDITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-bold text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#14532D] rounded"
                />
                <span>Show this plan on public /{business.slug}/passes page</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPlanModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPlan}
                  className="px-5 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSavingPlan && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingPlan ? 'Save Changes' : 'Create Pass Plan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Share Modal */}
      <ModuleQrModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        title="Service & Membership Passes"
        subtitle="Scan to view membership plans and get an instant digital QR pass"
        badge="QR Membership Pass"
        url={liveUrl}
        businessName={business.name}
        logoUrl={business.logo || business.profileImage}
      />

      {/* Delete Confirmations */}
      <ConfirmActionModal
        isOpen={Boolean(planToDelete)}
        title="Delete Membership Plan?"
        message={`Are you sure you want to delete "${planToDelete?.title}"? Existing issued passes remain intact.`}
        confirmText="Delete Plan"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleDeletePlan}
        onCancel={() => setPlanToDelete(null)}
      />

      <ConfirmActionModal
        isOpen={Boolean(memberToDelete)}
        title="Remove Issued Pass?"
        message={`Remove pass ${memberToDelete?.passCode} for ${memberToDelete?.customerName}? This cannot be undone.`}
        confirmText="Remove Pass"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteMember}
        onCancel={() => setMemberToDelete(null)}
      />
    </div>
  );
};
