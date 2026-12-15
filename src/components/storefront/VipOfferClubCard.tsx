import React, { useState } from 'react';
import { Sparkles, User, Phone, CheckCircle2, Loader2, Crown } from 'lucide-react';
import { BusinessProfile } from '../../types';
import {
  joinVipClubLead,
  isValid10DigitPhone,
} from '../../services/growthModulesService';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';

interface VipOfferClubCardProps {
  business: BusinessProfile;
  variant?: 'storefront' | 'bio';
}

export const VipOfferClubCard: React.FC<VipOfferClubCardProps> = ({
  business,
  variant = 'storefront',
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinedState, setJoinedState] = useState<'idle' | 'joined' | 'already'>('idle');

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!isValid10DigitPhone(phone)) {
      setError('Please enter a valid 10-digit WhatsApp number.');
      return;
    }

    try {
      setIsSubmitting(true);
      const { alreadyJoined } = await joinVipClubLead({
        businessId: business.id,
        ownerId: business.ownerId,
        pageSlug: business.slug,
        name: name.trim(),
        phone: phone.trim(),
        source: 'VIP Club',
        sourceKey: 'vip_club',
      });
      setJoinedState(alreadyJoined ? 'already' : 'joined');
      setName('');
      setPhone('');
    } catch (err: any) {
      setError(err?.message || 'Could not join right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="vip-club-section"
      className={`${
        variant === 'bio' ? 'w-full mt-6 text-left' : ''
      } rounded-[var(--r24)] bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl border border-emerald-500/25 relative overflow-hidden`}
    >
      <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-amber-300/10 blur-3xl pointer-events-none" />
      <div className="absolute -left-12 -bottom-12 w-44 h-44 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-lg">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300 text-slate-950 text-[10px] font-black uppercase tracking-widest">
            <Crown className="w-3.5 h-3.5" /> VIP Offer Club
          </div>
          <h3 className="text-xl sm:text-2xl font-black font-heading leading-tight">
            Join {business.name}&rsquo;s VIP Offer Club
          </h3>
          <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
            Get early access to festival discounts, secret WhatsApp drops, and member-only gift passes directly on your phone.
          </p>
        </div>

        <div className="w-full lg:max-w-md">
          {joinedState !== 'idle' ? (
            <div className="p-5 rounded-2xl bg-white/10 border border-emerald-400/30 backdrop-blur-md text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-amber-300 mx-auto" />
              <h4 className="text-sm font-black text-white">
                {joinedState === 'already'
                  ? "You're Already on the VIP List!"
                  : 'Welcome to the VIP Offer Club!'}
              </h4>
              <p className="text-xs text-emerald-100/80">
                Watch your WhatsApp for exclusive deals from {business.name}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleJoin} className="space-y-2.5">
              {error && (
                <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs font-semibold">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-200/70" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name *"
                    className="w-full pl-10 pr-3 py-3 text-xs font-semibold bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-emerald-100/60 focus:outline-none focus:ring-2 focus:ring-amber-300"
                    required
                  />
                </div>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-200/70" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhoneNumberInput(e.target.value).slice(0, 10))}
                    placeholder="10-Digit WhatsApp *"
                    className="w-full pl-10 pr-3 py-3 text-xs font-mono font-semibold bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-emerald-100/60 focus:outline-none focus:ring-2 focus:ring-amber-300"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-amber-300 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-black text-xs sm:text-sm shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Joining VIP Club...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Join VIP Offer Club — Free</span>
                  </>
                )}
              </button>
              <p className="text-[10px] text-emerald-200/70 text-center">
                No spam • Direct WhatsApp deals only • 100% free
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
